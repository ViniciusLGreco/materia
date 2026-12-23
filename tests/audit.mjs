import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {gzipSync} from 'node:zlib'

const before=process.env.MATERIA_BASELINE==='1'
const widths=[320,360,390,768,1024,1440]
const root=resolve('dist')
const output='evidence/etapa-07/'+(before?'antes':'depois')
await mkdir(output,{recursive:true})
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'}
const server=createServer(async(req,res)=>{
  try {
    const name=new URL(req.url,'http://localhost').pathname
    const file=resolve(root,'.'+(name==='/'?'/index.html':name))
    if(!file.startsWith(root+sep)) throw new Error()
    res.writeHead(200,{'content-type':types[extname(file)] ?? 'application/octet-stream'}).end(await readFile(file))
  } catch { res.writeHead(404).end() }
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+'/'
let browser
const stats=page=>page.locator('#stage').evaluate(el=>JSON.parse(el.dataset.stats))
const settle=(page,material,value)=>page.waitForFunction(({material,value})=>{
  const raw=document.querySelector('#stage').dataset.stats
  if(!raw) return false
  const s=JSON.parse(raw)
  return s.material===material && !s.transitioning && (value===undefined || s.adjustment===value)
},{material,value})
const screenshot=(page,name)=>page.screenshot({path:output+'/'+name+'.png',fullPage:true,animations:'disabled'})
const charts={}
try {
  const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
  browser=await chromium.launch({channel:'msedge'})
  const page=await browser.newPage({viewport:{width:1440,height:1100},reducedMotion:'reduce'})
  const errors=[]
  const requests=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',request=>requests.push(new URL(request.url()).pathname))
  await page.addInitScript(()=>{
    new PerformanceObserver(entries=>{
      for(const entry of entries.getEntries()) window.__lcp={ms:entry.startTime,element:entry.element?.id??''}
    }).observe({type:'largest-contentful-paint',buffered:true})
  })
  await page.goto(url)
  await page.locator('#poster').evaluate(el=>el.decode())
  await screenshot(page,'prologo')
  charts.initialRequests=[...new Set(requests)]
  charts.navigation=await page.evaluate(()=>({lcp:window.__lcp, dcl:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd}))
  charts.desktopStart=await page.locator('#start').boundingBox()
  assert.ok(!charts.initialRequests.some(name=>name.includes('/scene.')))
  await page.getByRole('button',{name:'Explorar em 3D'}).click()
  await settle(page,'Glass')
  charts.sceneAfterOptIn=requests.filter(name=>name.includes('/scene.'))
  assert.equal(charts.sceneAfterOptIn.length,1)
  const materialNames=['Glass','Alloy','Obsidian','Flux']
  for(const name of materialNames) {
    await page.getByRole('link',{name,exact:true}).click()
    await page.locator('#stage').scrollIntoViewIfNeeded()
    await settle(page,name)
    await screenshot(page,name.toLowerCase())
  }
  await page.getByRole('link',{name:'Ler o epílogo'}).click()
  await settle(page,'Flux',0)
  await screenshot(page,'epilogo')
  const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  await mobile.goto(url)
  await mobile.locator('#poster').evaluate(el=>el.decode())
  await screenshot(mobile,'mobile-prologo')
  await mobile.getByRole('button',{name:'Explorar em 3D'}).tap()
  await mobile.getByRole('link',{name:'Flux',exact:true}).tap()
  await mobile.locator('#stage').scrollIntoViewIfNeeded()
  await settle(mobile,'Flux')
  assert.equal((await stats(mobile)).light,true)
  await screenshot(mobile,'mobile-flux')
  await mobile.getByRole('link',{name:'Ler o epílogo'}).tap()
  await mobile.locator('#stage').scrollIntoViewIfNeeded()
  await settle(mobile,'Flux',0)
  await screenshot(mobile,'mobile-epilogo')
  const staticPage=await browser.newPage({viewport:{width:1440,height:1100},javaScriptEnabled:false})
  await staticPage.goto(url)
  for(const image of await staticPage.locator('.chapter-still').all()) {
    await image.scrollIntoViewIfNeeded()
    await image.evaluate(el=>el.decode())
  }
  await screenshot(staticPage,'estatico')
  assert.equal(await staticPage.locator('article:visible').count(),4)
  assert.equal(await staticPage.locator('#epilogo:visible').count(),1)
  charts.widths=[]
  for(const width of widths){
    await page.setViewportSize({width,height:900})
    await page.goto(url)
    await page.locator('#poster').evaluate(el=>el.decode())
    const layout=await page.evaluate(()=>{
      const box=selector=>document.querySelector(selector).getBoundingClientRect().toJSON()
      const {scrollWidth,clientWidth}=document.documentElement
      return {scrollWidth,clientWidth,cta:box('#start'),index:box('.chapter-list a'),
        widest:[...document.querySelectorAll('main *')].filter(el=>el.getBoundingClientRect().right>clientWidth+.5).map(el=>el.className||el.tagName)}
    })
    charts.widths.push({width,...layout})
    if(!before){
      assert.equal(layout.scrollWidth,width)
      assert.ok(layout.index.width>=24 && layout.index.height>=44)
    }
  }
  charts.revisits=[]
  for(const [browserPage,method,reduced] of [[page,'click',true],[page,'click',false],[mobile,'tap',true]]) {
    await browserPage.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    await browserPage.goto(url)
    await browserPage.getByRole('button',{name:'Explorar em 3D'})[method]()
    await browserPage.locator('#stage').scrollIntoViewIfNeeded()
    await settle(browserPage,'Glass')
    for(let attempt=0;attempt<4;attempt++){
      await browserPage.getByRole('link',{name:'Flux',exact:true})[method]()
      await browserPage.locator('#stage').scrollIntoViewIfNeeded()
      await settle(browserPage,'Flux')
      await browserPage.getByRole('button',{name:'Aumentar ajuste'})[method]()
      await browserPage.getByRole('link',{name:'Ler o epílogo'})[method]()
      await browserPage.locator('#stage').scrollIntoViewIfNeeded()
      await settle(browserPage,'Flux',0)
      await browserPage.getByRole('link',{name:'Revisitar Glass'})[method]()
      await browserPage.locator('#stage').scrollIntoViewIfNeeded()
      await settle(browserPage,'Glass')
      assert.equal(new URL(browserPage.url()).hash,'#glass')
    }
    charts.revisits.push({method,reduced,attempts:4})
  }
  if(!before){
    assert.ok(charts.widths.every(item=>item.cta.y>0 && item.cta.y<(item.width<=840?550:750)))
    const keyboard=await browser.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'})
    await keyboard.goto(url)
    const posterSource=await keyboard.locator('#poster').evaluate(async el=>{ await el.decode(); return el.currentSrc })
    assert.ok(posterSource.endsWith('/glass-480.webp'))
    await keyboard.keyboard.press('Tab')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.className),'skip')
    await keyboard.keyboard.press('Enter')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.id),'exposicao')
    await keyboard.keyboard.press('Tab')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.id),'start')
    const focus=await keyboard.locator('#start').evaluate(el=>{
      const style=getComputedStyle(el), rect=el.getBoundingClientRect()
      return {style:style.outlineStyle,width:style.outlineWidth,color:style.outlineColor,visible:rect.top>=0&&rect.bottom<=innerHeight}
    })
    assert.equal(focus.style,'solid')
    assert.equal(focus.width,'2px')
    assert.equal(focus.visible,true)
    await keyboard.keyboard.press('Enter')
    const slider=keyboard.getByRole('slider',{name:'Direção da luz'})
    await slider.waitFor()
    assert.equal(await keyboard.evaluate(()=>document.activeElement.id),'adjust')
    await keyboard.keyboard.press('End')
    assert.match(await slider.getAttribute('aria-valuetext'),/100%/)
    await keyboard.keyboard.press('Shift+Tab')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.id),'less')
    await keyboard.keyboard.press('Space')
    assert.equal(await slider.inputValue(),'95')
    await keyboard.keyboard.press('Tab')
    await keyboard.keyboard.press('Tab')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.id),'more')
    await keyboard.keyboard.press('Space')
    assert.equal(await slider.inputValue(),'100')
    await keyboard.keyboard.press('Tab')
    await keyboard.keyboard.press('Space')
    assert.equal(await slider.inputValue(),'50')
    await keyboard.keyboard.press('Tab')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.id),'quality')
    await keyboard.keyboard.press('Tab')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.id),'stop')
    await keyboard.keyboard.press('Enter')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.id),'start')
    await keyboard.keyboard.press('Tab')
    assert.equal(await keyboard.evaluate(()=>document.activeElement.hash),'#glass')
    await keyboard.keyboard.press('Tab')
    await keyboard.keyboard.press('Enter')
    assert.equal(new URL(keyboard.url()).hash,'#alloy')
    await keyboard.waitForFunction(()=>document.querySelector('#chapter-announcement').textContent.includes('Alloy'))
    charts.accessibility={focus,posterSource:new URL(posterSource).pathname,keyboard:'skip, open, slider, step, reset, quality, close, index'};
    const context=await browser.newPage({viewport:{width:1024,height:900},reducedMotion:'reduce'})
    await context.goto(url)
    await context.getByRole('button',{name:'Explorar em 3D'}).click()
    await context.locator('#stage').scrollIntoViewIfNeeded()
    await settle(context,'Glass')
    const supported=await context.locator('canvas').evaluate(canvas=>{
      const ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
      if(!ext)return false
      window.__recover=()=>ext.restoreContext()
      ext.loseContext()
      return true
    })
    assert.ok(supported)
    await context.getByRole('status').filter({hasText:'Contexto WebGL perdido'}).waitFor()
    assert.ok(await context.locator('#poster').isVisible())
    await context.evaluate(()=>window.__recover())
    await context.getByRole('button',{name:'Tentar 3D novamente'}).click()
    await context.locator('#stage').scrollIntoViewIfNeeded()
    await settle(context,'Glass')
    const blocked=await browser.newPage()
    await blocked.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...rest){return type==='webgl2'?null:get.call(this,type,...rest)}
    })
    await blocked.goto(url)
    await blocked.getByRole('button',{name:'Explorar em 3D'}).click()
    await blocked.getByRole('status').filter({hasText:'WebGL 2 indisponível'}).waitFor()
    assert.ok(await blocked.locator('#poster').isVisible())
    charts.accessibility.contextRecovery=true
    charts.accessibility.noWebGL=true
  }
  charts.errors=errors
  assert.deepEqual(errors,[])
  charts.assets=[]
  for(const group of ['_astro','posters']){
    for(const name of await readdir(resolve(root,group))){
      const bytes=await readFile(resolve(root,group,name))
      charts.assets.push({name:group+'/'+name,bytes:bytes.length,gzip:gzipSync(bytes).length})
    }
  }
  await writeFile(output+'/audit.json',JSON.stringify(charts,null,2))
  console.log(JSON.stringify({before,widths:charts.widths.map(x=>[x.width,x.scrollWidth,x.cta.y,x.widest]),navigation:charts.navigation,revisits:charts.revisits}))
} finally {
  await browser?.close()
  server.close()
}



