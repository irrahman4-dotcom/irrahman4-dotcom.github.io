// Step response of the fitted pitch model with ideal unity-feedback PID.
// State is angle, angular velocity and integrated error, in degrees and seconds.
function stepResponse(kp,ki,kd) {
  const h=.002, b=8.37, target=18, points=[]
  // An ideal derivative of the command step gives an impulse at t = 0.
  let state=[0, b*kd*target, 0], peak=0
  const rate=([y,v,i])=>[v,b*(kp*(target-y)+ki*i-kd*v)-2.6814*v-10.69*y,target-y]
  const add=(s,d,t)=>s.map((val,j)=>val+t*d[j])
  for(let n=0;n<=4000;n++){
    peak=Math.max(peak,state[0])
    if(n%5===0) points.push(state[0])
    if(n===4000) break
    const a=rate(state), m=rate(add(state,a,h/2)), l=rate(add(state,m,h/2)), z=rate(add(state,l,h))
    state=state.map((v,j)=>v+(a[j]+2*m[j]+2*l[j]+z[j])*h/6)
  }
  return {points,peak,overshoot:Math.max(0,100*(peak-target)/target)}
}

function pitchChart(lab,[kp,ki,kd]){
  const {points,peak,overshoot}=stepResponse(kp,ki,kd)
  const high=Math.max(24,Math.ceil((peak+.5)/6)*6)
  const y=angle=>219-195*angle/high
  const x=time=>43+time*53
  const labels=[0,1,2,3,4].map(i=>{
    const t=i*2,a=high*i/4
    return `<path d="M43 ${y(a)}H467M${x(t)} 24V219" stroke="#d3dfef"/>
      <text x="34" y="${y(a)+5}" text-anchor="end">${a}°</text><text x="${x(t)}" y="246" text-anchor="middle">${t} s</text>`
  }).join('')
  const path=points.map((a,i)=>x(i/100).toFixed(2)+' '+y(a).toFixed(2)).join(' L')
  lab.querySelector('#trace').innerHTML=`<g font-size="15" fill="#375272">${labels}</g>
    <path d="M43 ${y(18)}H467" stroke="#cf510d" stroke-width="2" stroke-dasharray="7 5"/>
    <path d="M${path}" fill="none" stroke="#164ff5" stroke-width="3" stroke-linejoin="round"/>`
  return [peak.toFixed(2)+'°',overshoot.toFixed(2)+'%',points.at(-1).toFixed(2)+'°']
}

function incidence(lab,[angle,speed]){
  const rad=angle*Math.PI/180, v=speed/3.6
  const cos=Math.cos(rad),sin=Math.sin(rad)
  lab.querySelector('#foil').setAttribute('transform','rotate('+(-angle)+' 140 156)')
  lab.querySelector('#angleLabel').textContent=angle+'°'
  lab.querySelector('#angleLabel').setAttribute('y',angle<6?129:156-126*sin+4)
  lab.querySelector('#arc').setAttribute('d',`M399 156 A259 259 0 0 0 ${140+259*cos} ${156-259*sin}`)
  lab.querySelector('#inlet').setAttribute('transform','translate(14 0) scale('+speed/300+' 1) translate(-14 0)')
  return [v,v*cos,v*sin].map(n=>n.toFixed(1)+' m/s')
}

if (typeof document!=='undefined') for(const lab of document.querySelectorAll('.lab')){
  const inputs=[...lab.querySelectorAll('input')]
  const update=()=>{
    const values=inputs.map(input=>Number(input.value))
    const result=lab.id==='pid'?pitchChart(lab,values):incidence(lab,values)
    lab.querySelectorAll('output').forEach((out,i)=>{
      out.value=lab.id==='pid'?values[i].toFixed(3):values[i]+(i?' km/h':'°')
    })
    lab.querySelectorAll('dd').forEach((dd,i)=>dd.textContent=result[i])
  }
  lab.addEventListener('input',update)
  lab.querySelector('.restore').onclick=()=>{
    inputs.forEach(input=>input.value=input.defaultValue)
    update()
  }
  update()
  lab.hidden=false
}
