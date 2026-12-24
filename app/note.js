import {calc,valid,fields} from './model.js'
import {analyse,findings,check} from './finance.js'
import {policy,project,covenant,issue} from './plan.js'
import {evidence} from './evidence.js'

const num=n=>n.toLocaleString('en-IN',{maximumFractionDigits:2,minimumFractionDigits:2})
const money=n=>'₹'+num(n)+' lakh'
export function creditNote(c){
 const good=[],bad=[],pending=[]
 if(!valid({...c,stage:'New'})){
  const missing=Object.keys(fields).filter(k=>k!=='notes'&&String(c[k]??'').trim()==='').map(k=>fields[k])
  pending.push(...missing,issue(c),check(c.books))
  return {tone:'hold',title:'Assessment incomplete',summary:'Complete or correct the financial inputs before making a recommendation.',good,bad,pending:pending.filter(Boolean)}
 }
 const a=calc(c),rules=policy(c,a),years=project(c),latest=analyse(c.books)[2]
 const target=num(c.target)+'×'
 for(const r of rules){
  if(r.status==='Missing'){pending.push('Verify '+r.name.toLowerCase()+' or document why it does not apply.');continue}
  const fact=r.name+' is '+num(r.value)+'. The policy '+(r.sign==='≥'?'minimum':'maximum')+' is '+num(r.limit)+'.'
  if(r.status==='Exception')bad.push(fact)
  else if(r.name!=='Sales gap %'&&r.name!=='Stress DSCR')good.push(fact)
 }
 const growth=latest['Sales growth %'],profit=latest['Profit after tax']
 if(growth>0)good.push('Annual sales grew '+num(growth)+'% to '+money(c.sales)+'.')
 if(profit>0)good.push('The business reported a net profit of '+money(profit)+' in FY '+c.books[2].year+'.')
 if(!Number.isFinite(profit))pending.push('Complete the latest income statement to verify profitability.')
 if(!Number.isFinite(growth))pending.push('Add prior-year sales to assess the trend.')
 bad.push(...findings(c.books),...evidence(c).flags,...covenant(c))
 const weak=years.filter(y=>y.dscr!=null&&y.dscr<c.target).sort((l,r)=>l.dscr-r.dscr)[0]
 if(weak)bad.push('Projected coverage falls to '+num(weak.dscr)+'× in FY '+weak.year+' under the forecast assumptions.')
 if(a.cap<c.amount)bad.push('The request exceeds estimated stressed capacity by '+money(c.amount-a.cap)+'.')
 for(const [k,label] of [['Bank','bank transactions'],['GST','GST sales'],['Bureau','credit bureau obligations']])if(!c.files?.[k])pending.push('Obtain and reconcile '+label+'.')
 if(c.stage==='Pending docs')pending.push('Resolve the outstanding document request.')
 if(c.review==='Returned')pending.push('Address the reviewer’s comments before resubmission.')
 const fail=a.base<1
 const tone=fail?'stop':bad.length||pending.length?'hold':'support'
 const title=fail?'Do not lend on the proposed terms':bad.length?'Hold for further review':pending.length?'Hold pending verification':'Recommend approval subject to review'
 const reason=fail?'Annual cash available falls short of annualised payments by '+money(a.total-c.cash)+'. Reassess the amount or repayment term before proceeding.':a.stress<c.target?'The facility misses the coverage target under stress. Rework the terms and retest repayment capacity.':bad.length?'Repayment coverage meets the target, but the concerns below need resolution before recommending credit.':pending.length?'The figures support repayment on the proposed terms. Defer approval until the outstanding evidence is verified.':'The figures support the requested facility and all configured ratio checks pass. Submit the case for independent credit review.'
 const summary=c.name+' requests '+money(c.amount)+' for '+c.months+' months at '+c.rate+'% a year. Cash available covers annualised debt payments '+num(a.base)+'×. With a '+c.shock+'% cash-flow decline, coverage is '+num(a.stress)+'× against a '+target+' target. '+reason
 return {tone,title,summary,good,bad,pending}
}
