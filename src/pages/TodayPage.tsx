import { CalendarDays, Check, ChevronLeft, Leaf, Pencil, Plus, Sparkles, Sprout } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Plant, ProgressRing, habitStyle } from '../components/ui'
import {
  daySummary,
  ENERGY_OPTIONS,
  getCheckin,
  habitCarePoints,
  habitWindowStats,
  ICON_MAP,
  isArchived,
  isDue,
  isPausedOn,
  habitPlantKind,
  noteForDate,
  plantStage,
  WEEKDAY_NARROW,
  type Checkin,
  type DaySummary,
  type Energy,
  type Habit,
  type TendState,
} from '../lib/model'
import {
  dayOfMonth,
  formatFull,
  formatLong,
  formatMonthDay,
  fromKey,
  greeting,
  lastNDays,
  weekdayName,
  type DateKey,
} from '../lib/dates'

type TodayPageProps = {
  state: TendState
  today: DateKey
  selectedDate: DateKey
  onSelectDate: (date: DateKey) => void
  onCheckin: (habit: Habit, value: Checkin) => void
  onEnergy: (energy: Energy) => void
  onNote: (date: DateKey, text: string) => void
  onEditHabit: (habit: Habit) => void
  onNewHabit: () => void
  onBackToToday: () => void
}

const QUOTES = [
  'You do not need a perfect week. You need a kind next step.',
  'Small care, repeated, becomes a life you recognize.',
  'A missed day is a comma, not a full stop.',
  'Tend the habit. Let the streak tend itself.',
  'Some days, the tiny step is the brave one.',
  'Start where you are. That is always the right place.',
  'Progress can be quiet. Keep listening for it.',
]

function quoteForDate(date: DateKey): string {
  const seed = [...date].reduce((sum, character) => sum + character.charCodeAt(0), 0)
  return QUOTES[seed % QUOTES.length]
}

function progressMessage(summary: DaySummary): { title: string; copy: string } {
  if (summary.due === 0) {
    return { title: 'A rest day.', copy: 'Nothing is due. Rest is part of the rhythm too.' }
  }
  if (summary.done >= summary.due) {
    return { title: 'All tended.', copy: 'Let the day be enough. You showed up for yourself.' }
  }
  if (summary.done === 0) {
    return { title: 'A fresh page.', copy: 'Start with whatever feels possible. One small thing is enough.' }
  }
  return { title: 'Coming along.', copy: 'Good going. One thing at a time is how gardens grow.' }
}

