import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
const dir = process.env.MATERIA_STORY_EVIDENCE ?? 'evidence/etapa-06'
await mkdir(dir,{recursive:true})
const root = resolve('dist')
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'}
const server = createServer(async(req,res)=>{
  try {
    const path = new URL(req.url,'http://localhost').pathname
    const file = resolve(root,'.'+(path==='/'?'/index.html':path))
    if(!file.startsWith(root+sep)) throw new Error('Outside test root')
    const bytes = await readFile(file)
    res.writeHead(200,{'content-type':types[extname(file)] ?? 'application/octet-stream'}).end(bytes)
  } catch { res.writeHead(404).end() }
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+'/'
let browser
const read = page => page.locator('#stage').evaluate(el=>JSON.parse(el.dataset.stats))
const settle = (page,material,timeout=30000) => page.waitForFunction(material=>{
  const source = document.querySelector('#stage').dataset.stats
  if(!source) return false
  const stats=JSON.parse(source)
  return stats.material===material && !stats.transitioning
},material,{timeout})
const visibleStage = page => page.locator('#stage').scrollIntoViewIfNeeded()
const snap = (page,file) => page.screenshot({path:dir+'/'+file+'.png',fullPage:true})
const still = ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function use(page,locator,mobile) {
  if(mobile) await locator.tap()
  else await locator.click()
}
async function record(mobile) {
  const viewport=mobile?{width:390,height:844}:{width:1360,height:1080}
  const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,recordVideo:{dir,size:viewport}})
  try {
    const page=await context.newPage()
    page.on('pageerror',error=>console.error('Recording page error',error))
    await page.goto(url)
    await page.locator('#poster').evaluate(el=>el.decode())
    await still(650)
    if(!mobile) await snap(page,'prologo')
    await use(page,page.getByRole('button',{name:'Explorar em 3D'}),mobile)
    await visibleStage(page)
    for(const name of ['Glass','Alloy','Obsidian','Flux']){
      await use(page,page.getByRole('link',{name,exact:true}),mobile)
      await visibleStage(page)
      await settle(page,name)
      await still(350)
      if(!mobile || name==='Flux') await snap(page,(mobile?'mobile-':'')+name.toLowerCase())
      await use(page,page.getByRole('button',{name:'Aumentar ajuste'}),mobile)
      await visibleStage(page)
      await still(420)
    }
    await use(page,page.getByRole('link',{name:'Ler o epílogo'}),mobile)
    await visibleStage(page)
    await settle(page,'Flux')
    await page.locator('#epilogo').scrollIntoViewIfNeeded()
    await still(700)
    assert.equal((await read(page)).adjustment,0)
    await snap(page,mobile?'mobile-epilogo':'epilogo')
    await use(page,page.getByRole('link',{name:'Revisitar Glass'}),mobile)
    await visibleStage(page)
    await settle(page,'Glass')
    await still(450)
    const video=page.video()
    await context.close()
    await video.saveAs(dir+'/'+(mobile?'mobile-emulado':'desktop')+'.webm')
    await video.delete()
  } finally { await context.close() }
}

