import PlaceholderPage from '@/features/common/PlaceholderPage.vue'
import NotFoundPage from '@/features/common/NotFoundPage.vue'
import ForbiddenPage from '@/features/common/ForbiddenPage.vue'
import LoginPage from '@/features/auth/LoginPage.vue'
import TwoFactorPage from '@/features/auth/TwoFactorPage.vue'
import ChooseRolePage from '@/features/auth/ChooseRolePage.vue'
import ChangePasswordPage from '@/features/auth/ChangePasswordPage.vue'
import TwoFactorSetupPage from '@/features/auth/TwoFactorSetupPage.vue'
import RoundsPage from '@/features/teacher/RoundsPage.vue'
import PaPage from '@/features/teacher/PaPage.vue'
import SalaryPage from '@/features/teacher/SalaryPage.vue'
import SummaryPage from '@/features/teacher/SummaryPage.vue'
import ProfilePage from '@/features/common/ProfilePage.vue'
import QueuePage from '@/features/evaluator/QueuePage.vue'
import ScoringPage from '@/features/evaluator/ScoringPage.vue'
import HrRoundsPage from '@/features/hr/RoundsPage.vue'
import HrSummaryPage from '@/features/hr/SummaryPage.vue'
import HrIndicatorsPage from '@/features/hr/IndicatorsPage.vue'
import HrCasePage from '@/features/hr/CasePage.vue'
import HrAccountsPage from '@/features/hr/AccountsPage.vue'
import HrCommitteeDefaultsPage from '@/features/hr/CommitteeDefaultsPage.vue'
import AdminUsersPage from '@/features/admin/UsersPage.vue'
import AdminScoreEditsPage from '@/features/admin/ScoreEditsPage.vue'
import AdminOrgPage from '@/features/admin/OrgPage.vue'
import SharePage from '@/features/public/SharePage.vue'

const TEACHER = ['teacher']
const EVALUATOR = ['evaluator']
const HR = { roles: ['hr'], readOnlyFor: ['admin'] }
const ADMIN = ['admin']

// '/' ไม่มีหน้าของตัวเอง: guard พาไปหน้าแรกของบทบาท (PlaceholderPage แสดงเฉพาะระหว่างเปลี่ยนหน้า)
export const routes = [
  { path: '/login', name: 'login', component: LoginPage, meta: { layout: 'auth', title: 'เข้าสู่ระบบ' } },
  { path: '/login/2fa', name: 'two-factor', component: TwoFactorPage, meta: { layout: 'auth', title: 'ยืนยันตัวตนอีกชั้น' } },
  { path: '/login/change-password', name: 'change-password', component: ChangePasswordPage, meta: { layout: 'auth', title: 'ตั้งรหัสผ่านใหม่' } },
  { path: '/login/2fa-setup', name: 'two-factor-setup', component: TwoFactorSetupPage, meta: { layout: 'auth', title: 'ตั้งค่ายืนยันตัวตนสองชั้น' } },
  { path: '/choose-role', name: 'choose-role', component: ChooseRolePage, meta: { layout: 'auth', title: 'เลือกบทบาท' } },
  { path: '/', name: 'root', component: PlaceholderPage, meta: { layout: 'app', title: 'หน้าแรก' } },

  { path: '/me/rounds', name: 'teacher-rounds', component: RoundsPage, meta: { layout: 'app', roles: TEACHER, title: 'รอบประเมินของฉัน' } },
  { path: '/me/pa/:fiscalYear?/:itemKey?', name: 'teacher-pa', component: PaPage, meta: { layout: 'app', roles: TEACHER, title: 'PA1 ข้อตกลงในการพัฒนางาน' } },
  { path: '/me/salary/:roundId?/:itemKey?', name: 'teacher-salary', component: SalaryPage, meta: { layout: 'app', roles: TEACHER, title: 'ประเมินเลื่อนขั้นเงินเดือน' } },
  { path: '/me/summary', name: 'teacher-summary', component: SummaryPage, meta: { layout: 'app', roles: TEACHER, title: 'บทสรุป PDF และการแชร์' } },
  { path: '/me/profile', name: 'profile', component: ProfilePage, meta: { layout: 'app', title: 'โปรไฟล์ของฉัน' } },

  { path: '/evaluate', name: 'evaluator-queue', component: QueuePage, meta: { layout: 'app', roles: EVALUATOR, title: 'ครูที่ต้องประเมิน' } },
  { path: '/evaluate/:caseId/:itemKey?', name: 'evaluator-scoring', component: ScoringPage, meta: { layout: 'app', roles: EVALUATOR, title: 'ให้คะแนน' } },

  { path: '/hr/rounds', name: 'hr-rounds', component: HrRoundsPage, meta: { layout: 'app', ...HR, title: 'รอบประเมินและติดตามสถานะ' } },
  { path: '/hr/summary', name: 'hr-summary', component: HrSummaryPage, meta: { layout: 'app', ...HR, title: 'สรุปคะแนนรวม' } },
  { path: '/hr/indicators', name: 'hr-indicators', component: HrIndicatorsPage, meta: { layout: 'app', ...HR, title: 'คลังตัวชี้วัดตามวิทยฐานะ' } },
  { path: '/hr/committee', name: 'hr-committee', component: HrCommitteeDefaultsPage, meta: { layout: 'app', ...HR, title: 'ค่าเริ่มต้นกรรมการ' } },
  { path: '/hr/accounts', name: 'hr-accounts', component: HrAccountsPage, meta: { layout: 'app', roles: ['hr'], title: 'บัญชีผู้ใช้และรหัสผ่าน' } },
  { path: '/hr/cases/:evaluationId/:itemKey?', name: 'hr-case', component: HrCasePage, meta: { layout: 'app', ...HR, title: 'ข้อมูลการประเมินรายคน' } },

  { path: '/admin/users', name: 'admin-users', component: AdminUsersPage, meta: { layout: 'app', roles: ADMIN, title: 'ผู้ใช้และบทบาท' } },
  { path: '/admin/score-edits', name: 'admin-score-edits', component: AdminScoreEditsPage, meta: { layout: 'app', roles: ADMIN, title: 'แก้ไขคะแนนและประวัติ' } },
  { path: '/admin/org', name: 'admin-org', component: AdminOrgPage, meta: { layout: 'app', roles: ADMIN, title: 'แผนกและระบบ' } },

  { path: '/share/:token', name: 'share', component: SharePage, meta: { layout: 'public', title: 'บทสรุปผลการประเมิน' } },
  { path: '/403', name: 'forbidden', component: ForbiddenPage, meta: { layout: 'app', title: 'ไม่มีสิทธิ์' } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage, meta: { layout: 'app', title: 'ไม่พบหน้า' } },
]
