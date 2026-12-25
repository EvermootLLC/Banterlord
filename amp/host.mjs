// Browser host bindings for two isolated ARK worlds. Each officer receives
// only their own observations, history and mission. No save access or network.
export const wildObservers=()=>[], childrenOf=()=>[],observerReports=()=>[]
export const siteInfo=()=>({i:s.slot,name:'Alder Ford'})
export function randomStream(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const roles=['Elian','Veska']
function world(side){
 const leader={id:side+1,name:roles[side],role:'Captain',trait:side?'Resolute':'Protective',character:true,profile:{values:{}},memory:[]}
 return {slot:side,t:0,title:side?'Iron Pact':'Vanguard',world:{seed:171,name:'Alder Ford',towns:[]},
  folk:[leader],stock:{},enemies:[],amp:{events:[]}}
}
const worlds=[world(0),world(1)]
export let s=worlds[0]
export function observe(side,seconds,signature='[]'){
 if(worlds[side].journal!==signature){worlds[side]=world(side);worlds[side].journal=signature}
 s=worlds[side]
 s.t=Math.max(s.t,Math.round(seconds*5))
 return s.folk[0]
}
export function disposition(a,values){
 if(a.companion)return {...a.profile.values,'values.core_values':[a.companion.altruism>=50?'Care':'Prosperity',a.companion.dutifulness>=50?'Duty':'Independence'],'values.primary_motivations':[a.learnedGoal]}
 const bold=a.id===2
 const out={'values.core_values':bold?['Initiative','Victory']:['Protection','Duty'],
  'values.primary_motivations':[bold?'Cut off the caravan':'Bring the wagons home',...(a.learnedGoal?[a.learnedGoal]:[])]}
 for(const key in values){
  if(key.endsWith('.assertiveness'))out[key]=bold?92:47
  if(key.endsWith('.altruism'))out[key]=bold?39:95
  if(key.endsWith('.dutifulness'))out[key]=bold?61:96
 }
 return out
}
export const isStrategic=()=>true
export function motive(a,key){
 return (a.id===2?['assault','raid','pursue','pressure']:['defend','guard','reinforce','rally']).includes(key)?4:1
}
export function strategicRules(request,weights){
 for(const rule of request.rules){
  rule.effects.push({key:'utility',op:'set',value:weights[rule.action_id]})
 }
 request.objectives=[{id:'act',weight:2,desired:[{key:'finished',value:true,op:'eq'}]},
   ...Array.from({length:10},(_,i)=>({id:'gain-'+i,weight:1,desired:[{key:'utility',op:'gte',value:i+1}]}))]
 request.bounds.max_depth=1
}

