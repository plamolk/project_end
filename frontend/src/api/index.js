// จุดเดียวที่หน้าจอใช้เรียกข้อมูล · เลือก mock หรือ http ตาม VITE_API_MODE
import { env } from '@/config/env'
import * as mAuth from './mock/auth'
import * as mAccount from './mock/account'
import * as mTeacher from './mock/teacher'
import * as mEvaluator from './mock/evaluator'
import * as mHr from './mock/hr'
import * as mAdmin from './mock/admin'
import * as mPublic from './mock/public'
import * as mNotifications from './mock/notifications'
import * as hAuth from './http/auth'
import * as hAccount from './http/account'
import * as hTeacher from './http/teacher'
import * as hEvaluator from './http/evaluator'
import * as hHr from './http/hr'
import * as hAdmin from './http/admin'
import * as hPublic from './http/public'
import * as hNotifications from './http/notifications'

// คัดลอกเป็น object ธรรมดา (module namespace แก้ไม่ได้) เพื่อให้เทสต์ spy การเรียกได้
const plain = (mods) => Object.fromEntries(Object.entries(mods).map(([k, m]) => [k, { ...m }]))
const mock = plain({ auth: mAuth, account: mAccount, teacher: mTeacher, evaluator: mEvaluator, hr: mHr, admin: mAdmin, publicApi: mPublic, notifications: mNotifications })
const http = plain({ auth: hAuth, account: hAccount, teacher: hTeacher, evaluator: hEvaluator, hr: hHr, admin: hAdmin, publicApi: hPublic, notifications: hNotifications })

const api = env.apiMode === 'http' ? http : mock

export default api
