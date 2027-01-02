import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { LayoutGrid, Pencil, Plus, RotateCcw, Sprout } from 'lucide-react'
import { Plant, habitStyle } from '../components/ui'
import {
  habitCarePoints,
  habitPlantKind,
  habitTrace,
  habitVitality,
  ICON_MAP,
  isArchived,
  isDue,
  isPausedOn,
  PLANT_KIND_LABELS,
  plantProgress,
  plantStage,
  SCHEDULE_ORDER,
  STAGE_LABELS,
  WEEKDAY_NARROW,
  type Habit,
  type TendState,
} from '../lib/model'
import { dayPhase, formatFull, formatMonthDay, season, type DateKey, type DayPhase } from '../lib/dates'
import { isSoundOn, setSoundOn } from '../lib/sound'

type GardenPageProps = {
  state: TendState
  today: DateKey
  onEditHabit: (habit: Habit) => void
  onNewHabit: () => void
  onRestoreHabit: (habitId: string) => void
}

type GardenView = 'garden' | 'cards'

const VIEW_KEY = 'tend:garden-view'
const TRACE_HEADER = SCHEDULE_ORDER.map((day) => WEEKDAY_NARROW[day])

function loadView(): GardenView {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'cards' ? 'cards' : 'garden'
  } catch {
    return 'garden'
  }
}

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="-8" width="8" height="26" rx="3" fill="#80694c" />
      <path d="M0 -74 L26 -34 L14 -34 L34 -2 L-34 -2 L-14 -34 L-26 -34 Z" fill="#4f7d55" />
      <path d="M0 -74 L26 -34 L14 -34 L34 -2 L0 -2 Z" fill="#5f8f60" opacity="0.55" />
      <path d="M0 -74 L-8 -62 L0 -64 L8 -62 Z" fill="#c08a58" />
    </g>
  )
}

function FlowerBush({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="-12" cy="2" r="16" fill="#6f9d60" />
      <circle cx="10" cy="4" r="14" fill="#7fae6c" />
      <circle cx="0" cy="-8" r="15" fill="#86b573" />
      <circle cx="-10" cy="-2" r="4" fill="#f4b8c4" />
      <circle cx="8" cy="-6" r="4" fill="#fbf1dc" />
      <circle cx="14" cy="8" r="3.4" fill="#f4b8c4" />
    </g>
  )
}

/** A small flower tuft on the lawn edge. */
function Tuft({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 C -2 -8 -5 -12 -9 -15 M0 0 C 0 -9 1 -13 4 -17 M2 0 C 4 -7 7 -10 11 -12" fill="none" stroke="#5f8f60" strokeWidth="3" strokeLinecap="round" />
      <circle cx="-9" cy="-16" r="4" fill="#fbf1dc" />
      <circle cx="4" cy="-18" r="4" fill="#f6cf7c" />
      <circle cx="11" cy="-13" r="3.4" fill="#f4b8c4" />
    </g>
  )
}

function Fence({ x, flip = false }: { x: number; flip?: boolean }) {
  const posts = [0, 1, 2, 3, 4]
  return (
    <g transform={`translate(${x} 0)`} fill="#f1e2c4" stroke="#b99364" strokeWidth="2">
      {posts.map((i) => (
        <rect key={i} x={i * 20} y={flip ? 378 + i * 4 : 390 - i * 4} width="10" height="40" rx="3" />
      ))}
      <path
        d={flip ? 'M0 386 L90 400 M0 398 L90 412' : 'M0 398 L90 384 M0 410 L90 396'}
        fill="none"
      />
    </g>
  )
}

/** One raised lawn island: a cottage, pines, a rose arch, bushes and fences.
 *  The sky gradient comes from the garden-scene CSS background. */
