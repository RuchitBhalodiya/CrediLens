import {useState} from 'react'
import {analyse,csv,parse} from './finance'
import {calc,valid} from './model'
import {templates,readTable,evidence,risk} from './evidence'
const fmt=x=>Number.isFinite(x)?x.toLocaleString('en-IN',{maximumFractionDigits:2}):'—',rs=x=>'₹'+fmt(x/100)
function Table({head,rows}){
return <div className="scroll ledger"><table><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>}
function Lines({obj}){return Object.entries(obj).map(([k,v])=><div className="line" key={k}>{k}<b>{v}</b></div>)}
export function Highlights({c}){
let e=evidence(c),s=risk(c)
return <><h3>Supporting evidence</h3><Lines obj={{'Bank credits / debits':e.bank?rs(e.bank.credit)+' / '+rs(e.bank.debit):'Missing','Transaction alerts':e.bank?.alerts.length??'—','GST sales (₹ lakh)':e.sales!=null?fmt(e.sales)+(e.full?'':' · partial period'):'Missing','Worst days past due':e.dpd??'Missing','Adjusted LTV':s.ltv!=null?fmt(s.ltv)+'%':'—','Scenario expected loss (₹ lakh)':fmt(s.loss),'File checks':Object.values(c.controls||{}).filter(Boolean).length+' / 5','Independent review':c.review||'Draft'}}/><p>{Object.values(c.files||{}).map(f=>f.name).join(' · ')} {c.importName}</p><p>{c.reviewNote}</p></>}
function Import({kind,c,patch}){
let [pending,P]=useState(),[message,M]=useState(''),fin=kind==='Financials',source=c.files?.[kind],template=fin?csv(c.books):templates[kind]
function stage(text,name){
let data=fin?parse(text):readTable(kind,text)
P({text,name,data});M('')}
function apply(){
let {text,name,data}=pending
if(fin){let {sales,cash,debt,assets,liabilities}=data[2];patch({sales,cash,debt,assets,liabilities,books:data,importName:name})}
else patch({files:{...c.files,[kind]:{text,name}}})
P(null);M('Added to draft. Save the case to retain changes.')}
return <div className="import"><div className="row"><a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(template)} download={kind+'.csv'}>Download {fin?'current spread':'sample CSV'}</a>
<label className="upload">Choose file<input type="file" hidden accept=".csv,.xlsx,.pdf" onChange={async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;P(null);M('Reading…');try{stage(await (await import('./reader')).extract(f,kind),f.name)}catch(err){M(err.message)}}}/></label>
{!fin&&<button onClick={()=>stage(template,'Synthetic '+kind)}>Try example</button>}
{source&&<button onClick={()=>{let files={...c.files};delete files[kind];patch({files});M('Removed from draft. Older revisions remain.')}}>Remove from draft</button>}</div>
<p>{message||source?.name||'Use template columns. CSV, values-only XLSX sheet1 or selectable-text PDF with comma-separated rows. No scans. Use ISO dates as text. 4 MB max.'}</p>
{pending&&<><h3>Preview · {pending.name}</h3><p>{fin?'Replaces the three-year spread and linked inputs.':'Replaces this evidence set. Verify dates, units and amounts.'}</p><Table head={fin?['Field',...pending.data.map(x=>x.year)]:template.split('\n')[0].split(',')} rows={fin?Object.keys(pending.data[0]).slice(1).map(k=>[k,...pending.data.map(x=>x[k])]):pending.data}/><div className="row"><button onClick={()=>P(null)}>Cancel</button><button className="primary" onClick={apply}>Apply to draft</button></div></>}</div>}
function Copilot({c,e,a,x}){
let [q,Q]=useState(''),[result,R]=useState('')
let topics=[
['repayment coverage dscr affordability loan capacity amount interest stress stressed emi monthly',a?'Base DSCR '+fmt(a.base)+'×. Stressed DSCR '+fmt(a.stress)+'×. Capacity ₹'+fmt(a.cap)+' lakh against ₹'+c.amount+' lakh requested. EMI ₹'+fmt(a.emi*1e5)+'. See Stress test.':'Complete financial inputs.'],
['risk risks fraud flags concerns exceptions questions committee warning',a?a.flags.join(' · ')||'No configured rules triggered. Check missing evidence separately.':'Complete financial inputs.'],
['bank statement transaction credits cash deposits bounce alerts',e.bank?'Banking · Credits '+rs(e.bank.credit)+', cash-tagged credits '+rs(e.bank.cash)+', '+e.bank.bounces+' possible returns. '+e.bank.alerts.slice(0,4).map(r=>'Row '+r[0]+' '+r[2]).join('. '):'Import a bank statement first.'],
['gst sales turnover receipts reconciliation revenue','Reconciliation · Entered sales ₹'+(c.sales||'—')+' lakh, GST ₹'+(c.gst===''?'—':c.gst)+' lakh. Imported GST total '+fmt(e.sales)+' lakh.'],
['profit profitability margin ebitda earnings profit after tax','Financial Analysis · EBITDA margin '+fmt(x['EBITDA margin %'])+'%, PAT ₹'+fmt(x['Profit after tax'])+' lakh.'],
['bureau credit arrears overdue dpd default',e.dpd==null?'Import a bureau summary first.':'Evidence · Worst reported DPD '+e.dpd+'. Annualised payments ₹'+fmt(e.annual)+' lakh.'],
...Object.entries(x).map(([k,v])=>[k.toLowerCase(),'Financial Analysis · FY '+c.books[2].year+' · '+k+' = '+fmt(v)])]
async function localAI(){
let session
try{
let lm=window.LanguageModel
if(!lm||await lm.availability()!=='available'){R('No installed browser model available. Use Ask for local lookup.');return}
R('Preparing a local draft…')
session=await lm.create()
let facts={year:c.books[2].year,metrics:x,dscr:a?.base,stressedDSCR:a?.stress,flags:a?.flags,bankAlertCount:e.bank?.alerts.length,maxDPD:e.dpd}
R('AI draft · verify against the source tabs. '+await session.prompt('Use only these numerical observations. Null means unavailable. Cite Financial Analysis, Stress test or Banking. Never decide a loan or invent facts. Give 3 short lines. '+JSON.stringify(facts)+' Question: '+q.slice(0,300)))
}catch{R('Local generation unavailable. Use Ask to look up a case metric.')}finally{session?.destroy()}}
function ask(s){
let words=s.toLowerCase().match(/[a-z]+/g)||[],best=0,ans='Ask about a current-year metric, loan coverage, bank transactions, GST, bureau or risk flags.'
for(let [label,text] of topics){let t=label.match(/[a-z]+/g)||[],score=t.filter(w=>words.includes(w)).length/Math.sqrt(t.length)
if(score>best){best=score;ans=text}}
Q(s);R(ans)}
return <><h2>Case assistant</h2><p>Local keyword search over current calculations and evidence. Ask uses fixed templates. AI draft requires an already installed browser language model and uses only this question and summary metrics.</p><form className="row" onSubmit={ev=>{ev.preventDefault();ask(q)}}><input style={{flex:1}} value={q} placeholder="Ask about this case" onChange={ev=>{Q(ev.target.value);R('')}}/><button className="primary">Ask</button><button type="button" disabled={!q.trim()} onClick={localAI}>AI draft</button></form><nav>{['Risk flags','Bank alerts','Stressed capacity','EBITDA margin','Bureau arrears'].map(s=><button key={s} onClick={()=>ask(s)}>{s}</button>)}</nav>{result&&<div className="import">{result}</div>}</>}
export default function Desk({tab,c,patch,save,busy}){
let e=evidence(c),a=valid({...c,stage:'New'})?calc(c):null,s=risk(c),x=analyse(c.books)[2],b=e.bank,sec=c.security||{}
let [kind,K]=useState('Financials'),[scenario,Z]=useState({sales:10,materials:5,days:15,rate:2,customer:0})
if(tab===6)return <><h2>Document intake</h2><p>Use synthetic data. Applied figures and transaction descriptions are stored with each saved revision. Original files stay in the browser.</p><nav>{['Financials','GST','Bureau'].map(k=><button key={k} className={kind===k?'selected':''} onClick={()=>K(k)}>{k}</button>)}</nav>
<p>{{Financials:'Annual financial template in ₹ lakh. Keep all field names.',GST:'Monthly GST sales in ₹ lakh. Use YYYY-MM for April–March.',Bureau:'Facility balances and EMI in rupees. DPD means days past due.'}[kind]} Manual import only.</p>
<Import key={kind} {...{kind,c,patch}}/>{kind==='GST'&&e.sales!=null&&<><p>Imported sales ₹{fmt(e.sales)} lakh · {e.full?'Full fiscal year':'Period mismatch'}</p><button disabled={!e.full} onClick={()=>patch({gst:e.sales})}>Use as GST sales</button></>}{kind==='Bureau'&&e.dpd!=null&&<p>Maximum DPD {e.dpd} · Annual debt service ₹{fmt(e.annual)} lakh</p>}{c.files?.[kind]&&<Table head={templates[kind].split('\n')[0].split(',')} rows={readTable(kind,c.files[kind].text)}/>}<p>{c.importName}</p></>
if(tab===7)return <><h2>Bank statement analysis</h2><p>One account in rupees, oldest first. Up to 2,000 transactions. Credits include transfers and must be reconciled before recording customer receipts.</p><Import kind="Bank" {...{c,patch}}/>{b&&<><Lines obj={{Credits:rs(b.credit),Debits:rs(b.debit),'Cash-tagged credits':rs(b.cash),'EMI-tagged payments':rs(b.emi),'Possible returned payments':b.bounces,'Negative balance entries':b.negative}}/><Table head={['Month','Credits','Debits','Last balance']} rows={Object.entries(b.months).map(([k,v])=>[k,...v.map(rs)])}/><h3>Transaction alerts · {b.alerts.length}</h3><p>Investigate source entries. Matches alone do not establish fraud.</p><Table head={['Source row','Date','Reason']} rows={b.alerts}/><details><summary>All transactions</summary><Table head={['Row','Date','Description','Debit','Credit','Balance']} rows={readTable('Bank',c.files.Bank.text).map((r,i)=>[i+2,...r])}/></details></>}</>
if(tab===8)return <><h2>Industry comparison · {c.sector}</h2><p>Import comparable firms from the same industry and reporting year. Examples are fictional. EBITDA margin in percentage points, other values in multiples.</p><Import kind="Peers" {...{c,patch}}/>{e.peer&&<><Table head={['Metric','Borrower','Peer median','Difference']} rows={['EBITDA margin %','Current ratio','Debt / equity'].map((k,i)=>[k,fmt(x[k]),fmt(e.peer[i]),fmt(x[k]-e.peer[i])])}/><Table head={['Company','Margin %','Current ratio','Debt / equity']} rows={readTable('Peers',c.files.Peers.text)}/></>}</>
if(tab===9)return <><h2>Collateral & loss scenarios</h2><p>Enter analyst assumptions. No calibrated default model. LTV uses requested principal divided by adjusted collateral. Expected loss = PD × LGD × EAD.</p><div className="grid">{Object.entries({value:'Collateral (₹ lakh)',haircut:'Haircut % (default 0)',pd:'Probability of default %',lgd:'Loss given default %',ead:'Exposure at default (₹ lakh)'}).map(([k,label])=><label key={k}>{label}<input type="number" min="0" value={sec[k]??''} onChange={ev=>patch({security:{...sec,[k]:ev.target.value===''?'':Math.max(0,Math.min(['value','ead'].includes(k)?1e8:100,+ev.target.value))}})}/></label>)}</div><Lines obj={{'Adjusted LTV %':fmt(s.ltv),'Scenario loss (₹ lakh)':fmt(s.loss)}}/></>
if(tab===10){
let v=c.books[2],fraction=(1-scenario.sales/100)*(1-scenario.customer/100),lost=(v.sales-v.cost)*(1-fraction),extra=v.cost*fraction*scenario.materials/100,lock=v.sales*fraction*scenario.days/365,available=c.cash-lost-extra-lock,sim=calc({...c,cash:available,rate:+c.rate+scenario.rate,shock:0})
return <><h2>Combined downside scenario</h2><p>Temporary sensitivity test. Assumes variable cost of goods, fixed overhead and one year of incremental collection delays. Replaces the standard cash haircut.</p>{a&&v.cost!==''?<><div className="grid">{Object.entries({sales:'General sales drop %',customer:'Remaining sales lost to customer exit %',materials:'Unit cost increase %',days:'Extra collection days',rate:'Rate increase (percentage points)'}).map(([k,v])=><label key={k}>{v} · {scenario[k]}<input type="range" max={k==='rate'?10:k==='days'?180:100} value={scenario[k]} onChange={ev=>Z({...scenario,[k]:+ev.target.value})}/></label>)}</div><Lines obj={{'Lost gross profit (₹ lakh)':fmt(lost),'Additional costs (₹ lakh)':fmt(extra),'Cash tied up (₹ lakh)':fmt(lock),'Remaining cash (₹ lakh)':fmt(available),'Stressed DSCR':fmt(sim.base)+'×','Capacity (₹ lakh)':fmt(sim.cap)}}/></>:'Complete case inputs and cost of goods first.'}</>}
if(tab===11)return <Copilot {...{c,e,a,x}}/>
return <><h2>Review & controls</h2><p>Owner-only prototype. An independent reviewer needs separate authorised access. Review records an assessment of the file, never a lending decision.</p><Highlights c={c}/><h3>Committee questions</h3>{[...(a?.flags||[]).map(f=>'What evidence resolves “'+f+'”?'),...Object.keys(templates).filter(k=>!c.files?.[k]).map(k=>'Where is the supporting '+k+' evidence?'),'How was recurring cash available for debt service verified?'].map(k=><p key={k}>• {k}</p>)}
<h3>File checks</h3><p>Analyst attestations for this draft. These do not certify regulatory compliance.</p>{['Authority to use the data documented','Source periods and identity reconciled','Evidence gaps and alerts investigated','Policy exceptions documented','Independent validation evidence attached externally'].map((t,i)=><label className="line" key={t}>{t}<input type="checkbox" checked={!!c.controls?.[i]} onChange={ev=>patch({controls:{...c.controls,[i]:ev.target.checked}})}/></label>)}<label>Review rationale<textarea value={c.reviewNote||''} onChange={ev=>patch({reviewNote:ev.target.value})}/></label><nav><button className="primary" disabled={busy||!a||!c.notes.trim()} onClick={()=>save('submit')}>Submit for review</button>{c.review==='Submitted'&&['return','check'].map(action=><button key={action} disabled={busy||!c.reviewNote?.trim()} onClick={()=>save(action)}>{action==='check'?'Mark checked':'Return for changes'}</button>)}</nav><p>Submission requires valid inputs and analyst notes. Saving a new draft resets review. The status selector tracks workflow only.</p></>}
export function Monitor({list,rows,open}){
let alerts=list.flatMap(c=>{
let prev=rows.find(x=>x.id===c.id&&x.rev<c.rev),now=calc(c),out=[...now.flags]
if(prev&&now.base<calc(prev).base-.15)out.unshift('DSCR fell from '+fmt(calc(prev).base)+'× to '+fmt(now.base)+'×')
if(prev&&c.cash<prev.cash*.9)out.unshift('Cash available fell over 10% since last revision')
if(c.review==='Returned')out.unshift('Reviewer requested changes')
return out.map(t=>[<button key={c.id} onClick={()=>open(c)}>{c.name}</button>,t,fmt(now.stress)+'×',c.review||'Unsubmitted'])})
return <div className="pad"><h2>Early warnings · {alerts.length}</h2><p>Recomputed from saved revisions when the desk loads or a case is saved. No external monitoring feed.</p><Table head={['Case','Reason','Stress DSCR','File review']} rows={alerts}/></div>}
