// ค่าตั้งต้นระหว่างรอคำตอบอาจารย์ (เอกสารออกแบบหัวข้อ 10) เปลี่ยนได้ที่ไฟล์นี้ที่เดียว
export const POLICY = Object.freeze({
  passwordLogin: true, // มติ 17 ธ.ค.: ชื่อผู้ใช้ + รหัสผ่าน + Google Authenticator ทุกบทบาท
  loginMaxAttempts: 5,
  loginLockMinutes: 15,
  passwordMinLength: 8,
  backupCodeCount: 10,
  finalScore: 'average_confirmed', // Q4, D12
  paDoneBy: 'teacher_submit', // Q11
  selfAssessBothRounds: true, // Q12
  twoDeadlines: true, // D1
  challengeFormula: 'share_of_max', // D3: (ผลรวม ÷ ผลรวมเต็ม) × 20
  mockTwoFactorCode: '123456',
  evidenceTypes: Object.freeze(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  maxEvidenceBytes: 52428800, // 50 MB
  maxEvidencePerUpload: 20,
  maxSignedFiles: 5,
  autosaveDelayMs: 1000,
  mockLatencyMs: Object.freeze([200, 400]),
})
