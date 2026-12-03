# CLAUDE.md — Classroom Heat Index Monitoring (brand: **Init**)

Room monitoring device (ESP32 + DHT22 + OLED, battery powered) plus a web app (works in the browser and on phones)
that shows temperature, humidity and heat index per classroom. Motivated by the expected strong El Niño.
Hardware and app are both in scope. Stack and features are NOT decided yet (see "Open decisions").
The owner is learning: explain before/while implementing.
Rules below are carried over from the Ad Astra project (`D:\System Documents\Documents\Codes\projects\ad-astra\CLAUDE.md`).

## ⛔ HARD RULES (owner, carried over 2026-10-30): never skip these
1. **Session start AND end: show the Phase Progress table** with percentages, in the Start and Close Reports.
   Generate it with `node tools/phase-report.mjs --md`.
2. **Session end: leave a continuation prompt** the owner can copy and paste into the next session, and
   **show it in the final message**. Generate it with `node tools/continuation-prompt.mjs` (writes
   `documentation/context/NEXT_SESSION_PROMPT.md`). No prompt, no finished session.
3. **Push only to your own branch (and, while the owner is the only builder, `main`; see D-014)** and **ask before
   every push.** Owner = `codenametempest14`. Never push to another person's branch. Check `git config user.email`.
4. **Ask before every push AND every merge to `main`, naming the target**, even if an earlier push was approved.
   *Amended 2026-10-31 (D-014, owner):* while the owner is the only builder, the owner's email may push `main`
   directly (no force-push, no deletion). **The moment Shem or anyone else works on the repo, this exception ends:**
   `main` changes only through a pull request that the other person reviews, and the hook entry for `main` is removed.
5. **The research paper is kept in step with the project (owner, 2026-11-03, s27).** This is a high school
   investigatory project. A ready-made paper exists as a `.docx` **and** a `.pdf` (short bond paper 8.5 x 11 in,
   Times New Roman 12, 1.5 line spacing), built from scratch in the structure of the owner's reference paper
   (`REF.pdf`: title page, Ch. 1 Introduction, Ch. 2 Methodology, Ch. 3 Presentation and Analysis of Data,
   References, Appendices). It includes the diagrams of everything that involves the process (hardware, schematic,
   software, data flow) and the gathered data. **Whenever a feature, a change to the code or hardware, or new data
   is added, the paper and both files are updated in the same session** and listed in the Close Report.
   *Amended 2026-11-21 (owner, s42):* the paper **text** (`paper/content.mjs`) is still updated in the same session on
   either device, but the `.docx` and `.pdf` are **rebuilt only on the laptop** (the desktop has no working Playwright
   browser). A desktop session that changes the paper text lists **"Paper pending rebuild"** in its Close Report and in
   CURRENT_STATE, and the first laptop session rebuilds both files (`git pull origin main` first) and clears the line.
   **No hallucinated references (owner, s27):** every reference must be legit and reliable. Each has a link I
   opened and read in this session (the page itself, not a search snippet, and not a subagent's word alone for
   anything I cite); never invent or "complete from memory" an author, title, date, volume, pages, DOI or URL.
   Prefer peer-reviewed papers and official bodies (PAGASA, DOST, NWS, journals). Published 2021 to 2026 only.
   Unverified source = left out, and the gap is reported in the Close Report. The list is kept in
   `paper/references.json` with the date checked and what each source was used for.

6. **Device check and pull reminder (owner, 2026-11-17).** **Always ask the owner which device they are working on
   right now: laptop or desktop.** Record it in the Start Report and in the continuation prompt, so the next session
   knows which device the previous one used. **Never forget:** if the previous session was on one device and this
   session is on the other (e.g. desktop before, laptop now), **remind the owner to pull from `main` first**
   (`git pull origin main`) before any change. Pulling is the owner's to approve like any git operation; ask first.

## Read these, in this order, at the start of every session — and nothing more
1. `documentation/context/CURRENT_STATE.md` — where we are, next step, blockers
2. The current phase checklist in `documentation/phases/`
3. The previous Session Close Report (linked from CURRENT_STATE)
Then only the files your task touches. Re-reading every document fills the context for nothing.

## Every session
- **Working mode (owner, carried over from Ad Astra rule 5, 2026-12-03):** in the first reply ask:
  *"Auto-pilot or step-by-step approval for this session?"* and record the answer in the Start Report.
  - **Step-by-step:** the agent does the work, **stops and asks for approval each time** (every UI-GATE target,
    every design choice the owner must see), and proceeds only after approval.
  - **Auto-pilot:** the agent approves UI-GATE targets itself, marks each one as "agent (approval delegated by the
    owner for session sNN; owner reviews at session end)", and the **owner reviews everything at the end** and
    confirms or rejects. Do a few checklist items, not the whole phase. Auto-pilot never covers pushes, merges to
    `main`, new features, scope or architecture changes.
  - **Either mode:** if the session gets too long (long context, many elements done, repeated fixes), **stop at a
    clean point and ask whether to refresh the session** (write the Close Report and continuation prompt first).
    The choice applies to that session only; ask again next session.
