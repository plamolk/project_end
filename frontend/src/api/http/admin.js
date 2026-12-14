import { httpClient } from './client'

export const listUsers = (params) => httpClient.get('/admin/users', { params })
export const saveUser = (user) => (user.id ? httpClient.put(`/admin/users/${user.id}`, user) : httpClient.post('/admin/users', user))
export const disableUser = (id) => httpClient.post(`/admin/users/${id}/disable`)
export const enableUser = (id) => httpClient.post(`/admin/users/${id}/enable`)
export const previewImport = (file) => { const f = new FormData(); f.append('file', file); return httpClient.post('/admin/users/import/preview', f) }
export const confirmImport = (rows) => httpClient.post('/admin/users/import', { rows })
export const getScoreBoard = (roundId, teacherId) => httpClient.get('/admin/score-board', { params: { round: roundId, teacher: teacherId } })
export const previewScoreEdit = (body) => httpClient.post('/admin/score-edits/preview', body)
export const saveScoreEdit = (body) => httpClient.post('/admin/score-edits', body)
export const listScoreEdits = (params) => httpClient.get('/admin/score-edits', { params })
export const getOrg = () => httpClient.get('/admin/org')
export const saveDepartment = (dept) => (dept.id ? httpClient.put(`/admin/departments/${dept.id}`, dept) : httpClient.post('/admin/departments', dept))
export const saveLeadership = (position, userId) => httpClient.put(`/admin/leadership/${position}`, { userId })
export const runBackup = () => httpClient.post('/admin/backups')
export const restoreBackup = ({ source = 'latest', file = null } = {}) => {
  if (source !== 'file') return httpClient.post('/admin/backups/restore', { source })
  const f = new FormData()
  f.append('file', file)
  return httpClient.post('/admin/backups/restore', f)
}
export const listAudit = (params) => httpClient.get('/admin/audit', { params })
