import {unzipSync,strFromU8} from 'fflate'
import {splitLine} from './evidence'
import {keys,labels} from './finance'
function excel(bytes){
let total=0,files=unzipSync(bytes,{filter:f=>{
if(!/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(f.name))return false
if((total+=f.originalSize)>5000000)throw Error('Sheet too large')
return true}})
function xml(name){let x=new DOMParser().parseFromString(strFromU8(files['xl/'+name+'.xml']),'application/xml');if(x.querySelector('parsererror, f')||x.doctype)throw Error('Use a values-only spreadsheet');return x}
let strings=files['xl/sharedStrings.xml']?[...xml('sharedStrings').querySelectorAll('si')].map(x=>x.textContent):[]
return [...xml('worksheets/sheet1').querySelectorAll('row')].map(row=>{
let r=[]
for(let x of row.querySelectorAll('c')){
let col=x.getAttribute('r').match(/^[A-Z]+/)[0],v=x.querySelector('v, is')?.textContent||''
if(col.length!==1&&v)throw Error('Use the template')
if(col.length===1)r[col.charCodeAt(0)-65]=x.getAttribute('t')==='s'?strings[+v]:v}
return Array.from(r,v=>v??'')}).filter(r=>r.some(Boolean))}
async function pdf(bytes){
const url='/pdf.min.mjs',p=await import(/* @vite-ignore */ url)
p.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs'
let doc=await p.getDocument({data:bytes,isEvalSupported:false}).promise,lines=[]
try{if(doc.numPages>40)throw Error('Limit PDFs to 40 pages')
for(let i=1;i<=doc.numPages;i++){
let page=await doc.getPage(i),groups=[]
for(let item of (await page.getTextContent()).items){
if(!item.str?.trim())continue
let y=item.transform[5],line=groups.find(g=>Math.abs(g.y-y)<2)
if(!line)groups.push(line={y,parts:[]})
line.parts.push([item.transform[4],item.str])}
for(let g of groups.sort((a,b)=>b.y-a.y)){
let l=g.parts.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ').trim()
lines.push(l.includes(',')?splitLine(l):l.split(/\s+(?=-?\d+(?:\.\d+)?(?:\s|$))/))}}
return lines}finally{await doc.destroy()}}
export async function extract(file,kind){
if(file.size>4000000)throw Error('Maximum upload is 4 MB')
let ext=file.name.split('.').pop().toLowerCase(),bytes=new Uint8Array(await file.arrayBuffer())
if(!['xlsx','csv','pdf'].includes(ext))throw Error('Select CSV, XLSX or PDF')
let rows=ext==='xlsx'?excel(bytes):ext==='pdf'?await pdf(bytes):new TextDecoder().decode(bytes).trim().split(/\r?\n/).map(splitLine)
if(kind==='Financials'){
let clean=s=>s.toLowerCase().replace(/[^a-z]/g,''),found={}
for(let [label,...v] of rows){
let k=['Field',...keys].find(k=>clean(label)===clean(k)||labels[k]&&clean(labels[k])===clean(label))
if(!k)continue
if(found[k])throw Error('Ambiguous duplicate field '+k)
found[k]=[k,...Array.from({length:3},(_,i)=>v[i]??'')]}
if(!found.Field||keys.some(k=>!found[k]))throw Error('Use all financial template rows with a Field year header. Scans need OCR before import.')
rows=['Field',...keys].map(k=>found[k])}
return rows.map(r=>r.map(v=>'"'+String(v).trim().replaceAll('"','""')+'"').join(',')).join('\n')}
