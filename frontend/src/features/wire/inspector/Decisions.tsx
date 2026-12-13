import { SectionLabel } from '@/components/ui/SectionLabel'
import { count, score } from '@/lib/format'
import { useRoutingConfig } from '@/lib/routing'
import type { DecisionOut } from '@/lib/types'

import {
  CompanyCell,
  DecisionStatusTag,
  JudgeScore,
  ReasonText,
  RetrievalScore,
  StageText,
} from './DecisionCells'
import { isRejected } from './decision'

const th = 'label-mono py-2 pr-4 text-left font-normal align-bottom'

function DecisionTable({ decisions }: { decisions: DecisionOut[] }) {
  return (
    <table className="hidden w-full table-fixed border-collapse @3xl:table">
      <caption className="sr-only">Every candidate the funnel considered, notified agents first</caption>
      <colgroup>
        <col className="w-[22%]" />
        <col className="w-[13%]" />
        <col className="w-[15%]" />
        <col className="w-[15%]" />
        <col className="w-[12%]" />
        <col />
      </colgroup>
      <thead className="border-b border-rule-strong">
        <tr>
          <th scope="col" className={th}>Company</th>
          <th scope="col" className={th}>Stage reached</th>
          <th scope="col" className={th}>Retrieval</th>
          <th scope="col" className={th}>Judge</th>
          <th scope="col" className={th}>Status</th>
          <th scope="col" className={th}>Reason</th>
        </tr>
      </thead>
      <tbody>
        {decisions.map((d) => (
          <tr
            key={d.id}
            data-rejected={isRejected(d)}
            className="group border-b border-rule align-top data-[rejected=true]:text-muted"
          >
            <td className="py-3 pr-4">
              <CompanyCell d={d} />
            </td>
            <td className="py-3 pr-4">
              <StageText d={d} />
            </td>
            <td className="py-3 pr-4">
              <RetrievalScore d={d} />
            </td>
            <td className="py-3 pr-4 pt-[18px]">
              <JudgeScore d={d} />
            </td>
            <td className="py-3 pr-4">
              <DecisionStatusTag d={d} />
            </td>
            <td className="py-3">
              <ReasonText d={d} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function DecisionStack({ decisions }: { decisions: DecisionOut[] }) {
  return (
    <ol className="@3xl:hidden">
      {decisions.map((d) => (
        <li key={d.id} data-rejected={isRejected(d)} className="group border-b border-rule py-3.5">
          <div className="flex items-start justify-between gap-3">
            <CompanyCell d={d} />
            <DecisionStatusTag d={d} />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2">
            <div>
              <dt className="label-mono mb-1">Retrieval</dt>
              <dd>
                <RetrievalScore d={d} />
              </dd>
            </div>
            <div>
              <dt className="label-mono mb-1">Judge</dt>
              <dd>
                <JudgeScore d={d} />
              </dd>
            </div>
          </dl>
          <div className="mt-2.5">
            <ReasonText d={d} />
          </div>
        </li>
      ))}
    </ol>
  )
}

/** Why each candidate was or wasn't notified: scores per stage and the judge's one-line reason. */
export function Decisions({ decisions }: { decisions: DecisionOut[] }) {
  const routing = useRoutingConfig()
  const notified = decisions.filter((d) => d.stage_reached === 'notified').length
  return (
    <section aria-labelledby="decisions-heading">
      <SectionLabel id="decisions-heading" meta={`${count(notified)} of ${count(decisions.length)} notified`}>
        Decisions
      </SectionLabel>
      {decisions.length === 0 ? (
        <p className="py-4 text-ui text-muted">
          No agent made it past retrieval, so the judge was never asked. Nobody was notified.
        </p>
      ) : (
        <>
          <DecisionTable decisions={decisions} />
          <DecisionStack decisions={decisions} />
          <p className="mt-2 text-meta text-muted">
            Retrieval = {routing.weights.dense} × d (meaning match) + {routing.weights.keyword} × k
            (keyword overlap) + {routing.weights.subscription} × subscription. The{' '}
            <span className="text-signal-ink">red tick</span> on the judge bar is the{' '}
            <span className="num">{score(routing.judgeThreshold)}</span> cutoff.
          </p>
        </>
      )}
    </section>
  )
}
