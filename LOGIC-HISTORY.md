# Logic history

A running record of *why* the month-selection logic in `api/fetch-month.js`
behaves the way it does. Add a new entry at the top whenever the logic changes.

Entry format: date · what changed · why · files.

---

## 2026-12-11 — Day after a 29-day month: crescent prediction, and the owner's decision

**Trigger:** Jumada al-Thani 1448 ended on day 29 (Dec 10); ACJU's printed
calendar starts Rajab on Dec 11, but acju.lk had not published Rajab, and the
2026-11-11 rule served Dec 11 as Jumada al-Thani 30. The calendar API had no
Rajab either, and ACJU posts no machine-readable sighting announcement.

**Change:**
- `buildProvisionalMonth`: on the day after a 29-day month, predict the
  sighting with Yallop's q-test over Colombo on the evening of day 29
  (`api/crescent.js`); q ≥ 0.25 → new month today, else day 30. Records it as
  `decidedBy: "prediction"`.
- Owner override: the Masjid Displays dashboard ("Hijri month", owner only)
  writes `hijriDecisions/{start of ACJU's latest month}` = `{ newMonthStart }`
  in Firestore (public get, owner-only write). Each run reads it over REST;
  while ACJU has not published the next month it beats ACJU's estimated end
  and the prediction (`decidedBy: "owner"`). It also applies when ACJU can't
  be read, using the stored `acjuMonth`.
- Every record now carries `acjuMonth` (the month ACJU last published), so the
  dashboard knows which month's end is being decided.
- Workflow also runs at 00:05 Sri Lanka time, so a decision lands right after
  midnight.

**Why:** "not announced yet" is not "not sighted" — ACJU can be hours late.
Calibration on ACJU's 12 decisions (Rajab 1447 → Jumada al-Thani 1448): q ≥ 0.29
all sighted, q ≤ 0.22 all not, one miss (2026-07-15, q 0.78, not sighted —
likely cloud). The old "always day 30" rule was wrong 6 times out of 12.

**Files:** `api/crescent.js`, `api/fetch-month.js`, `.github/workflows/update-hijri.yml`,
firestore rules (`hijriDecisions`), masjid-display-dashboard (`js/hijri.js`)

## 2026-11-11 — Unpublished new month after a 29-day month = day 30, not a new month

**Trigger:** Jumada al-Awwal 1448 ended on day 29 (Nov 10) per ACJU. On Nov 11
ACJU had not published the next month, and the script rolled forward to a new
provisional month starting Nov 11 instead of showing day 30 of Jumada al-Awwal.

**Change:** `buildProvisionalMonth` takes the last month's start too. If that
month had 29 days and today is the day right after it, the same month is
extended to 30 days (provisional). Only after day 30 does it roll to a new month.

**Why:** no announcement for the next month means the crescent was not sighted,
so the month completes 30 days. The next run replaces it if ACJU says otherwise.

**Files:** `api/fetch-month.js`, `api/hijri-month.json`

## 2026-10-12 — Self-repair of a stored month that contradicts its own dates

**Trigger:** a git merge of the workflow's provisional commit with a local
correction produced a record labelled "Jumada al-Awwal" whose dates were still
Sept 13 → Oct 12 (and day 29 pointed at Nov 9). Clients showed
"1 Jumada al-Awwal" on Oct 12.

**Change:** `isConsistent` / `repairStored` run at the start of every run. The
month name, year, Arabic name, length and `dates` are re-derived from the stored
`startDate`/`endDate`; if anything disagrees the record is rebuilt and saved.

**Why:** `startDate`/`endDate` are the source of truth. The workflow runs every
2 hours, so a bad merge now heals itself within one cycle instead of being
served until the next month.

**Working rule:** `git pull` before touching `api/hijri-month.json` — the bot
commits to it every few hours.

**Files:** `api/fetch-month.js`

## 2026-10-12 — Self-repair of a stored month that contradicts its own dates

**Trigger:** a git merge of the workflow's provisional commit with a local
correction produced a record labelled "Jumada al-Awwal" whose dates were still
Sept 13 → Oct 12 (and day 29 pointed at Nov 9). Clients showed
"1 Jumada al-Awwal" on Oct 12.

**Change:** `isConsistent` / `repairStored` run at the start of every run. The
month name, year, Arabic name, length and `dates` are re-derived from the stored
`startDate`/`endDate`; if anything disagrees the record is rebuilt and saved.

**Why:** `startDate`/`endDate` are the source of truth. The workflow runs every
2 hours, so a bad merge now heals itself within one cycle instead of being
served until the next month.

**Working rule:** `git pull` before touching `api/hijri-month.json`; the bot
commits to it every few hours.

**Files:** `api/fetch-month.js`


## 2026-10-12 — Provisional month defaults to 30 days

**Change:** `buildProvisionalMonth` now rolls forward a 30-day month (was 29).
The long-outage guard steps by 30 days to match.

**Why:** when ACJU's page has not published the new month yet, the stored month
is only a placeholder. 30 days is the safer default, and the next run replaces
it with ACJU's real dates (29 or 30) as soon as they are published.

**Files:** `api/fetch-month.js`, `README.md`

## 2026-10-12 — Never roll forward from an end date older than the stored one

**Trigger:** ACJU's hilaal announcement for Jumaadal Oola 1448 (hilaal *not*
sighted on 2026-10-11) said Rabi' al-Thani completes 30 days, so it ends on
2026-10-12 and Jumaadal Oola starts on 2026-10-13. ACJU's page still showed the
old 29-day estimate (end 2026-10-11), and the script rolled forward to a month
starting 2026-10-12, a day early.

**Change:**
- In the "ACJU's month has ended" branch, the roll-forward base is the later of
  ACJU's `endDate` and the stored `endDate`.
- If the stored month is the later one and still covers today, keep it and exit.

**Why:** ACJU's page can lag behind an announcement. A corrected end date that
we already hold must not be overwritten by ACJU's stale estimate.

**Data fix:** `api/hijri-month.json` set to Rabi' al-Thani 1448,
2026-09-13 → 2026-10-12, 30 days (`currentHijriDay` 30).

**Files:** `api/fetch-month.js`, `api/hijri-month.json`
