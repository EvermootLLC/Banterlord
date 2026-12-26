// Only public model assets are requested. Conversation text stays in this worker.
let model,Streamer
async function load(){
 const {pipeline,env,TextStreamer}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js')
 Streamer=TextStreamer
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
  if(data.council){
   const ids=data.codes.map(k=>generate.tokenizer.encode(k,{add_special_tokens:false})[0])
   const restrict=(_,scores)=>{
    const values=ids.map(i=>scores.data[i])
    scores.data.fill(-Infinity)
    ids.forEach((id,j)=>scores.data[id]=values[j])
    return scores
   }
   const result=await generate([{role:'system',content:data.role},{role:'user',content:data.text}],{max_new_tokens:1,do_sample:false,logits_processor:[restrict],return_full_text:false})
   const answer=result[0].generated_text
   const choice=data.codes.indexOf((typeof answer==='string'?answer:answer.at(-1).content).trim())
   if(choice<0)throw Error('Invalid choice')
   self.postMessage({choice})
   return
  }
  if(!data.text){self.postMessage({ready:true});return}
  self.postMessage({status:'Composing reply…'})
  const chat=[{role:'system',content:'You are a character in medieval Greybank. '+data.context+' Speak as I. Give only your answer in at most two short sentences. No narration or labels.'}]
  if(data.aldren)chat[0].content="You are General Aldren, a witty medieval drillmaster. Speak to your commander in first person. Answer directly in two short sentences with a ridiculous battlefield joke. You once knighted a turnip. Remember names and promises. "+data.context
  const tactics=data.aldren&&data.advice
  if(tactics)chat[0].content='You are General Aldren, a medieval instructor. Explain the field report to your commander. Give a concrete military maneuver and its reason in two short sentences. Be witty. '+data.context
  const title=tactics&&(tactics.startsWith('In my ledger')||['rescue','space','wall','escort','balance','bows','horse','shields'].includes(data.intent))
  const recent=title?[]:tactics?data.chat.filter(t=>t.advice).slice(-1):data.chat.slice(data.aldren?-4:-2)
  if(data.aldren&&!tactics&&data.chat.length>4){
   const words=new Set(data.text.toLowerCase().match(/[a-z]{4,}/g))
   const score=t=>t.text.toLowerCase().split(/[^a-z]+/).filter(w=>words.has(w)).length
   const match=data.chat.slice(0,-4).sort((a,b)=>score(b)-score(a))[0]
   if(score(match))recent.unshift(match)
  }
  for(const turn of recent)chat.push({role:'user',content:turn.text},{role:'assistant',content:turn.reply})
  const task=!data.aldren&&!data.camp?' Answer directly in character, in first person.':data.aldren&&data.advice?' Answer using this field report: '+data.advice:''
  chat.push({role:'user',content:data.text+task})
  if(title){
   chat[0].content='Invent a comical medieval nickname in 3 to 5 words. Return only the nickname, without explanation.'
   chat[1].content='Give a funny name to this '+(tactics.startsWith('In my ledger')?'character':'military maneuver')+': '+tactics
  }
  if(data.camp){
   chat[0].content=data.context
   chat[chat.length-1].content=data.text
  }
  if(data.camp&&data.ground){
   const {groundedReply}=await import('./constrained.mjs?v=2')
   const reply=await groundedReply(generate,chat,data)
   self.postMessage({reply});return
  }
  const options=title?{max_new_tokens:14,do_sample:true,temperature:0.8}:data.aldren||data.camp?{max_new_tokens:data.camp?44:60,do_sample:true,temperature:data.camp?data.temperature:tactics?0.34:0.67,top_p:0.9,
   streamer:new Streamer(generate.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:chunk=>self.postMessage({chunk})})
  }:{max_new_tokens:58,do_sample:false}
  const prompt=data.camp&&data.prefix?generate.tokenizer.apply_chat_template(chat,{tokenize:false,add_generation_prompt:true})+data.prefix.trimEnd():chat
  const out=await generate(prompt,{...options,repetition_penalty:1.14,return_full_text:false})
  const answer=out[0].generated_text
  let reply=(typeof answer==='string'?answer:answer.at(-1).content).trim()
  if(data.camp){
   const line=reply.split('\n').find(part=>/[a-z]{2,}/i.test(part))
   if(!line)throw Error('No spoken reply')
   const spoken=line.replace(/^[A-Za-z]{2,18}:\s*/,'').trim()
   const first=spoken.match(/^.{10,}?[.!?](?:[”"])?(?=\s|$)/)?.[0]
   reply=data.prefix+(first&&!first.endsWith('...')?first:spoken)
  }
  if(title){
   const name=reply.split(/[.!?\n:]/)[0].replace(/[^\p{L} '\-]/gu,'').trim()
   const valid=name.length>2&&name.split(/\s+/).length<=7&&!/\b(charge|attack|march|advance|retreat|send|move|push|forward|order)\b/i.test(name)
   self.postMessage({reply:valid?'The bards shall call it “'+name+'”!':'My scribe is already drawing a very unflattering illustration.'})
   return
  }
  if(!reply)throw Error('Empty reply')
  const end=Math.max(reply.lastIndexOf('.'),reply.lastIndexOf('!'),reply.lastIndexOf('?'))
  self.postMessage({reply:end>18?reply.slice(0,end+1):reply})
 }catch(err){model=null;self.postMessage({error:String(err.message).slice(0,240)})}
}
