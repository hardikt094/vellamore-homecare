# Delivery Note: Vellamore Homeowner Request App

> Copy the text below into the recruitment email thread. Fill in the links in [brackets] before sending.

---

**Subject:** Delivered: Vellamore homeowner request app

Hi [Name],

The Vellamore homeowner request app is ready for your review.

**Links**

- Code: [GitHub repository link]
- AI work log: [link to AI_WORKLOG.md in the repository]
- Walkthrough video (Loom): [Loom link]

## What is complete

- **Homeowners** can sign in, submit a request with a title, description, and priority, see their own requests, filter them by status, and open any request to see its progress and full history.
- **New homeowners can create their own account** with their name, email, home address, and a password, then sign in. Each new account gets its own household, so it can never see anyone else's requests. (This was added beyond the original scope.)
- **Staff** can see requests from every household, filter them by status, and move each request forward: New, then In progress, then Complete.
- **Safeguards work and are tested.** Homeowners can only see their own household's requests, even with a direct link to someone else's. Only staff can change a status, only one step forward at a time. Every change records who made it and when.
- **It works on phones and desktops**, and can be used with a keyboard alone and with screen readers.
- **75 automated checks pass**, including three that drive a real browser through the full journey, one of them starting from creating a new account.
- **An independent review** of the safeguards found no way around them. It did find five smaller issues, such as sign-in tokens appearing in server logs. All five are fixed and covered by new checks.

## What is mocked or simplified

- **Accounts are not verified.** Anyone can register with any email address, and there is no password reset or single sign-on yet. Three demo accounts are also included for review.
- **All data is made up.** It runs on a local computer with a simple built-in database. It is not hosted online.
- **No notifications.** Homeowners see updates when they open the app.

## Is it ready for stakeholder review?

**Yes.** It is ready for you and your team to try the full journey on a local computer, using the setup steps in the README (three commands). It is not ready for real homeowners or real data.

## What remains before a production release

1. **Real sign-in:** email verification for new accounts, password reset, a proper identity provider, and the ability to sign people out remotely.
2. **Hosting:** a secure hosted environment, a production database, backups, monitoring, and error alerts.
3. **Security and privacy review:** an independent security test and a privacy review of the homeowner data stored.
4. **Scale features:** page-by-page lists, search, and sorting once there are many requests.
5. **Agreed next phase:** photo uploads and SMS notifications, as discussed in my midpoint update.

## Time spent

[Total] hours, within the 6-hour limit. The README has the breakdown.

Thank you for the opportunity. I am happy to walk through any part of it.

Best regards,
[Your name]
