# Switching on the paywall (Paystack)

The paywall is built but OFF. Nothing changes for students until step 6.

## What students get
- Free: the first topic of every course (lesson + practice), XP, badges, daily challenge.
- Paid (one payment = one semester, 150 days by default): every topic, plus the timed course tests.
- Admins always have full access. Admin "Switch to paid" in the Admin page still works (use it for transfer payments).

## Steps
1. **Publish the new rules.** Firebase console > Firestore Database > Rules. Paste the rules from `firestore.rules` (they add a `payments` block) and click Publish.
2. **Paystack account.** Sign up at paystack.com, finish business verification. Start in Test mode.
3. **Vercel > Settings > Environment Variables** (Production), then Redeploy:
   - `PAYSTACK_SECRET_KEY` = your secret key (starts `sk_test_` first, `sk_live_` later). Mark it Sensitive.
   - `SEMESTER_PRICE_NGN` = price in naira, e.g. `2000`. This is the ONLY place the price lives.
   - `SEMESTER_DAYS` = optional, default 150.
   - `APP_URL` = optional, e.g. `https://firstclassng.vercel.app` (where Paystack sends students back).
4. **Paystack dashboard > Settings > API Keys & Webhooks.** Set Webhook URL to `https://firstclassng.vercel.app/api/paystack-webhook`. (Students are unlocked when they return from payment; the webhook is the backup if they close the page.)
5. **Firebase > Authentication > Settings > Authorized domains:** make sure `firstclassng.vercel.app` is listed.
6. **Test with a non-admin account** using Paystack test cards (Paystack docs list them). Pay, return to the app, confirm topics unlock and the Admin log shows a payment.
7. **Go live:** switch to `sk_live_` key, then add `VITE_PAYWALL_ON` = `1` and Redeploy. To turn the paywall off again, delete that variable and redeploy.

## Before you charge real people
- Tell existing students first (the site currently says everything is free).
- Vercel Hobby plan is for non-commercial use. Check Vercel's terms; if you charge, you may need to move to the Pro plan.
- Paystack takes a fee per payment (about 1.5% + a flat fee on larger amounts), so price with that in mind.
- Content files are static, so a technically skilled person could read locked content from the site files. Fine for launch; we can harden it later by serving paid content only through the server.
