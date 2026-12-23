import * as T from 'three'
import { detail, sculpture } from './geometry'
import { studioEnvironment } from './studio'
import { materials } from './materials'
import { chapterResponse } from './response'
import type { Shot } from './choreography'

export function createScene(canvas: HTMLCanvasElement, glassReference = true) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.2
  const scene = new T.Scene()
  scene.background = new T.Color(0x1a1616)
  const camera = new T.PerspectiveCamera(34, 1, .1, 35)
  camera.position.set(2.1, 1.15, 5.7)
  camera.lookAt(0, .01, 0)

  const environment = studioEnvironment(renderer)
  scene.environment = environment.texture

  const key = new T.DirectionalLight(0xffdebb, 3)
  const rim = new T.DirectionalLight(0xc3dafa, 2.1)
  rim.position.set(2, 1, -3)
  const fill = new T.AmbientLight(0xd5c4b6, 0)
  scene.add(key, rim, fill)
  const backingGeometry = new T.PlaneGeometry(12,12)
  const backingMaterial = new T.MeshStandardMaterial({color:0x211c1b, roughness:.9})
  const fixedBackdrop = new T.MeshBasicMaterial({color:0x2e211a, toneMapped:false})
  const backing = new T.Mesh<T.PlaneGeometry, T.Material>(backingGeometry, backingMaterial)
  backing.position.z = -1.3
  scene.add(backing)

  // The opaque reference sits behind the glass and is included in its transmission pass.
  const lineGeometry = new T.BufferGeometry()
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const bands = [
    { x: .15, width: 1.12, z: -1.27, color: 0x41352e },
    { x: -.42, width: .045, z: -1.25, color: 0xcbb39c },
    { x: .47, width: .02, z: -1.25, color: 0x786458 }
  ]
  for (const {x, width, z, color} of bands) {
    const offset = positions.length / 3
    const left = x - width / 2
    const right = x + width / 2
    positions.push(left, -2.2, z, right, -2.2, z, right, 2.2, z, left, 2.2, z)
    const tone = new T.Color(color).toArray()
    for (let vertex = 0; vertex < 4; vertex++) colors.push(...tone)
    indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }
  lineGeometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  lineGeometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  lineGeometry.setIndex(indices)
  const lineMaterial = new T.MeshBasicMaterial({vertexColors:true})
  const reference = new T.Mesh(lineGeometry, lineMaterial)
  scene.add(reference)
  const levels = [detail.complete, detail.light]
  const ribbons = levels.map(level => sculpture(level.ribbon))
  const stones = levels.map(level => sculpture(level.stone, true))
  const finishes = materials()
  const mesh = new T.Mesh(ribbons[0], finishes[0])
  mesh.rotation.set(-.24, -.16, -.21)
  scene.add(mesh)
  let currentTier = -1, width = 0, height = 0, pixelRatio = 0, disposed = false
  function draw(index:number, value:number, light:boolean, shot: Shot = { x: 2.1, y: 1.15, z: 5.7, exposure: 1.2 }) {
    if (disposed) throw new Error('Scene already disposed')
    const tier = +light
    const level = levels[tier]
    const nextRatio = Math.min(devicePixelRatio, level.pixelRatio)
    const nextWidth = canvas.clientWidth, nextHeight = canvas.clientHeight
    if (tier !== currentTier || nextWidth !== width || nextHeight !== height || nextRatio !== pixelRatio) {
      currentTier = tier
      width = nextWidth
      height = nextHeight
      pixelRatio = nextRatio
      renderer.setPixelRatio(pixelRatio)
      renderer.transmissionResolutionScale = level.transmission
      renderer.setSize(width, height, false)
      camera.aspect = width / Math.max(1,height)
      camera.updateProjectionMatrix()

    }
    reference.visible = glassReference && index === 0
    backing.material = index === 0 || index === 2 ? fixedBackdrop : backingMaterial
    mesh.material = finishes[index]
    const geometry = index === 2 ? stones[tier] : ribbons[tier]
    if (geometry !== mesh.geometry) {
      mesh.geometry = geometry
      mesh.morphTargetInfluences = undefined
      mesh.morphTargetDictionary = undefined
      mesh.updateMorphTargets()
    }
    const response = chapterResponse(index, T.MathUtils.clamp(value / 100, 0, 1))
    if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0] = response.twist
    if (index === 1) finishes[1].roughness = response.roughness
    scene.environmentRotation.y = response.reflectionAzimuth
    const angle = response.lightAzimuth
    key.position.set(3.8 * Math.sin(angle), response.lightHeight, 3.8 * Math.cos(angle))
    key.intensity = response.lightIntensity
    fill.intensity = response.stoneFill
    camera.position.set(shot.x, shot.y, shot.z)
    // The center of the aperture remains the optical anchor through every cut.
    camera.lookAt(0, .01, 0)
    renderer.toneMappingExposure = shot.exposure
    renderer.render(scene,camera)
    return {
      triangles: renderer.info.render.triangles,
      calls: renderer.info.render.calls,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs?.length ?? 0,
      pixels: canvas.width * canvas.height,
      width: canvas.width,
      height: canvas.height,
      pixelRatio,
      transmissionScale: index === 0 ? level.transmission : null
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    for (const geometry of [...ribbons, ...stones]) geometry.dispose()
    finishes.forEach(value => value.dispose())
    backingGeometry.dispose()
    backingMaterial.dispose()
    fixedBackdrop.dispose()
    lineGeometry.dispose()
    lineMaterial.dispose()
    environment.dispose()
    renderer.dispose()
  }
  return {draw, dispose}
}









