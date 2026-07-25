import { Router } from "express";

export const healthRouter = Router();

const startedAt = Date.now();

healthRouter.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "sangamdrive-upload-service",
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
  });
});
