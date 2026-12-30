# A+ Daily Report

Mobile web app for A-Plus Karaoke (Gurugram, 2F & 3F) daily report uploads.

Live: https://interwisemode-ui.github.io/A-Sales/aplus-report/

Served from the `aplus-report/` subfolder of the `interwisemode-ui/A-Sales` GitHub Pages site
(the GitHub connection cannot create new repositories, so the app lives beside `a1.html`;
existing A-Sales files are untouched). Same `interwisemode-ui.github.io` origin as A-Sales, so devices
already approved for A-Sales are recognised automatically.

## What it does

- **7 report items per floor, per date**:
  1. Liquor In / Out
  2. Attendance — single slot: staff & manager attendance, multiple photos / memos at any time
  3. Purchase / Cash Book
  4. Sales Board — triggers a red **NEW** alert for Owners until viewed
  5. POS Sales Data
  6. Sales Receipts
  7. Keep Whiskey List
- **Floor switch (2F / 3F) + date navigation** (defaults to the current business day: IST date with a 06:00 IST rollover, so 00:00–05:59 IST belongs to the previous day)
- **Owner-only past sales slots**: for dates older than yesterday (business date), Sales Board (4), POS Sales Data (5) and Sales Receipts (6) are locked for Operators and every non-Owner (`isSlotLocked` → status shows `🔒 Owner only`, the slot sheet / viewer do not open). Owners see every date. Today and yesterday stay open to everyone; 1. Liquor In / Out, 2. Attendance, 3. Purchase / Cash Book, 7. Keep Whiskey List, 8. Incentive Note, 9. Maintenance and the Stock tab are never locked. This is an app-side UI guard only — Firebase Database rules and data are unchanged.
- **Slot sheet**: full-width photo/PDF cards, per-photo memo via the card's Add memo / Edit button (multi-line, on the card itself or in the full-screen zoom viewer), Take Photo (rear camera), Upload File (multiple photos/PDFs), and a stacked item memo log (text only, newest on top)
- **Owner tab**: 2F & 3F completion counts, per-item status, NEW Sales Board badge, copyable Missing summary, and a Settings sheet to rename users / change PINs / add users
- **Incen tab (Owner / Manager only)**: personal incentive split per closed room. Access guard `canAccessIncen()` = `me.role === 'owner' || me.role === 'manager'`; **Operator** (and every other role) never sees the tab and cannot open it from any path. Three sub-screens: (1) **Daily Rooms** — closed rooms of the selected date from A+ Management `/records` (read-only) with floor filter, `X of Y done` progress and parsed item chips; (2) **Quick Entry** — `RECEIPT SUMMARY` (quantity × menu price from the POS price table, non-incentive items shown small), `STAFF SPLIT` rows (Sel1 auto ₹200, Sel2 ₹0, `+ Add other staff`, numeric-keypad boxes for Coke / Beer / Food / Sel1; a room booker who is in `/config/staffList` but not in `/config/managerList` — WALKIN excluded, case-insensitive — gets an automatic `Book` card, merged with any saved `incentiveSplits` staff without duplicating) and a bottom-sheet safe calculator (own parser, no `eval`); **Quick Entry has no Mark as Done checkbox — every `Save Room` / `Request Edit` is saved with `status: 'done'`** (older saved `progress` splits still read as In progress until saved); (3) **Staff Ledger** — opens on the **All Staff** monthly summary (month select, `Search staff…` across `/config/staffList` + `/config/managerList`, `Total` / `A–Z` sort, Total Payout + Active Staff, one card per staff with Book · Coke · Beer · Food · Sel1, `Copy Summary`); tapping a card opens the per-staff monthly **card list** (Option A, no horizontal scroll): one card per room entry (`MM/DD · Room`, row total, subtle `›`), second line showing only non-zero items (Book amber, Sel1 blue, Coke / Beer / Food gray, `flex-wrap`), header `NBook / NSel` room counts from `/records` (booker rooms / Sel1 or Sel2 rooms), bottom Total card with the 5-category split, `← All Staff`, the staff dropdown, and **Copy Summary** for WhatsApp. Auto Book incentive comes from `/records` bookers + `/config/managerList` (DUE/WALKIN rooms = ₹0). Tapping a card opens that record's Quick Entry (by `recordKey` + date), and `←` / Android back return to that staff's personal ledger; Android back from the personal ledger returns to All Staff (`incenLedger` / `incenRoom` history layers). No pool / assigned / left amounts are shown anywhere. **Edit permission & Owner approval**: a saved room is editable directly only by an Owner; a Manager can only send an edit request (`Request Edit` → required `Reason for edit` → `Submit Edit Request`) for a room they originally entered, saved under `/aplusReport/incentiveEditRequests` without touching `incentiveSplits`. Other Managers see the room read only (`Read only · Entered by {name}`, inputs / Calc / delete / Save disabled). A pending request shows `Pending approval` on the room detail and Daily Rooms card; the Owner gets a `Pending Edits (N)` banner whose cards show `Reason:` + a `Before → After` diff with `Reject` / `Approve` (`Approve` applies `after` to `incentiveSplits` and stamps `approvedBy` / `approvedByName` / `approvedAt`; `Reject` updates only the request).
- **Chat tab**: Operator ↔ Owner messages with `@All` / `@name` chips, tap-to-reply quotes, and an unread NEW badge
- **Users**: 4-digit PIN login (remembered on the device). Every photo, memo, caption edit and message is stamped with the sender's name, role and time. Roles: `owner` (Owner), `manager` (Manager, Incen access) and `operator` (Operator, no Incen access). Accounts that used to be stored as `manager` while shown as Operator were moved to `operator` on 2026-12-30 so only the people an Owner picks as **Manager** in Settings can open Incen.

