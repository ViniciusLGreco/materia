import {readFile,writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser=await chromium.launch({channel:'msedge'})
try {
  const page=await browser.newPage()
  for(const name of ['glass','alloy','obsidian','flux']) {
    const file='public/posters/'+name
    const input=(await readFile(file+'.webp')).toString('base64')
    const encoded=await page.evaluate(async input=>{
      const original=new Image()
      original.src='data:image/webp;base64,'+input
      await original.decode()
      const canvas=document.createElement('canvas')
      canvas.width=480
      canvas.height=374
      canvas.getContext('2d').drawImage(original,0,0,480,374)
      return canvas.toDataURL('image/webp',.88).split(',')[1]
    },input)
    const output=Buffer.from(encoded,'base64')
    if(output.toString('ascii',8,12)!=='WEBP') throw new Error('Browser did not encode WebP')
    await writeFile(file+'-480.webp',output)
  }
} finally { await browser.close() }

