# Frontend ชุดตรวจทาน (ข้อมูลสมมติ) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** สร้าง frontend ตัวจริงของระบบประเมินบุคลากร วิทยาลัยพณิชยการบางนา ครบทุกหน้าทุกบทบาท ใช้ข้อมูลสมมติผ่านชั้น service ที่สลับไปเรียก backend ได้ภายหลัง ให้อาจารย์ดูภายใน 1 สัปดาห์

**Architecture:** Vue 3 SPA แบ่งโฟลเดอร์ตามบทบาท (`features/<role>`) หน้าจอเรียกข้อมูลผ่าน `src/api` เท่านั้น ซึ่งเลือก implementation `mock` (db ใน localStorage + seed) หรือ `http` (Axios) ด้วย env ตรรกะคะแนน/สถานะ/ความครบเป็นโค้ดล้วนใน `src/domain` มีเทสต์ครบ หน้าที่กรอกหนักใช้ component `MasterDetail` ร่วมกัน

**Tech Stack:** Vue 3.5 · Vite 8 · Vue Router 5 · Pinia 4 · Axios · PrimeVue **4.5.5 (MIT)** + `@primeuix/themes` 2.0.3 · Tailwind 4 + `@tailwindcss/vite` + `tailwindcss-primeui` · `@tabler/icons-vue` · `aos` · `@fontsource/ibm-plex-sans-thai` · Vitest 5 + `@vue/test-utils` + jsdom (JavaScript, ไม่ใช้ TypeScript)

**Spec:** `docs/superpowers/specs/2026-12-10-frontend-design.md` (อ่านคู่กับ `README.md` หัวข้อ 3 สำหรับชื่อตัวชี้วัดและสูตร)

## Global Constraints

- ข้อความ UI ภาษาไทยทั้งหมด ชื่อไฟล์/ตัวแปร/route ภาษาอังกฤษ `index.html` มี `lang="th"`
- ข้อมูลสมมติเท่านั้น ชื่อรูปแบบ "ครูสมมติ ก." อีเมลโดเมน `example.ac.th` ห้ามใช้ข้อมูลจาก `skill/*.sql` หรือคลิป
- ห้ามแต่งหัวข้อประเมิน: ชื่อตัวชี้วัด/หมวดภาระงาน/องค์ 3 ข้อ 1/เกณฑ์องค์ 2 คัดลอกจาก README 3.1–3.2 ตรงตัว · ข้อความที่ไม่มีแหล่งใช้ค่าคงที่ `PENDING_TEXT = '[รอข้อความจากแบบฟอร์มจริง]'`
- ไม่มีอิโมจิในโค้ด UI · ไอคอนจาก `@tabler/icons-vue` เท่านั้น ไอคอนตกแต่ง `aria-hidden="true"` ปุ่มไอคอนอย่างเดียวมี `aria-label`
- สีจาก CSS variables ในสเปก 5.1 เท่านั้น (`--brand-600 #A50E1B`, `--brand-700 #7F131B`, `--brand-50 #FBECEC`, `--brand-100 #F3D3D6`, `--ink #141414`, `--text-2 #5C5C5C`, `--text-3 #737373`, `--line #E4E4E2`, `--surface #FFFFFF`, `--surface-2 #F6F6F5`, success/warning/info ตามสเปก) ไม่มี gradient ไม่มีโหมดมืด
- ฟอนต์ IBM Plex Sans Thai 400/500/600 จาก `@fontsource` เนื้อหา 16px line-height 1.6 ตัวเลขคะแนน `tabular-nums`
- จุดกดสูง ≥ 44px · ทำงานที่ 360px โดยไม่มีแถบเลื่อนแนวนอนของทั้งหน้า
- AOS: `fade-up` เท่านั้น `once:true, duration:300, offset:24` เฉพาะจุดในสเปก 5.5 ปิดเมื่อ `prefers-reduced-motion: reduce`
- วันที่ไทย พ.ศ. ผ่าน `Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok' })` เช่น "31 มี.ค. 2570" เวลา "10:42 น."
- หน้าจอห้าม import `src/mocks/*` ตรงๆ ต้องผ่าน `src/api`
- ค่าตั้งต้นระหว่างรอคำตอบอาจารย์อยู่ใน `src/config/policy.js` ที่เดียว
- ทุกหน้าที่โหลดข้อมูล: ระหว่างโหลดแสดง `SkeletonBlock` · api reject แสดง `ErrorState` พร้อมปุ่ม "ลองใหม่" · ข้อมูลว่างแสดง `EmptyState` · ApiError VALIDATION/CONFLICT แสดงข้อความภาษาไทยใต้ช่องหรือเป็น toast ไม่ใช่ข้อความดิบ
- PrimeVue ต้องเป็น 4.5.5 (MIT) ห้ามอัปเป็น 5.x (ใบอนุญาตเชิงพาณิชย์ ต้องใช้ license key)
- ที่ทำงาน: โปรเจกต์อยู่ที่ `frontend/` ในโฟลเดอร์ `project_end` · ผู้ทำงานใน workspace ของตัวเอง (cloud) แล้ว sync ไปเครื่องผู้ใช้ตามขั้น "Sync" ไม่ commit ลง repo ของผู้ใช้จนกว่าผู้ใช้สั่ง

## Review Focus

1. **localStorage ใช้ไม่ได้/เต็ม/ข้อมูลเสีย** (โหมดส่วนตัว Safari, JSON พัง) → แอปต้องเปิดได้ด้วย seed ในหน่วยความจำ ไม่จอขาว · เทสต์ใน Task 6
2. **ปุ่มกดพูดเจอข้อผิดพลาดกลางคัน** (ไม่อนุญาตไมค์, ไม่มีเสียง, เน็ตหลุด) → ปุ่มกลับสถานะปกติ ข้อความเดิมไม่หาย มีข้อความแจ้งใต้ช่อง · เทสต์ใน Task 12
3. **กดส่งซ้ำสองครั้งเร็วๆ** (ส่ง PA1, ส่งแบบเลื่อนขั้น, ยืนยันผล) → ส่งครั้งเดียว ปุ่มแสดงกำลังส่ง · เทสต์ใน Task 19, Task 20 และ Task 23
4. **ลิงก์ตรงไปข้อที่ไม่มี** (`/me/pa/2570/ind-9.9`, รอบที่ไม่มี) → ไปข้อแรก/หน้าแจ้งไม่พบ ไม่จอว่าง · เทสต์ใน Task 14 และ Task 20
5. **เปลี่ยนหน้าก่อนบันทึกอัตโนมัติทำงาน** → บันทึกค้างถูกส่งทันทีตอนออกจากหน้า ไม่หาย · เทสต์ใน Task 10

---

## โครงไฟล์ (ล็อกการแบ่งความรับผิดชอบ)

```
frontend/
  package.json  vite.config.js  index.html  .gitignore  README.md  PROGRESS.md
  public/favicon.png
  src/
    main.js  App.vue
    app/primevue-preset.js     preset แดงจาก Aura + locale ไทย
    app/aos.js                 initAos(), refreshAos()
    styles/tokens.css base.css main.css
    assets/brand/ovec-logo.svg
    config/policy.js  config/env.js
    constants/labels.js        ป้ายภาษาไทยของ standing/role/status/grade/capacity
    utils/format.js            วันที่ไทย, คะแนน
    domain/scoring.js grade.js status.js pa-progress.js
    api/index.js  api/types.js (JSDoc)  api/http/client.js  api/http/*.js
    api/mock/db.js  api/mock/latency.js  api/mock/{auth,account,teacher,evaluator,hr,admin,public,notifications}.js
    mocks/seed/{org,users,rounds,indicators,indicator-texts,pa,salary,assignments,misc,index}.js
    stores/auth.js  stores/ui.js
    router/index.js  router/routes.js  router/access.js  router/nav.js
    composables/useBreakpoint.js useAutosave.js useSubmitOnce.js
    layouts/AuthLayout.vue AppShell.vue PublicLayout.vue TopBar.vue SideNav.vue BottomNav.vue NotificationBell.vue UserMenu.vue
    components/  PageHeader StatusBadge KpiCard EmptyState ErrorState SkeletonBlock ReadOnlyBanner ResponsiveTable StatusStepper LevelPicker VoiceTextarea EvidenceUploader MasterDetail SignaturePad (.vue)
    features/auth/  LoginPage TwoFactorPage ChooseRolePage AccountNotFound
    features/common/ NotFoundPage ForbiddenPage ProfilePage
    features/teacher/ RoundsPage PaPage pa/*Editor.vue SalaryPage salary/*.vue SummaryPage summary/*.vue
    features/evaluator/ QueuePage ScoringPage scoring/*.vue
    features/hr/ IndicatorsPage RoundsPage SummaryPage hr/*.vue
    features/admin/ UsersPage ScoreEditsPage OrgPage admin/*.vue
    features/public/ SharePage
  tests/setup.js  tests/helpers/mountPage.js  tests/**/*.test.js
```

## รูปแบบข้อมูลกลาง (เขียนเป็น JSDoc ใน `src/api/types.js` ใน Task 6)

- **รหัสวิทยฐานะ** `Standing`: `'none'` (ครู ยังไม่มีวิทยฐานะ) · `'professional'` (ชำนาญการ) · `'senior_professional'` (ชำนาญการพิเศษ) · `'expert'` (เชี่ยวชาญ) · `'senior_expert'` (เชี่ยวชาญพิเศษ)
- **บทบาท** `Role`: `'admin' | 'hr' | 'teacher' | 'evaluator'` · **ตำแหน่ง** `Position`: `'director' | 'deputy_academic' | 'deputy_planning' | 'deputy_resources' | 'deputy_student_affairs' | 'department_head'`
- `User { id, name, email, type: 'internal'|'external', roles: Role[], departmentId|null, standing: Standing|null, phone, avatarUrl, signatureUrl, status: 'active'|'never_logged_in'|'disabled', org: string|null }`
- `Department { id, name, headUserId|null }` · `Leadership { position, userId|null }`
- `Round { id: '2570-1', fiscalYear: 2570, number: 1|2, startDate, endDate, teacherDeadline, evaluatorDeadline, status: 'draft'|'open'|'closed', standings: Standing[] }` (วันที่เป็น ISO string)
- `Indicator { id, standing, part: 'workload'|'standard'|'challenge', area: 1|2|3|null, code, title, description, suggestions: string[], scale: 4|5, evidenceRequired: boolean, usedCount }` · code: ภาระงาน `'1.1'`–`'1.4'` (part workload), ตัวชี้วัด `'1.1'`–`'3.3'` (part standard), ประเด็นท้าทาย `'method'|'quantitative'|'qualitative'` (part challenge) · id = `${standing}:${part}:${code}`
- `Evidence { id, kind: 'file'|'link', name, url, mime, size, caption, addedAt }` (ลำดับ = ลำดับใน array)
- `PaAgreement { id, userId, fiscalYear, standing, indicators: Indicator[] (สำเนา ณ วันเริ่ม), teachingType: 'vocational'|'general', status: 'draft'|'submitted', submittedAt|null, workload: WorkloadRow[], workloadEvidence: { [semester]: Evidence[] }, entries: PaEntry[], challenge: Challenge, signedFiles: Evidence[] }`
  - `WorkloadRow { id, semester: string ('2/2569'), categoryCode: '1.1'..'1.4', title, detail, hours }`
  - `PaEntry { id, indicatorId, tasks, outcomes, indicatorText, evidence: Evidence[] }`
  - `Challenge { title, problem, method, expectedQuantitative, expectedQualitative, actualResult, evidence: Evidence[] }`