function SceneBackdrop() {
  return (
    <svg
      className="garden-backdrop"
      viewBox="0 0 1200 900"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <circle className="scene-sun" cx="600" cy="150" r="150" fill="#fff4df" opacity="0.55" />
      <g className="scene-clouds" fill="#ffffff" opacity="0.72">
        <ellipse cx="330" cy="118" rx="52" ry="15" />
        <ellipse cx="372" cy="110" rx="36" ry="13" />
        <ellipse cx="860" cy="140" rx="46" ry="13" />
        <ellipse cx="896" cy="134" rx="30" ry="10" />
      </g>

      {/* Soft shadow under the island */}
      <ellipse cx="600" cy="886" rx="520" ry="26" fill="#5d4a36" opacity="0.14" />

      {/* One raised lawn island */}
      <ellipse cx="600" cy="592" rx="580" ry="356" fill="#8a6245" />
      <ellipse cx="600" cy="566" rx="580" ry="356" fill="#7db266" />
      <ellipse cx="590" cy="520" rx="500" ry="290" fill="#93c47a" opacity="0.55" />

      {/* Cottage on the back edge */}
      <g>
        <ellipse cx="286" cy="330" rx="72" ry="18" fill="#5f8f52" opacity="0.42" />
        <rect x="238" y="262" width="96" height="64" rx="4" fill="#f8ecd8" />
        <path d="M222 266 L 286 216 L 350 266 Z" fill="#cf7552" stroke="#b25a3c" strokeWidth="3" />
        <rect x="314" y="220" width="14" height="36" fill="#b06a4c" />
        <circle cx="326" cy="208" r="7" fill="#fbf3e4" opacity="0.75" />
        <circle cx="333" cy="196" r="9" fill="#fbf3e4" opacity="0.6" />
        <rect x="277" y="288" width="22" height="38" rx="10" fill="#8b5e3f" />
        <rect x="248" y="278" width="20" height="18" rx="4" fill="#f5cf88" stroke="#b99364" strokeWidth="3" />
        <rect x="306" y="278" width="20" height="18" rx="4" fill="#f5cf88" stroke="#b99364" strokeWidth="3" />
      </g>

      {/* Pines */}
      <Pine x={452} y={318} s={0.95} />
      <Pine x={512} y={326} s={0.76} />
      <Pine x={858} y={326} s={0.95} />
      <Pine x={914} y={320} s={0.76} />

      {/* Rose arch */}
      <g>
        <path d="M636 340 L 636 280 Q 664 236 692 280 L 692 340" fill="none" stroke="#a87848" strokeWidth="9" strokeLinecap="round" />
        <path d="M630 314 L 698 314" stroke="#8a5e3c" strokeWidth="4" />
        <path d="M636 304 Q 664 264 692 304" fill="none" stroke="#6f9d60" strokeWidth="6" />
        <circle cx="644" cy="278" r="5.4" fill="#f4b8c4" />
        <circle cx="664" cy="264" r="5.4" fill="#fbf1dc" />
        <circle cx="684" cy="280" r="5.4" fill="#f4b8c4" />
        <circle cx="690" cy="304" r="4.4" fill="#fbf1dc" />
      </g>

      {/* Flower bushes */}
      <FlowerBush x={566} y={344} s={0.9} />
      <FlowerBush x={762} y={348} s={0.9} />
      <FlowerBush x={182} y={352} s={0.8} />
      <FlowerBush x={1010} y={350} s={0.8} />

      {/* Fences at both sides */}
      <Fence x={60} />
      <Fence x={1050} flip />

      {/* Grass tufts on the side edges */}
      <Tuft x={96} y={600} />
      <Tuft x={1108} y={610} />
      <Tuft x={136} y={730} s={0.9} />
      <Tuft x={1072} y={742} s={0.9} />
    </svg>
  )
}

const STAR_SPOTS: [number, number, number][] = [
  [84, 70, 2.2],
  [168, 132, 1.6],
  [246, 58, 2],
  [322, 178, 1.5],
  [402, 96, 2.2],
  [486, 42, 1.6],
  [522, 150, 1.9],
  [706, 76, 1.8],
  [762, 190, 1.5],
  [842, 52, 2.2],
  [902, 228, 1.7],
  [1112, 78, 2],
  [1146, 180, 1.6],
  [382, 248, 1.4],
  [66, 220, 1.5],
]

