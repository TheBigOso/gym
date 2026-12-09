# GYM-227 and GYM-228: Create account and Forgot password open their own steps

Branch `gym227-signup-screens` from origin/main 45273b5. Not pushed.

Ryan asked on 2026-12-08, by voice while testing on his Pixel: "When I press Create account, a screen should pop up asking me to put in my email address and my password. And when I press Forgot password, it should ask me to type in the email address, the exact same way as Create account. Can we create that right now?"

## What changed
- `gymbro/src/app/sign-in.tsx`
  - The sign-in form keeps Apple, Google, Facebook, the Email and Password boxes, Sign in, Forgot password?, Create account and the email link. The 13 or older box moved to the Create account step.
  - Create account opens a Create account step on the same screen, in the same look: Email, Password with the password rule under it, "I am 13 or older", the Create account button and Back to sign in.
  - Forgot password? opens a Forgot password step: one line saying what happens, Email, Send reset link and Back to sign in.
  - The email is shared by every step, so what was typed on one is there on the next, both ways. The password typed on the sign-in form is not carried into Create account.
  - Back to sign in, and the Android back button, return to the sign-in form.
  - Focus: Forgot password starts in the Email box. Create account starts in the Password box when a good email was carried over, otherwise in the Email box. Enter in the Create account Email box moves to Password; Enter in Password presses Create account; Enter in the Forgot password Email box sends. A failed check puts the cursor back in the box at fault. Back to sign in (or Android back) puts the cursor in the sign-in Email box on the web, so keyboard and screen reader users are not dropped at the top of the page (validation fix). Every box has its label as its screen reader name; each step has a heading and a message line that is read out when it changes.
  - Server on: Create account calls auth.signUp. With no session back it shows "Check your email to confirm your account." An email that already has an account shows "An account with this email already exists. Sign in, or reset your password if you forgot it." with Sign in and Forgot password? links beside it. Forgot password calls resetPasswordForEmail with the same redirect as before and shows "Check your email for a link to set a new password." Buttons read "Creating account..." and "Sending..." while waiting.
  - Switch off: Create account goes on to pick a profile name (the existing stand-in). Forgot password shows the confirmation with the stand-in note.
- `gymbro/src/auth/server.ts`
  - signUp: a user with no identities and no session (Supabase's answer for an email that is already registered, with email confirm on) is a refusal with the code `user_already_exists` and the plain message above.
  - `authErrorMessage(error, sendsEmail)`: `over_email_send_rate_limit` always reads "Too many emails just now. Try again in a few minutes."; on the calls that send an email (Create account, the email link, Forgot password) any 429 does too. Other 429s keep "Too many tries".
  - confirmEmail now reads "Check your email to confirm your account."
- `gymbro/src/auth/rules.ts`: `messages.passwordRuleHint`, the one line rule shared by Create account and Set a new password (`new-password.tsx` now reads it).
- `scripts/e2e/check-e2e.py`: its Create account step follows the new flow (open the step, then password, the box, Create account). Not run here (needs the local switch-on stack).
- `frontend-tickets.md`: GYM-227 and GYM-228 (the numbers were free).

## How to test
Switch off, test build:
```
cd gymbro
flock -o /tmp/gym-heavy.lock env -u EXPO_PUBLIC_USE_SERVER EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear
nohup node node_modules/expo/bin/cli serve --port 8270 > /tmp/serve-8270.log 2>&1 &
GYM_BASE=http://localhost:8270 flock -o /tmp/gym-heavy.lock python3 scripts/check-sign-in.py phone 1
```
Server on (not done here): on the dev project, Create account with a new email shows the confirm message; again with the same email shows the "already exists" message and its two links; Forgot password sends the reset link.

## Checks (all 0 failed)
| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npx eslint . --max-warnings 0` | clean |
| `check-auth-server.py` | 31 checks, 23 unit tests (3 new: already registered with confirm on, taken email with confirm off, the email limit on all three email calls) |
| `check-sync.py 3 --bundle dist` (fresh switch-off export) | 657 checks, bundle checked |
| `check-sign-in.py` phone / tablet / desktop | 165 / 166 / 166 checks (after the validation fix: focus after Back) |
| `check-shell.py phone 1` | 402 checks |
| `scripts/release/release-check.sh` | passed, 51 files scanned, 0 hits |

## Proof
Screenshots at 390x844 (phone), 1024x768 (tablet) and 1440x900 (desktop), switch off, test build, in `docs/changes/media/GYM-227-signup-screens/`:
- `create-account-phone.png`, `create-account-tablet.png`, `create-account-desktop.png`: the step as it opens, with the email carried over.
- `create-account-rule-*.png`: a short password refused with the rule message.
- `forgot-password-phone.png`, `forgot-password-tablet.png`, `forgot-password-desktop.png`: the step as it opens.
- `forgot-password-sent-*.png`: the stand-in confirmation.

## Left and open questions
- The "already exists" message tells anyone who types an email whether it has an account. Ryan asked for this plainly; the sign-in form itself still gives one message for a wrong email or password (GYM-97).
- Fixed on 2026-12-09 (see below): the web browser's own back button used to leave Sign in instead of closing a step.
- Not tried on a phone (GYM-227.1, GYM-228.1). With the server on, the local stack now drives it (GYM-222 step 10).

## 2026-12-09: browser back closes the step (branch overnight-dec9)
- 4a31869 `gymbro/src/app/sign-in.tsx`: on the web the open step is in the address, `/sign-in?step=create` or
  `/sign-in?step=forgot`. Opening a step from the sign-in form adds one browser entry, so the browser's back button
  returns to the sign-in form (email carried, cursor in the Email box) and forward opens the step again. The Back
  link goes back over that entry, or only takes the step out of the address when it was there from the start (a
  reload or a link, which opens the step). Create account to Forgot password (the "already exists" link) keeps the
  same entry. When a new account goes on to pick a profile name, or the server takes over, the step leaves the
  address, so browser back from Home does not reopen Create account. Phones keep local state; Android back
  (BackHandler) and the Back link work as before. The look is unchanged, so the screenshots are unchanged.
- `check-sign-in.py`: browser back and forward on both steps, the address, the focus, one history entry for the
  step, `?step=` links, and the address on the name step (182 / 183 / 183 checks, 0 failed).
- 4440d34 `scripts/e2e/check-e2e.py`: the same with the server on (the name step, and browser back from the
  Forgot password step reached through the "already exists" link).