- **Device:** the first reply asks which device the owner is on (hard rule 6) and, if it differs from the last session's, reminds them to pull `main`.
- **Model advice:** the first reply says which Claude model to use and why. The Close Report recommends the model for the next session.
- **Phase-owner question:** in the first reply ask whether this phase is built only by the owner or if Shem Dumpor is also working on it. Record the answer in the Start Report.
- **Start:** write a Session Start Report before any change.
- **Open every reply with a status line**, e.g. `[P00 · Planning · 0/0 done · 0 blocked · unverified 0]`.
- **End:** Session Close Report (with Phase Progress table), update the state file and progress log, answer
  *"Which parts did you actually run, and what are you unsure about?"*, commit, then show the continuation prompt.

## Hard rules
- **No new feature is planned, designed or built until the owner approves it** in a features doc. Propose, then wait.
- At most **one** unverified change at a time. A blocked check still counts.
- Tick checklist items in the **same commit** as the work, with evidence. Never from memory.
- Test-first for anything with a correct answer (e.g. the heat index calculation); watch the test fail first.
- A green test is not a fix. Look at the running app and the real device.
- The repo wins over the docs: flag conflicts, fix the doc, continue.
- Server side is authoritative; hiding a UI control is not security. Validate everything the device sends.
- Secrets (Wi-Fi passwords, API keys, tokens) never get committed. Use `.env` / `secrets.h`, both gitignored.
- No real student or personal data in screenshots, fixtures or logs.
- Ask the owner before: push, merge to main, force-push, history rewrite, deleting data, architecture/scope changes.
- Every folder has a README.md (`node tools/check-readmes.mjs`).
- **UI-GATE (D-016): never continue to the next page until the current page passes its Playwright comparison with
  no mismatch** (`design/ui-gate.mjs`, `tests/ui-gate-*.test.js`). One page at a time.
- **No page, section or component is built without an Approved template** in `design/REGISTRY.md` (generated from
  `design/pages.json` by `design/build-registry.mjs`; do not edit it by hand). Missing one? Search online, record it.
- **Themes:** light and dark both work with every template. Use semantic colours from `design/tokens.json` only,
  never a raw hex. After any colour change run `node design/contrast.mjs` (text 4.5:1, borders 3:1, both themes).
- **Sdlc Assist plugin:** use it to identify the SDLC phase and its QA gate. When its process conflicts with this
  file, `documentation/phases/` or the UI-GATE, **this project's rules win**.

## Working mode: autonomous inside a phase (carried over from Ad Astra, 2026-12-03; the session mode decides how much applies)
The owner approves the **design** before a phase starts and **decides at the end of it**.
- **Before the phase (owner approves):** present the phase plan (scope from the checklist, the templates, the design
  decisions that matter) and wait for approval. Use plan mode.
- **During the phase (no need to ask):** implementation details, file layout, naming, refactors inside scope, bug fixes,
  test and template choices. Keep going through the checklist. Record each non-obvious decision (what, why,
  alternatives) in the Session Close Report. Keep explaining while you work (owner is learning).
- **Still stop and ask** for everything in "Ask the owner before", anything outside the approved plan, new features
  (features doc rule), and when blocked or the plan turns out wrong.
- **At the end of the phase (owner decides):** give a phase review (what was built, decisions, run vs. unverified,
  the Phase Progress table), then wait for the owner to accept, request changes, or start the next phase.
  Never start the next phase on your own.

## Open decisions
Tech stack, hosting, data transport, feature list, phase plan.

## Hardware (as stated by the owner)
ESP32 38-pin dev board · DHT22 (4-pin) · OLED display · 5V buck converter · 2 × Li-ion cells in series (8V → 5V).

## Commands
| What | Command |
|---|---|
| Phase report + status line | `node tools/phase-report.mjs` |
| Phase Progress table (markdown) | `node tools/phase-report.mjs --md` |
| Continuation prompt for next session | `node tools/continuation-prompt.mjs` |
| Check every folder has a README | `node tools/check-readmes.mjs` |
| Secret scan | `node tools/secret-scan.mjs` |
| Rebuild the page registry | `node design/build-registry.mjs` |
| Contrast check (both themes) | `node design/contrast.mjs` |
| All tests | `npm test` |
| Backend tests only | `npm run test:backend` |

## Context management
- New unrelated task → `/clear`. Long session → `/compact focus on <task>` early.
- Finish the unit of work before clearing; write the reports first.
- Use subagents for noisy read-only research; never for parallel writes.
- Watch for context degradation (forgetting rules, repeating work, contradicting earlier decisions); say so out loud.

## Where things live
`src/` shared code (heat index) · `firmware/` ESP32 · `hardware/` and `enclosure/` · `web/` app · `supabase/` backend ·
`tests/` tests · `design/` tokens, templates, registry · `paper/` research paper · `documentation/` plan, phases,
reports, decisions · `tools/` project scripts · `.githooks/` push rules.
