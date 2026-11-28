export type SkillOut = { id: number; name: string }

export type UserBrief = { id: number; name: string }

export type RequestStatus = 'OPEN' | 'CLOSED'

export type RequestOut = {
  id: number
  authorId: number
  author: UserBrief
  description: string
  status: RequestStatus
  skills: SkillOut[]
  createdAt: string
}

export type CreateRequestBody = {
  description: string
  skillIds: number[]
}

export type ExchangeStatus = 'PENDING' | 'ACCEPTED'

export type ExchangeOut = {
  id: number
  requestId: number
  responderId: number
  responder: UserBrief
  responderSkills: SkillOut[]
  status: ExchangeStatus
  completionConfirmed: boolean
  createdAt: string
}

export type ExchangeDetail = ExchangeOut & {
  request: RequestOut
}

export type ProfileOut = {
  id: number
  name: string
  email: string
  telegram: string
  completedCount: number
  skills: {
    knows: SkillOut[]
    learns: SkillOut[]
  }
}