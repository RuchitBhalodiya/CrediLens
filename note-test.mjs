import assert from 'node:assert/strict'
import {samples,blank} from './app/model.js'
import {spread} from './app/finance.js'
import {templates} from './app/evidence.js'
import {creditNote} from './app/note.js'
const sample=i=>({...samples[i],books:spread(samples[i])})
const complete={...sample(0),security:{value:150},files:{Bank:{text:'Date,Description,Debit,Credit,Balance\n2025-04-02,Sales,0,39000000,39000000'},GST:{text:templates.GST},Bureau:{text:'Facility,Outstanding,EMI,DPD\nEquipment,8000000,83333.33,0'}}}
assert.equal(creditNote(complete).tone,'support')
assert(creditNote(complete).summary.includes('Aarav Industries'))
assert.equal(creditNote({...complete,files:{}}).tone,'hold')
assert.equal(creditNote({...complete,security:{value:25}}).tone,'hold')
assert.equal(creditNote({...complete,files:{...complete.files,Bank:{text:templates.Bank}}}).tone,'hold')
assert.equal(creditNote(sample(2)).tone,'stop')
assert.equal(creditNote(sample(1)).tone,'hold')
assert.equal(creditNote({...blank,books:spread(blank)}).title,'Assessment incomplete')
for(let i=0;i<samples.length;i++)assert.doesNotMatch(JSON.stringify(creditNote(sample(i))),/NaN|undefined|Infinity/)
console.log('Credit note tests passed')
