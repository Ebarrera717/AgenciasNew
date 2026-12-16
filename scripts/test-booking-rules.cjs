// node scripts/test-booking-rules.cjs
const ts = require('typescript')
const assert = require('node:assert/strict')
const source = require('fs').readFileSync(require.resolve('../src/lib/booking-rules.ts'),'utf8')
const rules = {}
const {outputText} = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}})
require('node:vm').runInNewContext(outputText,{exports:rules})
const {validateSelection}=rules
const one={id:1,bookingId:1,available:true,client:'CL',blanch:'BOG',currency:'COP',exchangeRate:1,
    quantity:1,price:500,ticketCode:'T1',passengers:[{name:'Ana Ruiz',document:'001'}]}
const two={...one,id:2,bookingId:2,ticketCode:'T2'}
const check=(changes,confirm=false)=>validateSelection([one,{...two,...changes}],confirm)
assert.equal(check({}),'')
assert.equal(check({passengers:[{name:' ANA   RUIZ ',document:'001'}]}),'')
for(const field of ['client','blanch','currency','exchangeRate','implant'])assert.ok(check({[field]:'OTHER'},true))
assert.ok(check({id:1}))
assert.ok(check({available:false}))
assert.ok(check({passengers:[]},true))
assert.ok(check({passengers:[{name:'Ana Ruiz'}]},true))
assert.ok(check({passengers:[...one.passengers,...one.passengers]},true))
assert.ok(check({passengers:[{name:'Otro nombre',document:'001'}]},true))
assert.ok(check({ticketCode:'T1'},true))
const different={passengers:[{name:'Ana Ruiz',document:'1'}]}
assert.ok(check(different))
assert.equal(check(different,true),'')
assert.ok(validateSelection(Array(101).fill(one)))
console.log('OK: selección, compatibilidad y pasajeros')
