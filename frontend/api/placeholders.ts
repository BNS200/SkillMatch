import type { RequestOut, UserBrief } from './types'

export type Candidate = { id: number; user: UserBrief; skill: string }
export type Exchange = { id: number; peer: UserBrief; mySkill: string; theirSkill: string }
export type Me = UserBrief & { skills: string[] }

export const placeholdersApi = {
  // TODO: GET /api/v1/requests/{id}/responses
  async listCandidates(_requestId: number): Promise<Candidate[]> {
    return []
  },

  // TODO: POST /api/v1/requests/{id}/respond  (откликнуться)
  async respond(_requestId: number, _message: string): Promise<void> {
    // временно эмулируем успех
  },

  // TODO: POST /api/v1/responses/{id}/accept | /decline
  async acceptResponse(_responseId: number): Promise<void> {},
  async declineResponse(_responseId: number): Promise<void> {},

  // TODO: GET /api/v1/exchanges
  async listExchanges(): Promise<Exchange[]> {
    return []
  },

  // TODO: GET /api/v1/me
  async getMe(): Promise<Me> {
    return { id: 0, name: 'Алексей К.', avatarUrl: null, skills: [] }
  },
}