# Free mode and the exam countdown: one-time setup

You do this once. After that, everything is done from the Admin page.

## 1. Publish the new Firestore rules (2 minutes)
1. Open the Firebase console, then your FirstClass project, then Firestore Database, then the **Rules** tab.
2. Replace everything with the contents of `firestore.rules` from this project.
3. Press **Publish**.

This only adds a `config` section that lets signed-in students READ the settings. Nobody can change them from the app; only the admin tools can.

## 2. Push the code
Push to GitHub as usual. Vercel redeploys on its own.

## 3. Use it
Sign in with your admin number, open **Admin**, and at the top of the page:
- **Free mode**: press the button, then confirm. Press it again any time to bring the paywalls back. It changes for every student within seconds, no app update needed.
- **Exam countdown**: pick the date, press **Save countdown**. **Hide countdown** removes it.

## Notes
- The countdown starts as Monday 1 February 2027, the date in UNIBEN's published 2026/2027 calendar (exams for all faculties run 8 to 20 February, GST 22 to 24 February). That calendar was reported by a third-party site, so check it against the university's own notice and change the date from Admin if it differs.
- Students who already paid keep their plan when free mode is turned off.
- If the Admin page says students cannot receive the settings, step 1 has not been done yet.
