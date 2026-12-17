// ผู้ใช้สมมติ · อีเมลโดเมน example.ac.th เท่านั้น
const base = { phone: '', avatarUrl: '', signatureUrl: '', org: null, type: 'internal', status: 'active' }

const teacher = (n, letter, departmentId, standing, extra = {}) => ({
  ...base,
  id: `u-t${String(n).padStart(2, '0')}`,
  name: `ครูสมมติ ${letter}.`,
  email: `teacher${String(n).padStart(2, '0')}@example.ac.th`,
  roles: ['teacher'],
  departmentId,
  standing,
  ...extra,
})

const HEADS = new Set(['u-t04', 'u-t05', 'u-t10', 'u-t13', 'u-t14', 'u-t15', 'u-t16', 'u-t17', 'u-t18', 'u-t20'])

const teachers = [
  teacher(1, 'ก', 'd-it', 'professional', { phone: '080-000-0001' }),
  teacher(2, 'ข', 'd-acc', 'none'),
  teacher(3, 'ค', 'd-mkt', 'professional'),
  teacher(4, 'ง', 'd-acc', 'professional'),
  teacher(5, 'จ', 'd-it', 'professional'),
  teacher(6, 'ฉ', 'd-it', 'none'),
  teacher(7, 'ช', 'd-it', 'professional'),
  teacher(8, 'ซ', 'd-it', 'none'),
  teacher(9, 'ฌ', 'd-mkt', 'none'),
  teacher(10, 'ญ', 'd-off', 'professional'),
  teacher(11, 'ฎ', 'd-log', 'none'),
  teacher(12, 'ฏ', 'd-acc', 'none', { status: 'never_logged_in' }),
  teacher(13, 'ฐ', 'd-fin', 'professional'),
  teacher(14, 'ฑ', 'd-tour', 'professional'),
  teacher(15, 'ฒ', 'd-hotel', 'senior_professional'),
  teacher(16, 'ณ', 'd-lang', 'expert'),
  teacher(17, 'ด', 'd-gen', 'senior_professional'),
  teacher(18, 'ต', 'd-bit', 'senior_professional'),
  teacher(19, 'ถ', 'd-acc', 'none', { status: 'disabled' }),
  teacher(20, 'ท', 'd-mkt', 'senior_expert'),
].map((t) => (HEADS.has(t.id) ? { ...t, roles: ['teacher', 'evaluator'] } : t))

const staff = [
  { ...base, id: 'u-dir', name: 'ผู้อำนวยการสมมติ', email: 'director@example.ac.th', roles: ['evaluator'], departmentId: null, standing: null },
  { ...base, id: 'u-dep1', name: 'รองฯ วิชาการ สมมติ', email: 'deputy.academic@example.ac.th', roles: ['evaluator'], departmentId: null, standing: null },
  { ...base, id: 'u-dep2', name: 'รองฯ แผนงาน สมมติ', email: 'deputy.planning@example.ac.th', roles: ['evaluator'], departmentId: null, standing: null },
  { ...base, id: 'u-dep3', name: 'รองฯ ทรัพยากร สมมติ', email: 'deputy.resources@example.ac.th', roles: ['evaluator'], departmentId: null, standing: null },
  { ...base, id: 'u-dep4', name: 'รองฯ กิจการนักศึกษา สมมติ', email: 'deputy.student@example.ac.th', roles: ['evaluator'], departmentId: null, standing: null },
  { ...base, id: 'u-hr', name: 'เจ้าหน้าที่งานบุคลากรสมมติ', email: 'hr01@example.ac.th', roles: ['hr'], departmentId: null, standing: null },
  { ...base, id: 'u-admin', name: 'แอดมินสมมติ', email: 'admin@example.ac.th', roles: ['admin'], departmentId: null, standing: null },
  { ...base, id: 'u-ext', name: 'ผู้ทรงคุณวุฒิสมมติ', email: 'expert.external@example.ac.th', type: 'external', org: 'หน่วยงานต้นสังกัดสมมติ', roles: ['evaluator'], departmentId: null, standing: null },
]

export const USERS = [...teachers, ...staff]

export const DEMO_ACCOUNTS = Object.freeze({
  'teacher-a': 'u-t01',
  'teacher-b': 'u-t02',
  'teacher-c': 'u-t03',
  'teacher-e': 'u-t05',
  'first-login': 'u-t12',
  director: 'u-dir',
  external: 'u-ext',
  hr: 'u-hr',
  admin: 'u-admin',
})

export const DEMO_ACCOUNT_LIST = [
  { id: 'teacher-a', userId: 'u-t01', label: 'ครูสมมติ ก.', description: 'ครู · PA1 กรอกแล้ว 12 / 22', email: 'teacher01@example.ac.th' },
  { id: 'teacher-b', userId: 'u-t02', label: 'ครูสมมติ ข.', description: 'ครู · ส่ง PA1 แล้ว กำลังประเมินตนเอง', email: 'teacher02@example.ac.th' },
  { id: 'teacher-c', userId: 'u-t03', label: 'ครูสมมติ ค.', description: 'ครู · ส่งแล้วและถูกล็อก มีผลรอบก่อนครบ', email: 'teacher03@example.ac.th' },
  { id: 'teacher-e', userId: 'u-t05', label: 'ครูสมมติ จ.', description: 'ครู + ผู้ประเมิน · หัวหน้าแผนก', email: 'teacher05@example.ac.th' },
  { id: 'first-login', userId: 'u-t12', label: 'ครูสมมติ ฏ.', description: 'ครู · เข้าครั้งแรก ต้องตั้งรหัสผ่านใหม่และ Google Authenticator', email: 'teacher12@example.ac.th' },
  { id: 'director', userId: 'u-dir', label: 'ผู้อำนวยการสมมติ', description: 'ผู้ประเมิน · ผู้บริหาร', email: 'director@example.ac.th' },
  { id: 'external', userId: 'u-ext', label: 'ผู้ทรงคุณวุฒิสมมติ', description: 'ผู้ประเมินภายนอก · เห็นครู 2 คน', email: 'expert.external@example.ac.th' },
  { id: 'hr', userId: 'u-hr', label: 'เจ้าหน้าที่งานบุคลากรสมมติ', description: 'งานบุคลากร', email: 'hr01@example.ac.th' },
  { id: 'admin', userId: 'u-admin', label: 'แอดมินสมมติ', description: 'แอดมิน · มีรหัสสำรอง 2FA', email: 'admin@example.ac.th' },
]

// รหัสผ่านของบัญชีตัวอย่างทุกบัญชี (โหมดข้อมูลสมมติเท่านั้น แสดงบนหน้าเข้าระบบ)
export const DEMO_PASSWORD = 'Demo1234'

// รหัสสำรอง 2FA ของแอดมินตัวอย่าง (เก็บเป็น hash ในข้อมูลสมมติ)
export const DEMO_BACKUP_CODES = Object.freeze(['QK7M-2HXP', 'WD4N-8RTC', 'ZP3F-6LVB', 'HB9S-4KJE', 'MC2T-7YQG', 'RF5W-3NDA', 'TL8P-9GUX', 'VJ6E-2CSM', 'XN4H-5BWK', 'YG3D-8FRL'])
