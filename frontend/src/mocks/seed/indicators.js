// ชุดตัวชี้วัด PA ตามวิทยฐานะ · ชื่อคัดลอกจาก README 3.1 ตรงตัว
import { INDICATOR_TEXTS, PENDING_TEXT } from './indicator-texts'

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
    scale: 4,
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
    ...Object.entries(CHALLENGE_TITLES).map(([code, title]) => make('challenge', code, title)),
  ]
}

export const C3_ITEMS = [
  { id: 'c3-1', order: 1, text: 'ยึดมั่นในสถาบันหลักของประเทศ อันได้แก่ ชาติ ศาสนา พระมหากษัตริย์ และการปกครองระบอบประชาธิปไตยอันมีพระมหากษัตริย์ทรงเป็นประมุข', isPlaceholder: false },
  ...Array.from({ length: 9 }, (_, i) => ({ id: `c3-${i + 2}`, order: i + 2, text: PENDING_TEXT, isPlaceholder: true })),
]