## Backend

Uses the existing Firebase project `aplus-sales-ledger` (Realtime Database, region asia-southeast1)
and only writes inside its own isolated namespace:

```
/aplusReport
  meta
  users/{userId}        name, role (owner|manager), floor, salt, pinHash (SHA-256)
  reports/{YYYY-MM-DD}/{2f|3f}/{slotId}
                        files[] (id, name, kind, size, at, by, byName, caption, captionBy…, thumb)
                        notes[] (id, text, at, by, byName)
                        isNew / seenBy (Sales Board NEW alert)
                        (slotIds: liquor, att, cashbook, board, pos, receipt, keep)
  reports/{YYYY-MM-DD}/{2f|3f}/{att_8pm|att_cls}
                        legacy attendance slots from before the single-slot merge — kept as is,
                        never moved or deleted; the app reads them together with 'att' in the
                        Attendance gallery / memo log and edits or deletes them in place
  reports/{YYYY-MM-DD}/stock/memo
                        photos-only slot behind the Stock tab's Buying / Move Memo card
                        (+ Add opens it as "Buying / Move Memo"). Never shares data with the
                        2F/3F liquor slots; same files[] entry shape as other slots
  files/{fileId}        meta + base64 chunks (~300 KB each) — photos compressed client-side
  chat/{msgId}          text, fromId, fromName, toId, replyTo, at
  chatRead/{userId}     last read timestamp
  incentiveSplits/{YYYY-MM-DD}/{recordKey}
                        status (done|progress), createdAt, createdBy, createdByName,
                        updatedAt, updatedBy, updatedByName, room, floor,
                        staff: { [STAFF]: { coke, beer, food, sel1 } }
                        (approvedAt, approvedBy, approvedByName when an Owner approved an edit request)
                        — createdBy/createdByName/createdAt mark who first entered the room and are
                        preserved on every later save.
  incentiveEditRequests/{reqId}
                        status (pending|approved|rejected), date, recordKey, room, floor,
                        requestedBy, requestedByName, requestedAt, reason,
                        before / after: { status, staff: { [STAFF]: { coke, beer, food, sel1 } } },
                        reviewedBy, reviewedByName, reviewedAt
                        — Manager edit requests (a Manager can request edits only on a room they
                        entered). The request never overwrites incentiveSplits; the Owner approves
                        (applies `after` to incentiveSplits) or rejects (request status only).
```

Incen edit permissions (UI guard, v5): first entry (no split yet) — Owner and Manager can Save
Room; saved room — Owner edits directly and immediately, a Manager can request an edit only for a
room they originally entered (own saved room shows `Request Edit` + a required `Reason for edit`
sheet; another Manager's room is read only with a `Read only · Entered by {name}` banner and all
inputs / Calc / delete / Save disabled). The Owner sees a `Pending Edits (N)` banner with a review
sheet (date, room, requester, time, `Reason:`, `Before → After` diff, `Reject` / `Approve`), and
`Pending approval` pills on Daily Rooms cards and the room detail while a request is pending.

No existing collections or nodes of `A-Sales` or `liquor-inventory` are touched.
No passwords, PINs or personal secrets are stored in this repository.

## Access

The database rules are a whitelist of approved device UIDs (shared with the A-Sales app on
the same origin, so already-approved devices are recognised automatically). A new device must
be approved in the Firebase Console → Realtime Database → Rules by adding its UID (shown on the
app's "Approval required" screen).

## Storage limits (v1)

- Photos are resized to max 1600 px and JPEG-compressed (quality ~0.72) before saving.
- PDFs up to 2.5 MB are saved as base64 chunks in the Realtime Database.
- Firebase Storage is not enabled on the project, so files live in RTDB (free tier: 1 GB stored).
