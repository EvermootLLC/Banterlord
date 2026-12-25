import {counter} from './counter.mjs'
import {AMPBridge} from './runtime.mjs'
import {recall,prepare} from './experience.mjs'
import {kinds} from './missions.mjs'

let serial=0
const intentNames={escort:'Protect the caravan',delay:'Buy time for the column',defensive:'Preserve our strength',counter:'Stop their riders',flank:'Turn their flank',hunt:'Silence their bows',protect:'Shield our archers',attack:'Press the attack',withdraw:'Break contact',hold:'Hold position',reinforce:'Cover the broken line',ford:'Secure the crossing',rally:'Reform the ranks',high:'Take the high ground',east:'Cross the eastern shallows',cease:'Hold fire'}
const dist=(a,b)=>Math.hypot(a[1]-b[1],a[2]-b[2])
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
 const defending=post&&(post.defend?!side:!!side)
 const forecast=side&&ford?counter(body):null
 const observation=forecast?.key==='flank'?forecast.wing:forecast?.key
 const learned=ford&&!broken&&!blocked&&!forecast&&(side||body.autonomous)&&
  (side||!exposed&&!close)?prepare(side,lesson,seconds):null
 const counters=[]
 let applied=false,arkCount=0
 const orders=[],trace=[],waiting=tasks.some(t=>t.condition)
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
  if(post&&!danger){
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
  if(response&&!danger&&!(archer&&gap<8)&&!(broken&&kind===relief)){
   offer('pressure',10,...response)
   for(const k in weights)if(k!=='pressure')weights[k]=Math.min(7,weights[k])
  }
  const memoryMove=learned?.moves[kind]
  if(memoryMove&&!danger&&!task&&gap>14){
   if(post&&['escort','intercept','ford','screen','rise'].includes(memoryMove[0]))offer('recall',10,'secure',shield)
   else offer('recall',10,...memoryMove)
   for(const k in weights)if(k!=='recall')weights[k]=Math.min(7,weights[k])
  }
  // An understood player directive outranks ordinary personality preferences.
  if(weights.dispatch)for(const k in weights)if(k!=='dispatch')weights[k]=Math.min(4,weights[k])
  const facts={margin:0,utility:0,division:i,alive:u[0],range:Math.round(gap),losses:hits,
   contact:close,flank:!!sweeping,blocked,unguarded:exposed,safe,broken,
   morale:ford?.readiness[i][0]??70,cohesion:ford?.readiness[i][1]??100,
   enemyFoot:foes[0][0],enemyBows:bows[0],enemyHorse:riders[0],mission:!!task}
  // The host estimates effects. ARK supplies observed facts and MYNDSET
  // projects this captain's identity before POE ranks the legal actions.
  if(lesson)Object.assign(facts,{priorBattles:count,priorUses:lesson.count,priorWins:lesson.wins})
  const decision=AMPBridge.plan(actor,{sense:facts,deltas:weights},weights,weights,++serial)
  const key=decision.engine.recommended_action_id
  arkCount=decision.engine.request.context.facts.memory_count||0
  if(key==='recall')applied=true
  const proposal=options[key]
  if(!proposal)throw Error('No approved maneuver')
  trace.push([kind,key,decision.engine.request.context.scope.revision,decision.engine.alternatives.length])
  let {action,formation,target,distance}=proposal
  if(post&&['escort','screen','intercept'].includes(action))action='secure'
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
 const reply=post&&!prediction?(applied?(side?'I remember their ':'I remember our ')+lesson.label+'. '+(side&&lesson.tag==='secure'?'Focus on infantry. ':''):'')+(reports.join(' · ')||(broken?'Reform around the ':defending?'Defend the ':'Take the ')+post.name):applied?learned.signal:prediction?'Counter · '+prediction.orders:[...new Set([...reports,...reactions])].join(' · ')||
  (waiting&&!active.length?'Watching for your signal':broken?'Regroup under pressure':
  side?(ford?exposed?'Exploit the unguarded wagons':blocked?'Keep the road blocked':'Cut off the convoy':'Press the weakest flank'):
  close?'Counter their riders':sweeping?'Watch their cavalry sweep':ford?(blocked?'Clear the road':'Bring the wagons home'):'Cover the bowmen')
 return {side,reply,orders,pressure,trace,prediction,observation,arkCount,remembered:count,learned:applied?lesson.tag:null}
}
