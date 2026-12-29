import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
const read = (path) => readFileSync(path, 'utf-8')
const assets = {}
const types = {
  woff2: 'font/woff2',
  webp: 'image/webp',
  png: 'image/png',
  svg: 'image/svg+xml',
  txt: 'text/plain;charset=utf-8',
}
function scan(dir) {
  for (const e of readdirSync(join('static', dir), { withFileTypes: true })) {
    const name = dir + e.name
    if (e.isDirectory()) {
      scan(name + '/')
      continue
    }
    const kind = name.split('.').at(-1)
    if (!types[kind]) continue
    const file = readFileSync(join('static', name))
    assets['./' + name] = [types[kind], file.toString('base64')]
  }
}
scan('')
const bundle = read('portable-build/star.js')
const css = read('portable-build/star.css')
const src = read('portable-build/index.html')
const b64 = (s) => gzipSync(Buffer.from(s), { level: 9 }).toString('base64')
const output = process.argv[2] || '星笺-离线版.html'
const head = src
  .slice(0, src.indexOf('</head>'))
  .replace(/<link[^>]+>/g, '')
  .replace(/<script[^>]*src=[^>]+><\/script>/g, '')
const js = b64(bundle)
const style = b64(css)
const runner = String.raw`(async()=>{
 const boot=document.getElementById('boot')
 const files=OFFLINE_ASSETS
 const urls=new Map()
 const bytes=b=>{const binary=atob(b),out=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)out[i]=binary.charCodeAt(i);return out}
 window.__xjFile=(path)=>{
  if(!Object.hasOwn(files,path))return path
  if(!urls.has(path)){
   const [type,b64]=files[path];urls.set(path,URL.createObjectURL(new Blob([bytes(b64)],{type})))
   files[path][1]=''
  }
  return urls.get(path)
 }
 const get=window.__xjFile
 try{
  const icon=document.createElement('link');icon.rel='icon';icon.href=get('./logo.svg');document.head.appendChild(icon)
  if(typeof DecompressionStream==='undefined')throw Error('请更新浏览器后再打开，推荐使用新版 Edge、Chrome 或 Safari。')
  const extract=async b=>new Response(new Blob([bytes(b)]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
  const [css,js]=await Promise.all([extract('OFFLINE_CSS'),extract('OFFLINE_JS')])
  const style=document.createElement('style')
  style.textContent=css.replace(/url\((\.\/[^)]+)\)/g,(_,p)=>'url('+get(p)+')')
  document.head.appendChild(style)
  const script=document.createElement('script')
  script.textContent=js
  document.body.appendChild(script)
  script.remove()
 }catch(e){boot.style.font='16px sans-serif';boot.textContent='无法打开离线版。'+e.message}
})()
`
const assembled = runner
  .replace('OFFLINE_JS', () => js)
  .replace('OFFLINE_CSS', () => style)
  .replace('OFFLINE_ASSETS', () => JSON.stringify(assets))
writeFileSync(
  output,
  head +
    '</head><body><div id="root"><div id="boot">✧　星笺</div></div><noscript>请打开 JavaScript 后再使用。</noscript><script>' +
    assembled +
    '</script></body></html>',
)
console.log('离线版已生成', Object.keys(assets).length, '项资源', readFileSync(output).length, '字节')
