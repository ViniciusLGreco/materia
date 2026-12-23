import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sculpture } from '../src/geometry.ts'
import { updateQuality } from '../src/quality.ts'

for (const segments of [72,144]) {
  test('Closed indexed sculpture, ' + segments + ' sections', () => {
    const geometry = sculpture(segments)
    const index = geometry.index.array
    const points = geometry.attributes.position
    assert.equal(points.count,segments*16)
    assert.equal(index.length,segments*16*6)
    assert.equal(geometry.morphAttributes.position[0].count,points.count)
    assert.ok(points.array.every(Number.isFinite))
    assert.ok(geometry.attributes.normal.array.every(Number.isFinite))
    const edges = new Map()
    const a = [], b = [], c = []
    for(let i=0;i<index.length;i+=3) {
      const corners = Array.from(index.slice(i,i+3))
      for(const [k, v] of [a,b,c].entries()) {
        v[0]=points.getX(corners[k]); v[1]=points.getY(corners[k]); v[2]=points.getZ(corners[k])
      }
      const u=b.map((v,k)=>v-a[k]), w=c.map((v,k)=>v-a[k])
      assert.ok(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-7)
      for(let j=0;j<3;j++){
        const x=corners[j], y=corners[(j+1)%3]
        const key=[Math.min(x,y), Math.max(x,y)].join(',')
        const [count,balance]=edges.get(key) ?? [0,0]
        edges.set(key,[count+1,balance+Math.sign(y-x)])
      }
    }
    assert.ok([...edges.values()].every(([count,balance])=>count===2 && balance===0))
    geometry.dispose()
  })
}
test('Quality degrades on four consecutive slow frames and ignores spikes', () => {
  let slow = 0
  for(const duration of [40,40,16,35,35,35]){
    const next=updateQuality(slow,duration)
    assert.equal(next.downgrade,false)
    slow=next.slowFrames
  }
  assert.equal(updateQuality(slow,35).downgrade,true)
})

