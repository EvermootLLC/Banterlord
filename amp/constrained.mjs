// Compile the speaker's evidence and grammar into a token trie. The local
// model samples the next token only along valid paths. Reject other output.
export async function groundedReply(generate,chat,data){
 const {parts}=data.ground
 let strings=['']
 for(const options of parts)strings=strings.flatMap(prefix=>options.map(s=>(prefix+' '+s).trim()))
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
 return line
}
