# Scope Change Update: Vellamore Homeowner Request App
---

**Subject:** Scope Change update: Vellamore homeowner request app

Hi,

Here is where things stand. Work went faster than planned, so most of the build is already done.

## What works now

- **Homeowners** can sign in, submit a request with a title, description, and priority, see their own requests, filter them by status, and open any request to see its progress and full history.
- **Staff** can see requests from every household, filter them by status, and move each request forward: New, then In progress, then Complete.
- **The safeguards are in place and tested.** Homeowners only ever see their own household's requests, even with a direct link to someone else's. Only staff can change a status, and only one step forward at a time. Every change records who made it and when. Requests are stored in a database and are still there after a restart.
- **It works on phones and desktops**, and can be used with a keyboard alone and with screen readers. Errors and empty lists show clear messages.
- **82 automated checks pass**, including three that drive a real browser through the full homeowner-to-staff journey. To make sure the checks really work, I deliberately broke the safeguards and confirmed the checks caught it.
- **An independent review** of the safeguards found no way around them. It found five smaller issues, such as sign-in tokens appearing in server logs. All five are fixed and covered by new checks.
- **New homeowners can create their own account** (added beyond the original scope). Each new account gets its own household, so it can never see anyone else's requests. Accounts are not verified, so this is for the demo only. It did not affect the timeline.
- **Setup instructions and a summary of decisions** are written, and the code is on GitHub with automated checks running on every change.

## Decision needed

Only the photo uploads and SMS question below. Everything else continues on the assumptions from my kickoff email.

## Your request: photo uploads and SMS notifications

Thank you for raising this. Both are useful, and both are bigger than they look. Here is what each involves.

**Photo uploads** need a safe place to store files, limits on file size and type, protection so homeowners only see their own photos, and handling for slow or failed uploads on mobile. Estimate: about 0.5 extra day.

**SMS notifications** need an SMS provider account (a monthly and per-message cost), collecting and checking homeowners' phone numbers, their consent to receive texts, an opt-out, and handling for messages that fail to send. Estimate: about 0.5 day, plus provider setup time on your side.

Best regards,
Hardik
