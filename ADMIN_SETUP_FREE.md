# Admin setup on the free Firebase plan (no card, no terminal)

This gives you a working **Admin page** (student count, course chart, student list) without upgrading Firebase and without running any commands. Everything is done in the Firebase console in your browser.

**What works:** seeing students and how the app is used.
**Reset password, Block, Delete and the Free/Paid switch** run on Vercel instead. Finish this guide, then follow `ADMIN_SETUP.md`.

---

## Step 1. Make sure your admin account exists
1. Open https://first-class-lovat.vercel.app and sign up with your admin number typed exactly as `09121192596` (digits only, starting with 0). Skip this if you already did.

## Step 2. Copy your User UID
1. Go to https://console.firebase.google.com and open project **firstclass-887f7**.
2. Left menu: **Build, then Authentication, then Users**.
3. Find `09121192596@firstclass.app`. Copy the value in the **User UID** column (a long mix of letters and numbers).

## Step 3. Make yourself an admin
1. Left menu: **Build, then Firestore Database, then the Data tab**.
2. Click **Start collection**. Collection ID: `admins` (all lowercase). Click Next.
3. **Document ID:** paste your User UID.
4. Add one field: name `role`, type `string`, value `owner`. Click **Save**.

(Do the same for the second number, `07068414492`, if that person has registered: copy their UID and add another document in `admins`.)

## Step 4. Publish the security rules
1. Still in Firestore Database, open the **Rules** tab.
2. Delete everything in the box and paste exactly this:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAdmin() {
      return request.auth != null
        && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }

    match /users/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || isAdmin());
      allow create: if request.auth != null && request.auth.uid == uid
        && !request.resource.data.keys().hasAny(['plan', 'planUntil', 'planSetAt', 'disabled']);
      allow update: if request.auth != null && request.auth.uid == uid
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['plan', 'planUntil', 'planSetAt', 'disabled']);
      allow delete: if false;
    }

    match /admins/{uid} {
      allow get: if request.auth != null && request.auth.uid == uid;
      allow list, write: if false;
    }

    match /payments/{ref} {
      allow read: if isAdmin();
      allow write: if false;
    }

    match /adminLog/{id} {
      allow read: if isAdmin();
      allow write: if false;
    }
  }
}
```
3. Click **Publish**.

These rules let each student read and change only their own data, and let admins read everyone's. Nobody can make themselves an admin from the app.

## Step 5. Check it
1. Open the app, **log out, then log in** with your admin number.
2. A few seconds after the dashboard loads, an **Admin** link appears in the top bar (refresh once if not).
3. Open **Admin**. You should see the student count and list.

If the Admin link does not appear: check the document ID in `admins` matches your UID exactly (no spaces), then log out and in again.

If the page says "Could not load the student list": the rules were not published. Repeat Step 4.

## Later
- **Add an admin:** add another document in `admins` with their UID.
- **Remove an admin:** delete their document in `admins`.
- **Upgrade later:** if you move to the paid plan, follow `ADMIN_SETUP.md` to switch on password resets and blocking.
