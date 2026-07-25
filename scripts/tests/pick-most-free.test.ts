import assert from "node:assert/strict";
import test from "node:test";
import { pickMostFreeAccount } from "../../web/features/storage/pick.ts";
import type { AccountStorageRow } from "../../web/features/storage/types.ts";

function row(
  partial: Partial<AccountStorageRow> & Pick<AccountStorageRow, "id" | "googleEmail">,
): AccountStorageRow {
  return {
    status: "healthy",
    limitBytes: "100",
    usageBytes: "0",
    freeBytes: "100",
    ...partial,
  };
}

test("pickMostFreeAccount selects the largest freeBytes among healthy accounts", () => {
  const picked = pickMostFreeAccount([
    row({ id: "a", googleEmail: "a@x.com", freeBytes: "10" }),
    row({ id: "b", googleEmail: "b@x.com", freeBytes: "50" }),
    row({ id: "c", googleEmail: "c@x.com", freeBytes: "20" }),
  ]);
  assert.equal(picked?.id, "b");
});

test("pickMostFreeAccount ignores reconnect_required when healthy options exist", () => {
  const picked = pickMostFreeAccount([
    row({
      id: "bad",
      googleEmail: "bad@x.com",
      status: "reconnect_required",
      freeBytes: "999",
    }),
    row({ id: "ok", googleEmail: "ok@x.com", freeBytes: "5" }),
  ]);
  assert.equal(picked?.id, "ok");
});

test("pickMostFreeAccount returns null when no accounts", () => {
  assert.equal(pickMostFreeAccount([]), null);
});
