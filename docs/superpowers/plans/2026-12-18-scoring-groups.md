# Scoring Groups and Weights (phase 2.1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every scored item belongs to a group with a type, a full score and per-item weights; one formula scores teacher self-assessment and every evaluator; HR edits groups and weights in the indicator library.

**Architecture:** Groups (`indicatorGroups`) live per standing beside `indicators`; PA snapshots copy both. Scores stay keyed by component (`c1`, `c2`, `c3`), each a map from indicator id to an entry, so new groups in phase 2.2 need no new keys. One pure function (`scoreSheet`) turns a PA plus a score set into group, component and total scores.

**Tech Stack:** Vue 3.5, Pinia, PrimeVue 4.5.5, Vitest + @vue/test-utils.

**Spec:** `docs/superpowers/specs/2026-12-18-scoring-groups-design.md` (approved 18 Dec; teacher and committee screens show no weights)

## Global Constraints

- Group formula: `Σ(level ÷ max × weight) ÷ Σweight × fullScore`; unrated = 0; `yes_no` → max 1, มี = 1, ไม่มี = 0.
- Component score = round2(Σ unrounded group scores of that component); total = round2(c1 + c2 + c3) of the rounded components (D18); grade from total.
- Default groups per standing (ids `${standing}:g:<kind>`): `standard` (component 1, `scale4`, 60), `challenge` (1, `scale4`, 20), `assigned` (2, `scale5`, 10), `conduct` (3, `scale4`, 10). Weights: standard 1 each; challenge method 20, quantitative 10, qualitative 10; assigned 1; conduct 1 each.
- Group names: `ผลการปฏิบัติงานตามมาตรฐานตำแหน่ง`, `ประเด็นท้าทาย`, `การมีส่วนร่วมในการพัฒนาการศึกษา`, `วินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ`.
- Saving groups requires Σ fullScore = 100 (tolerance 0.005); message `ทุกหมวดต้องรวมกันได้ 100 ก่อนบันทึก`. Weight must be > 0; message `น้ำหนักต้องมากกว่า 0`.
- Teacher and evaluator screens show no weights.
- PA snapshot rule (D16): library edits never change scores of an existing PA.
- Mock DB key `bncc-pa-mock-v3`.
- Thai UI text, no emoji, existing CSS variables only.

## Review Focus

1. HR edits a group's full score after a PA exists → that PA's scores unchanged (Task 3 test).
2. HR enters full scores totalling 99 or 101 → save refused with the message, nothing stored (Task 3 test).
3. A group switched to `yes_no` → picker shows มี / ไม่มี and scores 1 / 0 (Task 1 domain test + Task 2 LevelPicker test).
4. Weight 0, negative or blank → refused (Task 3 test).
5. Challenge 4/2/2 → 15.00 for self and evaluators; averages across evaluators use the same sheet (Task 1 test + Task 2 seed test).

---

### Task 1: Scoring engine

**Files:**
- Create: `frontend/src/domain/groups.js`
- Modify: `frontend/src/domain/score-sheet.js`, `frontend/src/domain/scoring.js`
- Test: `frontend/tests/domain/groups.test.js`, `frontend/tests/domain/scoring.test.js`

**Interfaces:**
- Produces (`domain/groups.js`): `GROUP_TYPES = ['scale4','scale5','yes_no']`, `maxLevelOf(type) → 4|5|1`, `DEFAULT_GROUPS` (4 templates without standing), `buildDefaultGroups(standing) → Group[]`, `groupTotal(groups) → number`, `groupsProblem(groups) → string|null`, `scoredItemsOf(pa) → indicator[]` (indicators with `groupId`), `groupOfItem(pa, item) → Group`.
- Produces (`domain/score-sheet.js`): `entryOf(scores, pa, item)` (reads `scores['c'+group.component][item.id]`), `scoreSheet(pa, scores) → { groups:[{id,component,kind,name,fullScore,score}], c1Part1, c1Part2, c1, c2, c3, total, full:{c1,c2,c3} }`; `scoresOf` = `scoreSheet`; `ratedCount(pa, scores) → { c1, c1Total, c2, c2Total, c3, c3Total }`; `withAllItems(pa, scores) → {c1,c2,c3}` (adds missing entries `{level:null}`; keeps existing fields). `levelsFrom` and `withAllC3` are removed.
- `averageScores` unchanged in shape (`c1Part1, c1Part2, c1, c2, c3, total`) plus `full` copied from the first sheet.

- [ ] Step 1: failing tests — defaults sum 100; `groupsProblem` for 99 / 101 / empty name / bad type; sheet with all levels 4 → 100; template checks: 15 × 3 → c1Part1 45, challenge 4/2/2 → 15, challenge 4/3/3 → 17.5, assigned 4 → 8, conduct all 3 → 7.5; `yes_no` group item level 1 → full share, 0 → 0; unrated counts 0; `ratedCount` counts per component.
- [ ] Step 2: run `npx vitest run tests/domain` → FAIL (module missing).
- [ ] Step 3: implement; `scoreSheet` derives `c1Part1` from `kind === 'standard'`, `c1Part2` from `kind === 'challenge'`.
- [ ] Step 4: run `npx vitest run tests/domain` → PASS (other suites may fail until Task 2; record it).
- [ ] Step 5: commit `feat(domain): group-based score sheet with weights and yes/no`.

### Task 2: Data model, seed, APIs and every scoring screen

