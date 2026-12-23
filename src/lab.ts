import { cutDuration, epilogueIndex, sampleCut, shots, type Shot } from './choreography'
import { preferLight, updateQuality } from './quality'
import { labels, initial, controls, describeAdjustment, limitAdjustment } from './chapters'

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const stage = element('stage')
const canvas = stage.querySelector('canvas')!
const poster = element<HTMLImageElement>('poster')
const status = element('status')
const start = element<HTMLButtonElement>('start')
const live = element('live')
const adjust = element<HTMLInputElement>('adjust')
const quality = element<HTMLSelectElement>('quality')
const links = [...document.querySelectorAll<HTMLAnchorElement>('.chapter-list a')]
const articles = links.map(link => element(link.hash.slice(1)))
const specimenLabel = element('specimen-label')
const adjustmentValue = element('adjust-value')
const epilogue = element('epilogo')
const actions = element('actions')
const chapterAnnouncement = element('chapter-announcement')
actions.closest('.reading')?.setAttribute('data-interactive', '')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const values = [...initial]
let index = 0, frame = 0, frames = 0, slow = 0
let visible = true, lost = false, starting = false, autoLight = false
let scene: ReturnType<typeof import('./scene').createScene> | undefined
let lifecycle = 0
let message = ''
const samples: number[] = []
let closing = false
let viewedShot = shots[0]
let viewedValue = initial[0]
let stillCut: Animation | undefined
let transition: { from: Shot, started: number, duration: number, dip: number, closingValue: number } | undefined

function target() {
  return closing ? epilogueIndex : index
}

function lightMode() {
  return quality.value === 'light' || (quality.value === 'auto' && (autoLight || preferLight(innerWidth, devicePixelRatio)))
}

function syncAdjustment() {
  const value = values[index]
  adjust.value = String(value)
  const description = describeAdjustment(index, value)
  adjust.setAttribute('aria-valuetext', description)
  adjustmentValue.textContent = description
}

