import {decide} from './strategy.mjs?phase=6'
import {interpretMission} from './missions.mjs'
let model=null,seq=0
const cache=new Map(),pending=new Map()
function offline(){
 for(const resolve of pending.values())resolve([])
 pending.clear()
 model?.terminate()
 model=null
 self.postMessage({status:'unavailable'})
}
function rank([text,...labels]){
 if(!model){
  self.postMessage({status:'loading'})
  model=new Worker(new URL('./semantic.mjs',import.meta.url),{type:'module'})
  model.onerror=offline
  model.onmessage=({data})=>{
   if(data.status==='unavailable'||data.error){offline();return}
   if(data.status)self.postMessage({status:data.status})
   pending.get(data.id)?.(data.scores||[])
  }
 }
 return new Promise(resolve=>{
  const id=++seq
  const timer=setTimeout(()=>{pending.delete(id);resolve([])},30000)
  pending.set(id,result=>{clearTimeout(timer);pending.delete(id);resolve(result)})
  model.postMessage({id,text,labels})
 })
}
self.onmessage=async({data:{id,body}})=>{
 try{
  if(body.mediate){
   const {settlement,campVoices}=await import('./people.mjs?phase=13')
   if(body.mediate.speakers){self.postMessage({id,value:campVoices(body.mediate)});return}
   self.postMessage({id,value:await settlement(body.mediate,rank)})
   return
  }
  if(body.fieldmate){
   const {combatPlan}=await import('./people.mjs?phase=10')
   self.postMessage({id,value:await combatPlan(body.fieldmate,rank)})
   return
  }
  if(body.drill){
   const {coach}=await import('./aldren.mjs?v=2')
   self.postMessage({id,value:coach(body.drill)})
   return
  }
  if(body.character){
   const {decide}=await import('./people.mjs?phase=10')
   self.postMessage({id,value:decide(body)})
   return
  }
  if(body.world){
   const {council}=await import('./council.mjs?phase=5')
   const value=await council(body,rank)
   if(!body.text&&!body.negotiate&&body.attack==null&&body.w.people?.some(a=>a?.hired)){
    const {companyPlan}=await import('./people.mjs?phase=10')
    value.company=companyPlan(body.w)
   }
   self.postMessage({id,value})
   return
  }
  let tasks=[]
  if(!body.side&&!body.autonomous){
   const text=body.mission
   if(!cache.has(text)){
    const parsed=await interpretMission(text,rank)
    if(!parsed.length||parsed.some(t=>t.unit&&!body.scope.includes(t.unit))){
     self.postMessage({id,value:{side:0,orders:[],clarify:true,reply:'Which troops and objective? Try “Buy time for the convoy” or “Protect our bowmen”.'}})
     return
    }
    if(cache.size>=24)cache.delete(cache.keys().next().value)
    cache.set(text,parsed)
   }
   tasks=cache.get(text)
  }
  const value=decide(body,tasks)
  self.postMessage({id,value})
 }catch(e){
  self.postMessage({id,error:String(e.message).slice(0,150)})
 }
}
self.postMessage({status:'active'})
