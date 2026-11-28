// api/endpoints.ts
import { apiFetch } from './client'
import type {
  CreateRequestBody, ExchangeDetail, ExchangeOut, ProfileOut,
  RequestOut, SkillOut,
} from './types'

export const skillsApi = {
  list: (): Promise<SkillOut[]> => apiFetch('/skills'),
}

export const profileApi = {
  me: (): Promise<ProfileOut> => apiFetch('/users/me'),

  putSkills: (knows: number[], learns: number[]): Promise<ProfileOut> =>
    apiFetch('/users/me/skills', {
      method: 'PUT',
      body: JSON.stringify({ knows, learns }),
    }),
}

export const requestsApi = {
  list: (mine = false): Promise<RequestOut[]> =>
    apiFetch(`/requests${mine ? '?mine=true' : ''}`),

  get: (id: number): Promise<RequestOut> => apiFetch(`/requests/${id}`),

  create: (body: CreateRequestBody): Promise<RequestOut> =>
    apiFetch('/requests', { method: 'POST', body: JSON.stringify(body) }),
}

export const exchangesApi = {
  // откликнуться на запрос
  create: (requestId: number): Promise<ExchangeOut> =>
    apiFetch(`/requests/${requestId}/exchanges`, { method: 'POST' }),

  // отклики на мой запрос (только автор)
  listForRequest: (requestId: number): Promise<ExchangeOut[]> =>
    apiFetch(`/requests/${requestId}/exchanges`),

  // мои обмены (я откликнувшийся или автор)
  listMine: (): Promise<ExchangeDetail[]> => apiFetch('/exchanges'),

  get: (id: number): Promise<ExchangeDetail> => apiFetch(`/exchanges/${id}`),

  // принять (единственный поддерживаемый переход)
  accept: (id: number): Promise<ExchangeOut> =>
    apiFetch(`/exchanges/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'ACCEPTED' }),
    }),
}