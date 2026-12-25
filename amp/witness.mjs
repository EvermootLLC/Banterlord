import {bond,feeling,loyalty,standing} from './company.mjs?v=2'

// Only realm facts may supply events. Chat, generated prose and player claims
// are never evidence. Each speaker can consult only their own records.
export function witness(a,m,other,{kind,topic='',automatic,settled,dispute,protect,places=[],decision,position},intent){
 const t=topic.toLowerCase()
 const place=places.find(p=>t.includes(p.toLowerCase()))
 const e=place?a.battles?.find(x=>x.place===place):a.battles?.[0]
 const recall=/remember|recall|last time|battle|fight|fought|event|ambush|massacre|duel|dragon|siege|wound|war|orders?|kill|happen|past|honou?r|glory|praise|who|decision|loyal|trust|friend|riv(al|alry)|relationship|did |were |was |earlier|betray|lost|won |death|died|saved|rescue|protect|witness|burned|burnt|fled|fallen|dispute|argument|quarrel|mediat|campfire|ruling|before|yesterday|became|attacked|betrayed/.test(t)
 if(!automatic&&!settled&&!dispute&&!recall&&!place&&!decision)return null
 const named=other?.name
 const tie=other&&a.bonds?.[other.index]
 const score=other?bond(a,other.index):50
 const relation=other&&(/friend|trust|rival|relationship|feel about|think of/.test(t)||automatic&&['friends','rival'].includes(kind)||protect)
 let source='',facts=[]
 const loyal=loyalty(a)

 if(!automatic&&!settled&&/siege|duel|dragon|massacre|ambush/.test(t)){
  source='No matching battle record'
  facts=['I have no record of that.','I cannot vouch for that.']
 }else if(settled&&a.campMemory){
  source='Camp ruling'
  facts=[a.campMemory.trim()]
 }else if(a.campMemory&&/mediat|ruling|campfire|decision|dispute|argument|quarrel/.test(t)){
  source='Camp ruling'
  facts=[a.campMemory]
 }else if(relation&&!/trust me/.test(t)){
  source=named+' · '+feeling(score)+' · '+score+'/100'
  const thought=score>=60?['I trust '+named+'.',named+' is a friend of mine.']:score<=42?['I have my doubts about '+named+'.','I find it hard to trust '+named+'.']:[named+' is a comrade.','I am still getting to know '+named+'.']
  facts=[...thought]
  if(tie?.why&&protect)facts=[tie.why.replace(/^Shared the field/,'We shared the field')]
  else if(tie?.why)facts.push(tie.why)
 }else if(/loyal|trust me/.test(t)||kind==='warning'&&automatic){
  source='Loyalty · '+loyal+'/100'
  facts=[loyal<25?'I am close to leaving.':loyal<40?'I have doubts about this command.':loyal<60?'I stand by my oath.':'You have my loyalty.']
 }else if(kind==='insult'&&automatic&&a.insultDay!=null){
  source='Greybank · Day '+a.insultDay
  facts=['You insulted me in Greybank.']
 }else if(e){
  source='Battle journal · '+e.place+' · Day '+e.day+' · '+e.result
  const result=e.result==='Victory'?'won':e.result==='Defeat'?'lost':'fought'
  const detail=/honou?r|praise|glory/.test(t)||kind==='honors'&&automatic
  if(detail&&e.honor)facts=[e.honor]
  else if(/kill|damage/.test(t))facts=['At '+e.place+' my tally was '+e.kills+' kills and '+e.damage+' damage.']
  else if(/orders?|refus/.test(t)&&e.order)facts=['My last order at '+e.place+' was “'+e.order+'”.']
  else{
   facts=['We '+result+' at '+e.place+'.','On day '+e.day+' we '+result+' at '+e.place+'.']
   if(e.wounded)facts.push('I fell wounded at '+e.place+'.')
   for(const note of e.notes||[])facts.push('At '+e.place+' I remember this. '+note)
  }
 }else if(automatic&&a.campMemory){
  source='Last camp decision'
  facts=[a.campMemory]
 }else if(automatic&&other){
  source=named+' · '+feeling(score)+' · '+score+'/100'
  facts=[score>=60?'I trust '+named+'.':score<=42?'I have my doubts about '+named+'.':named+' is a comrade of mine.']
 }else if(automatic){
  source='Company · '+standing(loyal)
  facts=['My aim is simple. '+a.goal]
 }else{
  source='No matching battle record'
  facts=['I have no such battle in my journal.','I cannot vouch for that.']
 }
 if(decision&&(settled||!recall&&!place)){
  source=settled?'Camp ruling':'Current dispute'
  facts=[decision]
 }
 const partner=named||'Commander'
 let response
 if(automatic&&kind==='honors'&&intent!=='defend'&&e?.honor){
  response=position?[[partner+','],['let the commander judge us.','I would share the credit.','what would you have me do?']]:
    [[partner+','],m.assertiveness>=65?['speak up.','look me in the eye.']:['hear me out.','tell me honestly.'],['Should one name stand for all of us?','How should we divide the glory?']]
 }
 else if(automatic&&kind==='friends')response=position?[['Gladly,','With pleasure,'],[partner+'.'],['Save me a seat.','Pass the bread.']]:[[partner+','],['will you sit by me?','shall we share the stew?']]
 else if(intent==='defend')response=[['I stand with','I speak for','Hear me out. I stand with'],[protect||partner],['on this.','in this matter.','and I will say so.']]
 else if(intent==='challenge')response=[['I want','I ask for','Give me'],['a fair hearing','an honest answer','a little respect'],['before we march.','from this company.','here and now.']]
 else if(intent==='reconcile'&&position===2)response=[['Now,','Well then,'],['can we eat?','who is on watch?','who will tend the fire?']]
 else if(intent==='reconcile'&&position===1)response=[['Will you take','Will you accept'],['my hand','my word'],['as a pledge'+(named?', '+partner:'')+'?']]
 else if(intent==='reconcile')response=[['Let us','We should','I say we'],['make peace','clear the air','talk this over'],['beside the fire.','before we march.','over a bowl of stew.']]
 else if(automatic&&position&&named)response=[[partner+','],m.warmth>=55?['you have my ear.','sit with me.']:['tell me plainly.','I am listening.'],['What should we do next?','What would you change?']]
 else if(m.fantasy>=65)response=[['Would you trust','Could we trust'],['a goose','a turnip','a bard'],['to keep watch?','with the cookpot?','to tell it straight?']]
 else response=[['What do you think,','What would you do,','How do you see it,'],[partner+'?']]
 if(source==='No matching battle record')response=[['What','Which part'],['do you remember?','can you tell me?']]
 return {source,parts:[facts,...response]}
}
