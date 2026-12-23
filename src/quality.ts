export function preferLight(width: number, pixelRatio: number) {
  return width <= 840 || pixelRatio >= 1.5
}

export function updateQuality(previousSlowFrames: number, duration: number) {
  const slowFrames = duration > 28 ? previousSlowFrames + 1 : 0
  return { slowFrames, downgrade: slowFrames >= 4 }
}
