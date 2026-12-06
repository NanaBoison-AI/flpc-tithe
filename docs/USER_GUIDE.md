# Staff guide

## Dates
Everywhere the app shows or exports a date (lists, SMS messages, CSV, Excel and PDF files, the audit log) it is written **day/month/year**, for example 08/03/2026. The date pick-boxes you tap or type into follow your phone's or computer's own regional settings, which the app cannot change; if yours shows month first, change the region/language in your device settings.

## Signing in
Open the app, enter your email and password, and tap **Sign in**. Forgot your password? Tap **Forgot password?** and follow the email. You are signed out automatically after 30 minutes without activity.

## Recording tithes (everyone)
1. Tap **Record**.
2. **Member:** type a name, phone number or member number and tap the right person. If they are not in the list, tap **＋ Add “…” as a new member**, fill in the name and phone (member number is optional), and tap **Add & select**. They are saved as a member and selected for this tithe. Duplicate phone numbers or member numbers are rejected.
3. **Amount** (in cedis), **Payment date** (today by default; change it for back-dated entries; future dates aren't allowed), **Method** and optionally a **Reference** or **Note**.
   - **Tithe month(s)** (required): the month this payment is *for*. It starts as the payment date's month. If the payment is for another month (for example, paid in January for December), or for several months, tap the months to select or unselect them. Use the arrows to move between years. Selected months show as tags above the grid; tap a tag to remove it. At least one month must stay selected.
4. Tap **Save & send SMS**. The member gets an SMS, and the entry appears under *Today's entries* with an SMS badge.
   - Tick **Don't send SMS (you can send it later)** to save without messaging the member. Later, tap **Send SMS** next to that entry (on the Record screen for today's entries, or on **Records** for any date). The message uses the month's template for the payment date, and the member's monthly total at the time you send.
   - A yellow warning means this member already has the same amount on the same date. You can still save it if it's genuine.

**Many entries at once:** fill in each person and tap **Add to batch**. When you're done, tap **Submit all**. Every entry is saved; if one fails, the others still go through and the failed one stays in the list so you can fix it.

**If an SMS fails:** the tithe is still saved. The badge shows *SMS failed*; tap **Retry SMS**. Tapping twice will not send two messages.

The total for the day (count and amount) is shown above the list.

## Looking up records and exporting
- **Records** shows payments for a period. Pick *This month*, *Last month*, *This year* or *Custom* dates. You can also filter by member, payment method, status and SMS status. The count and total are shown at the top.
- **Voided** payments are hidden by default; choose *Include voided* to see them. They are clearly marked and are never counted in totals.
- **Exporting** (administrators and finance only; recorders can view records but not export them): tap **Export Data** at the top of the Records page. A window walks you through three steps:
  1. **What to export:** *All members who paid* (every payment in the period, with a summary and a subtotal per member) or *One member's statement* (a clean statement you can give to the member).
  2. **Period:** *This month*, *Last month*, *This year* or custom dates (the dates from the page are filled in for you). For a statement, choose the member. Tick *Include voided records* if you want them shown (marked, and never counted in totals).
  3. **Format:** PDF, Excel (XLSX) or CSV. Check the summary, then tap **Download**. When it finishes you can tap **Export another** or **Close**.
  Every export is recorded in the audit log.
- **Not paid:** the **Not paid** page lists active members with no payment in a chosen month (administrators and recorders; administrators can also export it).

## Members
Everyone can search members and add a new one from the Record screen. Administrators and finance can also add, edit and deactivate members from the **Members** page. Only administrators can import a list from a CSV file (columns: `name`, `phone`, optional `member number`). The import shows a preview first, flags problems row by row, and lets you download an error report. Duplicate phone numbers and member numbers are rejected.

## Finance staff
Finance accounts can do everything on the Record, Records and Members screens that a recorder can, plus: **edit a member** (name, phone, member number) and **deactivate or reactivate** them, **edit a record** (amount, date, method, reference, note) and **void a record** (a reason is required; the record is kept and clearly marked). Every change is logged in the audit trail. Finance accounts can also **export data**, and use **SMS templates** and **SMS logs** (see below). They do not see the Not paid, Audit log or Settings pages, and cannot import members.

## Administrators and finance
**Correcting a mistake:** on *Records*, tap **Edit** to fix the amount, date, method, reference or note, or **Void** (a reason is required) and record a new entry. Nothing is ever deleted, and every change is in the **Audit log**.

**Changing the monthly SMS message** (administrators and finance):
1. Open **SMS templates** and choose the month (or tap *Edit default template* for the message used when a month has none).
2. Type the message. Tap the placeholders to insert them: `{name}`, `{firstName}`, `{amount}`, `{currency}`, `{date}`, `{month}` (the tithe month(s) of the payment, e.g. March, or January, February and March), `{year}` (the year of the payment date), `{churchName}`, `{total_this_month}` (the member's total for the month including this payment).
3. Check the preview and the character counter. One SMS is 160 characters (70 if the message contains special characters). Longer messages cost more credits.
4. Tap **Save template**. Unknown placeholders are rejected.

A tithe uses the template for the month of its **payment date**, falling back to the default.

**SMS logs** (administrators and finance): see every message sent, filter by date, status or member, and use **Retry all failed**. The dashboard shows your **SMS balance** and warns when it's low; top up your mNotify account when you see it.

**Settings** (administrators only): church name (used in messages) and timezone. The SMS sender ID is shown but can only be changed by whoever manages the server.
