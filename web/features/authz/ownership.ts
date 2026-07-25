/** Shared ownership predicate — used by file APIs for cross-user isolation. */

export function fileBelongsToUser(
  file: { connectedAccount: { userId: string } } | null | undefined,
  userId: string,
): boolean {
  return Boolean(file && file.connectedAccount.userId === userId);
}

export function accountBelongsToUser(
  account: { userId: string } | null | undefined,
  userId: string,
): boolean {
  return Boolean(account && account.userId === userId);
}
