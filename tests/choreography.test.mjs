import assert from 'node:assert/strict'
import {test} from 'node:test'
import {cutDuration,epilogueIndex,sampleCut,shots} from '../src/choreography.ts'

test('Navigation durations stay within the agreed range', () => {
  for(let from=0;from<shots.length;from++) for(let to=0;to<shots.length;to++){
    assert.ok(cutDuration(from,to)>=220 && cutDuration(from,to)<=320)
  }
})

test('A cut interpolates from the rendered shot and settles at the destination', () => {
  const duration = cutDuration(0,1)
  const first = sampleCut(shots[0],shots[1],-5,duration,.07)
  assert.deepEqual(first.shot,shots[0])
  const middle = sampleCut(shots[0],shots[1],duration/2,duration,.07)
  assert.ok(middle.shot.exposure < shots[1].exposure)
  assert.equal(middle.remaining,.5)
  const restarted = sampleCut(middle.shot,shots[2],0,300,.14)
  assert.deepEqual(restarted.shot,middle.shot)
  const end = sampleCut(middle.shot,shots[2],500,300,.14)
  assert.equal(end.done,true)
  for(const key of ['x','y','z','exposure']) assert.ok(Math.abs(end.shot[key]-shots[2][key])<1e-10)
})

test('Closing releases Flux without overshooting the original form', () => {
  const weights = [0,80,160,240,320,500].map(time=>sampleCut(shots[3],shots[epilogueIndex],time,320,.07).remaining)
  assert.equal(weights[0],1)
  assert.equal(weights.at(-1),0)
  assert.ok(weights.every((weight,index)=>weight>=0 && weight<=1 && (index===0 || weight<=weights[index-1])))
})
