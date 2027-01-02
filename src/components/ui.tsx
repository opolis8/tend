import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Leaf as LeafIcon, X } from 'lucide-react'
import { PLANT_KIND_LABELS, type Energy, type PlantKind } from '../lib/model'

/** Inline style that exposes a habit colour as the `--habit` custom property. */
export function habitStyle(color: string): CSSProperties {
  return { '--habit': color } as CSSProperties
}

const PLANT_HEIGHTS = [0, 34, 52, 68, 82, 94]
const BASE_Y = 122
const STEM = '#3F6B50'
const TRUNK = '#7B5B3F'
const GOLD = '#E8B04A'
const CREAM = '#F6E2BD'

type GrowProps = { level: number; color: string }

type LeafProps = {
  cx: number
  cy: number
  rx: number
  ry?: number
  rotate: number
  color: string
  opacity?: number
}

/** A leaf with a soft centre vein and small side veins. */
function Leaf({ cx, cy, rx, ry = rx * 0.42, rotate, color, opacity = 0.92 }: LeafProps) {
  const vein = rx * 0.76
  const rib = ry * 0.52
  // Each leaf gets its own small tilt and delay, so a plant does not move as one block.
  const tilt = 1.4 + ((Math.abs(Math.round(cx * 7 + cy * 13)) % 10) / 10) * 1.2
  const delay = (Math.abs(Math.round(cx * 3 + cy * 5)) % 28) / 10
  return (
    <g
      className="plant-leaf"
      style={{ '--leaf-angle': `${tilt.toFixed(2)}deg`, '--leaf-delay': `${delay.toFixed(1)}s` } as CSSProperties}
    >
      <g transform={`rotate(${rotate} ${cx} ${cy})`}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={color} opacity={opacity} />
        <path
          d={`M${cx - vein} ${cy} H${cx + vein} M${cx - vein * 0.36} ${cy} l${-rib} ${-rib} M${cx - vein * 0.36} ${cy} l${-rib} ${rib} M${cx + vein * 0.22} ${cy} l${rib * 0.8} ${-rib * 0.8} M${cx + vein * 0.22} ${cy} l${rib * 0.8} ${rib * 0.8}`}
          fill="none"
          stroke="#FFFDF8"
          strokeOpacity="0.55"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>
    </g>
  )
}

type BlossomProps = {
  x: number
  y: number
  petals: number
  ring: number
  size: number
  color: string
  opacity?: number
}

/** A ring of round petals around a point. Add a centre circle separately. */
function Blossom({ x, y, petals, ring, size, color, opacity = 0.88 }: BlossomProps) {
  const step = (Math.PI * 2) / petals
  const start = -Math.PI / 2 + step / 2
  return (
    <g className="plant-bloom">
      {Array.from({ length: petals }, (_, index) => {
        const angle = start + step * index
        return (
          <circle
            key={index}
            cx={x + Math.cos(angle) * ring}
            cy={y + Math.sin(angle) * ring}
            r={size}
            fill={color}
            opacity={opacity}
          />
        )
      })}
    </g>
  )
}

function Bud({ x, y, color, scale = 1 }: { x: number; y: number; color: string; scale?: number }) {
  return (
    <g className="plant-bloom">
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <path d="M0 -11 C 7 -6, 7.5 2, 0 7 C -7.5 2, -7 -6, 0 -11 Z" fill={color} />
        <path
          d="M0 -11 C 3 -7, 3.4 0, 0 7 M0 -11 C -3 -7, -3.4 0, 0 7"
          fill="none"
          stroke="#FFFDF8"
          strokeOpacity="0.45"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path d="M-6 3 C -9 0, -8 -4, -6 -5 C -4 -3, -4 1, -3 4 Z" fill="#4F7A5C" opacity="0.9" />
        <path d="M6 3 C 9 0, 8 -4, 6 -5 C 4 -3, 4 1, 3 4 Z" fill="#4F7A5C" opacity="0.9" />
      </g>
    </g>
  )
}

function Floret({ x, y, scale = 1, color = CREAM }: { x: number; y: number; scale?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="plant-bloom">
        <Blossom x={0} y={0} petals={5} ring={4.4} size={3.7} color={color} />
        <circle cx="0" cy="0" r="2.7" fill={GOLD} />
      </g>
    </g>
  )
}

function Sparkle({ x, y, size }: { x: number; y: number; size: number }) {
  const inner = size * 0.2
  return (
    <path
      d={`M0 ${-size} C ${inner} ${-inner}, ${inner} ${-inner}, ${size} 0 C ${inner} ${inner}, ${inner} ${inner}, 0 ${size} C ${-inner} ${inner}, ${-inner} ${inner}, ${-size} 0 C ${-inner} ${-inner}, ${-inner} ${-inner}, 0 ${-size} Z`}
      transform={`translate(${x} ${y})`}
      fill={GOLD}
    />
  )
}

/** A soft patch of soil for plants rooted straight in the garden field. */
function GroundSoil() {
  return (
    <g>
      <ellipse cx="70" cy="124" rx="25" ry="4.6" fill="#3D2C1E" opacity="0.35" />
      <ellipse cx="70" cy="122.5" rx="19" ry="3.4" fill="#6F5238" />
      <ellipse cx="63" cy="121.8" rx="5" ry="1.4" fill="#8B6A4F" opacity="0.85" />
      <circle cx="82" cy="124" r="1.6" fill="#8B6A4F" opacity="0.8" />
    </g>
  )
}

/** A small terracotta pot with a soil line where every plant takes root. */
function Pot() {
  return (
    <g>
      <ellipse cx="70" cy="147" rx="35" ry="4.6" fill="#E7DDCA" />
      <path d="M51 131 L58 145.5 Q70 149 82 145.5 L89 131 Z" fill="#C27C57" />
      <path d="M60 133 L64.5 143.5" stroke="#FFF4E4" strokeOpacity="0.32" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="46" y="121" width="48" height="10.5" rx="4.5" fill="#D3916A" />
      <path d="M50 124.2 H74" stroke="#FFF4E4" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="70" cy="122" rx="21.5" ry="3.3" fill="#6B5140" />
    </g>
  )
}

