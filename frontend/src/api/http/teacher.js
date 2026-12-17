import { httpClient } from './client'

export const getPa = (userId, fiscalYear) => httpClient.get(`/teacher/pa/${fiscalYear}`)
export const getDashboard = (userId) => httpClient.get('/teacher/dashboard')
export const savePa = (userId, fiscalYear, patch) => httpClient.patch(`/teacher/pa/${fiscalYear}`, patch)
export const submitPa = (userId, fiscalYear) => httpClient.post(`/teacher/pa/${fiscalYear}/submit`)
export const getSalary = (userId, roundId) => httpClient.get(roundId ? `/teacher/salary/${roundId}` : '/teacher/salary/current')
export const saveSalary = (evaluationId, patch) => httpClient.patch(`/teacher/salary-evaluations/${evaluationId}`, patch)
export const submitSalary = (evaluationId) => httpClient.post(`/teacher/salary-evaluations/${evaluationId}/submit`)
export const getSummary = (userId, roundId) => httpClient.get('/teacher/summary', { params: { round: roundId } })
export const updateShare = (userId, roundId, patch) => httpClient.patch(`/teacher/shares/${roundId}`, patch)
export const regenerateShare = (userId, roundId) => httpClient.post(`/teacher/shares/${roundId}/regenerate`)
export const getDocuments = (userId, { roundId, fiscalYear } = {}) => httpClient.get('/teacher/documents', { params: { round: roundId, year: fiscalYear } })
