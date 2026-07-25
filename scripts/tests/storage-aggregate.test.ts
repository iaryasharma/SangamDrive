import assert from "node:assert/strict";
import test from "node:test";
import { aggregateStorageRows } from "../../web/features/storage/aggregate.ts";
import type { AccountStorageRow } from "../../web/features/storage/types.ts";
import { usagePercent } from "../../web/lib/format.ts";

const rows: AccountStorageRow[] = [
  {
    id: "1",
    googleEmail: "a@x.com",
    status: "healthy",
    limitBytes: "1000",
    usageBytes: "400",
    freeBytes: "600",
  },
  {
    id: "2",
    googleEmail: "b@x.com",
    status: "healthy",
    limitBytes: "2000",
    usageBytes: "500",
    freeBytes: "1500",
  },
];

test("aggregateStorageRows sums usage and limits", () => {
  const summary = aggregateStorageRows(rows);
  assert.equal(summary.totalUsageBytes, "900");
  assert.equal(summary.totalLimitBytes, "3000");
  assert.equal(summary.totalFreeBytes, "2100");
  assert.equal(summary.accounts.length, 2);
});

test("aggregateStorageRows allows unlimited (null limit) accounts", () => {
  const summary = aggregateStorageRows([
    {
      id: "u",
      googleEmail: "u@x.com",
      status: "healthy",
      limitBytes: null,
      usageBytes: "42",
      freeBytes: null,
    },
  ]);
  assert.equal(summary.totalLimitBytes, null);
  assert.equal(summary.totalFreeBytes, null);
  assert.equal(summary.totalUsageBytes, "42");
});

test("usagePercent clamps and handles null limit", () => {
  assert.equal(usagePercent("50", "100"), 50);
  assert.equal(usagePercent("150", "100"), 100);
  assert.equal(usagePercent("10", null), 0);
});
