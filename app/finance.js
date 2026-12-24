export const labels={sales:'Net sales',cost:'Cost of goods sold',opex:'Operating costs excluding D&A',da:'Depreciation & amortisation',interest:'Interest expense',tax:'Tax expense',cash:'Cash available for debt service',debt:'Annual existing debt service',assets:'Current assets',stock:'Inventory',ar:'Trade receivables',funds:'Cash & equivalents',fixed:'Net fixed assets',total:'Total assets',liabilities:'Current liabilities',ap:'Trade payables',loans:'Total interest-bearing debt',equity:'Net worth'}
export const keys=Object.keys(labels),linked=['sales','assets','liabilities','cash','debt']
export function spread(c){
 if(c.books)return c.books
 return [2024,2025,2026].map((year,i)=>{
 let f=[.76,.88,1][i],s=Math.round(c.sales*f),a=Math.round(c.assets*f),l=Math.round(c.liabilities*f),round=Math.round
 let demo=c.rev===0&&c.id&&c.source==='Synthetic FY 2025–26'
 let v=demo?{sales:s,cost:round(s*.61),opex:round(s*(.25-i*.01)),da:8,interest:6,tax:round(s*.025),cash:round(c.cash*f),debt:c.debt,assets:a,stock:round(a*.32),ar:round(a*.45),funds:round(a*.15),fixed:round(140*f),total:a+round(170*f),liabilities:l,ap:round(l*.6),loans:round(80*f),equity:round(140*f)}:Object.fromEntries(keys.map(k=>[k,i==2&&linked.includes(k)?c[k]:'']))
 return {year,...v}
 })}
export function check(b){
 if(!Array.isArray(b)||b.length!==3)return 'Provide three fiscal years.'
 for(let [i,x] of b.entries()){
 if(!x||!Number.isInteger(x.year)||x.year<1900||x.year>2200||i&&x.year!==b[i-1].year+1)return 'Use consecutive fiscal year ends, oldest first.'
 for(let k of keys)if(x[k]!==''&&(!Number.isFinite(x[k])||Math.abs(x[k])>1e8||x[k]<0&&k!='equity'))return 'Invalid '+labels[k]
 for(let [parts,whole] of [[['stock','ar','funds'],'assets'],[['assets','fixed'],'total'],[['ap'],'liabilities'],[['equity','loans'],'total'],[['equity','liabilities'],'total']])
 if(x[whole]!==''&&parts.every(k=>x[k]!=='')&&parts.reduce((n,k)=>n+x[k],0)>x[whole]+1e-7)return 'FY '+x.year+' · '+parts.map(k=>labels[k]).join(' + ')+' exceeds '+labels[whole]
 }
 return ''
}
export const csv=b=>[['Field',...b.map(x=>x.year)],...keys.map(k=>[k,...b.map(x=>x[k])])].map(r=>r.join(',')).join('\r\n')
export function parse(s){
 let r=s.replace(/^\ufeff/,'').trimEnd().split(/\r?\n/).map(l=>l.split(',').map(v=>v.trim().replace(/^"|"$/g,'')))
 if(r.length!==keys.length+1||r.some((l,i)=>l.length!==4||l[0]!==['Field',...keys][i]))throw Error('Keep the template row names and three year columns.')
 let b=[1,2,3].map(i=>Object.fromEntries(r.map(([k,...v])=>[k==='Field'?'year':k,v[i-1]===''?'':/^-?\d+(\.\d+)?$/.test(v[i-1])?Number(v[i-1]):NaN])))
 if(check(b))throw Error(check(b))
 return b
}
export function analyse(b){
 return b.map((v,i)=>{
 const n=x=>x===''?NaN:x
 let {sales:s,cost:g,opex:o,da:d,interest:j,tax:t,cash:c,debt:h,assets:a,stock:m,ar:r,funds:f,fixed:z,total:u,liabilities:l,ap:p,loans:w,equity:e}=Object.fromEntries(keys.map(k=>[k,n(v[k])]))
 let prev=n(b[i-1]?.sales),gross=s-g,eb=gross-o,op=eb-d,profit=op-j-t,wc=a-l
 let div=(x,y)=>y>0?x/y:NaN,pc=(x,y)=>100*div(x,y),days=(x,y)=>365*div(x,y)
 return {'Net sales':s,'Gross profit':gross,'EBITDA':eb,'EBIT':op,'Profit after tax':profit,'Working capital':wc,'Net debt':w-f,'Sales growth %':pc(s-prev,prev),'Gross margin %':pc(gross,s),'EBITDA margin %':pc(eb,s),'EBIT margin %':pc(op,s),'Net margin %':pc(profit,s),'Return on assets %':pc(profit,u),'Return on equity %':pc(profit,e),'ROCE %':pc(op,u-l),'Cost of sales %':pc(g,s),'Operating costs %':pc(o,s),'Current ratio':div(a,l),'Quick ratio':div(a-m,l),'Cash ratio':div(f,l),'Working capital / sales %':pc(wc,s),'Debt / equity':div(w,e),'Debt / assets %':pc(w,u),'Equity / assets %':pc(e,u),'Debt / EBITDA':div(w,eb),'Net debt / EBITDA':div(w-f,eb),'Interest coverage':div(op,j),'Existing DSCR':div(c,h),'Asset turnover':div(s,u),'Fixed asset turnover':div(s,z),'Inventory turnover':div(g,m),'Receivables turnover':div(s,r),'Payables turnover':div(g,p),'Working capital turnover':div(s,wc),'Inventory days':days(m,g),'Collection days':days(r,s),'Payable days':days(p,g),'Cash cycle days':days(m,g)+days(r,s)-days(p,g),'Cash available / EBITDA %':pc(c,eb),'Interest / sales %':pc(j,s)}
 })
}
export function findings(b){
 let [,p,x]=analyse(b)
 return [['Sales growth %',0,'Sales declined. Verify customer retention and order book.'],['EBITDA margin %',p['EBITDA margin %'],'Operating margin narrowed. Review cost increases.'],['Interest coverage',1,'EBIT does not cover interest. Reconcile finance costs.'],['Profit after tax',0,'Net loss. Check exceptional expenses.']].filter(([k,t])=>x[k]<t).map(r=>r[2]).concat(x['Collection days']>p['Collection days']+15?['Collections slowed by over 15 days. Request receivables ageing.']:[],b[2].equity!==''&&b[2].equity<=0?['Non-positive net worth. Review capital support.']:[])
}
