# Login + Official Texts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Google/SSO demo login with username + password + Google Authenticator for every role (mock mode), add HR/admin resets, and replace abridged/placeholder texts with the official template texts.

**Architecture:** Credentials live in a new mock collection `credentials` (one row per user, never returned to the UI). The auth store tracks the pending step (change password → set up 2FA → verify 2FA → choose role) and the router sends the user to that step. Official texts are data in `src/mocks/seed/` transcribed from the templates (OCR + visual proofreading, files in `/tmp/ocr/final/*.json`).

**Tech Stack:** Vue 3.5, Pinia, Vue Router, Vitest + @vue/test-utils, new dependency `qrcode` (MIT) for the QR image.

**Spec:** `docs/superpowers/specs/2026-12-17-login-and-official-texts-design.md` (+ README §6.1, §6.3, §13 entries 17 ธ.ค.)

## Global Constraints

- UI text Thai, identifiers English, no emoji, theme white + red accents (existing CSS variables only).
- Fictional data only. Never copy names of people or schools from the templates.
- Do not invent official texts: only the transcriptions in `/tmp/ocr/final/*.json` and the 10 องค์ 3 texts listed in the spec context.
- Wrong username or password: one message `ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง` (never say which).
- Lockout: 5 consecutive failures → locked 15 minutes.
- New password: ≥ 8 characters, at least one letter and one digit, not equal to the current one.
- Mock 2FA code `123456` (POLICY.mockTwoFactorCode), shown on screen only in mock mode.
- Admin backup codes: 10 codes, format `ABCD-EFGH` (A–Z without I/O, digits 2–9), single use, shown once.
- Temporary passwords are shown once and never stored in plain text. Stored hashes: SHA-256(salt + password).
- Every reset writes an audit entry (`auth.reset_password`, `auth.reset_2fa`).
- Lowest grade label is `ปรับปรุง`.

## Review Focus

1. A user who reloads mid-flow (after password, before 2FA) must land back on the pending step, never in the app.
2. Visiting a later or earlier step URL directly (e.g. `/login/2fa` while a password change is pending) must redirect to the real pending step.
3. Credentials data (hash, salt, secret, backup codes) must never appear in any object returned to the UI (users list, session, HR accounts list).
4. HR must not be able to reset an admin; nobody resets their own account from the reset screens.
5. Old browser data from the previous mock schema must not break login (DB key bump).

---

### Task 1: Official texts (item 3)

