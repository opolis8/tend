import { Printer, Share2, Sparkles, Sprout } from 'lucide-react'
import { MonthHistory } from '../components/MonthHistory'
import {
  bestHabit,
  careTotals,
  daySummary,
  ICON_MAP,
  noteForDate,
  overallVitality,
  WEEKDAY_NAMES,
  weekdayScores,
  weekReview,
  type TendState,
  type WeekReview,
} from '../lib/model'
import { formatFull, formatMonthDay, lastNDays, weekdayName, type DateKey } from '../lib/dates'
import { weekSummaryText } from '../lib/summary'
import { habitStyle } from '../components/ui'

type InsightsPageProps = {
  state: TendState
  today: DateKey
  onGoToday: () => void
  onToast: (message: string) => void
}

function gardenNote(best: ReturnType<typeof bestHabit>, totals: { full: number; tiny: number }): string {
  if (totals.full + totals.tiny === 0) {
    return 'There is no history yet. One check-in will start the story.'
  }
  if (totals.tiny > 0) {
    return `You logged ${totals.tiny} tiny ${totals.tiny === 1 ? 'step' : 'steps'} this month. On hard days, that is the habit working, not failing.`
  }
  if (best) {
    return `${best.habit.name} is your steadiest root at ${best.vitality}% vitality. Notice what makes the easy days easy and keep leaning on it.`
  }
  return 'Keep tending. Your rhythm will show itself in time.'
}

function weeklyTip(review: WeekReview): string {
  if (review.due === 0) return 'Nothing was due this week. Rest is part of the rhythm.'
  if (review.done >= review.due) return 'You tended every due day this week. Let that be enough.'
  if (review.slipped.length > 0) {
    const top = review.slipped[0].habit
    return `${top.name} missed the most this week. On its next due day, try the tiny step: \u201c${top.tiny}\u201d.`
  }
  return 'A steady week. Keep the tiny step close for busy days.'
}

