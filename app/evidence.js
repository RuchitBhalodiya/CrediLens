export const templates={
Bank:'Date,Description,Debit,Credit,Balance\n2025-04-01,Customer invoice,0,300000,400000\n2025-04-02,EMI loan,25000,0,375000\n2025-04-03,Cheque bounce fee,500,0,374500\n2025-04-04,Cash deposit,0,80000,454500\n2025-04-04,Cash deposit,0,80000,534500\n2025-05-02,EMI loan,25000,0,509500\n2025-05-03,Customer invoice,0,250000,759400',
GST:'Month,Sales\n'+Array.from({length:12},(_,i)=>new Date(Date.UTC(2025,3+i,1)).toISOString().slice(0,7)+',33').join('\n'),
Bureau:'Facility,Outstanding,EMI,DPD\nEquipment,900000,25000,0\nTerm loan,500000,18000,35',
Peers:'Company,EBITDA margin,Current ratio,Debt equity\nPeer A,12,1.4,1.1\nPeer B,16,1.8,1.4\nPeer C,13,1.5,1.3'}
export function splitLine(l){
let cells=[],v='',q=false
for(let i=0;i<l.length;i++){let a=l[i];if(a==='"'){if(q&&l[i+1]==='"'){v+='"';i++}else q=!q}else if(a===','&&!q){cells.push(v.trim());v=''}else v+=a}
if(q)throw Error('Unclosed quotation mark')
return [...cells,v.trim()]}
const money=v=>Math.round(v*100)
export function readTable(kind,s){
let rows=s.trim().split(/\r?\n/).map(splitLine),header=templates[kind].split('\n')[0]
if(rows.shift().join(',').toLowerCase()!==header.toLowerCase()||!rows.length||rows.length>2000)throw Error('Use the template header and 1–2,000 rows.')
let seen=new Set()
return rows.map((r,i)=>{
function fail(){throw Error('Check '+kind+' row '+(i+2)+' for missing values, duplicates, format or sign.')}
if(r.length!==header.split(',').length||!r[0]||r.some(v=>v.length>100))fail()
let bank=kind==='Bank',k=bank?2:1
if(!bank&&seen.has(r[0]))fail();seen.add(r[0])
for(let j=k;j<r.length;j++){
if(bank&&j<4&&r[j]==='')r[j]='0'
if(!/^-?\d+(\.\d{1,4})?$/.test(r[j])||Math.abs(+r[j])>1e11||+r[j]<0&&!(bank&&j===4||kind==='Peers'&&j===1))fail()
r[j]=Number(r[j])}
if(bank&&(!/^\d{4}-\d\d-\d\d$/.test(r[0])||!Number.isFinite(Date.parse(r[0]))||new Date(r[0]).toISOString().slice(0,10)!==r[0]||i&&r[0]<rows[i-1][0]||!r[1]||!!r[2]===!!r[3]||r.slice(2).some(v=>Math.abs(money(v)-100*v)>.001)))fail()
if(kind==='GST'&&!/^\d{4}-(0[1-9]|1[012])$/.test(r[0]))fail()
if(kind==='Bureau'&&!Number.isInteger(r[3]))fail()
return r})}
export function bankStats(rows){
let months={},alerts=[],seen=new Set(),emi=0,cash=0,bounces=0,credit=0,debit=0,negative=0
rows.forEach(([date,n,d,c,b],i)=>{
let key=[date,n.toLowerCase(),d,c].join('|'),m=date.slice(0,7),bucket=months[m]??=[0,0,0]
credit+=money(c);debit+=money(d);bucket[0]+=money(c);bucket[1]+=money(d);bucket[2]=money(b)
if(/emi\b|loan repayment|nach.*loan/i.test(n))emi+=money(d)
if(/cash/i.test(n))cash+=money(c)
let flag=t=>alerts.push([i+2,date,t])
if(/bounce|dishonou?r|chq ret|cheque return|insufficient funds/i.test(n)){bounces++;flag('Possible returned payment')}
if(b<0)negative++
if(i&&money(rows[i-1][4])+money(c)-money(d)!==money(b))flag('Running balance mismatch')
if(seen.has(key))flag('Possible duplicate entry')
seen.add(key)})
return {months,alerts,emi,cash,credit,debit,bounces,negative}}
export function evidence(c){
let e=c.files||{},out={flags:[]}
for(let k of Object.keys(templates))if(e[k]){
let rows=readTable(k,e[k].text)
if(k==='Bank'){out.bank=bankStats(rows);if(out.bank.alerts.length)out.flags.push(out.bank.alerts.length+' transaction alerts to investigate')}
if(k==='Bureau'){out.dpd=Math.max(...rows.map(r=>r[3]));out.annual=rows.reduce((s,r)=>s+r[2]*12/1e5,0);if(out.dpd>0)out.flags.push('Reported arrears · '+out.dpd+' days past due');if(Math.abs(out.annual-c.debt)>.01)out.flags.push('Annualised bureau instalments differ from entered debt service')}
if(k==='GST'){out.sales=rows.reduce((s,r)=>s+r[1],0);out.full=rows.length===12&&rows.every(([m])=>m>=(c.books[2].year-1)+'-04'&&m<=c.books[2].year+'-03');if(!out.full)out.flags.push('GST period incomplete or outside selected FY');else if(Math.abs(out.sales-c.gst)>.01)out.flags.push('GST import differs from entered GST sales')}
if(k==='Peers')out.peer=[1,2,3].map(i=>{let a=rows.map(r=>r[i]).sort((a,b)=>a-b);return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2})
}
return out}
export function risk(c){
let collateral=c.security||{},v=+collateral.value*(1-(+collateral.haircut||0)/100),exp=+collateral.ead,p=+collateral.pd,g=+collateral.lgd
return {ltv:v>0?100*c.amount/v:null,loss:['ead','pd','lgd'].every(k=>collateral[k]!==undefined&&collateral[k]!=='')?exp*p*g/10000:null}}