const FIREFLIES: [number, number, number, number][] = [
  [180, 520, 1, 0],
  [356, 610, 0.8, -2.5],
  [520, 500, 0.9, -4.8],
  [700, 620, 1, -1.4],
  [880, 520, 0.85, -6],
  [1040, 600, 0.9, -3.4],
  [260, 700, 0.75, -5.2],
  [960, 720, 0.8, -0.8],
]

/** Moon, stars and fireflies that show only at night. */
function GardenSky() {
  return (
    <svg
      className="garden-sky"
      viewBox="0 0 1200 900"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <g className="scene-moon">
        <circle cx="972" cy="140" r="92" fill="#f7f0dc" opacity="0.09" />
        <circle cx="972" cy="140" r="44" fill="#f7f0dc" />
        <circle cx="958" cy="128" r="8" fill="#d9d0b4" opacity="0.5" />
        <circle cx="986" cy="156" r="5.5" fill="#d9d0b4" opacity="0.45" />
        <circle cx="990" cy="122" r="3.6" fill="#d9d0b4" opacity="0.4" />
      </g>
      <g fill="#fff6dd">
        {STAR_SPOTS.map(([x, y, r], index) => (
          <circle
            key={index}
            className="scene-star"
            cx={x}
            cy={y}
            r={r}
            style={{ animationDelay: `${((index % 5) - 2) * 0.8}s` }}
          />
        ))}
      </g>
      {FIREFLIES.map(([x, y, scale, delay], index) => (
        <g key={index} transform={`translate(${x} ${y}) scale(${scale})`}>
          <g
            className="firefly"
            style={{ animationDelay: `${delay}s`, animationDuration: `${7 + (index % 4) * 1.3}s` }}
          >
            <circle r="11" fill="#ffe28a" opacity="0.16" />
            <circle r="3.2" fill="#fff0b8" />
          </g>
        </g>
      ))}
    </svg>
  )
}

/** Small seasonal particles: petals, leaves or snowflakes. */
function SeasonParticles() {
  return (
    <div className="season-particles" aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => (
        <span key={index} className="season-particle" style={{ '--i': index } as CSSProperties} />
      ))}
    </div>
  )
}

function pointsLabelFor(points: number): string {
  return Number.isInteger(points) ? String(points) : points.toFixed(1)
}

/** Growth line and bar shared by garden cards and the selected-plant panel. */
function GrowthNext({ points, aside }: { points: number; aside?: ReactNode }) {
  const progress = plantProgress(points)
  const percent = progress.nextStage === null ? 100 : Math.round(progress.ratio * 100)
  const pointsLabel = pointsLabelFor(points)
  return (
    <>
      <div className="growth-next-head">
        <span>
          {progress.nextStage !== null ? (
            <>
              {pointsLabel} of {progress.target} care points to <strong>{progress.nextLabel}</strong>
            </>
          ) : (
            <>
              <strong>Flourishing.</strong> The highest stage.
            </>
          )}
        </span>
        {aside}
      </div>
      <div
        className="growth-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={progress.nextStage !== null ? `Growth to ${progress.nextLabel}` : 'Fully grown'}
      >
        <span style={{ width: `${Math.max(4, percent)}%` }} />
      </div>
    </>
  )
}