export function InsightsPage({ state, today, onGoToday, onToast }: InsightsPageProps) {
  if (state.habits.length === 0) {
    return (
      <div className="page insights-page">
        <header className="page-head">
          <div className="page-head-copy">
            <p className="eyebrow">Insights</p>
            <h1>
              Notice your <em>rhythm</em>.
            </h1>
            <p className="lede">No scores to chase. This is just a mirror for how you have been caring for yourself.</p>
          </div>
        </header>
        <div className="empty-bed garden-empty">
          <div className="empty-plant small">
            <PlantNote />
          </div>
          <h3>Your first insight is one check-in away.</h3>
          <p>Plant a habit, tend it once, and this page will begin to show your natural rhythm.</p>
          <button type="button" className="btn btn-primary" onClick={onGoToday}>
            Go to today
          </button>
        </div>
      </div>
    )
  }

  const series = lastNDays(today, 30).map((date) => ({ date, ...daySummary(state, date) }))
  const pattern = weekdayScores(state, today, 4)
  const totals = careTotals(state, today, 30)
  const vitality = overallVitality(state, today)
  const best = bestHabit(state, today)
  const note = gardenNote(best, totals)
  const review = weekReview(state, today)
  const weekNotes = lastNDays(today, 7)
    .map((date) => ({ date, text: noteForDate(state, date) }))
    .filter((item) => item.text.length > 0)

  const handleShare = async () => {
    const text = weekSummaryText(state, today)
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'My week in Tend', text })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        onToast('Week summary copied. Paste it where you like.')
        return
      }
    } catch {
      // Fall through to the message below.
    }
    onToast('Could not share here. Use Print week instead.')
  }

  const topDay = pattern.reduce<(typeof pattern)[number] | null>((top, day) => {
    if (day.score === null) return top
    if (top === null || (top.score ?? 0) < day.score) return day
    return top
  }, null)
  const weekdayInsight =
    topDay && (topDay.score ?? 0) > 0
      ? `${WEEKDAY_NAMES[topDay.weekday]}s tend to be your steadiest days.`
      : 'A few check-ins will reveal your natural rhythm.'
  const BestIcon = best ? ICON_MAP[best.habit.icon] : Sprout

  return (
    <div className="page insights-page">
      <header className="page-head">
        <div className="page-head-copy">
          <p className="eyebrow">Insights</p>
          <h1>
            Notice your <em>rhythm</em>.
          </h1>
          <p className="lede">
            No scores to chase. This is just a mirror for how you have been caring for yourself over the last 30
            days.
          </p>
        </div>
      </header>

      <section className="insight-stats" aria-label="Thirty-day summary">
        <article className="stat-card is-featured">
          <p className="section-kicker">30-day vitality</p>
          <div className="stat-big">
            {vitality}
            <span>%</span>
          </div>
          <p>Full steps count as 1. Tiny steps count as 0.6. Showing up on low days still moves the line.</p>
        </article>

        <article className="stat-card">
          <p className="section-kicker">Care moments</p>
          <div className="stat-big">{totals.full + totals.tiny}</div>
          <p>
            {totals.full} full {totals.full === 1 ? 'step' : 'steps'} and {totals.tiny} tiny{' '}
            {totals.tiny === 1 ? 'step' : 'steps'} in the last 30 days.
          </p>
        </article>

        <article className="stat-card">
          <p className="section-kicker">Steadiest habit</p>
          {best ? (
            <div className="best-habit" style={habitStyle(best.habit.color)}>
              <span className="habit-glyph small" aria-hidden="true">
                <BestIcon size={18} strokeWidth={1.9} />
              </span>
              <div>
                <strong>{best.habit.name}</strong>
                <span>{best.vitality}% vitality</span>
              </div>
            </div>
          ) : (
            <div className="stat-big stat-empty">—</div>
          )}
          <p>
            {best
              ? 'Your most consistent root over the last 30 days.'
              : 'Once you log a few days, your steadiest habit will appear here.'}
          </p>
        </article>
      </section>

      <section className="card weekly-card" aria-labelledby="weekly-title">
        <div className="weekly-head">
          <div>
            <p className="section-kicker">This week</p>
            <h2 id="weekly-title">Your last seven days</h2>
          </div>
          <span className="weekly-count">
            {review.done} of {review.due} {review.due === 1 ? 'tending' : 'tendings'}
          </span>
        </div>

        <div className="weekly-grid">
          <div>
            <span className="weekly-label">Steadiest day</span>
            <strong>{review.bestDay ? weekdayName(review.bestDay.date) : 'None yet'}</strong>
            <small>
              {review.bestDay
                ? `${formatFull(review.bestDay.date)} · ${Math.round(review.bestDay.ratio * 100)}% tended`
                : 'No check-ins this week'}
            </small>
          </div>
          <div>
            <span className="weekly-label">Hardest day</span>
            <strong>{review.hardDay ? weekdayName(review.hardDay.date) : 'None'}</strong>
            <small>
              {review.hardDay
                ? `${formatFull(review.hardDay.date)} · ${Math.round(review.hardDay.ratio * 100)}% tended`
                : 'Every due day was tended'}
            </small>
          </div>
          <div>
            <span className="weekly-label">Tiny steps</span>
            <strong>{review.tiny}</strong>
            <small>{review.full} full {review.full === 1 ? 'step' : 'steps'} this week</small>
          </div>
        </div>

        <div className="weekly-slips">
          {review.slipped.length === 0 ? (
            <p>No habit slipped this week.</p>
          ) : (
            review.slipped.slice(0, 3).map(({ habit, missed }) => (
              <span key={habit.id}>
                {habit.name} missed {missed} {missed === 1 ? 'day' : 'days'}
              </span>
            ))
          )}
        </div>

        <p className="weekly-tip">{weeklyTip(review)}</p>

        {weekNotes.length > 0 && (
          <ul className="weekly-notes" aria-label="Notes from this week">
            {weekNotes.map((item) => (
              <li key={item.date}>
                <span>{formatMonthDay(item.date)}</span>
                {item.text}
              </li>
            ))}
          </ul>
        )}

        <div className="weekly-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" />
            Print week
          </button>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => void handleShare()}>
            <Share2 size={15} aria-hidden="true" />
            Share week
          </button>
        </div>
      </section>

      <MonthHistory state={state} today={today} />

      <div className="insight-grid">
        <section className="card chart-card" aria-labelledby="chart-title">
          <div className="chart-head">
            <div>
              <p className="section-kicker">Daily rhythm</p>
              <h2 id="chart-title">The last 30 days</h2>
            </div>
            <div className="chart-legend" aria-hidden="true">
              <span>
                <i className="legend-dot full" />
                Full step
              </span>
              <span>
                <i className="legend-dot tiny" />
                Tiny step
              </span>
            </div>
          </div>

          <div
            className="chart-bars"
            role="img"
            aria-label={`Daily care chart for the last 30 days. Overall vitality is ${vitality} percent.`}
          >
            {series.map((day) => {
              const fullHeight = day.due > 0 ? (day.full / day.due) * 100 : 0
              const tinyHeight = day.due > 0 ? ((day.tiny * 0.6) / day.due) * 100 : 0
              return (
                <div
                  key={day.date}
                  className="chart-col"
                  title={`${formatMonthDay(day.date)} · ${day.full} full, ${day.tiny} tiny, ${day.due} due`}
                >
                  {day.done === 0 ? (
                    <span className="chart-zero" />
                  ) : (
                    <>
                      {tinyHeight > 0 && <span className="bar-tiny" style={{ height: `${tinyHeight}%` }} />}
                      {fullHeight > 0 && <span className="bar-full" style={{ height: `${fullHeight}%` }} />}
                    </>
                  )}
                </div>
              )
            })}
          </div>
          <div className="chart-axis" aria-hidden="true">
            <span>{formatMonthDay(series[0].date)}</span>
            <span>{formatMonthDay(series[9].date)}</span>
            <span>{formatMonthDay(series[19].date)}</span>
            <span>Today</span>
          </div>
        </section>

        <section className="card weekday-card" aria-labelledby="weekday-title">
          <div>
            <p className="section-kicker">Your pattern</p>
            <h2 id="weekday-title">When you show up</h2>
          </div>
          <div className="weekday-list">
            {pattern.map((day) => (
              <div key={day.weekday} className="weekday-row">
                <span className="weekday-name">{day.label}</span>
                <div className="weekday-track" aria-hidden="true">
                  <span style={{ width: `${day.score ?? 0}%` }} />
                </div>
                <span className="weekday-score">{day.score === null ? '—' : `${day.score}%`}</span>
              </div>
            ))}
          </div>
          <p className="weekday-note">{weekdayInsight}</p>
        </section>
      </div>

      <article className="insight-note">
        <span className="nudge-mark small" aria-hidden="true">
          <Sparkles size={16} />
        </span>
        <div>
          <p className="section-kicker">A note from your garden</p>
          <p>{note}</p>
        </div>
      </article>
    </div>
  )
}

/* A tiny decorative mark for the empty insights state. */
function PlantNote() {
  return <Sprout size={44} strokeWidth={1.4} aria-hidden="true" />
}
