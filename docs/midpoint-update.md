# Midpoint Update: Vellamore Homeowner Request App

> Copy the text below into the recruitment email thread. Check the items in [brackets] against where you actually are before sending.

---

**Subject:** Midpoint update: Vellamore homeowner request app

Hi [Name],

Here is where things stand at the halfway point.

## What works now

- **Requests are saved permanently.** Homeowner requests are stored in a database and are still there after a restart.
- **Sign-in works** for the three demo accounts (two homeowners and one staff member).
- **The safeguards are in place and tested.** Homeowners only ever see their own household's requests. Only staff can change a status, and only one step forward at a time: New, then In progress, then Complete. Every change records who made it and when.
- **39 automated checks pass.** They cover the full homeowner-to-staff journey, bad or missing information, invalid status changes, one homeowner trying to see another's requests, and homeowners trying to change a status. To make sure these checks really work, I deliberately broke the safeguards and confirmed the checks caught it.

## What remains

- The screens homeowners and staff will use: sign-in, the request form, the list with status filters, and the request detail page with its history
- Mobile layout, keyboard use, and clear messages for errors and empty lists
- Setup instructions, a delivery note, and the recorded walkthrough

## Risk

The main risk is time on the screens. Getting accessibility and mobile layout right takes care. If time runs short, I will put a working, accessible core first and leave visual polish for later, and I will say exactly what was left out.

## Decision needed

None right now. I am continuing on the assumptions from my kickoff email.

## Are we on track?

Yes. I expect to deliver as planned: [Day, Date] by [Time] IST.

## Your request: photo uploads and SMS notifications

Thank you for raising this. Both are useful, and both are bigger than they look. Here is what each involves.

**Photo uploads** need a safe place to store files, limits on file size and type, protection so homeowners only see their own photos, and handling for slow or failed uploads on mobile. Estimate: about 1 to 1.5 extra days.

**SMS notifications** need an SMS provider account (a monthly and per-message cost), collecting and checking homeowners' phone numbers, their consent to receive texts, an opt-out, and handling for messages that fail to send. Estimate: about 1.5 to 2 extra days, plus provider setup time on your side.

**Options:**

1. **Keep the deadline, add both as a next phase (my recommendation).** You get the core app on time, fully tested. We then plan photos and SMS properly, including the SMS costs and consent wording.
2. **Add photo uploads only and move the deadline by about 1 to 1.5 days.** SMS follows later.
3. **Add both and move the deadline by about 3 days,** plus time for SMS provider setup.

Squeezing either feature into the current deadline would mean cutting testing or accessibility work, and that is where problems reach homeowners. That is why I recommend option 1.

If you choose option 1, nothing changes in the current scope or timing. I have kept the design open so photos and notifications can be added later without rework.

Best regards,
[Your name]