**Files:**
- Modify: `frontend/src/mocks/seed/indicator-texts.js` (texts for 5 standings, `EXPECTED_LEVEL` = full paragraphs for 5 standings, sources → the two template files)
- Modify: `frontend/src/mocks/seed/indicators.js` (`C3_ITEMS` = 10 official texts, `isPlaceholder: false`)
- Modify: `frontend/src/mocks/seed/index.js` (library = 5 standings; closed-round PAs use the user's own standing)
- Modify: `frontend/src/domain/grade.js` (label `ปรับปรุง`)
- Modify: `frontend/src/features/teacher/pa/ChallengeEditor.vue`, `frontend/src/features/teacher/documents/PaDocument.vue` (show the expected-level paragraph of the PA's standing)
- Test: `tests/seed/seed.test.js`, `tests/domain/grade.test.js`, `tests/features/hr-summary.test.js`, `tests/features/hr-indicators.test.js`, `tests/features/pa-page.test.js`, `tests/features/documents.test.js`

**Interfaces:**
- Produces: `EXPECTED_LEVEL[standing]: string` (5 keys); `INDICATOR_TEXTS[standing][code].description` for 5 standings × 15 codes.

- [ ] Step 1: failing tests
  - seed: each of the 5 standings has 22 indicators; no standard description equals `PENDING_TEXT`; `professional:standard:1.1` description equals the transcription; `senior_expert:standard:3.3` ends with `เป็นผู้นำและสร้างการเปลี่ยนแปลงในวงวิชาชีพ`; c3 has 10 items, 0 placeholders, item 10 text `มีวินัยและการรักษาวินัย`; `EXPECTED_LEVEL` has 5 keys and `senior_expert` paragraph contains `การสร้างการเปลี่ยนแปลง`.
  - grade/hr-summary: last label `ปรับปรุง`.
  - hr-indicators copy test: `beforeMount` removes the `senior_professional` set first, then copying still gives 22.
  - pa-page: teacher-a (professional) challenge section shows `การแก้ไขปัญหา การจัดการเรียนรู้และพัฒนาคุณภาพการเรียนรู้ของผู้เรียน`.
  - documents: PA document part 2 shows the same paragraph.
- [ ] Step 2: run, expect FAIL.
- [ ] Step 3: implement (copy texts from `/tmp/ocr/final/*.json`; drop the abridged NONE/PROFESSIONAL tables; keep suggestion chips logic).
- [ ] Step 4: run whole suite, expect PASS.
- [ ] Step 5: commit `feat(seed): official indicator, องค์ 3 and expected-level texts for 5 standings`.

### Task 2: Credentials and mock auth API

**Files:**
- Create: `frontend/src/utils/sha256.js` (sync SHA-256 → hex; seed is built synchronously)
- Create: `frontend/src/domain/password.js` (`passwordProblem(pw, current?) → string|null`, `generateTempPassword()`, `generateBackupCodes(n=10)`, `generateTotpSecret()` base32 16 chars)
- Modify: `frontend/src/mocks/seed/users.js` (`DEMO_PASSWORD = 'Demo1234'`; demo list gets `username`; drop `not-found`; add `first-login` → `u-t12`)
- Create: `frontend/src/mocks/seed/credentials.js` (`buildCredentials(users)`: username = email local part, demo users have password `DEMO_PASSWORD` + 2FA enabled, `u-t12` must change password and has no 2FA, `u-admin` has 10 backup codes hashed)
- Modify: `frontend/src/mocks/seed/index.js` (add `credentials`)
- Modify: `frontend/src/api/mock/db.js` default key `bncc-pa-mock-v2`; `frontend/src/stores/auth.js` session key `bncc-pa-session-v2`
- Modify: `frontend/src/api/mock/auth.js`, `frontend/src/api/http/auth.js`, `frontend/src/api/mock/admin.js` (new/imported users get a credentials row with no password)
- Modify: `frontend/src/config/policy.js` (`passwordLogin: true`, `loginMaxAttempts: 5`, `loginLockMinutes: 15`, `passwordMinLength: 8`, `backupCodeCount: 10`)
- Test: `tests/utils/sha256.test.js`, `tests/domain/password.test.js`, `tests/api/auth.test.js`, `tests/seed/seed.test.js`, `tests/api/db.test.js`, `tests/features/storage-health.test.js`

**Interfaces (mock and http, same names):**
- `login(username, password)` → `{ status: 'ok', user, next: 'change_password'|'setup_2fa'|'two_factor' } | { status: 'invalid' } | { status: 'locked', minutes } | { status: 'disabled' }`
- `changePassword(userId, newPassword)` → `{ next: 'setup_2fa'|'two_factor' }`, throws `ApiError('VALIDATION', message)`
- `startTwoFactorSetup(userId)` → `{ secret, otpauthUrl, accountLabel }`
- `confirmTwoFactorSetup(userId, code)` → `{ ok: boolean, backupCodes: string[] }` (codes only for admins)
- `verifyTwoFactor(userId, code)` → `boolean` (admins may also use an unused backup code; it is consumed)
- `listAccounts({ q })` → `[{ id, name, username, roles, departmentName, status, hasPassword, twoFactorEnabled, mustChangePassword, locked }]`
- `resetPassword(actorId, userId)` → `{ tempPassword }`; `resetTwoFactor(actorId, userId)` → `true`; both throw `ApiError('FORBIDDEN')` for self, and for HR acting on an admin
- `listDemoAccounts()` adds `username`; `loginDemo` removed.

- [ ] Step 1: failing tests — sha256 vectors (`''`, `'abc'`); password rules; api: wrong password → invalid with same shape as unknown user; 5 failures → locked, 6th with right password still locked; disabled user with right password → disabled; first-login → change_password → setup_2fa → confirm `123456` → ok; admin confirm returns 10 codes; backup code works once; reset password returns temp that logs in with `next: 'change_password'`; HR cannot reset admin; self reset forbidden; audit rows written; no returned object contains `hash`, `salt`, `secret`, `backupCodes` keys.
- [ ] Step 2: run, expect FAIL. Step 3: implement. Step 4: run whole suite (login pages still use `loginDemo` → expect auth feature tests to fail only; mark them for Task 3). Step 5: commit `feat(auth): credentials, lockout, 2FA setup and resets in mock API`.

### Task 3: Login flow UI

**Files:**
- Modify: `frontend/src/stores/auth.js` (`login`, `changePassword`, `startTwoFactorSetup`, `confirmTwoFactorSetup`, `verifyTwoFactor` for all roles; computed `needsPasswordChange`, `needsTwoFactorSetup`, `needsTwoFactor`, `pendingPath`; persist step flags; remove `loginDemo`, `notFoundEmail`)
- Modify: `frontend/src/router/access.js` (pending-step redirects for app pages and step pages)
- Modify: `frontend/src/router/routes.js` (add `/login/change-password`, `/login/2fa-setup`; remove `/login/not-found`)
- Rewrite: `frontend/src/features/auth/LoginPage.vue` (form; demo cards fill the form; note `ลืมรหัสผ่านหรือเปลี่ยนโทรศัพท์ ติดต่องานบุคลากร`)
- Create: `frontend/src/features/auth/ChangePasswordPage.vue`, `frontend/src/features/auth/TwoFactorSetupPage.vue` (QR via `qrcode.toDataURL`, manual key, 6-digit confirm, admin backup codes once with a "บันทึกแล้ว" button)
- Modify: `frontend/src/features/auth/TwoFactorPage.vue` (all roles; admin link `ใช้รหัสสำรอง`)
- Delete: `frontend/src/features/auth/AccountNotFound.vue`
- Modify: `tests/helpers/mountPage.js` (log in with username + `DEMO_PASSWORD`, pass 2FA by default; `twoFactor: false` keeps the user at the 2FA step)
- Test: `tests/features/auth.test.js` (rewrite), `tests/router/access.test.js`

- [ ] Step 1: failing tests — login page has username + password inputs, no Google/SSO text, 8 demo cards; clicking a demo card fills both inputs; submit wrong password shows the generic message; teacher-a: submit → `/login/2fa` (shows `รหัสตัวอย่าง 123456`) → `123456` → `/me/rounds`; redirect query kept through 2FA, external redirect ignored; teacher-e → 2FA → choose role; first-login → change password (weak password rejected with message) → 2FA setup shows QR `img` and manual key → `123456` → `/me/rounds`; admin setup path is not needed (seeded) but admin 2FA page offers backup code entry and a valid code passes; reload simulation: new pinia with stored session at 2FA step → visiting `/me/rounds` redirects to `/login/2fa`; visiting `/login/2fa` while password change pending redirects to `/login/change-password`.
- [ ] Step 2: FAIL. Step 3: implement + `npm i qrcode`. Step 4: whole suite PASS. Step 5: commit `feat(auth): password + Google Authenticator login for every role`.

### Task 4: Reset screens

**Files:**
- Create: `frontend/src/features/hr/AccountsPage.vue` (search by name/username, status chips, buttons `รีเซ็ตรหัสผ่าน` / `ออกรหัสชั่วคราว` / `รีเซ็ต 2FA`, confirm dialog, temp password shown once in a dialog with copy button)
- Modify: `frontend/src/router/routes.js`, `frontend/src/router/nav.js` (HR nav item `บัญชีผู้ใช้และรหัสผ่าน` → `/hr/accounts`; admin read-only group unchanged)
- Modify: `frontend/src/features/admin/users/UserDrawer.vue` (username read-only + the same two reset buttons for existing users)
- Test: `tests/features/hr-accounts.test.js`, `tests/features/admin-users.test.js`, `tests/router/access.test.js` (nav list)

- [ ] Step 1: failing tests — HR sees teacher rows with username; reset password shows a temp password once and audit row exists; after reset the teacher logs in with it and lands on change password; admin rows have no reset buttons for HR; reset 2FA makes next login go to 2FA setup; admin drawer shows username and both buttons; admin cannot reset self (buttons absent).
- [ ] Step 2: FAIL. Step 3: implement. Step 4: whole suite PASS. Step 5: commit `feat(hr): account reset screen; admin user drawer resets`.

## Closing checks

- `npm test` → all pass; `npm run build` → OK.
- Screenshots (Playwright, mobile + desktop): login, 2FA, change password, 2FA setup, HR accounts.
- Update `frontend/PROGRESS.md`; README §13 log line for the implementation (ask approval before editing README beyond the already-approved list).
