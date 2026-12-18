// PA1 สมมติ · ข้อความที่ครูกรอกเป็นตัวอย่างสมมติทั้งหมด
import { buildIndicatorSet } from './indicators'
import { buildDefaultGroups } from '@/domain/groups'
import { semestersOf } from './rounds'
import { ev, nextId } from './util'

const SAMPLE = {
  '1.1': { tasks: 'ปรับปรุงแผนรายวิชาตัวอย่างให้สอดคล้องกับหลักสูตร ปวช. และความต้องการของสถานประกอบการ', outcomes: 'ผู้เรียนมีความรู้และสมรรถนะตามหลักสูตร นำไปใช้ปฏิบัติงานจริงได้', indicatorText: 'ผู้เรียนร้อยละ 70 มีผลสัมฤทธิ์ผ่านเกณฑ์ที่สถานศึกษากำหนด', ev: ['ประชุมปรับหลักสูตร', 'แผนรายวิชา.pdf', 'เกียรติบัตร'] },
  '1.2': { tasks: 'ออกแบบแผนการจัดการเรียนรู้แบบเน้นปฏิบัติ ใช้กรณีศึกษาจากธุรกิจจริง', outcomes: 'ผู้เรียนลงมือปฏิบัติและอธิบายขั้นตอนงานได้ด้วยตนเอง', indicatorText: 'ผู้เรียนร้อยละ 70 มีความรู้ ทักษะ ตามจุดประสงค์', ev: ['แผนการสอน.pdf', 'ใบงาน', 'ภาพกิจกรรม'] },
  '1.3': { tasks: 'จัดกิจกรรมการเรียนรู้แบบโครงงานกลุ่ม นำเสนอผลงานต่อชั้นเรียน', outcomes: 'ผู้เรียนทำงานร่วมกันเป็นทีมและสื่อสารผลงานได้', indicatorText: 'ผู้เรียนร้อยละ 70 มีสมรรถนะสำคัญผ่านเกณฑ์', ev: ['ภาพการนำเสนอ', 'ผลงานผู้เรียน', 'แบบประเมินกลุ่ม', 'คลิปกิจกรรม', 'ใบงาน'] },
  '1.4': { tasks: 'สร้างแหล่งเรียนรู้ออนไลน์ประจำรายวิชาตัวอย่าง', outcomes: 'ผู้เรียนทบทวนบทเรียนได้ด้วยตนเองนอกเวลาเรียน', indicatorText: 'ผู้เรียนร้อยละ 70 ใช้แหล่งเรียนรู้และผ่านเกณฑ์', ev: ['หน้าเว็บบทเรียน', 'สถิติการเข้าใช้', 'ผลสอบหลังเรียน'] },
  '1.5': { tasks: 'วัดผลด้วยแบบทดสอบ ชิ้นงาน และการสังเกตพฤติกรรม', outcomes: 'ผู้เรียนรู้จุดที่ต้องพัฒนาและปรับปรุงงานของตนได้', indicatorText: 'ผู้เรียนร้อยละ 70 มีผลการประเมินผ่านเกณฑ์', ev: ['แบบทดสอบ.pdf', 'เกณฑ์การให้คะแนน'] },
  '1.6': { tasks: 'วิเคราะห์ผลสัมฤทธิ์รายวิชา แล้ววางแผนสอนซ่อมเสริมกลุ่มที่ยังไม่ผ่าน', outcomes: 'ผู้เรียนกลุ่มเสี่ยงมีผลการเรียนดีขึ้น', indicatorText: 'ผู้เรียนกลุ่มเสี่ยงร้อยละ 70 ผ่านเกณฑ์หลังสอนซ่อมเสริม', ev: ['รายงานวิเคราะห์ผล.pdf'] },
  '1.7': { tasks: 'จัดมุมเรียนรู้และข้อตกลงร่วมกันในชั้นเรียน', outcomes: 'ผู้เรียนมีวินัยและกล้าแสดงความคิดเห็น', indicatorText: 'ผู้เรียนร้อยละ 80 เข้าเรียนตรงเวลาและส่งงานครบ', ev: ['ภาพมุมเรียนรู้', 'ข้อตกลงชั้นเรียน'] },
  '1.8': { tasks: 'อบรมคุณธรรมก่อนเรียนทุกคาบ และติดตามพฤติกรรมรายบุคคล', outcomes: 'ผู้เรียนมีความรับผิดชอบและซื่อสัตย์', indicatorText: 'ผู้เรียนร้อยละ 80 ผ่านการประเมินคุณลักษณะอันพึงประสงค์', ev: ['บันทึกการอบรม'] },
  '2.1': { tasks: 'จัดทำข้อมูลผู้เรียนรายบุคคลและข้อมูลรายวิชาในระบบของวิทยาลัย', outcomes: 'ครูและผู้ปกครองติดตามผู้เรียนได้ทันเวลา', indicatorText: 'ข้อมูลผู้เรียนครบถ้วนและเป็นปัจจุบันร้อยละ 100', ev: ['ภาพหน้าจอระบบข้อมูล'] },
  '2.2': { tasks: 'เยี่ยมบ้านและคัดกรองผู้เรียนตามระบบดูแลช่วยเหลือ', outcomes: 'ผู้เรียนกลุ่มเสี่ยงได้รับการช่วยเหลือ', indicatorText: 'ผู้เรียนกลุ่มเสี่ยงได้รับการช่วยเหลือร้อยละ 100', ev: ['แบบคัดกรอง', 'ภาพเยี่ยมบ้าน'] },
  '2.3': { tasks: 'ร่วมงานศูนย์ข้อมูลสารสนเทศของวิทยาลัย', outcomes: 'วิทยาลัยมีข้อมูลสำหรับวางแผนการจัดการศึกษา', indicatorText: 'งานที่รับผิดชอบสำเร็จตามกำหนดร้อยละ 100', ev: ['คำสั่งแต่งตั้ง.pdf'] },
  '2.4': { tasks: 'ประสานสถานประกอบการรับผู้เรียนฝึกประสบการณ์วิชาชีพ', outcomes: 'ผู้เรียนได้ฝึกงานตรงสาขา', indicatorText: 'ผู้เรียนร้อยละ 90 ได้สถานที่ฝึกงานตรงสาขา', ev: ['บันทึกความร่วมมือ.pdf'] },
  '3.1': { tasks: 'อบรมเทคโนโลยีดิจิทัลเพื่อการจัดการเรียนรู้ และทักษะภาษาอังกฤษเพื่อการสื่อสาร', outcomes: 'นำความรู้มาออกแบบสื่อการสอนรูปแบบใหม่', indicatorText: 'เข้ารับการพัฒนาไม่น้อยกว่า 20 ชั่วโมงต่อปี', ev: ['เกียรติบัตรอบรม', 'วุฒิบัตร.pdf'] },
  '3.2': { tasks: 'ร่วมชุมชนการเรียนรู้ทางวิชาชีพ (PLC) ของแผนก', outcomes: 'ได้แนวทางแก้ปัญหาการสอนร่วมกับเพื่อนครู', indicatorText: 'เข้าร่วม PLC ไม่น้อยกว่า 10 ครั้งต่อภาคเรียน', ev: ['บันทึก PLC'] },
  '3.3': { tasks: 'นำความรู้จากการอบรมมาปรับใช้ในรายวิชาที่สอน', outcomes: 'กิจกรรมการเรียนรู้น่าสนใจและผู้เรียนมีส่วนร่วมมากขึ้น', indicatorText: 'ผู้เรียนร้อยละ 70 พึงพอใจต่อการจัดการเรียนรู้', ev: ['แบบสำรวจความพึงพอใจ'] },
}

