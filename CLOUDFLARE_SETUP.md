# Put Alma Online on Cloudflare (free, no card)

Why: some networks in Nigeria cannot reach Vercel's address. Cloudflare has a server in Lagos and is
reachable on almost every network. Students open the app on Cloudflare. Everything that needs the
server (admin actions, referral check, payments later) keeps running on Vercel, and Cloudflare
passes those requests along. Nothing about your Vercel project is deleted.

## 1. Create the Cloudflare project (about 10 minutes)
Use your existing Cloudflare account (the same one as FOT).
1. Go to dash.cloudflare.com -> **Workers & Pages** -> **Create** -> **Import a repository** (Connect to Git).
2. Choose the **FirstClass** repository. Name the project `alma-online`.
3. Build settings:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy` (leave the default)
   - **Root directory:** leave empty (the app is at the top of this repository, not in a subfolder)
4. Under **Build variables** (not the runtime variables) add `NODE_VERSION` = `20`, and the same 6 `VITE_FIREBASE_*`
   values that Vercel has, because the app is built on Cloudflare now.
5. Click **Save and Deploy**. You get an address like `alma-online.<your-name>.workers.dev`.
   The file `wrangler.jsonc` already tells Cloudflare what to serve and where the server is
   (`API_ORIGIN`, currently `https://almaonline.vercel.app`). If your Vercel address is different,
   edit that one line and push.
   (Prefer the older **Pages** route? It works too: build command `npm run build`, output folder `dist`,
   and add `API_ORIGIN` as a variable.)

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

## 6. Payments and links (do this once the new address works)
In Vercel -> Settings -> Environment variables add `APP_URL` = your new Cloudflare address (https, no slash),
then redeploy on Vercel. This makes payment links and returns come back to Cloudflare, not Vercel.

## Notes
- Free plan limits: 500 builds a month and 100,000 server requests a day. You are far below both.
- Every time you push to GitHub, Cloudflare rebuilds by itself, just like Vercel did.
