// Plain-text week summary for sharing. Used by the Share button on Insights.
import { formatFull, formatMonthDay, lastNDays, weekdayName, type DateKey } from './dates'
import { noteForDate, weekReview, type TendState } from './model'

/** A short, friendly text summary of the last seven days ending at `today`. */
export function weekSummaryText(state: TendState, today: DateKey): string {
  const review = weekReview(state, today)
  const days = lastNDays(today, 7)
  const lines: string[] = []
  lines.push(`My week in Tend · ${formatFull(days[0])} to ${formatFull(today)}`)
  lines.push(`Tended ${review.done} of ${review.due} due ${review.due === 1 ? 'tending' : 'tendings'}.`)
  lines.push(`Full steps: ${review.full} · Tiny steps: ${review.tiny}`)
  if (review.bestDay) {
    lines.push(`Steadiest day: ${weekdayName(review.bestDay.date)} (${Math.round(review.bestDay.ratio * 100)}% tended)`)
  }
  if (review.hardDay) {
    lines.push(`Hardest day: ${weekdayName(review.hardDay.date)} (${Math.round(review.hardDay.ratio * 100)}% tended)`)
  }
  if (review.slipped.length > 0) {
    const slips = review.slipped
      .slice(0, 3)
      .map(({ habit, missed }) => `${habit.name} (${missed} ${missed === 1 ? 'day' : 'days'})`)
    lines.push(`Missed most: ${slips.join(', ')}`)
  }
  const notes = days
    .map((date) => ({ date, text: noteForDate(state, date) }))
    .filter((item) => item.text.length > 0)
  if (notes.length > 0) {
    lines.push('Notes:')
    for (const item of notes) lines.push(`- ${formatMonthDay(item.date)}: ${item.text}`)
  }
  lines.push('— Tend, a kinder habit garden')
  return lines.join('\n')
}
