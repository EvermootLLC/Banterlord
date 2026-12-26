// Companion orders use a bounded vocabulary. The encoder can propose a tactic,
// but never writes to the world or runs instructions as code.
export const tactics={
 follow:'Stay beside me and protect me',hold:'Hold your ground, stay where you are',
 charge:'Rush forward and attack the enemy',retreat:'Withdraw to safety behind our lines',
 left:'Circle wide around the left wing',right:'Outmaneuver them on their right flank',
 objective:'Secure the objective and defend the capture point',
 screen:'Guard our archers and cover our back line',line:'Support our infantry and shield wall',
 auto:'Use your own judgment and act independently'
}
export function readOrder(raw){
 const t=raw.toLowerCase()
 if(/^(?:can|could|would|will) you\b/.test(t))return readOrder(t.replace(/^(?:can|could|would|will) you\s*/, '').replace(/\?+$/,''))
 if(/\?|^(?:why|what|how|where|status|report|are you)\b/.test(t))return 'status'
 if(/^(?:please )?(?:don’t|don't|do not) move/.test(t))return 'hold'
 if(/\b(don't|dont|do not|never|unless|until|if)\b/.test(t))return 'clarify'
 if(/fall back|pull (out|back)|withdraw|retreat|disengage|get (clear|out)|save yourself|run away|back off|break off/.test(t))return 'retreat'
 if(/on your own|your (call|initiative|discretion|judg)|as you see fit|independent|decide|free rein|do what/.test(t))return 'auto'
 if(/\bleft\b/.test(t))return 'left'
 if(/\bright\b/.test(t))return 'right'
 if(/cover me|protect me|stay (close|near|with|by)|beside me|my (side|back|six|flank|horse)|watch my|follow|bodyguard|to me|on me|with me|at my heels|keep me/.test(t))return 'follow'
 if(/objective|point|standard|gate|post|hospital|camp|flag|crossing|bridge|ford|banner|capture|stronghold/.test(t))return 'objective'
 if(/(guard|defend|protect|cover|support|watch|screen|save|our).*(archer|bow|rear|backline)/.test(t))return 'screen'
 if(/(guard|defend|protect|cover|support|join|reinforce|our).*(infantry|foot|shield|line)/.test(t))return 'line'
 if(/hold|stay put|stand (fast|firm|still)|wait|stop|here|don't move/.test(t))return 'hold'
 if(/charg|attack|hit |press |go after|kill|cut down|hunt|destroy|strike|engage|rush|crush|take out|focus|pick off|pursue|shoot|fire at|advance/.test(t))return 'charge'
}
export async function interpret(text,rank){
 const direct=readOrder(text)
 if(direct)return direct
 const scores=await rank([text,...Object.values(tactics)])
 const best=Math.max(...scores),i=scores.indexOf(best)
 return best>.34&&scores.every((v,j)=>j===i||best-v>.035)?Object.keys(tactics)[i]:'clarify'
}
export function fieldView(person,m){
 const v=person?.fireViews
 if(!v)return
 if(v.command?.value<40)return ['line','I trust the shield wall more than this command.']
 if(v.risk?.value>=55)return ['screen','I’d rather keep our archers safe.']
 if(v.risk?.value<=40)return ['objective','I want the initiative.']
 if(v.credit?.value>=50&&m?.deliberation>70)return ['screen','The bowmen deserve their share too. I’ll cover them.']
 if(v.credit?.value>=50&&m?.assertiveness>80)return ['objective','I’ll claim the objective for the whole company.']
 if(v.credit)return v.credit.value>=50?['line','We share the credit. I’ll stand with the ranks.']:['objective','I’ll earn my name at the objective.']
 if(v.command?.value>=65)return ['follow','You have my loyalty.']
}
export function judgment(order,m,trust,hp,danger,person){
 if(order==='auto'&&fieldView(person,m))return hp<35?'retreat':fieldView(person,m)[0]
 const bold=m.assertiveness-m.deliberation
 const independent=m.dutifulness+trust*.25<50
 const risky=['charge','left','right'].includes(order)
 if(order==='retreat')return order
 if(independent&&risky&&(bold< -30||hp<35||danger>=4&&bold<10))return hp<35?'retreat':'follow'
 if(order==='auto')return m.altruism>=70?'follow':bold>20?(m.fantasy>=60?'right':'charge'):m.deliberation>65?'screen':'objective'
 return order
}
