import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {templates,readTable,evidence,risk} from './app/evidence.js'
import {samples,calc,valid} from './app/model.js'
import {spread,analyse,csv} from './app/finance.js'
import {extract} from './app/reader.js'
let c={...samples[0],books:spread(samples[0]),files:Object.fromEntries(Object.entries(templates).map(([k,text])=>[k,{name:k,text}]))}
let e=evidence(c)
assert.equal(e.bank.alerts.length,3);assert.equal(e.bank.credit,71000000);assert.equal(e.sales,396);assert.equal(e.full,true);assert.equal(e.dpd,35);assert.deepEqual(e.peer,[13,1.5,1.3])
assert.throws(()=>readTable('Bank',templates.Bank.replace('2025-04-01','2025-02-30')))
assert.throws(()=>readTable('Bank',templates.Bank.replace(',0,300000',',100,300000')))
assert.deepEqual(risk({...c,security:{value:125,haircut:20,ead:100,pd:5,lgd:40}}),{ltv:75,loss:2})
for(let [k,text] of Object.entries(templates))assert.deepEqual(readTable(k,await extract(new File([text],'sample.csv'),k)),readTable(k,text))
let actor=null,db=new Map()
let getDb=()=>({select:()=>({from:()=>({where:key=>db.has(key)?[db.get(key)]:[]})}),insert:()=>({values:v=>({onConflictDoNothing:()=>({returning:()=>{if(db.has(v.id))return [];db.set(v.id,v);return [v]}})})})})
let code=readFileSync('app/api/cases/route.js','utf8').replace(/^import .*$/gm,'').replaceAll('export ','').replace('import.meta.env.DEV','false')
let post=Function('getChatGPTUser','getDb','revisions','eq','templates','valid','calc','samples','analyse','evidence','fields',code+';return POST')(()=>actor?{userId:actor}:null,getDb,{},(_,k)=>k,templates,valid,calc,samples,analyse,evidence,(await import('./app/model.js')).fields)
let send=c=>post(new Request('https://example.org',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(c)}))
assert.equal((await send(c)).status,401)
actor='maker';let first=await send({...c,action:'submit'});assert.equal(first.status,200)
let revision=await first.json()
assert.equal((await send({...revision,reviewNote:'check',action:'check'})).status,403)
assert.equal((await send(c)).status,409)
actor='checker';let checked=await (await send({...revision,amount:1,reviewNote:'checked',action:'check'})).json();assert.equal(checked.amount,75);assert.equal(checked.review,'Checked')
console.log('Evidence and mocked review route checks passed')
