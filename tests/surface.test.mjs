import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Box3, Ray, Vector3} from 'three'
import {detail, sculpture} from '../src/geometry.ts'
import {preferLight} from '../src/quality.ts'

function verifySurface(geometry, blend) {
  const base = geometry.attributes.position
  const target = geometry.morphAttributes.position?.[0]
  const points = Array.from({length:base.count}, (_,i) => {
    const value = new Vector3().fromBufferAttribute(base,i)
    return target ? value.lerp(new Vector3().fromBufferAttribute(target,i),blend) : value
  })
  const triangles = []
  for(let i=0;i<geometry.index.count;i+=3) {
    const ids = [...geometry.index.array.slice(i,i+3)]
    const vertices = ids.map(id=>points[id])
    const [a,b,c] = vertices
    assert.ok(new Vector3().subVectors(b,a).cross(new Vector3().subVectors(c,a)).length() > 1e-7)
    triangles.push({ids, vertices, box:new Box3().setFromPoints(vertices)})
  }
  const edges = new Map()
  let volume = 0
  for(const {ids,vertices:[a,b,c]} of triangles) {
    volume += a.dot(new Vector3().crossVectors(b,c))/6
    for(let j=0;j<3;j++){
      const u=ids[j], v=ids[(j+1)%3]
      const key=Math.min(u,v)+':'+Math.max(u,v)
      const {count,balance}=edges.get(key) ?? {count:0,balance:0}
      edges.set(key,{count:count+1,balance:balance+Math.sign(v-u)})
    }
  }
  assert.ok(volume > 0, 'outward winding')
  assert.ok([...edges.values()].every(({count,balance})=>count===2 && balance===0))
  for(const normals of [geometry.attributes.normal,...(geometry.morphAttributes.normal ?? [])]){
    for(let i=0;i<normals.count;i++){
      assert.ok(Math.abs(new Vector3().fromBufferAttribute(normals,i).length()-1)<1e-5)
    }
  }
  triangles.sort((a,b)=>a.box.min.x-b.box.min.x)
  const ray = new Ray(), hit = new Vector3(), direction = new Vector3()
  const crosses = (a,b) => a.vertices.some((start,i)=>{
    direction.subVectors(a.vertices[(i+1)%3],start)
    const length = direction.length()
    ray.set(start,direction.normalize())
    return ray.intersectTriangle(...b.vertices,false,hit) && start.distanceTo(hit) < length-1e-7
  })
  for(let i=0;i<triangles.length;i++){
    const a=triangles[i]
    for(let j=i+1;j<triangles.length && triangles[j].box.min.x<=a.box.max.x;j++){
      const b=triangles[j]
      if(!a.box.intersectsBox(b.box) || a.ids.some(id=>b.ids.includes(id))) continue
      assert.ok(!crosses(a,b) && !crosses(b,a),'Nonadjacent triangles cross at blend '+blend+' '+a.ids+' / '+b.ids)
    }
  }
}

for(const [name,level] of Object.entries(detail)) {
  test(name+' ribbon has valid normals, seams and sampled Flux poses',()=>{
    const geometry=sculpture(level.ribbon)
    for(const blend of [0,.25,.5,.75,1]) verifySurface(geometry,blend)
    geometry.dispose()
  })
  test(name+' Obsidian is closed and has no sampled crossings',()=>{
    const geometry=sculpture(level.stone,true)
    verifySurface(geometry,0)
    geometry.dispose()
  })
}
test('Automatic quality starts light on compact or high-DPR views',()=>{
  assert.equal(preferLight(390,3),true)
  assert.equal(preferLight(1440,2),true)
  assert.equal(preferLight(1440,1),false)
})
