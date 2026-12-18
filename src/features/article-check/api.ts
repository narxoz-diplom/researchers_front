import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type { ArticleReview, ArticleReviewPayload, ArticleReviewStatus } from './types'

/** Limits of the API (article-review.constants.ts). */
export const ARTICLE_REVIEW_MIN_CHARS = 1_500
export const ARTICLE_REVIEW_MAX_CHARS = 120_000

export const articleReviewApi = {
  status: () => api.get<ArticleReviewStatus>(API.articleReview.status).then((r) => r.data),
  review: (payload: ArticleReviewPayload) =>
    api.post<ArticleReview>(API.articleReview.review, payload).then((r) => r.data),
}

export const articleReviewKeys = {
  status: (userId: string) => ['article-review', 'status', userId] as const,
}