- `C3Item { id: 'c3-1'..'c3-10', order, text, isPlaceholder }`
- `SalaryEvaluation { id, userId, roundId, paId, status: 'draft'|'submitted'|'locked'|'completed', submittedAt|null, self: SelfScores }`
  - `SelfScores { c1: { [indicatorId]: { level|null, note } }, c2: { level|null, tasks: C2Task[] }, c3: { [c3ItemId]: { level|null, description, evidence: Evidence[] } } }`
  - `C2Task { id, title, orderRef, result, evidence: Evidence[] }`
- `Assignment { id, evaluationId, evaluatorId, capacity: Position|'external'|'added', status: 'pending'|'draft'|'confirmed', scores: { c1: {[indicatorId]: {level, comment}}, c2: {level, comment}, c3: {[c3ItemId]: {level, comment}} }, summaryComment, signatureUrl, confirmedAt|null }`
- `ItemRef` (รายการคะแนน): `'c1:<indicatorId>' | 'c2' | 'c3:<c3ItemId>'`
- `ScoreEditLog { id, at, adminId, evaluationId, assignmentId, itemRef, oldValue, newValue, reason }`
- `Notification { id, userId, text, to, createdAt, read }` · `Share { token, userId, roundId, visibility: 'private'|'evaluators'|'public', showEvidenceFiles, expiresAt|null, revoked }` · `AuditLog { id, at, actorId, action, detail }`
- `ComponentScores { c1Part1, c1Part2, c1, c2, c3, total }` (ตัวเลข ปัดตามกฎ Task 2)
- **itemKey ใน URL:** PA1 `basic` · `workload-1.1`..`workload-1.4` · `ind-1.1`..`ind-3.3` · `challenge` · `signed` · `submit` · เลื่อนขั้นองค์ 1 `ind-1.1`..`ind-3.3`, `challenge-method`, `challenge-quantitative`, `challenge-qualitative` · ผู้ประเมิน เหมือนองค์ 1 + `c2` + `c3-1`..`c3-10` + `summary`

---

## ช่วงที่ 1 · โครงโปรเจกต์ ระบบดีไซน์ domain

### Task 1: ตั้งโปรเจกต์ + ระบบดีไซน์ + เทสต์

**Files:**
- Create: `frontend/package.json`, `vite.config.js`, `index.html`, `.gitignore` (`node_modules`, `dist`), `README.md` (วิธีรัน), `PROGRESS.md` (โครงตามสเปก 13 + ตารางค่าตั้งต้นสเปก 10), `src/main.js`, `src/App.vue`, `src/app/primevue-preset.js`, `src/app/aos.js`, `src/styles/{tokens,base,main}.css`, `src/assets/brand/ovec-logo.svg` (สำเนาไฟล์ที่ผู้ใช้ส่ง), `public/favicon.png` (แปลงจากโลโก้ 64px), `src/config/env.js`, `tests/setup.js`
- Test: `tests/app/preset.test.js`, `tests/app/aos.test.js`

**Interfaces:**
- Produces: `brandPreset` (`definePreset(Aura, …)` primary 50→`#FBECEC`, 100→`#F3D3D6`, 500/600→`#A50E1B`, 700/800→`#7F131B`) · `primeLocaleTh` (object locale ไทยของ PrimeVue) · `initAos(): void`, `refreshAos(): void`, `shouldReduceMotion(): boolean` · `env = { apiMode: 'mock'|'http', routerMode: 'hash'|'history', apiBaseUrl }` จาก `VITE_API_MODE` (ค่าเริ่ม `mock`), `VITE_ROUTER_MODE` (ค่าเริ่ม `hash`), `VITE_API_BASE_URL` (ค่าเริ่ม `/api`)
- npm scripts: `dev`, `build`, `preview`, `test` (`vitest run`), `test:watch`

- [ ] **Step 1: ติดตั้งแพ็กเกจตามรุ่นที่ล็อก** `vue@^3.5.47 vue-router@^5.7 pinia@^4.1 primevue@4.5.5 @primeuix/themes@2.0.3 axios aos@^2.3.4 @tabler/icons-vue @fontsource/ibm-plex-sans-thai` · dev: `vite@^8 @vitejs/plugin-vue tailwindcss@^4 @tailwindcss/vite tailwindcss-primeui vitest@^5 @vue/test-utils jsdom` · `vite.config.js`: `base: './'`, alias `@` → `src`, `test: { environment: 'jsdom', setupFiles: ['tests/setup.js'] }`
- [ ] **Step 2: เขียนเทสต์ที่ล้มเหลว**

```js
// tests/app/preset.test.js
test('brand preset maps primary to college red', () => {
  expect(brandPreset.semantic.primary[600]).toBe('#A50E1B')
  expect(brandPreset.semantic.primary[700]).toBe('#7F131B')
})
test('Thai locale', () => { expect(primeLocaleTh.accept).toBe('ตกลง'); expect(primeLocaleTh.dayNamesMin[0]).toBe('อา') })
// tests/app/aos.test.js
test('reduced motion disables AOS', () => { mockMatchMedia({ '(prefers-reduced-motion: reduce)': true }); expect(shouldReduceMotion()).toBe(true) })
```
`tests/setup.js` มี `mockMatchMedia(map)` (ใส่ `window.matchMedia` ปลอม) และ reset `localStorage` ทุกเทสต์
- [ ] **Step 3: รัน `npm test` ต้อง FAIL** (หา module ไม่เจอ)
- [ ] **Step 4: Implement** preset, locale ไทย (ชื่อวัน/เดือนแบบไทย, ปุ่ม ตกลง/ยกเลิก, ข้อความตารางว่าง "ไม่มีข้อมูล"), `tokens.css` (ตัวแปรสีครบ + สเกลตัวอักษร + ระยะ + มุมโค้ง 6/8/12), `base.css` (ฟอนต์ 16px/1.6, `:focus-visible` วง 2px `--ink` + offset 2px, `.num` = tabular-nums), `main.css` (`@import "tailwindcss"; @plugin "tailwindcss-primeui";` + import tokens/base), `initAos` ใช้ค่าคงที่จาก Global Constraints และ `disable: shouldReduceMotion`, `main.js` ติดตั้ง Pinia/Router (ชั่วคราว route `/` เปล่า)/PrimeVue (`theme: { preset: brandPreset, options: { darkModeSelector: false } }`, `locale: primeLocaleTh`)/ToastService/ConfirmationService
- [ ] **Step 5: รัน `npm test` ต้อง PASS และ `npm run build` สำเร็จ**
- [ ] **Step 6: Commit (workspace)** `chore: scaffold frontend with brand theme`

### Task 2: สูตรคะแนนและระดับผล

**Files:** Create `src/domain/scoring.js`, `src/domain/grade.js` · Test `tests/domain/scoring.test.js`, `tests/domain/grade.test.js`

**Interfaces:**
- Produces:
  - `round2(x: number): number` ปัดครึ่งขึ้นแบบทศนิยมฐานสิบ (ใช้เทคนิค `Number(Math.round(Number(x + 'e2')) + 'e-2')` ห้ามใช้ `Math.round(x*100)/100`)
  - `scoreByShare(levels: (number|null)[], maxLevels: number[], full: number): number` = `(Σlevels ÷ ΣmaxLevels) × full` (null นับ 0) ไม่ปัด
  - `scoreC1(part1Levels, part1Max, challengeLevels, challengeMax): { c1Part1, c1Part2, c1 }` part1 เต็ม 60, part2 เต็ม 20 (ค่าตั้งต้น D3 = ผลรวม ÷ ผลรวมเต็ม × 20), `c1 = round2(c1Part1 + c1Part2)` (ภายในไม่ปัด แต่ c1Part1/c1Part2 ที่คืนเพื่อแสดงปัดแล้ว)
  - `scoreC2(level: number|null): number` = level × 2 (null → 0)
  - `scoreC3(levels: (number|null)[]): number` = round2(Σ ÷ 4)
  - `componentScores({ part1Levels, part1Max, challengeLevels, challengeMax, c2Level, c3Levels }): ComponentScores` total = round2(c1 + c2 + c3)
  - `averageScores(list: ComponentScores[]): ComponentScores|null` เฉลี่ยรายองค์แล้วปัด, total = round2(ผลบวกขององค์ที่ปัดแล้ว), list ว่าง → null
  - `GRADES = [{ key:'excellent', label:'ดีเด่น', min:90 }, { key:'very_good', label:'ดีมาก', min:80 }, { key:'good', label:'ดี', min:70 }, { key:'fair', label:'พอใช้', min:60 }, { key:'improve', label:'ต้องปรับปรุง', min:-Infinity }]` · `gradeOf(total: number): Grade` ตัดจาก total ที่ปัดแล้ว

- [ ] **Step 1: เทสต์ที่ล้มเหลว**

```js
test('round2 half-up decimal', () => { expect(round2(89.995)).toBe(90); expect(round2(1.005)).toBe(1.01); expect(round2(86.4)).toBe(86.4) })
test('part1 15x4 full', () => expect(scoreByShare(Array(15).fill(4), Array(15).fill(4), 60)).toBe(60))
test('part1 mixed', () => expect(scoreByShare([3,3,4, ...Array(12).fill(2)], Array(15).fill(4), 60)).toBe(34))
test('challenge sum/12*20', () => expect(round2(scoreByShare([3,3,4], [4,4,4], 20))).toBe(16.67))
test('c2 level*2', () => { expect(scoreC2(4)).toBe(8); expect(scoreC2(null)).toBe(0) })
test('c3 sum/4', () => expect(scoreC3([4,4,4,4,4,3,3,3,3,3])).toBe(8.75))
test('total adds rounded components', () => {
  const s = componentScores({ part1Levels: Array(15).fill(3), part1Max: Array(15).fill(4), challengeLevels: [3,3,4], challengeMax: [4,4,4], c2Level: 4, c3Levels: Array(10).fill(3) })
  expect(s).toEqual({ c1Part1: 45, c1Part2: 16.67, c1: 61.67, c2: 8, c3: 7.5, total: 77.17 })
})
test('average of evaluators', () => {
  const a = averageScores([{ c1Part1:0,c1Part2:0,c1:72,c2:8,c3:8,total:88 }, { c1Part1:0,c1Part2:0,c1:70.5,c2:8,c3:7,total:85.5 }])
  expect(a.c1).toBe(71.25); expect(a.c3).toBe(7.5); expect(a.total).toBe(86.75)
})
test('grade boundaries', () => { expect(gradeOf(90).key).toBe('excellent'); expect(gradeOf(89.99).key).toBe('very_good'); expect(gradeOf(round2(89.995)).key).toBe('excellent'); expect(gradeOf(59.99).key).toBe('improve') })
```
- [ ] **Step 2: รัน `npx vitest run tests/domain` ต้อง FAIL**
- [ ] **Step 3: Implement** ตาม Interfaces
- [ ] **Step 4: รันซ้ำต้อง PASS**
- [ ] **Step 5: Commit (workspace)** `feat(domain): scoring and grades`

### Task 3: สถานะและกฎการล็อก + ค่าตั้งต้น

**Files:** Create `src/domain/status.js`, `src/config/policy.js`, `src/constants/labels.js`, `src/utils/format.js` · Test `tests/domain/status.test.js`, `tests/utils/format.test.js`