function GardenCard({
  state,
  habit,
  today,
  index,
  onEdit,
  animate = true,
}: {
  state: TendState
  habit: Habit
  today: DateKey
  index: number
  onEdit: (habit: Habit) => void
  animate?: boolean
}) {
  const points = habitCarePoints(state, habit.id)
  const stage = plantStage(points)
  const kind = habitPlantKind(habit)
  const vitality = habitVitality(state, habit, today)
  const trace = habitTrace(state, habit, today, 4)
  const Icon = ICON_MAP[habit.icon]
  const pointsLabel = pointsLabelFor(points)

  return (
    <article className="garden-card" style={habitStyle(habit.color)}>
      <header className="garden-card-head">
        <span className="habit-glyph small" aria-hidden="true">
          <Icon size={18} strokeWidth={1.9} />
        </span>
        <div className="garden-card-title">
          <h3>{habit.name}</h3>
          <p>{habit.tiny}</p>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(habit)}
          aria-label={`Edit ${habit.name}`}
          title="Edit habit"
        >
          <Pencil size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="plant-stage">
        <span className="stage-pill">{STAGE_LABELS[stage]}</span>
        <Plant stage={stage} kind={kind} color={habit.color} swayDelay={(index % 6) * 0.4} animate={animate} />
      </div>

      <div className="growth-next">
        <GrowthNext points={points} aside={<span className="plant-kind">{PLANT_KIND_LABELS[kind]}</span>} />
      </div>

      <div className="garden-stats">
        <div>
          <strong>{vitality}%</strong>
          <span>30-day vitality</span>
        </div>
        <div>
          <strong>{pointsLabel}</strong>
          <span>care points</span>
        </div>
      </div>

      <div className="trace">
        <div className="trace-head">
          <span>Last 4 weeks</span>
          <span>Mon – Sun · today</span>
        </div>
        <div className="trace-grid" role="img" aria-label={`${habit.name}: check-ins over the last four weeks`}>
          {TRACE_HEADER.map((letter, index) => (
            <span key={`header-${index}`} className="trace-day" aria-hidden="true">
              {letter}
            </span>
          ))}
          {trace.flat().map((cell, index) => {
            if (!cell.date) {
              return <span key={`blank-${index}`} className="trace-cell is-blank" aria-hidden="true" />
            }
            const title = `${formatFull(cell.date)} · ${
              cell.status === 'full'
                ? 'Fully tended'
                : cell.status === 'tiny'
                  ? 'Tiny step'
                  : cell.status === 'off'
                    ? 'Rest day'
                    : 'No check-in'
            }`
            return (
              <span
                key={cell.date}
                className="trace-cell"
                data-state={cell.status}
                title={title}
                aria-label={title}
              />
            )
          })}
        </div>
      </div>
    </article>
  )
}

function PlantPlot({
  state,
  habit,
  index,
  selected,
  onSelect,
  animate = true,
}: {
  state: TendState
  habit: Habit
  index: number
  selected: boolean
  onSelect: (habitId: string) => void
  animate?: boolean
}) {
  const points = habitCarePoints(state, habit.id)
  const stage = plantStage(points)
  const kind = habitPlantKind(habit)
  return (
    <button
      type="button"
      className={`garden-plot${selected ? ' is-selected' : ''}`}
      style={habitStyle(habit.color)}
      aria-pressed={selected}
      aria-label={`${habit.name}: ${STAGE_LABELS[stage]} ${PLANT_KIND_LABELS[kind]}`}
      onClick={() => onSelect(habit.id)}
    >
      <span className="plot-art" aria-hidden="true">
        <Plant stage={stage} kind={kind} color={habit.color} ground swayDelay={(index % 7) * 0.4} animate={animate} />
      </span>
      <span className="plot-box" aria-hidden="true" />
      <span className="plot-tag">
        <strong>{habit.name}</strong>
        <small>{STAGE_LABELS[stage]}</small>
      </span>
    </button>
  )
}

