# ตั้งกรรมการ 3 บทบาท (งานข้อ 3 ช่วง 3.1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** เปลี่ยนผู้ประเมินแบบเก่า (ผอ. + รองฯ 4 + หัวหน้าแผนก อัตโนมัติ) เป็นกรรมการ 3 บทบาทที่งานบุคลากรตั้ง พร้อมค่าเริ่มต้นกรรมการ ตั้งหลายคนพร้อมกัน ด่านกรรมการไม่ครบ และหน้าครูที่ไม่เปิดเผยกรรมการ

**Architecture:** กติกากรรมการอยู่ในฟังก์ชันกลาง `src/domain/committee.js` · ข้อมูลสมมติเปลี่ยน `capacity` เป็น `role` และ `leadership` เป็น `committeeDefaults` · API โหมดข้อมูลสมมติบังคับกติกาทั้งหมด (หน้าจอแค่แสดง) · ช่วงนี้ยังจบแบบเดิม: กรรมการยืนยันครบ = completed (ขั้นประธานลงนามอยู่ช่วง 3.2)

**Tech Stack:** Vue 3.5, Vite 8, Vue Router 5, Pinia, PrimeVue 4, Tailwind 4, Vitest + @vue/test-utils + jsdom

**Spec:** `docs/superpowers/specs/2026-12-18-committee-roles-design.md` (หัวข้อ 5.2–5.6, 5.10–5.12 · หัวข้อ 5.7–5.9 เป็นช่วง 3.2 ไม่อยู่ในแผนนี้)

## Global Constraints
- ข้อมูลตัวอย่างใช้ชื่อสมมติเท่านั้น ห้ามใช้ชื่อ/ข้อมูลจริงจากไฟล์ SQL เก่าหรือแม่แบบ (README กฎข้อ 5)
- ข้อความบนจอเป็นภาษาไทย ชื่อในโค้ดเป็นภาษาอังกฤษ · ปุ่มสูงอย่างน้อย 44px · ทุกหน้าใช้ได้ที่กว้าง 390px
- บทบาท: `chair` ประธาน · `secretary` เลขานุการ · `member` กรรมการ · เรียงตามลำดับนี้เสมอ
- ขั้นต่ำ: ประธาน 1 + เลขานุการ 1 + กรรมการ ≥ 1 · คนเดียวมีได้บทบาทเดียวในเคสหนึ่ง · ครูห้ามเป็นกรรมการในเคสตัวเอง
- คนที่เป็นกรรมการได้ = มีบทบาท `evaluator` หรือ `type === 'external'` และบัญชีไม่ถูกปิด (เหมือนเดิม)
- ข้อมูลที่ส่งให้หน้าของครู (บทสรุป ความเห็นรายข้อ PA แชร์ แจ้งเตือน) ต้องไม่มีชื่อกรรมการ บทบาท id ผู้ประเมิน หรือคะแนนรายคน (อาจารย์ 18 ธ.ค.)
- คีย์ฐานข้อมูลสมมติเปลี่ยนเป็น `bncc-pa-mock-v4`
- คะแนนตัวอย่างของครู ก. ต้องไม่เปลี่ยน: ค่าเฉลี่ย 2569-2 = 85.71, 2569-1 = 81.75
- ข้อความที่กำหนดตายตัว (ใช้ตรงตัว):
  - `'ต้องมีประธาน 1 คน'` · `'ต้องมีเลขานุการ 1 คน'` · `'ต้องมีกรรมการอย่างน้อย 1 คน'` · `'คนเดียวมีได้บทบาทเดียวในกรรมการชุดนี้'`
  - `'กรรมการของครูคนนี้ยังไม่ครบ 3 บทบาท'` · `'ตั้งผู้อำนวยการในค่าเริ่มต้นกรรมการก่อนเปิดรอบ'`
  - `'มีประธานแล้ว ใช้ปุ่มเปลี่ยนแทน'` · `'มีเลขานุการแล้ว ใช้ปุ่มเปลี่ยนแทน'` · `'กรรมการคนนี้เริ่มให้คะแนนแล้ว เปลี่ยนไม่ได้'` · `'มีกรรมการคนนี้อยู่แล้ว'`
  - `'เลือกผู้อำนวยการจากผู้ที่เป็นกรรมการได้'` · เหตุผลข้าม: `'กรรมการเริ่มให้คะแนนแล้ว'` · `'ครูอยู่ในชุดกรรมการเอง'` · `'ประเมินครบแล้ว'`
  - ป้าย: `'กรรมการยังไม่ครบ'` (งานบุคลากร) · `'รอครบกรรมการ'` (คิวกรรมการ) · `'ครบ 3 บทบาทแล้ว'`
- ข้อความเดิมที่เทสต์ใช้อยู่ให้คงไว้: `'ครูประเมินตนเองในฐานะผู้ประเมินไม่ได้'`, `'ผู้ประเมินคนนี้เริ่มให้คะแนนแล้ว ลบไม่ได้'`

