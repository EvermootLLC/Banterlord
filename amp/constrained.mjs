// Compile the speaker's evidence and grammar into a token trie. The local
// model samples the next token only along valid paths. Reject other output.
export async function groundedReply(generate,chat,data){
 const {parts}=data.ground
 let strings=['']
 for(const options of parts)strings=strings.flatMap(prefix=>options.map(s=>(prefix+' '+s).trim()))
 const novel=strings.filter(line=>!data.ground.avoid?.includes(line.toLowerCase()))
 if(novel.length)strings=novel
 const root=new Map(),tokenizer=generate.tokenizer
 let max=0
 for(const line of strings){
  const tokens=tokenizer.encode(line,{add_special_tokens:false})
  max=Math.max(max,tokens.length)
  let node=root
  for(const id of [...tokens,tokenizer.eos_token_id]){
   if(!node.has(id))node.set(id,new Map())
   node=node.get(id)
  }
 }
 let node=root,first=true
 const restrict=(ids,scores)=>{
  if(!first)node=node.get(Number(ids[0].at(-1)))
  first=false
  if(!node?.size)throw Error('Camp grammar mismatch')
  const values=Array.from(node.keys(),i=>[i,scores.data[i]])
  scores.data.fill(-Infinity)
  for(const [i,v] of values)scores.data[i]=v
  return scores
 }
 const out=await generate(chat,{max_new_tokens:max+1,do_sample:true,temperature:1.05,top_k:30,logits_processor:[restrict],return_full_text:false})
 const answer=out[0].generated_text
 const line=(typeof answer==='string'?answer:answer.at(-1).content).trim()
 if(!strings.includes(line))throw Error('Unverified camp statement')
 const proposal=await suggestion(generate,chat,data)
 if(proposal){
  const tail=parts.at(-1).find(s=>line.endsWith(s))
  if(tail)return line.slice(0,-tail.length)+proposal
 }
 return line
}

// Free generation is limited to suggestions. Keep the attested clause intact.
// Accept one prospective verb phrase with a topic-specific vocabulary.
const vocabulary={
 Take:'send scout scouts post ride wait hold keep guard cover stay bring take watch check protect signal prepare reserve reserves close flank flanks line together shields back ground wounded safe high first ahead for before battle march slow advance',
 Seize:'press take attack charge advance ride strike move lead drive push seize give keep hit surprise force first now quickly fast together initiative flank flanks fight forward hard ground enemy dawn battle horses',
 Enjoy:'share raise eat serve cook pass bring give take toast break together bread stew meal fire soup bowl bowls cup ale pot supper hearth friend table',
 Share:'share split divide raise give take toast sing write honor name cheer thank praise all each every everyone both together company credit glory praise song verse names hand hands ranks voices troop troops',
 Choose:'choose pick honor name praise give cheer sing raise toast vote reward boldest bravest best one single name hero voice song verse risk crown wreath glory praise company'
}
async function suggestion(generate,chat,data){
 const goal=data.ground.proposal
 if(!goal)return
 const prompt=generate.tokenizer.apply_chat_template([...chat.slice(0,-1),{role:'user',content:chat.at(-1).content+' Suggest how to do this: '+goal+'. One brief proposal, at most ten words.'}],{tokenize:false,add_generation_prompt:true})+'Let’s'
 const out=await generate(prompt,{max_new_tokens:14,do_sample:true,temperature:.86,top_p:.92,return_full_text:false})
 const phrase=out[0].generated_text.trim().split(/[.!?\n]/)[0].trim()
 const words=phrase.split(/\s+/)
 const allowed=new Set((vocabulary[goal.split(' ')[0]]+' the a an and with of to our us it this in on at by from for out up one').split(' '))
 if(words.length<2||words.length>10||!words.every(w=>allowed.has(w))||! /^(send|scout|post|ride|wait|hold|keep|guard|cover|stay|bring|take|watch|check|protect|signal|prepare|press|attack|charge|advance|strike|move|lead|drive|push|seize|give|hit|share|split|divide|raise|eat|serve|cook|pass|toast|break|sing|write|honor|name|cheer|thank|praise|choose|pick|vote|reward)$/.test(words[0]))return
 if(data.ground.avoid.includes(phrase)||new Set(words).size!==words.length)return
 return 'Let’s '+phrase+'.'
}