function sync() {
  links.forEach((link, i) => {
    if (!closing && i === index) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
    articles[i].hidden = closing || i !== index
  })
  epilogue.hidden = !closing
  actions.hidden = closing || (!scene && !message)
  const material = labels[index].toLowerCase()
  const reflectedPoster = './posters/' + material + '.webp'
  if (poster.getAttribute('src') !== reflectedPoster) {
    poster.srcset = './posters/' + material + '-480.webp 480w, ' + reflectedPoster + ' 960w'
    poster.src = reflectedPoster
  }
  poster.alt = articles[index].dataset.posterAlt ?? labels[index]
  specimenLabel.textContent = closing ? 'Epílogo / Forma original' : String(index + 1).padStart(2, '0') + ' / ' + labels[index]
  element('adjust-label').textContent = controls[index]
  syncAdjustment()
  canvas.hidden = !scene
  poster.hidden = !!scene
  live.hidden = !scene
  start.hidden = !!scene || closing
  start.setAttribute('aria-disabled', String(starting || lost))
  start.textContent = lost ? 'Aguardando restauração do 3D' : starting ? 'Preparando 3D' : message ? 'Tentar 3D novamente' : 'Explorar em 3D'
  status.textContent = message || (scene ? (lightMode() ? 'Cena 3D ativa · qualidade leve' : 'Cena 3D ativa') : 'Vista estática')
}
function schedule() {
  if (!scene || frame || document.hidden || !visible) return
  const scheduled = performance.now()
  frame = requestAnimationFrame(timestamp => {
    frame = 0
    if (!scene || document.hidden || !visible) return
    const light = lightMode()
    const destination = shots[target()]
    const shot = transition ? sampleCut(transition.from, destination, timestamp - transition.started, transition.duration, transition.dip) : undefined
    viewedShot = shot?.shot ?? destination
    viewedValue = closing ? (transition?.closingValue ?? 0) * (shot?.remaining ?? 0) : values[index]
    const before = performance.now()
    const stats = scene.draw(index, viewedValue, light, viewedShot)
    const duration = performance.now() - before
    if (shot?.done) transition = undefined
    frames++
    samples.push(duration)
    if (samples.length > 300) samples.shift()
    stage.dataset.stats = JSON.stringify({...stats, frames, light, material: labels[index], adjustment: viewedValue, transitioning: !!transition, samples})
    const decision = updateQuality(slow, performance.now() - scheduled)
    slow = decision.slowFrames
    if (quality.value === 'auto' && !light && decision.downgrade) {
      autoLight = true
      status.textContent = 'Cena 3D ativa · qualidade leve'
      schedule()
    }
    if (transition) schedule()
  })
}
async function enable() {
  if (scene || starting || lost) return
  starting = true
  const token = ++lifecycle
  autoLight = false
  slow = 0
  message = 'Preparando a cena 3D…'
  sync()
  try {
    const { createScene } = await import('./scene')
    if (token !== lifecycle || lost) return
    scene = createScene(canvas)
    stillCut?.cancel()
    message = ''
  } catch {
    if (token === lifecycle) message = 'WebGL 2 indisponível. A vista estática continua disponível.'
  } finally {
    if (token !== lifecycle) return
    starting = false
    sync()
    if (scene) adjust.focus()
    schedule()
  }
}
function stop(messageText = '') {
  lifecycle++
  starting = false
  const moveFocus = live.contains(document.activeElement)
  transition = undefined
  stillCut?.cancel()
  cancelAnimationFrame(frame)
  frame = 0
  scene?.dispose()
  scene = undefined
  message = messageText
  sync()
  if (moveFocus) (lost ? links[index] : start).focus({preventScroll:true})
}
function selectFromHash(announce = false) {
  const from = target()
  const hash = location.hash
  const found = links.findIndex(link => link.hash === hash)
  if (found === -1 && !['', '#inicio', '#prologo', '#epilogo'].includes(hash)) return
  closing = hash === '#epilogo'
  index = closing ? 3 : Math.max(0, found)
  const destination = target()
  sync()
  if (from !== destination) {
    if (announce) chapterAnnouncement.textContent = closing ? 'Epílogo' : 'Capítulo ' + (index + 1) + ' de 4 · ' + labels[index]
    stillCut?.cancel()
    const duration = cutDuration(from, destination)
    if (!reducedMotion.matches && scene && visible && !document.hidden) {
      transition = {
        from: viewedShot,
        started: performance.now(),
        duration,
        dip: destination === 2 ? .14 : .07,
        closingValue: closing && from === 3 ? viewedValue : 0
      }
    } else {
      transition = undefined
      if (!scene && !reducedMotion.matches && visible) {
        stillCut = poster.animate([{opacity:.78},{opacity:1}], {duration, easing:'cubic-bezier(.2,.7,.25,1)'})
      }
    }
  }
  schedule()
}
function change(value:number) {
  values[index] = limitAdjustment(value, values[index])
  syncAdjustment()
  schedule()
}
start.addEventListener('click', enable)
element('stop').addEventListener('click', () => stop())
element('less').addEventListener('click', () => change(values[index]-5))
element('more').addEventListener('click', () => change(values[index]+5))
element('reset').addEventListener('click', () => change(initial[index]))
adjust.addEventListener('input', () => change(adjust.valueAsNumber))
quality.addEventListener('change', () => { slow = 0; sync(); schedule() })
const journeyLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-journey]')]
for (const link of [...links, ...journeyLinks]) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (link.hash === location.hash) return
    history.pushState(null, '', link.hash)
    selectFromHash(!link.hasAttribute('data-journey'))
    if (link.hasAttribute('data-journey')) {
      (closing ? epilogue : articles[index]).querySelector('h2')?.focus({preventScroll:true})
    }
  })
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    transition = undefined
    stillCut?.cancel()
    schedule()
  }
})
addEventListener('hashchange', () => selectFromHash(true))
document.addEventListener('visibilitychange', schedule)
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault()
  lost = true
  stop('Contexto WebGL perdido. Vista estática disponível.')
})
canvas.addEventListener('webglcontextrestored', () => {
  lost = false
  message = 'Contexto restaurado. Você pode abrir a cena 3D novamente.'
  sync()
})
const resize = new ResizeObserver(schedule)
resize.observe(stage)
const intersection = new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  schedule()
})
intersection.observe(stage)
addEventListener('pagehide', () => stop())
addEventListener('resize', schedule)
selectFromHash()











