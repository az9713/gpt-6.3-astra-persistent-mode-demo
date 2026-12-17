// Recompute the estimate from public aggregates. No private session logs are needed.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const u=JSON.parse(await readFile(new URL('../docs/usage.json',import.meta.url)))
const rates=u.standardUsdPerMillion
const roles=Object.values(u.roles)
function price(r){
  assert.ok(r.input_tokens>=r.cached_input_tokens)
  assert.equal(r.cache_write_input_tokens,0)
  assert.equal(r.total_tokens,r.input_tokens+r.output_tokens)
  return ((r.input_tokens-r.cached_input_tokens)*rates.uncachedInput+r.cached_input_tokens*rates.cachedInput+r.output_tokens*rates.output)/1e6
}
for(const r of roles)assert.ok(r.peakInput<=272000)
for(const [k,t] of Object.entries(u.totals)){
  assert.equal(roles.reduce((n,r)=>n+r[k],0),t)
  if(k!=='responses')assert.equal(u.halfHourUsage.reduce((n,r)=>n+r[k],0),t)
}
assert.equal(+price(u.totals).toFixed(6),u.estimatedApiUsd)
let cumulative=0
for (const [i,r] of u.halfHourUsage.entries()){
  cumulative+=price(r)
  console.log('Through minute',Math.min((i+1)*30,179),'USD',cumulative.toFixed(2))
}
assert.ok(Math.abs(cumulative-price(u.totals))<1e-7)
console.log('Shared weekly change in points',u.weeklyChangePercentagePoints)
console.log('Wall time in seconds',(Date.parse(u.endUTC)-Date.parse(u.startUTC))/1000)
