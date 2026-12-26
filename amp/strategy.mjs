import {counter} from './counter.mjs'
import {AMPBridge} from './runtime.mjs'
import {recall,prepare} from './experience.mjs'
import {kinds} from './missions.mjs'

let serial=0
const intentNames={escort:'Protect the caravan',delay:'Buy time for the column',defensive:'Preserve our strength',counter:'Stop their riders',flank:'Turn their flank',hunt:'Silence their bows',protect:'Shield our archers',attack:'Press the attack',withdraw:'Break contact',hold:'Hold position',reinforce:'Cover the broken line',ford:'Secure the crossing',rally:'Reform the ranks',high:'Take the high ground',east:'Cross the eastern shallows',cease:'Hold fire'}
const dist=(a,b)=>Math.hypot(a[1]-b[1],a[2]-b[2])
// Forecast only advertised arrivals. Neither captain reads hidden unit positions.
function readField(field,side,seconds){
 const waves=field.waves||[]
 const soon=which=>waves.some(w=>w.side===which&&w.count>0&&w.at>seconds&&w.at-seconds<=18)
 return {
  ...field,range:({Rain:25,Snow:23,Fog:18})[field.weather]||32,
  coming:soon(side),opposition:soon(1-side),
  joined:waves.some(w=>w.side===side&&w.count>0&&seconds>=w.at&&seconds-w.at<9)
 }
}
// Project the shortest approach onto the rough patch before choosing a wing.
function crossesRough(f,unit,p){
 const dx=p.x-unit[1],dz=p.z-unit[2]
 const t=Math.min(1,Math.max(0,((f.roughX-unit[1])*dx+(f.roughZ-unit[2])*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(unit[1]+dx*t-f.roughX,unit[2]+dz*t-f.roughZ)<f.roughRadius+3
}
function maneuver(f,post,side,kind,u,gap,seconds,defending,threatened,close){
 const objective=post.name.toLowerCase()
 const distance=Math.hypot(u[1]-post.x,u[2]-post.z)
 const urgent=post.race||post.mode==='raid'||(defending?threatened||post.progress>0:post.limit-seconds<30)
 const push=side?'Drive on the ':'Press for the '
 const secure=(formation,why)=>['secure',formation,null,why]
 if(kind==='archers'){
  if(gap<=f.range)return ['fire','loose',close?'cavalry':'infantry',f.weather==='Clear'?'Bows in range. Loose!':f.weather+' · Targets inside '+f.range+' m. Loose!']
  if(f.range<32)return secure('grid',f.weather+' limits our bows to '+f.range+' m. Close ranks.')
  return secure('loose','Spread the bows behind the '+objective+'.')
 }
 if(kind==='infantry'){
  if(post.race){
   const behind=side?post.blueTime>post.redTime:post.redTime>post.blueTime
   return distance>post.radius?secure('grid',behind?'Recover the beacon before they signal.':'Race to the beacon in close ranks.'):
    secure('wall','Keep shields around the beacon.')
  }
  if(post.mode==='raid'&&!defending&&distance>post.radius)return secure('grid','Rush the supply cache before they close ranks.')
  if(f.joined)return secure('wall','Fresh troops here. '+push+objective+'.')
  if(!defending&&f.opposition&&distance>14)return secure('grid',push+objective+' before their reserves arrive.')
  if(gap>18&&distance>15&&(f.river||f.weather==='Rain'||f.weather==='Snow'))
   return secure('grid',f.river?'Cross in tight ranks. Form shields on the far bank.':f.weather+' slows the march. Close up and move.')
  return secure('wall',(defending?'Shield the ':push)+objective+'.')
 }
 if(post.race)return secure('wedge','Riders, claim the beacon for our signal!')
 if(urgent)return secure('wedge',(defending?'Riders, reinforce the ':push)+objective+'!')
 if(f.joined&&gap<18)return ['charge','wedge',close?'cavalry':'infantry','The reserves are here. Riders, charge!']
 if(f.coming&&gap>15&&!f.opposition&&post.limit-seconds>45)
  return ['hold','row',null,'Hold the riders until our reserves arrive.']
 if(f.opposition&&!defending)return secure('wedge','Beat their reinforcements to the '+objective+'.')
 if(close&&defending)return ['charge','wedge','cavalry','Turn their riders away from the '+objective+'.']
 if(f.weather==='Fog')return secure('row','Fog hides their approach. Screen the '+objective+'.')
 if(!defending&&distance>24&&seconds<12&&crossesRough(f,u,post)){
  const wing=(f.roughX<post.x)!==!!side?'right':'left'
  return ['flank '+wing,'wedge','archers','Riders, swing '+wing+' around the rough ground.']
 }
 if(f.weather!=='Clear')return secure('row',f.weather+' slows the horses. Keep the riders together.')
 return secure('wedge',(defending?'Protect the ':push)+objective+'.')
}

export function decide(body,tasks=[]){
 const {side,seconds,groups,previous,scope,ford}=body
 const {actor,lesson,count=0}=recall(side,seconds,body.episodes)
 const own=groups.slice(side*3,side*3+3),foes=groups.slice(3-side*3,6-side*3)
 const before=previous?.slice(3-side*3,6-side*3)
 const carts=ford?.wagons.filter(w=>!['safe','captured'].includes(w[1]))||[]
 const blocked=carts.some(w=>w[3]>0)
 const exposed=carts.some(w=>w[2]<3)
 const safe=ford?.wagons.filter(w=>w[1]==='safe').length||0
 const center=[1,0,carts.at(-1)?.[0]||0]
 const riders=foes[2],bows=foes[1]
 const close=!!riders[0]&&own.some(u=>u[0]&&dist(u,riders)<27)
 const sweeping=!!riders[0]&&(Math.abs(riders[1])>24||before?.[2][0]&&Math.abs(before[2][1]-riders[1])>5)
 const pressure={}
 for(const [i,[morale,,condition,routing,engaged]] of (ford?.readiness||[]).entries()){
  if(own[i][0]&&(routing||morale<35||condition==='disordered'&&engaged))pressure[kinds[i]]=routing?'routing':morale<35?'shaken':'disordered'
 }
 const broken=Object.keys(pressure).length
 const post=ford?.post
 const field=post&&ford.field?readField(ford.field,side,seconds):null
 const calls=[]
 const defending=post&&(post.defend?!side:!!side)
 const forecast=side&&ford?counter(body):null
 const observation=forecast?.key==='flank'?forecast.wing:forecast?.key
 const learned=ford&&!broken&&!blocked&&!forecast&&(side||body.autonomous)&&
  (side||!exposed&&!close)?prepare(side,lesson,seconds):null
 const counters=[]
 let applied=false,arkCount=0
 const council=[],orders=[],trace=[],waiting=tasks.some(t=>t.condition)
 const active=tasks.filter(t=>!t.condition||({riders:close||sweeping,blocked,pressure:broken})[t.condition])
 const reports=[]
 const reactions=[]
 const ready=scope.filter(k=>own[kinds.indexOf(k)]?.[0]&&!pressure[k])
 const relief=ready.includes('cavalry')?'cavalry':ready[0]
 for(const kind of scope){
  const i=kinds.indexOf(kind),u=own[i]
  if(!u?.[0]||pressure[kind]==='routing')continue
  const infantry=i===0,archer=i===1,horse=i===2
  const gap=Math.min(170,...foes.filter(v=>v[0]).map(v=>dist(u,v)))
  const hits=previous?Math.max(0,previous[side*3+i][0]-u[0]):0
  const options={},weights={}
  const offer=(key,score,action,formation,target,distance)=>{
   if(score<1||score<=(weights[key]||0))return
   weights[key]=score
   options[key]={group:kind,action,formation,target,distance}
  }
  const shield=infantry?'wall':horse?'wedge':'loose'
  const screen=ford?'screen':'hold'
  const task=active.findLast(t=>t.unit===kind)||active.findLast(t=>!t.unit)
  const danger=pressure[kind]
  offer('wait',2,'keep')
  if(danger){
   offer('rally',danger==='disordered'&&!hits?10:7,'reform',shield)
   offer('retreat',danger==='shaken'||hits?10:6,'retreat',shield,null,5)
   offer('withdraw',hits>4?10:4,'regroup',shield)
  }else if(task){
   const {intent,left,distance}=task
   const command=(a,f,t,d)=>offer('dispatch',10,a,f,t,d)
   switch(intent){
    case 'withdraw':command('retreat',shield,null,distance);break
    case 'hold':command('hold');break
    case 'rally':command('reform',shield);break
    case 'cease':if(archer)command('cease');break
    case 'attack':command(archer&&gap<31?'fire':'charge',shield);break
    case 'counter':command(archer?'fire':horse?'charge':screen,shield,'cavalry');break
    case 'hunt':if(horse||task.unit)command(archer?'fire':'charge',shield,'archers');else command(infantry&&ford?'escort':'hold',shield);break
    case 'high':if(archer||task.unit)command(ford?'rise':'hold',shield);break
    case 'east':if(horse||task.unit)command(ford?'shallows':'flank right',shield);break
    case 'ford':command(ford?'ford':'hold',shield);break
    case 'protect':command(infantry?'hold':horse&&close?'charge':archer&&gap<10?'retreat':'hold',shield,horse&&close?'cavalry':undefined,archer&&gap<10?5:undefined);break
    case 'delay':command(infantry?screen:archer?'fire':sweeping?'charge':'flank left',shield,horse?'cavalry':'infantry');break
    case 'defensive':command(gap<7?'retreat':infantry&&ford?'escort':'hold',shield,null,gap<7?5:undefined);break
    case 'flank':if(horse||task.unit)command('flank '+(left?'left':'right'),shield,'archers');break
    case 'reinforce':command(ford?(exposed?'escort':'screen'):'regroup',shield);break
    case 'escort':command(ford?(infantry||task.unit||exposed?'escort':archer?'fire':'screen'):'hold',shield);break
   }
  }
  // A reserve can cover a broken division, even when another wing is routing.
  if(broken&&!danger&&kind===relief)offer('reinforce',9,ford?(side?'intercept':exposed||pressure.infantry?'escort':'screen'):'charge',shield)
  let fieldMove
  if(field&&!task&&!danger&&!waiting&&!(broken&&kind===relief)){
   const threatened=side?post.blue>post.red:post.red>post.blue
   fieldMove=maneuver(field,post,side,kind,u,gap,seconds,defending,threatened,close)
   offer('terrain',10,...fieldMove.slice(0,3))
   offer('guard',5,'secure',shield)
  }else if(post&&!field&&!danger){
   const threatened=side?post.blue>post.red:post.red>post.blue
   offer('guard',9,'secure',shield)
   // The Highwatch garrison contests the bridgehead until the standard is threatened.
   if(side&&defending&&infantry&&!threatened&&post.progress<1&&seconds<42)offer('fortify',10,'ford','wall')
   if(archer&&gap<32)offer('defend',10,'fire',shield,close?'cavalry':'infantry')
   if(horse&&close&&!threatened&&defending)offer('assault',10,'charge',shield,'cavalry')
  }
  if(!post&&!danger&&archer){
   offer('defend',gap<8?9:1,'retreat','loose',null,5)
   offer('guard',gap<=32?8:3,'fire','loose',close?'cavalry':'infantry')
   offer('patrol',gap>32?6:2,ford&&!side?'rise':'advance','loose',null,10)
  }
  if(!post&&!danger&&ford){
   if(side){
    offer('raid',infantry?8:horse?(exposed||blocked||dist(u,center)<28?9:6):exposed?7:2,'intercept',shield)
    if(horse){
     offer('patrol',!exposed&&u[2]<-6&&u[1]>19?8:2,'shallows','wedge')
     offer('pursue',bows[0]&&dist(bows,u)<18?10:3,'charge','wedge','archers')
    }
    if(!archer&&close&&dist(u,center)<20)offer('assault',9,'charge',shield,'cavalry')
   }else{
    offer('guard',infantry?9:exposed&&(!own[0][0]||pressure.infantry)?9:2,'escort',shield)
    if(horse){
     offer('patrol',blocked||sweeping||close?3:7,'screen','wedge')
     offer('assault',blocked||close?9:2,'charge','wedge',close?'cavalry':'infantry')
     offer('fortify',sweeping&&!close?9:3,'ford','row')
    }
   }
  }else if(!post&&!danger&&!archer){
   offer('fight',gap<19||seconds>18?9:4,'charge',shield,close?'cavalry':horse?'archers':'infantry')
   offer('patrol',horse?8:6,horse?(side?'flank left':'flank right'):'advance',shield,null,10)
  }
  // Readiness and immediate self-defence come before a predicted maneuver.
  const response=forecast?.moves[kind]
  if(response&&!danger&&!(field&&archer&&gap>field.range)&&!(archer&&gap<8)&&!(broken&&kind===relief)){
   offer('pressure',10,...response)
   for(const k in weights)if(k!=='pressure')weights[k]=Math.min(7,weights[k])
  }
  const memoryMove=learned?.moves[kind]
  if(memoryMove&&!danger&&!task&&gap>14&&(!field||!field.coming&&!field.opposition&&!field.joined&&field.weather==='Clear'&&!field.river&&post.progress===0)){
   if(post&&['escort','intercept','ford','screen','rise',...(field?['shallows']:[])].includes(memoryMove[0]))offer('recall',10,'secure',shield)
   else offer('recall',10,...memoryMove)
   for(const k in weights)if(k!=='recall')weights[k]=Math.min(7,weights[k])
  }
  // The model proposes a posture. AMP still arbitrates each formation.
  if(body.posture&&!danger&&!waiting&&!task&&!broken&&!weights.pressure&&!archer){
   let move
   if(body.posture==='guard'&&horse&&gap>14)move=['hold','row']
   if(body.posture==='guard'&&infantry)move=[post?'secure':side?'intercept':'escort','wall']
   if(body.posture==='press'&&gap>=50&&post)move=['secure',shield]
   if(body.posture==='press'&&gap<50)move=['charge',shield,kinds[foes.findIndex(v=>v[0]&&dist(u,v)===gap)]]
   if(body.posture==='turn'&&horse&&gap>14&&!close)move=[side?'flank left':'flank right','wedge',bows[0]?'archers':'infantry']
   if(move){
    offer('patrol',10,...move)
    for(const k in weights)if(k!=='patrol')weights[k]=Math.min(7,weights[k])
   }
  }
  // An understood player directive outranks ordinary personality preferences.
  if(weights.dispatch)for(const k in weights)if(k!=='dispatch')weights[k]=Math.min(4,weights[k])
  const facts={margin:0,utility:0,division:i,alive:u[0],range:Math.round(gap),losses:hits,
   contact:close,flank:!!sweeping,blocked,unguarded:exposed,safe,broken,
   morale:ford?.readiness[i][0]??70,cohesion:ford?.readiness[i][1]??100,
   enemyFoot:foes[0][0],enemyBows:bows[0],enemyHorse:riders[0],mission:!!task}
  // The host estimates effects. ARK supplies observed facts and MYNDSET
  // projects this captain's identity before POE ranks the legal actions.
  if(field)Object.assign(facts,{rangeLimit:field.range,river:field.river,rough:crossesRough(field,u,post),reservesComing:field.coming,enemyReserves:field.opposition,freshTroops:field.joined,defending})
  if(lesson)Object.assign(facts,{priorBattles:count,priorUses:lesson.count,priorWins:lesson.wins})
  const decision=AMPBridge.plan(actor,{sense:facts,deltas:weights},weights,weights,++serial)
  const key=decision.engine.recommended_action_id
  arkCount=decision.engine.request.context.facts.memory_count||0
  if(key==='recall')applied=true
  if(key==='terrain')calls.push({kind,text:fieldMove[3]})
  const proposal=options[key]
  if(!proposal)throw Error('No approved maneuver')
  trace.push([kind,key,decision.engine.request.context.scope.revision,decision.engine.alternatives.length])
  let {action,formation,target,distance}=proposal
  if(post&&['escort','screen','intercept'].includes(action))action='secure'
  if(body.posture)council.push(kind+' '+action+' ('+(key==='patrol'&&weights.patrol===10?'plan':key)+')')
  if(key==='pressure'){
   const move=({charge:'charge their '+target,intercept:'hit the convoy',ford:'block the crossing',shallows:'cut them off in the shallows',hold:'brace for the wall',fire:'focus on their '+target})[action]
   counters.push(kind+' '+move)
  }
  if(key==='dispatch')reports.push(intentNames[task.intent])
  if(key==='reinforce')reactions.push('Send '+kind+' to cover broken ranks')
  if(action==='keep')continue
  const o={group:kind}
  const sameTarget=!target||target===u[6]
  const same=action===u[3]&&sameTarget||action==='fire'&&u[5]&&sameTarget
  const once=body.review&&key==='dispatch'&&u[3]==='charge'&&action.startsWith('flank')
  const marchAgain=action==='advance'&&same&&previous&&dist(u,previous[side*3+i])<2
  if(!once&&(!body.review||!same||marchAgain)){
   o.action=action
   if(target&&['charge','fire','flank left','flank right'].includes(action))o.target=target
   if(distance&&['advance','retreat'].includes(action))o.distance=distance
  }
  if(formation&&u[4]!==formation)o.formation=formation
  if(o.action||o.formation)orders.push(o)
 }
 const prediction=counters.length?{key:forecast.key,signal:forecast.signal,orders:counters.join(', ')}:null
 const reply=post&&!prediction?(applied?(side?'I remember their ':'I remember our ')+lesson.label+'. '+(side&&lesson.tag==='secure'?'Focus on infantry. ':''):'')+(reports.join(' · ')||(broken?'Reform around the ':post.race?'Control the ':defending?'Defend the ':'Take the ')+post.name):applied?learned.signal:prediction?'Counter · '+prediction.orders:[...new Set([...reports,...reactions])].join(' · ')||
  (waiting&&!active.length?'Watching for your signal':broken?'Regroup under pressure':
  side?(ford?exposed?'Exploit the unguarded wagons':blocked?'Keep the road blocked':'Cut off the convoy':'Press the weakest flank'):
  close?'Counter their riders':sweeping?'Watch their cavalry sweep':ford?(blocked?'Clear the road':'Bring the wagons home'):'Cover the bowmen')
 const fieldCall=field&&!prediction&&!broken&&!reports.length&&calls.length?
  (calls.find(c=>/reserves|reinforce|rough ground|reinforcements|Fresh troops/.test(c.text))||
   calls.find(c=>c.text.includes(field.weather))||calls[0]).text:''
 return {side,council:body.posture?council:null,reply,fieldCall,orders,pressure,trace,prediction,observation,arkCount,remembered:count,learned:applied?lesson.tag:null}
}
