import {AMPBridge} from './runtime.mjs'
import {observe} from './host.mjs'
import {parseMission} from './dispatch.mjs?phase=3'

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
 intercept:'Ambush relief troops on the way to a battle',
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
// Score actual incoming cargo at the recipient's prices. Empty caravans
// and undispatched inventory are not counted as deliveries.
function markets(w){
 return w.sites.map(s=>{
  let incoming=0,value=0
  for(const c of w.parties){
   if(c.kind!=='caravan'||c.target!==s.id||!c.cargo?.qty)continue
   incoming+=c.cargo.qty
   value+=c.cargo.qty*(s.prices?.[c.cargo.resource]||0)
  }
  const food=(s.goods?.bread||0)+(s.goods?.fish||0)
  const ready=Math.min(16,s.stock)
  const supply=s.goods?ready*.7+Math.min(8,food)*.35-(s.shortage?16:0)-Math.min(16,s.prices?.bread||7)*.25:ready*.35
  const output=food+(s.goods?.tools||0)*2+(s.goods?.flour||0)
  return {incoming,value,supply,worth:Math.min(15,output)+Math.min(18,value/6)}
 })
}
function orders(w,market){
 const e=w.parties[1]
 const distrust=w.social?.trust[0]<40
 const friendly=w.sites.filter(s=>s.owner===e.owner)
 const pressure=w.parties.filter(p=>p.owner==='Iron Pact')
 const close=pressure.some(p=>distance(e,p)<7&&p.troops>=e.troops)
 const needy=e.supplies<3||e.morale<45||e.troops<45
 const goal=e.mission?.steps[e.mission.index]?.action
 if(goal||e.hold||!friendly.length){
  const careful=['return','scout','recruit','resupply','intercept'].includes(goal)
  const avoid=e.mission?.avoid||careful&&(close||needy||distrust)
  const key=choose(w,0,e,avoid?{evade:10}:{maintain:10},{contact:close,mission:!!goal})
  const site=w.sites[e.target]
  const reason=distrust&&careful?'Until trust returns, I’ll keep our riders clear of open battle.':site?.shortage?site.name+' is short of rations. Do not count on local stores.':
   needy?'We need fresh supplies and recruits.':e.hold&&!goal?'Holding for orders.':'Following your orders.'
  return {avoid:key==='evade',reason}
 }
 const best=score=>friendly.reduce((a,b)=>score(a)<score(b)?a:b)
 const danger=s=>Math.min(...pressure.map(p=>distance(s,p)))
 const base=best(s=>distance(e,s)-market[s.id].supply+(s.stock===0?40:0))
 const front=best(s=>distance(e,s)*.4+danger(s)+s.garrison*.07)
 const hub=best(s=>distance(e,s)*.5+danger(s)-market[s.id].worth-(s.shortage&&market[s.id].incoming?12:0))
 const cargo=market[hub.id]
 const weights={provision:needy?14:2,screen:needy?3:9}
 if(distrust&&!needy)weights.secure=13
 if(danger(hub)<18&&cargo.worth>=8)weights.protect=11
 const key=choose(w,0,e,weights,{contact:close,stores:base.stock,shortage:hub.shortage||false,incoming:cargo.incoming})
 if(key==='secure')return {target:base.id,reason:'I’ll stay near '+base.name+' until I can rely on your promises.'}
 if(key==='provision')return {target:base.id,reason:'Regroup at '+base.name+' for supplies and recruits. '+base.stock+' rations in store.'}
 if(key==='protect')return {target:hub.id,reason:cargo.incoming?
  'Cover '+hub.name+' while the Guild delivers '+cargo.incoming+' goods'+(hub.shortage?' during the shortage.':'.'):
  'Keep the Pact away from the '+hub.name+' stockpile.'}
 return {target:front.id,reason:'Screen the Crown frontier at '+front.name+'.'}
}
function campaign(w){
 const p=w.parties[0],market=markets(w)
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
 const retreat=nearest(own,s=>march(s)-market[s.id].supply+(s.stock===0?40:0))
 const weak=nearest(enemy,s=>march(s)+s.garrison*.24)
 const rich=nearest(enemy,s=>march(s)-s.stock*.4)
 const vital=nearest(enemy.filter(s=>s.kind==='ford'||s.kind==='fortress'),march)
 const peace=w.social?.deals[1]?.due>=w.day
 const rivals=peace?[]:[w.player,w.parties[1]].filter(t=>distance(t,p)<15||own.some(s=>distance(t,s)<6))
 const threatened=nearest(own.filter(s=>rivals.some(t=>distance(t,s)<6)&&distance(p,s)>2))
 const famine=own.some(s=>s.shortage)
 const depot=nearest(enemy.filter(s=>s.garrison<p.troops*.75&&distance(p,s)<=24&&market[s.id].worth>=9),
  s=>march(s)+s.garrison*.15-market[s.id].worth)
 if(!ready)offer('regroup',13,retreat,'Rebuild the column from Pact stores. '+(retreat?.stock||0)+' rations available.')
 if(ready&&depot){
  const freight=market[depot.id]
  offer('seize',famine||freight.value>=45?10:8,depot,freight.incoming?
   'Take the market before '+freight.incoming+' Guild goods reach the Crown.':
   famine?'Pact rations are low. Seize Crown provisions.':'Capture a valuable Crown depot.')
 }
 if(ready&&threatened)offer('reinforce',10,threatened,'Block a Crown incursion on Pact soil.')
 const tip=w.social?.tip
 const warned=own.find(s=>s.id===tip?.target)
 if(ready&&warned&&tip.expires>=w.day)offer('investigate',17,warned,'Scouts report an attack on '+warned.name+'. Verify the rumor and reinforce the garrison.')
 if(!peace&&ready&&w.social?.broken[1]>0&&w.social.trust[1]<25&&rivals.length){
  const watch=nearest(own,s=>distance(s,rivals[0])+.15*distance(s,p))
  offer('watch',14,watch,'They broke our truce. Watch the approaches to '+watch?.name+'.')
 }
 if(peace&&own.length)offer('ceasefire',15,retreat,'Respect safe passage through day '+w.social.deals[1].due+'. Restock at '+retreat.name+'.')
 const cut=w.interdictions?.at(-1)
 const road=w.sites[cut?.from]
 if(ready&&road?.owner===p.owner&&w.day-cut.day<=6&&distance(p,road)>3){
  offer('sweep',12,road,'Sweep the '+road.name+' road. Crown riders cut our last relief column there.')
 }
 if(current&&current.owner!==p.owner)offer('advance',ready?8:3,current,'Finish the march before the defenders regroup.')
 if(vital&&distance(p,vital)<18)offer('pressure',ready?9:3,vital,'Control the crossing or fortress before the Crown can reinforce it.')
 if(rich&&rich.stock>=30)offer('raid',ready&&rich.garrison<p.troops*.7?9:4,rich,'Deny the Crown its reserves.')
 offer('assault',ready&&weak?.garrison<p.troops*.6?7:4,weak,'Exploit a thinly held settlement.')
 if(!enemy.length)offer('patrol',7,nearest(own.filter(s=>distance(s,p)>2)),'Secure the remaining roads.')
 // Remove actions incompatible with the agreement before AMP scores them.
 if(peace&&own.length||weights.investigate||weights.watch){
  for(const action in weights){
   if(!['investigate','watch','ceasefire'].includes(action))delete weights[action]
  }
 }
 const key=choose(w,1,p,weights,{contact:rivals.length>0,holdings:own.length,threat:!!threatened,shortage:famine,stores:retreat?.stock||0})
 return {veska:options[key],elian:orders(w,market)}
}
// The order of battle is sealed before Elian springs a trap. Only previous
// ambushes and Pact garrison records are visible to this decision.
function reinforce(w,id){
 const p=w.parties[0],target=w.sites[id]
 const priority=s=>target.name==='Highwatch'&&s.name==='Rookfen'?0:distance(s,target)
 const bases=w.sites.filter(s=>s!==target&&s.owner===p.owner&&s.garrison>15&&distance(s,target)<=24)
   .sort((a,b)=>priority(a)-priority(b))
 if(!bases.length||target.owner!==p.owner)return {from:null,tactic:'hold'}
 const history=(w.interdictions||[]).filter(h=>w.day-h.day<=90)
 const risk=s=>history.filter(h=>h.from===s.id).length
 const losses=risk(bases[0])
 const other=bases.find(s=>risk(s)<losses)
 const weights={direct:losses?2:10,escort:losses?8:3}
 if(other)weights.reroute=12
 const tactic=choose(w,1,p,weights,{ambushes:losses,bases:bases.length})
 return {from:(tactic==='reroute'?other:bases[0]).id,tactic}
}
// Diplomacy only proposes terms. The simulation checks the signed offer and
// handles payments and deadlines. No natural-language text enters the save.
const words='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const decades='zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function parley(w,{side,text}){
 const decline=reply=>({offer:null,reply})
 if(side!==0&&side!==1)return decline('Choose a captain.')
 const s=w.social,veska=side===1,captain=w.parties[veska?0:1]
 const trust=s?.trust[side]??(veska?25:65),broken=s?.broken[side]||0,kept=s?.kept[side]||0
 const memory=broken?(veska?'I remember the broken truce. ':'I remember the broken supply pledge. ')+(kept>=broken?'You’ve also kept your word. ':''):kept?'You kept your word. ':''
 const active=s?.deals[side]
 if(active)return decline(memory+(veska?'Our truce holds through day ':'Your delivery is due by day ')+active.due+'.')
 if(!veska&&s?.deliveredDay===w.day)return decline(memory+'We received today’s delivery. Come back tomorrow for another contract.')
 const raw=String(text||'').toLowerCase().trim()
 const line=raw.replace(/[-–]/g,' ').replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?: (one|two|three|four|five|six|seven|eight|nine))?\b/g,(_,a,b)=>String(10*decades.indexOf(a)+(b?words.indexOf(b):0)))
  .replace(/\b[a-z]+\b/g,a=>words.includes(a)?String(words.indexOf(a)):a)
 const request=veska?/\b(truce|peace|armistice|cease ?fire|safe (?:passage|conduct)|non ?aggression|stand down|pact)\b/:/\b(food|suppl(?:y|ies)|rations?|provisions?|deliver|resupply)\b/
 if(!request.test(line)||/\b(never|refuse|break|cancel|reject|not|betray)\b/.test(line))
  return decline(memory+(veska?'I can grant safe passage for gold. Name the duration and price.':'Offer supplies for the Guard. Tell me how many, by when, and your price.'))
 if(/\d[.,]\d|\b(?:hundred|thousand|months?|years?)\b/.test(line))return decline('Use whole numbers, gold and days. I can offer up to 30 days.')
 const due=line.match(/\bby day (\d+)\b/)
 const period=line.match(/\b(\d+|a|one)\s*(days?|weeks?|nights?)\b/)
 let days=due?Number(due[1])-w.day:period?(period[1]==='a'?1:Number(period[1]))*(period[2].startsWith('week')?7:1):veska?5:3
 const amount=veska?0:Number(line.match(/\b(\d+)\s*(?:units? of )?(?:suppl(?:y|ies)|food|rations?|provisions?)\b/)?.[1]??4)
 const bid=line.match(/\b(\d+)\s*(?:gold|coins?|crowns?|denars?|g)\b/)
 const price=bid?Number(bid[1]):null
 if(days<1||days>30||!Number.isSafeInteger(days))return decline(memory+'I can agree to between one and thirty days.')
 if(!veska&&(amount<1||amount>10))return decline('The Guard can accept one to ten supplies per delivery.')
 const standing=s?.reputation??50
 const strained=trust<20||broken>kept||standing<20
 const cap=veska?(strained?4:trust<50?12:30):(strained?3:10)
 const urgent=captain.supplies<4
 const rate=veska?Math.max(4,12-Math.floor(trust/8)+Math.min(8,broken*3)-(urgent?2:0)):
  Math.max(2,3+Math.floor(trust/16)+(urgent?2:0)-Math.min(3,broken))
 const limit=Math.max(1,rate+(standing<30?1:standing>70?-1:0)*(veska?1:-1))*(veska?Math.min(days,cap):amount)
 const counter=days>cap||price!==null&&(veska?price<limit||price>1000:price>limit||price<1)
 const excessive=price!==null&&!veska&&price>4*limit
 const weights=excessive?{refuse:15}:counter?{counter:13}:{accept:11}
 // For an open bid, let the captain balance goodwill and immediate needs.
 if(price===null&&!counter&&!strained)weights.favor=trust>=65||urgent?15:3
 const result=choose(w,side,captain,weights,{trust,broken,kept,days,amount,urgent})
 if(result==='refuse')return decline(memory+'The Guard cannot afford that. Ask at most '+limit+' gold for this shipment.')
 const gold=result==='favor'?limit+(veska?-days:amount):result==='counter'||price===null?limit:price
 days=Math.min(days,cap)
 const terms=veska?'Pay '+gold+' gold now for '+days+' days of safe passage for your company and Elian. No attacks on the Pact.':
  'Deliver '+amount+' supplies by day '+(w.day+days)+' and I’ll pay '+gold+' gold.'
 return {offer:{side,kind:veska?'truce':'supply',days,gold,amount},reply:memory+(result==='counter'?'My counteroffer. ':'')+terms}
}
export async function council({w,text,attack,negotiate},rank){
 if(negotiate)return parley(w,negotiate)
 if(Number.isInteger(attack)&&w.sites[attack])return {plan:reinforce(w,attack)}
 return text?.trim()?dispatch(w,text,rank):campaign(w)
}