**Interfaces:**
- Produces:
  - `POLICY` (frozen): `{ passwordLogin:false, finalScore:'average_confirmed', paDoneBy:'teacher_submit', selfAssessBothRounds:true, twoDeadlines:true, challengeFormula:'share_of_max', mockTwoFactorCode:'123456', evidenceTypes:['image/jpeg','image/png','image/webp','application/pdf'], maxEvidenceBytes:52428800, maxEvidencePerUpload:20, maxSignedFiles:5, autosaveDelayMs:1000, mockLatencyMs:[200,400] }`
  - `TRANSITIONS = { pa: { draft:['submitted'] }, salary: { draft:['submitted'], submitted:['draft','locked'], locked:['completed'] }, assignment: { pending:['draft'], draft:['confirmed'] }, round: { draft:['open'], open:['closed'] } }` · `canTransition(kind, from, to): boolean`
  - `hasEvaluationStarted(assignments: Assignment[]): boolean` (มีตัวใดไม่ใช่ `pending`)
  - `isPaTextLocked(pa, round1Assignments): boolean` = pa.status==='submitted' && hasEvaluationStarted(round1Assignments)
  - `isPastDeadline(deadlineIso: string, now: Date): boolean` นับถึง 23:59:59 ของวันนั้นเวลาไทย
  - `isSalaryEditable(evaluation, assignments, round, now): boolean` = status ∈ {draft, submitted} && !hasEvaluationStarted && !isPastDeadline(round.teacherDeadline)
  - `evidenceForRound(evidence: Evidence[], submittedAt: string|null): Evidence[]` (null → ทั้งหมด, ไม่งั้นเฉพาะ addedAt ≤ submittedAt)
  - labels: `STANDING_LABELS`, `ROLE_LABELS` (admin 'แอดมิน', hr 'งานบุคลากร', teacher 'ครู', evaluator 'ผู้ประเมิน'), `POSITION_LABELS`, `STATUS_LABELS` (pa/salary/assignment/round), `CAPACITY_LABELS`
  - `formatThaiDate(iso, 'short'|'long'): string` ("31 มี.ค. 2570" / "31 มีนาคม 2570"), `formatThaiTime(iso): string` ("10:42 น."), `formatScore(n): string` (2 ตำแหน่งเสมอ "86.40", null → "—")

- [ ] **Step 1: เทสต์ที่ล้มเหลว** (ค่าที่ต้องเช็ก)

```js
expect(canTransition('salary','submitted','draft')).toBe(true); expect(canTransition('pa','submitted','draft')).toBe(false)
expect(isPastDeadline('2027-03-31', new Date('2027-03-31T16:59:00Z'))).toBe(false) // 23:59 ไทย
expect(isPastDeadline('2027-03-31', new Date('2027-03-31T17:00:01Z'))).toBe(true)
expect(isPaTextLocked({ status:'submitted' }, [{ status:'pending' }, { status:'draft' }])).toBe(true)
expect(evidenceForRound([{ addedAt:'2027-01-01' }, { addedAt:'2027-05-01' }], '2027-03-01')).toHaveLength(1)
expect(formatThaiDate('2027-03-31','short')).toBe('31 มี.ค. 2570'); expect(formatScore(86.4)).toBe('86.40')
```
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS** (`npx vitest run tests/domain tests/utils`)
- [ ] **Step 5: Commit (workspace)** `feat(domain): status rules, policy, labels, formatters`

### Task 4: ความครบของ PA1 (ตัวนับ 22)

**Files:** Create `src/domain/pa-progress.js` · Test `tests/domain/pa-progress.test.js`

**Interfaces:**
- Consumes: `PaAgreement`, `Indicator` (รูปแบบกลาง)
- Produces: `paProgress(pa): { done: number, total: number, items: { key: string, group: 'workload'|'area1'|'area2'|'area3'|'challenge', status: 'empty'|'done'|'missing_evidence' }[] }` · `total` = จำนวน indicator part workload + standard + challenge ใน `pa.indicators` (seed = 22) · key ตาม itemKey (`workload-1.1`, `ind-1.1`, `challenge-method` ฯลฯ) · กฎตามสเปก 7.2.3: workload done เมื่อมีแถว `hours > 0` ของหมวดนั้นอย่างน้อย 1 แถว · ตัวชี้วัด done เมื่อมี entry ที่ tasks/outcomes/indicatorText ไม่ว่าง (trim) ทั้งสาม และถ้า `evidenceRequired` ต้องมี evidence ≥ 1 ไม่งั้น `missing_evidence` · challenge-method = title+problem+method, -quantitative = expectedQuantitative, -qualitative = expectedQualitative · `isPaComplete(pa): boolean` = done === total

- [ ] **Step 1: เทสต์ที่ล้มเหลว** สร้าง pa ด้วย helper `makePa()` (ใน test) จาก indicator 4+15+3:
  - pa ว่าง → `{ done: 0, total: 22 }`
  - เติม workload หมวด 1.1 hours 8 + ตัวชี้วัด 1.1 ครบ 3 ช่อง + challenge title/problem/method → done 3
  - entry มีช่องว่างแค่ช่อง outcomes = '  ' → ข้อนั้นยัง `empty`
  - indicator 1.2 `evidenceRequired:true` กรอกครบแต่ไม่มีหลักฐาน → `missing_evidence` และไม่นับ done
  - actualResult ว่างไม่กระทบความครบ
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS**
- [ ] **Step 5: Commit (workspace)** `feat(domain): PA1 completion rules`

---

## ช่วงที่ 2 · ชั้นข้อมูลและข้อมูลสมมติ

### Task 5: ข้อความตัวชี้วัดจาก ว 9/2564 (ค้นข้อมูล)

**Files:** Create `src/mocks/seed/indicator-texts.js` · Modify `frontend/PROGRESS.md` (หัวข้อแหล่งที่มา)

**Interfaces:**
- Produces: `INDICATOR_TEXTS = { [standing]: { [code]: { description: string, suggestions: string[] } } }` สำหรับ `none` และ `professional` code `1.1`–`3.3` · `INDICATOR_TEXT_SOURCES = [{ title, url, accessedAt: '2026-12-xx' }]` · `PENDING_TEXT`

- [ ] **Step 1: ค้นเว็บ** หาเอกสารทางการ ก.ค.ศ. ว 9/2564 (แบบข้อตกลงในการพัฒนางาน ตำแหน่งครู) และเอกสารของ สอศ./สพฐ. ที่อ้าง ว 9/2564 สำหรับคำอธิบายมาตรฐานรายตัวชี้วัด (ด้าน 1–3) ของ "ครู (ยังไม่มีวิทยฐานะ)" และ "ครูชำนาญการ" ใช้เฉพาะแหล่ง ก.ค.ศ./หน่วยงานรัฐ บันทึก URL ทุกแหล่ง
- [ ] **Step 2: ใส่ข้อความ** เป็นการถอดความใกล้เคียงต้นฉบับทางการ ข้อที่ไม่พบให้ใช้ `PENDING_TEXT` · `suggestions` ใช้ตัวอย่างใน README/wireframe ("ผู้เรียนร้อยละ 70 มีผลสัมฤทธิ์ผ่านเกณฑ์ที่สถานศึกษากำหนด") ต่อข้อเท่านั้น ไม่แต่งเพิ่ม · ข้อ 1.1 ของ `professional` ต้องตรงกับข้อความ README/wireframe: "จัดทำรายวิชาและหน่วยการเรียนรู้ให้สอดคล้องกับมาตรฐานการเรียนรู้และตัวชี้วัด ตามหลักสูตร บริบทสถานศึกษาและท้องถิ่น" (ถ้าแหล่งทางการต่าง ใช้ของทางการและจดใน PROGRESS)
- [ ] **Step 3: ตรวจ** ทุก key มี description (string ไม่ว่าง) — รันสคริปต์ตรวจใน Task 7
- [ ] **Step 4: Commit (workspace)** `content: PA indicator texts from ว 9/2564 with sources`

### Task 6: mock db + facade ของ api

**Files:** Create `src/api/types.js`, `src/api/mock/db.js`, `src/api/mock/latency.js`, `src/api/http/client.js`, `src/api/index.js` · Modify `tests/setup.js` · Test `tests/api/db.test.js`, `tests/api/index.test.js`

**Interfaces:**
- Produces:
  - `createMockDb({ seed: () => object, storage?: Storage|null, key = 'bncc-pa-mock-v1' }): MockDb` · `MockDb = { all(name): any[], get(name, id): any|undefined, find(name, predicate): any[], insert(name, rec): rec, update(name, id, patch): rec (merge ตื้น), replace(name, id, rec): rec, remove(name, id): void, reset(): void, onChange(fn): unsubscribe }` · ทุกครั้งที่เขียนให้บันทึก JSON ลง storage ถ้าทำได้ · โหลดตอนสร้าง: JSON อ่านไม่ได้ หรือ storage โยน error → ใช้ `seed()` และทำงานต่อในหน่วยความจำ (`db.persistent === false`)
  - `safeStorage(): Storage|null` (คืน null ถ้า `localStorage` ใช้ไม่ได้)
  - `withLatency(fn)`: หน่วง `POLICY.mockLatencyMs` แบบสุ่ม · `setMockLatency(ms|[min,max])` สำหรับเทสต์ (ตั้ง 0) · `setMockFailureRate(rate: number)` ค่าเริ่ม 0 (สวิตช์ทดสอบสถานะผิดพลาด ตั้งได้จาก `?mockFail=0.3` ใน URL ตอน dev)
  - `ApiError extends Error { code: 'NOT_FOUND'|'FORBIDDEN'|'VALIDATION'|'CONFLICT', details? }`
  - `api` (default export ของ `src/api/index.js`) = `{ auth, account, teacher, evaluator, hr, admin, publicApi, notifications }` เลือก `./mock/*` หรือ `./http/*` ตาม `env.apiMode` · `getMockDb(): MockDb` (singleton สร้างจาก `seed/index.js`)
  - `httpClient` = `axios.create({ baseURL: env.apiBaseUrl, withCredentials: true })`
- [ ] **Step 1: เทสต์ที่ล้มเหลว**

```js
test('persists writes', () => { const s = memoryStorage(); const db = createMockDb({ seed: () => ({ users: [{ id:'u1', name:'ก' }] }), storage: s }); db.update('users','u1',{ name:'ข' }); expect(createMockDb({ seed: () => ({ users: [] }), storage: s }).get('users','u1').name).toBe('ข') })
test('corrupted JSON falls back to seed', () => { const s = memoryStorage({ 'bncc-pa-mock-v1': '{bad' }); expect(createMockDb({ seed: () => ({ users: [{ id:'u1' }] }), storage: s }).all('users')).toHaveLength(1) })
test('throwing storage keeps working in memory', () => { const db = createMockDb({ seed: () => ({ users: [] }), storage: throwingStorage() }); db.insert('users',{ id:'u2' }); expect(db.persistent).toBe(false); expect(db.get('users','u2')).toBeTruthy() })
test('reset restores seed', () => { /* update แล้ว reset แล้วค่ากลับ */ })
test('api facade picks mock by default', () => expect(typeof api.teacher.getPa).toBe('function'))
```
(`memoryStorage`, `throwingStorage` อยู่ใน `tests/setup.js`)
- [ ] **Step 2: FAIL → Step 3: Implement** (สร้าง `api/mock/*.js` เป็นไฟล์เปล่าที่ export ฟังก์ชันซึ่งจะเติมใน task ของแต่ละหน้า และ `api/http/*.js` ที่เรียก `httpClient` ตาม path กลุ่ม README 9.3 เช่น `GET /teacher/pa/:fiscalYear`)
- [ ] **Step 4: PASS → Step 5: Commit (workspace)** `feat(api): mock db with safe persistence and api facade`

### Task 7: ข้อมูลสมมติ (seed)

**Files:** Create `src/mocks/seed/{org,users,rounds,indicators,pa,salary,assignments,misc,index}.js` · Test `tests/seed/seed.test.js`

