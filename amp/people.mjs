import {AMPBridge} from './runtime.mjs'
import {observe,s} from './host.mjs'

import {members,roles,profile,evaluate,authority,loyalty,bond,voice,standing,vowText} from './company.mjs?v=4'
let sequence=0
function identity(actor,person,index){
 const model=profile(person,index)
 actor.temperament=model.controls
 if(roles[index])actor.companion=model.controls
 actor.profile.values=model.values
 delete actor.identity
}
export function companyPlan(w){
 const plans={}
 for(const i of members(w)){
  const a=w.people[i],actor=observe(0,w.day,'company-'+w.seed+'-'+i)
  Object.assign(actor,{id:i+1,name:a.name,role:a.role,trait:a.trait,learnedGoal:a.goal})
  identity(actor,a,i)
  const {weights}=evaluate(a,i,w.player)
  const sense={margin:0,utility:0,morale:w.player.morale,supplies:w.player.supplies,trust:a.trust,loyalty:loyalty(a),...actor.companion}
  plans[i]=AMPBridge.plan(actor,{sense,deltas:weights},weights,weights,++sequence).engine.recommended_action_id
 }
 return plans
}
// One host view per conversation turn. Restore the speaker's own social facts
// from the realm rather than relying on a prior turn's in-worker observations.
export function decide({character:{w,index,text}}){
 const person=w.people[index]
 const actor=observe(index===1?1:0,w.day,'greybank-'+w.seed+'-'+index)
 Object.assign(actor,{id:index+1,name:person.name,role:person.role,trait:person.trait,learnedGoal:person.goal})
 identity(actor,person,index)
 s.world.name='Greybank'
 s.title=person.role
 const m=actor.temperament
 const friendly=(m?(m.warmth+m.altruism-100)*.24:0)+(roles[index]?authority(person):person.trust)+person.affection*.25+(w.social.reputation-50)*.2
 const interest=person.respect+person.trust
 const question=String(text).toLowerCase()
 const rumor=/\b(rumou?r|gossip|heard|news|secret|whisper|intel)\w*/.test(question)
 const favor=/\b(favou?r|help|aid|introduce|assist|vouch)\b/.test(question)
 const relation=/\b(remember|trust|promise|debt|feel|betray|history|forgive)\w*/.test(question)
 const commerce=/\b(buy|sell|trade|cost|price|goods|bread|iron|weapons)\b/.test(question)
 const cautious=m?m.deliberation>65:person.trait==='Guarded'||person.trait==='Proud'
 const weights={greet:5,ambition:6}
 if(/\b(want|hope|plan|goal|dream|ambition)\w*/.test(question))weights.ambition=10
 if(person.chat.length)weights.remember=relation?10:4
 if(interest<50)weights.reserve=8
 if(rumor||favor){
  const willing=friendly>=(cautious?55:40)
  weights.reserve=willing?3:10
  weights[favor?'assist':'confide']=willing?10:3
 }else if(commerce)weights.bargain=10
 else if(relation)weights.remember=10
 const sense={margin:0,utility:0,trust:person.trust,esteem:person.respect,affection:person.affection,reputation:w.social.reputation,meetings:person.chat.length}
 const result=AMPBridge.plan(actor,{sense,deltas:weights},weights,weights,++sequence)
 const intent=result.engine.recommended_action_id
 if(!Object.hasOwn(weights,intent))throw Error('Unknown response')
 return {intent,index}
}
import {interpret,judgment,tactics} from './fieldmates.mjs?v=2'
export async function combatPlan({person,index,text,hp,danger,time},rank){
 const order=await interpret(text,rank)
 if(!Object.hasOwn(tactics,order))return {order}
 const actor=observe(0,time,'battle-companion-'+index)
 Object.assign(actor,{id:index+1,name:person.name,role:person.role,trait:person.trait,learnedGoal:person.goal})
 identity(actor,person,index)
 const m=actor.companion
 const choice=judgment(order,m,authority(person),hp,danger,person)
 const weights={follow:3,objective:4,[order]:6,[choice]:10}
 const sense={margin:0,utility:0,health:hp,danger,loyalty:loyalty(person),trust:person.trust,...m}
 const action=AMPBridge.plan(actor,{sense,deltas:weights},weights,weights,++sequence).engine.recommended_action_id
 return {order,action}
}
import {interpretMediation} from './mediation.mjs'
export async function settlement({text,person,index,names,day,heard},rank){
 const intent=await interpretMediation(text,names,rank)
 const actor=observe(0,day,'mediation-'+index)
 Object.assign(actor,{id:index+1,name:person.name,role:person.role,trait:person.trait,learnedGoal:person.goal})
 identity(actor,person,index)
 const m=actor.companion
 const wary=!heard&&(m.deliberation>65||loyalty(person)<25)&&m.warmth<75
 const weights=wary?{doubt:10,accept:3}:{doubt:3,accept:10}
 const sense={margin:0,utility:0,loyalty:loyalty(person),trust:person.trust,heard,...m}
 return {intent,stance:AMPBridge.plan(actor,{sense,deltas:weights},weights,weights,++sequence).engine.recommended_action_id}
}

