import {profile,voice} from './company.mjs?v=4'
import {AMPBridge} from './runtime.mjs'
import {observe,s} from './host.mjs'
import {choices as assess} from './yard.mjs'
let serial=0
export function coach(drill){
 const {step,kind,turn,units,visits,blunders,orders}=drill
 const choices=assess(drill)
 const actor=observe(0,turn,'aldren-drill-yard')
 Object.assign(actor,{id:11,name:'Aldren',role:'General',trait:'Wry',learnedGoal:'Teach the commander to keep the company alive.'})
 const model=profile({},10)
 actor.profile.values=model.values
 s.title='Master of the training yard'
 s.world.name='Greybank drill yard'
 const sense={margin:0,utility:0,step,visits,blunders,orders,question:kind==='ask',
  shields:units.infantry.formation==='wall',archersForward:units.archers.z<units.infantry.z,
  mountedFlank:units.cavalry.formation==='wedge',distance:Math.round(Math.abs(units.archers.x-units.infantry.x))}
 const best=Math.max(...choices.map(c=>c.score))
 const weights=Object.fromEntries(choices.map(c=>[c.id,Math.max(1,10+2*(c.score-best))]))
 const result=AMPBridge.plan(actor,{sense,deltas:weights},weights,weights,++serial)
 const intent=result.engine.recommended_action_id
 if(!Object.hasOwn(weights,intent))throw Error('Unknown training response')
 const report=Object.entries(units).map(([name,g])=>g.n+' '+name+' in '+g.formation+' at '+g.x.toFixed(0)+','+g.z.toFixed(0)).join(', ')
 const advice=['open','jest','salute','identity'].includes(intent)?'':choices.find(c=>c.id===intent).line
 const context=voice(model.controls)+'. Training yard (north is negative Z): '+report+'. '+(drill.last||'')
 return {intent,context,advice}
}
