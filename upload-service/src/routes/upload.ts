import { Router } from "express";
import Busboy from "busboy";
import { z } from "zod";
import {
  getMaxUploadBytes,
  UPLOAD_RATE_LIMIT,
} from "../lib/constants.js";
import { decryptToken, encryptToken } from "../lib/crypto.js";
import { AppError, errorBody } from "../lib/errors.js";
import {
  ensureFreshAccessToken,
  ensureSangamDriveRootFolder,
  deleteDriveFile,
  isDriveQuotaExceeded,
  isDriveRateLimited,
  isRevokedOrUnauthorized,
  uploadStreamToDrive,
} from "../lib/google.js";
import { prisma } from "../lib/prisma.js";
import { checkRateLimit } from "../lib/rate-limit.js";
import {
  requireSession,
  type AuthedRequest,
} from "../middleware/requireSession.js";

export const uploadRouter = Router();

const querySchema = z.object({
  connectedAccountId: z.string().min(1),
});

uploadRouter.post("/upload", requireSession, (req, res) => {
  void (async () => {
    const authed = req as AuthedRequest;
    const contentType = req.header("content-type") ?? "";
    const maxUploadBytes = getMaxUploadBytes();

    const limited = checkRateLimit(
      `upload:${authed.userId}`,
      UPLOAD_RATE_LIMIT.limit,
      UPLOAD_RATE_LIMIT.windowMs,
    );
    if (!limited.ok) {
      res.setHeader("Retry-After", String(limited.retryAfterSec));
      res.status(429).json(
        errorBody(
          "rate_limited",
          `Upload rate limit reached. Try again in ${limited.retryAfterSec}s.`,
        ),
      );
      return;
    }

    if (!contentType.includes("multipart/form-data")) {
      res
        .status(400)
        .json(errorBody("invalid_content_type", "Expected multipart/form-data."));
      return;
    }

    const contentLength = Number(req.header("content-length") ?? 0);
    if (
      Number.isFinite(contentLength) &&
      contentLength > 0 &&
      contentLength > maxUploadBytes + 1024 * 1024
    ) {
      res.status(413).json(
        errorBody(
          "upload_too_large",
          `File exceeds max upload size of ${maxUploadBytes} bytes.`,
        ),
      );
      return;
    }

    const parsedQuery = querySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      res
        .status(400)
        .json(
          errorBody(
            "validation_error",
            "connectedAccountId query param required.",
          ),
        );
      return;
    }

    const connectedAccountId = parsedQuery.data.connectedAccountId;

    const account = await prisma.connectedAccount.findFirst({
      where: {
        id: connectedAccountId,
        userId: authed.userId,
      },
    });

    if (!account) {
      res.status(404).json(errorBody("not_found", "Connected account not found."));
      return;
    }

    let accessToken: string;
    let rootFolderId: string;
    try {
      const fresh = await ensureFreshAccessToken({
        accessToken: decryptToken(account.encryptedAccessToken),
        refreshToken: decryptToken(account.encryptedRefreshToken),
        expiresAt: account.accessTokenExpiresAt,
      });
      accessToken = fresh.accessToken;
      if (fresh.didRefresh) {
        await prisma.connectedAccount.update({
          where: { id: account.id },
          data: {
            encryptedAccessToken: encryptToken(fresh.accessToken),
            encryptedRefreshToken: encryptToken(fresh.refreshToken),
            accessTokenExpiresAt: fresh.expiresAt,
            status: "healthy",
          },
        });
      }

      rootFolderId =
        account.googleRootFolderId ??
        (await ensureSangamDriveRootFolder(accessToken));

      if (!account.googleRootFolderId || account.googleRootFolderId !== rootFolderId) {
        await prisma.connectedAccount.update({
          where: { id: account.id },
          data: { googleRootFolderId: rootFolderId },
        });
      }
    } catch (error) {
      if (isRevokedOrUnauthorized(error)) {
        await prisma.connectedAccount.update({
          where: { id: account.id },
          data: { status: "reconnect_required" },
        });
        res.status(409).json(
          errorBody(
            "reconnect_required",
            "This Google account needs to be reconnected with full Drive access.",
          ),
        );
        return;
      }
      console.error("[upload:token]", error instanceof Error ? error.message : error);
      res.status(500).json(errorBody("upload_failed", "Could not prepare upload."));
      return;
    }

    let settled = false;
    let fileSeen = false;
    let hitFileSizeLimit = false;

    const fail = (status: number, code: string, message: string) => {
      if (settled || res.headersSent) return;
      settled = true;
      res.status(status).json(errorBody(code, message));
    };

    const busboy = Busboy({
      headers: req.headers,
      limits: { files: 1, fileSize: maxUploadBytes },
    });

    busboy.on("file", (fieldName, stream, info) => {
      if (fieldName !== "file" || fileSeen) {
        stream.resume();
        return;
      }
      fileSeen = true;

      stream.on("limit", () => {
        hitFileSizeLimit = true;
      });

      void (async () => {
        try {
          const fileName = info.filename || "upload.bin";
          const mimeType = info.mimeType || "application/octet-stream";
          let sizeBytes = 0;
          stream.on("data", (chunk: Buffer) => {
            sizeBytes += chunk.length;
          });

          const uploaded = await uploadStreamToDrive({
            accessToken,
            fileName,
            mimeType,
            sizeBytes: 0,
            body: stream,
            parentFolderId: rootFolderId,
          });

          if (hitFileSizeLimit) {
            try {
              await deleteDriveFile(accessToken, uploaded.googleFileId);
            } catch {
              // ignore cleanup failure
            }
            fail(
              413,
              "upload_too_large",
              `File exceeds max upload size of ${maxUploadBytes} bytes.`,
            );
            return;
          }

          const finalSize =
            uploaded.sizeBytes > 0n ? uploaded.sizeBytes : BigInt(sizeBytes);

          const file = await prisma.file.create({
            data: {
              connectedAccountId: account.id,
              googleFileId: uploaded.googleFileId,
              name: uploaded.name,
              mimeType: uploaded.mimeType,
              sizeBytes: finalSize,
              webViewLink: uploaded.webViewLink,
            },
          });

          if (settled || res.headersSent) return;
          settled = true;
          res.status(201).json({
            file: {
              id: file.id,
              name: file.name,
              mimeType: file.mimeType,
              sizeBytes: file.sizeBytes.toString(),
              webViewLink: file.webViewLink,
              connectedAccountId: file.connectedAccountId,
              createdAt: file.createdAt.toISOString(),
            },
          });
        } catch (error) {
          stream.resume();
          if (hitFileSizeLimit) {
            fail(
              413,
              "upload_too_large",
              `File exceeds max upload size of ${maxUploadBytes} bytes.`,
            );
            return;
          }
          console.error(
            "[upload]",
            error instanceof Error ? error.message : error,
          );
          if (error instanceof AppError) {
            fail(error.status, error.code, error.message);
            return;
          }
          if (isDriveQuotaExceeded(error)) {
            fail(
              507,
              "drive_quota_exceeded",
              "This Google Drive is out of storage space.",
            );
            return;
          }
          if (isDriveRateLimited(error)) {
            fail(
              429,
              "drive_rate_limited",
              "Google Drive rate limit reached. Try again shortly.",
            );
            return;
          }
          if (isRevokedOrUnauthorized(error)) {
            fail(
              409,
              "reconnect_required",
              "This Google account needs to be reconnected.",
            );
            return;
          }
          fail(500, "upload_failed", "Upload to Google Drive failed.");
        }
      })();
    });

    busboy.on("error", () => {
      fail(400, "upload_parse_error", "Could not parse upload.");
    });

    busboy.on("finish", () => {
      if (!fileSeen && !settled) {
        fail(400, "validation_error", "No file provided.");
      }
    });

    req.pipe(busboy);
  })();
});
