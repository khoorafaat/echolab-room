/* Rectangular image sources. Positions are fractions of the floor plan. */
function model({w,h,s,l,a},rate=24000){
  const z=3, distance=Math.hypot((s.x-l.x)*w,(s.y-l.y)*h)
  const area=2*(w*h+z*(w+h))
  const loss=(.08*w*h+.13*w*h+a*2*z*(w+h))/area
  const rt=.161*w*h*z/(-area*Math.log(1-loss))
  const ir=new Float32Array(Math.ceil((rt*1.15+.15)*rate))
  const paths=[]
  function mirror(i,p){return i+(i%2?1-p:p)}
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)for(let k=-6;k<=6;k++){
    const order=Math.abs(i)+Math.abs(j)+Math.abs(k)
    if(order>6)continue
    const x=mirror(i,s.x),y=mirror(j,s.y)
    const d=Math.hypot((x-l.x)*w,(y-l.y)*h,(mirror(k,.5)-.5)*z)
    const gain=Math.sqrt((1-a)**(order-Math.abs(k))*.895**Math.abs(k))/Math.max(1,d)
    ir[Math.round(rate*d/343)]+=gain
    if(order===1&&!k){
      const t=i?((i>0?1:0)-l.x)/(x-l.x):((j>0?1:0)-l.y)/(y-l.y)
      paths.push({x:l.x+t*(x-l.x),y:l.y+t*(y-l.y),ms:1000*d/343})
    }
  }
  // Seeded diffuse tail, scaled to the residual energy after six bounces.
  let seed=71
  const mixing=6*4*w*h*z/area/343
  for(let n=Math.ceil(mixing*rate);n<ir.length;n++){
    seed=seed*16807%2147483647
    ir[n]+=(2*seed/2147483647-1)*Math.sqrt(12*Math.PI*343/(rate*w*h*z))*10**(-3*n/rate/rt)
  }
  let early=0,late=0
  ir.forEach((v,i)=>{if(i/rate<distance/343+.05)early+=v*v;else late+=v*v})
  return {ir,rt,paths,distance,c50:10*Math.log10(early/Math.max(late,1e-12))}
}
if(typeof module!=='undefined')module.exports=model
function fit({w,h},seconds){
  const walls=6*(w+h),area=2*w*h+walls
  const absorption=area*(1-Math.exp(-.161*w*h*3/(area*seconds)))
  return Math.min(.95,Math.max(.03,Math.round(100*(absorption-.21*w*h)/walls)/100))
}
if(typeof module!=='undefined')module.exports.fit=fit
