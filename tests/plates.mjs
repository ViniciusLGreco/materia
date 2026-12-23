import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
const output = 'evidence/etapa-05'
await mkdir(output, {recursive:true})
const chunks = await readdir('dist/_astro')
const scene = chunks.find(file => /^scene\..+\.js$/.test(file))
assert.ok(scene, 'Build the Astro project first')
const server = createServer(async (req,res) => {
  if (new URL(req.url,'http://localhost').pathname === '/') {
    res.setHeader('Content-Type','text/html')
    res.end('<style>body{margin:0}canvas{display:block;width:960px;height:747px}</style><canvas></canvas>')
    return
  }
  const filename = req.url.slice('/_astro/'.length)
  if (!req.url.startsWith('/_astro/') || !chunks.includes(filename) || !filename.endsWith('.js')) { res.writeHead(404).end(); return }
  res.setHeader('Content-Type','text/javascript')
  res.end(await readFile('dist/_astro/'+filename))
})
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
let browser
try {
  const {chromium} = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
  browser = await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  const page = await browser.newPage({viewport:{width:960,height:747},deviceScaleFactor:1})
  const materials = ['glass','alloy','obsidian','flux']
  const defaults = [50,38,50,0]
  const variants = materials.flatMap((name,index) => [
    {index, light:false, file:name+'-completa.png', poster:true},
    {index, light:true, file:name+'-leve.png', poster:false}
  ])
  variants.push({index:3, light:false, file:'flux-0.png', value:0}, {index:3, light:false, file:'flux-100.png', value:100})
  for (const {index,light,file,poster,value=defaults[index]} of variants) {
    await page.goto('http://127.0.0.1:'+server.address().port+'/')
    await page.evaluate(async ({url,index,value,light}) => {
      const {createScene} = await import(url)
      const renderer = createScene(document.querySelector('canvas'))
      renderer.draw(index,value,light)
    }, {url:'/_astro/'+scene,index,value,light})
    const plate = await page.locator('canvas').screenshot({path:output+'/'+file})
    if (!poster) continue
    const webp = await page.evaluate(async (png) => {
      const img = new Image()
      img.src = 'data:image/png;base64,'+png
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      canvas.getContext('2d').drawImage(img,0,0)
      return canvas.toDataURL('image/webp',.9).split(',')[1]
    },plate.toString('base64'))
    await writeFile('public/posters/'+materials[index]+'.webp', Buffer.from(webp,'base64'))
  }
  assert.notDeepEqual(await readFile(output+'/flux-0.png'),await readFile(output+'/flux-100.png'))
  console.log('Ten matched renders and four WebP posters saved.')
} finally {
  await browser?.close()
  server.close()
}