**Interfaces:**
- Consumes: `INDICATOR_TEXTS`, `PENDING_TEXT` (Task 5), รูปแบบกลาง, `componentScores` (Task 2)
- Produces: `buildSeed(): { users, departments, leadership, rounds, indicators, c3Items, paAgreements, salaryEvaluations, assignments, scoreEditLogs, notifications, shares, auditLogs, backups, demoAccounts }` · `DEMO_ACCOUNTS` (key → userId) 9 รายการตามสเปก 8.4: `teacher-a` (PA1 12/22), `teacher-b` (PA1 ส่งแล้ว ประเมินตนเองค้าง), `teacher-c` (ส่งแล้วถูกล็อก + ผลรอบก่อนครบ), `teacher-e` (teacher+evaluator, หัวหน้าแผนก), `director`, `external` (เห็นครู 2 คน), `hr`, `admin`, `not-found`
- เนื้อหา: 11 แผนกสายพาณิชยกรรม (ชื่อสมมติ), ผู้บริหาร 5 ตำแหน่ง, ครู ~20 คน (14 คนอยู่ในรอบ 2570-1), รอบ `2569-1`/`2569-2` (closed, ผลครบ ผู้ประเมิน 6 คนต่อครู) และ `2570-1` (open, startDate 2026-10-01, endDate/teacherDeadline 2027-03-31, evaluatorDeadline 2027-04-15), ตัวชี้วัด `none` และ `professional` ครบ 22 (ชื่อจาก README 3.1 ตรงตัว) ที่เหลือว่าง, องค์ 3: `c3-1` ข้อความ README 3.2, `c3-2`..`c3-10` text = `PENDING_TEXT` `isPlaceholder:true`, share token `demo-public`, `demo-evaluators`, `demo-expired`, คะแนนของรอบปิดสร้างให้ teacher-a รอบ 2569-2 ได้ค่าเฉลี่ยรวม 86.40 (ดีมาก) จากผู้ประเมิน 6 คน และคะแนนประเมินตนเองรวม 92.00 · รอบ 2569-1 รวม 82.10 และระดับกระจายทั้ง 5 ระดับในรอบนั้น
- [ ] **Step 1: เทสต์ที่ล้มเหลว**

```js
const s = buildSeed()
test('22 items per seeded standing', () => { for (const st of ['none','professional']) expect(s.indicators.filter(i => i.standing === st)).toHaveLength(22) })
test('indicator titles match README', () => expect(s.indicators.find(i => i.id === 'professional:standard:1.4').title).toBe('สร้างและหรือพัฒนาสื่อ นวัตกรรม เทคโนโลยีและแหล่งเรียนรู้'))
test('every description is non-empty', () => s.indicators.filter(i => i.part === 'standard').forEach(i => expect(i.description.trim()).not.toBe('')))
test('c3 placeholders', () => { expect(s.c3Items).toHaveLength(10); expect(s.c3Items.filter(i => i.isPlaceholder)).toHaveLength(9) })
test('teacher-a progress 12/22', () => expect(paProgress(paOf(s,'teacher-a')).done).toBe(12))
test('teacher-a 2569-2 final 86.40 very good', () => { /* averageScores ของ assignment confirmed → total 86.4, gradeOf → very_good */ })
test('no real-looking emails', () => s.users.forEach(u => expect(u.email).toMatch(/@example\.ac\.th$|^$/)))
test('all five grades appear in 2569-2', () => { /* นับ gradeOf ของครูทุกคน → มีครบ 5 key */ })
```
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS**
- [ ] **Step 5: Commit (workspace)** `feat(mock): seed data for all demo accounts`

---

## ช่วงที่ 3 · โครงแอปและ component กลาง

### Task 8: auth store + router + สิทธิ์ + layout

**Files:** Create `src/stores/auth.js`, `src/stores/ui.js`, `src/router/{index,routes,access,nav}.js`, `src/layouts/{AuthLayout,AppShell,PublicLayout,TopBar,SideNav,BottomNav,UserMenu,NotificationBell}.vue`, `src/features/common/{NotFoundPage,ForbiddenPage}.vue`, `src/api/mock/{auth,notifications}.js`, `src/composables/useBreakpoint.js`, `tests/helpers/mountPage.js` · Modify `src/main.js`, `src/App.vue` · Test `tests/router/access.test.js`, `tests/layouts/shell.test.js`

**Interfaces:**
- Produces:
  - `useAuthStore()` state `{ user, currentRole, twoFactorPassed }` getters `roles`, `isReadOnly(route)`, `homePath` (teacher `/me/rounds`, evaluator `/evaluate`, hr `/hr/rounds`, admin `/admin/users`) actions `loginDemo(key): Promise<'ok'|'two_factor'|'choose_role'|'not_found'>`, `verifyTwoFactor(code): Promise<boolean>`, `chooseRole(role)`, `logout()` · เก็บ session ใน `safeStorage()` key `bncc-pa-session-v1`
  - `api.auth.listDemoAccounts(): Promise<{ key, label, description }[]>`, `api.auth.loginDemo(key): Promise<{ user|null, notFound: boolean }>`, `api.notifications.list(userId)`, `api.notifications.markAllRead(userId)`
  - route meta: `{ layout: 'auth'|'app'|'public', roles?: Role[], readOnlyFor?: Role[], title: string }` · ตาราง route ครบตามสเปก 7 (หน้าที่ยังไม่ทำใช้ placeholder component จนกว่า task ของหน้านั้น)
  - `resolveAccess(to, auth): { ok: true } | { redirect: string }` (ไม่ล็อกอิน → `/login?redirect=…`, แอดมินยังไม่ผ่าน 2FA → `/login/2fa`, บทบาทไม่ตรงและไม่อยู่ใน readOnlyFor → `/403`, `/` → homePath)
  - `navFor(role): { label, to, icon, children? }[]` · `bottomNavFor('teacher')` 4 ปุ่ม: หน้าแรก `/me/rounds`, PA1 `/me/pa/2570`, เลื่อนขั้น `/me/salary/2570-1`, บทสรุป `/me/summary` · เมนูแอดมินมีกลุ่ม "ดูข้อมูลงานบุคลากร (อ่านอย่างเดียว)"
  - `useBreakpoint(): { isMobile, isTablet, isDesktop }` (reactive, < 768 / 768–1023 / ≥ 1024)
  - `mountPage(component, { route, accountKey, role, latency = 0 }): Promise<VueWrapper>` (สร้าง pinia+router+PrimeVue, reset mock db, login demo, `flushPromises`)
- [ ] **Step 1: เทสต์ที่ล้มเหลว**

```js
test('anonymous to /me/rounds → /login with redirect', () => expect(resolveAccess(r('/me/rounds'), anon)).toEqual({ redirect: '/login?redirect=/me/rounds' }))
test('teacher to /hr/rounds → 403', ...)
test('admin without 2FA → /login/2fa', ...)
test('admin to /hr/summary allowed read-only', () => { expect(resolveAccess(r('/hr/summary'), admin2fa)).toEqual({ ok: true }); expect(adminStore.isReadOnly(r('/hr/summary'))).toBe(true) })
test('teacher on mobile sees bottom nav, not side nav', async () => { mockMatchMedia({ '(max-width: 767px)': true }); const w = await mountPage(Shell, { accountKey:'teacher-a' }); expect(w.find('[data-test=bottom-nav]').exists()).toBe(true); expect(w.findAll('[data-test=bottom-nav] a')).toHaveLength(4) })
test('header shows college name and logo alt', ...) // "วิทยาลัยพณิชยการบางนา", img alt="ตราสำนักงานคณะกรรมการการอาชีวศึกษา"
```
- [ ] **Step 2: FAIL → Step 3: Implement** ตามสเปก 6.1–6.3 (เส้นแดง 4px บนหัว, เมนูซ้าย 240px, drawer < 1024, ปุ่มเมนูมี `aria-label="เปิดเมนู"`, เมนูผู้ใช้: โปรไฟล์ · สลับบทบาท (ถ้ามี > 1) · รีเซ็ตข้อมูลตัวอย่าง (ยืนยันก่อน, เฉพาะ mock) · ออกจากระบบ, กระดิ่งมีจุดแดงเมื่อมีที่ยังไม่อ่าน), เปลี่ยนหน้า fade 150ms, `router.afterEach(refreshAos)`, ตั้ง `document.title = meta.title + ' · ระบบประเมินบุคลากร'`
- [ ] **Step 4: PASS → Step 5: Commit (workspace)** `feat(shell): auth store, guarded routes, responsive layout`

### Task 9: component แสดงผลพื้นฐาน

**Files:** Create `src/components/{PageHeader,StatusBadge,KpiCard,EmptyState,ErrorState,SkeletonBlock,ReadOnlyBanner,ResponsiveTable,StatusStepper}.vue` · Test `tests/components/basics.test.js`

**Interfaces:**
- Produces (props หลัก):
  - `PageHeader { title, subtitle?, breadcrumb?: {label,to}[], autosave?: {state,savedAt} }` slot `actions`
  - `StatusBadge { kind: 'pa'|'salary'|'assignment'|'round'|'grade'|'progress', value }` แสดงไอคอน + ข้อความจาก labels เสมอ (ไม่ใช้สีอย่างเดียว) · grade ใช้โทนเทา ยกเว้น `improve` ใช้ `--brand-700`
  - `KpiCard { label, value, suffix?, hint?, emphasis?: boolean, aosDelay?: 0|50|100|150 }` ใส่ `data-aos="fade-up"`
  - `EmptyState { title, body, actionLabel?, actionTo? }` · `ErrorState { message, @retry }` · `SkeletonBlock { lines = 3 }` · `ReadOnlyBanner { message }`
  - `ResponsiveTable { columns: {key,label,primary?,align?}[], rows, rowKey, expandable? }` slots `cell-<key>`, `expanded`, `mobile-card` · ≥ 768 เป็น `<table>` · < 768 เป็นการ์ด (คอลัมน์ `primary` เป็นหัวการ์ด)
  - `StatusStepper { steps: { label, status: 'done'|'current'|'locked'|'todo', detail, to? }[] }` แนวนอน ≥ 768 แนวตั้งบนมือถือ ขั้น current ใช้ `--brand-600`
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · StatusBadge `grade/very_good` แสดง "ดีมาก" และมีไอคอน `aria-hidden` · ResponsiveTable ที่ mobile render `[data-test=row-card]` เท่าจำนวนแถว ไม่มี `<table>` · StatusStepper ขั้น current มี `aria-current="step"` · KpiCard มี `data-aos="fade-up"`
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(ui): base display components`

### Task 10: composable บันทึกอัตโนมัติและกันกดซ้ำ

**Files:** Create `src/composables/useAutosave.js`, `src/composables/useSubmitOnce.js` · Test `tests/composables/autosave.test.js`

**Interfaces:**
- Produces:
  - `useAutosave(saveFn: (payload) => Promise<any>, { delay = POLICY.autosaveDelayMs }): { state: Ref<'idle'|'saving'|'saved'|'error'>, savedAt: Ref<string|null>, schedule(payload), flush(): Promise<void> }` · schedule ซ้ำภายใน delay รวมเป็นครั้งเดียว (ใช้ payload ล่าสุด) · ลงทะเบียน `onBeforeRouteLeave` และ `beforeunload` ให้ `flush()`
  - `useSubmitOnce(fn): { run(...args): Promise, pending: Ref<boolean> }` ระหว่าง pending เรียกซ้ำได้ promise เดิม
- [ ] **Step 1: เทสต์ที่ล้มเหลว** (fake timers)

```js
test('debounces to one save with latest payload', ...) // schedule(1), schedule(2) ภายใน 500ms → saveFn เรียก 1 ครั้งด้วย 2
test('flush on route leave saves pending immediately', ...) // schedule แล้ว router.push ไปหน้าอื่นก่อนครบ delay → saveFn ถูกเรียกก่อนเปลี่ยนหน้าเสร็จ   [Review Focus 5]
test('error state when save rejects', ...)
test('submitOnce ignores second call while pending', ...) // run() สองครั้ง → fn เรียก 1 ครั้ง
```
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat: autosave and submit-once composables`