function Seed({ color }: { color: string }) {
  return (
    <g>
      <ellipse cx="70" cy="113" rx="5.6" ry="8" fill={color} transform="rotate(-18 70 113)" />
      <path d="M70 105 C 70 100, 73 96, 77 93" fill="none" stroke={STEM} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M69 104 C 67 99, 64 96, 60 94" fill="none" stroke={STEM} strokeWidth="2.4" strokeLinecap="round" />
      <Leaf cx={81} cy={91} rx={8} ry={3.8} rotate={-35} color={STEM} opacity={0.9} />
      <Leaf cx={56} cy={92} rx={8} ry={3.8} rotate={35} color={STEM} opacity={0.9} />
    </g>
  )
}

/* ---------------------------------- Flower --------------------------------- */

function FlowerGrow({ level, color }: GrowProps) {
  const h = PLANT_HEIGHTS[level]
  const topY = BASE_Y - h
  const stem = `M70 ${BASE_Y} C ${level === 5 ? 64 : 66} ${BASE_Y - h * 0.34}, ${level === 5 ? 75 : 74} ${BASE_Y - h * 0.66}, 70 ${level === 3 ? topY + 6 : topY + 2}`

  if (level === 1) {
    return (
      <g>
        <path d={`M70 ${BASE_Y} C 68 ${BASE_Y - h * 0.4}, 72 ${BASE_Y - h * 0.7}, 70 ${topY}`} fill="none" stroke={STEM} strokeWidth="3" strokeLinecap="round" />
        <Leaf cx={61} cy={topY + 9} rx={12} rotate={38} color={color} />
        <Leaf cx={79} cy={topY + 9} rx={12} rotate={-38} color={color} />
      </g>
    )
  }

  if (level === 2) {
    return (
      <g>
        <path d={stem} fill="none" stroke={STEM} strokeWidth="3" strokeLinecap="round" />
        <Leaf cx={59} cy={BASE_Y - h * 0.38} rx={13} rotate={32} color={color} />
        <Leaf cx={81} cy={BASE_Y - h * 0.38} rx={13} rotate={-32} color={color} />
        <Leaf cx={62} cy={topY + 8} rx={10} rotate={44} color={color} />
        <Leaf cx={78} cy={topY + 8} rx={10} rotate={-44} color={color} />
      </g>
    )
  }

  const leafCount = level === 5 ? 5 : 4
  const leafSpecs = [
    { t: 0.16, rx: 14, side: 1 },
    { t: 0.32, rx: 13.5, side: -1 },
    { t: 0.48, rx: 12.5, side: 1 },
    { t: 0.64, rx: 11.5, side: -1 },
    { t: 0.8, rx: 10, side: 1 },
  ].slice(0, leafCount)

  const rightAttach = { x: 85, y: BASE_Y - h * 0.52 - 8 }
  const leftAttach = { x: 54, y: BASE_Y - h * 0.68 - 6 }

  return (
    <g>
      <path d={stem} fill="none" stroke={STEM} strokeWidth="3.2" strokeLinecap="round" />
      {leafSpecs.map((leaf, index) => (
        <Leaf
          key={index}
          cx={70 + leaf.side * leaf.rx * 0.82}
          cy={BASE_Y - h * leaf.t}
          rx={leaf.rx}
          rotate={leaf.side === 1 ? -32 : 32}
          color={color}
        />
      ))}

      {level === 3 && <Bud x={70} y={topY} color={color} />}

      {level === 4 && (
        <>
          <Blossom x={70} y={topY} petals={5} ring={8.5} size={6.6} color={color} />
          <circle cx="70" cy={topY} r="5" fill={GOLD} />
        </>
      )}

      {level === 5 && (
        <>
          <path d={`M70 ${BASE_Y - h * 0.52} L ${rightAttach.x} ${rightAttach.y}`} stroke={STEM} strokeWidth="2.2" strokeLinecap="round" />
          <path d={`M70 ${BASE_Y - h * 0.68} L ${leftAttach.x} ${leftAttach.y}`} stroke={STEM} strokeWidth="2.2" strokeLinecap="round" />
          <Bud x={rightAttach.x} y={rightAttach.y - 5} color={color} scale={0.62} />
          <Bud x={leftAttach.x} y={leftAttach.y - 5} color={color} scale={0.58} />
          <Blossom x={70} y={topY} petals={6} ring={11} size={7.4} color={color} />
          <Blossom x={70} y={topY} petals={5} ring={5.4} size={4.4} color={CREAM} opacity={0.85} />
          <circle cx="70" cy={topY} r="5.2" fill={GOLD} />
        </>
      )}
    </g>
  )
}

/* ----------------------------------- Herb ---------------------------------- */

const HERB_STEMS = [
  null,
  { count: 1, spread: 0, height: 34 },
  { count: 3, spread: 0.5, height: 52 },
  { count: 5, spread: 0.8, height: 68 },
  { count: 5, spread: 0.88, height: 82 },
  { count: 7, spread: 1, height: 94 },
] as const

