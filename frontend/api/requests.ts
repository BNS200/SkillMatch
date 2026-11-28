// api/requests.ts
import { apiFetch } from './client'
import type { CreateRequestBody, RequestOut } from './types'

export const requestsApi = {
  list(mine = false): Promise<RequestOut[]> {
    return apiFetch(`/api/v1/requests${mine ? '?mine=true' : ''}`)
  },

  get(id: number): Promise<RequestOut> {
    return apiFetch(`/api/v1/requests/${id}`)
  },

  create(body: CreateRequestBody): Promise<RequestOut> {
    return apiFetch('/api/v1/requests', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },
}