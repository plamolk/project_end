import { httpClient } from './client'

export const getQueue = (userId, roundId) => httpClient.get('/evaluator/queue', { params: { round: roundId } })
export const getCase = (userId, assignmentId) => httpClient.get(`/evaluator/cases/${assignmentId}`)
export const saveScores = (assignmentId, patch) => httpClient.patch(`/evaluator/cases/${assignmentId}`, patch)
export const confirm = (assignmentId, body) => httpClient.post(`/evaluator/cases/${assignmentId}/confirm`, body)
