export const labels = ['Glass', 'Alloy', 'Obsidian', 'Flux'] as const
export const controls = ['Direção da luz', 'Rugosidade do metal', 'Ângulo da luz rasante', 'Torção da forma']
export const initial = [50, 38, 50, 0]

export function limitAdjustment(value: number, fallback = 0) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback
}

export function describeAdjustment(index: number, value: number) {
  if (index === 3) return value === 0 ? 'Forma original · 0%' : value + '% de torção'
  const descriptions = [
    ['À esquerda', 'Em diagonal', 'À direita'],
    ['Polido', 'Semipolido', 'Satinado'],
    ['Rasante à esquerda', 'Incidência oblíqua', 'Rasante à direita']
  ]
  const band = value < 25 ? 0 : value < 75 ? 1 : 2
  return descriptions[index][band] + ' · ' + value + '%'
}

