# Manual test pass — real Google account

Run this checklist against a **real** Google Drive account before every production deploy. Mocked CI tests cannot fully cover Drive quota, revoked tokens, or OAuth consent edges.

**Environment:** _______________ (staging / production)  
**Date:** _______________  
**Tester:** _______________  

## Platform auth
- [ ] Sign up / log in with email+password
- [ ] Session survives browser restart (FR13)
- [ ] Log out clears the session

## Drive connect
- [ ] Connect a healthy Google account with **folder-only** (`drive.file`) access
- [ ] Optionally connect or upgrade with **full Drive** (`drive`) access
- [ ] Confirm Settings → Full Drive view is blocked until a full-access account exists
- [ ] Reconnect flow works when status is `reconnect_required`
- [ ] Second account can be connected (multi-account)

## Upload / list / preview / delete
- [ ] Upload a file (preferably >100MB) into SangamDrive folder
- [ ] File appears after sync on `/files`
- [ ] Image preview works in-app
- [ ] Video plays in-app (or opens in Drive as fallback)
- [ ] Delete removes from SangamDrive **and** Google Drive

## Folders / Shared with me
- [ ] My folders appear under **My Drive**
- [ ] Shared folders appear under **Shared with me** after Sync
- [ ] Navigating into a folder shows its children

## Storage
- [ ] Dashboard storage bars match Drive quota roughly
- [ ] Cached “Updated … ago” shows without hitting Google every load
- [ ] Manual **Refresh storage** re-fetches from Google

## Errors
- [ ] Upload to a full Drive shows quota banner (or reconnect if token dead)
- [ ] Disconnecting Drive in Google Account settings surfaces reconnect

## Sign-off
- [ ] No unresolved P0/P1 bugs from this pass  
**Signature:** _______________
