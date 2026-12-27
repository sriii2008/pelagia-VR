import {Vector3,Quaternion} from 'three'
export function ocean(button,swim,vr,note,ship,sub,whale,arch){
 let ctx,output,muted=false,initialized=false,track=[],p=new Vector3(),q=new Quaternion(),up=new Vector3(),face=new Vector3()
 function build(){
 const a=ctx, link=(node,to)=>{node.connect(to);return node}
 const gain=(amount,to)=>{let n=link(a.createGain(),to);n.gain.value=amount;return n}
 const compressor=link(a.createDynamicsCompressor(),a.destination)
 compressor.threshold.value=-14;compressor.ratio.value=5
 output=gain(0,compressor)
 function source(obj,dist){
 let n=link(a.createPanner(),output);n.panningModel='HRTF';n.distanceModel='inverse';n.refDistance=dist;n.maxDistance=65;n.rolloffFactor=1.15
 track.push([n,obj]);return n}
 let wreck=source(ship,6),engine=source(sub,3),reef=source(arch,5),song=source(whale,12)
 function filter(to,type,hz,Q=.7){let n=link(a.createBiquadFilter(),to);n.type=type;n.frequency.value=hz;n.Q.value=Q;return n}
 function osc(to,hz,amp){let n=link(a.createOscillator(),gain(amp,to));n.frequency.value=hz;n.start();return n}
 const pink=a.createBuffer(1,a.sampleRate*11,a.sampleRate),buf=pink.getChannelData(0)
 let b0=0,b1=0,b2=0
 for(let i=0;i<buf.length;i++){let w=Math.random()*2-1;b0=.99765*b0+w*.099046;b1=.963*b1+w*.2965164;b2=.57*b2+w*1.0526913;buf[i]=(b0+b1+b2+.1848*w)*.15}
 function current(to,hz,level,rate,offset){
 let f=filter(gain(level,to),'lowpass',hz),n=link(a.createBufferSource(),filter(f,'highpass',34));n.buffer=pink;n.loop=true;n.start(0,offset)
 osc(f.frequency,rate,hz*.39)}
 current(output,245,.56,.068,0);current(reef,615,.52,.168,3);current(engine,405,.18,.73,6)
 let motor=gain(.062,engine);osc(motor.gain,1.55,.009)
 for(let h of [56,112,168,224]){let n=osc(motor,h,56/h);osc(n.frequency,.23,h*.019)}
 const impulse=a.createBuffer(2,Math.floor(a.sampleRate*3.6),a.sampleRate)
 for(let k=0;k<2;k++){let x=impulse.getChannelData(k);for(let j=0;j<x.length;j++)x[j]=(Math.random()*2-1)*(1-j/x.length)**3.4}
 const verb=link(a.createConvolver(),filter(gain(.41,output),'lowpass',1300));verb.buffer=impulse
 function tone(to,start,len,hz,end,amp,kind='sine',wet=false){
 let env=gain(.00001,to),n=link(a.createOscillator(),env);n.type=kind
 if(wet)env.connect(verb)
 n.frequency.setValueAtTime(hz,start);n.frequency.exponentialRampToValueAtTime(end,start+len*.77)
 env.gain.setValueAtTime(.00001,start);env.gain.linearRampToValueAtTime(amp,start+len*.16);env.gain.exponentialRampToValueAtTime(.00001,start+len)
 n.start(start);n.stop(start+len+.05)}
 let nextCall=1,nextCreak=.47,nextPop=.12
 function schedule(){
 if(a.state!=='running')return
 let t=a.currentTime+.065
 if(t>=nextCall){let hz=135+Math.random()*54
 for(let i=1;i<=5;i++){tone(song,t,4.8,hz*i,hz*.61*i,.095/i,'sine',true);tone(song,t+3.6,2.2,hz*.59*i,hz*.91*i,.044/i,'sine',true)}
 nextCall=t+14+Math.random()*13}
 if(t>=nextCreak){for(let i=0;i<5;i++)tone(wreck,t+.17*i,1.2,92+i*7,64+i*6,.034,'triangle',true)
 nextCreak=t+5+Math.random()*6}
 if(t>=nextPop){let dest=Math.random()>.55?reef:wreck
 for(let i=0;i<4;i++){let hz=350+Math.random()*750;tone(dest,t+i*.114,.123,hz,hz*1.66,.024)}
 nextPop=t+.8+Math.random()*2.5}}
 setInterval(schedule,160);initialized=true
 }
 async function enable(){
 try{if(!ctx)ctx=new AudioContext();let ready=ctx.resume();if(!initialized)build();await ready
 output.gain.setTargetAtTime(muted?0:.74,ctx.currentTime,.08)
 button.classList.toggle('active',!muted);button.setAttribute('aria-pressed',String(!muted))}
 catch{note('Sound unavailable. Check audio permissions.')}}
 button.onclick=()=>{muted=!!ctx&&!muted;enable()}
 for(let element of [swim,vr])element.addEventListener('pointerdown',()=>{if(!muted)enable()})
 vr.addEventListener('click',()=>{if(!muted)enable()})
 return camera=>{
 if(!initialized||muted)return
 let t=ctx.currentTime,l=ctx.listener
 function xyz(o,key,v){o[key+'X'].setTargetAtTime(v.x,t,.024);o[key+'Y'].setTargetAtTime(v.y,t,.024);o[key+'Z'].setTargetAtTime(v.z,t,.024)}
 camera.matrixWorld.decompose(p,q,up);face.set(0,0,-1).applyQuaternion(q);up.set(0,1,0).applyQuaternion(q)
 if(l.positionX){xyz(l,'position',p);xyz(l,'forward',face);xyz(l,'up',up)}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(...face.toArray(),...up.toArray())}
 for(let [n,obj] of track){obj.getWorldPosition(p);if(n.positionX)xyz(n,'position',p);else n.setPosition(p.x,p.y,p.z)}
 }
}
