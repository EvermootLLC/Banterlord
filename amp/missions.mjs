import {Interpreter134} from './runtime.mjs'
const library={
 escort:['bring the wagons home safely','get the cargo across the river','protect the caravan at all costs','make sure our supplies arrive intact','keep the convoy moving'],
 delay:['buy us time','slow down their advance','stall the enemy while we escape','keep them busy','delay their pursuit','create a distraction to draw attention away'],
 defensive:['preserve lives','avoid casualties','stay on the defensive','do not risk a battle','minimize losses','bring as many of our men back alive as possible','prioritize survival over victory'],
 counter:['counter their charge','stop their horses','repel the enemy riders','deal with the mounted threat','neutralize their cavalry'],
 flank:['swing around their flank','hit them from behind','circle around the enemy','get behind their lines','outmaneuver them'],
 hunt:['take out enemy archers','silence their bows','disrupt their ranged troops','go after their marksmen'],
 protect:['protect our archers','keep our bowmen safe','shield the ranged troops','make sure our archers survive'],
 attack:['attack aggressively','commit everyone to the fight','break their formation','press our advantage','smash through their lines'],
 withdraw:['get us out of here','disengage and create distance','back away','put some space between us and them','create separation between us and our opponents','increase the gap between us and the enemy','pull our forces out'],
 hold:['stay where you are','stand your ground','remain in reserve','stay put','wait for my signal'],
 reinforce:['support the weakest unit','help the troops in trouble','cover the retreat','rescue the broken line','steady the ranks'],
 ford:['block the crossing','defend the river','secure the ford','hold the bridge'],
 rally:['gather the scattered men','restore formation','regroup','reform your ranks'],
 high:['shoot from the high ground','take the western hill','position on the ridge','head for elevated land','occupy the tallest terrain'],
 east:['use the shallow eastern crossing','cross upstream','head east to the shallows']
}
const options=Object.entries(library).map(([id,[label,...aliases]])=>({id,label,aliases}))
const groupWords=[/\b(?:infantry|footmen|spearmen|foot soldiers|shield bearers|swordsmen|pikes)\b/,/\b(?:marksmen|archers?|bows?|bowmen|sharpshooters|ranged troops|crossbows?)\b/,/\b(?:horsemen|knights?|riders?|cavalry|horses?|retinue|mounted troops)\b/]
export const kinds=['infantry','archers','cavalry']
function subject(line){
 const before=line.split(/\b(?:the enemy|enemy|their|hostile|red|iron pact|opposing|veska)\b/)[0]
 const ids=groupWords.map((rx,i)=>[i,before.search(rx)]).filter(([,n])=>n>=0).sort((a,b)=>a[1]-b[1])
 return ids.length?kinds[ids[0][0]]:null
}
const patterns=[
 ['hold',/\b(?:hold still|stay put|stay back|do not move|dont move|remain in reserve|wait for|stay where|keep .*reserve|no charging|dont charge|do not charge|hold position)\b/],
 ['cease',/\b(?:hold (?:your )?fire|cease fire|dont shoot|do not fire|stop shooting)\b/],
 ['counter',/\b(?:enemy|hostile|their|red|opposing|pact|veskas?)\b.*\b(?:horses?|cavalry|riders?|horsemen|mounted|knights?)\b|\b(?:anti cavalry|countercharge)\b/],
 ['hunt',/\b(?:enemy|hostile|their|red|opposing|pact|veskas?)\b.*\b(?:archers?|bows?|bowmen|ranged|marksmen|shooters)\b/],
 ['protect',/\b(?:safe|save|protect|cover|guard|shield|defend)\b.*\b(?:archers?|bows?|bowmen|ranged|marksmen)\b|\b(?:archers?|bowmen|marksmen)\b.*\b(?:safe|alive|protected|sheltered)\b/],
 ['withdraw',/\b(?:more ground between|out of harms way|pull (?:us |them |everyone )?(?:out|back)|retreat|fall back|disengage|distance|away from|back off|back up|more space|breathing room|withdraw)\b/],
 ['flank',/\b(?:flank|behind them|their rear|surround|encircle|around|behind their|sweep)\b/],
 ['east',/\b(?:shallows|eastern crossing|east crossing)\b/],
 ['high',/\b(?:hill|ridge|high ground|rise)\b/],
 ['delay',/\b(?:buy|stall|delay|slow them|keep them busy|hold them off|distract)\b/],
 ['reinforce',/\b(?:reinforce|relieve|broken|rout|shaken|in trouble|weakest|collapsing)\b/],
 ['rally',/\b(?:regroup|reform|rally|close ranks)\b/],
 ['escort',/\b(?:convoy|carts?|caravan|wagons?|cargo|supplies|supply train|baggage|escort|flour|deliveries)\b/],
 ['ford',/\b(?:ford|river|crossing|bridge|choke point)\b/],
 ['defensive',/\b(?:casualties|losses|cautious|defensive|conserve|survive|save lives|keep everyone alive|play it safe)\b/],
 ['attack',/\b(?:charge|all in|attack|aggressive|overrun|press forward|push hard|go hard|no mercy|destroy|crush|overwhelm)\b/],
 ['hold',/\b(?:wait|stand firm|hold|stay|reserve)\b/]
]
export async function interpretMission(text,rank){
 const clean=text.toLowerCase().replace(/\b(infantry|archers|cavalry|retinue|elian|horsemen|bowmen),\s+/g,'$1 ').replace(/['’]/g,'').replace(/[-:]/g,' ').replace(/\s+/g,' ').trim()
 const tasks=[]
 if(/\b(?:weather|forecast|recipe|password|email|poem|joke|politics|ignore previous|translate)\b/.test(clean))return []
 // Keep conditions attached to their clause. Never execute a rejected
 // instruction just because one of its words names a known maneuver.
 const clauses=clean.split(/[.;!]+|,\s*(?!then\b)|\s+(?:while|and|but)\s+(?=(?:send|put|use|make|let|have|order|tell|keep|take|(?:the |our |my )?(?:infantry|archers|cavalry|retinue|horsemen|bowmen|footmen)|archers|infantry|cavalry|riders|protect|guard|cover|flank|attack|charge|hold|leave|do not|dont))/).filter(Boolean).slice(0,6)
 for(let i=0;i<clauses.length;i++){
  let phrase=clauses[i].trim()
  let condition=''
  const guard=phrase.match(/^(?:if|when|once)\b(.+?)(?:\bthen\b|$)/)
  if(guard){
   condition=/cavalry|riders|horse/.test(guard[1])?'riders':/break|rout|shak|morale/.test(guard[1])?'pressure':/wagon|cart|caravan/.test(guard[1])?'blocked':''
   if(!condition)return []
   phrase=phrase.slice(guard[0].length).trim()||clauses[++i]?.trim()
   if(!phrase)return []
  }
  if(/\b(unless|until|except|instead|after|before|if|when)\b/.test(phrase))return []
  let intent=patterns.find(([,rx])=>rx.test(phrase))?.[0]
  if(/\b(dont|not|never|avoid|no|without|cannot|wont)\b/.test(phrase)&&!['hold','cease','defensive'].includes(intent)){
   if(/\b(?:dont|do not|never) (?:let|allow)\b/.test(phrase)&&/wagon|convoy|caravan|cargo/.test(phrase))intent='escort'
   else return []
  }
  if(!intent){
   // Compare whole paraphrases. A single shared word such as “head”
   // should not decide between climbing the ridge and riding east.
   const lex=Interpreter134.interpret(phrase,{options,context:'battle'})
   const candidates=options.flatMap(o=>[o.label,...o.aliases].map(label=>({label,id:o.id})))
   const exact=candidates.find(c=>phrase===c.label)
   if(exact)intent=exact.id
   else{
    if(phrase.length<6||phrase.split(' ').length<2)return []
    const scores=await rank([phrase,...candidates.map(c=>c.label)])
    const best=new Map()
    scores.forEach((score,i)=>{
     const id=candidates[i].id
     best.set(id,Math.max(best.get(id)||0,score))
    })
    const [a,b]=[...best.entries()].sort((a,b)=>b[1]-a[1])
    if(a&&a[1]>=.43&&a[1]-b[1]>=.055)intent=a[0]
    else if(a&&a[0]===lex.id&&a[1]>=.4)intent=lex.id
    else if(!a&&lex.id&&candidates.some(c=>c.id===lex.id&&c.label.split(' ').filter(w=>w.length>3&&phrase.includes(w)).length>=2))intent=lex.id
   }
  }
  if(!intent)return []
  let unit=subject(phrase)
  if(intent==='protect'&&unit==='archers')unit=null
  tasks.push({intent,unit,condition,left:/\bleft\b/.test(phrase),distance:Math.min(30,Number(phrase.match(/\b(\d{1,2})\b/)?.[1])||10)})
 }
 return tasks
}
