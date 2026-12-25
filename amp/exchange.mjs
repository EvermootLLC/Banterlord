import {bond,loyalty} from './company.mjs?v=2'

// Opinions are interpretations, never new evidence for the journal.
export function exchange(a,m,other,ground,{kind,topic='',automatic,settled,protect,previous:p,day,decision,intent}){
 if(!ground)return
 const facts=ground.parts[0], e=a.battles?.[0], name=other?.name||'Commander'
 const relation=ground.source.startsWith(name+' · ')
 const missing=ground.source==='No matching battle record'
 const credit=kind==='honors'&&(automatic||settled)||/glory|honou?r|praise|credit/i.test(topic)
 const key=credit&&!relation&&!missing?'credit':relation?'trust'+other.index:ground.source.startsWith('Battle')?'risk':'command'
 const score=other?bond(a,other.index):50
 const lean=key==='credit'?50+(m.altruism-m.assertiveness)*.45+(e?.reward<0?26:0)+(kind==='honors'&&a.campMemory?.includes('accepted peace')?20:0):
  relation?score: key==='risk'?50+(m.deliberation-m.assertiveness)*.42+(e?.wounded||e?.refused?30:e?.result==='Victory'?-8:12):loyalty(a)
 const old=a.fireViews?.[key]
 const evidence=JSON.stringify([ground.source,e?.id,e?.reward,lean,a.campMemory])
 const influence=p&&p.view?.key===key&&bond(a,p.id)>=60?(p.view.value-lean)*m.warmth/500:0
 const value=Math.max(0,Math.min(100,Math.round(old?.evidence===evidence?old.value:(old?old.value*.35+lean*.65:lean)+influence)))
 const view={key,value,evidence,day}
 const direct=p?.name||name, voc=direct+','
 const bold=m.assertiveness>=65, poetic=m.fantasy>=65
 const recent=[...(a.fireChat||[]).map(t=>t.reply),p?.reply].filter(Boolean).join(' ').toLowerCase()
 function fresh(list){
  const unused=list.filter(s=>!recent.includes(s.toLowerCase()))
  return unused.length?unused:list
 }
 let parts=[fresh(facts)]
 const add=(...options)=>parts.push(fresh(options))
 const answer=(...options)=>parts.unshift(fresh(options))
 if(missing){
  if(p)answer(voc+' I can’t confirm it either.', 'No luck here, '+direct+'.')
  else add('Where did you hear it?', 'Which day did you mean?', 'Is there another account?')
 }else if(settled){
  if(!p)add('Can we leave it there?', 'One thing more, though. What happens next time?', 'Shall we shake on it?')
  else if(p.reply.endsWith('next time?'))answer(voc+' next time we vote.', 'Next time, let everyone speak first.')
  else if(p.reply.endsWith('shake on it?'))answer('Here’s my hand, '+direct+'.','Aye, give me your hand.')
  else if(p.reply.endsWith('there?'))answer('I can, '+direct+'.','As far as I’m concerned, yes.')
  else answer(voc+' that sounds fair.', 'Then we have an understanding.', 'Good. Now pass the bread.')
 }else if(protect){
  if(p){
   if(/vote|choose|decide/.test(p.reply))answer('You want a vote, '+direct+'?','If we’re choosing, '+direct+', here’s my vote.')
   else if(/bard|song|verse|rhyme/.test(p.reply))answer('Then give '+protect+' a verse, '+direct+'.',voc+' leave the singing to the bards.')
   else if(/watch|hour|lantern/.test(p.reply))answer('I’ll take the next watch, '+direct+'.','About that watch, '+direct+'.')
   else answer(voc+' spare a thought for '+protect+'.',voc+' let '+protect+' finish.', 'A moment, '+direct+'.')
  }
  add('I’ll vouch for '+protect+'.','Give '+protect+' a fair hearing.','I’m with '+protect+' on this.')
 }else if(automatic&&kind==='friends'){
  if(p)answer('Pass the bowl, '+direct+'.','Make room on that log, '+direct+'.')
  else add(name+', will you share my supper?',name+', there’s a place here beside me.')
 }else if(key==='credit'&&automatic){
  if(!p){
   if(e?.reward<0)parts=[fresh([e.honor.split('.')[0]+'.','That praise at '+e.place+' sticks in my throat.','I keep thinking about the honors at '+e.place+'.'])]
   add(name+', how would you divide the praise?',name+', what about the rest of us?',name+', whose names belong in the song?')
  }else{
   parts=[]
   if(value>=50)add(voc+' all of ours.',voc+' give everyone a verse.', 'Spread it round, '+direct+'.')
   else add(voc+' I’d name the one who took the greatest risk.', 'One name, '+direct+'. Let the company choose it.')
   add(...(poetic?[value>=50?'A bard can earn his supper learning our names.':'Even a bad bard can remember one name.','What good is a song nobody wants to sing?','Let the bards fight over the rhyme.']:['Let the ranks have their say.','I’d put it to a vote.','Who else should decide?']))
  }
 }else if(key==='credit'){
  add(...(value>=50?['I’d divide the credit evenly.','I’d give every hand a share.']:['I’d single out the boldest.','Give me one name to cheer.']))
 }else if(relation){
  if(!p){
   if(automatic&&kind==='rival')parts=[fresh(value<48?['I’m uneasy about sharing a watch.','Trust is a hard thing to mend.','I’d like this settled before dark.']:['I’d like to clear the air.','Let’s settle this between us.'])]
   add(...(value<48?[name+', would you put your life in my hands?',name+', how do we mend this?',name+', would you stand watch with me?']:[name+', shall we take first watch?',name+', would you ride beside me?']))
  }else{
   const cautious=value<48
   if(p.reply.endsWith('hands?')&&automatic)parts=[fresh(cautious?['Ask me again after a few patrols.','I need time.']:['I’d like the same trust in return.','I’d sooner ride together than keep arguing.'])]
   if(p.reply.endsWith('mend this?'))answer(voc+' start with a short patrol.', 'One watch together, '+direct+'.')
   else if(p.reply.endsWith('hands?'))answer(...(cautious?['Not yet, '+direct+'.','I’d hesitate, '+direct+'.']:['I would, '+direct+'.','Yes, '+direct+'.']))
   else answer(...(cautious?['Give me time, '+direct+'.','I’m wary too, '+direct+'.']:['I’ll take that watch, '+direct+'.','Aye, '+direct+'.']))
   if(automatic&&!p.reply.endsWith('hands?'))parts[1]=fresh(cautious?['Trust takes longer than one night.','Let’s try an hour first.']:['I’ll bring the lantern.','You choose the hour.','I’d rather settle this face to face.'])
  }
 }else if(key==='risk'){
  if(p&&p.view?.key==='risk'){
   const agree=(p.view.value>=50)===(value>=50)
   answer(...(agree?[voc+' I’d do much the same.', 'That makes two of us, '+direct+'.']:['I’d take a different tack, '+direct+'.',voc+' that’s where we differ.']))
   if(p.reply.includes(e?.place)&&automatic)parts.splice(1,1)
  }
  if(automatic||!p)add(...(value>=50?['Next time I’d send scouts first.','I’d keep a reserve close at hand.','I’d wait for a signal before moving.']:['I’d press the attack before they can regroup.','I’d take the initiative.','Give me the first charge next time.']))
 }else if(p){
  answer(voc+' let me answer that.', 'A word, '+direct+'.', 'Here’s my view, '+direct+'.')
 }else if(!decision){
  add(...(intent==='challenge'||bold?['What would you have me do?', 'Tell me straight. Where do you stand?', 'I’d like an answer before we march.']:['What do you make of it?', 'I’d like to hear another view.', 'What would you change?']))
 }
 if(automatic&&key==='risk')ground.proposal=value>=50?'Take precautions and protect the company':'Seize the initiative in battle'
 if(automatic&&kind==='honors'&&p&&!protect&&key==='credit')ground.proposal=value>=50?'Share the credit with the company':'Choose one hero to honor'
 if(automatic&&kind==='friends'&&p)ground.proposal='Enjoy a meal with a friend'
 if(old&&(value>=50)!==(old.value>=50)&&!missing&&!settled&&!p)answer('I’ve changed my mind.', 'I see it differently now.')
 ground.parts=parts
 ground.avoid=recent
 return missing?null:view
}