## Review Focus
1. สมาชิกกรรมการรอบ 1 ถูกปิดบัญชีก่อนเปิดรอบ 2 → รอบ 2 ข้ามคนนั้น เคสกลายเป็น "กรรมการยังไม่ครบ" (ไม่พัง ไม่คัดลอกบัญชีที่ปิด) — เทสต์ใน Task 3
2. ตั้งหลายคนพร้อมกันโดยครูที่เลือกบางคนอยู่ในชุดเอง หรือมีกรรมการเริ่มแล้ว → ข้ามเฉพาะคนนั้นพร้อมเหตุผล คนอื่นตั้งได้ — เทสต์ใน Task 5
3. งานบุคลากรลบเลขานุการคนเดียวของเคสที่ยังไม่มีใครเริ่ม → เคสไม่ครบ กรรมการที่เหลือเปิดเคสไม่ได้ทันที — เทสต์ใน Task 6
4. ข้อมูลหน้าครูรั่วชื่อกรรมการทางอ้อม (PA ส่งรายชื่อกรรมการรอบ 1 ไปให้ครูอยู่ตอนนี้, ความเห็นรายข้อ) — เทสต์ใน Task 7
5. เปลี่ยนผู้อำนวยการหลังครูส่ง PA1 แล้ว → ชื่อผู้เห็นชอบใน PA1 ไม่เปลี่ยน และประธานในรอบที่เปิดอยู่ไม่เปลี่ยน — เทสต์ใน Task 3

---

### Task 1: กติกากรรมการกลาง

**Files:**
- Create: `frontend/src/domain/committee.js`
- Modify: `frontend/src/constants/labels.js` (เพิ่ม `ROLE_LABELS` · ยังไม่ลบ `CAPACITY_LABELS` ในงานนี้)
- Test: `frontend/tests/domain/committee.test.js`

**Interfaces:**
- Produces:
  - `ROLE_ORDER = ['chair', 'secretary', 'member']` (committee.js)
  - `ROLE_LABELS = { chair: 'ประธาน', secretary: 'เลขานุการ', member: 'กรรมการ' }` (labels.js)
  - `committeeProblem(members: {userId: string, role: string}[]): string` — `''` เมื่อผ่าน · ตรวจตามลำดับ: ประธาน ≠ 1 → `'ต้องมีประธาน 1 คน'` · เลขานุการ ≠ 1 → `'ต้องมีเลขานุการ 1 คน'` · กรรมการ < 1 → `'ต้องมีกรรมการอย่างน้อย 1 คน'` · userId ซ้ำ → `'คนเดียวมีได้บทบาทเดียวในกรรมการชุดนี้'`
  - `isCommitteeComplete(list: {role: string}[]): boolean` — ประธาน 1, เลขานุการ 1, กรรมการ ≥ 1
  - `sortByRole(list: {role: string}[]): array` — สำเนาที่เรียงตาม `ROLE_ORDER` (คงลำดับเดิมในบทบาทเดียวกัน)

- [ ] **Step 1: เขียนเทสต์ที่ต้องพัง** — `tests/domain/committee.test.js`
  - `committeeProblem([])` → `'ต้องมีประธาน 1 คน'`; สองประธาน → `'ต้องมีประธาน 1 คน'`; ไม่มีเลขานุการ → `'ต้องมีเลขานุการ 1 คน'`; ไม่มีกรรมการ → `'ต้องมีกรรมการอย่างน้อย 1 คน'`; `u-1` เป็นทั้งประธานและกรรมการ → `'คนเดียวมีได้บทบาทเดียวในกรรมการชุดนี้'`; ชุดครบ (chair u-1, secretary u-2, member u-3, member u-4) → `''`
  - `isCommitteeComplete` true กับชุดครบ, false เมื่อขาดบทบาทใดบทบาทหนึ่ง
  - `sortByRole([{role:'member',n:1},{role:'chair'},{role:'member',n:2},{role:'secretary'}])` → chair, secretary, member n1, member n2
- [ ] **Step 2: รันให้พัง** — `cd frontend && npx vitest run tests/domain/committee.test.js` · Expected: FAIL (ไม่มีไฟล์ committee.js)
- [ ] **Step 3: เขียน `committee.js` และ `ROLE_LABELS`**
- [ ] **Step 4: รันให้ผ่าน** — คำสั่งเดิม · Expected: PASS
- [ ] **Step 5: Commit** — `git add frontend/src/domain/committee.js frontend/src/constants/labels.js frontend/tests/domain/committee.test.js && git commit -m "feat(domain): committee roles and rules"`

---

### Task 2: บทบาทแทนตำแหน่ง · ค่าเริ่มต้นกรรมการแทนผู้บริหาร (ข้อมูล + API + ป้าย)

