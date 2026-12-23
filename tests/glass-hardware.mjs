import { createServer } from 'node:http'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'

const chunks = await readdir('dist/_astro')
const scene = chunks.find(file => /^scene\..+\.js$/.test(file))
const server = createServer(async (req,res) => {
  if (req.url === '/') {
    res.setHeader('Content-Type','text/html')
    res.end('<style>body{margin:0;background:#141210}canvas{display:block;width:min(900px,100vw);height:min(620px,100vh)}</style><canvas></canvas>')
  } else if (chunks.includes(req.url.slice(1)) && req.url.endsWith('.js')) {
    res.setHeader('Content-Type','text/javascript')
    res.end(await readFile('dist/_astro'+req.url))
  } else res.writeHead(404).end()
})
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
let browser
try {
  const {chromium} = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
  browser = await chromium.launch({channel:'msedge'})
  const page = await browser.newPage({viewport:null})
  await page.goto('http://127.0.0.1:'+server.address().port+'/')
  const reverse = process.env.MATERIA_REVERSE === '1'
  const result = await page.evaluate(async ({file,reverse}) => {
    const canvas = document.querySelector('canvas')
    const {createScene} = await import('/'+file)
    let scene
    try { scene = createScene(canvas) } catch { return {available:false, reason:'WebGL 2 indisponível'} }
    try {
      const gl = canvas.getContext('webgl2')
      const extension = gl.getExtension('WEBGL_debug_renderer_info')
      const renderer = extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : ''
      if (!renderer || /swiftshader|microsoft basic|llvmpipe|software|virtual|warp/i.test(renderer)) {
        return {available:false, renderer, reason:'GPU física não confirmada'}
      }
      const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
      const tiers = []
      const summary = values => {
        values.sort((a,b)=>a-b)
        return values.length ? {samples:values.length,median:values[Math.ceil(values.length*.5)-1],p95:values[Math.ceil(values.length*.95)-1]} : null
      }
      const nextFrame = () => new Promise(resolve=>requestAnimationFrame(resolve))
      for (const light of (reverse ? [true,false] : [false,true])) {
        const intervals = [], cpu = [], gpu = [], pending = []
        let previous = 0, disjoint = false, stats
        function collect() {
          if (!timer) return
          disjoint ||= gl.getParameter(timer.GPU_DISJOINT_EXT)
          while (pending.length && gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)) {
            const query = pending.shift()
            gpu.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6)
            gl.deleteQuery(query)
          }
        }
        for (let i=0;i<145;i++) {
          const timestamp = await nextFrame()
          collect()
          const query = timer && i>=25 ? gl.createQuery() : null
          if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
          const started = performance.now()
          stats = scene.draw(0,50+40*Math.sin(i/18),light)
          const duration = performance.now() - started
          if (query) {
            gl.endQuery(timer.TIME_ELAPSED_EXT)
            pending.push(query)
          }
          if(i>=25) {
            intervals.push(timestamp-previous)
            cpu.push(duration)
          }
          previous = timestamp
        }
        for(let i=0;i<30 && pending.length;i++) {
          await nextFrame()
          collect()
        }
        pending.forEach(query=>gl.deleteQuery(query))
        tiers.push({mode:light?'Leve':'Completa', drawingBuffer:[canvas.width,canvas.height],
          rafOver33:intervals.filter(value=>value>33).length, gpuOver12:gpu.filter(value=>value>12).length,
          rafMs:summary(intervals), cpuDrawMs:summary(cpu), gpuMs:disjoint?null:summary(gpu), disjoint, stats})
      }
      return {available:true, renderer, dpr:devicePixelRatio, canvasCss:[canvas.clientWidth,canvas.clientHeight],
        timerQuery:!!timer, tiers}
    } finally {
      scene.dispose()
    }
  },{file:scene,reverse})
  const out = {...result, browser:'Edge '+browser.version(), mode:'headless, sem forçar renderer'}
  await mkdir('evidence/etapa-05',{recursive:true})
  await writeFile(reverse ? 'evidence/etapa-05/glass-hardware-invertido.json' : 'evidence/etapa-05/glass-hardware.json',JSON.stringify(out,null,2)+'\n')
  console.log(out)
} finally {
  await browser?.close()
  server.close()
}





