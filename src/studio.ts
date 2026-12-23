import * as T from 'three'

export function studioEnvironment(renderer: T.WebGLRenderer) {
  const studio = new T.Scene()
  studio.background = new T.Color(0x191719)
  const cards = new T.PlaneGeometry(1, 1)
  const studioMaterials: T.Material[] = []
  function card(x:number, y:number, z:number, w:number, h:number, color:number, intensity:number) {
    const mat = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity), side: T.DoubleSide })
    studioMaterials.push(mat)
    const mesh = new T.Mesh(cards, mat)
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,1)
    mesh.lookAt(0,0,0)
    studio.add(mesh)
  }
  card(-3, 3, 2, 2.5, 6, 0xffdac0, 5)
  card(3, 1, 2, .65, 4, 0xbedaff, 4)
  card(0, 4, -3, 5, 1, 0xffdfb7, 5)
  const pmrem = new T.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(studio, .015, .1, 20, { size: 128 })

  cards.dispose()
  studioMaterials.forEach(material => material.dispose())
  pmrem.dispose()

  return environment
}
