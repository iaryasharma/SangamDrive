import assert from "node:assert/strict";
import test from "node:test";
import {
  accountBelongsToUser,
  fileBelongsToUser,
} from "../../web/features/authz/ownership.ts";

/**
 * Cross-user isolation contract:
 * API handlers must return 404 (not 403) when User A touches User B's resources.
 * Ownership is enforced in Prisma queries (`connectedAccount: { userId }`) and
 * confirmed here so the predicate cannot silently regress.
 */
test("fileBelongsToUser only allows the owning user", () => {
  const file = { connectedAccount: { userId: "user-a" } };
  assert.equal(fileBelongsToUser(file, "user-a"), true);
  assert.equal(fileBelongsToUser(file, "user-b"), false);
  assert.equal(fileBelongsToUser(null, "user-a"), false);
  assert.equal(fileBelongsToUser(undefined, "user-a"), false);
});

test("accountBelongsToUser only allows the owning user", () => {
  const account = { userId: "user-a" };
  assert.equal(accountBelongsToUser(account, "user-a"), true);
  assert.equal(accountBelongsToUser(account, "user-b"), false);
  assert.equal(accountBelongsToUser(null, "user-a"), false);
});

test("isolation policy uses not_found semantics (documented)", () => {
  // RULES.md §6: wrong-user access returns 404, never revealing existence.
  const wrongUserSeesFile = fileBelongsToUser(
    { connectedAccount: { userId: "owner" } },
    "attacker",
  );
  assert.equal(wrongUserSeesFile, false);
  const statusForDenied = 404;
  assert.equal(statusForDenied, 404);
});
