export interface Shot {
  x: number
  y: number
  z: number
  exposure: number
}

export const shots: readonly Shot[] = [
  { x: 2.1, y: 1.15, z: 5.7, exposure: 1.2 },
  { x: 2.62, y: 1.01, z: 5.48, exposure: 1.15 },
  { x: 2.91, y: .69, z: 5.39, exposure: 1.02 },
  { x: 1.66, y: 1.27, z: 5.79, exposure: 1.16 },
  { x: 2.1, y: 1.15, z: 5.7, exposure: 1.1 }
]

export const epilogueIndex = 4

export function cutDuration(from: number, to: number) {
  if (to === epilogueIndex) return 320
  if (from === 1 && to === 2) return 300
  return from === 0 && to === 1 ? 260 : 280
}

export function sampleCut(from: Shot, to: Shot, elapsed: number, duration: number, dip: number) {
  const progress = Math.max(0, Math.min(1, elapsed / duration))
  const eased = progress * progress * (3 - 2 * progress)
  const mix = (start: number, end: number) => start + (end - start) * eased
  return {
    done: progress === 1,
    remaining: 1 - eased,
    shot: {
      x: mix(from.x, to.x),
      y: mix(from.y, to.y),
      z: mix(from.z, to.z),
      exposure: mix(from.exposure, to.exposure) - dip * Math.sin(Math.PI * progress)
    }
  }
}

