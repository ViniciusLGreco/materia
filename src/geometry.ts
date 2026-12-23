import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'

const TAU = 2 * Math.PI
const SIDES = 16
export const detail = {
  complete: { ribbon: 144, stone: 54, pixelRatio: 1.75, transmission: 1 },
  light: { ribbon: 72, stone: 36, pixelRatio: 1, transmission: .42 }
} as const

function center(t: number) {
  const radius = 1 + .19 * Math.cos(3*t + .5) + .13 * Math.sin(t)
  return new Vector3(1.27 * radius * Math.cos(t), 1.11 * radius * Math.sin(t), .24 * Math.sin(2*t + .4))
}

function surfaceNormals(positions: number[], segments: number) {
  const normals = new Float32Array(positions.length)
  const along = new Vector3(), across = new Vector3(), next = new Vector3()
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < SIDES; j++) {
      const at = (i * SIDES + j) * 3
      const before = (((i + segments - 1) % segments) * SIDES + j) * 3
      const after = (((i + 1) % segments) * SIDES + j) * 3
      const left = (i * SIDES + (j + SIDES - 1) % SIDES) * 3
      const right = (i * SIDES + (j + 1) % SIDES) * 3
      along.fromArray(positions, after).sub(next.fromArray(positions, before))
      across.fromArray(positions, right).sub(next.fromArray(positions, left))
      across.cross(along).normalize().toArray(normals, at)
    }
  }
  return new Float32BufferAttribute(normals, 3)
}

export function sculpture(segments: number, stone = false) {
  const base: number[] = [], twisted: number[] = [], indices: number[] = []
  const append = (out: number[], c: Vector3, radial: Vector3, depth: Vector3, x: number, y: number, tilt: number) => {
    const u = x * Math.cos(tilt) - y * Math.sin(tilt)
    const v = x * Math.sin(tilt) + y * Math.cos(tilt)
    out.push(c.x + radial.x*u + depth.x*v, c.y + radial.y*u + depth.y*v, c.z + depth.z*v)
  }
  for (let i = 0; i < segments; i++) {
    const phase = TAU * i / segments
    // Redistribute longitudinal cuts without moving the centerline of the ribbon.
    const t = stone ? phase + (.22 * Math.sin(13*phase) + .15 * Math.sin(23*phase)) * TAU / segments : phase
    const c = center(t)
    const tangent = center(t + .001).sub(center(t - .001)).normalize()
    const radial = new Vector3(tangent.y, -tangent.x, 0).normalize()
    const depth = new Vector3().crossVectors(tangent, radial).normalize()
    const fold = Math.exp(19 * (Math.cos(t - 1.05) - 1))
    const angle = .72 + .52 * Math.sin(t + .25) + .89 * fold
    const target = angle + .73 * Math.sin(t + .45)
    const width = .34 + .08 * Math.sin(t - .8) + .017 * fold
    const thickness = .105 * (1 + .06 * Math.cos(t + .45))
    for (let j = 0; j < SIDES; j++) {
      const a = TAU * j / SIDES
      const x = thickness * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .56
      const y = width * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .56
      append(base, c, radial, depth, x, y, angle)
      if (!stone) append(twisted, c, radial, depth, x, y, target)
      const a0 = i * SIDES + j, a1 = i * SIDES + (j + 1) % SIDES
      const b0 = ((i + 1) % segments) * SIDES + j, b1 = ((i + 1) % segments) * SIDES + (j + 1) % SIDES
      if ((i + j) % 2 === 0) indices.push(a0, a1, b0, a1, b1, b0)
      else indices.push(a0, a1, b1, a0, b1, b0)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(base, 3))
  geometry.setIndex(indices)
  geometry.setAttribute('normal', surfaceNormals(base,segments))
  if (!stone) {
    geometry.morphAttributes.position = [new Float32BufferAttribute(twisted, 3)]
    geometry.morphAttributes.normal = [surfaceNormals(twisted,segments)]
  }
  geometry.computeBoundingSphere()
  return geometry
}

