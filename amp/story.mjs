// Only public model assets are requested. Conversation text stays in this worker.
let model
async function load(){
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js')
 env.allowLocalModels=false
 env.backends.onnx.wasm.numThreads=1
 env.useBrowserCache=true
 return pipeline('text-generation','HuggingFaceTB/SmolLM2-360M-Instruct',{
  revision:'a10cc1512eabd3dde888204e902eca88bddb4951',device:'wasm',dtype:'q8',
  progress_callback:e=>{if(e.status==='progress'&&e.file.endsWith('.onnx'))self.postMessage({status:'Downloading model · '+Math.floor(e.loaded/1e6)+' MB'})}
 })
}
self.onmessage=async({data})=>{
 try{
  const generate=await(model??=load())
  if(!data.text){self.postMessage({ready:true});return}
  self.postMessage({status:'Composing reply…'})
  const chat=[{role:'system',content:'You are a character in medieval Greybank. '+data.context+' Stay in character. Reply directly in one or two short sentences. Do not invent transactions.'}]
  for(const turn of data.chat.slice(-2))chat.push({role:'user',content:turn.text},{role:'assistant',content:turn.reply})
  chat.push({role:'user',content:data.text})
  const out=await generate(chat,{max_new_tokens:58,do_sample:false,repetition_penalty:1.14,return_full_text:false})
  const answer=out[0].generated_text
  const reply=(typeof answer==='string'?answer:answer.at(-1).content).trim()
  if(!reply)throw Error('Empty reply')
  const end=Math.max(reply.lastIndexOf('.'),reply.lastIndexOf('!'),reply.lastIndexOf('?'))
  self.postMessage({reply:end>18?reply.slice(0,end+1):reply})
 }catch(err){model=null;self.postMessage({error:String(err.message).slice(0,240)})}
}