**Files:**
- Modify: `frontend/src/mocks/seed/salary.js` (ลบ `supervisorsOf` · `makeAssignment(evaluation, evaluatorId, role, opts)` เก็บ `role` ไม่มี `capacity`)
- Modify: `frontend/src/mocks/seed/index.js`, `frontend/src/mocks/seed/org.js` (ลบ `LEADERSHIP` · เพิ่ม `COMMITTEE_DEFAULTS = [{ id: 'default', directorId: 'u-dir' }]`)
- Modify: `frontend/src/mocks/seed/pa.js` (PA ที่ `status: 'submitted'` มี `approverName: 'ผู้อำนวยการสมมติ'`)
- Modify: `frontend/src/api/mock/db.js` (คีย์ v4)
- Modify: `frontend/src/api/mock/hr.js`, `evaluator.js`, `teacher.js`, `admin.js`, `auth.js` (ทุกที่ที่อ่าน `capacity`/`leadership`)
- Modify: `frontend/src/api/http/admin.js` (ลบ `saveLeadership`) · `frontend/src/api/types.js`
- Modify: `frontend/src/constants/labels.js` (ลบ `CAPACITY_LABELS`, `LEADERSHIP_POSITIONS` · `POSITION_LABELS` เหลือ `director: 'ผู้อำนวยการ'`, `department_head: 'หัวหน้าแผนก'`)
- Modify (ป้าย capacity → role): `features/evaluator/QueuePage.vue`, `features/evaluator/ScoringPage.vue`, `features/hr/SummaryPage.vue`, `features/hr/cases/CaseLevels.vue`, `features/hr/cases/CaseOverview.vue`, `features/hr/rounds/EvaluatorDrawer.vue`, `features/admin/ScoreEditsPage.vue`, `features/admin/scores/ScoreEditForm.vue`, `features/teacher/SummaryPage.vue`, `features/admin/UsersPage.vue`, `features/admin/users/UserDrawer.vue`
- Modify: `frontend/src/features/admin/OrgPage.vue` · Delete: `frontend/src/features/admin/org/LeadershipPanel.vue`
- Test: `frontend/tests/seed/seed.test.js`, `frontend/tests/features/admin-org.test.js` + เทสต์เดิมที่อ้าง capacity/leadership

**Interfaces:**
- Consumes: Task 1 `ROLE_LABELS`, `sortByRole`
- Produces:
  - assignment: `{ id: 'as-${evaluationId}-${evaluatorId}', evaluationId, evaluatorId, role, status, scores, summaryComment, signatureUrl, confirmedAt }` (id แบบเดิม)
  - collection `committeeDefaults`: `{ id: 'default', directorId: string|null }`
  - ทุก payload ที่เคยมี `capacity` เปลี่ยนเป็น `role` และเรียงด้วย `sortByRole` · ป้ายบุคคลภายนอก: ข้อความ `'บุคคลภายนอก'` ต่อท้ายเมื่อ `user.type === 'external'`
  - `openRound` (ชั่วคราวในงานนี้): ครูทุกคนได้ assignment เดียว `role: 'chair'` = `committeeDefaults.directorId` (Task 3 เพิ่มรอบ 2 และการปฏิเสธ)
  - admin `positionsOf(db, userId)` → `['director']` ถ้าเป็น `directorId` + `'department_head'` ถ้าเป็นหัวหน้าแผนก · `getOrg()` ไม่มี `leadership`

**ข้อมูลตัวอย่าง (กำหนดตายตัว):**
- รอบปิด 2569-1, 2569-2: คนเดิมลำดับเดิม (ผอ., รองฯ 1–4, หัวหน้าแผนก) → `u-dir` chair, `u-dep1` secretary, ที่เหลือ member · ชุดคะแนนเดิมตามลำดับเดิม (ค่าเฉลี่ย 85.71 / 81.75 คงเดิม)
- รอบเปิด 2570-1: chair `u-dir` · secretary `u-dep1` · member = หัวหน้าแผนกของครู (ถ้ามีและไม่ใช่ตัวครู) ไม่อย่างนั้น `u-dep2` · `u-ext` เป็น member เพิ่มให้ `u-t02`, `u-t04` เหมือนเดิม · **`u-t09` และ `u-t12` มีแค่ chair** (ตัวอย่างกรรมการยังไม่ครบ)
- สถานะในรอบเปิดแทนกติกาเดิม: `u-t03` → chair, secretary confirmed · member คนแรก draft · ที่เหลือ pending · `u-t07` → member คนแรก draft ที่เหลือ pending · `u-t08` → ทุกคน confirmed
- `scoreEditLogs` หา assignment ด้วย evaluatorId แทน capacity: log-3 = หัวหน้าแผนกของ `u-t02`, log-2 = `u-dir`, log-1 = `u-dep2` (คนเดิม)

