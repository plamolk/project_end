/**
 * รูปแบบข้อมูลกลาง (สัญญาชั่วคราวระหว่าง frontend กับ backend · แผนงาน "รูปแบบข้อมูลกลาง")
 *
 * @typedef {'none'|'professional'|'senior_professional'|'expert'|'senior_expert'} Standing
 * @typedef {'admin'|'hr'|'teacher'|'evaluator'} Role
 * @typedef {'director'|'deputy_academic'|'deputy_planning'|'deputy_resources'|'deputy_student_affairs'|'department_head'} Position
 *
 * @typedef {Object} User
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {'internal'|'external'} type
 * @property {Role[]} roles
 * @property {string|null} departmentId
 * @property {Standing|null} standing
 * @property {string} phone
 * @property {string} avatarUrl
 * @property {string} signatureUrl
 * @property {'active'|'never_logged_in'|'disabled'} status
 * @property {string|null} org   หน่วยงานต้นสังกัด (บุคคลภายนอก)
 *
 * @typedef {Object} Department
 * @property {string} id
 * @property {string} name
 * @property {string|null} headUserId
 *
 * @typedef {Object} Leadership
 * @property {Position} position
 * @property {string|null} userId
 *
 * @typedef {Object} Round
 * @property {string} id                 เช่น '2570-1'
 * @property {number} fiscalYear
 * @property {1|2} number
 * @property {string} startDate
 * @property {string} endDate
 * @property {string} teacherDeadline
 * @property {string} evaluatorDeadline
 * @property {'draft'|'open'|'closed'} status
 * @property {Standing[]} standings
 *
 * @typedef {Object} Indicator
 * @property {string} id                 `${standing}:${part}:${code}`
 * @property {Standing} standing
 * @property {'workload'|'standard'|'challenge'|'assigned'|'conduct'} part
 * @property {1|2|3|null} area
 * @property {string} code               '1.1'.. / 'method'|'quantitative'|'qualitative'
 * @property {string} title
 * @property {string} description
 * @property {string[]} suggestions
 * @property {string} [groupId]          หมวดของข้อ (ไม่มีสำหรับภาระงาน) `${standing}:g:${kind}`
 * @property {number} [weight]           น้ำหนักของข้อในหมวด (> 0)
 * @property {number} [order]            ลำดับของข้อองค์ 3
 * @property {boolean} evidenceRequired
 * @property {number} usedCount
 *
 * @typedef {Object} IndicatorGroup
 * @property {string} id                 `${standing}:g:${kind}`
 * @property {Standing} standing
 * @property {1|2|3} component
 * @property {'standard'|'challenge'|'assigned'|'conduct'} kind
 * @property {string} name
 * @property {'scale4'|'scale5'|'yes_no'} type
 * @property {number} fullScore          ทุกหมวดของวิทยฐานะรวมกันได้ 100
 * @property {number} order
 *
 * @typedef {Object} Evidence
 * @property {string} id
 * @property {'file'|'link'} kind
 * @property {string} name
 * @property {string} url
 * @property {string} mime
 * @property {number} size
 * @property {string} caption
 * @property {string} addedAt
 *
 * @typedef {Object} WorkloadRow
 * @property {string} id
 * @property {string} semester           เช่น '2/2569'
 * @property {'1.1'|'1.2'|'1.3'|'1.4'} categoryCode
 * @property {string} title
 * @property {string} detail
 * @property {number} hours
 *
 * @typedef {Object} PaEntry
 * @property {string} id
 * @property {string} indicatorId
 * @property {string} tasks
 * @property {string} outcomes
 * @property {string} indicatorText
 * @property {Evidence[]} evidence
 *
 * @typedef {Object} Challenge
 * @property {string} title
 * @property {string} problem
 * @property {string} method
 * @property {string} expectedQuantitative
 * @property {string} expectedQualitative
 * @property {string} actualResult
 * @property {Evidence[]} evidence
 *
 * @typedef {Object} PaAgreement
 * @property {string} id
 * @property {string} userId
 * @property {number} fiscalYear
 * @property {Standing} standing
 * @property {Indicator[]} indicators    สำเนา ณ วันเริ่ม
 * @property {'vocational'|'general'} teachingType
 * @property {'draft'|'submitted'} status
 * @property {string|null} submittedAt
 * @property {WorkloadRow[]} workload
 * @property {Object<string, Evidence[]>} workloadEvidence
 * @property {PaEntry[]} entries
 * @property {Challenge} challenge
 * @property {Evidence[]} signedFiles
 *
 * @typedef {Object} C3Item
 * @property {string} id                 'c3-1'..'c3-10'
 * @property {number} order
 * @property {string} text
 * @property {boolean} isPlaceholder
 *
 * @typedef {Object} SalaryEvaluation
 * @property {string} id
 * @property {string} userId
 * @property {string} roundId
 * @property {string} paId
 * @property {'draft'|'submitted'|'locked'|'completed'} status
 * @property {string|null} submittedAt
 * @property {{ c1: Object<string,{level:number|null,note:string}>, c2: {level:number|null,tasks:Array}, c3: Object<string,{level:number|null,description:string,evidence:Evidence[]}> }} self
 *
 * @typedef {Object} Assignment
 * @property {string} id
 * @property {string} evaluationId
 * @property {string} evaluatorId
 * @property {Position|'external'|'added'} capacity
 * @property {'pending'|'draft'|'confirmed'} status
 * @property {{ c1: Object<string,{level:number|null,comment:string}>, c2: {level:number|null,comment:string}, c3: Object<string,{level:number|null,comment:string}> }} scores
 * @property {string} summaryComment
 * @property {string} signatureUrl
 * @property {string|null} confirmedAt
 *
 * @typedef {Object} ComponentScores
 * @property {number} c1Part1
 * @property {number} c1Part2
 * @property {number} c1
 * @property {number} c2
 * @property {number} c3
 * @property {number} total
 */
export {}
