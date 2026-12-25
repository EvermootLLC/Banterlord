// Translate the order into references to authoritative sites. Retain no raw chat.
const intents = {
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
export function parseMission(text,w,hint){
 const captain=w.parties[1], origin=closest(w.sites,captain)
 let order=String(text).toLowerCase().trim().replace(/[’']/g,'').replace(/-/g,' ')
  .replace(/\bthe (ford|crossing)\b/g,'alder ford').replace(/\bthe (woods|forest)\b/g,'blackpine')
  .replace(/\b(take|lead|send) (your|the) (party|troops|men|company|riders)\b/g,'ride')
  .replace(/\b(return|come back|go back) in (\w+) days?\b/g,'$1 within $2 days')
  .replace(/\b(\w+)\b/g,t=>numbers.includes(t)?numbers.indexOf(t):t)
 if(!order)return {error:'Give Elian an objective and a settlement.'}
 if(/\b(\d+|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|half|dozen)\s+(?:(?:of |your |our |the |mounted |light |heavy |best )*)(men|soldiers|troops|riders|archers|infantry|guards|knights|spearmen|cavalry|horses|scouts|lancers|horsemen)\b/.test(order))
  return {error:'Elian leads his full party. Give an order without a troop count.'}
 const plan={steps:[],avoid:/\b(avoid|evade|steer clear|stay clear|quietly|unseen|stealth\w*|discreet\w*|without (?:a )?(?:battle|fighting|engaging|combat)|no (?:pitched )?(?:fight|battle|combat|contact|engagement)|(?:dont|do not|never) (?:fight|engage|attack))/.test(order)}
 order=order.replace(/\b(?:do not|dont|never) (?:engage|fight|attack)\b/g,'').replace(/\b(?:avoid|evade|steer clear of|stay clear of|without|no) (?:a )?(?:any )?(?:pitched |open |direct )?(?:engagements?|battles?|fights?|fighting|combat|contact|engaging|attacks?)\b/g,'')
 if(/\b(dont|do not|never|unless|instead of|if)\b/.test(order))return {error:'Give a direct objective. Add “avoid battle” for a cautious approach.'}
 const due=order.match(/\b(by|before) (?:next )?(spring|summer|autumn|fall|winter|day (\d+))\b|\bwithin (\d+) days?\b/)
 if(due){
  plan.deadline=due[4]?w.day+Number(due[4]):due[3]?Number(due[3]):w.day+((seasons[due[2]]-w.day%120+120)%120||120)
  if(due[1]==='before')plan.deadline--
  if(plan.deadline<=w.day)return {error:'Choose a deadline after today.'}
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
