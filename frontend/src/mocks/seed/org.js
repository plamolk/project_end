// แผนกสมมติสายพาณิชยกรรม + ค่าเริ่มต้นกรรมการ (ชื่อสมมติทั้งหมด)
export const DEPARTMENTS = [
  { id: 'd-acc', name: 'การบัญชี', headUserId: 'u-t04' },
  { id: 'd-mkt', name: 'การตลาด', headUserId: 'u-t20' },
  { id: 'd-it', name: 'เทคโนโลยีสารสนเทศ', headUserId: 'u-t05' },
  { id: 'd-bit', name: 'เทคโนโลยีธุรกิจดิจิทัล', headUserId: 'u-t18' },
  { id: 'd-off', name: 'การจัดการสำนักงาน', headUserId: 'u-t10' },
  { id: 'd-log', name: 'การจัดการโลจิสติกส์', headUserId: null },
  { id: 'd-tour', name: 'การท่องเที่ยว', headUserId: 'u-t14' },
  { id: 'd-hotel', name: 'การโรงแรม', headUserId: 'u-t15' },
  { id: 'd-fin', name: 'การเงินการธนาคาร', headUserId: 'u-t13' },
  { id: 'd-lang', name: 'ภาษาต่างประเทศ', headUserId: 'u-t16' },
  { id: 'd-gen', name: 'สามัญสัมพันธ์', headUserId: 'u-t17' },
]

// ค่าเริ่มต้นกรรมการของงานบุคลากร (README 6.6): ผู้อำนวยการ = ประธานเริ่มต้น + ผู้เห็นชอบ PA1
export const COMMITTEE_DEFAULTS = [{ id: 'default', directorId: 'u-dir' }]
