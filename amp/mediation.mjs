const meanings={
 listen:'Let me hear both sides. Explain why you are upset.',
 apologize:'I was wrong. Please forgive me for my decision.',
 unite:'You both deserve recognition. Make peace and work together.',
 stay:'I value you and need you to stay in our company.',
 discipline:'Enough arguing. Obey your orders and respect my authority.'
}
export function direct(text,names){
 const t=text.trim().toLowerCase().replaceAll('’',"'")
 if(/\b(not|never|don't|won't|can't|didn't|unless|if)\b/.test(t)&&!/don't (leave|go|quit|walk away)/.test(t))return 'clarify'
 if(/sorry|forgiv|apologi|my fault|my mistake|i was wrong|i owe you|i regret/.test(t))return 'apologize'
 if(/both.*(credit|praise|honou?r|deserve|worthy|equal|brave|earned|matter)|share.*(credit|honou?r|glory)|make peace|reconcile|work together|bury the|shake hands|all.*(earned|deserve)|mend fences|same side|call a truce/.test(t))return 'unite'
 if(/please stay|stay with|don't (leave|go|quit|walk away)|need you|value you|stand by me/.test(t))return 'stay'
 if(/^(why|what|how|who|when|tell|explain|speak)|hear|listen|your side|your story|\?$/.test(t))return 'listen'
 if(/agree with|side with|i back|i stand (with|by)|is right|was right|deserves? (the )?(credit|praise|honou?r)|i support/.test(t)){
  const selected=names.map((n,i)=>new RegExp('\\b'+n.toLowerCase()+'\\b').test(t)?i:-1).filter(i=>i>=0)
  return selected.length===1?'side'+selected[0]:'clarify'
 }
 if(/obey|enough|fall in|stop arguing|silence|shut up|my orders|know your place/.test(t))return 'discipline'
 if(t.length<10||/\b(gold|pay|dismiss|fire|execute|banish|release)\b/.test(t))return 'clarify'
}
export async function interpretMediation(text,names,rank){
 const literal=direct(text,names)
 if(literal)return literal
 const scores=await rank([text,...Object.values(meanings)])
 const best=Math.max(...scores),i=scores.indexOf(best)
 return best>.39&&scores.every((v,j)=>j===i||best-v>.055)?Object.keys(meanings)[i]:'clarify'
}
