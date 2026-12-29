const test = require('node:test')
const assert = require('node:assert/strict')
const model = require('./model.js')
const hall = { w:12, h:8, a:.05, s:{x:.21,y:.37}, l:{x:.76,y:.63} }

test('first arrival matches distance at 343 metres per second',()=>{
  const r=model(hall)
  assert.equal(r.ir.findIndex(x=>x!==0),Math.round(r.distance*24000/343))
  assert.equal(r.paths.length,4)
  assert(r.paths.every(p=>p.ms>1000*r.distance/343))
})
test('panels reduce decay and increase clarity in the demo hall',()=>{
  const bare=model(hall),treated=model({...hall,a:.75})
  assert.equal(bare.rt.toFixed(2),'1.70')
  assert.equal(treated.rt.toFixed(2),'0.34')
  assert(treated.c50>bare.c50)
})
test('inverse Eyring calculation lands within slider resolution',()=>{
  for(const w of [5,12,20])for(const h of [4,8,14]){
    const a=model.fit({w,h},.6)
    assert(Math.abs(model({...hall,w,h,a}).rt-.6)<.02)
  }
})
test('coincident positions and extreme settings remain finite',()=>{
  for(const a of [.03,.95]){
    const r=model({...hall,a,l:hall.s})
    assert(r.ir.every(Number.isFinite)&&Number.isFinite(r.c50))
  }
})
test('swapping the source and listener preserves propagation time',()=>{
  const reverse=model({...hall,s:hall.l,l:hall.s})
  assert.equal(reverse.distance,model(hall).distance)
})