### Task 11: LevelPicker

**Files:** Create `src/components/LevelPicker.vue` · Test `tests/components/level-picker.test.js`

**Interfaces:**
- Produces: `LevelPicker { modelValue: number|null, max: 4|5, descriptions?: string[] (index = level-1), compareLevel?: number|null, compareLabel = 'ครูให้ตนเอง', readonly?: boolean, label: string }` emits `update:modelValue` · เป็น radiogroup (`role="radiogroup"` บน `<fieldset>` + `<legend>`, ปุ่มเป็น `<input type="radio">` ซ่อน + `<label>` ขนาด ≥ 44px) ลูกศรซ้าย/ขวาเลื่อนค่า · ใต้ปุ่มแสดงคำอธิบายของระดับที่เลือก · มี compareLevel แสดงป้ายบนปุ่มนั้นและข้อความ "ต่างจากที่ครูให้ตนเอง n ระดับ" เมื่อเลือกแล้วต่าง
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · max 5 render 5 ตัวเลือก · คลิก 3 → emit 3 · ArrowRight จาก 3 → 4 · readonly ไม่ emit · compareLevel 4 เลือก 3 → แสดง "ต่างจากที่ครูให้ตนเอง 1 ระดับ"
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(ui): LevelPicker`

### Task 12: VoiceTextarea

**Files:** Create `src/components/VoiceTextarea.vue`, `src/composables/useSpeech.js` · Test `tests/components/voice-textarea.test.js`

**Interfaces:**
- Produces: `useSpeech({ lang = 'th-TH' }): { supported: boolean, listening: Ref<boolean>, error: Ref<null|'not_allowed'|'no_speech'|'network'|'other'>, start(onFinalText), stop() }` (ใช้ `window.SpeechRecognition || window.webkitSpeechRecognition`, `continuous: true`, `interimResults: true`) · `VoiceTextarea { modelValue, label, id, rows = 4, readonly?, placeholder? }` emits `update:modelValue` · ปุ่ม "กดพูด" (ไอคอน microphone) ขวาของ label · ฟังอยู่: ปุ่มเป็น "หยุดฟัง" + แถบ "กำลังฟัง…" แสดงข้อความชั่วคราว (`aria-live="polite"`) · ได้ข้อความสุดท้าย → ต่อท้ายของเดิม (เว้นวรรค 1 ช่องถ้าของเดิมไม่ว่าง) · ไม่รองรับ → ไม่ render ปุ่ม · ข้อความผิดพลาดภาษาไทยใต้ช่อง: not_allowed "ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน เปิดสิทธิ์ในเบราว์เซอร์แล้วลองใหม่", no_speech "ไม่ได้ยินเสียง ลองพูดใหม่อีกครั้ง", network "แปลงเสียงไม่ได้ ตรวจสอบอินเทอร์เน็ต"
- [ ] **Step 1: เทสต์ที่ล้มเหลว** (ใช้ FakeRecognition ใน test)
  - ไม่มี SpeechRecognition → ไม่มีปุ่ม "กดพูด"
  - ของเดิม "ก" + พูดได้ "ข" → emit "ก ข"
  - **[Review Focus 2]** ระหว่างฟังเกิด `onerror({ error:'not-allowed' })` → `listening` false, ปุ่มกลับเป็น "กดพูด", modelValue ไม่เปลี่ยน, มีข้อความ not_allowed · `onerror('no-speech')` และ `'network'` ให้ข้อความตามข้างบน
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(ui): VoiceTextarea with Thai speech input`

### Task 13: EvidenceUploader

**Files:** Create `src/components/EvidenceUploader.vue`, `src/utils/files.js` · Test `tests/components/evidence-uploader.test.js`

**Interfaces:**
- Produces: `validateFiles(files: File[], { types, maxBytes, maxCount, existingCount = 0, limitTotal? }): { accepted: File[], rejected: { name, reason: 'type'|'size'|'count' }[] }` · `toEvidence(file): Evidence` (`url = URL.createObjectURL`, `addedAt = now ISO`) · `EvidenceUploader { modelValue: Evidence[], readonly?, limitTotal?: number, allowLinks = true, label = 'หลักฐาน' }` emits `update:modelValue` · ช่องลากวาง + ปุ่ม "เลือกไฟล์" + ปุ่ม "ถ่ายรูป" (input `accept="image/*" capture="environment"` แสดงเฉพาะมือถือ) + "เพิ่มลิงก์" · การ์ดรูปย่อ (PDF แสดงไอคอน) พร้อมช่องคำอธิบาย, ปุ่มเลื่อนขึ้น/ลง (`aria-label`), ลบ (ยืนยัน), ดูเต็มจอ · ลากเรียงด้วย HTML5 drag บนคอม · ข้อความปฏิเสธรายไฟล์: type "ชนิดไฟล์ไม่รองรับ (รับ JPG, PNG, WEBP, PDF)", size "ไฟล์ใหญ่เกิน 50 MB", count "เลือกได้ครั้งละไม่เกิน 20 ไฟล์" · แสดงหมายเหตุ "ไฟล์ที่แนบในโหมดตัวอย่างจะหายเมื่อรีเฟรช"
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · 21 ไฟล์ → accepted 20 rejected 1 (`count`) · ไฟล์ .docx → `type` · 51 MB → `size` · ไฟล์ดีปนไฟล์เสีย → ไฟล์ดีถูกเพิ่ม ไฟล์เสียแสดงข้อความ · ปุ่ม "เลื่อนลง" ของตัวแรกสลับลำดับ · `limitTotal: 5` มีอยู่ 4 เพิ่ม 2 → รับ 1 (ใช้กับไฟล์ PA ที่ลงนาม)
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(ui): EvidenceUploader`

### Task 14: MasterDetail

**Files:** Create `src/components/MasterDetail.vue` · Test `tests/components/master-detail.test.js`

**Interfaces:**
- Produces: `MasterDetail { groups: { key, label, items: { key, label, status: 'empty'|'editing'|'done'|'error'|'missing_evidence', meta? }[] }[], selectedKey: string|null, progress?: { done, total, label }, basePath: string }` slots `detail` (props `{ item }`), `list-footer` · emits `navigate(key)` · ใช้ `useBreakpoint`: คอม = ซ้าย 280px + ขวา; มือถือ = `selectedKey` null → รายการ, มีค่า → รายละเอียด + ปุ่มย้อน "กลับไปรายการ" · ปุ่มล่าง "ก่อนหน้า" / "บันทึก · ถัดไป" (emit `prev`, `next` ให้หน้าเป็นคนบันทึกแล้ว navigate) · หัวกลุ่มแสดง "x / y" · ข้อที่เลือก `aria-current="true"` พื้น `--brand-50`
- Exported helpers `neighborKey(groups, key, step: 1|-1): string|null` และ `resolveItemKey(groups, key, isMobile): { key: string|null, redirect: boolean }` → key ไม่มีอยู่ในกลุ่ม: คอมคืนข้อแรก + redirect, มือถือคืน null + redirect · key null บนคอม → ข้อแรก + redirect
- [ ] **Step 1: เทสต์ที่ล้มเหลว**
  - คอม: render ทั้งรายการและ detail · คลิกข้อ → emit navigate
  - มือถือ selectedKey null → ไม่มี detail · มีค่า → ไม่มีรายการ มีปุ่ม "กลับไปรายการ"
  - **[Review Focus 4]** `resolveItemKey(groups,'ind-9.9',false)` → `{ key: groups[0].items[0].key, redirect: true }` · มือถือ → `{ key: null, redirect: true }`
  - `neighborKey(groups, lastKeyOfGroup1, 1)` คืนข้อแรกของกลุ่มถัดไป · ข้อสุดท้ายของทั้งหมดคืน null
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(ui): MasterDetail layout`

---

## ช่วงที่ 4 · เข้าสู่ระบบ

### Task 15: หน้าเข้าสู่ระบบ 2FA เลือกบทบาท

**Files:** Create `src/features/auth/{LoginPage,TwoFactorPage,ChooseRolePage,AccountNotFound}.vue` · Modify `src/router/routes.js` · Test `tests/features/auth.test.js`

**Interfaces:**
- Consumes: `useAuthStore`, `api.auth.*`, `POLICY.mockTwoFactorCode`, `POLICY.passwordLogin`
- Produces: route `/login`, `/login/2fa`, `/choose-role`, `/login/not-found` · `api.auth.pendingCounts(userId): Promise<{ [role]: number }>` (evaluator = assignment ที่ยังไม่ confirmed ของรอบเปิด, teacher = 1 ถ้ามีขั้นค้าง)
- เนื้อหาตามสเปก 7.1: การ์ดกลาง (`data-aos`), ปุ่ม "เข้าสู่ระบบด้วย Google" และ "เข้าสู่ระบบด้วย SSO ของวิทยาลัย" (กดแล้วเลื่อนไปส่วนบัญชีตัวอย่างพร้อมข้อความ "โหมดตัวอย่าง: เลือกบัญชีด้านล่าง"), ข้อความไม่มีการสมัคร, ส่วน "บัญชีตัวอย่าง" (เฉพาะ `env.apiMode === 'mock'`) · 2FA: 6 ช่อง `inputmode="numeric"` วางรหัสทั้งชุดได้ คำใบ้ "รหัสตัวอย่าง 123456" รหัสผิด → "รหัสไม่ถูกต้อง ลองใหม่" · เลือกบทบาท: การ์ดตามบทบาทที่มี + จำนวนงานค้าง (`api.auth.pendingCounts(userId)`) · ไม่มีฟอร์มชื่อผู้ใช้/รหัสผ่านเมื่อ `passwordLogin` false
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · login `teacher-a` → ไป `/me/rounds` · `teacher-e` → `/choose-role` มี 2 การ์ด (ครู, ผู้ประเมิน) · `admin` → `/login/2fa` · ใส่ `000000` → ข้อความผิด · ใส่ `123456` → `/admin/users` · `not-found` → `/login/not-found` แสดง "ไม่พบบัญชีนี้ในระบบ" · ไม่มี `input[type=password]` ในหน้า login · `?redirect=/me/summary` หลังเข้าแล้วไปหน้านั้น
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(auth): demo login, 2FA, role chooser`

---

## ช่วงที่ 5 · ครู (ส่งลิงก์ตัวอย่างให้ผู้ใช้เมื่อจบช่วงนี้)

### Task 16: หน้ารอบประเมินของฉัน

**Files:** Create `src/features/teacher/RoundsPage.vue`, `src/api/mock/teacher.js` (ส่วน dashboard) · Test `tests/features/teacher-rounds.test.js`

**Interfaces:**
- Produces: `api.teacher.getDashboard(userId): Promise<{ profile: { name, standing, departmentName }, currentRound: Round|null, steps: StatusStepper steps, nextAction: { label, to }, history: { roundId, label, total, grade }[], signedFileMissing: boolean, notifications: Notification[] }>` · ขั้น: PA1 (done เมื่อ submitted, detail "กรอกแล้ว x / 22"), เลื่อนขั้น (locked จน PA1 ส่ง), ผู้ประเมิน (detail "ยืนยัน a / b"), ผลรวม
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · teacher-a: ขั้น PA1 current "กรอกแล้ว 12 / 22", ปุ่มหลัก "ทำ PA1 ต่อ" ไป `/me/pa/2570`, ประวัติมี "2569 รอบ 2 · 86.40 · ดีมาก" · teacher-b: ขั้นเลื่อนขั้น current ปุ่ม "ประเมินตนเองต่อ" · teacher-b ไม่มีไฟล์ลงนาม → มีแถบเตือน "ยังไม่ได้แนบไฟล์ PA ที่ลงนามแล้ว"
- [ ] **Step 2: FAIL → Step 3: Implement** (การ์ดรอบปัจจุบัน + ประวัติด้วย ResponsiveTable + การแจ้งเตือน 3 รายการ, AOS เฉพาะบล็อก) **→ Step 4: PASS → Step 5: Commit (workspace)** `feat(teacher): my rounds dashboard`

### Task 17: PA1 · โครงหน้า + ข้อมูลเบื้องต้น + ภาระงาน

**Files:** Create `src/features/teacher/PaPage.vue`, `src/features/teacher/pa/{BasicInfoEditor,WorkloadEditor}.vue` · Modify `src/api/mock/teacher.js` · Test `tests/features/pa-page.test.js`

**Interfaces:**
- Consumes: `MasterDetail`, `resolveItemKey`, `paProgress`, `useAutosave`, `isPaTextLocked`, `isPastDeadline`
- Produces: `api.teacher.getPa(userId, fiscalYear): Promise<{ pa: PaAgreement, round1Assignments: Assignment[], teacherDeadline: string, signerName: string }>` · `api.teacher.savePa(userId, fiscalYear, patch): Promise<PaAgreement>` (merge ส่วนที่ส่งมา; ถ้าข้อความถูกล็อกแล้วและ patch แตะส่วนข้อความ → `ApiError('CONFLICT')`) · route `/me/pa/:fiscalYear/:itemKey?` · กลุ่มรายการตามสเปก 7.2 (`basic`, `workload-*`, `ind-*` ตามด้าน, `challenge`, `signed`, `submit`) · progress "กรอกแล้ว x / 22" · ส่วนที่ล็อก: editor รับ prop `lockedText` และ `readonly`
- WorkloadEditor: สลับภาคเรียน (SelectButton ของภาคเรียนในปีงบ), ตารางแถวของหมวดที่เลือก เพิ่ม/ลบแถว, รวมชั่วโมงทุกหมวดของภาคเรียน, หลักฐานภาระงาน 1 ชุดต่อภาคเรียน (EvidenceUploader)
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · teacher-a เปิด `/me/pa/2570` บนคอม → redirect `/me/pa/2570/basic` · progress "กรอกแล้ว 12 / 22" · เพิ่มแถวหมวด 1.4 ชั่วโมง 1 แล้วรอ autosave → progress 13 และป้าย "บันทึกแล้ว" · รวมชั่วโมงแสดงผลบวกถูก · teacher-c (ล็อกแล้ว) เปิด workload → ช่องเป็นอ่านอย่างเดียว + ReadOnlyBanner "ข้อตกลงล็อกแล้ว เพราะผู้ประเมินเริ่มให้คะแนน เพิ่มหลักฐานได้" · `/me/pa/2570/ind-9.9` → redirect ข้อแรก
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(teacher): PA1 page shell, basic info, workload`

