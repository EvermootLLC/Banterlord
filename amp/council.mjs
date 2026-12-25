import {AMPBridge} from './runtime.mjs'
import {observe} from './host.mjs'
import {parseMission} from './dispatch.mjs?phase=2'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
let serial=0
// Keep each officer's observation scoped to the current realm. Never give
// Veska command text, mission steps or another party's intended destination.
function choose(w,side,party,weights,facts){
 const actor=observe(side,w.day,'realm-'+w.seed)
 const sense={margin:0,utility:0,alive:party.troops,morale:party.morale,supplies:party.supplies,...facts}
 const decision=AMPBridge.plan(actor,{sense,deltas:weights},weights,weights,++serial)
 const key=decision.engine.recommended_action_id
 if(!Object.hasOwn(weights,key))throw Error('No legal world action')
 return key
}
const labels={
 scout:'Scout the area and report what you find',
 raid:'Raid enemy supply lines, disrupt their stores',
 guard:'Defend and protect this settlement',
 capture:'Take and occupy an enemy stronghold',
 resupply:'Gather provisions and replenish our supplies',
 return:'Come back to me and rejoin my party',
 recruit:'Find volunteers and raise more troops'
}
async function dispatch(w,text,rank){
 let mission=parseMission(text,w)
 if(mission?.error?.startsWith('Which mission')){
  const scores=await rank([text,...Object.values(labels)])
  const [a,b]=scores.map((score,i)=>({score,i})).sort((a,b)=>b.score-a.score)
  if(a&&b&&a.score>.38&&a.score-b.score>.055)mission=parseMission(text,w,Object.keys(labels)[a.i])
 }
 if(mission.error)return {mission}
 const elian=w.parties[1]
 const errand=mission.steps.every(s=>['scout','recruit','resupply','return'].includes(s.action))
 const danger=w.parties.some(p=>p.owner==='Iron Pact'&&distance(p,elian)<10&&p.troops>elian.troops)
 const cautious=errand&&(danger||elian.morale<50||elian.supplies<4||mission.steps.some(s=>s.action==='scout'))
 const weights=mission.avoid?{evade:10}:errand?{evade:cautious?10:3,dispatch:cautious?4:10}:{dispatch:10}
 const posture=choose(w,0,elian,weights,{contact:danger,stages:mission.steps.length,mission:true})
 mission.avoid=posture==='evade'
 return {mission}
}
function orders(w){
 const e=w.parties[1]
 const friendly=w.sites.filter(s=>s.owner===e.owner)
 const pressure=w.parties.filter(p=>p.owner==='Iron Pact')
 const close=pressure.some(p=>distance(e,p)<7&&p.troops>=e.troops)
 const needy=e.supplies<3||e.morale<45||e.troops<45
 const goal=e.mission?.steps[e.mission.index].action
 if(goal||e.hold||!friendly.length){
  const careful=['return','scout','recruit','resupply'].includes(goal)
  const avoid=e.mission?.avoid||careful&&(close||needy)
  const key=choose(w,0,e,avoid?{evade:10}:{maintain:10},{contact:close,mission:!!goal})
  return {avoid:key==='evade'}
 }
 const best=score=>friendly.reduce((a,b)=>score(a)<score(b)?a:b)
 const danger=s=>Math.min(...pressure.map(p=>distance(s,p)))
 const base=best(s=>distance(e,s)-s.stock*.4)
 const front=best(s=>distance(e,s)*.4+danger(s)+s.garrison*.07)
 const key=choose(w,0,e,{provision:needy?10:2,screen:needy?3:10},{contact:close})
 return {target:key==='provision'?base.id:front.id}
}
function campaign(w){
 const p=w.parties[0]
 const own=w.sites.filter(s=>s.owner===p.owner)
 const enemy=w.sites.filter(s=>s.owner!==p.owner)
 const options={},weights={}
 function offer(key,score,site,reason){
  if(!site)return
  weights[key]=score
  options[key]={target:site.id,reason}
 }
 const nearest=(sites,cost=s=>distance(p,s))=>sites.reduce((a,b)=>!a||cost(b)<cost(a)?b:a,null)
 const ready=p.troops>=48&&p.supplies>2&&p.morale>=45
 const current=w.sites[p.target]
 const march=s=>distance(p,s)-(s===current?5:0)
 const retreat=nearest(own,s=>march(s)-Math.min(12,s.stock)*.35)
 const weak=nearest(enemy,s=>march(s)+s.garrison*.24)
 const rich=nearest(enemy,s=>march(s)-s.stock*.4)
 const vital=nearest(enemy.filter(s=>s.kind==='ford'||s.kind==='fortress'),march)
 const rivals=[w.player,w.parties[1]].filter(t=>distance(t,p)<15||own.some(s=>distance(t,s)<6))
 const threatened=nearest(own.filter(s=>rivals.some(t=>distance(t,s)<6)&&distance(p,s)>2))
 if(!ready)offer('regroup',10,retreat,'Rebuild the column from Pact stores.')
 if(ready&&threatened)offer('reinforce',10,threatened,'Block a Crown incursion on Pact soil.')
 if(current&&current.owner!==p.owner)offer('advance',ready?8:3,current,'Finish the march before the defenders regroup.')
 if(vital&&distance(p,vital)<18)offer('pressure',ready?9:3,vital,'Control the crossing or fortress before the Crown can reinforce it.')
 if(rich&&rich.stock>=30)offer('raid',ready&&rich.garrison<p.troops*.7?9:4,rich,'Deny the Crown its reserves.')
 offer('assault',ready&&weak?.garrison<p.troops*.6?7:4,weak,'Exploit a thinly held settlement.')
 if(!enemy.length)offer('patrol',7,nearest(own.filter(s=>distance(s,p)>2)),'Secure the remaining roads.')
 const key=choose(w,1,p,weights,{contact:rivals.length>0,holdings:own.length,threat:!!threatened})
 return {veska:options[key],elian:orders(w)}
}
export async function council({w,text},rank){
 return text?.trim()?dispatch(w,text,rank):campaign(w)
}
