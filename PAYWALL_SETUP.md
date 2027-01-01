# Switching on the paywall (Paystack)

The paywall is ON by default (first topic free, the rest locked). Students pay by bank transfer using the details in `src/data/bank.js`. Paystack (steps below) comes later, once you have a domain. To switch the paywall off in an emergency, add `VITE_PAYWALL_ON` = `0` in Vercel and redeploy.

As an admin you always see everything unlocked. To see what students see, open Account and tap "View as a student".

## What students get
- Free: the first topic of every course (lesson + practice), XP, badges, daily challenge.
- Paid (one payment = one semester, 150 days by default): every topic, plus the timed course tests.
- Admins always have full access. Admin "Switch to paid" in the Admin page still works (use it for transfer payments).

## Steps (Alma Online, with the Cloudflare address in front)
Your app is opened at `https://almaonline.jozzy.workers.dev` (Cloudflare). The payment code runs on Vercel at `https://almaonline.vercel.app`. Cloudflare passes `/api/...` to Vercel.

1. **Publish the rules.** Firebase console > Firestore Database > Rules. Paste `firestore.rules` and click Publish.
2. **Paystack account.** Sign up at paystack.com and finish business verification. Start in Test mode.
3. **Vercel > Settings > Environment Variables** (Production), then Redeploy:
   - `PAYSTACK_SECRET_KEY` = secret key (`sk_test_...` first, `sk_live_...` later). Mark it Sensitive.
   - `SEMESTER_PRICE_NGN` = price in naira, e.g. `2000`. The ONLY place the price lives.
   - `SEMESTER_DAYS` = optional, default 150.
   - `APP_URL` = `https://almaonline.jozzy.workers.dev` (REQUIRED for you). Students must come back to the same address they logged in on. If this is left empty they can land on the Vercel address, where they are logged out and the payment page cannot confirm them.
   - `FIREBASE_SERVICE_ACCOUNT` must already be set (same as the admin tools).
4. **Paystack dashboard > Settings > API Keys & Webhooks.** Set the Webhook URL to `https://almaonline.jozzy.workers.dev/api/paystack-webhook` (and the Test webhook URL the same). Do not set a Callback URL there; the app sends its own.
5. **Firebase > Authentication > Settings > Authorized domains:** list `almaonline.jozzy.workers.dev` and `almaonline.vercel.app`.
6. **Test mode run (use a non-admin account):**
   - Open `/unlock`. The price must show. If it shows the bank details instead, the Vercel variables are missing or not redeployed.
   - Tap Pay. Use a Paystack test card (Paystack docs list them). Return to the app.
   - You must land on "You're unlocked". Topics open. Admin page shows a payment line.
   - Pay a second time: the end date must move later (time is added, not replaced).
   - Close the tab right after paying and wait a minute: the webhook should still unlock the account.
7. **Go live:** switch the secret to `sk_live_...`, put the live webhook URL in the Live tab, Redeploy, then make one real small payment yourself and refund it from the Paystack dashboard.

### How a payment is kept safe
- The price is read only from Vercel, never from the app.
- The app and webhook only pass a reference. The server asks Paystack directly whether that reference succeeded, in naira, for the exact amount saved with it.
- Each reference unlocks an account only once, so repeat visits and repeat webhooks are harmless.
- A student cannot confirm someone else's payment.

### If a student says they paid but are not unlocked
Ask for the reference (the payment page shows a WhatsApp message that includes it). Opening `/payment/done?reference=THE_REFERENCE` while logged in as that student runs the check again. Or use Admin > Switch to paid.

## Before you charge real people
- Tell existing students first (the site currently says everything is free).
- Vercel Hobby plan is for non-commercial use. Check Vercel's terms; if you charge, you may need to move to the Pro plan.
- Paystack takes a fee per payment (about 1.5% + a flat fee on larger amounts), so price with that in mind.
- Content files are static, so a technically skilled person could read locked content from the site files. Fine for launch; we can harden it later by serving paid content only through the server.