function GardenSpotlight({
  state,
  habit,
  today,
  onEdit,
}: {
  state: TendState
  habit: Habit
  today: DateKey
  onEdit: (habit: Habit) => void
}) {
  const points = habitCarePoints(state, habit.id)
  const stage = plantStage(points)
  const kind = habitPlantKind(habit)
  const vitality = habitVitality(state, habit, today)
  const Icon = ICON_MAP[habit.icon]

  return (
    <section
      className="garden-spotlight"
      style={habitStyle(habit.color)}
      aria-live="polite"
      aria-label={`Selected plant: ${habit.name}`}
    >
      <div className="spotlight-head">
        <span className="habit-glyph small" aria-hidden="true">
          <Icon size={18} strokeWidth={1.9} />
        </span>
        <div className="spotlight-title">
          <h3>{habit.name}</h3>
          <p>{habit.tiny}</p>
        </div>
        <button type="button" className="btn btn-ghost btn-small spotlight-edit" onClick={() => onEdit(habit)}>
          <Pencil size={14} aria-hidden="true" />
          Edit
        </button>
      </div>

      <div className="spotlight-meta">
        <span className="stage-pill is-static">{STAGE_LABELS[stage]}</span>
        <span className="plant-kind">{PLANT_KIND_LABELS[kind]}</span>
        {isPausedOn(habit, today) && (
          <span className="stage-pill is-static">Paused until {habit.pausedUntil ? formatMonthDay(habit.pausedUntil) : 'later'}</span>
        )}
        <span className="spotlight-stat">
          <strong>{vitality}%</strong> 30-day vitality
        </span>
        <span className="spotlight-stat">
          <strong>{pointsLabelFor(points)}</strong> care points
        </span>
        <span className="spotlight-stat">
          <strong>{isDue(habit, today) ? 'Due today' : 'Resting'}</strong>
        </span>
      </div>

      <div className="growth-next">
        <GrowthNext points={points} />
      </div>
    </section>
  )
}

