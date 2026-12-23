import { MeshPhysicalMaterial } from 'three'

export function materials() {
  return [
    new MeshPhysicalMaterial({color: 0xd1e5eb, transmission: .94, thickness: .42, ior: 1.48, roughness: .075, envMapIntensity: 1.5}),
    new MeshPhysicalMaterial({color: 0xc4aaa0, metalness: 1, roughness: .28, envMapIntensity: 1.4}),
    new MeshPhysicalMaterial({color: 0x221c20, metalness: .22, roughness: .21, flatShading: true, clearcoat: .55}),
    new MeshPhysicalMaterial({color: 0xbd5d25, metalness: .42, roughness: .22, clearcoat: .68})
  ]
}

