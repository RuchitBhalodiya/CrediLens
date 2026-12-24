export const spec={
 growth:['Annual sales growth %',-100,100,8],margin:['EBITDA margin %',-100,100,15],taxRate:['Cash tax on EBITDA %',0,100,20],capex:['Annual maintenance capex',0,1e8,5],wcRate:['Incremental working capital / sales growth %',0,100,15],
 drawn:['Bank borrowing in current liabilities',0,1e8,''],share:['Borrower contribution %',0,100,25],turn:['Bank share of projected turnover %',0,100,20],
 minCurrent:['Minimum current ratio',0,100,1.2],maxLev:['Maximum debt / equity',0,100,2],maxGap:['Maximum sales gap %',0,100,10],maxLtv:['Maximum adjusted LTV %',0,1000,75],
 groupDebt:['Other group debt',0,1e8,''],guarantees:['Additional guarantees',0,1e8,''],ownership:['Promoter stake %',0,100,''],related:['Related-party sales %',0,100,''],
 observed:['Actual annual cash for debt service',0,1e8,''],paid:['Actual annual debt service',0,1e8,''],current:['Observed current ratio',0,100,'']}
export const words={promoter:'Promoter / directors',group:'Related entities',diligence:'Ownership, guarantees and conflicts',legal:'Title, charges and valuation references',waiver:'Exceptions and mitigants',owner:'Follow-up owner',task:'Required action',due:'Next review date',asof:'Observation date'}
export function defaults(c){
 let v=Object.fromEntries(Object.entries(spec).map(([k,d])=>[k,d[3]])),x=c.books?.[2]
 if(x?.sales>0&&Number.isFinite(x.cost)&&Number.isFinite(x.opex))v.margin=Math.max(-100,Math.round(10000*(1-(x.cost+x.opex)/x.sales))/100)
 return {...v,...c.plan}}
export function issue(c){
 if(c.plan==null)return ''
 if(typeof c.plan!=='object'||Array.isArray(c.plan))return 'Invalid plan'
 for(let [k,v] of Object.entries(c.plan)){
 if(Object.hasOwn(spec,k)){let [title,min,max,init]=spec[k];if(v===''&&init==='')continue
 if(!Number.isFinite(v)||v<min||v>max||k==='drawn'&&v>c.liabilities)return title+' must be between '+min+' and '+(k==='drawn'?c.liabilities:max)}
 else if(!Object.hasOwn(words,k)||typeof v!=='string'||v.length>600||(['asof','due'].includes(k)&&v&&(!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)))return 'Check review fields (600 characters maximum).'
 }return ''}
export function schedule(c){
 if(!(c.amount>0&&Number.isInteger(c.months)&&c.months>=1&&c.months<=360&&Number.isFinite(c.rate)&&c.rate>=0&&c.rate<=100))return []
 let r=c.rate/1200,b=c.amount,emi=r?b*r/-Math.expm1(-c.months*Math.log1p(r)):b/c.months,rows=[]
 for(let m=1;m<=c.months;m++){let i=b*r,p=m===c.months?b:Math.min(b,Math.max(0,emi-i));rows.push([m,b,p+i,p,i,b-p]);b-=p}
 return rows}
export function project(c){
 let p=defaults(c),rows=schedule(c),years=[],sales=c.sales,year=c.books?.[2]?.year
 if(!rows.length||!(sales>0)||!Number.isFinite(c.debt)||!year||issue(c))return []
 for(let i=0;i<3;i++){
 let next=sales*(1+p.growth/100),earn=next*p.margin/100,tax=Math.max(earn,0)*p.taxRate/100,wc=(next-sales)*p.wcRate/100,cash=earn-tax-p.capex-wc,loan=rows.slice(i*12,i*12+12).reduce((a,r)=>a+r[2],0),service=c.debt+loan
 years.push({year:year+i+1,sales:next,earn,tax,capex:p.capex,wc,cash,loan,service,surplus:cash-service,dscr:service?cash/service:null})
 sales=next}
 return years}
export function capital(c){
 let p=defaults(c),other=c.liabilities-p.drawn,gap=c.assets-other,q=1-p.share/100
 let ready=[c.assets,c.liabilities,p.drawn].every(Number.isFinite)&&p.drawn<=c.liabilities
 return [ready?Math.max(0,q*gap):null,ready?Math.max(0,c.assets*q-other):null,c.sales>0?c.sales*(1+p.growth/100)*p.turn/100:null]}
export function policy(c,a){
 let p=defaults(c),x=c.books?.[2],adj=c.security?.value*(1-(c.security?.haircut||0)/100)
 return [['Base DSCR',a.base,c.target,1],['Stress DSCR',a.stress,c.target,1],['Current ratio',c.liabilities>0?c.assets/c.liabilities:null,p.minCurrent,1],['Debt / equity',x?.equity>0&&Number.isFinite(x.loans)?x.loans/x.equity:null,p.maxLev,-1],['Sales gap %',a.gap*100,p.maxGap,-1],['Adjusted LTV %',adj>0?c.amount*100/adj:null,p.maxLtv,-1]].map(([name,value,limit,dir])=>({name,value,limit,sign:dir>0?'≥':'≤',status:!Number.isFinite(value)?'Missing':(value-limit)*dir>=-1e-10?'Within':'Exception'}))}
export function covenant(c,today=new Date().toISOString().slice(0,10)){
 let p=c.plan||{},alerts=[]
 if(p.due&&p.due<today)alerts.push('Review overdue · '+p.due)
 if(p.asof&&p.paid>0&&Number.isFinite(p.observed)&&p.observed/p.paid<c.target)alerts.push('Observed DSCR below target')
 if(p.asof&&Number.isFinite(p.current)&&p.current<(p.minCurrent??1.2))alerts.push('Observed liquidity below minimum')
 return alerts}
