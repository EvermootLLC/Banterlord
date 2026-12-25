import {AMPBridge} from './runtime.mjs'
import {observe,s} from './host.mjs'
import {summarize,improve,names} from './lessons.mjs'

// Rebuild the observer's ARK outcome events at the beginning of this encounter.
// Aion returns metadata. Resolve its confirmed revisions against this side's
// journal only, in the same chronological order used by the browser bridge.
export function recall(side,seconds,rows=[]){
 const actor=observe(side,seconds,JSON.stringify(rows))
 if(!rows.length)return {actor}
 if(!actor.recalled){
  const observer=AMPBridge.actor(actor)
  s.amp.events=rows.map((r,i)=>({id:rows.length-i,tick:0,subject:observer,witnesses:[observer],
   text:(r.place||'Alder Ford')+' · '+(r.leg?r.won?'Vanguard victory':'Pact victory':r.safe+' delivered')+' · '+(r.tags.map(tag=>names[tag]).join(', ')||'No sighting')}))
  actor.memory=s.amp.events.map(e=>e.id)
  const {memory}=AMPBridge.observe(actor,{sense:{margin:0,utility:0}})
  const known=memory.nodes.filter(n=>n.event_type==='outcome'&&n.actor_id===observer)
   .map(n=>rows[rows.length+1-n.revision]).filter(Boolean).reverse()
  const lesson=summarize(known)
  actor.recalled={lesson,count:known.length}
  if(lesson)actor.learnedGoal=(side?'Anticipate ':'Support the commander’s use of ')+lesson.label
 }
 return {actor,...actor.recalled}
}

// Use old evidence for opening preparation. Once a maneuver is visible the
// live forecast wins, and casualties or a blocked road override old habits.
export function prepare(side,lesson,seconds){
 if(!lesson||seconds>(side?(lesson.familiar?10:5):16))return null
 if(!side){
  const a=improve(lesson),o=a.order
  return {signal:'Remembering '+lesson.label+', I’d '+a.description+'.',moves:{[o.group]:[o.action,o.formation]}}
 }
 const {tag,familiar,wins,count,label}=lesson
 const signal=(familiar?'I know their ':'I remember their ')+label+'. '
 const expect=(reason,moves)=>({signal:signal+reason,moves})
 const brace=['hold','wall'],guard=['ford','wedge'],raid=['intercept','wedge']
 const strong=familiar&&wins*2>=count
 if(['west','east','rush','shallows'].includes(tag)){
  const flank=tag==='west'?'right':'left'
  const shifts=tag==='rush'?guard:['flank '+flank,'wedge','cavalry']
  return expect(tag==='rush'?'Guard the ford.':'Move riders to the '+(flank==='right'?'west':'east')+'.',{cavalry:shifts,...(strong?{archers:['fire','loose','cavalry']}:{})})
 }
 if(tag==='secure')return expect('Concentrate volleys on their infantry.',{archers:['fire','loose','infantry']})
 if(tag==='wall'||tag==='attack')return expect('Brace and bypass them.',{infantry:brace,cavalry:raid})
 if(tag==='ridge')return expect('Keep the riders east of their bows.',{cavalry:['shallows','wedge']})
 if(tag==='vacated')return expect('Drive straight for the wagons.',{cavalry:raid,infantry:['intercept','wall']})
 if(tag==='escort')return expect('Beat them to the ford.',{cavalry:guard})
 return null
}
