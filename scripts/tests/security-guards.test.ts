import assert from "node:assert/strict";
import { describe, it } from "node:test";
import path from "node:path";
import { pathToFileURL } from "node:url";

function importFromRepo(...parts: string[]) {
  return import(pathToFileURL(path.join(process.cwd(), ...parts)).href);
}

describe("safeInternalPath", async () => {
  const { safeInternalPath } = await importFromRepo(
    "web/lib/auth/safe-path.ts",
  );

  it("allows relative app paths", () => {
    assert.equal(safeInternalPath("/dashboard"), "/dashboard");
    assert.equal(safeInternalPath("/settings?tab=email"), "/settings?tab=email");
  });

  it("rejects open redirects", () => {
    assert.equal(safeInternalPath("//evil.example"), "/dashboard");
    assert.equal(safeInternalPath("https://evil.example"), "/dashboard");
    assert.equal(safeInternalPath("/\\evil"), "/dashboard");
    assert.equal(safeInternalPath(null), "/dashboard");
  });
});

describe("isAllowedGoogleMediaUrl", async () => {
  const { isAllowedGoogleMediaUrl } = await importFromRepo(
    "web/lib/google/media-url.ts",
  );

  it("allows Google thumbnail hosts", () => {
    assert.equal(
      isAllowedGoogleMediaUrl("https://lh3.googleusercontent.com/d/abc=s400"),
      true,
    );
    assert.equal(
      isAllowedGoogleMediaUrl(
        "https://www.googleapis.com/drive/v3/files/x?alt=media",
      ),
      true,
    );
  });

  it("rejects non-Google hosts and http", () => {
    assert.equal(isAllowedGoogleMediaUrl("https://evil.example/thumb"), false);
    assert.equal(
      isAllowedGoogleMediaUrl("http://lh3.googleusercontent.com/x"),
      false,
    );
  });
});
