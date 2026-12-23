import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const server = createServer(async (req,res) => {
  try {
    const path = new URL(req.url,'http://localhost').pathname
    const file = path === '/' ? '/index.html' : path
    const assets = {'.css':'text/css','.html':'text/html','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp'}
    const ext = file.slice(file.lastIndexOf('.'))
    const bytes = await readFile(new URL('../dist'+file,import.meta.url))
    res.writeHead(200,{'Content-Type':assets[ext] ?? 'application/octet-stream'}).end(bytes)
  } catch { res.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
import { mkdir, writeFile } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({
  channel: 'msedge',
  args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader']
})
const url = 'http://127.0.0.1:' + server.address().port + '/'
const page = await browser.newPage({viewport:{width:1440,height:1000}})
const errors = []
page.on('pageerror', error => errors.push(error.message))
await mkdir('evidence/etapa-05', {recursive:true})
const stats = () => page.locator('#stage').evaluate(el => JSON.parse(el.dataset.stats))
const waitFrame = async (last = 0) => page.waitForFunction(n => {
  const stats = document.querySelector('#stage').dataset.stats
  return stats && JSON.parse(stats).frames > n
}, last)
try {
  await page.goto(url)
  assert.equal(await page.locator('canvas').count(),1)
  await page.getByRole('button',{name:'Explorar em 3D'}).click()
  await waitFrame()
  await page.screenshot({path:'evidence/etapa-05/desktop.png',fullPage:true,animations:'disabled'})
  const gl = await page.locator('canvas').evaluate(canvas => {
    const ctx = canvas.getContext('webgl2')
    const ext = ctx.getExtension('WEBGL_debug_renderer_info')
    return ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER)
  })
  const report = {renderer:gl, browser:browser.version(), viewport:'1440×1000, DPR 1', measurements:[]}
  for (const material of ['Glass','Alloy','Obsidian','Flux']) {
    const frame = (await stats()).frames
    await page.getByRole('link',{name:material}).click()
    if(material !== 'Glass') await waitFrame(frame)
    await page.locator('#stage').screenshot({path:'evidence/etapa-05/'+material.toLowerCase()+'.png'})
    for (const tier of ['full','light']) {
      await page.locator('#quality').selectOption(tier)
      const completed = []
      for(let i=0;i<24;i++){
        const previous = (await stats()).frames
        await page.locator('#adjust').evaluate((el, n) => {
          el.value = String(n)
          el.dispatchEvent(new Event('input'))
        }, i*4)
        await waitFrame(previous)
        completed.push(await page.locator('canvas').evaluate(canvas => {
          const gl = canvas.getContext('webgl2')
          const start = performance.now()
          gl.finish()
          return performance.now() - start
        }))
      }
      const result = await stats()
      const times = result.samples.slice(-24).sort((a,b)=>a-b)
      const {calls, triangles, geometries, textures, pixels} = result
      report.measurements.push({material,tier,median:times[11],p95:times[22],finishWaitP95:completed.sort((a,b)=>a-b)[22],calls,triangles,geometries,textures,pixels})
    }
    await page.getByRole('button',{name:'Restaurar ajuste'}).click()
    await page.locator('#quality').selectOption('full')
  }
  const resources = ({geometries,textures,programs}) => ({geometries,textures,programs})
  async function warmAll() {
    for (const tier of ['full','light']) {
      await page.locator('#quality').selectOption(tier)
      for (const material of ['Glass','Alloy','Obsidian','Flux']) {
        const previous = (await stats()).frames
        await page.getByRole('link',{name:material}).click()
        await waitFrame(previous)
      }
    }
    return resources(await stats())
  }
  const warm = await warmAll()
  for(let round=0;round<8;round++) assert.deepEqual(await warmAll(),warm)
  report.stability = {warm, final:resources(await stats()), chapterChanges:64}
  await page.waitForTimeout(250)
  const visualChanges = []
  await page.locator('#quality').selectOption('full')
  for (const [material,initial] of [['Glass',50],['Alloy',38],['Obsidian',50],['Flux',0]]) {
    await page.getByRole('link',{name:material}).click()
    const slider = page.locator('#adjust')
    const shots = []
    for (const [key,value] of [['Home',0],['Digit',50],['End',100]]) {
      const previous = (await stats()).frames
      if (key === 'Digit') {
        await slider.evaluate(el => { el.value = '50'; el.dispatchEvent(new Event('input')) })
      } else await slider.press(key)
      assert.equal(Number(await slider.inputValue()),value)
      assert.match(await slider.getAttribute('aria-valuetext'),new RegExp(value+'%'))
      await waitFrame(previous)
      shots.push(await page.locator('#stage').screenshot({path:'evidence/etapa-05/'+material.toLowerCase()+'-'+value+'.png'}))
    }
    const changed = await page.evaluate(async images => {
      const decoded = []
      for (const image of images) {
        const picture = new Image()
        picture.src = 'data:image/png;base64,'+image
        await picture.decode()
        const sampler = document.createElement('canvas')
        sampler.width = picture.naturalWidth
        sampler.height = picture.naturalHeight
        const ctx = sampler.getContext('2d')
        ctx.drawImage(picture,0,0)
        decoded.push(ctx.getImageData(0,0,sampler.width,sampler.height).data)
      }
      function compare(first,second) {
        let pixels = 0
        for(let i=0;i<first.length;i+=4) {
          const distance = Math.max(Math.abs(first[i]-second[i]),Math.abs(first[i+1]-second[i+1]),Math.abs(first[i+2]-second[i+2]))
          if(distance>=20) pixels++
        }
        return 400*pixels/first.length
      }
      return [compare(decoded[0],decoded[1]),compare(decoded[1],decoded[2]),compare(decoded[0],decoded[2])]
    },shots.map(image => image.toString('base64')))
    assert.ok(changed.every(value => value > .4),material+' visual response: '+changed)
    visualChanges.push({material, percentage:[...changed]})
    await page.getByRole('button',{name:'Restaurar ajuste'}).click()
    assert.equal(Number(await slider.inputValue()),initial)
  }
  report.visualChanges = visualChanges
  await page.waitForTimeout(250)
  const before = await stats()
  await page.waitForTimeout(400)
  assert.equal((await stats()).frames,before.frames)
  const adjust = page.locator('#adjust')
  await page.locator('#quality').selectOption('auto')
  for (let i=0;i<5;i++) {
    const current = (await stats()).frames
    await adjust.evaluate(el => {
      el.dispatchEvent(new Event('input'))
      const until = performance.now() + 36
      while (performance.now() < until) { /* Synthetic main-thread pressure */ }
    })
    await waitFrame(current)
  }
  await page.waitForFunction(() => JSON.parse(document.querySelector('#stage').dataset.stats).light)
  const value = Number(await adjust.inputValue())
  await adjust.press('ArrowRight')
  assert.equal(Number(await adjust.inputValue()),value+1)
  await page.waitForTimeout(100)
  await adjust.evaluate(el => el.blur())
  await page.locator('#stage').evaluate(el => {
    document.body.style.minHeight = '400vh'
    window.scrollTo(0, document.body.scrollHeight)
  })
  await page.waitForTimeout(150)
  const offscreen = await stats()
  await adjust.evaluate(el => el.dispatchEvent(new Event('input')))
  await page.waitForTimeout(150)
  assert.equal((await stats()).frames,offscreen.frames)
  await page.locator('#stage').scrollIntoViewIfNeeded()
  await page.locator('canvas').evaluate(canvas => {
    const extension = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    extension.loseContext()
    window.restoreContext = () => extension.restoreContext()
  })
  await page.getByRole('status').filter({hasText:'Contexto WebGL perdido'}).waitFor()
  await page.locator('#poster').waitFor({state:'visible'})
  await page.evaluate(() => window.restoreContext())
  await page.getByRole('status').filter({hasText:'Contexto restaurado'}).waitFor()
  const last = (await stats()).frames
  await page.getByRole('button',{name:'Tentar 3D novamente'}).click()
  await waitFrame(last)
  await page.getByRole('button',{name:'Usar vista estática'}).click()
  await page.locator('#poster').waitFor({state:'visible'})
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args)
    }
  })
  await page.reload()
  await page.getByRole('button',{name:'Explorar em 3D'}).click()
  await page.getByRole('status').filter({hasText:'WebGL 2 indisponível'}).waitFor()
  await page.locator('#poster').waitFor({state:'visible'})
  const staticPage = await browser.newPage({javaScriptEnabled:false})
  await staticPage.goto(url)
  assert.equal(await staticPage.locator('article:visible').count(),4)
  const posters = staticPage.locator('.chapter-still')
  assert.equal(await posters.count(),4)
  for (const img of await posters.all()) {
    await img.scrollIntoViewIfNeeded()
    await img.evaluate(el => el.decode())
    assert.equal(await img.evaluate(el => el.naturalWidth),960)
  }
  await staticPage.getByRole('link',{name:'Obsidian'}).click()
  assert.equal(new URL(staticPage.url()).hash,'#obsidian')
  await staticPage.screenshot({path:'evidence/etapa-05/sem-javascript.png',fullPage:true})
  const mobile = await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  await mobile.goto(url)
  await mobile.getByRole('link',{name:'Flux'}).tap()
  await mobile.getByRole('button',{name:'Explorar em 3D'}).tap()
  await mobile.locator('canvas').waitFor({state:'visible'})
  const old = Number(await mobile.locator('#adjust').inputValue())
  await mobile.getByRole('button',{name:'Aumentar ajuste'}).tap()
  assert.equal(Number(await mobile.locator('#adjust').inputValue()),old+5)
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth),360)
  assert.equal(await mobile.locator('#stage').evaluate(el => el.getAnimations().length),0)
  await mobile.getByRole('link',{name:'Glass'}).tap()
  await mobile.goBack()
  assert.equal(await mobile.getByRole('link',{name:'Flux'}).getAttribute('aria-current'),'true')
  await mobile.screenshot({path:'evidence/etapa-05/mobile-flux.png',fullPage:true})
  for (const width of [360,768,1440]) {
    const layout = await browser.newPage({viewport:{width,height:900}})
    await layout.goto(url)
    await layout.locator('#poster').evaluate(el => el.decode())
    assert.equal(await layout.evaluate(() => document.documentElement.scrollWidth),width)
    await layout.keyboard.press('Tab')
    assert.equal(await layout.evaluate(() => document.activeElement.textContent.trim()),'Ir para a exposição')
    assert.ok(await layout.locator('.chapter-list a').first().evaluate(el => el.getBoundingClientRect().height >= 44))
    await layout.screenshot({path:'evidence/etapa-05/layout-'+width+'.png',fullPage:true})
    await layout.close()
  }
  assert.deepEqual(errors,[])
  await writeFile('evidence/etapa-05/measurements.json',JSON.stringify(report,null,2)+'\n')
  const recording = await browser.newContext({viewport:{width:1160,height:1100},recordVideo:{dir:'evidence/etapa-05',size:{width:1160,height:1100}}})
  try {
    const demo = await recording.newPage()
    await demo.goto(url)
    await demo.getByRole('button',{name:'Explorar em 3D'}).click()
    const slider = demo.locator('#adjust')
    await slider.waitFor()
    for (const name of ['Glass','Alloy','Obsidian','Flux']) {
      await demo.getByRole('link',{name}).click()
      const box = await slider.boundingBox()
      await demo.mouse.move(box.x+10,box.y+box.height/2)
      await demo.mouse.down()
      for (let i=1;i<=20;i++) {
        await demo.mouse.move(box.x+10+(box.width-20)*i/20,box.y+box.height/2)
        await demo.waitForTimeout(65)
      }
      await demo.mouse.up()
      assert.ok(Number(await slider.inputValue())>=95)
      await demo.waitForTimeout(350)
      await demo.getByRole('button',{name:'Restaurar ajuste'}).click()
      await demo.waitForTimeout(250)
    }
    const video = demo.video()
    await recording.close()
    await video.saveAs('evidence/etapa-05/interacoes.webm')
    await video.delete()
  } finally {
    await recording.close()
  }
  console.log(report)
} finally {
  await browser.close(); server.close()
}









