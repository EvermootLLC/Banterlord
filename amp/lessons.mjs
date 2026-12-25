// Shared by the battle journal and the AMP worker. Each row is one outcome,
// with the observer's own evidence. Never use the number of simulation ticks as votes.
export const names={
 secure:'a push on the objective',defend:'defensive stands',assault:'assaults',west:'western flanks',east:'eastern flanks',rush:'cavalry charges',ridge:'bows on the west rise',
 wall:'shield walls',escort:'close escorts',screen:'rear guards',ford:'holding the ford',
 shallows:'the eastern shallows',attack:'an early attack',withdraw:'withdrawals',hold:'holding position',
 fire:'focused volleys',vacated:'moving off the road',wedge:'wedge formations',loose:'loose formations',
 square:'squares',line:'line formations',intervene:'intervening early',fallback:'falling back'
}
export function summarize(rows){
 const tally=new Map()
 for(const [i,row] of rows.entries()){
  for(const [rank,tag] of row.tags.entries()){
   if(!Object.hasOwn(names,tag))continue
   const t=tally.get(tag)||{tag,count:0,wins:0,losses:0,unsafe:0,score:0,recent:i}
   t.count++
   t.wins+=Number(row.won??row.safe>=2)
   t.losses+=row.losses
   t.unsafe+=Number(row.exposed)
   t.score+=Math.pow(.76,i)/(1+.25*rank)
   tally.set(tag,t)
  }
 }
 const ranked=[...tally.values()].sort((a,b)=>b.score-a.score)
 const top=ranked[0]
 if(!top||top.recent>2)return null
 return {...top,label:names[top.tag],average:Math.round(top.losses/top.count),
  familiar:top.count>=2&&top.score>=1.1}
}
export function improve(t){
 if(!t)return null
 const move=(group,action,formation,description,reason)=>({order:{group,action,formation},description,reason})
 const guard=move('infantry','escort','wall','keep infantry beside the wagons','Three guards within eight metres keep each wagon moving.')
 const cover=move('cavalry','screen','wedge','screen the last wagon with cavalry','A mobile rear guard buys the escort room to cross.')
 const bows=move('archers','rise','loose','spread archers on the west rise','They can cover the crossing without crowding the road.')
 const reserve=move('cavalry','ford','row','hold cavalry at the ford','A reserve at the crossing can respond on either bank.')
 const risky=t.average>=30||t.wins*2<t.count
 if(t.unsafe*2>=t.count){
  if(['west','east','rush','shallows'].includes(t.tag))
   return {...cover,description:'screen the rear before sending riders wide',reason:'Wait for three guards per wagon before committing the cavalry.'}
  return t.tag==='escort'?cover:guard
 }
 switch(t.tag){
  case 'west':case 'east':case 'rush':case 'attack':case 'wedge':case 'shallows':
   return risky?reserve:{...bows,reason:'Let the bows cover the road before the riders swing out.'}
  case 'fire':case 'ridge':case 'loose':return risky?cover:guard
  case 'escort':case 'intervene':case 'wall':case 'square':return risky?cover:bows
  case 'screen':case 'ford':case 'fallback':case 'withdraw':case 'hold':return risky?guard:bows
  default:return cover
 }
}
export function recollection(t){
 const results=t.count===1?(t.wins?'We won':'We lost')+' with '+t.label+'.':
  'We won '+t.wins+' of '+t.count+' battles with '+t.label+'.'
 return results+' '+(t.unsafe*2>=t.count?(t.count===1?'A wagon fell short of guards.':'Wagons lacked guards in '+t.unsafe+' of those battles.'):
  t.count>1?'We averaged '+t.average+' losses.':'We lost '+t.average+' troops.')
}