export function GardenPage({ state, today, onEditHabit, onNewHabit, onRestoreHabit }: GardenPageProps) {
  const [view, setView] = useState<GardenView>(loadView)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [phase, setPhase] = useState<DayPhase>(() => dayPhase())
  const currentSeason = season()
  const [staticGarden, setStaticGarden] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('tend:garden-static') === '1'
    } catch {
      return false
    }
  })
  const [soundOn, setSoundOnState] = useState<boolean>(() => isSoundOn())

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_KEY, view)
    } catch {
      // The view still switches for this session when storage is unavailable.
    }
  }, [view])

  // Move the garden light with the clock while Tend stays open.
  useEffect(() => {
    const syncLight = () => setPhase(dayPhase())
    syncLight()
    const timer = window.setInterval(syncLight, 60_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncLight()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem('tend:garden-static', staticGarden ? '1' : '0')
    } catch {
      // The toggle still works for this session.
    }
  }, [staticGarden])

  const activeHabits = state.habits.filter((habit) => !isArchived(habit))
  const archivedHabits = state.habits.filter((habit) => isArchived(habit))
  const hasHabits = activeHabits.length > 0
  const selected = activeHabits.find((habit) => habit.id === selectedId) ?? activeHabits[0] ?? null

  return (
    <div className="page garden-page">
      <header className="page-head">
        <div className="page-head-copy">
          <p className="eyebrow">Garden</p>
          <h1>
            Look how far you have <em>grown</em>.
          </h1>
          <p className="lede">
            Every habit is a living thing. Full steps add water. Tiny steps add a little less, but they still keep
            the roots growing.
          </p>
        </div>
        {hasHabits && (
          <button type="button" className="btn btn-primary plant-btn" onClick={onNewHabit}>
            <Plus size={18} aria-hidden="true" />
            Plant another
          </button>
        )}
      </header>

      {!hasHabits ? (
        <div className="empty-bed garden-empty">
          <div className="empty-plant">
            <Plant stage={0} color="#C9663F" animate={!staticGarden} />
          </div>
          <h3>{archivedHabits.length > 0 ? 'Everything is resting in the archive.' : 'Nothing has taken root yet.'}</h3>
          <p>
            {archivedHabits.length > 0
              ? 'Restore a habit below to bring its plant back to the garden, or plant something new.'
              : 'Plant one small habit and watch it grow from seed to bloom, one check-in at a time. Each habit gets its own plant: a flower, herb, vine, tree, sunflower, cactus, fern or berry bush.'}
          </p>
          <button type="button" className="btn btn-primary" onClick={onNewHabit}>
            <Plus size={17} aria-hidden="true" />
            Plant a habit
          </button>
        </div>
      ) : (
        <>
          <div className="garden-bar">
            <div className="garden-intro">
              <span className="garden-intro-mark" aria-hidden="true">
                <Sprout size={17} />
              </span>
              <p>
                Plants grow with <strong>care points</strong>: one for a full step, half for a tiny one. They never
                wilt. They simply wait for your next bit of care.
              </p>
            </div>
            <div className="garden-view-toggle" role="group" aria-label="Garden view">
              <button
                type="button"
                className="view-choice"
                aria-pressed={view === 'garden'}
                onClick={() => setView('garden')}
              >
                <Sprout size={15} aria-hidden="true" />
                Garden
              </button>
              <button
                type="button"
                className="view-choice"
                aria-pressed={view === 'cards'}
                onClick={() => setView('cards')}
              >
                <LayoutGrid size={15} aria-hidden="true" />
                Cards
              </button>
            </div>
            <button
              type="button"
              className="view-choice"
              aria-pressed={staticGarden}
              onClick={() => setStaticGarden((value) => !value)}
              title="Pause plant motion for a calmer garden"
            >
              {staticGarden ? 'Motion off' : 'Motion on'}
            </button>
            <button
              type="button"
              className="view-choice"
              aria-pressed={soundOn}
              onClick={() => {
                const next = !soundOn
                setSoundOn(next)
                setSoundOnState(next)
              }}
              title="Play a soft chime when a plant blooms"
            >
              {soundOn ? 'Sound on' : 'Sound off'}
            </button>
          </div>

          {view === 'garden' ? (
            <>
              <div className="garden-scene" data-time={phase} data-season={currentSeason}>
                <SceneBackdrop />
                {phase === 'night' ? <GardenSky /> : null}
                <SeasonParticles />
                <div className="garden-scene-head">
                  <span>
                    {activeHabits.length} {activeHabits.length === 1 ? 'plant' : 'plants'} in your garden
                  </span>
                  <small>Tap a plant to see how it grows.</small>
                </div>
                <div className="garden-field" role="group" aria-label="Plants in your garden">
                  <div className="garden-plots">
                    {activeHabits.map((habit, index) => (
                      <PlantPlot
                        key={habit.id}
                        state={state}
                        habit={habit}
                        index={index}
                        selected={selected?.id === habit.id}
                        onSelect={setSelectedId}
                        animate={!staticGarden}
                      />
                    ))}
                    <button type="button" className="garden-plot is-new" onClick={onNewHabit}>
                      <span className="plot-box" aria-hidden="true">
                        <Plus size={24} />
                      </span>
                      <span className="plot-tag">
                        <strong>Plant another</strong>
                        <small>Free soil</small>
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {selected && (
                <GardenSpotlight state={state} habit={selected} today={today} onEdit={onEditHabit} />
              )}
            </>
          ) : (
            <div className="garden-grid">
              {activeHabits.map((habit, index) => (
                <GardenCard key={habit.id} state={state} habit={habit} today={today} index={index} onEdit={onEditHabit} animate={!staticGarden} />
              ))}
            </div>
          )}
        </>
      )}

      {archivedHabits.length > 0 && (
        <section className="archived-section" aria-labelledby="archived-title">
          <div className="section-head">
            <h2 id="archived-title">Archived habits</h2>
            <span className="count-note">{archivedHabits.length}</span>
          </div>
          <p className="archived-note">Put away, not forgotten. Their history stays here.</p>
          <div className="archived-list">
            {archivedHabits.map((habit) => {
              const Icon = ICON_MAP[habit.icon]
              return (
                <article key={habit.id} className="archived-card" style={habitStyle(habit.color)}>
                  <span className="habit-glyph small" aria-hidden="true">
                    <Icon size={16} strokeWidth={1.9} />
                  </span>
                  <div className="archived-copy">
                    <strong>{habit.name}</strong>
                    <small>Archived on {habit.archivedOn ? formatFull(habit.archivedOn) : 'an earlier day'}</small>
                  </div>
                  <div className="archived-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-small"
                      onClick={() => onRestoreHabit(habit.id)}
                      aria-label={`Restore ${habit.name}`}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      Restore
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onEditHabit(habit)}
                      aria-label={`Edit ${habit.name}`}
                      title="Edit habit"
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
