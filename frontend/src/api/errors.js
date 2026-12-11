// ข้อผิดพลาดจากชั้น api · code ใช้ตัดสินการแสดงผล message เป็นภาษาไทยพร้อมแสดง
export class ApiError extends Error {
  /** @param {'NOT_FOUND'|'FORBIDDEN'|'VALIDATION'|'CONFLICT'|'NETWORK'} code */
  constructor(code, message = 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง', details = undefined) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.details = details
  }
}
