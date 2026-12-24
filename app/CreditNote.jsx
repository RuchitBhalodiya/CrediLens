import {Printer,CheckCircle2,TriangleAlert,ListChecks} from 'lucide-react'
import {creditNote} from './note.js'
export default function CreditNote({c,dirty}){
 const n=creditNote(c)
 return <div className="creditNote">
 <div className="row"><h2>Final credit analysis note</h2><button className="print" onClick={()=>window.print()}><Printer/>Print / PDF</button></div>
 <p>{c.id||'New case'} · {dirty?'Unsaved draft':'Revision '+c.rev} · {c.sector||'Industry pending'}</p>
 <div className={'opinion '+n.tone}><h3>{n.title}</h3><p>{n.summary}</p></div>
 <div className="caseFindings">{[['Credit strengths',n.good,CheckCircle2],['Credit concerns',n.bad,TriangleAlert]].map(([title,items,Icon])=><div key={title}><h3><Icon/>{title}</h3>{items.length?<ul>{items.map(t=><li key={t}>{t}</li>)}</ul>:<p>{n.title==='Assessment incomplete'?'Awaiting inputs.':'None identified from the figures provided.'}</p>}</div>)}</div>
 {n.pending.length>0&&<><h3><ListChecks/>Outstanding checks</h3><ul>{n.pending.map(t=><li key={t}>{t}</li>)}</ul></>}
 {c.notes&&<><h3>Analyst comments</h3><p>{c.notes}</p></>}
 {c.plan?.waiver&&<><h3>Exceptions and mitigants</h3><p>{c.plan.waiver}</p></>}
 <p className="footnote">CrediLens · {c.source||'Source pending'} · Rules-based draft for synthetic cases. An authorised reviewer makes the final decision.</p>
 </div>
}
