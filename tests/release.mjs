import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const directory = 'evidence/release'
const base = '/materia/'
const root = resolve('dist')
const types = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png' }
const server = createServer(async (req,res) => {
  try {
    const path = new URL(req.url,'http://127.0.0.1').pathname
    if(path===base.slice(0,-1)) { res.writeHead(308,{Location:base}).end(); return }
    if(!path.startsWith(base)) { res.writeHead(404).end(); return }
    const file=resolve(root,path.slice(base.length)||'index.html')
    if(!file.startsWith(root+sep)) {res.writeHead(404).end();return}
    const body=await readFile(file)
    res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-store'}).end(body)
  } catch { res.writeHead(404).end() }
})
await mkdir(directory,{recursive:true})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+base
const materials=['Glass','Alloy','Obsidian','Flux']
const output=[]
const settle=(page,name,value)=>page.waitForFunction(({name,value})=>{
  const raw=document.querySelector('#stage').dataset.stats
  if(!raw) return false
  const result=JSON.parse(raw)
  return result.material===name && !result.transitioning && (value===undefined || result.adjustment===value)
},{name,value},{timeout:10000})

async function collect(name, engine) {
  const result={name,static:false,interactive:false}
  let browser
  try {
    browser=await engine.launch(name==='Chromium' ? {channel:'msedge',timeout:15000} : {timeout:15000})
    result.version=browser.version()
    const page=await browser.newPage({viewport:{width:1440,height:1100},reducedMotion:'reduce'})
    page.setDefaultTimeout(10000)
    console.log(name+' landing')
    const issues=[]
    const addresses=[]
    page.on('pageerror',e=>issues.push(e.message))
    page.on('response',response=>{if(response.status()>=400) issues.push(response.status()+' '+new URL(response.url()).pathname)})
    page.on('request',request=>addresses.push(request.url()))
    assert.equal((await page.goto(url)).status(),200)
    await page.locator('#poster').evaluate(el=>{el.loading='eager';return Promise.race([el.decode(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Image decode timed out')),8000))])})
    assert.equal((await page.locator('h1').innerText()).replace(/\s+/g,' '),'Câmara de Incidência')
    assert.ok(!addresses.some(address=>new URL(address).pathname.includes('/scene.')))
    for (const material of materials) {
      await page.goto(url+'#'+material.toLowerCase())
      await page.getByRole('heading',{name:material,exact:true}).waitFor()
      await page.waitForFunction(name=>document.querySelector('#poster').currentSrc.includes(name),material.toLowerCase())
      await page.locator('#poster').evaluate(el=>{el.loading='eager';return Promise.race([el.decode(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Image decode timed out')),8000))])})
    }
    await page.getByRole('link',{name:'Ler o epílogo'}).click()
    await page.getByRole('heading',{name:'A abertura permanece'}).waitFor()
    await page.getByRole('link',{name:'Revisitar Glass'}).click()
    assert.equal(new URL(page.url()).hash,'#glass')
    console.log(name+' static gallery')
    const fallback=await browser.newPage({javaScriptEnabled:false})
    fallback.setDefaultTimeout(10000)
    await fallback.goto(url+'#epilogo',{waitUntil:'domcontentloaded',timeout:8000})
    assert.equal(await fallback.locator('article:visible').count(),4)
    assert.ok(await fallback.locator('#epilogo').isVisible())
    const href=await fallback.getByRole('link',{name:'Revisitar Glass'}).getAttribute('href')
    assert.equal(href,'#glass')
    for(const image of await fallback.locator('.chapter-still').all()) {
      const path=await image.getAttribute('src')
      const response=await fallback.request.get(new URL(path,url).href,{timeout:6000})
      assert.equal(response.status(),200)
      assert.equal(response.headers()['content-type'],'image/webp')
    }
    await fallback.close()
    result.static=true
    console.log(name+' WebGL')

    await page.getByRole('button',{name:'Explorar em 3D'}).click()
    await page.waitForFunction(()=>{
      const status=document.querySelector('#status').textContent
      return status.includes('Cena 3D ativa') || status.includes('WebGL 2 indisponível')
    })
    if((await page.getByRole('status').innerText()).includes('WebGL 2 indisponível')){
      assert.ok(await page.locator('#poster').isVisible())
      result.limitation='WebGL 2 unavailable in this browser environment. Static fallback verified.'
    } else {
      for(const [i,material] of materials.entries()) {
        await page.getByRole('link',{name:material,exact:true}).click()
        await page.locator('#stage').scrollIntoViewIfNeeded()
        await settle(page,material)
        const slider=page.getByRole('slider')
        await slider.press('End')
        assert.match(await slider.getAttribute('aria-valuetext'),/100%/)
        await settle(page,material,100)
        await page.getByRole('button',{name:'Restaurar ajuste'}).click()
        await settle(page,material,[50,38,50,0][i])
      }
      await page.getByRole('slider').press('End')
      await settle(page,'Flux',100)
      await page.getByRole('link',{name:'Ler o epílogo'}).click()
      await page.locator('#stage').scrollIntoViewIfNeeded()
      await settle(page,'Flux',0)
      await page.getByRole('link',{name:'Revisitar Glass'}).click()
      await page.locator('#stage').scrollIntoViewIfNeeded()
      await settle(page,'Glass',50)
      await page.getByRole('link',{name:'Flux',exact:true}).click()
      await page.locator('#stage').scrollIntoViewIfNeeded()
      await settle(page,'Flux',100)
      assert.equal((await page.locator('#stage').evaluate(el=>JSON.parse(el.dataset.stats))).transitioning,false)
      result.interactive=true
    }
    assert.ok(addresses.every(address=>address.startsWith(url)))
    assert.deepEqual(issues,[])
    result.requests=addresses.length
  } catch(error) { result.error=String(error.message) }
  finally { await browser?.close() }
  return result
}

async function lcp() {
  const browser=await chromium.launch({channel:'msedge'})
  try {
    const samples=[]
    for(let i=0;i<5;i++){
      const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
      try {
        const page=await context.newPage()
        const session=await context.newCDPSession(page)
        await session.send('Network.enable')
        await session.send('Network.setCacheDisabled',{cacheDisabled:true})
        await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'})
        await session.send('Emulation.setCPUThrottlingRate',{rate:4})
        await page.addInitScript(()=>new PerformanceObserver(entries=>{
          for(const e of entries.getEntries()) window.__lcp={ms:e.startTime,id:e.element?.id}
        }).observe({type:'largest-contentful-paint',buffered:true}))
        await page.goto(url)
        await page.locator('#poster').evaluate(el=>{el.loading='eager';return Promise.race([el.decode(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Image decode timed out')),8000))])})
        await page.waitForFunction(()=>window.__lcp?.id==='poster',{},{timeout:8000})
        samples.push(await page.evaluate(()=>window.__lcp.ms))
      } finally {await context.close()}
    }
    const sorted=[...samples].sort((a,b)=>a-b)
    return {samples,median:sorted[2],p75:sorted[3],viewport:'390×844, DPR 2',cpu:4,downKbps:1600,upKbps:750,latencyMs:150,targetMs:2500}
  } finally {await browser.close()}
}

try {
  for(const [name,engine] of [['Chromium',chromium],['Firefox',firefox],['WebKit',webkit]]) {
    output.push(await collect(name,engine))
    console.log(output.at(-1))
  }
  let performance
  try { performance=await lcp() } catch(error){performance={error:error.message}}
  await writeFile(directory+'/results.json',JSON.stringify({browsers:output,performance},null,2)+'\n')
  console.log(performance)
  if(output.some(result=>result.error) || performance.error) process.exitCode=1
} finally {server.close()}




