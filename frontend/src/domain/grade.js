// ระดับผลรวม (README 3.2) ตัดจากคะแนนรวมที่ปัดแล้ว
export const GRADES = Object.freeze([
  { key: 'excellent', label: 'ดีเด่น', min: 90 },
  { key: 'very_good', label: 'ดีมาก', min: 80 },
  { key: 'good', label: 'ดี', min: 70 },
  { key: 'fair', label: 'พอใช้', min: 60 },
  { key: 'improve', label: 'ต้องปรับปรุง', min: -Infinity },
])

export function gradeOf(total) {
  return GRADES.find((g) => total >= g.min)
}
