# Put Alma Online on Cloudflare (free, no card)

Why: some networks in Nigeria cannot reach Vercel's address. Cloudflare has a server in Lagos and is
reachable on almost every network. Students open the app on Cloudflare. Everything that needs the
server (admin actions, referral check, payments later) keeps running on Vercel, and Cloudflare
passes those requests along. Nothing about your Vercel project is deleted.

## 1. Create the Cloudflare project (about 10 minutes)
1. Go to dash.cloudflare.com and sign up (free, no card needed).
2. Left menu: **Workers & Pages** -> **Create** -> **Pages** tab -> **Connect to Git**.
3. Connect your GitHub account and choose the **FirstClass** repository.
4. Fill the build settings exactly:
   - **Framework preset:** None
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Open **Environment variables** (Production) and add:
   - `API_ORIGIN` = your current Vercel address with https and no slash at the end,
     e.g. `https://firstclassng.vercel.app`
   - `NODE_VERSION` = `20`
6. Click **Save and Deploy**. When it finishes you get an address like `alma-online.pages.dev`.

## 2. Test it on the network that has the problem
Open the new `.pages.dev` address on the phone or network where Vercel fails.
If it opens, that is the proof it works for you. If it does NOT open on that network, stop and tell me,
because then we use a different host (Netlify) instead.

## 3. Let Firebase accept the new address (or login breaks)
Firebase console -> **Authentication** -> **Settings** -> **Authorized domains** -> **Add domain**
-> type `alma-online.pages.dev` (your real address, no https). Leave the Vercel one there.

## 4. Test the app on the new address
Sign up with a test number, log in, open a course, finish a topic test, open the admin page.
If the admin page or sign-up says "The server is not connected yet", `API_ORIGIN` is missing or wrong:
fix it under Settings -> Environment variables, then **Retry deployment**.

## 5. Tell students the new address
- Students who installed the app from the old address must install again from the new one
  (a new address is a new app to the phone), and log in again.
- Flashcards and timetable are saved on each phone for one address only, so they start empty on the new one.
- Do not print flyers with the .pages.dev address. Buy your real domain first, then attach it to
  Cloudflare (Pages project -> Custom domains), and print that.

## Notes
- Free plan limits: 500 builds a month and 100,000 server requests a day. You are far below both.
- Every time you push to GitHub, Cloudflare rebuilds by itself, just like Vercel did.