### Task 18: PA1 · ตัวชี้วัดและประเด็นท้าทาย

**Files:** Create `src/features/teacher/pa/{IndicatorEditor,ChallengeEditor}.vue` · Test `tests/features/pa-indicator.test.js`

**Interfaces:**
- Consumes: `VoiceTextarea`, `EvidenceUploader`, `api.teacher.savePa`
- Produces: IndicatorEditor props `{ indicator: Indicator, entries: PaEntry[], lockedText, readonly }` emits `update:entries` · แสดงชื่อ + "คำอธิบายตามมาตรฐาน" (กล่องพื้น `--surface-2`) · รายการ "รายการที่ n จาก m" แต่ละรายการมี VoiceTextarea 3 ช่อง (งาน (Tasks) · ผลลัพธ์ (Outcomes) · ตัวชี้วัด (Indicators)), ชิป suggestions (กดแล้วต่อท้ายช่องตัวชี้วัด), EvidenceUploader, ปุ่มลบรายการ (ConfirmDialog) · ปุ่ม "เพิ่มรายการในข้อ x" · ChallengeEditor: ชื่อเรื่อง (InputText) + VoiceTextarea 5 ช่องตามสเปก 7.2.1 (ช่องผลที่เกิดขึ้นจริงมีป้าย "กรอกตอนปลายรอบ") + EvidenceUploader · เมื่อ `lockedText` ช่องข้อความเป็น readonly แต่หลักฐานและ actualResult ยังแก้ได้
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · กดชิป suggestion → ช่องตัวชี้วัดมีข้อความนั้นต่อท้าย · กรอกครบ 3 ช่องของ ind-1.4 → รายการซ้ายเปลี่ยนเป็น done · ลบรายการต้องยืนยันก่อน · locked: textarea งานเป็น readonly แต่ปุ่ม "เลือกไฟล์" ยังกดได้ และ actualResult แก้ได้
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(teacher): PA1 indicator and challenge editors`

### Task 19: PA1 · ไฟล์ลงนามและส่ง

**Files:** Create `src/features/teacher/pa/{SignedFilesPanel,SubmitPanel}.vue` · Modify `src/api/mock/teacher.js` · Test `tests/features/pa-submit.test.js`

**Interfaces:**
- Produces: `api.teacher.submitPa(userId, fiscalYear): Promise<PaAgreement>` (ไม่ครบ → `ApiError('VALIDATION', { missing: string[] })`; ส่งแล้ว → คืนค่าเดิม ไม่ซ้ำ) · SignedFilesPanel: ปุ่ม "ดาวน์โหลดร่าง PA1 ไปลงนาม" (toast "ตัวอย่าง: ไฟล์จริงสร้างโดยระบบหลังเชื่อม backend"), ขั้นตอน 3 ขั้น, EvidenceUploader `limitTotal: 5` · SubmitPanel: รายการข้อที่ยังขาด (ลิงก์ไปข้อนั้น), ปุ่ม "ส่ง PA1" (ปิดเมื่อยังไม่ครบ พร้อมข้อความเหตุผล), ConfirmDialog, `useSubmitOnce`
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · teacher-a (12/22) ปุ่มส่งปิด และรายการขาด 10 ข้อ · เติม seed ให้ครบ (helper) → ปุ่มเปิด กดยืนยัน → status submitted, toast "ส่ง PA1 แล้ว", หน้าแรกขั้นเลื่อนขั้นเปิด · **[Review Focus 3]** คลิก "ยืนยันส่ง" สองครั้งติด → `submitPa` ถูกเรียก 1 ครั้ง
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(teacher): signed files and PA1 submission`

### Task 20: หน้าเลื่อนขั้นเงินเดือน

**Files:** Create `src/features/teacher/SalaryPage.vue`, `src/features/teacher/salary/{C1SelfItem,C2Panel,C3Panel,SalaryKpis}.vue` · Modify `src/api/mock/teacher.js` · Test `tests/features/salary.test.js`

**Interfaces:**
- Consumes: `componentScores`, `isSalaryEditable`, `MasterDetail`, `LevelPicker`, `VoiceTextarea`, `EvidenceUploader`, `useAutosave`, `useSubmitOnce`
- Produces: `api.teacher.getSalary(userId, roundId): Promise<{ round, evaluation: SalaryEvaluation|null, pa: PaAgreement|null, c3Items: C3Item[], levelDescriptions: { 4: string[], 5: string[] }, editable: boolean, lockReason: null|'started'|'deadline'|'completed' }>` (PA1 ยังไม่ส่ง → evaluation null) · `api.teacher.saveSalary(evaluationId, patch)` · `api.teacher.submitSalary(evaluationId)` (ไม่ครบ → VALIDATION) · route `/me/salary/:roundId/:itemKey?` แท็บ `?tab=c1|c2|c3` · KPI 4 ใบ (องค์ 1 x/80 + "ประเมินแล้ว a / 18", องค์ 2 x/10, องค์ 3 x/10, รวม x/100) คำนวณสดด้วย `componentScores` · C1SelfItem แสดงงาน/ผลลัพธ์/ตัวชี้วัด/หลักฐานจาก PA1 อ่านอย่างเดียว + ลิงก์ "แก้ใน PA1" + LevelPicker (max จาก indicator.scale) + ช่องเหตุผลสั้น (ไม่บังคับ) · C2Panel: รายการงาน (เพิ่ม/ลบ) + LevelPicker max 5 + คำอธิบายเกณฑ์ร้อยละจาก README 3.2 + "= x คะแนน" · C3Panel: 10 ข้อ ข้อความ + VoiceTextarea + EvidenceUploader + LevelPicker max 4 (ข้อ placeholder แสดงข้อความแทนพร้อมป้าย "รอรายการจากแบบฟอร์มจริง") · ปุ่ม "ส่งให้ผู้ประเมิน" ต้องครบ 18 + องค์ 2 ระดับ + องค์ 3 ครบ 10 ระดับ · `levelDescriptions` ชุดกลางเป็นข้อความตัวอย่างใน seed ติดป้าย "(ข้อความตัวอย่าง)"
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · teacher-a (PA1 ยังไม่ส่ง) → EmptyState "ทำ PA1 ให้เสร็จก่อน" ปุ่ม "ไปทำ PA1" · **[Review Focus 4]** `/me/salary/9999-9` → EmptyState "ไม่พบรอบประเมินนี้" พร้อมปุ่มกลับหน้าแรก · teacher-b เลือกระดับ 4 ที่ ind-1.4 → KPI องค์ 1 เปลี่ยนตามสูตร (ค่าจาก `componentScores` ของสถานะใหม่) · องค์ 2 ระดับ 4 → "= 8 คะแนน" · ส่งไม่ครบ → ข้อความรายการที่ขาด · ส่งครบ → status submitted ยังแก้ได้ · teacher-c (ผู้ประเมินเริ่มแล้ว) → ReadOnlyBanner "ล็อกแล้ว เพราะผู้ประเมินเริ่มให้คะแนน" และ LevelPicker readonly · **[Review Focus 3]** กดส่งสองครั้ง → `submitSalary` 1 ครั้ง
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(teacher): salary self-assessment`

### Task 21: บทสรุป PDF แชร์ + โปรไฟล์ + SignaturePad

**Files:** Create `src/features/teacher/SummaryPage.vue`, `src/features/teacher/summary/{ResultTable,PdfOptions,PdfPreview,SharePanel}.vue`, `src/features/common/ProfilePage.vue`, `src/components/SignaturePad.vue`, `src/api/mock/account.js` · Modify `src/api/mock/teacher.js` · Test `tests/features/summary.test.js`, `tests/components/signature-pad.test.js`

**Interfaces:**
- Produces: `api.teacher.getSummary(userId, roundId?): Promise<{ rounds: {id,label}[], roundId, self: ComponentScores|null, evaluators: { average: ComponentScores, count, confirmedAll: boolean }|null, grade, comments: { evaluatorIndex, evaluatorName, text }[], share: Share }>` (ความเห็นและค่าเฉลี่ยแสดงเมื่อ confirmedAll เท่านั้น ไม่งั้นข้อความ "ผลจะแสดงเมื่อผู้ประเมินยืนยันครบ") · `api.teacher.updateShare(userId, roundId, patch): Promise<Share>` · `api.teacher.regenerateShare(userId, roundId): Promise<Share>` (token ใหม่ ของเดิม revoked) · `api.account.getProfile(userId)`, `api.account.updateProfile(userId, patch)` · `SignaturePad { modelValue: string|null (data URL) }` วาดด้วย pointer events บน canvas + อัปโหลดรูป + ปุ่มล้าง · route `/me/summary?round=` และ `/me/profile` (เข้าได้ทุกบทบาทจากเมนูผู้ใช้)
- PdfPreview: กริดรูปย่อหน้า (ปก, สารบัญ, ภาระงาน, ตารางสอน, ทีละตัวชี้วัด, ประเด็นท้าทาย, ลงนาม) ตามตัวเลือก · ปุ่ม "ดาวน์โหลด PDF" → toast ว่าต้องมี backend · SharePanel: RadioButton 3 ตัวเลือก, ToggleSwitch แสดงไฟล์หลักฐาน, DatePicker วันหมดอายุ, ช่องลิงก์ + "คัดลอกลิงก์" (`navigator.clipboard`, ถ้าไม่ได้เลือกข้อความให้), "สร้างลิงก์ใหม่" (ConfirmDialog "ลิงก์เดิมจะใช้ไม่ได้ทันที"), ข้อความ "หน้าสาธารณะไม่แสดงเลขบัตรประชาชนและเงินเดือน" · ลิงก์ = `${location.origin}${location.pathname}#/share/${token}` เมื่อ router hash
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · teacher-a รอบ 2569-2: แถวรวม "92.00 · 86.40 · 100" ระดับ "ดีมาก" ความเห็นระบุ "ผู้ประเมินคนที่ 2" · สร้างลิงก์ใหม่ → token เปลี่ยน และ `publicApi.getShare(oldToken)` คืน `expired` · SignaturePad ล้างแล้ว emit null
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(teacher): summary, PDF preview, sharing, profile`

### Checkpoint A: ส่งตัวอย่างให้ผู้ใช้ (จบช่วงครู)

- [ ] รัน `npm test` ทั้งหมด PASS และ `npm run build` สำเร็จ
- [ ] ตรวจด้วยมือที่ 390px และ 1280px ทุกหน้าของครู (ถ่ายภาพด้วย Playwright script ชั่วคราวใน workspace ไม่ใส่ในโปรเจกต์) แก้ที่ล้นจอ
- [ ] **Sync** ไปเครื่องผู้ใช้ (ดูภาคผนวก) และเผยแพร่ `dist/` เป็น artifact ส่วนตัว (หน้าเดียวกันอัปเดตทุก checkpoint) ส่งลิงก์ให้ผู้ใช้พร้อมรายชื่อบัญชีตัวอย่างของครู
- [ ] อัปเดต `PROGRESS.md` (สถานะหน้า, ลิงก์ตัวอย่าง, บันทึกการเปลี่ยนแปลง)

---

## ช่วงที่ 6 · ผู้ประเมิน

### Task 22: คิวครูที่ต้องประเมิน

**Files:** Create `src/features/evaluator/QueuePage.vue`, `src/api/mock/evaluator.js` · Test `tests/features/evaluator-queue.test.js`

**Interfaces:**
- Produces: `api.evaluator.getQueue(userId, roundId?): Promise<{ round, deadline, counts: { all, pending, draft, confirmed }, items: { assignmentId, teacher: { id, name }, departmentName, standingLabel, capacity, teacherSubmitted: boolean, status, progress: { done, total } }[] }>` (ไม่มีชื่อตัวเอง; external เห็นเฉพาะ assignment ของตัวเอง) · ปุ่มต่อแถว: pending+ส่งแล้ว "ให้คะแนน" · draft "ทำต่อ" · confirmed "ดูผล" · ครูยังไม่ส่ง "รอครูส่ง" (ปิด) · การ์ดนับกดเพื่อกรอง (`?status=`)
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · teacher-e (ในบทบาทผู้ประเมิน) ไม่เห็นชื่อตัวเอง · external เห็น 2 แถว · กดการ์ด "บันทึกร่าง" → แสดงเฉพาะ draft · ฐานะแสดง "หัวหน้าแผนก" / "ผู้อำนวยการ" / "ผู้ประเมินภายนอก"
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(evaluator): queue`

