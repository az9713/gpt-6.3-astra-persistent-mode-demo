// Signals share the simulation clock. The same phase drives vehicle logic,
// lanterns and the pedestrian animation at each main crossing.
const CYCLE=70
const GREEN=40
const AMBER=3
const WALK_START=51
const WALK_END=68
function cycle(i,time) {
  // Give adjacent signals different offsets, but start on green so the
  // initial distribution of vehicles can clear intersections naturally.
  const offset=6+(((i+1)*19%25)+25)%25
  const p=time+offset
  return p-CYCLE*Math.floor(p/CYCLE)
}
export function phase(i,time) {
  const t=cycle(i,time)
  return t<GREEN?'green':t<GREEN+AMBER?'amber':'red'
}
export function green(i,time) {
  return cycle(i,time)<GREEN
}
export function walkTime(i,time) {
  const t=cycle(i,time)
  return t>=WALK_START&&t<WALK_END?t-WALK_START:-1
}
export function walk(i,time) {
  return walkTime(i,time)>=0
}
export function untilRed(i,time) {
  return Math.max(0,GREEN+AMBER-cycle(i,time))
}
export function untilWalk(i,time) {
  return WALK_START-cycle(i,time)
}