function HerbGrow({ level, color }: GrowProps) {
  const spec = HERB_STEMS[level]
  if (!spec) return null

  const stems = Array.from({ length: spec.count }, (_, index) => {
    const k = spec.count === 1 ? 0 : (index / (spec.count - 1)) * 2 - 1
    const angle = k * spec.spread
    const height = spec.height * (1 - 0.26 * Math.abs(k))
    const endX = 70 + Math.sin(angle) * height * 0.72
    const endY = BASE_Y - Math.cos(angle) * height
    const ctrlX = 70 + Math.sin(angle) * height * 0.18
    const ctrlY = BASE_Y - height * 0.58
    const side = k === 0 ? (index % 2 === 0 ? 1 : -1) : Math.sign(k)
    const t = 0.58
    const midX = (1 - t) * (1 - t) * 70 + 2 * (1 - t) * t * ctrlX + t * t * endX
    const midY = (1 - t) * (1 - t) * BASE_Y + 2 * (1 - t) * t * ctrlY + t * t * endY
    const blooms = level >= 4 && Math.abs(k) <= (level === 4 ? 0.5 : 0.7)
    return { index, k, angle, endX, endY, ctrlX, ctrlY, side, midX, midY, blooms }
  })

  const leafRx = 8 + level * 0.9

  return (
    <g>
      {stems.map((stem) => (
        <path
          key={`stem-${stem.index}`}
          d={`M70 ${BASE_Y} Q ${stem.ctrlX} ${stem.ctrlY} ${stem.endX} ${stem.endY}`}
          fill="none"
          stroke={STEM}
          strokeWidth={level === 1 ? 3 : 2.7}
          strokeLinecap="round"
        />
      ))}

      {stems.map((stem) => (
        <Leaf
          key={`side-${stem.index}`}
          cx={stem.midX + stem.side * (5.5 + level * 0.7)}
          cy={stem.midY - 1}
          rx={6.5 + level * 0.9}
          rotate={stem.side === 1 ? -28 : 28}
          color={color}
        />
      ))}

      {stems.map((stem) => (
        <g key={`tip-${stem.index}`}>
          <Leaf cx={stem.endX - 7} cy={stem.endY + 2} rx={leafRx} rotate={40} color={color} />
          <Leaf cx={stem.endX + 7} cy={stem.endY + 2} rx={leafRx} rotate={-40} color={color} />
        </g>
      ))}

      {level === 3 &&
        stems
          .filter((stem) => stem.k === 0)
          .map((stem) => <Bud key={`bud-${stem.index}`} x={stem.endX} y={stem.endY - 7} color={color} scale={0.82} />)}

      {level >= 4 &&
        stems
          .filter((stem) => stem.blooms)
          .map((stem) => (
            <g key={`bloom-${stem.index}`}>
              <Blossom
                x={stem.endX}
                y={stem.endY - 8}
                petals={5}
                ring={level === 5 ? 6.2 : 5.4}
                size={level === 5 ? 5.2 : 4.6}
                color={color}
              />
              <circle cx={stem.endX} cy={stem.endY - 8} r={level === 5 ? 3.6 : 3.2} fill={GOLD} />
            </g>
          ))}
    </g>
  )
}

/* ----------------------------------- Vine ---------------------------------- */

function vineX(t: number, sway: number): number {
  return 70 + sway * Math.sin(t * Math.PI * 2)
}

const VINE_LEAVES: Record<number, { ts: number[]; rx: number }> = {
  2: { ts: [0.22, 0.42, 0.62, 0.82], rx: 11 },
  3: { ts: [0.18, 0.36, 0.54, 0.72, 0.88], rx: 12 },
  4: { ts: [0.18, 0.36, 0.54, 0.72, 0.88], rx: 13 },
  5: { ts: [0.15, 0.3, 0.45, 0.6, 0.75, 0.88], rx: 13 },
}