const WORKLOAD = {
  '1.1': [
    { title: 'วิชาตัวอย่าง: การเขียนโปรแกรมเว็บ', detail: 'ปวช.2/1', hours: 8 },
    { title: 'วิชาตัวอย่าง: ระบบฐานข้อมูลเบื้องต้น', detail: 'ปวช.2/2', hours: 10 },
  ],
  '1.2': [{ title: 'ครูที่ปรึกษา / โฮมรูม', detail: 'ปวช.2/1', hours: 2 }],
  '1.3': [{ title: 'งานศูนย์ข้อมูลสารสนเทศ', detail: 'ฝ่ายแผนงาน', hours: 2 }],
  '1.4': [{ title: 'โครงการตัวอย่างตามนโยบาย', detail: '—', hours: 1 }],
}

const CHALLENGE = {
  title: 'การพัฒนาทักษะการแก้ปัญหาของผู้เรียนด้วยการเรียนรู้แบบโครงงาน',
  problem: 'ผู้เรียนบางส่วนยังวิเคราะห์โจทย์และแก้ปัญหาในงานจริงได้ไม่ดี ทำให้ผลสัมฤทธิ์รายวิชาต่ำกว่าเป้าหมาย',
  method: 'จัดการเรียนรู้แบบโครงงานโดยใช้โจทย์จากสถานประกอบการ แบ่งกลุ่มทำงาน มีการสะท้อนผลทุกสัปดาห์',
  expectedQuantitative: 'ผู้เรียนร้อยละ 70 มีผลการประเมินทักษะการแก้ปัญหาผ่านเกณฑ์',
  expectedQualitative: 'ผู้เรียนวิเคราะห์ปัญหาอย่างเป็นขั้นตอนและทำงานร่วมกับผู้อื่นได้ดีขึ้น',
}