// Each character evaluates the same public conversation using only their
// own profile and private recollections. No generated text becomes a command.
import {witness} from './witness.mjs?v=2'
import {exchange} from './exchange.mjs'
export function campVoices({speakers,day,dispute,advocate,defends,settled,kind,topic,automatic,places,previous,offset=0}){
 return speakers.map(({person:a,index,voiceStyle,other,decision,offer},n)=>{
  const position=n+offset
  const actor=observe(0,day,'campfire-'+index)
  Object.assign(actor,{id:index+1,name:a.name,role:a.role,trait:a.trait,learnedGoal:a.goal})
  identity(actor,a,index)
  const m=actor.companion,affinity=other?bond(a,other.index):50
  const protect=advocate===index&&defends
  const weights={confide:6,defend:3,challenge:3,reconcile:3}
  const preferred=settled?'reconcile':protect?'defend':dispute?(position===0&&m.deliberation>70?'confide':'challenge'):position&&affinity<=35?'challenge':'confide'
  weights[preferred]=10
  const sense={margin:0,utility:0,trust:a.trust,loyalty:loyalty(a),affinity,dispute,settled,...m}
  const intent=AMPBridge.plan(actor,{sense,deltas:weights},weights,weights,++sequence).engine.recommended_action_id
  const instructions={
   reconcile:'Respond to the ruling in your own words.',
   defend:'Speak up for '+(protect||other?.name||'your commander')+'.',
   challenge:position?'Push back against the previous speaker with a concrete objection.':'Explain your grievance to the commander.',
   confide:'Answer directly with a personal detail.'
  }
  const battle=a.battles?.find(e=>topic.toLowerCase().includes(e.place.toLowerCase()))||a.battles?.[0]
  const recall=dispute||settled||/battle|remember|fight|honor|loyal|friend|glory|last time/i.test(topic)
  const memory=recall?[battle&&battle.result+' at '+battle.place,battle?.notes?.[0],battle?.honor,a.campMemory,other&&a.bonds?.[other.index]?.why].filter(Boolean).join(' ').slice(0,260):''
  const goal=/goal|dream|hope|brother|ambition|family|what do you want/i.test(topic)?'Your goal is to '+a.goal+' ':''
  const context='Answer as '+a.name+' the medieval '+a.role+'. '+voiceStyle+'. '+voice(m)+'. '+standing(loyalty(a))+' to your commander. '+goal+memory+' '+instructions[intent]+' Give only your spoken words. No stage directions. Be witty and specific.'
  const prefix=intent==='defend'?'I stand with '+(protect||other?.name||'you')+' because ':
   intent==='challenge'?(position?other.name+', I disagree. ':kind==='honors'&&m.assertiveness>60?'Commander, I fought just as hard. ':'What troubles me is '):
   intent==='reconcile'?(position===0?'Commander, I ':position===1?'Then let us ':'My friends, '):''
  if(!automatic&&!settled&&!dispute){
   const recallVow=/promise|pledge|your word|vow|commitment|follow through/i.test(topic)
   if(recallVow){
    const v=a.vow
    const task={forage:'gather provisions',rally:'lift morale',trade:'earn us coin',scout:'scout the road'}
    const facts=v?['I gave my word to '+task[v.job]+'.','I promised to '+task[v.job]+'.']:['I have no promise on record.']
    const state=v&&{active:v.done?'One more shift and I’m done.':'I have until day '+v.due+'.',kept:'I kept my word on day '+v.ended+'.',released:'I was released from that duty.',missed:'I fell short by the deadline.'}[v.state]
    return {index,intent,context,ground:{source:v?vowText(v):'Camp promises',parts:v?[facts,[state]]:[facts]}}
   }
   if(offer&&/plan|suggest|propos|what can you do|forag|suppl|gold|scout|rally|patrol|watch|trade|morale|ration/i.test(topic)&&!/remember|did |last |earlier|yesterday|battle|siege/i.test(topic)){
    return {index,intent,context,ground:{source:'Proposed duty · '+offer.rate+' per shift',parts:[[offer.offer],['Shall I start tomorrow?','Give me the word.','What do you say?']]}}
   }
  }
  const ground=witness(a,m,other,{kind,topic,automatic,settled,dispute,protect,places,decision,position},intent)
  const view=exchange(a,m,other,ground,{kind,topic,automatic,settled,protect,previous,day,decision,intent})
  return {index,intent,ground,view,context,prefix,temperature:.42+m.fantasy*.002}
 })
}