- [ ] **Step 1: เขียน/แก้เทสต์ที่ต้องพัง**
  - `seed.test.js`: `'every assignment has a role and no capacity'` (ทุก assignment มี role ใน ROLE_ORDER และไม่มี key `capacity`) · `'closed-round committees keep 6 people with u-dir chair and u-dep1 secretary'` · `'open round: u-t09 and u-t12 have only a chair; others are complete'` (ใช้ `isCommitteeComplete`) · `'committee defaults director is u-dir and there is no leadership collection'` · แทนเทสต์บรรทัด 102 ที่อ่าน `s.leadership`
  - `admin-org.test.js`: แทน `'one person cannot hold two executive positions'` ด้วย `'org page has no executive section'` → `wrapper.find('[data-test^=leader-]').exists()` เป็น false และไม่มีข้อความ `'ผู้บริหาร'` เป็นหัวข้อ
  - `tests/features/hr-summary.test.js`: แถวรายกรรมการแสดง `'ประธาน'` (แทนป้ายตำแหน่งเดิม)
- [ ] **Step 2: รันให้พัง** — `cd frontend && npx vitest run tests/seed tests/features/admin-org.test.js tests/features/hr-summary.test.js` · Expected: FAIL ตามที่เขียน
- [ ] **Step 3: แก้ข้อมูลตัวอย่าง, API, ป้าย ตาม Interfaces** — แทนการเรียง `CAPACITY_ORDER` ทุกที่ด้วย `sortByRole` · `pendingCounts` ใน `auth.js` ไม่เปลี่ยนกติกาในงานนี้
- [ ] **Step 4: รันทั้งชุด** — `cd frontend && npx vitest run` · Expected: ผ่านทั้งหมด (แก้เทสต์เดิมที่อ้าง `capacity`, `CAPACITY_LABELS`, `leadership` ให้อ่าน `role` · ค่า 85.71 / 81.75 ต้องผ่านโดยไม่แก้ตัวเลข)
- [ ] **Step 5: Commit** — `git commit -am "feat: committee roles replace evaluator capacities; drop executive positions"` (รวมไฟล์ที่ลบ: `git rm frontend/src/features/admin/org/LeadershipPanel.vue`)

---

### Task 3: หน้าค่าเริ่มต้นกรรมการ · เปิดรอบตามกติกา · ผู้เห็นชอบ PA1

**Files:**
- Create: `frontend/src/features/hr/CommitteeDefaultsPage.vue`
- Modify: `frontend/src/api/mock/hr.js`, `frontend/src/api/http/hr.js`, `frontend/src/api/mock/teacher.js` (`paContext`, `submitPa`)
- Modify: `frontend/src/router/routes.js` (`/hr/committee`, name `hr-committee`, meta `{ layout: 'app', ...HR, title: 'ค่าเริ่มต้นกรรมการ' }`) · `frontend/src/router/nav.js` (เมนูงานบุคลากรและเมนูดูอย่างเดียวของแอดมิน ต่อจาก "คลังตัวชี้วัด")
- Test: `frontend/tests/features/committee-defaults.test.js`

**Interfaces:**
- Consumes: Task 2 `committeeDefaults`, assignment `role`
- Produces:
  - `getCommitteeDefaults(): { directorId: string|null, directorName: string, candidates: {id, name, type, org}[] }` (candidates = คนที่เป็นกรรมการได้)
  - `saveCommitteeDefaults({ directorId }): { directorId }` — ไม่อยู่ใน candidates → `ApiError('VALIDATION', 'เลือกผู้อำนวยการจากผู้ที่เป็นกรรมการได้')` · audit `'committee.defaults'` (actor `u-hr`)
  - `openRound(...)`:
    - ไม่มี `directorId` → `ApiError('VALIDATION', 'ตั้งผู้อำนวยการในค่าเริ่มต้นกรรมการก่อนเปิดรอบ')` ไม่สร้างอะไรเลย
    - รอบ 2: คัดลอกกรรมการทุกคน + role จากรอบ 1 ของปีงบเดียวกัน (status pending, scores `{c1:{},c2:{},c3:{}}`, ไม่มีความเห็น/ลายเซ็น) · ข้ามบัญชีที่ถูกปิด · ครูที่ไม่มีกรรมการรอบ 1 → chair = director
    - รอบ 1: chair = director อย่างเดียว · ข้ามถ้า director คือตัวครู
  - `submitPa` เก็บ `approverName` = ชื่อผู้อำนวยการ ณ ตอนส่ง · `paContext().signerName = pa.approverName || ชื่อผู้อำนวยการปัจจุบัน`
- หน้า: `data-test="director-select"`, `data-test="save-defaults"`, ข้อความอธิบายตามสเปก 5.2 · แอดมิน (`readonly`) เห็นชื่ออย่างเดียว ไม่มีปุ่มบันทึก

