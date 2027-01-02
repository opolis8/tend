import { useState, type FormEvent } from 'react'
import { Archive, CalendarPlus, Check, Leaf, Trash2 } from 'lucide-react'
import { Modal, Plant, habitStyle } from '../components/ui'
import {
  ALL_DAYS,
  COLOR_OPTIONS,
  DEFAULT_COLOR,
  DEFAULT_ICON,
  habitPlantKind,
  ICON_MAP,
  ICON_OPTIONS,
  isPausedOn,
  isReminderTime,
  newId,
  PLANT_KIND_LABELS,
  PLANT_KINDS,
  plantKindFor,
  SCHEDULE_ORDER,
  WEEKDAYS,
  WEEKENDS,
  WEEKDAY_NAMES,
  WEEKDAY_NARROW,
  type Habit,
  type IconName,
  type PlantKind,
} from '../lib/model'
import {
  askNotificationPermission,
  formatReminderTime,
  notificationPermission,
  type PermissionState,
} from '../lib/reminders'
import { downloadRemindersIcs } from '../lib/calendar'
import { addDays, isValidKey, type DateKey } from '../lib/dates'

type HabitFormProps = {
  /** null plants a new habit; an existing habit opens in edit mode. */
  habit: Habit | null
  today: DateKey
  onSave: (habit: Habit) => void
  onDelete: (habitId: string) => void
  onArchive: (habitId: string) => void
  onClose: () => void
}

const PRESETS: { label: string; days: number[] }[] = [
  { label: 'Every day', days: ALL_DAYS },
  { label: 'Weekdays', days: WEEKDAYS },
  { label: 'Weekends', days: WEEKENDS },
]

function sameDays(first: readonly number[], second: readonly number[]): boolean {
  return first.length === second.length && first.every((day) => second.includes(day))
}

