import {samples,calc,valid,blank} from './app/model.js'
import {spread,analyse,parse,csv,check,findings} from './app/finance.js'
import assert from 'node:assert/strict'
for (let c of [blank,...samples]){
let b=spread(c);assert.equal(check(b),'');assert.deepEqual(parse(csv(b)),b)
if(c.id)assert(valid({...c,books:b}))
}
let b=spread(samples[0]),x=analyse(b)[2]
assert.equal(x.EBITDA,64);assert.equal(x['Current ratio'],1.6);assert.equal(x['Profit after tax'],40)
assert.equal(x['Working capital'],45)
b[2].interest=0;assert(Number.isNaN(analyse(b)[2]['Interest coverage']))
b[2].sales=200;assert(findings(b).length>=2)
assert(!valid({...samples[0],books:b}))
b[2].stock=200;assert(check(b));assert.throws(()=>parse(csv(b)))
assert.throws(()=>parse('abc'))
assert(Number.isNaN(analyse(spread(blank))[2].EBITDA))
console.log('passed')
