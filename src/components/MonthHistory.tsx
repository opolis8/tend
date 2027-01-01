import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { habitStyle } from './ui'
import { daySummary, ENERGY_OPTIONS, getCheckin, ICON_MAP, isDue, noteForDate, type TendState } from '../lib/model'
import { dayOfMonth, formatLong, formatMonthDay, type DateKey } from '../lib/dates'
import {
  compareMonth,
  currentMonth,
  monthGrid,
  monthLabel,
  monthNotes,
  monthTotals,
  shiftMonth,
  type MonthRef,
} from '../lib/history'

type MonthHistoryProps = {
  state: TendState
  today: DateKey
}

const WEEKDAY_HEADS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** A month grid with a day detail panel. Used to look back at older weeks. */
export function MonthHistory({ state, today }: MonthHistoryProps) {
  const thisMonth = currentMonth(today)
  const [shown, setShown] = useState<MonthRef>(() => currentMonth(today))
  const [selected, setSelected] = useState<DateKey | null>(null)

  const grid = monthGrid(shown)
  const totals = monthTotals(state, shown)
  const notes = monthNotes(state, shown)
  const canGoLater = compareMonth(shown, thisMonth) < 0

  const goMonth = (delta: number) => {
    setShown((previous) => {
      const next = shiftMonth(previous, delta)
      return compareMonth(next, thisMonth) > 0 ? thisMonth : next
    })
    setSelected(null)
  }

  return (
    <section className="card history-card" aria-labelledby="history-title">
      <div className="history-head">
        <div>
          <p className="section-kicker">Look back</p>
          <h2 id="history-title">{monthLabel(shown)}</h2>
        </div>
        <div className="history-nav">
          <button
            type="button"
            className="icon-btn"
            onClick={() => goMonth(-1)}
            aria-label="Earlier month"
            title="Earlier month"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => goMonth(1)}
            disabled={!canGoLater}
            aria-label="Later month"
            title="Later month"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="history-summary">
        {totals.tendingDays === 0
          ? 'No check-ins in this month.'
          : `${totals.tendingDays} ${totals.tendingDays === 1 ? 'day' : 'days'} tended · ${totals.full} full, ${totals.tiny} tiny · ${totals.noteCount} ${totals.noteCount === 1 ? 'note' : 'notes'}`}
      </p>

      <div className="history-weekdays" aria-hidden="true">
        {WEEKDAY_HEADS.map((name) => (
          <span key={name}>{name.slice(0, 1)}</span>
        ))}
      </div>

      <div className="history-grid" role="group" aria-label={`Days in ${monthLabel(shown)}`}>
        {grid.map((week, weekIndex) =>
          week.map((date, dayIndex) => {
            if (!date) return <span key={`blank-${weekIndex}-${dayIndex}`} className="history-cell is-blank" />
            const day = daySummary(state, date)
            const future = date > today
            const mark = future ? 'future' : day.due === 0 ? 'rest' : day.done === 0 ? 'none' : day.done >= day.due ? 'full' : 'some'
            const hasNote = noteForDate(state, date) !== ''
            const label = future
              ? `${formatLong(date)}, later`
              : `${formatLong(date)}, ${day.due === 0 ? 'rest day' : `${day.done} of ${day.due} tended`}${hasNote ? ', has a note' : ''}`
            return (
              <button
                key={date}
                type="button"
                className={`history-cell${selected === date ? ' is-selected' : ''}${hasNote ? ' has-note' : ''}`}
                data-mark={mark}
                disabled={future}
                aria-pressed={selected === date}
                aria-label={label}
                title={label}
                onClick={() => setSelected((previous) => (previous === date ? null : date))}
              >
                {dayOfMonth(date)}
              </button>
            )
          }),
        )}
      </div>

      <div className="history-legend" aria-hidden="true">
        <span>
          <i data-mark="full" /> Tended
        </span>
        <span>
          <i data-mark="some" /> Some
        </span>
        <span>
          <i data-mark="none" /> Missed
        </span>
        <span>
          <i data-mark="rest" /> Rest
        </span>
      </div>

      {selected && (
        <div className="history-detail" aria-live="polite">
          <DayDetail state={state} date={selected} />
        </div>
      )}

      {notes.length > 0 && (
        <div className="history-notes">
          <p className="section-kicker">Notes in {monthLabel(shown)}</p>
          <ul>
            {notes.map((item) => (
              <li key={item.date}>
                <button type="button" onClick={() => setSelected(item.date)}>
                  <span>{formatMonthDay(item.date)}</span>
                  {item.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function DayDetail({ state, date }: { state: TendState; date: DateKey }) {
  const summary = daySummary(state, date)
  const note = noteForDate(state, date)
  const energy = state.energyByDate[date]
  const energyLabel = ENERGY_OPTIONS.find((option) => option.id === energy)?.label
  const due = state.habits.filter((habit) => isDue(habit, date))

  return (
    <>
      <div className="history-detail-head">
        <strong>{formatLong(date)}</strong>
        <span>
          {summary.due === 0 ? 'Rest day' : `${summary.done} of ${summary.due} tended`}
          {summary.tiny > 0 ? ` · ${summary.tiny} tiny` : ''}
          {energyLabel ? ` · Energy: ${energyLabel}` : ''}
        </span>
      </div>

      {due.length > 0 && (
        <ul className="history-habits">
          {due.map((habit) => {
            const value = getCheckin(state, date, habit.id)
            const Icon = ICON_MAP[habit.icon]
            return (
              <li key={habit.id} style={habitStyle(habit.color)}>
                <span className="history-habit-icon" aria-hidden="true">
                  <Icon size={14} strokeWidth={2} />
                </span>
                {habit.name}
                <em>{value === 'full' ? 'Full step' : value === 'tiny' ? 'Tiny step' : 'Not logged'}</em>
              </li>
            )
          })}
        </ul>
      )}

      {note && <p className="history-note">&ldquo;{note}&rdquo;</p>}
      {!note && due.length === 0 && <p className="history-note is-empty">Nothing was due and no note was written.</p>}
    </>
  )
}
