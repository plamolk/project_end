export const STANDING_LABELS = Object.freeze({
  none: 'ครู (ยังไม่มีวิทยฐานะ)',
  professional: 'ครูชำนาญการ',
  senior_professional: 'ครูชำนาญการพิเศษ',
  expert: 'ครูเชี่ยวชาญ',
  senior_expert: 'ครูเชี่ยวชาญพิเศษ',
})

export const STANDING_SHORT = Object.freeze({
  none: 'ครู',
  professional: 'ชำนาญการ',
  senior_professional: 'ชำนาญการพิเศษ',
  expert: 'เชี่ยวชาญ',
  senior_expert: 'เชี่ยวชาญพิเศษ',
})

export const STANDING_ORDER = Object.freeze(['none', 'professional', 'senior_professional', 'expert', 'senior_expert'])

export const ROLE_LABELS = Object.freeze({
  admin: 'แอดมิน',
  hr: 'งานบุคลากร',
  teacher: 'ครู',
  evaluator: 'ผู้ประเมิน',
})

export const ROLE_DESCRIPTIONS = Object.freeze({
  admin: 'เพิ่มบุคลากร ดูข้อมูลทั้งหมด แก้คะแนน',
  hr: 'ตัวชี้วัด เปิดรอบ เลือกผู้ประเมิน สรุปผล',
  teacher: 'PA1 และแบบประเมินเลื่อนขั้น',
  evaluator: 'ให้คะแนนครูที่ได้รับมอบหมาย',
})

export const POSITION_LABELS = Object.freeze({
  director: 'ผู้อำนวยการ',
  deputy_academic: 'รองผู้อำนวยการฝ่ายวิชาการ',
  deputy_planning: 'รองผู้อำนวยการฝ่ายแผนงานและความร่วมมือ',
  deputy_resources: 'รองผู้อำนวยการฝ่ายบริหารทรัพยากร',
  deputy_student_affairs: 'รองผู้อำนวยการฝ่ายพัฒนากิจการนักเรียนนักศึกษา',
  department_head: 'หัวหน้าแผนก',
})

export const LEADERSHIP_POSITIONS = Object.freeze(['director', 'deputy_academic', 'deputy_planning', 'deputy_resources', 'deputy_student_affairs'])

export const CAPACITY_LABELS = Object.freeze({
  ...POSITION_LABELS,
  external: 'ผู้ประเมินภายนอก',
  added: 'ผู้ประเมินที่งานบุคลากรเพิ่ม',
})

export const STATUS_LABELS = Object.freeze({
  pa: { draft: 'กำลังกรอก', submitted: 'ส่งแล้ว' },
  salary: { not_open: 'ยังไม่เปิด', draft: 'กำลังประเมินตนเอง', submitted: 'ส่งแล้ว', locked: 'ล็อกแล้ว', completed: 'ประเมินครบ' },
  assignment: { pending: 'ยังไม่ประเมิน', draft: 'บันทึกร่าง', confirmed: 'ยืนยันแล้ว' },
  round: { draft: 'ร่าง', open: 'เปิดอยู่', closed: 'ปิดแล้ว' },
  account: { active: 'ใช้งาน', never_logged_in: 'ยังไม่เคยเข้า', disabled: 'ปิดแล้ว' },
})

export const USER_TYPE_LABELS = Object.freeze({ internal: 'บุคลากรในวิทยาลัย', external: 'บุคคลภายนอก' })

export const TEACHING_TYPE_LABELS = Object.freeze({ vocational: 'สายวิชาชีพ', general: 'สายสามัญ' })

/** ด้านของตัวชี้วัดใน PA1 (README 3.1) */
export const AREA_LABELS = Object.freeze({
  1: 'ด้านที่ 1 การจัดการเรียนรู้',
  2: 'ด้านที่ 2 การส่งเสริมและสนับสนุนการจัดการเรียนรู้',
  3: 'ด้านที่ 3 การพัฒนาตนเองและวิชาชีพ',
})

/** องค์ประกอบของแบบประเมินเลื่อนขั้น (README 3.2) */
export const COMPONENT_LABELS = Object.freeze({
  c1: 'ประสิทธิภาพและประสิทธิผลการปฏิบัติงานตามมาตรฐานตำแหน่ง',
  c2: 'การมีส่วนร่วมในการพัฒนาการศึกษา',
  c3: 'การปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ',
})

export const COLLEGE_NAME = 'วิทยาลัยพณิชยการบางนา'
export const SYSTEM_NAME = 'ระบบประเมินบุคลากร'
export const LOGO_ALT = 'ตราสำนักงานคณะกรรมการการอาชีวศึกษา'
