import {AMPBridge} from './runtime.mjs'
import {observe,s} from './host.mjs'

import {members,roles,signals,mind,evaluate,authority,loyalty} from './company.mjs?v=2'
let sequence=0
function identity(actor,person,index){
 if(!roles[index])return
 actor.companion=mind(person,index)
 actor.profile.values=signals(actor.companion)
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
 const m=actor.companion
 const friendly=(m?(m.warmth+m.altruism-100)*.24:0)+(m?authority(person):person.trust)+person.affection*.25+(w.social.reputation-50)*.2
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
import {interpret,judgment,tactics} from './fieldmates.mjs'
export async function combatPlan({person,index,text,hp,danger,time},rank){
 const order=await interpret(text,rank)
 if(!Object.hasOwn(tactics,order))return {order}
 const actor=observe(0,time,'battle-companion-'+index)
 Object.assign(actor,{id:index+1,name:person.name,role:person.role,trait:person.trait,learnedGoal:person.goal})
 identity(actor,person,index)
 const m=actor.companion
 const choice=judgment(order,m,authority(person),hp,danger)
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
