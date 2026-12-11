// แผนกสมมติสายพาณิชยกรรม + ผู้บริหาร (ชื่อสมมติทั้งหมด)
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

export const LEADERSHIP = [
  { id: 'director', position: 'director', userId: 'u-dir' },
  { id: 'deputy_academic', position: 'deputy_academic', userId: 'u-dep1' },
  { id: 'deputy_planning', position: 'deputy_planning', userId: 'u-dep2' },
  { id: 'deputy_resources', position: 'deputy_resources', userId: 'u-dep3' },
  { id: 'deputy_student_affairs', position: 'deputy_student_affairs', userId: 'u-dep4' },
]
