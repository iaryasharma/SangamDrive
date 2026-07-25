import cors from "cors";
import express from "express";
import { healthRouter } from "./routes/health.js";
import { uploadRouter } from "./routes/upload.js";

const DEFAULT_PORT = 4000;

const app = express();
const port = Number(process.env.PORT) || DEFAULT_PORT;

function resolveCorsOrigin(): string {
  const raw =
    process.env.CORS_ORIGIN?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "http://localhost:3000";

  if (raw === "*") {
    throw new Error(
      "CORS_ORIGIN=* is not allowed. Set an exact browser origin (e.g. https://your-domain.example).",
    );
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("CORS_ORIGIN must be http(s)");
    }
    // Normalize: origin only, no path/trailing slash
    return parsed.origin;
  } catch {
    throw new Error(
      `Invalid CORS_ORIGIN "${raw}". Use an absolute origin with no path.`,
    );
  }
}

const corsOrigin = resolveCorsOrigin();

app.use(
  cors({
    origin: corsOrigin,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  }),
);

app.use(healthRouter);
app.use(uploadRouter);

app.listen(port, () => {
  console.log(`SangamDrive upload service listening on port ${port}`);
});