function VineGrow({ level, color }: GrowProps) {
  const h = PLANT_HEIGHTS[level]
  const topY = BASE_Y - h

  if (level === 1) {
    return (
      <g>
        <path d={`M70 ${BASE_Y} Q 74 ${BASE_Y - h * 0.55} 70 ${topY}`} fill="none" stroke={STEM} strokeWidth="3" strokeLinecap="round" />
        <Leaf cx={61} cy={topY + 11} rx={11} rotate={36} color={color} />
        <Leaf cx={79} cy={topY + 11} rx={11} rotate={-36} color={color} />
      </g>
    )
  }

  const sway = level === 2 ? 7 : 11
  const points: string[] = []
  for (let step = 0; step <= 16; step += 1) {
    const t = step / 16
    points.push(`${vineX(t, sway).toFixed(1)} ${(BASE_Y - h * t).toFixed(1)}`)
  }
  const leaves = VINE_LEAVES[level] ?? VINE_LEAVES[2]

  return (
    <g>
      {level === 5 && (
        <g>
          <path d={`M70 ${BASE_Y} C 60 ${BASE_Y - 10}, 48 ${BASE_Y - 22}, 44 86`} fill="none" stroke={STEM} strokeWidth="2.4" strokeLinecap="round" />
          <Leaf cx={57} cy={110} rx={10} rotate={40} color={color} />
          <Leaf cx={42} cy={97} rx={9} rotate={34} color={color} />
          <Blossom x={44} y={82} petals={5} ring={5} size={4.2} color={color} />
          <circle cx="44" cy="82" r="3" fill={GOLD} />
        </g>
      )}

      <path d={`M${points.join(' L')}`} fill="none" stroke={STEM} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />

      {leaves.ts.map((t, index) => {
        const side = index % 2 === 0 ? 1 : -1
        return (
          <Leaf
            key={index}
            cx={vineX(t, sway) + side * leaves.rx * 0.72}
            cy={BASE_Y - h * t - 1}
            rx={leaves.rx - index * 0.4}
            rotate={side === 1 ? -34 : 34}
            color={color}
          />
        )
      })}

      {level === 2 && (
        <path
          d={`M70 ${topY} C 77 ${topY - 6}, 83 ${topY + 1}, 78 ${topY + 6} C 75 ${topY + 9}, 71 ${topY + 6}, 73 ${topY + 2}`}
          fill="none"
          stroke={STEM}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}

      {level === 3 && <Bud x={70} y={topY + 2} color={color} scale={0.9} />}

      {level === 4 && (
        <>
          <Blossom x={70} y={topY - 2} petals={5} ring={8.5} size={6.4} color={color} />
          <circle cx="70" cy={topY - 2} r="4.8" fill={GOLD} />
        </>
      )}

      {level === 5 && (
        <>
          <path
            d={`M70 ${topY - 2} C 78 ${topY - 12}, 92 ${topY - 8}, 93 ${topY + 2} C 94 ${topY + 9}, 86 ${topY + 10}, 85 ${topY + 4} C 84.5 ${topY}, 89 ${topY - 1}, 90 ${topY + 3}`}
            fill="none"
            stroke={STEM}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <Blossom x={70} y={topY - 2} petals={6} ring={10.5} size={7.2} color={color} />
          <Blossom x={70} y={topY - 2} petals={5} ring={5.2} size={4.4} color={CREAM} opacity={0.85} />
          <circle cx="70" cy={topY - 2} r="5" fill={GOLD} />
        </>
      )}
    </g>
  )
}

/* ----------------------------------- Tree ---------------------------------- */

const TREE_CROWNS: Record<number, { dx: number; dy: number; r: number }[]> = {
  2: [
    { dx: 0, dy: 2, r: 13 },
    { dx: -11, dy: 8, r: 9 },
    { dx: 11, dy: 8, r: 9 },
  ],
  3: [
    { dx: 0, dy: 6, r: 17 },
    { dx: -16, dy: 14, r: 12 },
    { dx: 16, dy: 14, r: 12 },
    { dx: -8, dy: -2, r: 11 },
    { dx: 8, dy: -2, r: 11 },
  ],
  4: [
    { dx: 0, dy: 8, r: 20 },
    { dx: -20, dy: 18, r: 13 },
    { dx: 20, dy: 18, r: 13 },
    { dx: -10, dy: -2, r: 12 },
    { dx: 10, dy: -2, r: 12 },
    { dx: 0, dy: -8, r: 10 },
  ],
  5: [
    { dx: 0, dy: 10, r: 23 },
    { dx: -24, dy: 22, r: 15 },
    { dx: 24, dy: 22, r: 15 },
    { dx: -12, dy: -2, r: 14 },
    { dx: 12, dy: -2, r: 14 },
    { dx: 0, dy: -8, r: 13 },
  ],
}

const TREE_TRUNK: Record<number, { base: number; top: number; reach: number }> = {
  2: { base: 3.6, top: 2.4, reach: 6 },
  3: { base: 4.4, top: 2.8, reach: 8 },
  4: { base: 5.2, top: 3.2, reach: 10 },
  5: { base: 6.2, top: 3.6, reach: 12 },
}

function TreeGrow({ level, color }: GrowProps) {
  const h = PLANT_HEIGHTS[level]
  const topY = BASE_Y - h

  if (level === 1) {
    return (
      <g>
        <path d={`M70 ${BASE_Y} Q 68.5 ${BASE_Y - h * 0.5} 70 ${topY}`} fill="none" stroke={TRUNK} strokeWidth="3.4" strokeLinecap="round" />
        <Leaf cx={61} cy={topY + 10} rx={12} rotate={38} color={color} />
        <Leaf cx={79} cy={topY + 10} rx={12} rotate={-38} color={color} />
      </g>
    )
  }

  const crown = TREE_CROWNS[level] ?? []
  const trunk = TREE_TRUNK[level]
  const trunkTop = topY + trunk.reach
  const midY = BASE_Y - h * 0.4

  return (
    <g>
      <path
        d={`M${70 - trunk.base} ${BASE_Y} Q ${70 - trunk.base * 0.72} ${midY} ${70 - trunk.top} ${trunkTop} L${70 + trunk.top} ${trunkTop} Q ${70 + trunk.base * 0.72} ${midY} ${70 + trunk.base} ${BASE_Y} Z`}
        fill={TRUNK}
      />
      <path
        d={`M${70 - trunk.base * 0.28} ${BASE_Y - 5} Q ${70 - trunk.base * 0.22} ${midY} ${70 - trunk.top * 0.25} ${trunkTop + 6}`}
        fill="none"
        stroke="#FFF4E4"
        strokeOpacity="0.24"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {crown.map((blob, index) => (
        <circle
          key={`shade-${index}`}
          cx={70 + blob.dx}
          cy={topY + blob.dy + 3.5}
          r={blob.r + 1.5}
          fill="#4F7A5C"
          opacity="0.34"
        />
      ))}
      {crown.map((blob, index) => (
        <circle key={`crown-${index}`} cx={70 + blob.dx} cy={topY + blob.dy} r={blob.r} fill={color} opacity="0.9" />
      ))}

      {level === 3 && (
        <g>
          <circle cx="70" cy={topY + 4} r="3.4" fill={GOLD} />
          <circle cx="54" cy={topY + 12} r="3" fill={GOLD} />
          <circle cx="85" cy={topY + 9} r="3" fill={GOLD} />
        </g>
      )}

      {level === 4 && (
        <g>
          <Floret x={70} y={topY + 4} />
          <Floret x={52} y={topY + 16} scale={0.92} />
          <Floret x={88} y={topY + 14} scale={0.92} />
          <Floret x={63} y={topY - 5} scale={0.86} />
        </g>
      )}

      {level === 5 && (
        <g>
          <circle cx="44" cy={topY + 12} r="2.8" fill={GOLD} />
          <circle cx="94" cy={topY + 14} r="2.8" fill={GOLD} />
          <circle cx="58" cy={topY + 24} r="2.8" fill={GOLD} />
          <Floret x={70} y={topY + 8} scale={1.18} />
          <Floret x={48} y={topY + 22} />
          <Floret x={92} y={topY + 20} />
          <Floret x={61} y={topY - 4} scale={1.02} />
          <Floret x={81} y={topY - 3} scale={0.96} />
          <Floret x={70} y={topY + 26} scale={0.92} />
        </g>
      )}
    </g>
  )
}

/* --------------------------------- Sunflower ------------------------------- */

function SunflowerHead({ x, y, scale, color, full }: { x: number; y: number; scale: number; color: string; full?: boolean }) {
  const outer = 14
  const inner = full ? 10 : 0
  const seeds: [number, number][] = [
    [-2.6, -2],
    [2.4, -2.6],
    [0, 1.6],
    [-3.2, 2.2],
    [3.2, 1.8],
  ]
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="plant-bloom">
        {Array.from({ length: outer }, (_, index) => (
          <ellipse
            key={`petal-${index}`}
            cx="0"
            cy="-15"
            rx={4.3}
            ry={8.8}
            fill={color}
            transform={`rotate(${(360 / outer) * index})`}
          />
        ))}
        {inner > 0 &&
          Array.from({ length: inner }, (_, index) => (
            <ellipse
              key={`inner-${index}`}
              cx="0"
              cy="-9.5"
              rx={3.4}
              ry={5.8}
              fill={color}
              opacity="0.92"
              transform={`rotate(${(360 / inner) * index + 12})`}
            />
          ))}
        <circle cx="0" cy="0" r="7.2" fill="#6B4A2E" />
        <circle cx="0" cy="0" r="7.2" fill="none" stroke={GOLD} strokeOpacity="0.55" strokeWidth="1.2" />
        {seeds.map(([dx, dy], index) => (
          <circle key={`seed-${index}`} cx={dx} cy={dy} r="0.95" fill={GOLD} opacity="0.8" />
        ))}
      </g>
    </g>
  )
}

