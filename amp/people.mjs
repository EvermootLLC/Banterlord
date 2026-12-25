import {AMPBridge} from './runtime.mjs'
import {observe,s} from './host.mjs'

let sequence=0
// One host view per conversation turn. Restore the speaker's own social facts
// from the realm rather than relying on a prior turn's in-worker observations.
export function decide({character:{w,index,text}}){
 const person=w.people[index]
 const actor=observe(index===1?1:0,w.day,'greybank-'+w.seed+'-'+index)
 Object.assign(actor,{id:index+1,name:person.name,role:person.role,trait:person.trait,learnedGoal:person.goal})
 s.world.name='Greybank'
 s.title=person.role
 const friendly=person.trust+person.affection*.25+(w.social.reputation-50)*.2
 const interest=person.respect+person.trust
 const question=String(text).toLowerCase()
 const rumor=/\b(rumou?r|gossip|heard|news|secret|whisper|intel)\w*/.test(question)
 const favor=/\b(favou?r|help|aid|introduce|assist|vouch)\b/.test(question)
 const relation=/\b(remember|trust|promise|debt|feel|betray|history|forgive)\w*/.test(question)
 const commerce=/\b(buy|sell|trade|cost|price|goods|bread|iron|weapons)\b/.test(question)
 const cautious=person.trait==='Guarded'||person.trait==='Proud'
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
