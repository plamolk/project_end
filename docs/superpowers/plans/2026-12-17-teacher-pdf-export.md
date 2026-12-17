# Teacher PDF Export (PA1 + Self-Assessment) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Teachers preview PA1 and their self-assessment as real A4 pages and save them as PDF through the browser's print dialog; HR/admin export buttons are removed.

**Architecture:** A mock/http API `teacher.getDocuments` returns everything both documents need. Pure builders in `src/domain/documents.js` shape it into rows and scores. Vue document components render A4 sheets used both as the on-screen preview (scaled) and, teleported into a `.print-root` on `<body>`, as the printed output via `window.print()`.

**Tech Stack:** Vue 3.5, PrimeVue 4.5.5 (Dialog), Tailwind 4, Vitest + @vue/test-utils, @fontsource/sarabun (new, OFL).

**Spec:** `docs/superpowers/specs/2026-12-17-teacher-pdf-export-design.md`

## Global Constraints

- Every sheet carries the footer label `ตัวอย่าง ยังไม่ใช่แบบฟอร์มทางการ`.
- Fictional mock data only; never show ID card number or salary.
- Self-assessment shows the teacher's own levels only, no evaluator scores or comments.
- Scores use `scoresOf(pa, scores)` from `src/domain/score-sheet.js` (same formula as the screen).
- Document font: Sarabun; body 16pt-equivalent in print. UI font stays IBM Plex Sans Thai.
- Signature block always shown; note `รอคำตอบ Q9: ผู้ลงนามและหน้าที่ต้องมี`.
- No PA student list (no data in system).
- No emoji; icons from @tabler/icons-vue; touch targets ≥ 44px; no horizontal overflow at 360px.
- English identifiers, Thai UI copy.

## Review Focus

1. Self-assessment requested when PA1 is not submitted or the round has no evaluation → a clear message, not a crash or blank sheet (Task 1 null `self`, Task 3 disabled option + message).
2. Draft PA1 with empty indicators/challenge → sheet shows `ยังไม่ได้กรอก` in place of blank cells (Task 2).
3. Unrated levels (null) → cell shows `—`, totals treat it as 0 like the screen (Task 2).
4. After printing (`afterprint`) the print root is removed so the app is visible again (Task 3).
5. Evidence that is a link or an image without a URL → shown as a text item (name/URL), never a broken `<img>` (Task 2).

---

### Task 1: Document data API and builders

**Files:**
- Create: `frontend/src/domain/documents.js`
- Modify: `frontend/src/api/mock/teacher.js` (add `getDocuments`; drop `paOutline` from `getSummary`)
- Modify: `frontend/src/api/http/teacher.js` (add `getDocuments`)
- Test: `frontend/tests/domain/documents.test.js`

