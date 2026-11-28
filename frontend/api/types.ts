export type UserBrief = {
  id: number
  name: string
  avatarUrl: string | null
}

export type SkillOut = {
  id: number
  name: string
}

export type RequestStatus = 'published' | 'pending' | 'closed' | string

export type RequestOut = {
  id: number
  authorId: number
  author: UserBrief
  description: string
  status: RequestStatus
  skills: SkillOut[]
  createdAt: string // ISO-8601 из datetime
}

export type CreateRequestBody = {
  description: string
  skillIds: number[]
}