// Dedicated encoder worker. Only request same-origin assets from this release.
import {pipeline,env} from './transformers.min.js'
const root=new URL('./',import.meta.url).href
env.allowRemoteModels=false
env.localModelPath=root
env.useBrowserCache=typeof caches!=='undefined'
env.backends.onnx.wasm.numThreads=1
env.backends.onnx.wasm.wasmPaths=root
const vectors=new Map()
const model=pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{quantized:true})
async function encode(texts){
 const encoder=await model
 const all=[]
 for(let i=0;i<texts.length;i+=8){
  const batch=texts.slice(i,i+8)
  const out=await encoder(batch,{pooling:'mean',normalize:true})
  all.push(...out.tolist())
  out.dispose?.()
 }
 return all
}
model.then(()=>self.postMessage({status:'ready'})).catch(()=>self.postMessage({status:'unavailable'}))
self.onmessage=async({data:{id,text,labels}})=>{
 try{
  const missing=labels.filter(s=>!vectors.has(s))
  const [query,...newVectors]=await encode([text,...missing])
  missing.forEach((k,i)=>vectors.set(k,newVectors[i]))
  const scores=labels.map(row=>vectors.get(row).reduce((sum,x,i)=>sum+x*query[i],0))
  self.postMessage({id,scores})
 }catch{self.postMessage({id,error:true})}
}