function HabitCard({
  state,
  habit,
  date,
  today,
  energy,
  onCheckin,
  onEdit,
}: {
  state: TendState
  habit: Habit
  date: DateKey
  today: DateKey
  energy: Energy
  onCheckin: (habit: Habit, value: Checkin) => void
  onEdit: (habit: Habit) => void
}) {
  const value = getCheckin(state, date, habit.id)
  const stats = habitWindowStats(state, habit, today, 7)
  const Icon = ICON_MAP[habit.icon]
  const style = habitStyle(habit.color) as CSSProperties
  const stage = plantStage(habitCarePoints(state, habit.id))
  const [pulse, setPulse] = useState<'none' | 'full' | 'tiny' | 'bloom'>('none')
  const [holding, setHolding] = useState(false)
  const lastSeen = useRef<{ date: DateKey; value: Checkin | null; stage: number }>({ date, value, stage })
  // A small offset so each plant sways on its own rhythm.
  const swayDelay = ([...habit.id].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 23) / 10

  // Play a short growth motion when this day gets a new check-in.
  // Reaching a new plant stage gets a bigger bloom.
  useEffect(() => {
    const previous = lastSeen.current
    lastSeen.current = { date, value, stage }
    if (previous.date !== date) {
      setPulse('none')
      return
    }
    if (value && value !== previous.value) {
      const grew = stage > previous.stage
      setPulse(grew ? 'bloom' : value)
      const timer = window.setTimeout(() => setPulse('none'), grew ? 1150 : 800)
      return () => window.clearTimeout(timer)
    }
  }, [date, value, stage])

  return (
    <article
      id={`habit-${habit.id}`}
      className={`habit-card${value === 'full' ? ' is-full' : ''}${value === 'tiny' ? ' is-tiny' : ''}`}
      style={style}
      data-energy={energy}
    >
      <div className="habit-glyph" aria-hidden="true">
        <Icon size={22} strokeWidth={1.9} />
      </div>

      <div className="habit-copy">
        <div className="habit-title-row">
          <h3>{habit.name}</h3>
          {value === 'tiny' && <span className="state-tag">tiny step</span>}
        </div>
        <p className="habit-tiny">
          <span>Hard-day version:</span> {habit.tiny}
        </p>
        <div className="habit-meta">
          <span>
            <CalendarDays size={13} aria-hidden="true" />
            {stats.due === 0
              ? 'No due days yet'
              : `${stats.done} of ${stats.due} ${stats.due === 1 ? 'due day' : 'due days'} · last 7`}
          </span>
          <button type="button" className="edit-link" onClick={() => onEdit(habit)} aria-label={`Edit ${habit.name}`}>
            <Pencil size={12} aria-hidden="true" />
            Edit
          </button>
        </div>
      </div>

      <div className="habit-checkin">
        <span className="today-plant">
          <Plant
            stage={stage}
            kind={habitPlantKind(habit)}
            color={habit.color}
            tiny={value === 'tiny'}
            pulse={pulse}
            energy={energy}
            swayDelay={swayDelay}
            hold={holding}
          />
        </span>
        <button
          type="button"
          className="tiny-btn"
          aria-pressed={value === 'tiny'}
          aria-label={`Log a tiny step for ${habit.name}`}
          onClick={() => onCheckin(habit, 'tiny')}
        >
          <Leaf size={15} aria-hidden="true" />
          <span>Tiny step</span>
        </button>
        <button
          type="button"
          className="full-btn"
          aria-pressed={value === 'full'}
          aria-label={`Mark ${habit.name} as fully tended`}
          title="Full step"
          onClick={() => onCheckin(habit, 'full')}
          onPointerDown={() => setHolding(true)}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          onBlur={() => setHolding(false)}
        >
          <Check size={22} strokeWidth={2.6} aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

export function TodayPage({
  state,
  today,
  selectedDate,
  onSelectDate,
  onCheckin,
  onEnergy,
  onNote,
  onEditHabit,
  onNewHabit,
  onBackToToday,
}: TodayPageProps) {
  const isToday = selectedDate === today
  const summary = daySummary(state, selectedDate)
  const days = lastNDays(today, 7)
  const energy: Energy = state.energyByDate[selectedDate] ?? 'steady'
  const currentEnergy = ENERGY_OPTIONS.find((option) => option.id === energy) ?? ENERGY_OPTIONS[1]
  const activeHabits = state.habits.filter((habit) => !isArchived(habit))
  const dueHabits = activeHabits.filter((habit) => isDue(habit, selectedDate))
  const pausedHabits = activeHabits.filter((habit) => isPausedOn(habit, selectedDate))
  const restingHabits = activeHabits.filter(
    (habit) => !isDue(habit, selectedDate) && !isPausedOn(habit, selectedDate) && habit.createdOn <= selectedDate,
  )
  const message = progressMessage(summary)

  return (
    <div className="page today-page">
      <header className="page-head">
        <div className="page-head-copy">
          <p className="eyebrow">{isToday ? formatLong(today) : `Backfill · ${formatLong(selectedDate)}`}</p>
          <h1>
            {isToday ? (
              <>
                {greeting()}
                <em>.</em>
              </>
            ) : (
              <>
                Tending for <em>{weekdayName(selectedDate)}</em>.
              </>
            )}
          </h1>
          <p className="lede">
            {isToday
              ? 'A small, kind routine is still a routine. Choose what fits today.'
              : 'Add what you did, or simply look back. Your garden remembers every small step.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary plant-btn" onClick={onNewHabit}>
          <Plus size={18} aria-hidden="true" />
          Plant a habit
        </button>
      </header>

      <div className="today-grid">
        <div className="today-main">
          <section className="week-card" aria-label="Last seven days">
            <div className="week-head">
              <span className="section-kicker">Last 7 days</span>
              <span className="week-hint">Tap a day to look back</span>
            </div>
            <div className="day-strip" role="group" aria-label="Choose a day from the last seven days">
              {days.map((date) => {
                const day = daySummary(state, date)
                const mark =
                  day.due === 0 ? 'rest' : day.done === 0 ? 'none' : day.done >= day.due ? 'full' : 'some'
                return (
                  <button
                    key={date}
                    type="button"
                    className="day-pill"
                    aria-pressed={date === selectedDate}
                    aria-label={`${formatFull(date)}${date === today ? ', today' : ''}`}
                    onClick={() => onSelectDate(date)}
                  >
                    <span className="day-name">{date === today ? 'Today' : WEEKDAY_NARROW[fromKey(date).getDay()]}</span>
                    <span className="day-num">{dayOfMonth(date)}</span>
                    <span className="day-dot" data-mark={mark} aria-hidden="true" />
                  </button>
                )
              })}
            </div>
          </section>

          {isToday ? (
            <>
            <section className="energy-card" aria-labelledby="energy-title">
              <div className="energy-head">
                <div>
                  <p className="section-kicker">A quick pulse check</p>
                  <h2 id="energy-title">How is your energy today?</h2>
                </div>
                <span className="energy-current">{currentEnergy.hint}</span>
              </div>
              <div className="energy-options" role="group" aria-label="Choose today's energy">
                {ENERGY_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className="energy-choice"
                    aria-pressed={energy === option.id}
                    onClick={() => onEnergy(option.id)}
                  >
                    <span className="energy-dot" aria-hidden="true" />
                    <span className="energy-choice-text">
                      <strong>{option.label}</strong>
                      <small>{option.hint}</small>
                    </span>
                  </button>
                ))}
              </div>
              <p className="energy-note">
                This only changes how Tend nudges you. Every check-in still counts the same.
              </p>
            </section>
            <section className="card note-card" aria-labelledby="note-title">
              <label className="section-kicker" id="note-title" htmlFor="daily-note">
                One line about today
              </label>
              <input
                id="daily-note"
                className="text-input note-input"
                type="text"
                value={noteForDate(state, today)}
                onChange={(event) => onNote(today, event.target.value)}
                maxLength={140}
                placeholder="e.g. Tired, but I showed up."
                autoComplete="off"
              />
              <p className="field-hint">A few words for your weekly review. Only you can see it.</p>
            </section>
            </>
          ) : (
            <div className="backfill-note">
              <span className="backfill-icon" aria-hidden="true">
                <CalendarDays size={18} />
              </span>
              <div>
                <strong>Looking back at {weekdayName(selectedDate)}</strong>
                <p>Add or change a check-in for this day. Your garden will remember.</p>
              </div>
              <button type="button" className="back-link" onClick={onBackToToday}>
                <ChevronLeft size={15} aria-hidden="true" />
                Back to today
              </button>
            </div>
          )}

          <section className="habit-section" aria-labelledby="tendings-title">
            <div className="section-head">
              <h2 id="tendings-title">{isToday ? "Today's tendings" : 'Tendings for this day'}</h2>
              {state.habits.length > 0 && (
                <span className="count-note">
                  {summary.due === 0 ? 'Rest day' : `${summary.done} of ${summary.due} tended`}
                </span>
              )}
            </div>

            {activeHabits.length === 0 ? (
              <div className="empty-bed">
                <div className="empty-plant">
                  <Plant stage={0} color="#C9663F" />
                </div>
                <h3>{state.habits.length === 0 ? 'Your garden is waiting.' : 'Your garden is resting.'}</h3>
                <p>
                  {state.habits.length === 0
                    ? 'Plant a first habit. Keep it small enough to do on a tired day.'
                    : 'All your habits are archived. Restore one from the Garden page when you are ready.'}
                </p>
                {state.habits.length === 0 && (
                  <button type="button" className="btn btn-primary" onClick={onNewHabit}>
                    <Plus size={17} aria-hidden="true" />
                    Plant a habit
                  </button>
                )}
              </div>
            ) : dueHabits.length === 0 ? (
              <div className="empty-bed">
                <div className="empty-plant small">
                  <Plant stage={1} kind="herb" color="#3F6B50" />
                </div>
                <h3>Nothing is due on this day.</h3>
                <p>Rest is part of the rhythm. Your other habits will be here when they are due.</p>
              </div>
            ) : (
              <div className="habit-list">
                {dueHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    state={state}
                    habit={habit}
                    date={selectedDate}
                    today={today}
                    energy={energy}
                    onCheckin={onCheckin}
                    onEdit={onEditHabit}
                  />
                ))}
              </div>
            )}

            {restingHabits.length > 0 && (
              <p className="resting-note">
                <span>Resting {isToday ? 'today' : 'on this day'}</span>
                {restingHabits.map((habit) => habit.name).join(' · ')}
              </p>
            )}

            {pausedHabits.length > 0 && (
              <p className="resting-note">
                <span>Paused {isToday ? 'today' : 'on this day'}</span>
                {pausedHabits
                  .map((habit) => `${habit.name} · until ${habit.pausedUntil ? formatMonthDay(habit.pausedUntil) : ''}`)
                  .join(' · ')}
              </p>
            )}
          </section>
        </div>

        <aside className="today-side" aria-label="Day summary">
          <section className="card progress-card" aria-labelledby="progress-title">
            <div className="progress-head">
              <p className="section-kicker">{isToday ? 'Today' : 'That day'} at a glance</p>
              <Sprout size={18} aria-hidden="true" />
            </div>
            <div className="progress-body">
              <ProgressRing value={summary.due === 0 ? 0 : summary.done / summary.due} size={122} stroke={10}>
                <strong>
                  {summary.done}
                  <span>/{summary.due}</span>
                </strong>
                <small>tended</small>
              </ProgressRing>
              <div className="progress-copy">
                <h2 id="progress-title">{message.title}</h2>
                <p>{message.copy}</p>
              </div>
            </div>
            {summary.tiny > 0 && (
              <p className="tiny-credit">
                <Leaf size={14} aria-hidden="true" />
                <span>
                  {summary.tiny} of these {summary.tiny === 1 ? 'is a tiny step' : 'are tiny steps'}. Still growth.
                </span>
              </p>
            )}
          </section>

          <aside className="nudge-card" aria-label="A gentle nudge">
            <span className="nudge-mark" aria-hidden="true">
              <Sparkles size={17} />
            </span>
            <p className="section-kicker">A gentle nudge</p>
            <blockquote>
              <p>&ldquo;{quoteForDate(selectedDate)}&rdquo;</p>
            </blockquote>
            <span className="nudge-sign">Tend</span>
          </aside>
        </aside>
      </div>
    </div>
  )
}
