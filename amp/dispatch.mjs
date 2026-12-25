// Translate the order into references to authoritative sites. Retain no raw chat.
const intents = {
 intercept:/\b(intercept|cut off|block|stop|delay|waylay|ambush|screen|keep out|head off)\b(?=.*\b(?:reinforcements?|relief|reserves?|troops|column|forces?|riders|support)\b)|\b(intercept|waylay)\b/,
 return:/\b(return|head back|come back|fall back|ride back|go back|withdraw|regroup|recall|rejoin|retreat|back home)\b/,
 raid:/\b(raid|harass|disrupt|plunder|pillage|sabotage|strike|loot|burn|ravage|ambush|cut(?: off)?|interdict|cripple|hit)\b/,
 capture:/\b(seize|capture|conquer|storm|assault|invade|attack|besiege|occupy|liberate|take over|take control of|retake|take(?! (?:a look|stock|supplies|care|watch)))\b/,
 guard:/\b(guard|hold|defend|patrol|secure|watch over|protect|garrison|reinforce|shield|stand watch|keep .* safe|stay|wait|camp|fortify|cover|stand by)\b/,
 recruit:/\b(muster|recruit|enlist|rally|raise|levy|hire|draft|gather (men|recruits))\b/,
 resupply:/\b(resupply|refill|restock|replenish|reprovision|forage|stock up|fetch|gather|provision|get supplies|buy|pick up)\b/,
 scout:/\b(scout|recon|reconnoiter|reconnoitre|reconnaissance|explore|survey|inspect|check|spy|observe|watch|monitor|investigate|probe|search|look|eyes|report|find out|see what|keep tabs|shadow|track|ride|travel|head|go|march|send|move|visit)\b/
}
const numbers='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const closest=(sites,origin,score=s=>distance(s,origin))=>sites.reduce((a,b)=>!a||score(b)<score(a)?b:a,null)
const phrase=name=>new RegExp('\\b'+name.toLowerCase().replaceAll(' ','[ -]?')+'\\b')
const seasons={spring:0,summer:30,autumn:60,fall:60,winter:90}
const tens=['twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety']
function conditions(order,w,plan){
 // Extract the player's signal first so the attack is never an order to Elian.
 const signal=/\b(?:wait\s+)?(?:when|once|if|as soon as|until|after|as|upon|on)\s+(?:(?:i|we|my company|our company|my army|my troops)\s+(?:begin |start |launch |mount |initiate )?(?:the |an? |my |our )?|(?:my|our)\s+)(attack(?:ing)?|assault(?:ing)?|engage|storm|besiege|strike|march on|lay siege to|hit|invade|move against|arrive|arrival|reach|enter|get to|ride into|march into|come to)(?:\s+(?:at|in|on|near|against|of|the))*\s+/
 const m=signal.exec(order)
 if(m){
  const rest=order.slice(m.index+m[0].length)
  const target=w.sites.map(s=>({s,match:phrase(s.name).exec(rest)})).find(o=>o.match?.index===0)
  if(!target)return {error:'Name the settlement you will attack or reach.'}
  const type=/^(arriv|reach|enter|get|ride|march into|come)/.test(m[1])?'arrival':'attack'
  plan.trigger={type,target:target.s.id}
  order=order.slice(0,m.index)+' '+rest.slice(target.match[0].length)
 }
 const day=/\b(?:(?:wait )?(?:on|until|starting|from|when it is|when its|when|at) day (\d+)|in (\d+) days?|tomorrow)\b/.exec(order)
 if(day){
  if(plan.trigger)return {error:'Choose one signal for this mission.'}
  const d=day[1]?Number(day[1]):w.day+Number(day[2]||1)
  if(!Number.isSafeInteger(d)||d<=w.day)return {error:'Choose a future day for that order.'}
  plan.trigger={type:'day',day:d}
  order=order.replace(day[0],' ')
 }
 if(/\b(when|if|unless|once|until|as soon as|upon|after|otherwise)\b/.test(order))
  return {error:'Use one signal, such as “when I attack Highwatch”, “when I reach Greybank” or “on day 5”.'}
 return {order}
}
export function parseMission(text,w,hint){
 const captain=w.parties[1], origin=closest(w.sites,captain)
 let order=String(text).toLowerCase().trim().replace(/[’']/g,'').replace(/-/g,' ').replace(/\s+/g,' ')
  .replace(/\bthe (ford|crossing)\b/g,'alder ford').replace(/\bthe (woods|forest)\b/g,'blackpine')
  .replace(/\b(take|lead|send) (your|the) (party|troops|men|company|riders)\b/g,'ride')
  .replace(/\b(return|come back|go back) in (\w+) days?\b/g,'$1 within $2 days')
  .replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?: (one|two|three|four|five|six|seven|eight|nine))?\b/g,(_,t,n)=>10*(tens.indexOf(t)+2)+(n?numbers.indexOf(n):0))
  .replace(/\b(\w+)\b/g,t=>numbers.includes(t)?numbers.indexOf(t):t)
 if(!order)return {error:'Give Elian an objective and a settlement.'}
 const plan={steps:[],avoid:/\b(avoid|evade|steer clear|stay clear|quietly|unseen|stealth\w*|discreet\w*|without (?:a )?(?:battle|fighting|engaging|combat)|no (?:pitched )?(?:fight|battle|combat|contact|engagement)|(?:dont|do not|never) (?:fight|engage|attack))/.test(order)}
 const count=/\b(?:(?:take|lead|bring|send|use|detach|assign|dispatch|with|command|ride with|deploy) )?(\d+) (?:(?:of|your|our|the|mounted|light|heavy|best) )*(?:riders?|horsemen|cavalry(?:men)?|lancers?|knights?|mounted troops)\b/
 const picked=count.exec(order)
 if(picked){
  const capacity=Math.min(captain.riders??48,captain.troops+(captain.reserve||0))
  plan.riders=Number(picked[1])
  if(!plan.riders||plan.riders>capacity)return {error:'Elian has '+capacity+' riders available. Choose a smaller detachment.'}
  order=order.replace(picked[0],' ')
 }
 if(/\b(\d+|hundred|half|dozen)\s+(?:(?:of |your |our |the |mounted |light |heavy |best )*)(men|soldiers|troops|riders|archers|infantry|guards|knights|spearmen|cavalry|horses|scouts|lancers|horsemen)\b/.test(order))
  return {error:'Specify one detachment of riders or send the full party.'}
 const signal=conditions(order,w,plan)
 if(signal.error)return signal
 order=signal.order
 order=order.replace(/\b(?:do not|dont|never) (?:engage|fight|attack)\b/g,'').replace(/\b(?:avoid|evade|steer clear of|stay clear of|without|no) (?:a )?(?:any )?(?:pitched |open |direct )?(?:engagements?|battles?|fights?|fighting|combat|contact|engaging|attacks?)\b/g,'')
 if(/\b(dont|do not|never|unless|instead of|if)\b/.test(order))return {error:'Give a direct objective. Add “avoid battle” for a cautious approach.'}
 const due=order.match(/\b(by|before) (?:next )?(spring|summer|autumn|fall|winter|day (\d+))\b|\bwithin (\d+) days?\b/)
 if(due){
  plan.deadline=due[4]?w.day+Number(due[4]):due[3]?Number(due[3]):w.day+((seasons[due[2]]-w.day%120+120)%120||120)
  if(due[1]==='before')plan.deadline--
  if(plan.deadline<=w.day)return {error:'Choose a deadline after today.'}
  if(plan.trigger?.day>plan.deadline)return {error:'The start signal comes after the deadline.'}
  order=order.replace(due[0],'')
 }
 let here=captain,last=null
 for(const part of order.split(/[,;.\n]|\b(?:and|then|afterwards|next|finally|followed by)\b/)){
  const sites=w.sites.map(s=>[s,part.search(phrase(s.name))]).filter(([,at])=>at>=0).sort((a,b)=>a[1]-b[1]).map(([s])=>s)
  const dir=part.match(/\b(north|south|east|west)(?:ward|wards|ern)?\b/)?.[1]
  const duration=part.match(/\b(\d+|a|an) (days?|nights?|weeks?)\b/)
  const days=duration?(Number.isNaN(+duration[1])?1:+duration[1])*(duration[2].startsWith('week')?7:1):1
  if(days<1||days>120)return {error:'Choose between 1 and 120 days at each stop.'}
  const action=Object.keys(intents).find(a=>intents[a].test(part))||
   (sites.length&&last?.action)||(Object.hasOwn(intents,hint)&&part.trim()&&part.trim()!=='elian'&&hint)
  if(!action){
   if(duration&&last)last.days=days
   if(sites.length)return {error:'Which mission should Elian undertake there?'}
   continue
  }
  if(action==='intercept'){
   if(plan.steps.length||plan.trigger?.type!=='attack')return {error:'Start with the interception and name your attack signal, e.g. “Intercept relief from Rookfen when I attack Highwatch”.'}
   if(sites.length===1&&sites[0].owner===captain.owner)return {error:sites[0].name+' is allied. Select a Pact target and use Intercept to draft a current route.'}
   if(w.sites[plan.trigger.target].owner===captain.owner)return {error:'Choose an Iron Pact settlement to attack.'}
   if(sites.length===1&&distance(sites[0],w.sites[plan.trigger.target])>24)return {error:'That garrison is out of reinforcement range. Choose a closer one.'}
   if(sites.length!==1||sites[0].id===plan.trigger.target)return {error:'Name one reinforcement origin distinct from the attack target.'}
  }
  const hostile=['raid','capture'].includes(action),friendly=['guard','resupply','recruit'].includes(action)
  const delta=s=>({north:here.y-s.y,south:s.y-here.y,west:here.x-s.x,east:s.x-here.x})[dir]
  if(!sites.length){
   if(action==='return')sites.push(/\b(me|us|company)\b/.test(part)?closest(w.sites,w.player):origin)
   else if(last&&!dir&&(/\b(it|there|that|the place)\b/.test(part)||/^\s*(?:guard|defend|hold|raid|scout|capture|recruit|resupply)\s*(?:for |$)/.test(part)))sites.push(here)
   else{
    const territory=w.sites.find(s=>phrase(s.territory).test(part))?.territory
    const resource=w.sites.find(s=>phrase(s.resource).test(part))?.resource
    if(!territory&&!resource&&!dir&&!/\b(here|nearby|nearest|enemy|pact|veska|supplies|supply|closest|home|area|us|me|around|local|weakest)\b/.test(part)&&!['recruit','resupply'].includes(action))
     return {error:'Name a settlement or direction for Elian to '+action+'.'}
    const choices=w.sites.filter(s=>(!dir||territory||delta(s)>0)&&(!territory||territory===s.territory)&&(!resource||resource===s.resource)&&
     (hostile||!friendly&&/\b(enemy|pact)\b/.test(part)?s.owner!==captain.owner:!friendly||s.owner===captain.owner))
    const best=closest(choices,here,s=>distance(here,s)-(dir?delta(s)*.65:0)+(/weakest/.test(part)?s.garrison:0))
    if(!best)return {error:'No matching settlement. Try naming one on the map.'}
    sites.push(best)
   }
  }
  for(const s of sites){
   if(hostile&&s.owner===captain.owner)return {error:s.name+' is allied. Choose an Iron Pact target.'}
   last={action,target:s.id,days}
   plan.steps.push(last)
   here=s
  }
 }
 if(!plan.steps.length)return {error:'Which mission? Try “Scout Westmere for 2 days, then return”.'}
 if(plan.steps.length>20)return {error:'Send up to twenty objectives at once.'}
 return plan
}
