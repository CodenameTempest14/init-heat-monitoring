# P07 Trial plan and deployment checklist (APPROVED by the owner, 2026-12-03, s49)

Written s45 (2026-12-01); approved s49. The plan is approved, D-039 is NOT lifted by this. Plan only: nothing here is built, and no step touches `web/`, `supabase/` or the live project
until the owner lifts D-039. Owner decisions so far: trial room name **Grade 9**; the trial is still at home; the live
database is wanted, but the date is not set (the hold stays).

## 0. Before anything starts

| # | Item | Who | Evidence for ticking |
|---|---|---|---|
| 0.1 | Photo of the assembled unit (DHT22 pod away from the ESP32 and the bank), drop-test result (PRINT_GUIDE section 7), whether the lid screws and clips held | Owner | the photo, the owner's words |
| 0.2 | Live move and start of the one-week run (P07-02): **14 December 2026** (owner, s45). Bank charged to 100 % at the start. | Owner | date written in CURRENT_STATE |
| 0.3 | Lift D-039 in writing (new decision in DECISIONS.md) | Owner | **Done 2026-12-03: D-057** |

## 1. P07-01 Enclosure built (waiting on 0.1)

Tick only with the photo and the drop-test result. Then update the paper (hardware figure, "not drop tested" sentence).

## 2. Live rollout (needs 0.3; do it just before the week-long run)

Order matters. Each step has a check; stop at the first failed check.

1. Apply the new migrations on live in the dashboard SQL Editor (project `init`). Check: read back with `db query --linked`.
2. `node tools/vapid-keys.mjs live`; set the function secrets, deploy `send-alert`, add the two Vault entries on live. Check: chain test sends 0 / failed 0.
3. Make a **new ALERT secret** (the test one was shown in chat). Check: old one no longer works.
4. `npm run config -- live`, then edit the Supabase host in `web/vercel.json` by hand (the CSP names it). Check: `config.js` and `vercel.json` name the same host.
5. `node tools/anon-probe.mjs` on live. Check: 28/28.
6. Admin: the live admin row exists (s30). Sign in on the hosted page and set the room name **Grade 9** in `#admin`. Check: the name shows on the page, then on the OLED after the next upload (up to 60 s).
7. Move the board to live (device key and upload address; flash only if they are compiled in; hold BOOT on `Connecting....`). Check: a row for the live device in `readings`, `room` = Grade 9.
8. `node tools/secret-scan.mjs` before every commit; push only after the owner says yes.

After step 7 init-test stops receiving readings, so the backend tests become safe to run again.

## 3. P07-02 One week running, every gap explained

- Start: a stated date and time, bank charged, board on live, Wi-Fi as decided (home for now).
- Daily (about 2 minutes): newest reading time, `#admin` health (restart reason, queue), row count.
- A **gap** is two consecutive readings more than 120 s apart (the same limit the app uses for Offline).
- For each gap write: start, end, length, cause (power, Wi-Fi, hotspot, restart, server), evidence (health report, router log, bank state). "Unknown" is allowed but must be listed as unexplained.
- Pass: seven days, every gap has a cause, or the unexplained ones are listed and the owner accepts them.

## 4. P07-03 Reference comparison (owner has a separate hygrometer)

1. Put the unit and the hygrometer side by side, same height, away from sun, fan and the body; at least 30 minutes to settle.
2. Take 5 pairs of readings, 5 minutes apart: unit (app or OLED) and hygrometer (temperature and humidity).
3. Repeat at a second, different condition if possible (for example a cooler and a warmer time of day).
4. Compute the mean difference (unit minus reference) for temperature and humidity. Say what the hygrometer's own accuracy is; if it is not stated, say so.
5. If the mean difference is larger than the hygrometer's accuracy, propose offsets (the owner sets them in `#admin`; the offsets are applied on the server). Read the result back in the next readings.
6. Record the numbers, the room and the time in the paper's data section.

Date: to be scheduled with the owner.

## 5. P07-04 Real runtime on the ROMOSS bank (deferred)

Fully charged bank, board running at the normal interval, timestamps of the start and of the last reading, the bank's charge indicator at the start. Runtime = last reading minus the first. Compare with the estimate in the paper and correct it. Needs Opus 5.5 for the analysis. Deferred by the owner; no date yet. Note the bank-off-at-low-current warning (D-027): the bank needs an upload at least every 60 s.

## 6. P07-05 Final security review

Re-run: `SECURITY_REVIEW.md` S-1 to S-12 against live; `anon-probe` 28/28; Supabase advisor on live; a public write probe on live; admin routes (a non-admin on live, not covered in s30); a real save on live; keys and secrets (`secret-scan`, nothing in git history); confirm S-6 passwords; note the GlobalSign root expiry (2028-01-28). Needs the live project, so after step 2.

## 7. P07-06 Accessibility check

Contrast (`tests/contrast.test.js` plus the pages in light and dark), text size at 200 % zoom, keyboard use, screen-reader basics (names on controls, chart table twins, language attribute). Fix list goes to the owner before any web change (D-039 applies).

## 8. P07-07 Owner sign-off

After P07-01 to P07-06. The owner says it in writing; I record it with the date.

## Open items

- Live move and run start set to 14 Dec 2026; D-039 is lifted only when the owner says so on or before that day.
- Classroom Wi-Fi: still home for now; a classroom needs its own network or a hotspot (D-004, D-011) and the saved Wi-Fi changed through the setup page.
- P06-03 (advice text) waits for a teacher; the owner chose to start P07 anyway.
- Reference hygrometer: make, model and stated accuracy.
