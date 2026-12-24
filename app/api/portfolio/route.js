import {env} from 'cloudflare:workers'
import {GET as cases} from '../cases/route'
import {getChatGPTUser} from '../../chatgpt-auth'
import {calc} from '../../model'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store'}
async function handle(req,save){
 if(!await getChatGPTUser())return new Response('Sign in required',{status:401})
 if(save&&(req.headers.get('sec-fetch-site')==='cross-site'||req.headers.get('content-type')!=='application/json'))return new Response('Rejected',{status:403})
 try{
 if(!env.LL_ENDPOINT||!env.LL_ACCESS||!env.LL_KEY)throw Error()
 let url=env.LL_ENDPOINT+'/rest/v1/portfolio_history',auth={apikey:env.LL_KEY,'x-ledger-access':env.LL_ACCESS}
 if(save){
 let source=await cases()
 if(!source.ok)throw Error()
 let seen=new Set(),list=(await source.json()).filter(x=>!seen.has(x.id)&&seen.add(x.id))
 let body={applications:list.length,requested:list.reduce((s,c)=>s+c.amount,0),flagged:list.filter(c=>calc(c).flags.length).length,reviewing:list.filter(c=>c.stage==='In review').length}
 let r=await fetch(url,{method:'POST',headers:{...auth,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(body)})
 if(!r.ok)throw Error()
 return Response.json(await r.json(),{headers})
 }
 let r=await fetch(url+'?order=saved_at.desc&limit=50',{headers:auth})
 if(!r.ok)throw Error()
 return Response.json(await r.json(),{headers})
 }catch{return new Response('Snapshot service unavailable',{status:503,headers})}}
export function GET(req){return handle(req,false)}
export function POST(req){return handle(req,true)}
