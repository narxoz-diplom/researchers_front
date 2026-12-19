import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FlaskConical } from 'lucide-react'
import { dataLabApi, dataLabKeys } from '../api'
import { LAB, useLabText } from '../useLabText'
import { PlanPanel } from './PlanPanel'

/** The lab's plan and limits in the profile. Left out when the lab does not answer. */
export function LabPlanCard({ userId }: { userId: string }) {
  const { t } = useLabText()
  const { data } = useQuery({ queryKey: dataLabKeys.status(userId), queryFn: dataLabApi.status })
  if (!data) return null

  return (
    <div className="mt-6 flex max-w-xl flex-col gap-3">
      <Link
        to="/research-services/data-lab"
        className="inline-flex w-fit items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <FlaskConical className="h-4 w-4" />
        {t(`${LAB}.plan.open`)}
      </Link>
      <PlanPanel status={data} userId={userId} />
    </div>
  )
}
