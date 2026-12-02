import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { api, extractApiError } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'

/**
 * Deletes a course after a confirm dialog. Authors delete their own courses,
 * admins any course. A course that was paid for is archived instead (the API
 * refuses with COURSE_HAS_PAID_ENROLLMENTS so the sales journal stays intact).
 */
export function useDeleteCourse(onDeleted?: () => void) {
  const { t } = useTranslation()
  const qc = useQueryClient()

  const mutation = useMutation({
    mutationFn: (id: string) => api.delete(API.courses.delete(id)),
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: ['courses'] })
      qc.removeQueries({ queryKey: ['course', id] })
      toast.success(t('studio.deleteSuccess'))
      onDeleted?.()
    },
    onError: (err) => {
      toast.error(
        extractApiError(err)?.message === 'COURSE_HAS_PAID_ENROLLMENTS'
          ? t('studio.deleteHasPayments')
          : t('studio.deleteFailed'),
      )
    },
  })

  const confirmAndDelete = (course: { id: string; title: string }) => {
    if (window.confirm(t('studio.deleteConfirm', { title: course.title }))) {
      mutation.mutate(course.id)
    }
  }

  return { confirmAndDelete, isDeleting: mutation.isPending }
}
