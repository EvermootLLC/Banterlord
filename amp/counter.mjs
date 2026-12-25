// A forecast uses successive sightings, never the other captain's orders.
// Limit extrapolation to four seconds and discard tracks lost behind cover.
const distance=(a,b)=>Math.hypot(a[1]-b[1],a[2]-b[2])
function project(unit,i,track,now,speed){
 if(!unit[0])return null
 let last
 for(const sample of [...track].reverse()){
  const ago=now-sample.time,p=sample.foes[i]
  if(ago>8||!p[0]||Math.abs(p[0]-unit[0])>unit[0]*.4)break
  if(ago>=1)last={ago,p}
 }
 if(!last)return null
 const dx=unit[1]-last.p[1],dz=unit[2]-last.p[2]
 const scale=Math.min(4/last.ago,4*speed/Math.max(.01,Math.hypot(dx,dz)))
 return [unit[0],unit[1]+dx*scale,unit[2]+dz*scale]
}

export function counter({groups,track=[],seconds,ford}){
 if(!ford||!track.length)return
 const [foot,bows,horse,,redBows,redHorse]=groups
 const carts=ford.wagons.filter(w=>!['safe','captured'].includes(w[1]))
 if(!carts.length&&!ford.post)return
 const riders=project(horse,2,track,seconds,4.5)
 const line=project(foot,0,track,seconds,2.65)
 const archers=project(bows,1,track,seconds,2.3)
 const live=i=>groups[i+3][0]&&!ford.readiness[i][3]
 const plan=(key,signal,moves)=>({key,signal,moves})
 const shot=target=>['fire','loose',target]
 const charge=target=>['charge','wedge',target]
 // Catch an outward arc before the riders get behind our bow line.
 if(riders&&live(1)&&!ford.retreats?.includes('cavalry')){
  const gap=distance(redBows,horse),future=distance(redBows,riders)
  const wide=Math.abs(riders[1])>20&&Math.abs(riders[1])>Math.abs(horse[1])+3
  const rush=future<28&&future<gap-3
  if((rush||wide&&riders[2]<10)&&gap<70&&(live(2)||gap<=38)){
   const wing=riders[1]>0?'east':'west'
   return {...plan(rush?'rush':'flank',rush?'Their riders are closing on our bows.':'Their riders are swinging '+wing+'.',{
    cavalry:charge('cavalry'),archers:gap<=38?shot('cavalry'):undefined
   }),wing}
  }
 }
 // A commitment to the crossing leaves little room for the lead cart to turn.
 if(ford.post)return
 const lead=carts[0],was=track.at(-1).lead
 if(lead[1]==='moving'&&lead[0]>=-11&&lead[0]<7&&was!=null&&lead[0]>was&&live(2)&&
    redHorse[2]<8&&(!horse[0]||distance(horse,redHorse)>13)){
  return plan('crossing',lead[0]<-6?'Their lead wagon is approaching the crossing.':'Their wagon is in the ford.',{cavalry:['ford','wedge']})
 }
 if(archers&&live(2)&&archers[1]<-18&&archers[2]>3&&archers[2]<32&&!ford.retreats?.includes('archers')){
  const exposed=(!foot[0]||distance(foot,bows)>19)&&(!horse[0]||distance(horse,bows)>17)
  if(exposed&&distance(redHorse,bows)<66)
   return plan('ridge','Their bows are isolated on the west rise.',{cavalry:charge('archers')})
 }
 if(line&&foot[4]==='wall'&&!ford.retreats?.includes('infantry')&&line[2]<foot[2]-2){
  return plan('wall','Their shield wall is pushing north.',{
   infantry:['hold','wall'],cavalry:['intercept','wedge'],archers:distance(redBows,foot)<35?shot('infantry'):undefined
  })
 }
 if(line&&Math.abs(line[1])>15&&Math.abs(line[1])>Math.abs(foot[1])+2){
  return plan('vacated','Their infantry are leaving the road.',{infantry:['intercept','wall'],cavalry:['intercept','wedge']})
 }
 if(riders&&Math.abs(riders[1])>31&&horse[1]>22&&horse[2]>-7&&live(2)&&redHorse[2]<-6)
  return plan('shallows','They’re heading for the east shallows.',{cavalry:['shallows','wedge']})
}
