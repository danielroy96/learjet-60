// Line2 draws a prefix of its segments. The dashed line is stored in
// reverse so both prefixes can stop at the same moving fragment.
function prefix(geometry,dashed){
 const {instanceStart:start,instanceEnd:end,instanceDistanceStart:d0,instanceDistanceEnd:d1}=geometry.attributes
 let clipped=-1,x,y,z,length
 return (count,tip)=>{
  geometry.instanceCount=count
  const next=tip?count-1:-1
  if(next<0&&clipped<0)return
  // Only one endpoint per line is ever shortened. Restore it on a seek
  // or segment crossing so subsequent playback has the original samples.
  if(next!==clipped){
   if(clipped>=0){
    end.setXYZ(clipped,x,y,z)
    if(dashed)d1.setX(clipped,length)
   }
   clipped=next
   if(next>=0){
    x=end.getX(next);y=end.getY(next);z=end.getZ(next)
    if(dashed)length=d1.getX(next)
   }
  }
  if(tip){
   end.setXYZ(next,tip.x,tip.y,tip.z)
   if(dashed){
    // Anchor the dash pattern to the ground end, even in the moving segment.
    const distance=Math.hypot(tip.x-start.getX(next),tip.y-start.getY(next),tip.z-start.getZ(next))
    d1.setX(next,d0.getX(next)+distance)
   }
  }
  end.needsUpdate=true
  if(dashed)d1.needsUpdate=true
 }
}

export function trailCursor(samples,past,future){
 const solid=prefix(past,false),dashed=prefix(future,true)
 const last=samples.length-1
 let previous
 return (elapsed,tip)=>{
  if(previous===elapsed)return
  previous=elapsed
  // Allow for floating point roundoff when subtracting UTC timestamps.
  let lo=0,hi=last
  while(lo<hi){
   const mid=(lo+hi)>>1
   if(samples[mid][0]<elapsed-1e-8)lo=mid+1
   else hi=mid
  }
  if(lo===0||elapsed>=samples[lo][0]-1e-8){
   solid(lo)
   dashed(last-lo)
  }else{
   solid(lo,tip)
   dashed(last-lo+1,tip)
  }
 }
}