function SunflowerGrow({ level, color }: GrowProps) {
  const h = PLANT_HEIGHTS[level]
  const topY = BASE_Y - h

  if (level === 1) {
    return (
      <g>
        <path d={`M70 ${BASE_Y} Q 68 ${BASE_Y - h * 0.5} 70 ${topY}`} fill="none" stroke={STEM} strokeWidth="3.2" strokeLinecap="round" />
        <Leaf cx={59} cy={topY + 11} rx={13} rotate={34} color={color} />
        <Leaf cx={81} cy={topY + 11} rx={13} rotate={-34} color={color} />
      </g>
    )
  }

  const stem = `M70 ${BASE_Y} Q ${level === 5 ? 66 : 68} ${BASE_Y - h * 0.52} 70 ${topY}`
  const leafCount = level === 2 ? 2 : level === 3 ? 3 : 4
  const leaves = [
    { t: 0.16, rx: 16, side: 1 },
    { t: 0.34, rx: 15, side: -1 },
    { t: 0.5, rx: 13.5, side: 1 },
    { t: 0.64, rx: 12, side: -1 },
  ].slice(0, leafCount)
  const sideBud = { x: 88, y: BASE_Y - h * 0.58 - 14 }

  return (
    <g>
      <path d={stem} fill="none" stroke={STEM} strokeWidth="3.6" strokeLinecap="round" />
      {leaves.map((leaf, index) => (
        <Leaf
          key={index}
          cx={70 + leaf.side * leaf.rx * 0.8}
          cy={BASE_Y - h * leaf.t}
          rx={leaf.rx}
          rotate={leaf.side === 1 ? -30 : 30}
          color={color}
        />
      ))}

      {level === 3 && (
        <g>
          <Leaf cx={61} cy={topY + 6} rx={9} rotate={52} color={color} />
          <Leaf cx={79} cy={topY + 6} rx={9} rotate={-52} color={color} />
          <Bud x={70} y={topY - 1} color={color} scale={0.95} />
        </g>
      )}

      {level === 4 && (
        <g>
          <Leaf cx={58} cy={topY + 10} rx={10} rotate={48} color={color} />
          <Leaf cx={82} cy={topY + 10} rx={10} rotate={-48} color={color} />
          <SunflowerHead x={70} y={topY} scale={0.78} color={color} />
        </g>
      )}

      {level === 5 && (
        <g>
          <path d={`M70 ${BASE_Y - h * 0.58} L ${sideBud.x - 4} ${sideBud.y + 6}`} stroke={STEM} strokeWidth="2.2" strokeLinecap="round" />
          <Leaf cx={sideBud.x + 4} cy={sideBud.y + 8} rx={9} rotate={-40} color={color} />
          <Bud x={sideBud.x} y={sideBud.y - 4} color={color} scale={0.58} />
          <Leaf cx={55} cy={topY + 12} rx={11} rotate={50} color={color} />
          <Leaf cx={85} cy={topY + 12} rx={11} rotate={-50} color={color} />
          <SunflowerHead x={70} y={topY} scale={1.1} color={color} full />
        </g>
      )}
    </g>
  )
}

/* ---------------------------------- Cactus --------------------------------- */

const CACTUS_HEIGHTS = [0, 24, 38, 54, 70, 86]
const CACTUS_WIDTHS = [0, 15, 20, 25, 29, 33]