- [ ] **Step 1: เขียนเทสต์ที่ต้องพัง** — `committee-defaults.test.js`
  - `'page shows the current director and saves a new one with an audit entry'` → เห็น `'ผู้อำนวยการสมมติ'` · เลือก `u-dep1` + บันทึก → `db.get('committeeDefaults','default').directorId === 'u-dep1'` · audit ล่าสุด `{ actorId: 'u-hr', action: 'committee.defaults' }`
  - `'admin sees the page read-only'` → ไม่มี `[data-test=save-defaults]`
  - `'saving a teacher-only or disabled user is refused'` → `saveCommitteeDefaults({ directorId: 'u-t01' })` rejects message `'เลือกผู้อำนวยการจากผู้ที่เป็นกรรมการได้'`
  - `'opening a round without a director is refused and creates nothing'` → ตั้ง directorId null, ปิดรอบ 2570-1, เปิด 2570-2 → rejects `'ตั้งผู้อำนวยการในค่าเริ่มต้นกรรมการก่อนเปิดรอบ'` · ไม่มีรอบ `2570-2`
  - `'round 2 copies round-1 committee with roles, blank scores'` → ปิด 2570-1 เปิด 2570-2 → เคส `se-u-t04-2570-2` มีคนและบทบาทเท่ากับ `se-u-t04-2570-1` ทุก status `'pending'`
  - `'[Review Focus 1] a disabled round-1 member is skipped in round 2'` → ปิดบัญชี `u-dep1` ก่อนเปิด 2570-2 → เคส u-t04 ไม่มี u-dep1 และ `isCommitteeComplete` = false
  - `'round 1 of a new year gets only the director as chair'` → เปิด 2571-1 (หลังปิด 2570-1) → ทุกเคสมี assignment เดียว role chair = director
  - `'[Review Focus 5] changing the director keeps submitted PA1 approver and open-round chairs'` → `completePa(db, 'pa-u-t01-2570')` (tests/helpers/completePa.js) แล้ว `api.teacher.submitPa('u-t01', 2570)` → เปลี่ยน director เป็น `u-dep1` → `getDocuments` ของครู ก. ปี 2570 `signerName === 'ผู้อำนวยการสมมติ'` · chair ของ `se-u-t04-2570-1` ยังเป็น `u-dir` · `api.teacher.getPa('u-t09', 2570).signerName` (PA1 ยังเป็นร่าง) = ชื่อของ `u-dep1`
- [ ] **Step 2: รันให้พัง** — `cd frontend && npx vitest run tests/features/committee-defaults.test.js` · Expected: FAIL
- [ ] **Step 3: เขียน API, หน้า, route, เมนู**
- [ ] **Step 4: รันไฟล์นี้ + ทั้งชุด** — `npx vitest run tests/features/committee-defaults.test.js` แล้ว `npx vitest run` · Expected: PASS ทั้งหมด
- [ ] **Step 5: Commit** — `git commit -am "feat(hr): committee defaults, round opening rules, PA1 approver snapshot"` (รวมไฟล์ใหม่ด้วย `git add`)

---

### Task 4: จัดการกรรมการรายคน

**Files:**
- Create: `frontend/src/features/hr/rounds/CommitteeDrawer.vue` · Delete: `frontend/src/features/hr/rounds/EvaluatorDrawer.vue`
- Modify: `frontend/src/api/mock/hr.js`, `frontend/src/api/http/hr.js`, `frontend/src/features/hr/RoundsPage.vue`
- Test: `frontend/tests/features/hr-rounds.test.js`

**Interfaces:**
- Consumes: Task 1 `committeeProblem`, `isCommitteeComplete`, `sortByRole`, `ROLE_LABELS`
- Produces:
  - `addEvaluator(evaluationId, userId, role = 'member')` — chair/secretary ที่มีคนแล้ว → `'มีประธานแล้ว ใช้ปุ่มเปลี่ยนแทน'` / `'มีเลขานุการแล้ว ใช้ปุ่มเปลี่ยนแทน'` · คนซ้ำ → `'มีกรรมการคนนี้อยู่แล้ว'` · กติกาเดิมอื่นคงไว้ · audit `'assignment.add'`
  - `replaceEvaluator(assignmentId, userId)` — แทนคนในตำแหน่งเดิม (role เดิม) · คนเดิมไม่ใช่ pending → `ApiError('CONFLICT', 'กรรมการคนนี้เริ่มให้คะแนนแล้ว เปลี่ยนไม่ได้')` · ใช้กติกาเลือกคนเดียวกับ addEvaluator · audit `'assignment.replace'`
  - `removeEvaluator(assignmentId)` — กติกาเดิม (ลบได้แม้ทำให้บทบาทว่าง)
  - `getRoundsOverview().rows[].evaluators` = `{ assignmentId, userId, name, role, external: boolean, status }[]` เรียงตามบทบาท · `rows[].committeeComplete: boolean` · `counts.committeeIncomplete: number`
- หน้า:
  - ลิ้นชัก `data-test="committee-drawer"`: สถานะ `data-test="committee-status"` (`'ครบ 3 บทบาทแล้ว'` / `'กรรมการยังไม่ครบ'`) · ส่วน `data-test="role-chair"`, `role-secretary`, `role-member` · แถวคน `data-test="committee-row"` · ปุ่ม `replace-evaluator` (ประธาน/เลขานุการ, เปิดตัวเลือกในแถว + ยืนยัน `data-test="replace-confirm"`), `remove-evaluator` (ทุกคนที่ยัง pending) · ตำแหน่งว่าง: `select[data-test=assign-select-chair|assign-select-secretary]` + ปุ่ม `assign-chair` / `assign-secretary` · กรรมการ: `select[data-test=candidate-select]` + ปุ่ม `add-evaluator` (บทบาท member)
  - ตารางรอบประเมิน: คอลัมน์ "กรรมการ" แสดง "ยืนยัน x / n" + รายชื่อแบบ "ประธาน: ชื่อ" · ป้าย `'กรรมการยังไม่ครบ'` (`data-test="committee-incomplete"`) · ตัวกรองสถานะเพิ่ม `{ v: 'committee', l: 'กรรมการยังไม่ครบ' }` · ปุ่ม `manage-evaluators` ข้อความ "จัดการกรรมการ"