### Task 23: หน้าให้คะแนน + สรุปยืนยัน

**Files:** Create `src/features/evaluator/ScoringPage.vue`, `src/features/evaluator/scoring/{ScoreItem,ScoreSummary}.vue` · Modify `src/api/mock/evaluator.js` · Test `tests/features/evaluator-scoring.test.js`

**Interfaces:**
- Consumes: `MasterDetail`, `LevelPicker` (compareLevel), `VoiceTextarea`, `SignaturePad`, `evidenceForRound`, `componentScores`, `useSubmitOnce`
- Produces: `api.evaluator.getCase(userId, assignmentId): Promise<{ teacher, round, pa (หลักฐานกรองด้วย evidenceForRound), evaluation, c3Items, assignment, profileSignature }>` (ไม่ใช่ของตัวเอง → FORBIDDEN) · `api.evaluator.saveScores(assignmentId, patch)` (ครั้งแรก: assignment `pending→draft`, evaluation `submitted→locked`) · `api.evaluator.confirm(assignmentId, { summaryComment, signatureUrl })` (ต้องครบทุกข้อ + มีลายเซ็น → confirmed; ถ้าทุก assignment ของ evaluation confirmed → evaluation `completed` และแจ้งเตือนครู) · route `/evaluate/:caseId/:itemKey?` · ScoreItem: ข้อมูลครู (อ่านอย่างเดียว) + แกลเลอรีหลักฐาน (Galleria/Image preview) + LevelPicker (compareLevel = ระดับที่ครูให้) + ความเห็นรายข้อ VoiceTextarea (ไม่บังคับ, ป้าย "ครูจะเห็นหลังยืนยันผล") · ปุ่ม "เปิดเล่ม PA" (PdfPreview แบบ dialog) และ "บันทึกร่าง" · ScoreSummary (`itemKey=summary`, เปิดเมื่อครบ): ตอนที่ 1/60, ตอนที่ 2/20, องค์ 2/10, องค์ 3/10, รวม/100 + ระดับ, VoiceTextarea ความเห็นสรุป, SignaturePad (ค่าเริ่มจากโปรไฟล์), "ยืนยันส่งผล" (ConfirmDialog "ยืนยันแล้วแก้เองไม่ได้ แอดมินเท่านั้นที่แก้ได้") · confirmed → ทุกช่อง readonly + ReadOnlyBanner
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · director เปิดเคสของ teacher-b → ให้ระดับ 3 ที่ ind-1.1 แล้ว `getSalary(teacher-b)` คืน `lockReason: 'started'` · ข้อที่ครูให้ 4 ผู้ประเมินให้ 3 แสดง "ต่างจากที่ครูให้ตนเอง 1 ระดับ" · summary ยังไม่ครบ → รายการ summary ในเมนูซ้ายแสดงสถานะ locked และหน้าบอกจำนวนข้อที่ขาด · ครบ + ลายเซ็น + ยืนยัน → readonly · external เปิด assignment ของคนอื่น → หน้า 403 · **[Review Focus 3]** กด "ยืนยันส่งผล" สองครั้ง → `confirm` 1 ครั้ง
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(evaluator): scoring and confirmation`

### Checkpoint B: ส่งตัวอย่าง (ครู + ผู้ประเมิน) — ทำเหมือน Checkpoint A

---

## ช่วงที่ 7 · งานบุคลากร

### Task 24: รอบประเมินและติดตามสถานะ

**Files:** Create `src/features/hr/RoundsPage.vue`, `src/features/hr/hr/{OpenRoundDialog,EvaluatorDrawer}.vue`, `src/api/mock/hr.js` · Test `tests/features/hr-rounds.test.js`

**Interfaces:**
- Produces: `api.hr.getRoundsOverview(): Promise<{ openRound: Round|null, rounds: Round[], daysLeft, counts: { teachers, paComplete, salarySubmitted, evaluatorsComplete, confirmedAll }, rows: { evaluationId|null, teacher, departmentId, departmentName, standingLabel, paProgress: {done,total}, selfProgress: {done,total}, evaluators: { assignmentId, name, status }[] }[] }>` · `api.hr.openRound({ fiscalYear, number, teacherDeadline, evaluatorDeadline, standings })` (มีรอบเปิดอยู่แล้ว → CONFLICT; จับผู้บังคับบัญชา = ผู้บริหาร 5 + หัวหน้าแผนก ยกเว้นตัวครูเอง และหัวหน้าแผนกที่เป็นครูเองให้ผู้บริหารอย่างเดียว) · `api.hr.closeRound(id)`, `api.hr.extendRound(id, { teacherDeadline, evaluatorDeadline })`, `api.hr.addEvaluator(evaluationId, userId)` (ห้ามเพิ่มตัวครูเอง → VALIDATION "ครูประเมินตนเองในฐานะผู้ประเมินไม่ได้"), `api.hr.removeEvaluator(assignmentId)` (เริ่มให้คะแนนแล้ว → CONFLICT), `api.hr.remind(teacherIds)` (สร้าง notification) · หน้าเคารพ `readonly` (แอดมิน)
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · การ์ดนับ teachers 14 · กรองแผนก → แถวลดลง · drawer เพิ่ม external ให้ teacher-a สำเร็จ · เพิ่ม teacher-a ให้ตัวเอง → ข้อความผิด · เปิดรอบใหม่ขณะมีรอบเปิด → ข้อความ "มีรอบที่เปิดอยู่แล้ว" · admin เข้า `/hr/rounds` → ไม่มีปุ่ม "เปิดรอบใหม่" และมี ReadOnlyBanner
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(hr): rounds and tracking`

### Task 25: สรุปคะแนนรวม

**Files:** Create `src/features/hr/SummaryPage.vue` · Modify `src/api/mock/hr.js` · Test `tests/features/hr-summary.test.js`

**Interfaces:**
- Produces: `api.hr.getSummary(roundId, departmentId?): Promise<{ distribution: { key, label, count }[] (5 ระดับตามลำดับ GRADES), rows: { teacher, departmentName, scores: ComponentScores, grade, selfTotal, evaluators: { name, capacity, scores: ComponentScores }[] }[] }>` · KpiCard 5 ใบ, ResponsiveTable แถวขยายดูรายผู้ประเมิน + บรรทัด "→ เฉลี่ย x", ปุ่ม ส่งออก Excel / พิมพ์สรุป PDF / ประกาศรายชื่อดีเด่น-ดีมาก (dialog รายชื่อ + ข้อความว่าเป็นตัวอย่าง)
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · รอบ 2569-2 distribution ผลรวมเท่าจำนวนครูและครบ 5 ระดับ · ขยายแถว teacher-a แสดง 6 ผู้ประเมินและ "เฉลี่ย 86.40" · dialog ประกาศแสดงเฉพาะดีเด่นและดีมาก
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(hr): score summary`

### Task 26: คลังตัวชี้วัด + รายการองค์ 2–3

**Files:** Create `src/features/hr/IndicatorsPage.vue`, `src/features/hr/hr/{IndicatorDrawer,C23Tab}.vue` · Modify `src/api/mock/hr.js` · Test `tests/features/hr-indicators.test.js`

**Interfaces:**
- Produces: `api.hr.listIndicators(standing): Promise<Indicator[]>` · `api.hr.saveIndicator(indicator): Promise<Indicator>` · `api.hr.deleteIndicator(id)` (usedCount > 0 → CONFLICT "ตัวชี้วัดนี้ถูกใช้แล้ว ลบไม่ได้ แก้ชื่อได้") · `api.hr.copyIndicatorSet(fromStanding, toStanding)` (ปลายทางมีอยู่แล้ว → CONFLICT) · `api.hr.listC3Items()`, `api.hr.saveC3Item(item)` · แท็บวิทยฐานะพร้อมจำนวน + แท็บ "รายการองค์ 2–3" · drawer ตามสเปก 7.4 + ข้อความ "การแก้ไขมีผลกับ PA1 ที่เริ่มหลังจากนี้เท่านั้น" + ช่องติ๊ก "ต้องมีหลักฐานก่อนส่ง" (evidenceRequired) · การแก้ไม่กระทบ `pa.indicators` ของ PA ที่มีอยู่
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · แท็บ "ชำนาญการพิเศษ" ว่าง → EmptyState + ปุ่ม "คัดลอกชุดจากวิทยฐานะอื่น" → คัดลอกจาก professional ได้ 22 · ลบ 1.1 ที่ใช้แล้ว → ข้อความ CONFLICT · แก้ชื่อ 1.1 ของ professional แล้ว `getPa(teacher-a)` ยังเห็นชื่อเดิม · แก้ข้อความ c3-2 → ป้าย placeholder หาย
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(hr): indicator library`