**Interfaces:**
- Produces: `getDocuments(userId, { roundId, fiscalYear } = {})` → `{ college: string, teacher: { name, standingLabel, departmentName }, pa: PA, signerName: string, round: { id, label, fiscalYear, number } | null, self: { evaluation, c3Items } | null }`. Round choice: `roundId` if given; else open round of `fiscalYear` (or of the open round's year) with an evaluation for this teacher; else latest round of that year with one. `self` is null when PA1 is not submitted or there is no evaluation. http: `GET /teacher/documents` with params `{ round, year }`.
- Produces: `buildPaDoc(pa)` → `{ workload: [{ code, title, rows: [{ title, detail, hours }], hours }], totalHours, areas: [{ area, title, indicators: [{ code, title, entries: [{ tasks, outcomes, indicatorText, evidence }] }] }], challenge: { title, problem, method, expectedQuantitative, expectedQualitative, actualResult, evidence }, evidence: Evidence[] }`.
- Produces: `buildSelfDoc(pa, evaluation, c3Items)` → `{ part1: [{ code, title, level, max }], challenge: [{ code, title, level, max }], c2: { level, tasks }, c3: [{ order, title, level }], scores /* componentScores shape */, evidence: Evidence[] }`.

- [ ] **Step 1: Write failing tests** (`resetMockDbForTests(); setMockLatency(0)` in `beforeEach`)
  - `getDocuments for teacher-a 2569-2 returns PA 2569, signer and self`: `teacher.name === 'ครูสมมติ ก.'`, `pa.fiscalYear === 2569`, `signerName === 'ผู้อำนวยการสมมติ'`, `round.id === '2569-2'`, `self.evaluation.roundId === '2569-2'`.
  - `buildSelfDoc totals equal the summary self total`: `buildSelfDoc(...).scores.total === 92` for teacher-a 2569-2; `part1.length === 15`, `challenge.length === 3`, `c3.length === 10`.
  - `self is null when PA1 is not submitted`: set teacher-a's 2570 PA status to `'draft'` in the db, `getDocuments('u-t01', { fiscalYear: 2570 }).self === null` and `pa` still returned.
  - `buildPaDoc groups workload by 4 categories and standards by 3 areas`: `workload.length === 4`, `areas.map(a => a.indicators.length)` equals `[8, 4, 3]`, `totalHours` equals the sum of row hours.
- [ ] **Step 2: Run** `/home/claude/vt.sh tests/domain/documents.test.js` — Expected: FAIL (`getDocuments` / `buildPaDoc` not defined).
- [ ] **Step 3: Implement** the two builders and `getDocuments` (reuse `paContext`/`salaryContext` lookups, `STANDING_LABELS`, `COLLEGE_NAME`, `roundLabel`); http version; remove `paOutline`.
- [ ] **Step 4: Run** the test file, then the full suite — Expected: PASS (summary test still green until Task 4 changes it; `PdfPreview` tolerates a missing outline).
- [ ] **Step 5: Commit** `feat(teacher): document data API and builders for PA1 and self-assessment`.

### Task 2: A4 document components

**Files:**
- Create: `frontend/src/features/teacher/documents/DocSheet.vue` (one A4 sheet: slot + footer label + page header line)
- Create: `frontend/src/features/teacher/documents/PaDocument.vue`
- Create: `frontend/src/features/teacher/documents/SelfDocument.vue`
- Create: `frontend/src/features/teacher/documents/DocEvidence.vue` (image thumbnail when `mime` starts with `image/` and `url` is set; otherwise name or URL as text)
- Create: `frontend/src/features/teacher/documents/doc.css` (imports `@fontsource/sarabun/400.css`, `700.css`; sheet, table and print rules)
- Modify: `frontend/package.json` (add `@fontsource/sarabun`)
- Test: `frontend/tests/features/documents.test.js`

**Interfaces:**
- Consumes: `getDocuments`, `buildPaDoc`, `buildSelfDoc` (Task 1).
- Produces: `<PaDocument :docs="getDocumentsResult" :options="{ coverDate: 'YYYY-MM-DD', attachEvidence: boolean }" />` and `<SelfDocument :docs :options />`; each root has `data-test="doc-pa"` / `data-test="doc-self"`, each sheet `data-test="doc-sheet"`.
- PA sheets: cover (logo `src/assets/brand/ovec-logo.svg`, `COLLEGE_NAME`, `ข้อตกลงในการพัฒนางาน (PA1)`, name, standing, department, `ปีงบประมาณ 2569`, cover date as `formatThaiDate(..., 'long')`) → ภาระงาน → ด้าน 1–3 → ประเด็นท้าทาย → ลงนาม (ผู้จัดทำข้อตกลง / ผู้อำนวยการ with `signerName`) → ภาคผนวกหลักฐาน only when `attachEvidence`.
- Self sheets: header block (name, standing, department, `round.label`) → องค์ 1 ตอนที่ 1 table (ข้อ, ตัวชี้วัด, ระดับ, ระดับเต็ม) + score `/ 60` → ตอนที่ 2 + `/ 20` → องค์ 2 tasks + level + `/ 10` → องค์ 3 table + `/ 10` → สรุปคะแนน `/ 100` → หลักฐาน list (thumbnails only when `attachEvidence`) → ลงนามผู้รับการประเมิน.

- [ ] **Step 1: Write failing tests** (mount components directly with PrimeVue-free global config; data from `getDocuments`)
  - `PA document shows cover, all 15 indicators and the sample label on every sheet`: text contains `ครูสมมติ ก.`, `ปีงบประมาณ 2569`, `ออกแบบการจัดการเรียนรู้`, `ผู้อำนวยการสมมติ`; every `[data-test=doc-sheet]` contains `ตัวอย่าง ยังไม่ใช่แบบฟอร์มทางการ`.
  - `appendix appears only with attachEvidence`: text `ภาคผนวก` present when true, absent when false.
  - `empty PA entries render ยังไม่ได้กรอก`: blank one indicator's entries in a cloned PA → that indicator block contains `ยังไม่ได้กรอก`.
  - `self document totals and unrated levels`: teacher-a 2569-2 → text contains `92.00` and `/ 100`; after nulling one c3 level in a clone, that row shows `—`; text does not contain `ผู้ประเมิน`.
  - `evidence without url renders as text, no img`: one evidence `{ kind: 'link', url: 'https://example.ac.th/x' }` and one `{ mime: 'image/jpeg', url: '' , name: 'a.jpg' }` → `img` count 0, text contains `https://example.ac.th/x` and `a.jpg`.
- [ ] **Step 2: Run** `/home/claude/vt.sh tests/features/documents.test.js` — Expected: FAIL (components missing).
- [ ] **Step 3: Install** `npm i @fontsource/sarabun` and implement components; sheet size 210mm × 297mm min-height, padding 20mm/15mm, Sarabun 16pt body, tables full width, `break-inside: avoid` on rows, `break-before: page` per sheet.
- [ ] **Step 4: Run** the test file then the full suite — Expected: PASS.
- [ ] **Step 5: Commit** `feat(teacher): A4 PA1 and self-assessment documents`.

### Task 3: Export panel with preview and print

**Files:**
- Create: `frontend/src/features/teacher/documents/DocumentExport.vue`
- Create: `frontend/src/composables/usePrint.js`
- Modify: `frontend/src/styles/base.css` (print rule: hide `#app` while `body.is-printing`, show `.print-root`; `@page { size: A4; margin: 0 }`)
- Test: `frontend/tests/features/documents.test.js` (append)

**Interfaces:**
- Consumes: Task 2 components, `getDocuments`.
- Produces: `<DocumentExport :types="['pa','self']" :round-id="string?" :fiscal-year="number?" />` — loads `api.teacher.getDocuments(auth.user.id, { roundId, fiscalYear })`; options: doc type radio (only when `types.length > 1`), `วันที่บนปก` (date input, default today), `แนบรูปหลักฐาน` (checkbox, default true); preview = chosen document scaled to fit width (`transform: scale` from container width / 794px); button `data-test="print-doc"` label `ดาวน์โหลด PDF`; hint `ในหน้าต่างพิมพ์ เลือก "บันทึกเป็น PDF"`. When `self` is null the self option is disabled and the preview shows `ส่ง PA1 ก่อน จึงจะออกแบบประเมินตนเองได้` (`data-test="self-unavailable"`).
- Produces: `usePrint()` → `{ printing: Ref<boolean>, print(): Promise<void> }` — sets `printing`, adds `body.is-printing`, awaits `nextTick`, calls `window.print()`, clears both on `afterprint` (and immediately after `print()` returns, for browsers where print is blocking).

- [ ] **Step 1: Write failing tests**
  - `export panel previews the chosen document and prints it`: `mountPage({ accountKey: 'teacher-a', component: <wrapper rendering DocumentExport with roundId '2569-2'> })`; `vi.spyOn(window, 'print')` whose implementation records `!!document.querySelector('.print-root [data-test=doc-pa]')`; click `[data-test=print-doc]` → `print` called once and the recorded value is `true`.
  - `print root is removed after afterprint`: dispatch `new Event('afterprint')` → `document.querySelector('.print-root')` is null and `body` lacks `is-printing`.
  - `self option disabled with message when PA1 not submitted`: `beforeMount` sets teacher-a 2570 PA to draft; `fiscalYear: 2570` → `[data-test=self-unavailable]` exists after choosing self.
- [ ] **Step 2: Run** — Expected: FAIL (component missing).
- [ ] **Step 3: Implement** `usePrint` and `DocumentExport` (Teleport `to="body"` with `v-if="printing"` rendering the full-size document inside `<div class="print-root">`).
- [ ] **Step 4: Run** the file then the full suite — Expected: PASS.
- [ ] **Step 5: Commit** `feat(teacher): export panel with A4 preview and print to PDF`.

### Task 4: Wire into teacher pages, remove HR exports

**Files:**
- Modify: `frontend/src/features/teacher/SummaryPage.vue` (replace PdfOptions/PdfPreview block with `<DocumentExport :types="['pa','self']" :round-id="data.roundId" />`; remove `downloadPdf`)
- Delete: `frontend/src/features/teacher/summary/PdfOptions.vue`, `frontend/src/components/PdfPreview.vue`
- Modify: `frontend/src/features/teacher/pa/SignedFilesPanel.vue` (step 1 button `data-test="download-draft"` label `ดาวน์โหลด PA1 ไปลงนาม` opens a PrimeVue Dialog with `<DocumentExport :types="['pa']" :fiscal-year="pa.fiscalYear" />`)
- Modify: `frontend/src/features/teacher/SalaryPage.vue` (header action button `data-test="open-self-doc"` `ดาวน์โหลดแบบประเมินตนเอง` when `evaluation` exists → Dialog with `<DocumentExport :types="['self']" :round-id="data.round.id" />`)
- Modify: `frontend/src/features/hr/SummaryPage.vue` (remove `ส่งออก Excel`, `พิมพ์สรุป PDF` buttons and `backendOnly`)
- Modify: `frontend/tests/features/summary.test.js`, `pa-submit.test.js`, `salary.test.js`, `hr-summary.test.js`
- Modify: `frontend/PROGRESS.md`

**Interfaces:**
- Consumes: `DocumentExport` (Task 3).

- [ ] **Step 1: Write/adjust failing tests**
  - summary: replace `PDF download explains that a backend is needed` with `summary page offers PA1 and self-assessment documents`: radio labels `PA1` and `แบบประเมินตนเอง` exist; `[data-test=doc-pa]` rendered in preview.
  - pa-submit: `download-draft` click → dialog contains `[data-test=doc-pa]`.
  - salary: teacher-a `/me/salary/2569-2` → click `[data-test=open-self-doc]` → `[data-test=doc-self]` exists.
  - hr-summary: `HR summary has no export buttons` → text lacks `ส่งออก Excel` and `พิมพ์สรุป PDF`.
- [ ] **Step 2: Run** these four files — Expected: FAIL on the new assertions.
- [ ] **Step 3: Implement** the page changes; delete the two obsolete components.
- [ ] **Step 4: Run** full suite and `npm run build` — Expected: all PASS, build succeeds.
- [ ] **Step 5: Update PROGRESS.md** (export decision 17 ธ.ค.: export only PA1 + self-assessment; HR/admin exports removed) and commit `feat: teacher-only PDF export; remove HR export buttons`.

### Finish (outside the task loop)
- Screenshots at 360/768/1280 of `/me/summary`, PA1 dialog, salary dialog (no overflow, no console errors) and a printed PDF via Chrome headless `page.pdf()` to eyeball Thai text.
- Publish artifact, sync to `C:\project_end`, propose README §6.6/§6.8 wording to the user for approval (do not edit without it).