- [ ] **Step 1: แก้/เขียนเทสต์ที่ต้องพัง** — `hr-rounds.test.js`
  - แก้ `'drawer adds the external evaluator to teacher-a'` ให้หา `[data-test=committee-drawer]` และเห็น `'ประธาน'` + `'ผู้อำนวยการสมมติ'` ก่อนเพิ่ม (ที่เหลือเหมือนเดิม) และ assignment ใหม่มี `role: 'member'`
  - `'incomplete committee shows a badge and the filter lists u-t09 and u-t12'` → ตัวกรอง `committee` เหลือ 2 แถว มี `ครูสมมติ` ของ u-t09 และ u-t12 · แต่ละแถวมี `[data-test=committee-incomplete]`
  - `'assigning a secretary and a member completes the committee'` → เปิดลิ้นชักของ u-t09 → ตั้ง secretary `u-dep1`, เพิ่ม member `u-dep2` → `committee-status` = `'ครบ 3 บทบาทแล้ว'`
  - `'a filled chair slot cannot be added twice'` → `addEvaluator('se-u-t04-2570-1','u-dep3','chair')` rejects `'มีประธานแล้ว ใช้ปุ่มเปลี่ยนแทน'`
  - `'replacing a pending chair keeps the role'` → `replaceEvaluator('as-se-u-t09-2570-1-u-dir','u-dep3')` → เคสมี `u-dep3` role chair, ไม่มี `u-dir` · audit ล่าสุด `'assignment.replace'`
  - `'a started member cannot be replaced'` → `replaceEvaluator('as-se-u-t03-2570-1-u-dir','u-dep4')` rejects `'กรรมการคนนี้เริ่มให้คะแนนแล้ว เปลี่ยนไม่ได้'`
  - `'the same person cannot hold two roles'` → `addEvaluator('se-u-t04-2570-1','u-dep1','member')` rejects `'มีกรรมการคนนี้อยู่แล้ว'`
- [ ] **Step 2: รันให้พัง** — `cd frontend && npx vitest run tests/features/hr-rounds.test.js` · Expected: FAIL
- [ ] **Step 3: เขียน API และลิ้นชัก/ตาราง**
- [ ] **Step 4: รันไฟล์นี้ + ทั้งชุด** — Expected: PASS (แก้ `scope-additions.test.js` ถ้าข้อความ audit เปลี่ยน)
- [ ] **Step 5: Commit** — `git commit -am "feat(hr): manage committee roles per teacher"` (รวม `git rm` EvaluatorDrawer และ `git add` CommitteeDrawer)

---

### Task 5: ตั้งกรรมการหลายคนพร้อมกัน

**Files:**
- Create: `frontend/src/features/hr/rounds/BulkCommitteeDialog.vue`
- Modify: `frontend/src/api/mock/hr.js`, `frontend/src/api/http/hr.js`, `frontend/src/features/hr/RoundsPage.vue`
- Test: `frontend/tests/features/hr-bulk-committee.test.js`

**Interfaces:**
- Consumes: Task 1 `committeeProblem` · Task 3 `getCommitteeDefaults` · Task 4 แถวตาราง
- Produces:
  - `setCommittee(evaluationIds: string[], { chairId, secretaryId, memberIds: string[] }): { applied: string[], skipped: { evaluationId, teacherName, reason }[] }`
    - ตรวจชุดก่อนด้วย `committeeProblem` (memberIds ว่าง/ซ้ำถูกจับที่นี่) และทุกคนต้องเป็นกรรมการได้ (ข้อความเดิม `'บุคคลนี้ยังไม่มีบทบาทผู้ประเมิน ให้แอดมินเพิ่มบทบาทก่อน'`) · ไม่ผ่าน → throw ไม่แตะข้อมูล
    - ต่อเคส: ข้ามถ้า `ev.status === 'completed'` → `'ประเมินครบแล้ว'` · มี assignment ที่ไม่ใช่ pending → `'กรรมการเริ่มให้คะแนนแล้ว'` · ครูอยู่ในชุด → `'ครูอยู่ในชุดกรรมการเอง'` · ไม่อย่างนั้นลบ assignment เดิมของเคสแล้วใส่ชุดใหม่ (pending)
    - audit 1 รายการ `'committee.bulk'` ข้อความ `ตั้งกรรมการให้ ${applied.length} คน · ข้าม ${skipped.length} คน`
