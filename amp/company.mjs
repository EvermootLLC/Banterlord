// Stable Greybank resident IDs. Facets use MYNDSET identity v0.3 scores.
export const facets=[
 ['warmth','extraversion','Warmth','Reserved','Affectionate'],
 ['assertiveness','extraversion','Assertiveness','Tentative','Commanding'],
 ['altruism','agreeableness','Altruism','Profit first','People first'],
 ['dutifulness','conscientiousness','Duty','Independent','Obedient'],
 ['deliberation','conscientiousness','Deliberation','Impulsive','Methodical'],
 ['fantasy','openness','Imagination','Literal','Poetic']
]
export const roles={
 3:['trade',65,[54,76,22,65,89,28],'Never pay a toll twice. Especially to the same goat.'],
 4:['rally',40,[92,33,97,81,72,65],'The wounded deserve a seat by the fire.'],
 5:['scout',45,[58,70,55,52,26,74],'The crows know every shortcut. I know a few more.'],
 6:['rally',75,[28,92,44,36,80,72],'A crown is heavy. A name weighs more.'],
 7:['forage',55,[49,60,74,95,67,18],'Give me a broken axle and a decent hammer.'],
 8:['trade',50,[16,41,31,24,92,49],'A whisper travels lighter than a purse.'],
 9:['scout',60,[36,88,39,75,32,15],'I sleep in my boots. It saves time when we lose.']
}
export const jobs={auto:'Use judgment',scout:'Scout the road',rally:'Rally troops',forage:'Gather supplies',trade:'Work for coin'}
export function mind(a,i){
 return Object.fromEntries(facets.map(([k],j)=>[k,Number.isFinite(a.mind?.[k])?Math.round(Math.min(100,Math.max(0,a.mind[k]))):roles[i][2][j]]))
}
export function signals(m){
 return Object.fromEntries(facets.map(([k,domain])=>['personality.big_five.'+domain+'.facets.'+k,m[k]]))
}
export function voice(m){
 return facets.map(([k,,label,low,high])=>m[k]<40?low:m[k]>60?high:'Moderate '+label.toLowerCase()).join(', ')
}
export function speak(a,i,line){
 const m=mind(a,i)
 const address=m.warmth>65?'My friend, ':m.warmth<35?'Commander, ':''
 const opening=m.assertiveness>65?'Hear me. ':m.assertiveness<35?'If I may, ':''
 const prefix=address+(address&&opening?opening[0].toLowerCase()+opening.slice(1):opening)
 return prefix+(prefix.endsWith(', ')&&!/^I\b/.test(line)?line.charAt(0).toLowerCase()+line.slice(1):line)+(m.fantasy>65?' '+roles[i][3]:'')
}
export function evaluate(a,i,p){
 const m=mind(a,i),order=a.duty||'auto'
 const available={trade:true,rally:p.morale<100,forage:p.supplies<20,scout:p.target!=null}
 const scores={trade:100-m.altruism+(p.gold<50?30:0),rally:(m.warmth+m.altruism)/2+(100-p.morale)*.7,
  forage:(m.deliberation+m.altruism)/2+(20-p.supplies)*3,scout:(m.assertiveness+100-m.deliberation+m.fantasy)/3+24}
 scores[roles[i][0]]+=36
 const obey=m.dutifulness+authority(a)/3>=55
 const eligible=Object.keys(scores).filter(k=>available[k])
 if(obey&&available[order])scores[order]+=250
 const best=eligible.sort((x,y)=>scores[y]-scores[x])[0]
 const weights=Object.fromEntries(eligible.map(k=>[k,k===best?10:Math.max(1,7-Math.floor((scores[best]-scores[k])/12))]))
 const reason=order!=='auto'&&!available[order]?'No work on that duty':order!=='auto'&&order!==best?'Chose independently':order===best?'Following orders':best===roles[i][0]?'Specialty':'Company needs'
 return {best,weights,reason,forced:obey&&available[order]}
}
export const members=w=>Object.keys(roles).map(Number).filter(i=>w.people?.[i]?.hired)
export function enlist(w,i){
 const a=w.people?.[i],p=w.player,g=w.sites[1]
 if(!roles[i]||!a||w.encounter)return false
 if(!a.hired){
  if(p.x!==g.x||p.y!==g.y||p.owner!==g.owner||p.gold<roles[i][1]||members(w).length>=3)return false
  p.gold-=roles[i][1]
  a.gold=(a.gold||0)+roles[i][1]
 }
 a.hired=!a.hired;a.duty='auto';a.report=''
 a.history.unshift('Day '+w.day+(a.hired?' · Joined your company.':' · Returned to Greybank.'))
 a.history.length=Math.min(10,a.history.length)
 return true
}
export function serve(w,plans={}){
 const p=w.player
 let speed=0
 for(const i of members(w)){
  const a=w.people[i],{best,weights,reason,forced}=evaluate(a,i,p)
  const job=!forced&&Object.hasOwn(weights,plans[i])?plans[i]:best
  const n=roles[i][0]===job?2:1
  let result
  if(job==='scout'){speed+=.3*n;result='+'+(.3*n).toFixed(1)+' travel speed'}
  if(job==='trade'){p.gold+=n*2;result='+'+n*2+' gold'}
  if(job==='rally'){const gain=Math.min(100-p.morale,n+1);p.morale+=gain;result='+'+gain+' morale'}
  if(job==='forage'){const gain=Math.min(20-p.supplies,n);p.supplies+=gain;result='+'+gain+' supplies'}
  a.report='Day '+w.day+' · '+jobs[job]+' · '+result+' · '+(job===best?reason:'Independent decision')
  a.history.unshift(a.report);a.history.length=Math.min(a.history.length,10)
 }
 return speed
}

// Existing realms start from the trust earned in Greybank.
export function loyalty(a){return a.loyalty??Math.round(30+a.trust*.4)}
export function authority(a){return Math.max(0,Math.min(100,a.trust+(loyalty(a)-50)*1.6))}
export function bond(a,id){return a.bonds?.[id]?.value??a.ties?.find(t=>t.id===id)?.bond??50}
export const standing=n=>n>=75?'Devoted':n>=60?'Loyal':n>=40?'Steady':n>=25?'Wavering':'Disaffected'
export const feeling=n=>n>=75?'Sworn friend':n>=60?'Friend':n<=30?'Rival':n<=42?'Strained':'Comrade'
