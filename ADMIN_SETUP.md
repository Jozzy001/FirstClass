# Admin setup (Vercel, free, no card, no terminal)

Reset password, Block, **Delete account** and **Free/Paid switch** all run on Vercel (`api/admin.js`).
Firebase stays on the free Spark plan. Do these steps once, in your browser.

## Step 1. Make yourself an admin
Follow Steps 1 to 4 of `ADMIN_SETUP_FREE.md` (create the `admins` document and publish the rules).
Publish the **new** `firestore.rules` from this folder: it stops students from giving themselves the paid plan.
(If you registered 09121192596 or 07068414492, you also become admin automatically at your next login once Step 3 is done.)

## Step 2. Download a service-account key
1. Firebase console, project **firstclass-887f7**, the gear icon, **Project settings**.
2. Tab **Service accounts**, button **Generate new private key**, confirm. A `.json` file downloads.
3. Keep it secret. Never put it in GitHub, WhatsApp or email. Anyone with it can read and delete all student data.

## Step 3. Give the key to Vercel
1. vercel.com, open the FirstClass project, **Settings**, **Environment Variables**.
2. Name: `FIREBASE_SERVICE_ACCOUNT`
3. Value: open the downloaded file in Notepad, select everything, copy, and paste the whole thing.
4. Tick Production (Preview is optional). Click **Save**.
5. Go to **Deployments**, open the latest one, **...** menu, **Redeploy**. (Env vars only apply to new deployments.)

## Step 4. Check it works
1. Log in to the app as an admin, open **/admin**, open a test student, press **Reset password**.
2. If you see "The admin tools are not switched on yet", Step 3 was missed or not redeployed.

## What each button does
| Button | Effect |
|---|---|
| Reset password | Sets a temporary password, signs the student out everywhere, asks them to choose a new one. |
| Block / Unblock | Stops or restores login. Their data is kept. |
| Switch to paid / Make free | Sets `plan` on their profile. Optional end date (30 days to 1 year); a paid plan then drops back to free by itself. No payment is taken. |
| Delete account | Erases login, profile and progress for good. You must type their phone number or name. They can sign up again later as a new student. |

## Safety notes
- Every action checks the caller's login token and the `admins` list on the server. Students cannot call these.
- Students cannot edit `plan`, `planUntil` or `disabled` on their own profile (see `firestore.rules`).
- Every action is recorded under "Recent admin actions". Passwords are never logged.
- If the key ever leaks: Firebase console, Service accounts, Manage service account permissions, delete that key, make a new one, update Vercel.
- Free limits: Vercel Hobby allows 1,000,000 function calls a month. Admin use is a tiny fraction.

## Note on plans
The app records who is paid or free, but **no content is locked behind the paid plan yet** (the "Premium" tag on topics is only a label). Decide what paid students get, then it can be switched on.