**Files:**
- Modify seed: `src/mocks/seed/indicators.js` (assigned + conduct items per standing, `groupId`, `weight`, drop `scale`; `C3_ITEMS` export removed in favour of conduct items), `src/mocks/seed/index.js` (`indicatorGroups`, no `c3Items`), `src/mocks/seed/pa.js` (snapshot `groups`), `src/mocks/seed/salary.js` (c2 map, `c2Tasks`, conduct ids)
- Modify: `src/api/mock/db.js` (key v3), `src/api/mock/{teacher,evaluator,hr,admin,scores}.js`, `src/api/types.js`
- Modify UI: `src/components/LevelPicker.vue` (`yesNo` prop), `src/features/teacher/SalaryPage.vue`, `salary/{C1SelfItem,C2Panel,C3Panel,SalaryKpis}.vue`, `src/features/evaluator/ScoringPage.vue`, `scoring/{ScoreItem,ScoreSummary}.vue`, `src/features/hr/CasePage.vue`, `src/features/admin/scores/ScoreEditForm.vue`, `src/domain/documents.js`, `src/features/teacher/documents/SelfDocument.vue`
- Test: `tests/seed/seed.test.js`, `tests/domain/documents.test.js`, `tests/features/{salary,evaluator*,admin-score-edits,hr-case*,documents,summary}.test.js`, `tests/helpers/{completeAssignment,completeSalary}.js`, `tests/components/level-picker.test.js`

**Interfaces:**
- Consumes Task 1.
- Score shapes: self `{ c1:{id:{level,note}}, c2:{[assignedId]:{level}}, c2Tasks:[...], c3:{[conductId]:{level,description,evidence}} }`; evaluator `{ c1, c2:{[id]:{level,comment}}, c3:{[id]:{level,comment}} }`.
- Payloads keep the key `c3Items` (now `[{id, order, text, isPlaceholder:false}]` built from the PA's conduct items) and add `c2Item` (`{id}` of the assigned item) so screens change little.
- `LevelPicker` gets `yesNo: Boolean` (options มี = 1, ไม่มี = 0); callers pass `max`/`yesNo` from the item's group via `maxLevelOf`.
- KPI and document full scores come from `sheet.full`.

- [ ] Step 1: failing tests — seed: 5 standings × (15 + 3 + 1 + 10) scored items, groups ×4 each, PA has `groups`, no `c3Items` collection; teacher-a closed-round totals recomputed (update expected numbers from the new sheet and note each change in the ledger); challenge 4/2/2 evaluator → 15 in admin score-edit board; LevelPicker `yesNo` renders 2 options; salary KPI shows `/ 80`, `/ 10`, `/ 10` from groups; submit still blocked when the c2 level is missing.
- [ ] Step 2: run whole suite → FAIL in the touched areas.
- [ ] Step 3: implement layer by layer (seed → APIs → screens → documents); `hr.openRound` blank self uses `withAllItems`; admin item refs become `c1:<id>`, `c2:<id>`, `c3:<id>`.
- [ ] Step 4: `npx vitest run` → PASS; `npx vite build` → OK.
- [ ] Step 5: commit `feat: scores by group for self, evaluators, HR, admin and documents`.

### Task 3: HR indicator library — groups and weights

**Files:**
- Create: `src/features/hr/indicators/GroupsCard.vue`, `src/features/hr/indicators/GroupsDialog.vue`
- Modify: `src/features/hr/IndicatorsPage.vue` (groups card on top; table column `หมวด` and `น้ำหนัก` instead of `สเกล`; conduct and assigned rows editable; tab `c23` removed), `src/features/hr/indicators/IndicatorDrawer.vue` (weight field, no scale), `src/api/mock/hr.js` + `src/api/http/hr.js` (`listGroups(standing)`, `saveGroups(standing, groups)`, `saveIndicator` validates weight, `copyIndicatorSet` copies groups, `listC3Items`/`saveC3Item` removed)
- Delete: `src/features/hr/indicators/C23Tab.vue`
- Test: `tests/features/hr-indicators.test.js`, `tests/features/scope-additions.test.js`

**Interfaces:**
- `listGroups(standing) → [{...group, itemCount}]` sorted by component then order.
- `saveGroups(standing, groups)` → throws `ApiError('VALIDATION', <message>)` from `groupsProblem`; writes audit `indicator.groups`; returns saved list.
- `saveIndicator` keeps current fields plus `weight` (number > 0) and `groupId` (immutable for existing items).

- [ ] Step 1: failing tests — page shows 4 groups with `รวม 100 / 100`; dialog: set standard to 59 → save shows `ทุกหมวดต้องรวมกันได้ 100 ก่อนบันทึก` and DB unchanged; set standard 50 + challenge 30 → saved and audit row; change challenge type to มี/ไม่มี saved; drawer weight 0 → `น้ำหนักต้องมากกว่า 0`; conduct row 10 text editable and saved; copy set copies groups; existing PA total unchanged after group edit (Review Focus 1); no `c23` tab.
- [ ] Step 2: run → FAIL. Step 3: implement. Step 4: `npx vitest run` → PASS, build OK. Step 5: commit `feat(hr): edit scoring groups and item weights`.

## Closing checks

- `npx vitest run` all pass; `npx vite build` OK.
- Screenshots 390 / 1280: HR library groups card and dialog, salary page องค์ 1–3, evaluator scoring.
- PROGRESS.md entry; README §13 line needs user approval before writing.
