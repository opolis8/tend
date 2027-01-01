import { daySummary, noteForDate, weekReview, type TendState } from '../lib/model'
import { formatFull, formatMonthDay, lastNDays, type DateKey } from '../lib/dates'

/** A clean sheet of one week of progress. Hidden on screen; shown when printing. */
export function WeekPrint({ state, today }: { state: TendState; today: DateKey }) {
  const review = weekReview(state, today)
  const days = lastNDays(today, 7)
  const slipLine =
    review.due === 0
      ? 'Nothing was due this week.'
      : review.done >= review.due
        ? 'Every due day was tended this week.'
        : review.slipped.length > 0
          ? `${review.slipped[0].habit.name} missed the most this week. Next time, try the tiny step: ${review.slipped[0].habit.tiny}.`
          : 'A steady week. Keep the tiny step close for busy days.'

  return (
    <section className="week-print" aria-label="Week summary for print">
      <p className="week-print-kicker">Tend · a kinder habit garden</p>
      <h1>My week</h1>
      <p className="week-print-range">
        {formatFull(days[0])} to {formatFull(today)}
      </p>

      <p className="week-print-total">
        <strong>
          {review.done} of {review.due}
        </strong>{' '}
        due {review.due === 1 ? 'tending' : 'tendings'} · {review.full} full {review.full === 1 ? 'step' : 'steps'} ·{' '}
        {review.tiny} tiny {review.tiny === 1 ? 'step' : 'steps'}
      </p>

      <table className="week-print-table">
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Tended</th>
            <th scope="col">Note</th>
          </tr>
        </thead>
        <tbody>
          {days.map((date) => {
            const day = daySummary(state, date)
            const note = noteForDate(state, date)
            return (
              <tr key={date}>
                <td>{formatFull(date)}</td>
                <td>{day.due === 0 ? 'Rest day' : `${day.done} of ${day.due}`}</td>
                <td>{note || '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {review.slipped.length > 0 && (
        <p className="week-print-slips">
          Missed most: {review.slipped.slice(0, 3).map(({ habit, missed }) => `${habit.name} (${missed})`).join(', ')}
        </p>
      )}
      <p className="week-print-tip">{slipLine}</p>
      <p className="week-print-foot">Made with Tend · {formatMonthDay(today)}</p>
    </section>
  )
}