function CactusGrow({ level, color }: GrowProps) {
  const h = CACTUS_HEIGHTS[level]
  const half = CACTUS_WIDTHS[level] / 2
  const top = BASE_Y - h
  const body = `M${70 - half} ${BASE_Y} L${70 - half} ${top + half} Q${70 - half} ${top} 70 ${top} Q${70 + half} ${top} ${70 + half} ${top + half} L${70 + half} ${BASE_Y} Z`

  const armThick = [0, 0, 7, 9, 10, 11][level]
  const armBase = BASE_Y - h * 0.42
  const armReach = [0, 0, 9, 12, 14, 16][level]
  const armRise = [0, 0, 9, 13, 18, 23][level]
  const leftArmX = 70 - half - armReach
  const rightArmX = 70 + half + armReach
  const rightArmBase = armBase + 7
  const spineRows: number[] = []
  for (let y = top + half + 8; y < BASE_Y - 6; y += 9) spineRows.push(y)

  return (
    <g>
      {level >= 2 && (
        <path
          d={`M${70 - half - 1} ${armBase} H${leftArmX} V${armBase - armRise}`}
          fill="none"
          stroke={color}
          strokeWidth={armThick}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {level >= 3 && (
        <path
          d={`M${70 + half + 1} ${rightArmBase} H${rightArmX} V${rightArmBase - armRise + 2}`}
          fill="none"
          stroke={color}
          strokeWidth={armThick}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      <path d={body} fill={color} />
      <path
        d={`M${70 - half} ${BASE_Y - 2} L${70 - half} ${top + half} Q${70 - half} ${top} 70 ${top}`}
        fill="none"
        stroke="#FFFDF8"
        strokeOpacity="0.18"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d={`M${70 - half * 0.4} ${top + half + 4} L${70 - half * 0.4} ${BASE_Y - 4} M${70 + half * 0.4} ${top + half + 4} L${70 + half * 0.4} ${BASE_Y - 4}`}
        fill="none"
        stroke="#FFFDF8"
        strokeOpacity="0.22"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {spineRows.map((y, index) => (
        <path
          key={index}
          d={`M${70 - half} ${y} l-3 -2 M${70 - half} ${y} l-3 2 M${70 + half} ${y} l3 -2 M${70 + half} ${y} l3 2`}
          fill="none"
          stroke={CREAM}
          strokeOpacity="0.85"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      ))}

      {level === 1 && (
        <g fill={CREAM} opacity="0.85">
          <circle cx="66" cy={top + 8} r="1" />
          <circle cx="74" cy={top + 12} r="1" />
          <circle cx="70" cy={top + 18} r="1" />
        </g>
      )}

      {level === 3 && (
        <g>
          <circle cx={leftArmX} cy={armBase - armRise - 3} r="4.4" fill="none" stroke={GOLD} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {level === 4 && (
        <g>
          <Bud x={70} y={top - 3} color={GOLD} scale={0.88} />
          <Bud x={leftArmX} y={armBase - armRise - 4} color={GOLD} scale={0.55} />
        </g>
      )}

      {level === 5 && (
        <g>
          <Blossom x={leftArmX} y={armBase - armRise - 5} petals={5} ring={4.4} size={3.6} color={GOLD} />
          <circle cx={leftArmX} cy={armBase - armRise - 5} r="2.4" fill={CREAM} />
          <Blossom x={70} y={top - 5} petals={7} ring={7} size={5.4} color={GOLD} />
          <Blossom x={70} y={top - 5} petals={5} ring={3.6} size={3.4} color={CREAM} />
          <circle cx="70" cy={top - 5} r="3.2" fill="#C9663F" />
        </g>
      )}
    </g>
  )
}

/* ----------------------------------- Fern ---------------------------------- */

type Frond = { bx: number; tipX: number; tipY: number; bend: number }

const FERN_FRONDS: Record<number, Frond[]> = {
  1: [{ bx: 70, tipX: 75, tipY: 88, bend: 5 }],
  2: [
    { bx: 70, tipX: 70, tipY: 72, bend: 0 },
    { bx: 66, tipX: 48, tipY: 82, bend: -7 },
    { bx: 74, tipX: 92, tipY: 82, bend: 7 },
  ],
  3: [
    { bx: 70, tipX: 70, tipY: 58, bend: 0 },
    { bx: 66, tipX: 50, tipY: 66, bend: -8 },
    { bx: 74, tipX: 90, tipY: 66, bend: 8 },
    { bx: 62, tipX: 34, tipY: 84, bend: -11 },
    { bx: 78, tipX: 106, tipY: 84, bend: 11 },
  ],
  4: [
    { bx: 70, tipX: 70, tipY: 46, bend: 0 },
    { bx: 66, tipX: 48, tipY: 56, bend: -10 },
    { bx: 74, tipX: 92, tipY: 56, bend: 10 },
    { bx: 62, tipX: 30, tipY: 78, bend: -15 },
    { bx: 78, tipX: 110, tipY: 78, bend: 15 },
  ],
  5: [
    { bx: 70, tipX: 70, tipY: 36, bend: 0 },
    { bx: 66, tipX: 48, tipY: 46, bend: -11 },
    { bx: 74, tipX: 92, tipY: 46, bend: 11 },
    { bx: 62, tipX: 30, tipY: 64, bend: -17 },
    { bx: 78, tipX: 110, tipY: 64, bend: 17 },
    { bx: 58, tipX: 20, tipY: 90, bend: -22 },
    { bx: 82, tipX: 120, tipY: 90, bend: 22 },
  ],
}

function Fiddlehead({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M0 0 C -1 -15, 2 -27, 11 -30 C 20 -33, 26 -23, 22 -16 C 19 -10, 12 -11, 11 -16 C 10 -20, 14 -22, 16 -19"
        fill="none"
        stroke={STEM}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <Leaf cx={4} cy={-20} rx={6.5} rotate={-58} color="#4F7A5C" opacity={0.9} />
    </g>
  )
}

function FernGrow({ level, color }: GrowProps) {
  const fronds = FERN_FRONDS[level] ?? []
  const leafletCount = Math.min(14, 7 + level)

  const drawn = fronds.map((frond, frondIndex) => {
    const p0x = frond.bx
    const p0y = BASE_Y
    const cx = frond.tipX + frond.bend
    const cy = frond.tipY + (BASE_Y - frond.tipY) * 0.42
    const curve = `M${p0x} ${p0y} Q ${cx} ${cy} ${frond.tipX} ${frond.tipY}`
    const leaflets: { x: number; y: number; rx: number; rotate: number; side: number }[] = []

    for (let step = 0; step < leafletCount; step += 1) {
      const t = 0.16 + (step / (leafletCount - 1)) * 0.76
      const x = (1 - t) * (1 - t) * p0x + 2 * (1 - t) * t * cx + t * t * frond.tipX
      const y = (1 - t) * (1 - t) * p0y + 2 * (1 - t) * t * cy + t * t * frond.tipY
      const dx = 2 * (1 - t) * (cx - p0x) + 2 * t * (frond.tipX - cx)
      const dy = 2 * (1 - t) * (cy - p0y) + 2 * t * (frond.tipY - cy)
      const length = Math.hypot(dx, dy) || 1
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI
      const rx = 8.4 * (1 - t * 0.55) * (0.82 + level * 0.04)
      const nx = -dy / length
      const ny = dx / length

      for (const side of [1, -1] as const) {
        leaflets.push({
          x: x + nx * side * rx * 0.6,
          y: y + ny * side * rx * 0.6,
          rx,
          rotate: angle + side * 58,
          side,
        })
      }
    }

    return { frondIndex, curve, leaflets }
  })

  return (
    <g>
      {level >= 4 && <Fiddlehead x={50} y={BASE_Y} scale={level === 5 ? 0.92 : 0.8} />}
      {level === 5 && <Fiddlehead x={91} y={BASE_Y} scale={0.74} />}

      {drawn.map(({ frondIndex, curve }) => (
        <path key={`rachis-${frondIndex}`} d={curve} fill="none" stroke={STEM} strokeWidth={2.4} strokeLinecap="round" />
      ))}

      {drawn.map(({ frondIndex, leaflets }) =>
        leaflets.map((leaflet, index) => (
          <Leaf
            key={`leaflet-${frondIndex}-${index}`}
            cx={leaflet.x}
            cy={leaflet.y}
            rx={leaflet.rx}
            ry={leaflet.rx * 0.4}
            rotate={leaflet.rotate}
            color={color}
            opacity={leaflet.side === 1 ? 0.94 : 0.84}
          />
        )),
      )}

      {level === 5 && (
        <g fill={GOLD}>
          <circle cx="26" cy="70" r="1.9" />
          <circle cx="114" cy="70" r="1.9" />
          <circle cx="70" cy="40" r="2" />
          <circle cx="42" cy="52" r="1.6" />
          <circle cx="98" cy="52" r="1.6" />
        </g>
      )}
    </g>
  )
}

/* -------------------------------- Berry bush ------------------------------- */

const BERRY_BUSHES: Record<number, { cy: number; blobs: { dx: number; dy: number; r: number }[] }> = {
  2: {
    cy: 112,
    blobs: [
      { dx: 0, dy: 2, r: 14 },
      { dx: -13, dy: 10, r: 11 },
      { dx: 13, dy: 10, r: 11 },
    ],
  },
  3: {
    cy: 108,
    blobs: [
      { dx: 0, dy: 0, r: 18 },
      { dx: -18, dy: 12, r: 13 },
      { dx: 18, dy: 12, r: 13 },
      { dx: -9, dy: -7, r: 12 },
      { dx: 9, dy: -7, r: 12 },
    ],
  },
  4: {
    cy: 106,
    blobs: [
      { dx: 0, dy: 2, r: 22 },
      { dx: -22, dy: 16, r: 15 },
      { dx: 22, dy: 16, r: 15 },
      { dx: -12, dy: -6, r: 14 },
      { dx: 12, dy: -6, r: 14 },
      { dx: 0, dy: -12, r: 12 },
    ],
  },
  5: {
    cy: 104,
    blobs: [
      { dx: 0, dy: 4, r: 24 },
      { dx: -26, dy: 18, r: 16 },
      { dx: 26, dy: 18, r: 16 },
      { dx: -14, dy: -4, r: 15 },
      { dx: 14, dy: -4, r: 15 },
      { dx: 0, dy: -12, r: 14 },
      { dx: -8, dy: 12, r: 12 },
      { dx: 8, dy: 12, r: 12 },
    ],
  },
}

const BERRY_SPOTS: Record<number, [number, number][]> = {
  4: [
    [-14, 8],
    [10, 2],
    [20, 18],
    [-2, -2],
  ],
  5: [
    [-18, 6],
    [-4, -4],
    [8, 6],
    [22, 14],
    [-24, 20],
    [4, 22],
    [16, -2],
    [-10, 20],
  ],
}

const BERRY_FLOWERS: Record<number, [number, number][]> = {
  4: [
    [0, -10],
    [-20, 12],
    [18, 8],
  ],
  5: [
    [-8, -12],
    [20, 6],
    [-26, 16],
  ],
}

function BerryGrow({ level, color }: GrowProps) {
  const h = PLANT_HEIGHTS[level]
  const topY = BASE_Y - h

  if (level === 1) {
    return (
      <g>
        <path d={`M70 ${BASE_Y} Q 68 ${BASE_Y - h * 0.5} 70 ${topY}`} fill="none" stroke={TRUNK} strokeWidth="3.2" strokeLinecap="round" />
        <Leaf cx={59} cy={topY + 11} rx={13} rotate={36} color={color} />
        <Leaf cx={81} cy={topY + 11} rx={13} rotate={-36} color={color} />
        <circle cx="70" cy={topY} r="3.2" fill={color} opacity="0.85" />
      </g>
    )
  }

  const bush = BERRY_BUSHES[level]
  if (!bush) return null
  const berries = BERRY_SPOTS[level] ?? []
  const flowers = BERRY_FLOWERS[level] ?? []

  return (
    <g>
      <path d={`M70 ${BASE_Y} L70 ${bush.cy + 4}`} stroke={TRUNK} strokeWidth="4.2" strokeLinecap="round" />

      {bush.blobs.map((blob, index) => (
        <circle
          key={`shade-${index}`}
          cx={70 + blob.dx}
          cy={bush.cy + blob.dy + 3.5}
          r={blob.r + 1.5}
          fill="#4F7A5C"
          opacity="0.32"
        />
      ))}
      {bush.blobs.map((blob, index) => (
        <circle key={`blob-${index}`} cx={70 + blob.dx} cy={bush.cy + blob.dy} r={blob.r} fill={color} opacity="0.92" />
      ))}
      {bush.blobs.slice(0, 3).map((blob, index) => (
        <Leaf
          key={`leaf-${index}`}
          cx={70 + blob.dx * 0.72}
          cy={bush.cy + blob.dy - blob.r * 0.34}
          rx={blob.r * 0.44}
          rotate={blob.dx === 0 ? 0 : blob.dx < 0 ? 32 : -32}
          color="#FFFFFF"
          opacity={0.14}
        />
      ))}

      {level === 3 && (
        <g fill={CREAM} opacity="0.92">
          <circle cx="62" cy={bush.cy - 6} r="2.4" />
          <circle cx="80" cy={bush.cy + 2} r="2.2" />
          <circle cx="52" cy={bush.cy + 12} r="2.2" />
          <circle cx="88" cy={bush.cy + 14} r="2.4" />
        </g>
      )}

      {flowers.map(([dx, dy], index) => (
        <Floret key={`floret-${index}`} x={70 + dx} y={bush.cy + dy} scale={level === 5 ? 0.92 : 0.82} color={CREAM} />
      ))}

      {berries.map(([dx, dy], index) => (
        <g key={`berry-${index}`}>
          <circle cx={70 + dx} cy={bush.cy + dy} r="3.6" fill={GOLD} />
          <circle cx={70 + dx - 1.1} cy={bush.cy + dy - 1.1} r="1.1" fill="#FFF8E6" opacity="0.85" />
        </g>
      ))}
    </g>
  )
}

/** A rare butterfly or bee that visits a grown plant now and then. */
function PlantVisitor({ level }: { level: number }) {
  const [visit] = useState(() => ({
    show: Math.random() < (level >= 5 ? 0.7 : 0.45),
    delay: 2 + Math.random() * 16,
    kind: Math.random() < 0.55 ? 'butterfly' : 'bee',
  }))
  if (!visit.show) return null
  const isBee = visit.kind === 'bee'
  return (
    <g className="plant-visitor" aria-hidden="true" style={{ animationDelay: `${visit.delay.toFixed(1)}s` }}>
      <g className="visitor-wings">
        {isBee ? (
          <>
            <ellipse cx="-2.6" cy="-2.4" rx="2.8" ry="1.6" fill="#FFFDF8" opacity="0.7" transform="rotate(-28 -2.6 -2.4)" />
            <ellipse cx="2.6" cy="-2.4" rx="2.8" ry="1.6" fill="#FFFDF8" opacity="0.7" transform="rotate(28 2.6 -2.4)" />
            <ellipse cx="0" cy="0" rx="3.4" ry="2.3" fill={GOLD} />
            <path d="M-0.9 -2.2 V2.2 M0.9 -2.2 V2.2" stroke="#6B4A2E" strokeWidth="0.8" />
          </>
        ) : (
          <>
            <ellipse cx="-3" cy="-1.6" rx="3.2" ry="2.1" fill={GOLD} opacity="0.9" transform="rotate(-24 -3 -1.6)" />
            <ellipse cx="3" cy="-1.6" rx="3.2" ry="2.1" fill={GOLD} opacity="0.9" transform="rotate(24 3 -1.6)" />
            <ellipse cx="-2.4" cy="1.4" rx="2.2" ry="1.5" fill={CREAM} opacity="0.9" transform="rotate(20 -2.4 1.4)" />
            <ellipse cx="2.4" cy="1.4" rx="2.2" ry="1.5" fill={CREAM} opacity="0.9" transform="rotate(-20 2.4 1.4)" />
            <line x1="0" y1="-2.4" x2="0" y2="2" stroke="#6B4A2E" strokeWidth="0.9" strokeLinecap="round" />
          </>
        )}
      </g>
    </g>
  )
}

export type PlantPulse = 'none' | 'full' | 'tiny' | 'bloom'

type PlantProps = {
  stage: number
  color: string
  kind?: PlantKind
  /** Show sparkles when the latest check-in was a tiny step. */
  tiny?: boolean
  /** Play a short growth motion when a check-in is logged, or a bloom when a stage is reached. */
  pulse?: PlantPulse
  /** Today's energy level. Low sways slower; bright is bouncier. */
  energy?: Energy
  /** Sway start offset in seconds, so plants do not move together. */
  swayDelay?: number
  /** Turn off the always-on motion for this plant. */
  animate?: boolean
  /** Show a rare butterfly or bee on grown plants. */
  visitors?: boolean
  /** Lean up while the full button is held down. */
  hold?: boolean
  /** Draw the plant rooted in soil without a pot, for the garden field. */
  ground?: boolean
  className?: string
}

/**
 * A hand-built plant that grows through six stages in eight kinds:
 * a flower, a herb, a vine, a tree, a sunflower, a cactus, a fern or a berry bush.
 */
export function Plant({
  stage,
  color,
  kind = 'flower',
  tiny = false,
  pulse = 'none',
  ground = false,
  className = '',
  energy,
  swayDelay = 0,
  animate = true,
  visitors = true,
  hold = false,
}: PlantProps) {
  const level = Math.max(0, Math.min(5, Math.round(stage)))
  const grow =
    level === 0 ? (
      <Seed color={color} />
    ) : kind === 'tree' ? (
      <TreeGrow level={level} color={color} />
    ) : kind === 'vine' ? (
      <VineGrow level={level} color={color} />
    ) : kind === 'herb' ? (
      <HerbGrow level={level} color={color} />
    ) : kind === 'sunflower' ? (
      <SunflowerGrow level={level} color={color} />
    ) : kind === 'cactus' ? (
      <CactusGrow level={level} color={color} />
    ) : kind === 'fern' ? (
      <FernGrow level={level} color={color} />
    ) : kind === 'berry' ? (
      <BerryGrow level={level} color={color} />
    ) : (
      <FlowerGrow level={level} color={color} />
    )

  const svgRef = useRef<SVGSVGElement>(null)
  const wobbleTimer = useRef<number | null>(null)
  const wobbleFrame = useRef<number | null>(null)
  const [onScreen, setOnScreen] = useState(true)
  const [wobble, setWobble] = useState(false)

  // Pause the always-on motion while the plant is off screen, to keep phones fast.
  useEffect(() => {
    if (!animate || typeof IntersectionObserver === 'undefined') return
    const node = svgRef.current
    if (!node) return
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) setOnScreen(entry.isIntersecting)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [animate])

  useEffect(
    () => () => {
      if (wobbleTimer.current !== null) window.clearTimeout(wobbleTimer.current)
      if (wobbleFrame.current !== null) window.cancelAnimationFrame(wobbleFrame.current)
    },
    [],
  )

  // A small bounce when the plant is tapped. A quick second tap restarts it.
  const wobbleNow = () => {
    if (!animate) return
    if (wobbleTimer.current !== null) window.clearTimeout(wobbleTimer.current)
    if (wobbleFrame.current !== null) window.cancelAnimationFrame(wobbleFrame.current)
    setWobble(false)
    wobbleFrame.current = window.requestAnimationFrame(() => {
      setWobble(true)
      wobbleTimer.current = window.setTimeout(() => setWobble(false), 680)
    })
  }

  return (
    <svg
      ref={svgRef}
      viewBox={ground ? '0 40 140 100' : '0 0 140 150'}
      className={`plant-art ${className}`}
      style={{ ...habitStyle(color), '--sway-delay': `${swayDelay}s` } as CSSProperties}
      role="img"
      aria-label={`Plant growth: stage ${level} of 5, ${PLANT_KIND_LABELS[kind]}`}
      data-kind={kind}
      data-pulse={pulse}
      data-energy={energy}
      data-onscreen={onScreen ? 'true' : 'false'}
      data-static={animate ? undefined : 'true'}
      data-hold={hold ? 'true' : undefined}
      data-wobble={wobble ? 'true' : undefined}
      onClick={wobbleNow}
    >
      <g className="plant-sway">{grow}</g>
      {ground ? <GroundSoil /> : <Pot />}
      {animate && visitors && level >= 4 && <PlantVisitor level={level} />}
      {tiny && (
        <g className="plant-sparkles">
          <Sparkle x={119} y={30} size={6.2} />
          <Sparkle x={110} y={47} size={3.6} />
          <Sparkle x={127} y={47} size={2.8} />
        </g>
      )}
    </svg>
  )
}

type RingProps = {
  value: number
  size?: number
  stroke?: number
  color?: string
  track?: string
  children?: ReactNode
}

/** A circular progress ring. `value` is a ratio from 0 to 1. */
export function ProgressRing({ value, size = 124, stroke = 10, color = 'var(--moss)', track = '#E8E1D4', children }: RingProps) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(1, value))

  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  )
}

type ModalProps = {
  eyebrow: string
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}

/** Accessible dialog: Escape and backdrop close it, focus moves in and returns. */
export function Modal({ eyebrow, title, onClose, children, wide = false }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current()
    }
    document.addEventListener('keydown', handleKey)

    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className={`modal ${wide ? 'modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tend-modal-title"
        tabIndex={-1}
        ref={panelRef}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 id="tend-modal-title">{title}</h2>
          </div>
          <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Close dialog">
            <X size={20} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  )
}

export function Toast({ message, id }: { message: string | null; id?: number }) {
  return (
    <div className="toast-wrap" aria-live="polite" aria-atomic="true">
      {message && (
        <div className="toast" key={id}>
          <LeafIcon size={15} aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}
    </div>
  )
}
