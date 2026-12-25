export const ranks={infantry:'footmen',archers:'bowmen',cavalry:'riders',all:'whole army'}
const lessons=[
 'Move your footmen five paces forward. Leave room for your bows behind them.',
 'Lock shields. One gap gives a lucky archer a very good afternoon.',
 'Rally the footmen to the gold banner. A bright standard keeps the line together in a scrum.',
 'Guard the wagon with bowmen. Give them a clear shot down the road.',
 'Sweep your riders round the right in a wedge while the shields hold their gaze.',
 'Mount up with Tab. Use W, A, S and D to ride. Hold your strike, then release as you pass.'
]
export const question=t=>/\?|^(?:what|who|why|when|where|which|how|can|could|should|would|will|is|are|do|did|does|may|am|was|were|have|has|tell|explain|help|advice|tips|orders|show|find|locate|repeat|again|say|rate|judge|assess|review|roast|hello|hi|hail|greetings|thanks|joke|suppose|if|any|recommend|give me)\b/i.test(t)
export function choices(b){
 const {kind,text,step,units:u,done,previous,last,direction,group,order,blunders,turn,topic}=b
 const options=[]
 const add=(id,score,line)=>options.push({id,score,line})
 const pick=(...lines)=>lines[turn%lines.length]
 const {infantry:i,archers:a,cavalry:h}=u
 const exposed=a.z<i.z-1
 const charge=order?.action==='charge'
 const jam=Math.hypot(h.x-i.x,h.z-i.z)<4
 const review=()=>{
  if(exposed)add('rescue',14,'Your bowmen are ahead of the footmen. Unless they’ve learned to parry with a feather, bring them back behind the shields.')
  if(jam)add('space',13,'The horses are in the footmen’s laps. Give the riders a clear lane out on one flank.')
  if(i.formation!=='wall')add('wall',9,'Your line has gaps. Lock shields before Sir Turnip discovers archery.')
  if(Math.hypot(a.x+15,a.z)<7)add('escort',8,'Your bowmen cover the wagon nicely. Keep the riders wide enough to catch anyone who slips past.')
  add('balance',5,'Your footmen screen the bows. Keep that line steady and send the riders around one end.')
 }
 if(kind==='ask'){
  const t=text.toLowerCase()
  if(direction)add('point',22,direction)
  if(/who are you|your name|aldren|yourself/.test(t))add('identity',17,'General Aldren. I taught Elian to hold a shield and Sir Turnip to stand very still. One of them shows real promise.')
  if(/joke|silly|turnip|goose|geese|duck|chicken|dragon|roast|coconut|potato|funny/.test(t))
   add('jest',21,/dragon/.test(t)?'Against a dragon? Spread out. A shield wall is a splendid way to bake twelve men in one go.':/goose|geese|duck|chicken/.test(t)?'The geese are our elite guard. They hold the ford, take no prisoners and demand payment in crusts.':pick('Sir Turnip has never broken ranks. We suspect the stake up his trousers.','My finest knight once took a castle single-handed. A very small castle. At the beach.','I tried teaching a scarecrow to flank. He was outstanding in his field, but there he stayed.'))
  if(/remember|last order|last time|just (do|did)|what did i|previous/.test(t))add('recall',20,last?'I remember your last move. '+last:previous?'Last visit, you '+previous+'. My scribe kept the parchment. And the crumbs.':'A fresh page, Commander. Give an order and I’ll have the scribe put down his pie.')
  if(/how (am|did|do) i|our tactics|advice|recommend|what do you think|my tactics|rate|feedback|mistake|review|better|wrong|my plan|good idea|wise|bad idea|judge|assess/.test(t))review()
  if(/who is elian|veska|iron pact/.test(t))add('enemy',14,'Elian leads our Vanguard. Veska commands the Iron Pact. She’ll take the wagon while you’re busy admiring her cavalry.')
  if(/wagons?|caravan|escort|mission|objective|win the battle/.test(t))add('wagons',13,'Two wagons must reach the south gate in six minutes. Keep three guards close to each. Flour makes poor armour.')
  if(/how many|where are|where is|show me/.test(t)&&group&&u[group])add('roll',16,'You have '+u[group].n+' '+ranks[group]+'. Look '+(u[group].x<-3?'left':u[group].x>3?'right':'in the centre')+' of the yard.')
  if(/archer|bowmen|bows|volley/.test(t))add('bows',12,/charg/.test(t)?'Charging bowmen? Their swords are mostly string. Send footmen first and keep the bows firing from behind.':'Keep the bows behind your line, with a clear view. On the march, give them the wagon to guard.')
  if(/cavalry|riders|horse|wedge|flank|retinue/.test(t))add('horse',12,'Pin their front with footmen. Send the riders wide in a wedge and strike their side. A horse dislikes the pointy end of a spear.')
  if(/shield|infantry|footmen|formation|phalanx/.test(t))add('shields',12,'Lock shields to meet arrows and hold a narrow road. Open the ranks when you need speed. Try “Footmen, lock shields!”')
  if(/mount|ride out|how.*ride|sword|strike/.test(t))add('mount',13,lessons[5])
  if(/why|what next|orders|help|repeat|again|should i do|to do|lesson|drill|next move/.test(t))add('lesson',10,lessons[step])
  if(/^(and |what about |then |why|how so|go on|tell me more)/.test(t)&&topic&&t.length<19){
   const follow={horse:'Wait for the enemy to turn toward your shields, then strike. Pull clear before the horses bog down.',bows:'High ground buys a clear shot. Keep a few spears close in case their riders come calling.',shields:'A shield covers the man beside you. Leave a gap and your neighbour gets a souvenir arrow.',jest:'Sir Turnip has requested a rematch. He’s bringing his entire salad.',rescue:'Try “Bowmen, regroup!” Then advance the footmen to cover them.'}
   if(follow[topic])add('follow',11,follow[topic])
  }
  if(/hello|greetings|hail|thanks/.test(t))add('salute',12,'Well met, Commander. Ask me about shields, riders or the regrettable incident with the goose.')
  if(!options.length)add('open',8,'You’ve stumped me, Commander. Ask about your tactics, a formation or the field. Or press me for a joke.')
 }else{
  if(charge&&['archers','all'].includes(order.group))add('reckless',20,'You’ve sent the bowmen charging! They’re carrying string, Commander. Pull them back and put shields in front.')
  if(order.landmark==='firepit')add('toast',17,'You’ve posted troops at the cookfire. Excellent if we’re besieging a sausage. Bring them back to the line.')
  if(exposed)add('rescue',13,'Your archers will reach the foe before your shields. Bring the bows back, unless the plan is to tickle them with arrows.')
  if(jam)add('space',12,'That puts horses among the footmen. Move the riders out wide before someone becomes a hoofprint.')
  if(done){
   add('praise',10,[
    'Good pace. The line stayed together. Now lock shields before the first volley.',
    'A fine shield wall. Even Sir Turnip looks nervous. Rally those shields to the gold banner.',
    'Right under the banner. Now send the bowmen to guard Greybank’s winter grain.',
    'The wagon has cover. Send your riders wide to the right in a wedge while the enemy faces our shields.',
    'A lovely sweep! Sir Turnip has surrendered his hat. Mount up, Commander. Alder Ford awaits.'
   ][step-1])
  }else{
   if(charge)add('recklessCharge',12,'Charging the straw guard? Bold. Now your line is a long way from the wagon. Regroup before they counterattack.')
   if(blunders>1)add('remind',9,'We’ve wandered off drill again. '+lessons[step])
   add('direct',7,'Your '+(ranks[order.group]||'troops')+' have their orders. '+lessons[step])
  }
 }
 return options
}

