import assert from 'node:assert/strict'
import {schedule,project,capital,policy,issue,covenant} from './app/plan.js'
import {calc,samples} from './app/model.js'
import {spread} from './app/finance.js'
let x={...samples[0],books:spread(samples[0]),plan:{drawn:15}}
for(let rate of [0,9,12,25])for(let months of [1,6,12,13,60,360]){
let c={...x,rate,months},r=schedule(c)
assert.equal(r.length,months);assert.equal(r.at(-1)[5],0)
assert(Math.abs(r.reduce((s,v)=>s+v[3],0)-c.amount)<1e-7)
assert(Math.abs(r[0][2]-calc(c).emi)<1e-8)
assert(Math.abs(project(c)[0].loan-Math.min(12,months)*calc(c).emi)<1e-7)}
assert.deepEqual(capital(x),[45,30,86.4])
assert.equal(capital({...x,plan:{}})[0],null)
assert.equal(policy(x,calc(x)).at(-1).status,'Missing')
assert(issue({...x,plan:{drawn:100}}))
assert.equal(covenant({...x,plan:{due:'2026-02-01',asof:'2026-01-01',observed:5,paid:10,current:1}},'2026-03-01').length,3)
console.log('Schedule, forecast, policy, limits and follow-up checks passed')
assert.equal(project(x)[0].sales,432)
assert(Math.abs(project(x)[0].cash-45.496)<.00001)
assert.equal(project({...x,months:6})[1].loan,0)
assert.equal(project({...x,months:6,debt:0})[1].dscr,null)
assert.equal(policy(x,calc(x))[2].status,'Within')
assert.equal(policy({...x,plan:{minCurrent:2}},calc(x))[2].status,'Exception')