try {
  const {chromium}= await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
  browser=await chromium.launch({channel:'msedge'})
  const page=await browser.newPage({viewport:{width:1360,height:1080}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  assert.equal(await page.locator('canvas').count(),1)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Ir para a exposição')
  await page.getByRole('button',{name:'Explorar em 3D'}).click()
  await visibleStage(page)
  await settle(page,'Glass')
  const first=await read(page)
  await page.getByRole('link',{name:'Alloy',exact:true}).click()
  await page.waitForFunction(()=>JSON.parse(document.querySelector('#stage').dataset.stats).transitioning)
  await page.locator('#stage').screenshot({path:dir+'/movimento-padrao.png'})
  await settle(page,'Alloy')
  const animated=await read(page)
  assert.ok(animated.frames>first.frames+1)
  const stable=animated.frames
  await still(400)
  assert.equal((await read(page)).frames,stable)
  // Send a rapid series of chapter selections and adjust the final chapter before the first cut settles.
  await page.evaluate(()=>{
    const links=document.querySelectorAll('.chapter-list a')
    for(const i of [2,0,1,3]) links[i].click()
    const adjust=document.querySelector('#adjust')
    adjust.value='70'
    adjust.dispatchEvent(new Event('input'))
  })
  assert.equal(new URL(page.url()).hash,'#flux')
  assert.equal(await page.locator('#adjust').inputValue(),'70')
  await settle(page,'Flux')
  assert.equal((await read(page)).adjustment,70)
  await page.getByRole('link',{name:'Ler o epílogo'}).click()
  await visibleStage(page)
  await page.waitForFunction(()=>{
    const {transitioning,adjustment}=JSON.parse(document.querySelector('#stage').dataset.stats)
    return transitioning && adjustment>0 && adjustment<70
  })
  await settle(page,'Flux')
  assert.equal((await read(page)).adjustment,0)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'epilogue-title')
  await page.goBack()
  assert.equal(await page.locator('#adjust').inputValue(),'70')
  await settle(page,'Flux')
  await page.goForward()
  assert.equal(new URL(page.url()).hash,'#epilogo')
  await settle(page,'Flux')
  await page.getByRole('link',{name:'Revisitar Glass'}).click()
  await page.emulateMedia({reducedMotion:'reduce'})
  await settle(page,'Glass')
  const reducedStart=await read(page)
  await page.getByRole('link',{name:'Alloy',exact:true}).click()
  await settle(page,'Alloy')
  await page.locator('#stage').screenshot({path:dir+'/movimento-reduzido.png'})
  const reducedEnd=await read(page)
  assert.ok(reducedEnd.frames-reducedStart.frames<=2)
  assert.equal(await page.locator('#stage').evaluate(el=>el.getAnimations({subtree:true}).length),0)
  const renderer=await page.locator('canvas').evaluate(canvas=>{
    const gl=canvas.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  })
  const warm=({geometries,textures,programs})=>({geometries,textures,programs})
  async function round() {
    for (const name of ['Glass','Alloy','Obsidian','Flux']){
      await page.getByRole('link',{name,exact:true}).click()
      await settle(page,name)
    }
    return warm(await read(page))
  }
  await page.emulateMedia({reducedMotion:'no-preference'})
  const initial=await round()
  for(let i=0;i<4;i++) assert.deepEqual(await round(),initial)
  assert.deepEqual(errors,[])
  const fallback=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
  await fallback.goto(url+'#epilogo')
  assert.equal(await fallback.locator('article:visible').count(),4)
  assert.equal(await fallback.locator('#epilogo:visible').count(),1)
  await fallback.getByRole('link',{name:'Revisitar Glass'}).click()
  assert.equal(new URL(fallback.url()).hash,'#glass')
  assert.equal(await fallback.locator('.chapter-still').count(),4)
  await snap(fallback,'sem-javascript')
  const unsupported = await browser.newPage({viewport:{width:1360,height:1080}})
  await unsupported.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type === 'webgl2' ? null : original.call(this,type,...args)
    }
  })
  await unsupported.goto(url)
  await unsupported.getByRole('button',{name:'Explorar em 3D'}).click()
  await unsupported.getByRole('status').filter({hasText:'WebGL 2 indisponível'}).waitFor()
  await unsupported.getByRole('link',{name:'Flux',exact:true}).click()
  await unsupported.getByRole('link',{name:'Ler o epílogo'}).click()
  await unsupported.locator('#poster').evaluate(el=>el.decode())
  assert.ok(await unsupported.locator('#poster').isVisible())
  assert.ok(await unsupported.locator('#epilogo').isVisible())
  await unsupported.getByRole('link',{name:'Revisitar Glass'}).click()
  assert.equal(new URL(unsupported.url()).hash,'#glass')
  if (!process.env.MATERIA_SKIP_VIDEO) {
    await record(false)
    await record(true)
  }
  await writeFile(dir+'/validacao.json',JSON.stringify({browser:browser.version(),renderer,framesStandard:animated.frames-first.frames,framesReduced:reducedEnd.frames-reducedStart.frames,resources:initial,additionalChapterSwitches:16},null,2))
  console.log('Story, reduced motion, interrupted cuts, fallback, and both videos passed.')
} finally {
  await browser?.close()
  server.close()
}




