import {analyse} from '../../finance.js'
import {evidence,templates} from '../../evidence.js'
import {getDb} from '../../../db'
import {revisions} from '../../../db/schema'
import {samples,valid,calc,fields} from '../../model'
import {getChatGPTUser} from '../../chatgpt-auth'
import {eq} from 'drizzle-orm'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
async function identity(){
 if(import.meta.env.DEV)return 'local-preview'
 return (await getChatGPTUser())?.userId
}
const fail=(msg,status=400)=>new Response(msg,{status,headers})
export async function GET(){
 if(!await identity())return fail('Sign in required',401)
 let rows=await getDb().select().from(revisions)
 return Response.json([...rows.map(x=>JSON.parse(x.data)),...samples].sort((a,b)=>b.stamp-a.stamp),{headers})}
export async function POST(req){
let actor=await identity()
if(!actor)return fail('Sign in required',401)
if(req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return fail('Request rejected',403)
let text=await req.text()
if(text.length>400000)return fail('Reduce input size',413)
let c,action,prev
try{
let payload=JSON.parse(text)
action=payload.action||'draft'
if(!['draft','submit','return','check'].includes(action))return fail('Unknown action')
c=Object.fromEntries(Object.entries(payload).filter(([k])=>[...Object.keys(fields),'id','stage','rev','books','security','files','reviewNote','importName','controls','plan'].includes(k)))
if(!Number.isSafeInteger(c.rev)||c.rev<0||c.id!==undefined&&(typeof c.id!=='string'||!/^LL-[a-zA-Z0-9]{1,40}$/.test(c.id)))return fail('Invalid version')
if(c.rev||c.id){
if(c.rev){let rows=await getDb().select().from(revisions).where(eq(revisions.id,c.id+'-'+c.rev));prev=rows.length?JSON.parse(rows[0].data):null}
else prev=samples.find(r=>r.id===c.id)
if(!prev)return fail('Unknown case version',409)}
if(['return','check'].includes(action)){
if(!prev||prev.review!=='Submitted'||prev.actor===actor)return fail('Only a different authorised reviewer can check or return a submitted revision.',403)
if(typeof c.reviewNote!=='string'||!c.reviewNote.trim())return fail('Enter a review rationale.')
c={...prev,reviewNote:c.reviewNote,stage:action==='check'?'Reviewed':'In review'}
}
if(!valid(c)||!c.books||action==='submit'&&!c.notes.trim())return fail('Complete inputs and analyst notes.')
for(let k of ['reviewNote','importName'])if(c[k]!=null&&(typeof c[k]!=='string'||c[k].length>3000))return fail('Invalid text')
if(Object.entries(c.controls||{}).some(([k,v])=>!['0','1','2','3','4'].includes(k)||typeof v!=='boolean'))return fail('Invalid controls')
for(let [k,v] of Object.entries(c.security||{}))if(!['value','haircut','pd','lgd','ead'].includes(k)||v!==''&&(!Number.isFinite(v)||v<0||v>(['value','ead'].includes(k)?1e8:100)))return fail('Invalid risk inputs')
for(let [k,f] of Object.entries(c.files||{}))if(!Object.hasOwn(templates,k)||typeof f.name!=='string'||typeof f.text!=='string')return fail('Invalid evidence')
evidence(c)
c.id ||= 'LL-'+crypto.randomUUID().slice(0,8)
c.rev++;c.stamp=Date.now();c.results=calc(c);c.analysis=analyse(c.books);c.actor=actor
c.review={draft:'Draft',submit:'Submitted',check:'Checked',return:'Returned'}[action]
}catch{return fail('Invalid statement or evidence format')}
let out=await getDb().insert(revisions).values({id:c.id+'-'+c.rev,data:JSON.stringify(c),stamp:c.stamp}).onConflictDoNothing().returning()
return out.length?Response.json(c,{headers}):fail('Version conflict. Reload to see latest changes.',409)}