- หน้า: ช่องเลือกรายแถว `input[data-test=select-row]` (aria-label `เลือก ${ชื่อครู}`) · ปุ่ม `data-test="select-all"` "เลือกทั้งหมดที่แสดง" (ตามตัวกรองปัจจุบัน) · ปุ่ม `data-test="bulk-committee"` "ตั้งกรรมการให้ที่เลือก (N)" ปิดเมื่อ N = 0 · หน้าต่าง `data-test="bulk-dialog"`: `select[data-test=bulk-chair]` (ค่าแรก = directorId), `bulk-secretary`, รายการ `select[data-test=bulk-member]` + ปุ่ม `bulk-add-member` · ปุ่ม `bulk-apply` · ผล `data-test="bulk-result"` = `ตั้งแล้ว X คน · ข้าม Y คน` + รายชื่อที่ข้ามพร้อมเหตุผล · ข้อผิดพลาดของชุดแสดงใน `data-test="bulk-error"`

- [ ] **Step 1: เขียนเทสต์ที่ต้องพัง** — `hr-bulk-committee.test.js`
  - `'selecting two incomplete teachers and applying a set completes both'` → ตัวกรอง committee → `select-all` → `bulk-committee` → chair u-dir, secretary u-dep1, member u-dep2 → `bulk-result` = `'ตั้งแล้ว 2 คน · ข้าม 0 คน'` · เคส u-t09, u-t12 ครบ
  - `'[Review Focus 2] self and started cases are skipped with reasons'` → `setCommittee(['se-u-t05-2570-1','se-u-t09-2570-1','se-u-t03-2570-1'], { chairId:'u-dir', secretaryId:'u-dep1', memberIds:['u-t05'] })` → `applied` = `['se-u-t09-2570-1']` · skipped มี `{ evaluationId:'se-u-t05-2570-1', reason:'ครูอยู่ในชุดกรรมการเอง' }` และ `{ evaluationId:'se-u-t03-2570-1', reason:'กรรมการเริ่มให้คะแนนแล้ว' }` · assignment ของ u-t03 ไม่เปลี่ยน
  - `'an invalid set is refused and nothing changes'` → ไม่มี secretary → rejects `'ต้องมีเลขานุการ 1 คน'` · จำนวน assignments ทั้งหมดเท่าเดิม
  - `'bulk apply writes one audit entry'` → audit ล่าสุด action `'committee.bulk'`
- [ ] **Step 2: รันให้พัง** — `cd frontend && npx vitest run tests/features/hr-bulk-committee.test.js` · Expected: FAIL
- [ ] **Step 3: เขียน API, ช่องเลือก, หน้าต่าง**
- [ ] **Step 4: รันไฟล์นี้ + ทั้งชุด** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(hr): set one committee for many teachers"` (+ `git add` ไฟล์ใหม่)

---

### Task 6: ด่านกรรมการไม่ครบ

**Files:**
- Modify: `frontend/src/api/mock/evaluator.js`, `frontend/src/api/mock/auth.js` (`pendingCounts`), `frontend/src/features/evaluator/QueuePage.vue`
- Test: `frontend/tests/features/evaluator-queue.test.js`, `frontend/tests/features/evaluator-scoring.test.js`

**Interfaces:**
- Consumes: Task 1 `isCommitteeComplete`
- Produces:
  - `caseContext` (ใช้กับ `getCase`, `saveScores`, `confirm`) → เคสที่กรรมการไม่ครบ: `ApiError('FORBIDDEN', 'กรรมการของครูคนนี้ยังไม่ครบ 3 บทบาท')` (ตรวจหลังสิทธิ์เข้าเคส ก่อนตรวจว่าครูส่งแล้ว)
  - `getQueue().items[].committeeComplete: boolean` · ปุ่มในคิว: ไม่ครบ → `<span data-test="case-action" class="action disabled">รอครบกรรมการ</span>` (มาก่อนเงื่อนไข "รอครูส่ง")
  - `pendingCounts` ไม่นับเคสที่กรรมการไม่ครบ

- [ ] **Step 1: เขียนเทสต์ที่ต้องพัง**
  - `evaluator-queue.test.js`: `'director queue marks u-t09 as waiting for a full committee'` → แถวของ u-t09 มี `'รอครบกรรมการ'` และไม่มีลิงก์ `/evaluate/`
  - `evaluator-scoring.test.js`: `'[Review Focus 3] removing the only secretary blocks the case at once'` → `removeEvaluator('as-se-u-t04-2570-1-u-dep1')` แล้ว `api.evaluator.getCase('u-dir','as-se-u-t04-2570-1-u-dir')` rejects `{ code:'FORBIDDEN', message:'กรรมการของครูคนนี้ยังไม่ครบ 3 บทบาท' }` · `saveScores` และ `confirm` rejects ข้อความเดียวกัน
  - `'pending counts skip incomplete committees'` → ทำเคส u-t04 ให้ไม่ครบ → `pendingCounts('u-dir').evaluator` ลดลง 1 จากค่าก่อนหน้า