const WORKLOAD_ORDER = ['1.1', '1.2', '1.3', '1.4']
const STANDARD_ORDER = ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '3.3']

/**
 * สร้าง PA1 สมมติ
 * @param {{ userId, fiscalYear, standing, status?, submittedAt?, workload?: string[], standards?: string[], challenge?: 'none'|'method'|'full', actualResult?: boolean, date: string, extraEntries?: string[] }} o
 */
export function buildPa(o) {
  const indicators = buildIndicatorSet(o.standing)
  const [sem1] = semestersOf(o.fiscalYear)
  const workloadCodes = o.workload ?? WORKLOAD_ORDER
  const standardCodes = o.standards ?? STANDARD_ORDER
  const workload = []
  for (const code of workloadCodes) {
    for (const row of WORKLOAD[code]) workload.push({ id: nextId('wl'), semester: sem1, categoryCode: code, ...row })
  }
  const entries = []
  const addEntry = (code, variant = 0) => {
    const sample = SAMPLE[code]
    const indicator = indicators.find((i) => i.part === 'standard' && i.code === code)
    entries.push({
      id: nextId('pe'),
      indicatorId: indicator.id,
      tasks: variant ? `${sample.tasks} (ภาคเรียนที่ 2)` : sample.tasks,
      outcomes: sample.outcomes,
      indicatorText: sample.indicatorText,
      evidence: sample.ev.slice(0, variant ? 1 : sample.ev.length).map((name) =>
        ev(name, o.date, { mime: name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg' }),
      ),
    })
  }
  for (const code of standardCodes) addEntry(code)
  for (const code of o.extraEntries ?? []) addEntry(code, 1)

  const mode = o.challenge ?? 'full'
  const challenge = {
    title: mode === 'none' ? '' : CHALLENGE.title,
    problem: mode === 'none' ? '' : CHALLENGE.problem,
    method: mode === 'none' ? '' : CHALLENGE.method,
    expectedQuantitative: mode === 'full' ? CHALLENGE.expectedQuantitative : '',
    expectedQualitative: mode === 'full' ? CHALLENGE.expectedQualitative : '',
    actualResult: o.actualResult ? 'ผู้เรียนร้อยละ 76 ผ่านเกณฑ์การประเมินทักษะการแก้ปัญหา และทำงานกลุ่มได้ดีขึ้น' : '',
    evidence: mode === 'none' ? [] : [ev('แผนโครงงาน.pdf', o.date, { mime: 'application/pdf' })],
  }

  return {
    id: `pa-${o.userId}-${o.fiscalYear}`,
    userId: o.userId,
    fiscalYear: o.fiscalYear,
    standing: o.standing,
    groups: buildDefaultGroups(o.standing),
    indicators,
    teachingType: 'vocational',
    status: o.status ?? 'draft',
    // ผู้เห็นชอบ PA1 = ผู้อำนวยการ ณ วันส่ง (README 6.6 · ค่าเริ่มต้นกรรมการ)
    ...(o.status === 'submitted' ? { approverName: 'ผู้อำนวยการสมมติ' } : {}),
    submittedAt: o.submittedAt ?? null,
    workload,
    workloadEvidence: { [sem1]: workloadCodes.length ? [ev('ตารางสอน.pdf', o.date, { mime: 'application/pdf' })] : [] },
    entries,
    challenge,
    signedFiles: o.signed ? [ev('PA1-ลงนามแล้ว.pdf', o.date, { mime: 'application/pdf' })] : [],
  }
}

export const STANDARD_CODES_ORDER = STANDARD_ORDER
