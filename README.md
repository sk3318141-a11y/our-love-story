# Our Love Story — setup guide

This is a working starter website for personalised birthday surprise pages at ₹199.

## Run locally
1. Install Node.js 18 or newer.
2. Extract this ZIP and open a terminal in the `our-love-story` folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Create a Razorpay account at https://razorpay.com/ and complete its business/KYC onboarding.
6. In Razorpay Dashboard, use **Test Mode** first. Copy the Test Key ID and Test Key Secret into `.env`.
7. Set `BASE_URL=http://localhost:3000`.
8. Run `npm start` and open http://localhost:3000.

## Go live
1. Complete Razorpay account activation and enable the payment methods you want, including UPI if available for your account.
2. Switch to Live Mode and put the Live Key ID and Live Key Secret into the hosting provider's environment variables. Never put the secret in frontend code or share it in chat.
3. Deploy this Node.js app to a Node-compatible host. Set `BASE_URL` to your HTTPS domain.
4. This starter stores pages in `data/pages.json` and images in `uploads/`. Use a host with persistent storage mounted at the project folder, or replace this storage with a managed database/object-storage service before relying on it for real customers. Many free hosting plans erase local files on restart/redeploy.
5. Test a complete order before advertising.

## Important
- Price is fixed server-side at ₹199 (19,900 paise).
- The server verifies Razorpay's checkout signature before creating a page.
- Birthday pages expire after 90 days.
- The page unlocks immediately after successful checkout verification.
- The optional birthday date is currently saved as information; scheduled midnight locking is not implemented in this starter.
- Photo captions are currently blank by default; the gallery and upload flow work.
- Add a privacy policy, terms/refund policy, customer support contact, and consent/permission wording for photos before public launch.
- This starter is not yet a production-hardened multi-user SaaS: add rate limiting, robust persistent storage/backups, upload malware/content checks, admin order/refund tools, and webhook-based payment reconciliation before scaling.

Never share your Razorpay Key Secret, UPI PIN, OTP, bank password, or login credentials with anyone.