- [ ] **Step 2: รันให้พัง** — `cd frontend && npx vitest run tests/features/evaluator-queue.test.js tests/features/evaluator-scoring.test.js` · Expected: FAIL
- [ ] **Step 3: เขียนด่านใน API และป้ายในคิว**
- [ ] **Step 4: รันสองไฟล์ + ทั้งชุด** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(evaluator): block scoring until the committee has all three roles"`

---

### Task 7: หน้าครูไม่เปิดเผยกรรมการ

**Files:**
- Modify: `frontend/src/api/mock/teacher.js` (`getSummary`, `itemCommentsOf`, `getPa`/`paContext`), `frontend/src/features/teacher/SummaryPage.vue`, ส่วนที่ใช้ `round1Assignments` ฝั่งครู (`features/teacher/PaPage.vue` และลูก)
- Test: `frontend/tests/features/summary.test.js`, `frontend/tests/features/teacher-anonymity.test.js`

**Interfaces:**
- Produces:
  - `getSummary().comments: { text: string }[]` เรียงตามข้อความ (`localeCompare(..., 'th')`) · ไม่มี `evaluatorIndex`, `evaluatorName`, `role`
  - `getSummary().itemComments: { itemLabel: string, text: string }[]` เรียงตามลำดับข้อ แล้วตามข้อความ · ไม่มีข้อมูลผู้ประเมิน
  - `getPa()` แทน `round1Assignments` ด้วย `round1Started: boolean` (= มีกรรมการรอบ 1 เริ่มแล้ว) · ฝั่งหน้าใช้ค่าใหม่กับ `isPaTextLocked`
  - หน้าบทสรุป: หัวข้อ "ความเห็นของกรรมการ" · แต่ละความเห็นไม่มีบรรทัด "ผู้ประเมินคนที่ …"

- [ ] **Step 1: แก้/เขียนเทสต์ที่ต้องพัง**
  - `summary.test.js`: แก้ `'teacher-a 2569-2: totals 92.00 · 85.71 · 100, grade ดีมาก, comment from evaluator 2'` ให้ตรวจว่าความเห็นแสดงอยู่ และหน้าไม่มีข้อความ `'ผู้ประเมินคนที่'`
  - `teacher-anonymity.test.js`:
    - `'[Review Focus 4] teacher payloads carry no committee names, ids or per-person scores'` → สำหรับครู ก. รอบ 2569-2: `JSON.stringify(await api.teacher.getSummary('u-t01','2569-2'))` และ `JSON.stringify(await api.teacher.getPa('u-t01', 2569))` ไม่มีชื่อของกรรมการทุกคนในเคสนั้น (ดึงจาก db), ไม่มี `'u-dir'`, `'u-dep'`, `'evaluatorName'`, `'evaluatorId'`, `'role'` · `getShare('demo-public')` ไม่มีชื่อกรรมการ
    - `'PA text lock still works without the committee list'` → ครูที่กรรมการรอบ 1 เริ่มแล้ว (`u-t03` ปี 2570): `getPa` ได้ `round1Started: true` และหน้า PA1 แสดงสถานะล็อกเหมือนเดิม
    - `'comments are ordered by text, not by role'` → ความเห็นสรุปของครู ก. 2569-2 เรียงตามตัวอักษร
- [ ] **Step 2: รันให้พัง** — `cd frontend && npx vitest run tests/features/summary.test.js tests/features/teacher-anonymity.test.js` · Expected: FAIL
- [ ] **Step 3: แก้ API และหน้า**
- [ ] **Step 4: รันสองไฟล์ + ทั้งชุด** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(teacher): hide committee identities and per-person scores from teachers"`

---

## Closing checks
- [ ] `cd frontend && npx vitest run` → ผ่านทั้งหมด · `npx vite build` → สำเร็จ ไม่มี error
- [ ] ภาพหน้าจอ 390px และ 1280px: หน้าค่าเริ่มต้นกรรมการ · ลิ้นชักกรรมการ (ครบ/ไม่ครบ) · หน้าต่างตั้งหลายคน + ผล · คิวกรรมการที่มี "รอครบกรรมการ" · บทสรุปของครูที่ไม่มีชื่อกรรมการ · หน้าแผนกของแอดมินที่ไม่มีส่วนผู้บริหาร
- [ ] ตรวจทั้ง branch ด้วยตัวเอง (ไม่มีผู้ตรวจแยกตามนโยบายของ session) · ลงบันทึกในสมุดงาน
- [ ] PROGRESS.md: บันทึก 18 ธ.ค. งานข้อ 3 ช่วง 3.1 + แถวหน้า `/hr/committee`
- [ ] เสนอบรรทัด README ข้อ 13 ให้ผู้ใช้อนุมัติก่อนแก้
- [ ] อัปเดต artifact ชุดตรวจทาน และส่งไฟล์ไปที่ C:\project_end (ไม่ commit บนเครื่องผู้ใช้)