export function HabitForm({ habit, today, onSave, onDelete, onArchive, onClose }: HabitFormProps) {
  const [habitId] = useState(() => habit?.id ?? newId())
  const [name, setName] = useState(habit?.name ?? '')
  const [tiny, setTiny] = useState(habit?.tiny ?? '')
  const [icon, setIcon] = useState<IconName>(habit?.icon ?? DEFAULT_ICON)
  const [color, setColor] = useState(habit?.color ?? DEFAULT_COLOR)
  const [plant, setPlant] = useState<PlantKind>(() =>
    habit ? habitPlantKind(habit) : plantKindFor(DEFAULT_ICON),
  )
  const [days, setDays] = useState<number[]>(() => (habit ? [...habit.days] : [...ALL_DAYS]))
  const [reminderOn, setReminderOn] = useState(() => habit?.reminderTime != null)
  const [reminderTime, setReminderTime] = useState(() => habit?.reminderTime ?? '09:00')
  const [permission, setPermission] = useState<PermissionState>(() => notificationPermission())
  const [paused, setPaused] = useState(() => (habit ? isPausedOn(habit, today) : false))
  const [pausedUntil, setPausedUntil] = useState(() => habit?.pausedUntil ?? addDays(today, 7))
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmArchive, setConfirmArchive] = useState(false)

  const clearError = () => {
    if (error) setError('')
  }

  const toggleDay = (day: number) => {
    setDays((previous) => {
      const next = previous.includes(day) ? previous.filter((value) => value !== day) : [...previous, day]
      return SCHEDULE_ORDER.filter((value) => next.includes(value))
    })
    clearError()
  }

  const choosePreset = (presetDays: number[]) => {
    setDays([...presetDays])
    clearError()
  }

  const toggleReminder = async (checked: boolean) => {
    setReminderOn(checked)
    if (!checked) return
    const current = notificationPermission()
    setPermission(current)
    if (current === 'default') setPermission(await askNotificationPermission())
  }

  const downloadCalendar = () => {
    const draft: Habit = {
      id: habitId,
      name: name.trim() || 'Habit',
      tiny: tiny.trim() || 'Show up, gently',
      icon,
      color,
      plant,
      days: SCHEDULE_ORDER.filter((day) => days.includes(day)),
      ...(isReminderTime(reminderTime) ? { reminderTime } : {}),
      createdOn: habit?.createdOn ?? today,
    }
    if (draft.days.length === 0) {
      setError('Pick at least one day for this habit.')
      return
    }
    downloadRemindersIcs([draft])
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) {
      setError('Give your habit a short name first.')
      return
    }
    if (days.length === 0) {
      setError('Pick at least one day for this habit.')
      return
    }
    if (habit && paused && (!isValidKey(pausedUntil) || pausedUntil < today)) {
      setError('Pick a return day for the pause, today or later.')
      return
    }

    // Ask for notification permission in the same click, but never wait for the
    // answer before saving, so the habit is stored even if the prompt is left open.
    if (reminderOn && permission === 'default') {
      void askNotificationPermission().then(setPermission)
    }

    onSave({
      id: habitId,
      name: cleanName.slice(0, 36),
      tiny: (tiny.trim() || 'Show up, gently').slice(0, 60),
      icon,
      color,
      plant,
      days: SCHEDULE_ORDER.filter((day) => days.includes(day)),
      ...(reminderOn && isReminderTime(reminderTime) ? { reminderTime } : {}),
      ...(habit && paused
        ? {
            pausedFrom: habit.pausedFrom && isPausedOn(habit, today) ? habit.pausedFrom : today,
            pausedUntil,
          }
        : {}),
      ...(habit?.archivedOn ? { archivedOn: habit.archivedOn } : {}),
      createdOn: habit?.createdOn ?? today,
    })
  }

  return (
    <Modal
      eyebrow={habit ? 'Edit habit' : 'New habit'}
      title={habit ? 'Tend this habit.' : 'Plant something small.'}
      onClose={onClose}
      wide
    >
      <form className="habit-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="habit-name">Habit name</label>
          <input
            id="habit-name"
            className="text-input"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              clearError()
            }}
            maxLength={36}
            placeholder="e.g. Stretch after waking"
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label htmlFor="habit-tiny">
            Tiny-step version <span className="label-aside">for heavy days</span>
          </label>
          <input
            id="habit-tiny"
            className="text-input"
            type="text"
            value={tiny}
            onChange={(event) => setTiny(event.target.value)}
            maxLength={60}
            placeholder="e.g. Reach for the sky"
            autoComplete="off"
          />
          <p className="field-hint">
            The smallest version that still counts. Leave it blank and Tend will use &ldquo;Show up, gently&rdquo;.
          </p>
        </div>

        <div className="field">
          <span className="field-label" id="habit-icon-label">
            Pick a symbol
          </span>
          <div className="icon-grid" role="group" aria-labelledby="habit-icon-label" style={habitStyle(color)}>
            {ICON_OPTIONS.map((option) => {
              const Icon = ICON_MAP[option.id]
              const selected = icon === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  className="icon-choice"
                  aria-label={option.label}
                  aria-pressed={selected}
                  title={option.label}
                  onClick={() => {
                    setIcon(option.id)
                    setPlant(plantKindFor(option.id))
                  }}
                >
                  <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                </button>
              )
            })}
          </div>
        </div>

        <div className="field">
          <span className="field-label" id="habit-color-label">
            Pick a colour
          </span>
          <div className="color-grid" role="group" aria-labelledby="habit-color-label">
            {COLOR_OPTIONS.map((option) => {
              const selected = color === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  className="color-choice"
                  style={{ backgroundColor: option.value }}
                  aria-label={option.label}
                  aria-pressed={selected}
                  title={option.label}
                  onClick={() => setColor(option.value)}
                >
                  {selected && <Check size={15} strokeWidth={3} aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </div>

        <div className="field">
          <span className="field-label" id="habit-plant-label">
            Pick a plant
          </span>
          <div className="plant-grid" role="group" aria-labelledby="habit-plant-label">
            {PLANT_KINDS.map((option) => {
              const selected = plant === option
              return (
                <button
                  key={option}
                  type="button"
                  className="plant-choice"
                  aria-pressed={selected}
                  title={PLANT_KIND_LABELS[option]}
                  onClick={() => setPlant(option)}
                >
                  <span className="plant-choice-art" aria-hidden="true">
                    <Plant stage={5} kind={option} color={color} visitors={false} />
                  </span>
                  <span className="plant-choice-name">{PLANT_KIND_LABELS[option]}</span>
                </button>
              )
            })}
          </div>
          <p className="field-hint">The symbol picks a starting plant. You can choose any plant you like.</p>
        </div>

        <fieldset className="field schedule-field">
          <legend>Which days?</legend>
          <div className="preset-row">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="preset-chip"
                aria-pressed={sameDays(preset.days, days)}
                onClick={() => choosePreset(preset.days)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="day-grid" role="group" aria-label="Days of the week">
            {SCHEDULE_ORDER.map((day) => (
              <button
                key={day}
                type="button"
                className="day-choice"
                aria-pressed={days.includes(day)}
                aria-label={WEEKDAY_NAMES[day]}
                onClick={() => toggleDay(day)}
              >
                <span>{WEEKDAY_NARROW[day]}</span>
                <small>{WEEKDAY_NAMES[day].slice(0, 3)}</small>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="field schedule-field reminder-field">
          <legend>
            Gentle reminder <span className="label-aside">optional</span>
          </legend>
          <div className="reminder-row">
            <label className="reminder-toggle">
              <input
                type="checkbox"
                checked={reminderOn}
                onChange={(event) => void toggleReminder(event.target.checked)}
              />
              <span>Nudge me on due days</span>
            </label>
            {reminderOn && (
              <input
                type="time"
                className="text-input reminder-time"
                aria-label="Reminder time"
                value={reminderTime}
                onChange={(event) => setReminderTime(event.target.value)}
                required
              />
            )}
          </div>
          {reminderOn && (
            <div className="reminder-status">
              {permission === 'granted' && (
                <span>
                  A browser notification will remind you at {formatReminderTime(reminderTime)} while Tend is open. It
                  is skipped if you already tended the habit.
                </span>
              )}
              {permission === 'default' && (
                <>
                  <span>Allow notifications so Tend can nudge you at {formatReminderTime(reminderTime)}.</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={async () => setPermission(await askNotificationPermission())}
                  >
                    Allow notifications
                  </button>
                </>
              )}
              {permission === 'denied' && (
                <span>
                  Notifications are blocked for this site. Unblock them in your browser settings to get nudges. Until
                  then, Tend shows a gentle note in the app instead.
                </span>
              )}
              {permission === 'unsupported' && (
                <span>This browser does not support notifications. Tend will show a gentle note in the app instead.</span>
              )}
            </div>
          )}
          <p className="field-hint">Reminders are optional. While Tend is open, a browser notification appears at your chosen time on due days.</p>
          {reminderOn && isReminderTime(reminderTime) && (
            <div className="calendar-row">
              <button type="button" className="btn btn-ghost btn-small" onClick={downloadCalendar}>
                <CalendarPlus size={15} aria-hidden="true" />
                Add to phone calendar
              </button>
              <span className="calendar-hint">
                The phone calendar rings at this time even when Tend is closed. It repeats weekly on the chosen days.
                Remove the event in your calendar if you pause or remove this habit.
              </span>
            </div>
          )}
        </fieldset>

        {habit && (
          <fieldset className="field schedule-field pause-field">
            <legend>
              Rest <span className="label-aside">optional</span>
            </legend>
            <div className="reminder-row">
              <label className="reminder-toggle">
                <input
                  type="checkbox"
                  checked={paused}
                  onChange={(event) => {
                    setPaused(event.target.checked)
                    clearError()
                  }}
                />
                <span>Pause this habit for a while</span>
              </label>
              {paused && (
                <input
                  type="date"
                  className="text-input reminder-time"
                  aria-label="Pause until"
                  value={pausedUntil}
                  min={today}
                  onChange={(event) => setPausedUntil(event.target.value)}
                  required
                />
              )}
            </div>
            <p className="field-hint">
              {paused
                ? 'Paused days are not due and do not lower vitality. The habit returns on its own after this day. Past check-ins stay.'
                : 'Going away or unwell? Pause the habit until a chosen day. Paused days are not due and do not lower vitality.'}
            </p>
          </fieldset>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-footer">
          {habit ? (
            confirmDelete ? (
              <div className="delete-confirm">
                <span>Remove this habit and its history?</span>
                <div className="delete-confirm-actions">
                  <button type="button" className="btn btn-danger btn-small" onClick={() => onDelete(habitId)}>
                    Yes, remove
                  </button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirmDelete(false)}>
                    Keep it
                  </button>
                </div>
              </div>
            ) : confirmArchive ? (
              <div className="delete-confirm">
                <span>Archive this habit? Its history stays in your garden.</span>
                <div className="delete-confirm-actions">
                  <button type="button" className="btn btn-primary btn-small" onClick={() => onArchive(habitId)}>
                    Yes, archive
                  </button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirmArchive(false)}>
                    Keep it active
                  </button>
                </div>
              </div>
            ) : (
              <div className="habit-danger-links">
                <button type="button" className="archive-link" onClick={() => setConfirmArchive(true)}>
                  <Archive size={15} aria-hidden="true" />
                  Archive habit
                </button>
                <button type="button" className="text-danger remove-link" onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={15} aria-hidden="true" />
                  Remove habit
                </button>
              </div>
            )
          ) : (
            <span className="form-foot-note">
              <Leaf size={14} aria-hidden="true" />
              Small is sustainable.
            </span>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {habit ? 'Save changes' : 'Plant habit'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
