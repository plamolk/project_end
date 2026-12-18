// ชุดตัวชี้วัด PA ตามวิทยฐานะ · ชื่อคัดลอกจาก README 3.1 ตรงตัว
import { INDICATOR_TEXTS, PENDING_TEXT } from './indicator-texts'
import { DEFAULT_GROUPS, groupIdOf } from '@/domain/groups'

export const WORKLOAD_TITLES = {
  '1.1': 'ชั่วโมงสอนตามตารางสอน',
  '1.2': 'งานส่งเสริมและสนับสนุนการจัดการเรียนรู้',
  '1.3': 'งานพัฒนาคุณภาพการจัดการศึกษาของสถานศึกษา',
  '1.4': 'งานตอบสนองนโยบายและจุดเน้น',
}

export const STANDARD_TITLES = {
  '1.1': 'สร้างและหรือพัฒนาหลักสูตร',
  '1.2': 'ออกแบบการจัดการเรียนรู้',
  '1.3': 'จัดกิจกรรมการเรียนรู้',
  '1.4': 'สร้างและหรือพัฒนาสื่อ นวัตกรรม เทคโนโลยีและแหล่งเรียนรู้',
  '1.5': 'วัดและประเมินผลการเรียนรู้',
  '1.6': 'ศึกษา วิเคราะห์ และสังเคราะห์ เพื่อแก้ปัญหาหรือพัฒนาการเรียนรู้',
  '1.7': 'จัดบรรยากาศที่ส่งเสริมและพัฒนาผู้เรียน',
  '1.8': 'อบรมและพัฒนาคุณลักษณะที่ดีของผู้เรียน',
  '2.1': 'จัดทำข้อมูลสารสนเทศของผู้เรียนและรายวิชา',
  '2.2': 'ดำเนินการตามระบบดูแลช่วยเหลือผู้เรียน',
  '2.3': 'ปฏิบัติงานวิชาการ และงานอื่น ๆ ของสถานศึกษา',
  '2.4': 'ประสานความร่วมมือกับผู้ปกครอง ภาคีเครือข่าย และหรือสถานประกอบการ',
  '3.1': 'พัฒนาตนเองอย่างเป็นระบบและต่อเนื่อง',
  '3.2': 'มีส่วนร่วมในการแลกเปลี่ยนเรียนรู้ทางวิชาชีพ',
  '3.3': 'นำความรู้ ความสามารถ ทักษะที่ได้จากการพัฒนาตนเองและวิชาชีพมาใช้',
}

export const CHALLENGE_TITLES = {
  method: 'วิธีการดำเนินการให้บรรลุผล',
  quantitative: 'ผลลัพธ์ที่คาดหวังเชิงปริมาณ',
  qualitative: 'ผลลัพธ์ที่คาดหวังเชิงคุณภาพ',
}

export { AREA_LABELS as AREA_TITLES } from '@/constants/labels'

// น้ำหนักประเด็นท้าทายตามแม่แบบ (วิธีดำเนินการ 20 · เชิงปริมาณ 10 · เชิงคุณภาพ 10)
export const CHALLENGE_WEIGHTS = Object.freeze({ method: 20, quantitative: 10, qualitative: 10 })
const ASSIGNED_TITLE = DEFAULT_GROUPS.find((g) => g.kind === 'assigned').name

export function buildIndicatorSet(standing) {
  const texts = INDICATOR_TEXTS[standing] || {}
  const make = (part, code, title, area = null, extra = {}) => ({
    id: `${standing}:${part}:${code}`,
    standing,
    part,
    area,
    code,
    title,
    description: '',
    suggestions: [],
    evidenceRequired: false,
    usedCount: 0,
    ...extra,
  })
  return [
    ...Object.entries(WORKLOAD_TITLES).map(([code, title]) => make('workload', code, title)),
    ...Object.entries(STANDARD_TITLES).map(([code, title]) =>
      make('standard', code, title, Number(code[0]), {
        description: texts[code]?.description || PENDING_TEXT,
        suggestions: texts[code]?.suggestions || [],
      }),
    ),
    ...Object.entries(CHALLENGE_TITLES).map(([code, title]) => make('challenge', code, title, null, { weight: CHALLENGE_WEIGHTS[code] })),
    make('assigned', '1', ASSIGNED_TITLE),
    ...C3_TEXTS.map((text, i) => make('conduct', String(i + 1), text, null, { order: i + 1 })),
  ].map((item) => (item.part === 'workload' ? item : { groupId: groupIdOf(standing, item.part), weight: 1, ...item }))
}

// องค์ 3 · 10 ข้อจากแม่แบบแบบประเมิน (ค่าตั้งต้นเหมือนกันทุกวิทยฐานะ)
export const C3_TEXTS = [
  'ยึดมั่นในสถาบันหลักของประเทศ อันได้แก่ ชาติ ศาสนา พระมหากษัตริย์ และการปกครองระบอบประชาธิปไตยอันมีพระมหากษัตริย์ทรงเป็นประมุข',
  'มีความซื่อสัตย์ สุจริต มีจิตสำนึกที่ดี มีความรับผิดชอบต่อหน้าที่และต่อผู้เกี่ยวข้อง ในฐานะข้าราชการครูและบุคลากรทางการศึกษา',
  'มีความกล้าคิด กล้าตัดสินใจ กล้าแสดงออก และกระทำในสิ่งที่ถูกต้อง ชอบธรรม',
  'มีจิตอาสา จิตสาธารณะ มุ่งประโยชน์ส่วนรวม โดยไม่คำนึงถึงประโยชน์ส่วนตนหรือพวกพ้อง',
  'มุ่งผลสัมฤทธิ์ของงาน มุ่งมั่นในการปฏิบัติงานอย่างเต็มกำลังความสามารถ โดยคำนึงถึงคุณภาพการศึกษาเป็นสำคัญ',
  'ปฏิบัติหน้าที่อย่างเป็นธรรมและไม่เลือกปฏิบัติ',
  'ดำรงตนเป็นแบบอย่างที่ดีและรักษาภาพลักษณ์ของข้าราชการครูและบุคลากรทางการศึกษา',
  'เคารพศักดิ์ศรีความเป็นมนุษย์ คำนึงถึงสิทธิเด็ก และยอมรับความแตกต่างของบุคคล',
  'ยึดถือและปฏิบัติตามจรรยาบรรณของวิชาชีพ',
  'มีวินัยและการรักษาวินัย',
]
