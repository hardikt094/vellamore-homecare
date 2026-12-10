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

Only the photo uploads and SMS question below: please pick one of the options at the end of this email. Everything else continues on the assumptions from my kickoff email.

## Your request: photo uploads and SMS notifications

Thank you for raising this. Both are useful, and both are bigger than they look. Here is what each involves.

**Photo uploads** need a safe place to store files, limits on file size and type, protection so homeowners only see their own photos, and handling for slow or failed uploads on mobile. Estimate: about 0.5 extra day.

**SMS notifications** need an SMS provider account (a monthly and per-message cost), collecting and checking homeowners' phone numbers, their consent to receive texts, an opt-out, and handling for messages that fail to send. Estimate: about 0.5 day, plus provider setup time on your side.

## Available options

| Option | What you get | Extra time | Extra cost | Effect on delivery |
| ------ | ------------ | ---------- | ---------- | ------------------ |
| **A. Deliver now, add both later** | The current build, on time. Photos and SMS become a follow-up phase. | None now | None now | On time |
| **B. Add photo uploads now, SMS later** | Homeowners can attach photos to a request. SMS waits until a provider and consent wording are agreed. | About 0.5 day | None | About 0.5 day later |
| **C. Add both now** | Photos and SMS texts on every status change. | About 1 day, plus your provider setup | Monthly and per-message SMS fees | At least 1 day later, and only once your provider account is ready |

## Recommendation

I recommend **Option A**, with photo uploads as the first item of the next phase.

- **The current build is complete and tested.** Delivering it now lets your team try the real workflow and give feedback before we add anything to it.
- **Photo uploads are the more valuable of the two.** A photo helps staff understand a problem before a visit, and it has no running cost. It is a well-understood half day of work, so it is a good first follow-up.
- **SMS depends on decisions only you can make:** which provider to use, the budget for message fees, and the consent and opt-out wording homeowners will see. Building it before those are settled risks rework. Once they are agreed, it is about half a day.
- **Email notifications could come first.** They tell homeowners when a request moves forward without per-message fees or phone number collection. I am happy to estimate this if it interests you.

If you would rather have photos in this delivery, Option B is a safe choice and I can start right away. Please reply with A, B, or C, and I will plan the work accordingly.

Best regards,
Hardik
