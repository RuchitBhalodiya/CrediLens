import {useState,useEffect} from 'react'
import {ArrowUpRight,ChevronDown,Cloud,ChartNoAxesCombined,FolderOpen,AlarmClock,ShieldAlert,Layers3} from 'lucide-react'
import {calc} from './model'
const currency=v=>'₹'+(v>=100?(v/100).toFixed(2)+' Cr':Number(v.toFixed(2))+' L')
const day=n=>new Date(n*86400000).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
function Curve({rows,units}){
const [pos,P]=useState(null)
let events=rows.map(x=>({...x,d:Math.floor(x.stamp/86400000)})),lo=Math.min(...events.map(x=>x.d)),hi=Math.max(lo+1,...events.map(x=>x.d)),count=Math.min(45,hi-lo+1)
let points=Array.from({length:count},(_,i)=>{
 let d=lo+Math.round(i*(hi-lo)/(count-1)),map=new Map()
 for(let r of events)if(r.d<=d&&!map.has(r.id))map.set(r.id,r.amount)
 return {d,v:units?map.size:[...map.values()].reduce((s,v)=>s+v,0),x:600*i/(count-1)}
})
let max=Math.max(...points.map(p=>p.v),1)
for(let p of points)p.y=106-98*p.v/max
let path=points.reduce((s,p,i)=>{let prev=points[i-1],mid=(p.x+prev?.x)/2;return s+(i?' C'+mid+' '+prev.y+' '+mid+' '+p.y+' '+p.x+' '+p.y:'M0 '+p.y)},'')
let at=points[pos]||points.at(-1)
return <div className="curve" onPointerMove={e=>{let r=e.currentTarget.getBoundingClientRect();P(Math.round((e.clientX-r.left)/r.width*(count-1)))}} onPointerLeave={()=>P(null)}>
<svg viewBox="0 0 600 112" preserveAspectRatio="none" role="img" aria-label="Cumulative portfolio by revision date"><defs><linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8cf7cc" stopOpacity=".42"/><stop offset="1" stopColor="#4ff7b7" stopOpacity=".02"/></linearGradient></defs>
{[10,40,70,100].map(y=><path key={y} stroke="#ffffff24" strokeDasharray="4 5" d={'M0 '+y+'H600'}/>)}
<path fill="url(#mist)" d={path+' L600 112 H0Z'}/><path fill="none" d={path} stroke="#86f3c0" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
<path d={'M'+at.x+' '+at.y+' V112'} stroke="#a7f8ce" strokeDasharray="3 3"/></svg>
<span className="bead" style={{left:at.x/6+'%',top:at.y/1.12+'%'}}/>{pos!=null&&<output style={{left:Math.max(13,Math.min(87,at.x/6))+'%'}}>{day(at.d)} · {units?at.v:currency(at.v)}</output>}
<div className="dates">{points.filter((p,i)=>i===0||i===count-1||i%Math.ceil((count-1)/4)===0).map(p=><span key={p.d}>{day(p.d)}</span>)}</div></div>}
export function Overview({rows,list,risk,choose,stage}){
let [units,U]=useState(false),total=list.reduce((s,c)=>s+c.amount,0)
let parts=['Low','Watch','High'].map((k,i)=>({k,color:['#13aa87','#f8b850','#f4766b'][i],n:list.filter(x=>calc(x).risk===k).length}))
let offset=0
return <><div className="boards"><div className="hero"><div className="row"><div className="eyeline"><ChartNoAxesCombined/> {units?'Total applications':'Total requested'}</div><select aria-label="Portfolio chart measure" value={units?'Cases':'Amount'} onChange={e=>U(e.target.value==='Cases')}><option>Amount</option><option>Cases</option></select></div>
<div className="headline">{units?list.length:currency(total)}<span>{units?currency(total)+' requested':list.length+' applications'}</span></div><Curve rows={rows} units={units}/></div>
<div className="panel distribution"><div className="row"><h2>Risk mix</h2><button onClick={()=>choose('')} title="Show all risk levels"><Layers3/>All cases</button></div><div className="mix"><div className="ring"><svg viewBox="0 0 120 120">{parts.filter(x=>x.n).map(p=>{let length=100*p.n/list.length,off=offset;offset+=length;return <circle key={p.k} cx="60" cy="60" r="50" fill="none" strokeWidth="13" stroke={p.color} pathLength="100" strokeDasharray={(length>1?length-1:length*.8)+' 100'} strokeDashoffset={-off} transform="rotate(-90 60 60)" onClick={()=>choose(p.k)}/>})}</svg><div>{list.length}<sub>Cases</sub></div></div><div className="legend">{parts.map(p=><button key={p.k} className={risk===p.k?'picked':''} onClick={()=>choose(p.k)}><span style={{background:p.color}}/>{p.k}<b>{p.n}</b></button>)}</div></div></div></div>
<div className="stages">{['New','In review','Pending docs','Reviewed'].map((s,i)=>{let Icon=[FolderOpen,AlarmClock,ShieldAlert,Layers3][i];return <button key={s} onClick={()=>stage(s)}><Icon/>{s}<b>{list.filter(c=>c.stage===s).length}</b><ArrowUpRight/></button>})}</div></>}
export function Snapshots(){
let [history,H]=useState([]),[status,S]=useState('Loading…')
async function sync(save=false){
 S(save?'Saving…':'Loading…')
 try{let r=await fetch('/api/portfolio',save?{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}:{cache:'no-store'})
 if(!r.ok)throw Error()
 let data=await r.json();H(old=>save?[...data,...old].slice(0,50):data);S(save?'Snapshot saved.':'')}catch{S('Snapshot service unavailable. Your case records are unaffected.')}}
useEffect(()=>{sync()},[])
return <div className="pad"><div className="row"><h2>Portfolio history</h2><button className="primary" disabled={status.endsWith('…')} onClick={()=>sync(true)}><Cloud/>Save snapshot</button></div><p>Store totals and counts in Supabase, including synthetic cases. Compare your last 50 snapshots. Times in IST.</p>{status&&<p role="status">{status}</p>}
{history.length>0?<div className="scroll"><table><thead><tr>{['Captured','Cases','Requested','Change','In review','Flagged'].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{history.map((h,i)=>{let diff=h.requested-history[i+1]?.requested;return <tr key={h.saved_at}><td>{new Date(h.saved_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</td><td>{h.applications}</td><td>{currency(+h.requested)}</td><td>{isNaN(diff)?'—':(diff<0?'−':'+')+currency(Math.abs(diff))}</td><td>{h.reviewing}</td><td>{h.flagged}</td></tr>})}</tbody></table></div>:!status&&<p>Save your first snapshot to start tracking changes.</p>}<button onClick={()=>sync()}>Refresh</button></div>}
