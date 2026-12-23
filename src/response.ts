export function chapterResponse(index: number, progress: number) {
  return {
    // Glass moves an apparent studio light and its reflection together.
    lightAzimuth: index === 0 ? -.65 + (progress - .5) * 2.9
      : index === 2 ? -.32 + (progress - .5) * 3.6 : -.65,
    reflectionAzimuth: index === 0 ? (progress - .5) * 1.9 : 0,
    lightHeight: index === 2 ? .7 : 2.4,
    lightIntensity: index === 2 ? 4.6 : 3,
    stoneFill: index === 2 ? .38 : 0,
    roughness: .065 + .555 * progress,
    twist: index === 3 ? progress : 0
  }
}


