import {
  IconHome, IconFileText, IconClipboardCheck, IconReportAnalytics, IconUser, IconUsers, IconCircleCheck,
  IconCalendarStats, IconChartBar, IconListDetails, IconUserCog, IconPencilCog, IconBuilding, IconEye, IconKey, IconUsersGroup,
} from '@tabler/icons-vue'

const NAV = {
  teacher: [
    { label: 'รอบประเมินของฉัน', to: '/me/rounds', icon: IconHome },
    { label: 'PA1 ข้อตกลงในการพัฒนางาน', to: '/me/pa', icon: IconFileText },
    { label: 'ประเมินเลื่อนขั้นเงินเดือน', to: '/me/salary', icon: IconClipboardCheck },
    { label: 'บทสรุป PDF และการแชร์', to: '/me/summary', icon: IconReportAnalytics },
    { label: 'โปรไฟล์ของฉัน', to: '/me/profile', icon: IconUser },
  ],
  evaluator: [
    { label: 'ครูที่ต้องประเมิน', to: '/evaluate', icon: IconUsers },
    { label: 'ผลที่ยืนยันแล้ว', to: '/evaluate?status=confirmed', icon: IconCircleCheck },
  ],
  hr: [
    { label: 'รอบประเมินและติดตาม', to: '/hr/rounds', icon: IconCalendarStats },
    { label: 'สรุปคะแนนรวม', to: '/hr/summary', icon: IconChartBar },
    { label: 'คลังตัวชี้วัด', to: '/hr/indicators', icon: IconListDetails },
    { label: 'ค่าเริ่มต้นกรรมการ', to: '/hr/committee', icon: IconUsersGroup },
    { label: 'บัญชีผู้ใช้และรหัสผ่าน', to: '/hr/accounts', icon: IconKey },
  ],
  admin: [
    { label: 'ผู้ใช้และบทบาท', to: '/admin/users', icon: IconUserCog },
    { label: 'แก้ไขคะแนนและประวัติ', to: '/admin/score-edits', icon: IconPencilCog },
    { label: 'แผนกและระบบ', to: '/admin/org', icon: IconBuilding },
    {
      label: 'ดูข้อมูลงานบุคลากร (อ่านอย่างเดียว)',
      icon: IconEye,
      children: [
        { label: 'รอบและสถานะ', to: '/hr/rounds', icon: IconCalendarStats },
        { label: 'สรุปคะแนน', to: '/hr/summary', icon: IconChartBar },
        { label: 'ตัวชี้วัดตามวิทยฐานะ', to: '/hr/indicators', icon: IconListDetails },
        { label: 'ค่าเริ่มต้นกรรมการ', to: '/hr/committee', icon: IconUsersGroup },
      ],
    },
  ],
}

const BOTTOM = {
  teacher: [
    { label: 'หน้าแรก', to: '/me/rounds', icon: IconHome },
    { label: 'PA1', to: '/me/pa', icon: IconFileText },
    { label: 'เลื่อนขั้น', to: '/me/salary', icon: IconClipboardCheck },
    { label: 'บทสรุป', to: '/me/summary', icon: IconReportAnalytics },
  ],
}

export const navFor = (role) => NAV[role] || []
export const bottomNavFor = (role) => BOTTOM[role] || []
