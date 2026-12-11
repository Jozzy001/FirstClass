# Promoters, referral codes and messages: setup

## 1. Publish the new Firestore rules (once, 2 minutes)
Firebase console, then Firestore Database, then **Rules**. Replace everything with the contents of `firestore.rules` from this project and press **Publish**. Until you do, promoter pages and messages show a "could not load" notice.

## 2. Push the code
Push to GitHub. Vercel redeploys on its own (it adds one new endpoint, `api/referral.js`, for the sign-up code check). No new Vercel variables are needed.

## 3. How you use it (all from the Admin page)
- **Make someone a promoter:** Admin, open the student in the list, press **Make promoter**. They get a code, a welcome message, and a Promoter page. They are asked to add their bank details.
- **Pay a promoter:** Admin, **Promoters**, open their row. Their bank details and what you owe are shown. Send the money from your bank, then press **Record payout**. Their balance goes down by that amount, and they get a message.
- **Commission amount:** at the top of the Promoters panel (default ₦500). Changing it only affects future first payments.
- **Upgrade a student by hand:** you are now asked to choose **Paid upgrade** (they paid you, so their promoter earns) or **Free upgrade** (a gift, no commission). Paystack payments always count as paid.
- **Messages:** the **Inbox** button on the Admin page. A student's "I'm interested" request from the promoter invite arrives there with a **Make promoter** button.

## Rules the system enforces
- A promoter earns once per student, on that student's **first** payment only.
- A code can be added only at sign-up, or within 24 hours after, and only before the student's first payment. Nobody can use their own code.
- Students can never write their own referral or promoter data. Only the server can.
- Promoters see a referred student's username, join date and paid status. Never phone numbers.
- A payout can never be recorded for more than the promoter is owed.
- Removing a promoter stops their code for new sign-ups. What they already earned is still owed.

## Messages: what to know
- Students message only you, and you reply from the Inbox. A red dot shows when something new arrives.
- There are no phone notifications yet; people see new messages when they open the app. WhatsApp stays best for urgent things.
- Limits: 1,000 characters per message, a short pause between messages, and 40 per student per day.
