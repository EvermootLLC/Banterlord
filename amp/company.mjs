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
 if(a.hired)endVow(w,i,'released')
 a.hired=!a.hired;a.duty='auto';a.report=''
 a.history.unshift('Day '+w.day+(a.hired?' · Joined your company.':' · Returned to Greybank.'))
 a.history.length=Math.min(10,a.history.length)
 return true
}
export function serve(w,plans={}){
 const p=w.player
 let speed=0
 const due=i=>w.people[i].vow?.state==='active'?w.people[i].vow.due:Infinity
 for(const i of members(w).sort((a,b)=>due(a)-due(b))){
  const a=w.people[i],{best,weights,reason,forced}=evaluate(a,i,p)
  const v=a.vow
  const pending=v?.state==='active'&&w.day>v.start
  const work=pending&&w.day<=v.due&&weights[v.job]&&(v.pair==null||w.people[v.pair]?.hired)
  const job=work?v.job:!forced&&Object.hasOwn(weights,plans[i])?plans[i]:best
  const n=roles[i][0]===job?2:1
  const before={...p,speed}
  let result
  if(job==='scout'){speed+=.3*n;result='+'+(.3*n).toFixed(1)+' travel speed'}
  if(job==='trade'){p.gold+=n*2;result='+'+n*2+' gold'}
  if(job==='rally'){const gain=Math.min(100-p.morale,n+1);p.morale+=gain;result='+'+gain+' morale'}
  if(job==='forage'){const gain=Math.min(20-p.supplies,n);p.supplies+=gain;result='+'+gain+' supplies'}
  a.report='Day '+w.day+' · '+jobs[job]+' · '+result+' · '+(job===best?reason:'Independent decision')
  if(pending){
   if(work){
    v.done++
    v.total+=job==='trade'?p.gold-before.gold:job==='forage'?p.supplies-before.supplies:job==='rally'?p.morale-before.morale:speed-before.speed
   }
   if(v.done===v.target)endVow(w,i,'kept')
   else if(w.day>=v.due)endVow(w,i,'missed')
   a.report='Day '+w.day+' · '+vowText(v)+(work?'':' · Waiting, instead '+result)
  }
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

// A promise reserves the existing daily action. Only serve() records delivery.
export function proposal(w,i,text=''){
 const a=w.people[i],p=w.player,d=w.campfire
 if(!a?.hired||w.encounter||!d?.closed||a.vow?.state==='active'||a.vow?.ended===w.day)return
 const {weights,best}=evaluate({...a,duty:'auto'},i,p)
 const requested=/forag|suppl|food|ration/i.test(text)?'forage':/coin|gold|trad/i.test(text)?'trade':/scout|route|road/i.test(text)?'scout':/morale|watch|patrol|rally|spirits/i.test(text)?'rally':null
 const partner=d.ids?.find(j=>j!==i&&w.people[j]?.hired)
 const shared=partner!=null&&!members(w).some(j=>w.people[j].vow?.state==='active'&&w.people[j].vow.pair!=null)&&['rival','friends','honors'].includes(d.kind)&&d.ids.includes(i)
 const job=requested&&weights[requested]?requested:
  p.supplies<=5?'forage':p.morale<50?'rally':p.gold<20?'trade':
  shared&&weights.rally?'rally':a.fireViews?.risk?.value>=55&&weights.scout?'scout':best
 const n=job===roles[i][0]?2:1
 const pair=shared&&job==='rally'?partner:null
 const target=job==='forage'?Math.min(2,Math.ceil((20-p.supplies)/n)):job==='rally'?Math.min(2,Math.ceil((100-p.morale)/(n+1))):2
 const rate={trade:2*n+' gold',forage:n===1?'1 supply':n+' supplies',rally:(n+1)+' morale',scout:(.3*n).toFixed(1)+' travel speed'}[job]
 const offer={trade:'Let me work the markets for coin.',forage:'I can fill our packs before we march.',rally:pair!=null?'Let me take watch with '+w.people[pair].name+' and lift spirits.':'Let me get the company singing again.',scout:'I can scout ahead on the march.'}[job]
 return {job,target,offer,rate,pair}
}
export function promiseDuty(w,i,job){
 const offer=proposal(w,i,job)
 if(!offer||offer.job!==job)return false
 const a=w.people[i]
 a.vow={...offer,start:w.day,due:w.day+3,done:0,total:0,state:'active'}
 a.report='Day '+w.day+' · '+vowText(a.vow)
 return true
}
export function vowText(v){
 return v?jobs[v.job]+' · '+({active:'Promised',kept:'Kept',missed:'Unfinished',released:'Released'}[v.state])+' '+v.done+'/'+v.target+(v.state==='active'?' by day '+v.due:' on day '+v.ended)+(v.total?' · +'+Number(v.total.toFixed(1))+' '+({trade:'gold',forage:v.total===1?'supply':'supplies',rally:'morale',scout:'travel speed over the march'}[v.job]):''):''
}
export function endVow(w,i,state){
 const a=w.people[i],v=a.vow
 if(v?.state!=='active')return
 v.state=state;v.ended=w.day
 if(state==='kept'){
  a.loyalty=Math.min(100,loyalty(a)+2)
  const b=w.people[v.pair]
  if(b?.hired)for(const [who,id] of [[a,v.pair],[b,i]]){
   const value=Math.min(100,bond(who,id)+4)
   who.bonds??={}
   who.bonds[id]={value,why:'We shared watch on day '+w.day+'.'}
   const tie=who.ties?.find(t=>t.id===id)
   if(tie)tie.bond=value
  }
 }
 a.vowHistory=[vowText(v),...(a.vowHistory||[])].slice(0,6)
 w.events.unshift('Day '+w.day+' · '+a.name+' · '+vowText(v))
 w.events.length=Math.min(24,w.events.length)
}