---

## ช่วงที่ 8 · แอดมิน + หน้าสาธารณะ

### Task 27: ผู้ใช้และบทบาท

**Files:** Create `src/features/admin/UsersPage.vue`, `src/features/admin/admin/{UserDrawer,ImportDialog}.vue`, `src/api/mock/admin.js` · Test `tests/features/admin-users.test.js`

**Interfaces:**
- Produces: `api.admin.listUsers({ q, type, departmentId, role, status }): Promise<{ total, rows: (User & { positions: Position[] })[] }>` · `api.admin.saveUser(user)` (อีเมลซ้ำ → VALIDATION "อีเมลนี้มีในระบบแล้ว"; roles ว่าง → VALIDATION "เลือกบทบาทอย่างน้อย 1 อย่าง") · `api.admin.disableUser(id)` (ไม่ลบ) · `api.admin.previewImport(file): Promise<{ rows: { name, email, department, standing, roles, error|null }[] }>` (mock คืนตัวอย่าง 5 แถว มี 1 แถวผิด ไม่อ่านไฟล์จริง) · `api.admin.confirmImport(rows)` (เพิ่มเฉพาะแถวที่ไม่มี error) · drawer ตามสเปก 7.5 (ไม่มีช่องชื่อผู้ใช้/รีเซ็ตรหัสผ่านเมื่อ `passwordLogin` false, ตำแหน่งเป็นป้ายอ่านอย่างเดียว)
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · ค้นหา "ครูสมมติ ก" ได้ 1 แถว · บันทึกโดยไม่เลือกบทบาท → ข้อความผิด · ปิดบัญชี (ยืนยัน) → สถานะ "ปิดแล้ว" และยังอยู่ในรายการ · import ยืนยัน → total เพิ่ม 4 · ไม่มีปุ่ม "รีเซ็ตรหัสผ่าน"
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(admin): users and roles`

### Task 28: แก้ไขคะแนน + ประวัติ

**Files:** Create `src/features/admin/ScoreEditsPage.vue`, `src/features/admin/admin/ScoreEditForm.vue` · Modify `src/api/mock/admin.js` · Test `tests/features/admin-score-edits.test.js`

**Interfaces:**
- Consumes: `componentScores`, `averageScores`, `gradeOf`
- Produces: `api.admin.getScoreBoard(roundId, teacherId): Promise<{ rows: { assignmentId, evaluatorName, capacity, scores: ComponentScores }[], average: ComponentScores, grade }>` · `api.admin.previewScoreEdit({ assignmentId, itemRef, newValue }): Promise<{ oldValue, evaluatorTotal: { before, after }, finalTotal: { before, after }, grade: { before, after } }>` · `api.admin.saveScoreEdit({ assignmentId, itemRef, newValue, reason }): Promise<ScoreEditLog>` (reason trim ว่าง → VALIDATION "กรอกเหตุผลก่อนบันทึก"; newValue นอกช่วงสเกล → VALIDATION) · `api.admin.listScoreEdits({ roundId? }): Promise<ScoreEditLog[]>` (ใหม่สุดก่อน)
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · teacher-a 2569-2 (รวมปัจจุบัน 86.40): แก้ `c3:c3-1` ของรองฯ ฝ่ายวิชาการ จากระดับ 3 เป็น 4 → preview `evaluatorTotal.after - before` = 0.25 และ `finalTotal.after` เท่ากับ `averageScores` ที่คำนวณใหม่ (คาดว่า 86.44 ถ้า seed ไม่ปัดระหว่างทาง ให้คำนวณจริงในเทสต์) ระดับยังเป็น "ดีมาก" · กดบันทึกโดยเหตุผลว่าง → ข้อความ "กรอกเหตุผลก่อนบันทึก" ใต้ช่อง ไม่บันทึก · ระดับ 6 บนสเกล 4 → VALIDATION · บันทึกสำเร็จ → แถวแรกของประวัติคือรายการนี้ ผู้แก้ "แอดมินสมมติ" และ "3 → 4"
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(admin): score edits with mandatory reason and log`

### Task 29: แผนก ผู้บริหาร และระบบ

**Files:** Create `src/features/admin/OrgPage.vue`, `src/features/admin/admin/{DepartmentsPanel,LeadershipPanel,BackupPanel,AuditPanel}.vue` · Modify `src/api/mock/admin.js` · Test `tests/features/admin-org.test.js`

**Interfaces:**
- Produces: `api.admin.getOrg(): Promise<{ departments: (Department & { headName, teacherCount })[], unassignedTeachers: number, leadership: (Leadership & { userName })[], backup: { lastAt, auto: true } }>` · `api.admin.saveDepartment(dept)`, `api.admin.saveLeadership(position, userId)` (คนเดียวกันซ้ำสองตำแหน่ง → VALIDATION) · `api.admin.runBackup(): Promise<{ lastAt }>` · `api.admin.restoreBackup()` (ConfirmDialog สองชั้น พิมพ์คำว่า "กู้คืน" เพื่อยืนยัน; mock แค่ toast) · `api.admin.listAudit({ actorId?, from?, to? })` · ทุกการแก้ในหน้านี้เพิ่ม AuditLog
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · เลือกหัวหน้าแผนกใหม่ → ตาราง update และ audit แถวแรกเป็นเหตุการณ์นี้ · ผู้บริหารซ้ำ → ข้อความผิด · "สำรองตอนนี้" → เวลาสำรองล่าสุดเปลี่ยน · กู้คืนต้องพิมพ์ "กู้คืน" ปุ่มจึงกดได้
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(admin): org, leadership, backup, audit`

### Task 30: หน้าลิงก์แชร์สาธารณะ

**Files:** Create `src/features/public/SharePage.vue`, `src/api/mock/public.js` · Test `tests/features/share.test.js`

**Interfaces:**
- Produces: `api.publicApi.getShare(token, viewer: { userId, role }|null): Promise<{ status: 'ok'|'expired'|'login_required'|'forbidden', data?: { collegeName, teacher: { name, standingLabel, departmentName }, roundLabel, scores: ComponentScores, grade, evidence: { count, files?: Evidence[] } } }>` · ห้ามมีฟิลด์ เลขบัตร/เงินเดือน ใน data · layout `public` ไม่มีเมนู · `login_required` → ปุ่มเข้าสู่ระบบ `/login?redirect=/share/:token`
- [ ] **Step 1: เทสต์ที่ล้มเหลว** · `demo-public` ไม่ล็อกอิน → แสดงชื่อครูและ "86.40 · ดีมาก" · `demo-evaluators` ไม่ล็อกอิน → ปุ่มเข้าสู่ระบบ · `demo-expired` → "ลิงก์นี้หมดอายุหรือถูกยกเลิกแล้ว" · `Object.keys(data)` และ `data.teacher` ไม่มี key ที่ชื่อมี `citizen|salary|idCard`
- [ ] **Step 2: FAIL → Step 3: Implement → Step 4: PASS → Step 5: Commit (workspace)** `feat(public): share page`

---

## ช่วงที่ 9 · ตรวจรวมและส่ง

### Task 31: ตรวจรวม responsive / การเข้าถึง / ส่งลิงก์

**Files:** Modify ไฟล์ที่พบปัญหา, `frontend/PROGRESS.md`, `frontend/README.md`

- [ ] **Step 1:** รัน `npm test` ทั้งหมด PASS · `npm run build` สำเร็จ · `grep -rnP "[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]" src` ต้องไม่พบ (ไม่มีอิโมจิ)
- [ ] **Step 2:** ถ่ายภาพทุก route ด้วยบัญชีที่เกี่ยวข้องที่ 360, 390, 768, 1280 (script ชั่วคราวใน workspace) ตรวจ: ไม่มีแถบเลื่อนแนวนอนทั้งหน้า (`document.documentElement.scrollWidth <= innerWidth`), ปุ่มสูง ≥ 44px (ตรวจด้วย script หา `button, a, [role=radio]` ที่ `getBoundingClientRect().height < 44` ในพื้นที่เนื้อหา), focus มองเห็น · แก้ทุกจุด
- [ ] **Step 3:** ตรวจ AOS: ค้น `data-aos` ต้องอยู่เฉพาะไฟล์ที่สเปก 5.5 อนุญาต (LoginPage, RoundsPage ของครู, KpiCard, SummaryPage ครู, hr/SummaryPage)
- [ ] **Step 4:** Sync + เผยแพร่ artifact เวอร์ชันล่าสุด · อัปเดต PROGRESS.md (ทุกหน้า "เสร็จ", ค่าตั้งต้นที่ใช้, วิธีรัน, ลิงก์) · README ของ frontend มีวิธี `npm install` / `npm run dev` / `npm run build` / env
- [ ] **Step 5: Commit (workspace)** `chore: final responsive and accessibility pass`

---

## ภาคผนวก: Sync ไปเครื่องผู้ใช้ และการเผยแพร่ตัวอย่าง

- ทำงานใน workspace `/home/claude/project_end/frontend` (มี git ของตัวเองไว้ checkpoint) ไม่ติดตั้ง `node_modules` ในโฟลเดอร์ของผู้ใช้ (โฟลเดอร์ผู้ใช้ลบไฟล์ไม่ได้ ซึ่ง npm ต้องใช้)
- **Sync:** `tar czf /mnt/user-data/outputs/frontend-sync.tgz --exclude=node_modules --exclude=dist -C /home/claude/project_end frontend` → `device_commit_files` ไป `C:\project_end\.sync\frontend-sync.tgz` → `device_bash`: `tar xzf ~/mnt/project_end/.sync/frontend-sync.tgz -C ~/mnt/project_end` · เพิ่ม `.sync/` ใน `.gitignore` ของ repo ผู้ใช้ (แจ้งผู้ใช้) · ไฟล์ที่ถูกลบใน workspace จะยังค้างในเครื่องผู้ใช้: จดไว้ใน PROGRESS.md ให้ผู้ใช้ลบเอง หรือขอสิทธิ์ลบเมื่อจำเป็น
- **เผยแพร่ตัวอย่าง:** `npm run build` (ค่าเริ่ม hash router, base `./`) → อ่าน guide ของ Artifact หัวข้อ pages ก่อนเผยแพร่ครั้งแรก → `publish_files` ทุกไฟล์ใน `dist/` เป็น artifact ส่วนตัวตัวเดียว (ชื่อ "ระบบประเมินบุคลากร · ตัวอย่างสำหรับตรวจ") อัปเดตตัวเดิมทุก checkpoint · ผู้ใช้เป็นคนกดแชร์ให้อาจารย์เอง
- **Commit ลง repo ของผู้ใช้:** ทำเมื่อผู้ใช้สั่งเท่านั้น (ต้องขอสิทธิ์ลบในโฟลเดอร์ก่อน เพราะ git ต้องลบไฟล์ lock)
