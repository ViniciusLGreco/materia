import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeAdjustment, initial, limitAdjustment } from '../src/chapters.ts'
import { materials } from '../src/materials.ts'
import { chapterResponse } from '../src/response.ts'

test('Glass retains physical transmission and moves light and reflection continuously', () => {
  const finishes = materials()
  const glass = finishes[0]
  assert.equal(glass.transmission, .94)
  assert.equal(glass.thickness, .42)
  assert.equal(glass.ior, 1.48)
  assert.equal(chapterResponse(0,.5).reflectionAzimuth,0)
  for (const key of ['lightAzimuth','reflectionAzimuth']) {
    assert.ok(chapterResponse(0,0)[key] < chapterResponse(0,.5)[key])
    assert.ok(chapterResponse(0,.5)[key] < chapterResponse(0,1)[key])
  }
  finishes.forEach(finish => finish.dispose())
})

test('Alloy continuously widens the specular response with a fixed light rig', () => {
  const samples = Array.from({length:101}, (_,value) => chapterResponse(1,value/100))
  assert.equal(samples[0].roughness,.065)
  assert.ok(Math.abs(samples[100].roughness-.62) < 1e-12)
  for (let i=1;i<samples.length;i++) {
    assert.ok(samples[i].roughness > samples[i-1].roughness)
    assert.equal(samples[i].lightAzimuth,samples[0].lightAzimuth)
    assert.equal(samples[i].reflectionAzimuth,0)
    assert.equal(samples[i].lightIntensity,samples[0].lightIntensity)
  }
})

test('Obsidian keeps positive fill at both extremes of light incidence', () => {
  const left = chapterResponse(2,0), right = chapterResponse(2,1)
  assert.ok(right.lightAzimuth-left.lightAzimuth > 3)
  assert.ok(left.stoneFill > 0)
  assert.equal(right.stoneFill,left.stoneFill)
  assert.equal(chapterResponse(0,.5).stoneFill,0)
})

test('Flux limits blend to valid poses and restores to the original', () => {
  assert.equal(initial[3],0)
  assert.deepEqual([-1,0,25,50,100,101].map(v=>chapterResponse(3,limitAdjustment(v)/100).twist),[0,0,.25,.5,1,1])
  assert.equal(limitAdjustment(NaN,35),35)
  assert.equal(chapterResponse(3,limitAdjustment(Infinity)/100).twist,0)
  assert.match(describeAdjustment(3,0),/Forma original/)
  assert.match(describeAdjustment(1,100),/Satinado/)
})


