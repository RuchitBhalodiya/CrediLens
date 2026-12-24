import {policy,issue,covenant} from './plan.js'
import {evidence} from './evidence.js'
import {check,linked,findings} from './finance.js'
export const stages=['New','In review','Pending docs','Reviewed']
export const fields={name:'Business name',sector:'Industry',amount:'Loan request (₹ lakh)',rate:'Annual interest (%)',months:'Term (months)',sales:'Annual sales (₹ lakh)',gst:'GST sales (same year)',bank:'Customer receipts (same year)',cash:'Annual cash available for debt service',debt:'Existing annual debt service',assets:'Current assets',liabilities:'Current liabilities',target:'Minimum DSCR (×)',shock:'Cash flow decline (%)',source:'Sources and reporting period',notes:'Analyst notes / rationale'}
export const blank={name:'',sector:'',amount:'',rate:12,months:60,sales:'',gst:'',bank:'',cash:'',debt:'',assets:'',liabilities:'',target:1.25,shock:20,source:'',notes:'',stage:'New',rev:0}
export function valid(c){
return !issue(c)&&(!c.books||(!check(c.books)&&linked.every(k=>c.books[2][k]===c[k])))&&Object.keys(fields).every(k=>['name','sector','source','notes'].includes(k)?typeof c[k]=='string'&&c[k].length<= (k=='notes'?3000:150)&&(k=='notes'||c[k].trim()):Number.isFinite(c[k])&&c[k]>=0&&c[k]<=1e8)&&c.amount>0&&c.sales>0&&c.months>=1&&Number.isInteger(c.months)&&c.months<=360&&c.rate<=100&&c.shock<=100&&c.target>=0.1&&c.target<=10&&stages.includes(c.stage)&&(c.stage!='Reviewed'||c.notes.trim())}
export function calc(c){
let r=c.rate/1200,f=r?r/-Math.expm1(-c.months*Math.log1p(r)):1/c.months,emi=c.amount*f,total=12*emi+c.debt,base=c.cash/total,stress=base*(1-c.shock/100),cap=Math.max(0,(c.cash*(1-c.shock/100)/c.target-c.debt)/(12*f)),gap=Math.max(Math.abs(c.sales-c.gst),Math.abs(c.sales-c.bank))/c.sales
let flags=[...(c.files?evidence(c).flags:[]),...(c.books?findings(c.books):[]),base<c.target&&'Base coverage below target',stress<c.target&&'Stressed coverage below target',gap>(c.plan?.maxGap??10)/100&&'Sales mismatch above 10%',c.assets<c.liabilities&&'Current assets below liabilities'].filter(Boolean)
if(c.plan&&!issue(c)){
for(let r of policy(c,{base,stress,gap}).slice(2))if(r.status==='Exception'&&r.name!=='Sales gap %')flags.push(r.name+' outside policy')
flags.push(...covenant(c))}
return {emi,total,base,stress,cap,gap,flags,risk:base<1?'High':flags.length?'Watch':'Low'}}
export const samples=['Aarav Industries','Meridian Textiles','Vertex Engineering','Prism Foods','Kaveri Logistics','Orion Healthcare','Summit Packaging','Bluebay Exports','Nexus Components','Atlas Retail','Lotus Pharma','Delta Plastics'].map((name,i)=>({...blank,name,id:'LL-'+(1048-i),sector:['Manufacturing','Textiles','Engineering','Food processing','Transport','Healthcare'][i%6],amount:[75,48,120,35,90,65,42,110,58,32,80,95][i],sales:400+i*20,gst:396+i*20,bank:390+i*20,cash:[58,26,32,31,40,56,32,74,39,13,55,29][i],debt:10,assets:120,liabilities:75,source:'Synthetic FY 2025–26',stage:stages[[1,2,1,0,2,3,0,1,3,1,3,0][i]],notes:'Illustrative case',stamp:Date.UTC(2026,11,22-i)}))
