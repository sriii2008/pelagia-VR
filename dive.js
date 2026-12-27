import * as T from 'three'
const $=s=>document.querySelector(s),pi=Math.PI
for(const [id,d] of Object.entries({prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',hide:'M2 12Q12 -3 22 12Q12 27 2 12 M3 3L21 21',full:'M3 9V3H9 M15 3H21V9 M21 15V21H15 M9 21H3V15',gyro:'M8 3H16V21H8Z M5 8Q-6 14 12 14T19 8',ar:'M12 2L22 7V17L12 22L2 17V7Z M2 7L12 12L22 7 M12 12V22',vr:'M5 5H19Q22 5 22 9V16Q22 19 19 19H16L13 15H11L8 19H5Q2 19 2 16V9Q2 5 5 5 M7 11h1 M16 11h1'})){
let el=$('#'+id);el.title=el.ariaLabel||el.textContent;el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>')}
let timer
function note(s){clearTimeout(timer);$('output').textContent=s;timer=setTimeout(()=>$('output').textContent='',5500)}
$('#help').onclick=()=>note('Drag or use arrow keys to turn. Scroll to zoom. Tap the scene to restore controls. Gyro follows your phone. AR brings the fish into your room. VR opens a WebXR headset session.')
$('#hide').onclick=()=>{document.body.classList.add('clean');note('Tap the scene to restore controls')}
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('Fullscreen is unavailable in this browser.')}}
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const views=[['Coral Arch',0,5,0,.05],['Titan Wreck',21,-5,.14,.12],['Treasure Cove',16,17,0,-.28],['Jellyfish Drift',-19,18,0,.1],['Whale Passage',-20,-10,0,.23]]
let r=null
try{r=new T.WebGLRenderer({alpha:true,antialias:true})}catch{}
const c=r?.domElement||document.createElement('canvas'),scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.05,240),V=T.Vector3,{sin,cos,abs,pow}=Math
document.body.prepend(c)
if(r){r.xr.enabled=true;r.xr.setReferenceSpaceType('local');r.setPixelRatio(Math.min(devicePixelRatio,1.5))}
function size(){if(r?.xr.isPresenting)return;cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?85:68;cam.updateProjectionMatrix();if(r)r.setSize(innerWidth,innerHeight);else{c.width=innerWidth;c.height=innerHeight}}
onresize=size;size()
function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const rig=group(scene),world=group(scene),life=group(scene);rig.add(cam)
let index=0,yaw=0,pitch=.05,target=0,up=.05,drag,gyro=false,base=null,arMode=false
function go(n){index=(n+5)%5;let [name,x,z,a,b]=views[index];target=yaw=a;up=pitch=b;rig.position.set(x,3,z);rig.rotation.y=0;$('h1').textContent=name;$('#count').textContent='DIVE  0'+(index+1)+'   /   05';$('#dots').innerHTML=views.map((_,j)=>'<i class="'+(j===index?'on':'')+'"></i>').join('');base=null}
go(0);$('#prev').onclick=()=>go(index-1);$('#next').onclick=()=>go(index+1)
scene.fog=new T.FogExp2(0x06394c,.037)
scene.add(new T.HemisphereLight(0xe0ffff,0x549baa,1.75))
let sun=new T.DirectionalLight(0xfff8da,2.35);sun.position.set(-5,10,4);scene.add(sun)
let seed=614,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),time={value:0}
const tex=new T.TextureLoader().load('reef.png');tex.colorSpace=T.SRGBColorSpace
const sea=new T.Mesh(new T.SphereGeometry(145,88,52),new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false}))
sea.scale.x=-1;sea.rotation.y=-pi;world.add(sea)
sea.material.onBeforeCompile=s=>{s.uniforms.clock=time;s.fragmentShader='uniform float clock;\n'+s.fragmentShader.replace('#include <map_fragment>',`
vec2 u=vMapUv;float t=clock*.53;
u+=vec2(sin(u.y*160.+t*1.4)+cos(u.x*90.+t),cos(u.x*132.+u.y*190.-t))*0.0045*smoothstep(.37,.8,u.y);
diffuseColor*=texture2D(map,u);
float shafts=sin(160.*u.x+2.*sin(t*.35+u.x*50.))+sin(325.*u.x+t*.26);
diffuseColor.rgb+=vec3(.035,.08,.08)*pow(.5+.25*shafts,3.)*smoothstep(.3,.7,u.y);`)}

import {optics,shafts} from './optics.js'
const {material,sets}=optics(r,time,scene),solid=material()
const glass=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide,emissive:0x552685,shininess:55})
function mesh(p,g,color,x=0,y=0,z=0,m=solid){
let a=g.attributes.position,cs=new Float32Array(a.count*3),col=new T.Color()
for(let i=0;i<a.count;i++){col.set(typeof color==='function'?color(a.getX(i),a.getY(i),a.getZ(i)):color);col.toArray(cs,i*3)}
g.setAttribute('color',new T.BufferAttribute(cs,3));let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
function oval(p,col,x,y,z,a,b,d,m=solid,q=12){let o=mesh(p,new T.SphereGeometry(1,r?(p.userData.lite?5:q):q>20?22:8,r?(p.userData.lite?4:Math.max(6,q/2)):q>20?12:5),col,x,y,z,m);o.scale.set(a,b,d);return o}
function box(p,col,x,y,z,a,b,d){return mesh(p,new T.BoxGeometry(a,b,d),col,x,y,z)}
function rod(p,col,A,B,a,b=a){let v=new V(...A),w=new V(...B),dir=w.clone().sub(v),mid=v.lerp(w,.5),o=mesh(p,new T.CylinderGeometry(b,a,dir.length(),r?6:4),col,...mid.toArray());o.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize());return o}
function join(g){if(!r)return;let all=g.children.filter(o=>o.material===solid);if(all.length<2)return;let gs=all.map(o=>{o.updateMatrix();let h=o.geometry;if(!h.index)h.setIndex(Array.from({length:h.attributes.position.count},(_,i)=>i));if(!h.attributes.uv)h.setAttribute('uv',new T.BufferAttribute(new Float32Array(h.attributes.position.count*2),2));return h.applyMatrix4(o.matrix)});g.remove(...all);g.add(new T.Mesh(mergeGeometries(gs),solid))}
const anim=[]
function eyes(p,x,y,z,s){for(let h of [-1,1]){oval(p,0xe1b353,x,y,h*z,s,s,s*.58);oval(p,0x051521,x+.08*s,y,h*(z+.3*s),s*.78,s*.82,s*.45);oval(p,0xffffff,x+.31*s,y+.34*s,h*(z+.7*s),s*.2,s*.2,s*.12)}}
function grid(n,m,fn){
 let a=[],uv=[],ix=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
 let u=i/n,v=j/m; a.push(...fn(u,v));uv.push(u,v)
 if(i&&j){let k=i*(m+1)+j;ix.push(k-m-2,k-1,k,k-m-2,k,k-m-1)}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
function curve(points){return new T.CatmullRomCurve3(points.map(p=>new V(...p)))}
function ribbon(parent,col,points,width,thickness,axis='y',mat=solid){
 let path=curve(points),g=grid(r?(parent.userData.lite?5:16):7,r?(parent.userData.lite?4:8):5,(u,v)=>{
 let p=path.getPoint(u),q=2*pi*v,taper=Math.pow(1-u,.68)*(.58+.54*sin(u*pi))
 p.x+=width*taper*cos(q);p[axis]+=thickness*taper*sin(q)
 return p.toArray()})
 return mesh(parent,g,col,0,0,0,mat)
}
function filament(parent,points,radius,col,mat=solid,n=12){
 return mesh(parent,new T.TubeGeometry(curve(points),r?n:5,radius,r?5:3),col,0,0,0,mat)}
const swimmers=[material(4,'swim',.49),material(5,'swim',.56),material(5,'fluke',.51)]
function swimmer(type,len,small=false){
 let f=group(life),wh=type==='whale',dol=type==='dolphin',sh=type==='shark',big=wh||dol||sh,flat=wh||dol,angel=type==='angel',gold=type==='gold',blue=type==='tang',h=wh?.135:big?.11:angel?.308:blue?.224:.185,w=big?h*.91:.088,back=wh?0x425977:dol?0x7199ad:sh?0x637e8d:blue?0x2161f4:angel?0xffcf24:0xff7714
 f.userData.lite=small
 // Nose, shoulder, belly and narrowing caudal peduncle
 let profile=curve(wh?[[.51,.02,0],[.49,.42,.59],[.38,.82,.94],[.18,1,1],[-.08,.78,.69],[-.32,.4,.29],[-.52,.117,.138]]:big?[[.5,.02,0],[.46,.38,.44],[.33,.85,.86],[.13,1,1],[-.13,.77,.71],[-.37,.32,.27],[-.5,.145,.12]]:[[.5,.02,.02],[.426,.44,.58],[.27,.898,.94],[.08,1,1],[-.18,.79,.77],[-.38,.33,.3],[-.48,.186,.13]])
 let geo=grid(r?(big?80:small?17:40):big?56:small?14:24,r?(big?40:small?9:18):big?28:small?8:12,(u,v)=>{
 let p=profile.getPoint(u),a=2*pi*v,d=wh&&cos(a)<-.26&&p.x>.04?1+.025*sin(a*44+p.x*3):1
 return [p.x,p.y*h*cos(a)*d,w*p.z*sin(a)*d]})
 let torso=mesh(f,geo,(x,Y,Z)=>{
 let y=Y/h,C=back
 if(big){if(y<-.18+.07*sin(x*9))C=wh&&sin(Math.atan2(Z,Y)*44+x*3)>.3?0xabc3cd:0xe4efec;else if(wh&&sin(x*260+Z*267)>.91)C=0x587599}
 else if(angel){let k=sin(17*x+1.3*y);C=k>.08?0x102136:x<-.21||x>.27?0xffc62d:0xfffbe5}
 else if(blue){if(abs(y-.25*sin(x*6))<.17||y>.63)C=0x091a49}
 else if(type==='sunfish')C=y<-.35?0xffce6c:0xff8415
 else{let k=abs(sin(10*x+.6*y));C=k<.32?0xfff6dd:k<.46?0x4b1914:y<-.44?0xffbc48:back}
 return new T.Color(C).multiplyScalar(.94+.1*y+rand()*.05)})
 if(!r)torso.material=swimmers[big?1:0]
 let fin=blue?0xffda16:gold?0xffa729:angel?0xffce36:back
 for(let s of [-1,1]){
 let l=wh?.44:big?.25:.154
 ribbon(f,wh?0xc7e0dd:fin,[[.16,-.021,s*w*.61],[.105,-.044,s*l*.52],[.014,-.064,s*l*.75],[-.121,-.116,s*l]],wh?.075:.091,.016)
 let q=(sh&&s>0?.271:big?.18:.215)*s
 ribbon(f,fin,flat?[[-.48,0,0],[-.524,0,q*.43],[-.546,.012,q*.78],[-.623,.006,q]]:[[-.473,0,0],[-.533,q*.37,0],[-.57,q*.74,.007],[-.65,q,0]],big?.059:.095,.014,flat?'y':'z')
 if(sh){
 ribbon(f,back,[[-.26,-.041,.025*s],[-.316,-.076,.065*s],[-.384,-.111,.085*s]],.056,.006)
 filament(f,[[.417,-.021,.061*s],[.23,-.014,.106*s],[-.11,-.003,.074*s],[-.39,.001,.024*s]],.0019,0xb3cdd3)
 }
 if(!flat&&!small)for(let j=0;j<(sh?5:1);j++){let x=.254-j*.016
 filament(f,[[x,.28*h,s*w*.889],[x-.024,0,s*w*.949],[x-.017,-h*.33,s*w*.871]],big?.0021:.0038,sh?0x293f47:0x8a5927)}
 if(!small)filament(f,[[.498,-.008,s*.006],[.462,-.019,s*w*.39],[.399,-.028,s*w*.63]],big?.0026:.003,0x172938)
 }
 let top=angel?.485:big?wh?.14:.238:.241
 ribbon(f,angel?0x192644:back,[[0,h*.65,0],[-.033,h*.95,0],[-.081,top*.81,0],[-.167,top,0]],.141,.018,'z')
 if(!big)ribbon(f,fin,[[.01,-.14,0],[-.108,-.17,0],[-.288,angel?-.408:-.224,0]],.134,.009,'z')
 if(dol)mesh(f,grid(19,15,(u,v)=>{let rad=.034*Math.sqrt(1-u**5)*(1-.4*u);return [.426+.161*u,-.023+rad*.68*cos(v*2*pi),rad*sin(v*2*pi)]}),back)
 if(wh)for(let s of [-1,1]){
 filament(f,[[.501,-.018,.024*s],[.463,-.044,.085*s],[.37,-.039,.111*s],[.265,-.031,.118*s]],.0035,0x142234)
 for(let k=0;k<6;k++){let x=.28+.024*k;filament(f,[[x,-.025,.115*s],[x-.026,-.079,.082*s],[x-.085,-.119,.026*s]],.0015,0x516a74)}}
 eyes(f,wh?.26:big?.368:.303,big?.005:.038,wh?.117:big?.077:.078,big?.011:.036)
 join(f);f.scale.setScalar(len)
 if(r)f.children[0].material=swimmers[flat?2:big?1:0]
 else for(let child of f.children){let body=child.geometry.attributes.position,raw=body.array.slice()
 anim.push(t=>{for(let i=0;i<raw.length;i+=3){let x=raw[i],v=Math.max(0,.12-x);body.array[i+(flat?1:2)]=raw[i+(flat?1:2)]+sin(t*(big?2:5)+5*x+f.position.x*.4)*v*v*.336}body.needsUpdate=true})}
 return f}
function orbit(f,x,y,z,a,b,speed,phase,beat){
anim.push(t=>{let u=t*speed+phase;f.position.set(x+a*sin(u),y+.36*sin(2*u+phase),z+b*cos(u));f.rotation.order='YXZ';f.rotation.y=Math.atan2(b*sin(u),a*cos(u));f.rotation.z=.08*cos(2*u+phase);f.userData.bend?.(t*beat+phase)})}
const whale=swimmer('whale',11),arch=group(world,0,2.6,-7.95)
orbit(whale,-21,6.3,-24,10,5,.094,-.35,1.1)
for(let i=0;i<3;i++)orbit(swimmer('dolphin',2.6),-22+i*2,3.7+i*.6,-18-i,7,3,.23,.38*i,3.6)
for(let i=0;i<2;i++)orbit(swimmer('shark',3.1),-8+i*16,6.01+i*.58,-16,5,2,.15,i*3,2.6)
for(let i=0;i<2;i++){
 let ray=group(life),skin=material(5,'',.48)
 for(let s of [-1,1]){
 let wing=mesh(ray,grid(40,19,(u,v)=>{
 let w=Math.pow(1-u,.71),x=.73-.98*u-v*(1.59-.61*u)*w
 return [x,.17*sin(v*pi)*w-.096*u,s*u*1.93]}),(x,y,z)=>abs(z)<.72&&x>.12&&abs(z)>.28?0xd7ede9:0x16394a,0,0,0,skin)
 let pos=wing.geometry.attributes.position,orig=pos.array.slice()
 anim.push(t=>{for(let j=0;j<pos.count;j++){let u=abs(orig[3*j+2])/1.93;pos.setY(j,orig[j*3+1]+.72*u**1.51*sin(t*1.46-2.53*u+i+.63*orig[j*3]))}pos.needsUpdate=true;wing.geometry.computeVertexNormals()})
 ribbon(ray,0x204254,[[.59,.01,.33*s],[.769,-.05,.34*s],[.91,-.08,.27*s]],.131,.052,'y',skin)
 }
 eyes(ray,.59,.063,.39,.041)
 filament(ray,[[-.57,.03,0],[-1.21,.008,.016],[-2.12,-.14,.15]],.018,0x153245)
 orbit(ray,...(i?[13,7.6,-11,5,2.4,.143,1.4,1]:[-2,8.31,-5,5.4,2.3,.124,3.4,1]))}
const schools=[]
for(let [type,x,y,z,count,length,path] of [
 ['angel',-2,2.1,-5,16,.52,[[-2,2,-4],[-1.4,2.2,-8],[-2,3,-11],[1,3.3,-13],[2,2.8,-8],[.46,1.79,-5]]],
 ['gold',2.5,4,-6,15,.43,[[3,3.8,-4],[1.9,4.2,-8],[.3,4.34,-11],[-1.7,4.12,-8],[-2,4,-4],[.1,4.3,-2]]],
 ['sunfish',-6,3,-15,15,.46],['tang',9,2.4,-13,18,.54,[[12,2.8,-9.4],[8,2.4,-11],[5.8,3.3,-14],[8.4,4.88,-17],[11,5,-13],[14,3,-10.3]]],
 ['angel',-18,2.5,-16,15,.51],['tang',14,2,11,16,.52],['gold',-15,3,7,15,.44]]){
 const lane=curve(path||[[x-2,y,z],[x,y+.53,z+2],[x+3,y,z],[x,y-.33,z-2]])
 lane.closed=true;let travel=0
 let fish=[],inst=null,near,far
 if(r){let proto=swimmer(type,1),o=proto.children[0];life.remove(proto);near=o.geometry;let low=swimmer(type,1,true);life.remove(low);far=low.children[0].geometry;inst=new T.InstancedMesh(near,o.material,count);inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.boundingSphere=new T.Sphere(new V(x,y,z),12);life.add(inst)}
 for(let i=0;i<count;i++){
 let obj=r?new T.Object3D():swimmer(type,length,true);obj.scale.setScalar(length*(.67+rand()*.47))
 obj.position.set(x+rand()*3-1.5,y+rand()*1.7-.85,z+rand()*2-1);fish.push({obj,vel:new V(.48,.02,rand()*.23),acc:new V()})}
 let delta=new V(),goal=new V(),avg=new V()
 schools.push((t,dt)=>{
 travel=(travel+dt*.85/lane.getLength())%1;lane.getPointAt(travel,goal)
 for(let a of fish){
 let p=a.obj.position;avg.set(0,0,0);a.acc.subVectors(goal,p).multiplyScalar(1.21)
 for(let b of fish){if(a===b)continue
 delta.subVectors(p,b.obj.position);let d=delta.lengthSq()
 if(d<.42)a.acc.addScaledVector(delta,.45/(.07+d))
 if(d<6)avg.add(b.vel)}
 a.acc.addScaledVector(avg,.042).addScaledVector(a.vel,-1.12)
 delta.subVectors(p,rig.position);if(delta.lengthSq()<5)a.acc.addScaledVector(delta,1.17)
 a.acc.y+=(goal.y-p.y)*.74;a.acc.clampLength(0,1.4)}
 fish.forEach(({obj,vel,acc},i)=>{
 vel.addScaledVector(acc,dt).clampLength(.21,1.52);obj.position.addScaledVector(vel,dt)
 obj.rotation.set(.07*sin(t+i),Math.atan2(-vel.z,vel.x),Math.asin(T.MathUtils.clamp(vel.y/vel.length(),-.46,.46)),'YXZ')
 if(inst){obj.updateMatrix();inst.setMatrixAt(i,obj.matrix)}})
 if(inst){inst.boundingSphere.center.copy(goal);inst.boundingSphere.radius=5;inst.instanceMatrix.needsUpdate=true;inst.geometry=!arMode&&rig.position.distanceToSquared(inst.boundingSphere.center)>(pressure>48?36:95)?far:near}})
}
const shellMat=material(3,'',.52),skinMat=material(6,'',.62)
for(let i=0;i<5;i++){
 let f=group(life)
 let shell=grid(r?52:20,r?48:16,(u,v)=>{let a=v*2*pi,b=u*pi,rad=sin(b)*(1-.12*cos(b))
 return [.661*cos(b),rad*cos(a)*(.19+.1*cos(a))+.015,rad*sin(a)*.496]})
 mesh(f,shell,(x,y,z)=>y<0?0xead39f:0xffffff,0,0,0,shellMat)
 let neck=grid(r?32:12,r?28:12,(u,v)=>{let p=.47+u*.42,k=(.135+.048*sin(u*pi))*Math.min(1,Math.sqrt(1-u)*2.12)
 return [p,.012+.052*u+k*cos(v*2*pi)*.86,k*sin(v*2*pi)]})
 mesh(f,neck,0xffffff,0,0,0,skinMat);eyes(f,.755,.1,.158,.039)
 for(let s of [-1,1]){
 filament(f,[[.846,.014,s*.1],[.808,.019,s*.143],[.775,.012,s*.158]],.005,0x25170d)
 let fl=group(f,.315,-.028,s*.324)
 ribbon(fl,0xffedce,[[0,0,0],[.083,-.053,.26*s],[-.047,-.081,.64*s],[-.294,-.035,.94*s]],.16,.048,'y',skinMat)
 ribbon(f,0xffebcb,[[-.37,-.025,.24*s],[-.534,-.043,.429*s],[-.743,-.035,.483*s]],.144,.042,'y',skinMat)
 filament(f,[[.883,.032,.025*s],[.837,.015,.109*s],[.76,.017,.157*s]],.0055,0x452813)
 anim.push(t=>{let a=t*1.58+i;fl.rotation.x=s*(.16+.68*sin(a));fl.rotation.y=s*.26*cos(a);fl.rotation.z=.17*sin(a+.8)})}
join(f);f.scale.setScalar(1.13);orbit(f,...[[0,3.45,-3,2.5,1,.145,0,1],[-5,2,-15,4,3,.19,2,1],[19,2,11,3,2,.17,3,1],[12,2.56,1.7,3.8,2.4,.159,.31,1],[13.9,2.89,.3,3.8,2.4,.159,.58,1]][i])}
function glowSprite(){
 let data=new Uint8Array(64*64*4)
 for(let j=0;j<4096;j++){let d=Math.hypot(j%64-31.5,(j>>6)-31.5)/32;data.set([255,255,255,Math.floor(255*Math.max(0,1-d)**2)],j*4)}
 let m=new T.DataTexture(data,64,64);m.magFilter=T.LinearFilter;m.needsUpdate=true;return m}
const halo=glowSprite()
const veil=material(-1,'tendril',.42);veil.transparent=true;veil.opacity=.68;veil.depthWrite=false;veil.emissive.set(0x733385);veil.forceSinglePass=true
const bellMat=new T.MeshPhysicalMaterial({vertexColors:true,transparent:true,opacity:.59,roughness:.19,clearcoat:.61,emissive:0x714698,depthWrite:false,side:T.DoubleSide})
bellMat.forceSinglePass=true
for(let i=0;i<12;i++){
 let g=group(life),x=(i<9?-19:5)+rand()*10-5,y=1.9+rand()*4,z=i<9?6+rand()*6:-14+rand()*4
 let bell=mesh(g,grid(r?16:10,r?80:38,(u,v)=>{
 let a=2*pi*v,b=u*1.84,d=.61*sin(b)*(1+.029*cos(a*16))
 return [d*cos(a),.395*cos(b)+.064*sin(16*a)*u**4,d*sin(a)]}),(x,y,z)=>y<-.074||sin(Math.atan2(x,z)*16)>.86?0xffdcff:0x80cfff,0,0,0,bellMat)
 let fringe=group(g)
 for(let j=0;j<(r?18:8);j++){
 let a=j*2.4,l=.76+rand()*1.29,d=j%4?.45:.18
 filament(fringe,Array.from({length:7},(_,k)=>[d*cos(a)+.082*sin(k*1.9+j),-k*l/6,d*sin(a)+.061*cos(k*1.38+j)]),j%4?.008:.033,j%4?0xb997ff:0xffa8de)}
 join(fringe);for(let q of fringe.children)q.material=veil
 let glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xeb91ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));glow.scale.set(2.44,2.44,1);g.add(glow)
 g.scale.setScalar(.51+rand()*.64)
 anim.push(t=>{let k=sin(t*2.15+i),rise=sin(.24*t+i);g.position.set(x+.65*sin(.33*t+i),y+1.12*rise-.128*k,z+.42*cos(.42*t));bell.scale.set(1-.16*k,.92+.16*k,1-.16*k);fringe.rotation.z=.16*sin(t+i);glow.material.opacity=.46+.18*k;g.rotation.z=.12*cos(t*.69+i)})}
for(let i=0;i<6;i++){
let lob=i%2,g=group(life),red=lob?0xad371c:0xe5501a
oval(g,red,0,.23,0,.38,.176,.285)
if(lob)for(let k=0;k<6;k++)oval(g,k%2?0xd2421e:0xf46e35,0,.205-.019*k,-.25-k*.109,.25-k*.018,.125,.112)
for(let s of [-1,1]){
oval(g,0x192535,s*.146,.37,.202,.047,.055,.048)
if(lob)rod(g,0xff9e55,[s*.12,.33,.24],[s*.64,.62,1.23],.015,.003)
for(let k=0;k<4;k++){let leg=group(g,s*.22,.19,.1-.129*k)
rod(leg,red,[0,0,0],[s*.31,.085,.06-k*.035],.04,.027);rod(leg,0xf47734,[s*.31,.085,.06-k*.035],[s*.476,-.19,.11-k*.091],.029,.009)
join(leg);anim.push(t=>leg.rotation.y=.25*sin(t*6+k*2+s+i))}
let claw=group(g,.26*s,.23,.14);rod(claw,red,[0,0,0],[s*.19,.055,.234],.05,.065)
oval(claw,red,.21*s,.09,.29,.13,.105,.165)
for(let k of [-1,1])rod(claw,0xff8d51,[.21*s,.09+k*.055,.35],[.195*s,.09+k*.076,.538],.048,.006)
join(claw);anim.push(t=>claw.rotation.x=.28*sin(2*t+i+s))}
join(g);g.rotation.y=lob?.9:0
anim.push(t=>g.position.set((i<4?14+i*1.38:i===4?-3:3)+sin(t*.36+i)*.87,0,i<4?11.6+i*.42:-1.2+.44*cos(t*.3+i)))}
// Sand, reefs and branching colonies
const stone=material(0),sand=material(1),iron=material(2),wood=material(7),grass=material(-1,'grass')
iron.roughness=.85;iron.metalness=.4
// Shared elevation for terrain, bottom-dwelling species and salvage.
function height(x,z){
 const dx=x-18.9,dz=z+17.9,u=dx*cos(.31)-dz*sin(.31),v=dx*sin(.31)+dz*cos(.31)
 const bank=(1.52+.36*cos(.62*u)+.11*sin(2*u+v)+.14*cos(2.5*v))*Math.exp(-((u/10)**4+(v/5.29)**2))
 const dunes=Math.exp(-(((x-12)/7.8)**4+((z+2)/8.6)**4))*(.44+.26*sin(x*.88+sin(z*.65))+.14*cos(z*1.3+x*.53))
 let d=Math.hypot(x,z)
 return -.06+.036*sin(z*1.7+sin(x*.84))+bank+dunes+T.MathUtils.smoothstep(d,24,39)*(.69+.44*cos(x*.5+z*.24)+.27*sin(z*.8))
}
let disk=grid(r?212:112,r?88:58,(u,v)=>{
 const a=2*pi*u,d=v<.78?v*53:41.34+(v-.78)*274
 let x=d*cos(a),z=d*sin(a)
 return [x,height(x,z),z]})
let floor=mesh(world,disk,0xfff6df,0,0,0,sand)
let fp=disk.attributes.position
for(let k=0;k<fp.count;k++)disk.attributes.uv.setXY(k,fp.getX(k)/5.3,fp.getZ(k)/5.3)
// Closed silhouettes. The skirts meet below the sand even at the lowest saddle.
for(let i=0;i<3;i++){
 const wall=grid(240,10,(u,v)=>{
 let a=u*2*pi,phase=4*i
 let peak=5.3+i*2.8+2.1*sin(7*a+phase)+1.17*cos(19*a+phase)+.87*sin(48*a)+.33*sin(103*a+phase)
 let d=42+i*11+2.44*sin(5*a+phase)+1.22*cos(31*a)+.64*sin(48*a+v*7)+5.1*(v-.24)**2
 return [d*cos(a),-2+v*Math.max(6,peak+2),d*sin(a)]})
 let ridge=mesh(world,wall,(x,y,z)=>new T.Color([0x518582,0x326675,0x174f65][i]).multiplyScalar(.53+.04*y),0,0,0,stone)
 ridge.userData.ridge=true
 for(let k=0;k<wall.attributes.uv.count;k++)wall.attributes.uv.setXY(k,wall.attributes.uv.getX(k)*34,wall.attributes.uv.getY(k)*2)
}
let pad=document.createElement('canvas');pad.width=pad.height=64;let paintShadow=pad.getContext('2d'),fade=paintShadow.createRadialGradient(32,32,0,32,32,32);fade.addColorStop(0,'#003946bb');fade.addColorStop(1,'#00394600');paintShadow.fillStyle=fade;paintShadow.fillRect(0,0,64,64)
let shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,opacity:.56,depthWrite:false})
function footprint(p,x,z,w,d){let o=new T.Mesh(new T.PlaneGeometry(2,2),shadowMat);o.rotation.x=-pi/2;o.position.set(x,height(x,z)+.05,z);o.scale.set(w,d,1);p.add(o);return o}
function shade(p,x,z,w,d){footprint(p,x,z,w,d)}
function coral(p,x,y,z,size){
let co=[0xff6940,0xe74375,0x9853cf,0xffb329,0xff9782][Math.floor(rand()*5)]
let g=group(p,x,y,z);g.scale.setScalar(size)
for(let j=0;j<(r?6:4);j++){let a=j*2.4,h=.29+.65*rand(),X=.51*cos(a),Z=.42*sin(a)
rod(g,co,[0,0,0],[X,h*.65,Z],.079,.045)
for(let k of [-1,1])rod(g,co,[X,h*.65,Z],[X+k*.147,h+.15*rand(),Z+.082*k],.054,.02)}
join(g);if(r){let child=g.children[0];child.position.copy(g.position);child.scale.copy(g.scale);p.add(child);p.remove(g)}}
function reef(x,y,z,s){let p=group(world,x,y,z);p.userData.radius=s;let o=mesh(p,new T.IcosahedronGeometry(1,r?7:4),(x,y,z)=>0xffede0)
o.material=stone;let vertices=o.geometry.attributes.position
for(let k=0;k<vertices.count;k++){
let a=vertices.getX(k),b=vertices.getY(k),d=vertices.getZ(k),u=1+.09*sin(a*9+b*4)*cos(7*d)+.07*cos(b*17-d*9)+.042*sin(a*27+d*11)
vertices.setXYZ(k,a*u,b*u,d*u)}
o.geometry.computeVertexNormals()
o.scale.set(s*1.17,s,s*.94);o.rotation.z=rand()*.58
if(y<s)shade(world,x,z,s*1.44,s*1.08)
for(let j=0;j<(r?5:3);j++){let a=j*2.4+rand()*1.4;
if(!r)coral(p,cos(a)*s*.77,s*(.53+rand()*.23),sin(a)*s*.72,.36+s*rand()*.54)
for(let n=0;n<(r?2:1);n++)oval(p,[0xf19846,0xc25482,0x49a99a][j%3],cos(a)*s,s*(.14+n*.13),sin(a)*s,.39*s,.033*s,.31*s).rotation.z=sin(a)*.22}
join(p)}
for(let i=0;i<=18;i++){let a=i*pi/18;reef(5.66*cos(a),6.82*sin(a),-7.95+.37*sin(a*5),1.15+rand()*.77)}
for(let [x,z,s] of [[-5.3,-2,1.64],[5.5,-2.8,1.82],[-4,1,1.12],[4,1,.94],[-12,-18,2],[23,-11,1.5],[12,10,1.3],[20,11,1.36],[-25,10,2],[-14,9,1.5]])reef(x,0,z,s)
for(let j=0;j<14;j++)reef(34*sin(j*.83),0,34*cos(j*.83),1.7+rand()*2)
function colony(){
 let g=group(world)
 function branch(start,dir,len,rad,depth){
 let end=start.clone().addScaledVector(dir,len),mid=start.clone().lerp(end,.54);mid.x+=.05
 let stem=new T.TubeGeometry(curve([start.toArray(),mid.toArray(),end.toArray()]),3,rad,4)
 let p=stem.attributes.position
 for(let j=0;j<p.count;j++){let u=Math.floor(j/5)/3,center=stem.parameters.path.getPointAt(u),v=new V().fromBufferAttribute(p,j).lerp(center,u*(depth?.34:.86));p.setXYZ(j,v.x,v.y,v.z)}
 mesh(g,stem,(x,y,z)=>new T.Color(0xffffff).multiplyScalar(.28+.81*Math.min(1,y)))
 if(depth)for(let h of [-1,1])branch(end,new V(dir.x*.64+h*(.26+rand()*.54),.75+rand()*.35,dir.z*.56+rand()-.5).normalize(),len*.71,rad*.63,depth-1)}
 for(let k=0;k<3;k++)branch(new V(),new V(.74*cos(k*1.66),.75,.74*sin(k*1.66)).normalize(),.51,.063,2)
 join(g);world.remove(g);return g.children[0].geometry}
let batches=[],patches=[]
function scatter(geo,mat,capacity){
 let o=new T.InstancedMesh(geo,mat,capacity),aux=new T.Object3D();o.count=0;world.add(o);batches.push(o)
 return (x,y,z,w,h,d,co,angle=0)=>{aux.position.set(x,y,z);aux.rotation.set(0,rand()*6.28,angle);aux.scale.set(w,h,d);aux.updateMatrix();o.setMatrixAt(o.count,aux.matrix);o.setColorAt(o.count++,new T.Color(co))}}
if(r){
 const antler=scatter(colony(),solid,410)
 const brainGeo=grid(19,32,(u,v)=>{let b=u*pi,a=v*2*pi,d=1+.049*sin(36*b+4*sin(8*a+5*b));return [d*sin(b)*cos(a),d*cos(b),d*sin(b)*sin(a)]})
 const brain=scatter(mesh(new T.Group(),brainGeo,(x,y,z)=>sin(25*y+4*sin(x*10+z*4))>.2?0xfff9c8:0x876b45).geometry,solid,84)
 const kelp=scatter(mesh(new T.Group(),grid(16,2,(u,v)=>[(v-.5)*.31*sin(pi*u)**.49+.19*sin(u*7),u,.064*cos(u*14+v)]),(x,y)=>new T.Color(0xfffab1).multiplyScalar(.34+y)).geometry,grass,640)
 const stalk=grid(10,6,(u,v)=>{let d=.026+.016*sin(u*2)+.034*Math.exp(-((u-.9)**2)*210);return [d*cos(v*pi*2)+.11*u*u,u*.73,d*sin(v*pi*2)]})
 const anemone=scatter(mesh(new T.Group(),stalk,(x,y)=>y>.58?0xffe9ae:0xef749c).geometry,grass,560)
 for(let p of world.children.filter(g=>g.userData.radius)){
 let {x,y,z}=p.position,s=p.userData.radius
 for(let j=0;j<8;j++){let a=j*2.4+rand(),h=rand()*.78+.12,d=Math.sqrt(1-h*h)*s*.97,l=.38+s*rand()*.51
 antler(x+cos(a)*d,y+h*s,z+sin(a)*d,l,l,l,[0xff8049,0xeb4e71,0xab6aff,0xf8bb46,0xf89165][j%5],.35*sin(a))}
 brain(x+.49*s,y+.64*s,z+.45*s,s*.43,s*.39,s*.45,0xf2bc72)}
 for(let [x,z] of [[-6,-4],[7,-6],[-4,1],[5,1],[13,11],[19,10],[-14,6],[-23,8],[18,-14],[-12,-19],[9,-16],[-5,-16]]){
 for(let i=0;i<39;i++)kelp(x+rand()*3-1.5,0,z+rand()*2,1,1+rand()*3.56,1,i%2?0x539950:0x97ae42,rand()*.33-.16)
 for(let i=0;i<40;i++)anemone(x*.91+.34*sin(i*3.65)*rand(),0,z+1+.35*cos(i*3.65)*rand(),1,.38+rand()*.81,1,0xffdfbd,rand()*.85-.42)}

 for(let o of batches){
   let cells=new Map(),m=new T.Matrix4(),tint=new T.Color()
   for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,m);let key=Math.floor(m.elements[12]/10)+','+Math.floor(m.elements[14]/10)
     if(!cells.has(key))cells.set(key,[]);cells.get(key).push(i)
   }
   world.remove(o)
   for(let members of cells.values()){
     let patch=new T.InstancedMesh(o.geometry,o.material,members.length)
     members.forEach((j,i)=>{o.getMatrixAt(j,m);o.getColorAt(j,tint);patch.setMatrixAt(i,m);patch.setColorAt(i,tint)})
     patch.computeBoundingSphere();patch.boundingSphere.radius+=.8;world.add(patch)
     patches.push([patch,o===batches[0]?24:20])
   }
 }

}
// Open chest, coins, hull and research sub
let chest=group(world,16,0,10)
box(chest,0x71371b,0,.54,0,2.65,1.08,1.46)
let lid=group(chest,0,1,-.69);lid.rotation.x=-1.2
box(lid,0x71371b,0,0,.71,2.65,.18,1.42)
for(let x of [-1.22,0,1.22]){box(chest,0xe49936,x,.58,0,.13,1.18,1.51);box(lid,0xe49936,x,0,.72,.13,.26,1.48)}
for(let j=0;j<100;j++){let x=rand()*2.5-1.25,z=rand()*1.25-.61
oval(chest,j%4?0xffbf24:0xffe780,x,j<73?1.12+rand()*.22:.05,j<73?z:z+1.47,.128,.035,.125).rotation.z=rand()*.5}
join(chest);shade(world,16,10,1.88,1.2)

const ship=group(world,18.9,-.36,-17.9)
ship.rotation.set(pi/10,.31,0,'YXZ')
function breadth(x){return 3.07*pow(Math.max(.0001,1-pow(abs(x)/10,x<0?2.16:3.3)),x<0?.83:.52)}
function deckY(x){return 4.35+.47*(x/10)**4+.08*sin(x*2)}
for(let s of [-1,1]){
 let hull=mesh(ship,grid(90,17,(u,v)=>{
 let x=20*u-10;return [x,deckY(x)*v-.33*(1-v),s*breadth(x)*(.51+.49*sin(v*1.76))]}),(x,y)=>y<1.6?0x9b5d46:0xcbdae0,0,0,0,iron)
 let uv=hull.geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*8,uv.getY(k)*2)
 for(let j=0;j<26;j++){let x=-8.7+j*.69,z=s*breadth(x)
 let Z=z*.992
 let rim=mesh(ship,new T.TorusGeometry(.147,.026,5,18),0x99603a,x,3.43,Z);rim.rotation.y=-s*Math.atan((breadth(x+.05)-breadth(x-.05))*10)
 let hole=mesh(ship,new T.CircleGeometry(.142,20),0x071a25,x,3.43,Z);hole.rotation.copy(rim.rotation)
 if(j%2===0){
 let pts=[]
 for(let k=0;k<=10;k++){let v=.21+k*.073,y=deckY(x)*v-.33*(1-v),w=z*(.51+.49*sin(v*1.76))+s*.013
 pts.push([x,y,w]);if(r)oval(ship,0x936343,x,y,w,.028,.028,.031,solid,6)}
 filament(ship,pts,.018,0x4d392e)}

 if(j%6!==0)rod(ship,0x70543f,[x,deckY(x),z*.99],[x,deckY(x)+.42,z*.99],.019)
 if(j%6>0)rod(ship,0x795a41,[x,deckY(x)+.42,z*.99],[x-.69,deckY(x-.69)+.42,s*breadth(x-.69)*.99],.014)
 if(r)for(let j=0;j<5;j++)oval(ship,0xb9aa87,x+rand()*.27,1.7+rand()*1.53,z*.991,.071,.078,.084,solid,7)}}
let deck=mesh(ship,grid(80,3,(u,v)=>{let x=u*20-10;return [x,deckY(x),breadth(x)*(2*v-1)]}),0xd3b891,0,0,0,wood)
for(let j=0;j<3;j++){let length=7.2-j*1.18,width=2.04-j*.19
 let cabin=mesh(ship,grid(66,5,(u,v)=>{let a=u*pi*2;return [length*Math.sign(cos(a))*abs(cos(a))**.3,4.24+.69*j+.74*v,width*Math.sign(sin(a))*abs(sin(a))**.37]}),0xe4d4ae,0,0,0,iron)
 cabin.geometry.attributes.uv.array.forEach((x,i,a)=>a[i]*=i%2?1:10)
 mesh(ship,grid(40,3,(u,v)=>[(u*2-1)*length,4.96+.69*j,(v*2-1)*width]),0xc2b79b,0,0,0,wood)
 for(let k=-9;k<=9;k++)box(ship,0x152932,k*.098*length,4.66+j*.69,width,.26,.22,.08)}
for(let x of [-4.5,-1.5,1.5,4.5]){
 let pipe=mesh(ship,grid(34,9,(u,v)=>[x-.43*v+.56*cos(2*pi*u),6.26+v*(2.7+.086*sin(u*31)),.63*sin(2*pi*u)]),(x,y)=>y>8.23?0x3b4247:0xe6a25d,0,0,0,iron)
 for(let s of [-1,1])filament(ship,[[x,8.1,s*.49],[x+.4,6.95,s*1.14],[x+1,4.4,s*2.68]],.018,0x54504a)}
const bank=group(world,18.9,-.12,-17.9);bank.rotation.y=.31
for(let k=0;k<31;k++){
 let x=rand()*20-10,z=4.4+rand()*2.8
 let plank=box(bank,k%3?0x714936:0x495c58,x,.16+1.32*Math.exp(-((x/10)**4+(z/5.29)**2)),z,.44+rand()*1.47,.092,.177)
 plank.rotation.set(.15,rand()*pi,.22*rand())}
join(bank)
for(let h of [-1,1]){
 let top=h<0?7.65:6.18
 rod(ship,0x59412e,[h*7.7,4,0],[h*7.7,top,0],.117,.046)
 rod(ship,0x76634f,[h*7.7,top,0],[h*8.54,top+.51,.78],.061,.04)
 for(let s of [-1,1])filament(ship,[[h*7.7,top,0],[h*7,5.29,s*1.17],[h*6.7,4.43,s*2.21]],.016,0x443c34)
 filament(ship,[[h*7.7,top,0],[h*8.44,top-.94,.44],[h*8.28,4.18,.77]],.018,0x775b43)
}
let growth=group(ship)
for(let j=0;j<17;j++){
 let x=-8.3+rand()*16.6,z=breadth(x)*.985
 if(j%2===0)coral(ship,x,deckY(x)-.06,z*.91,.33+rand()*.48)
 for(let k=0;k<4;k++){
 let len=.65+rand()*1.56
 mesh(growth,grid(11,2,(u,v)=>[x+.15*k+.1*sin(u*6+j)+(v-.5)*.115,deckY(x)-u*len,z+.12+.084*sin(4*u+k)]),k%2?0x6b952b:0x55764b)}
}
join(growth);for(let child of growth.children)child.material=grass
join(ship)
const sub=group(world),yellow=0xf5b511,graphite=0x1c3039,alloy=0x96a4a5
const lens=new T.MeshPhysicalMaterial({vertexColors:true,transparent:true,opacity:.235,depthWrite:false,side:T.DoubleSide,roughness:.075,clearcoat:1,ior:1.49})
lens.forceSinglePass=true
const lit=(c)=>new T.MeshBasicMaterial({color:c})
const panel=lit(0x76ffef),lamp=lit(0xfffcec),signal=lit(0xff631e)
function ring(p,x,y,z,R,t,color){let o=mesh(p,new T.TorusGeometry(R,t,8,38),color,x,y,z);o.rotation.y=pi/2;return o}
function barrel(p,x,y,z,len,R,col){
 let o=mesh(p,new T.CylinderGeometry(R,R,len,36),col,x,y,z);o.rotation.z=pi/2;return o}
barrel(sub,-.16,0,0,2.6,.73,yellow)
for(let x of [-1.44,-1.28,-.74,-.13,.47,1.08]){
 ring(sub,x,0,0,.744,.048,graphite)
 ring(sub,x+.018,0,0,.785,.011,alloy)}
for(let i=0;i<24;i++)barrel(sub,1.18,.745*cos(i*pi/12),.745*sin(i*pi/12),.11,.028,alloy)
ring(sub,1.16,0,0,.695,.08,graphite)
barrel(sub,1.164,0,0,.037,.624,0x0c2230)
mesh(sub,grid(30,48,(u,v)=>[1.18+.69*cos(u*pi/2),.67*sin(u*pi/2)*cos(v*2*pi),.67*sin(u*pi/2)*sin(v*2*pi)]),0xa9f9ff,0,0,0,lens)
for(let i=-1;i<=1;i++){
 let board=group(sub,1.32,-.174,i*.291);board.rotation.z=.31;board.rotation.y=i*.24
 box(board,graphite,0,0,0,.08,.26,.28)
 mesh(board,new T.PlaneGeometry(.21,.127),0x91fff5,.042,.027,0,panel).rotation.y=pi/2
 for(let j=0;j<3;j++)barrel(board,.058,-.079,.063*(j-1),.019,.018,j?0xff7422:0xffed61)}
for(let s of [-1,1]){
 for(let y of [-.82,.58]){
 rod(sub,graphite,[-1.68,y,.75*s],[1.22,y,.75*s],.061)
 rod(sub,yellow,[-1.22,y,.755*s],[.79,y,.755*s],.067)}
 for(let x of [-1.39,.99])rod(sub,graphite,[x,-.82,.75*s],[x,.58,.75*s],.049)
 rod(sub,alloy,[-1.39,-.76,.75*s],[.11,.57,.75*s],.03)
 rod(sub,yellow,[-1.55,-.93,.62*s],[1.19,-.93,.62*s],.056)
 for(let x of [-1.15,.76])rod(sub,graphite,[x,-.93,.62*s],[x,-.46,.41*s],.05)
 let pod=group(sub,-1.55,.06,.84*s)
 mesh(pod,grid(8,36,(u,v)=>[(u-.5)*.56,.36*cos(v*2*pi),.36*sin(v*2*pi)]),graphite)
 for(let x of [-.28,.28])ring(pod,x,0,0,.36,.035,yellow)
 let rotor=group(pod,-.193);barrel(rotor,0,0,0,.19,.09,alloy)
 for(let i=0;i<5;i++){let blade=group(rotor);blade.rotation.x=i*2*pi/5
 mesh(blade,grid(8,3,(u,v)=>[(v-.5)*.078,.052+u*.28,(v-.5)*.127+.078*u*u]),alloy)}
 join(rotor);join(pod);anim.push(t=>rotor.rotation.x=t*8*s)
 let shoulder=group(sub,.85,-.46,.61*s),elbow=group(shoulder,.59,-.36,.26*s),wrist=group(elbow,.56,.15,0)
 for(let [parent,end] of [[shoulder,[.59,-.36,.26*s]],[elbow,[.56,.15,0]]]){
 rod(parent,graphite,[0,0,0],end,.088);rod(parent,yellow,[.07,.028,0],end.map(n=>n*.86),.086)
 rod(parent,alloy,[0,0,-.115],[0,0,.115],.117)
 filament(parent,[[0,.08,0],[.25,.23,.09*s],end],.019,graphite);join(parent)}
 for(let h of [-1,1])filament(wrist,[[0,0,0],[.16,.12*h,0],[.31,.062*h,0]],.032,alloy)
 anim.push(t=>{shoulder.rotation.y=-s*(.07+.22*sin(t*.52+s));elbow.rotation.z=.36*sin(t*.76+s);wrist.rotation.x=t*.53})
 let head=group(sub,1.19,.42,.674*s);head.rotation.z=-.27;head.rotation.y=-s*.14
 barrel(head,0,0,0,.31,.139,graphite);ring(head,.163,0,0,.125,.018,alloy)
 mesh(head,new T.CircleGeometry(.123,24),0xffffff,.167,0,0,lamp).rotation.y=pi/2
 if(r){
 let spot=new T.SpotLight(0xc6faff,22,8,.23,.69,1.5);spot.position.x=.21;head.add(spot);spot.target=group(head,5)
 let fog=new T.ShaderMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 st;void main(){gl_FragColor=vec4(.55,.9,1.,.13*pow(1.-st.x,2.));}'})
 for(let k=0;k<3;k++)mesh(head,grid(7,20,(u,v)=>[.17+u*5,(.115+u*(.41+k*.35))*cos(2*pi*v),(.115+u*(.41+k*.35))*sin(2*pi*v)]),0xffffff,0,0,0,fog)}
}
rod(sub,alloy,[-.49,.68,0],[-.49,1.26,0],.036)
mesh(sub,new T.CylinderGeometry(.059,.069,.149,16),0xff6f22,-.49,1.29,0,signal)
join(sub);sub.scale.setScalar(.77)
anim.push(t=>{sub.position.set(24.76+1.49*sin(t*.23),4.75+.44*sin(.64*t),-12.78+.68*cos(t*.23));sub.rotation.set(.04*cos(t),-2.63+.18*sin(.28*t),-.05+.048*cos(t*.48));signal.color.setScalar(.45+.55*sin(4*t)**8);signal.color.g*=.21;signal.color.b*=.06})
// Local meshes share material maps and are batched by habitat and proximity.
const zones=group(world),twoPi=2*pi
const ceramic=material(1,'',.86),bronze=material(2,'',.47),volcanic=material(0,'',.94)
bronze.metalness=.7
function shimmer(col,mode=''){
 let m=material(4,mode,.31);m.emissive.set(col);m.emissiveIntensity=.48;return m}
const aqua=shimmer(0x00b9dc),purple=shimmer(0x982aff),mantle=shimmer(0x1597b7),leaf=material(1,'grass',.85)
const moss=material(0,'grass',.86),eelSkin=material(4,'grass',.56)
const parts=new Map(),tiles=new Map()
function template(name,shape,color,mat){
 if(!parts.has(name))parts.set(name,mesh(new T.Group(),shape(),color,0,0,0,mat))
 return parts.get(name)
}
function place(src,x,y,z,w=1,h=w,d=w,turn=0,tilt=0,roll=0){
 let o=src.clone();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(tilt,turn,roll,'YXZ')
 if(!r){zones.add(o);return o}
 let key=src.id+'-'+Math.floor(x/11)+'-'+Math.floor(z/11)
 if(!tiles.has(key))tiles.set(key,[])
 tiles.get(key).push(o);return o
}
function lathe(profile,n=26,ripple=0,flutes=12){
 const path=curve(profile.map(([rad,y])=>[rad,y,0]))
 return grid(n,profile.length*3,(u,v)=>{
 let a=twoPi*u,p=path.getPoint(v),d=p.x*(1+ripple*cos(a*flutes))
 return [d*cos(a),p.y,d*sin(a)]})}
const boulder=template('basalt',()=>grid(20,12,(u,v)=>{
 let a=u*twoPi,b=pi*v,d=sin(b)**.62*(1+.14*sin(7*a+2*b)+.07*cos(11*a-b*4))
 return [d*cos(a),-cos(b)+.09*d*sin(3*a),d*sin(a)]}),0x48586c,volcanic)
const terrace=template('shelf',()=>boulder.geometry.clone(),0xe1bdaa,stone)
const blade=template('blade',()=>grid(1,9,(u,v)=>[(u-.5)*sin(pi*v)**.58+.19*sin(8*v),v,.084*cos(19*v+u*4)+.33*v*v]),(x,y)=>new T.Color(0x75a746).multiplyScalar(.29+.83*y),leaf)
const ribbonKelp=template('giant',()=>grid(2,15,(u,v)=>[(u-.5)*(.24+.73*sin(v*pi)**.45)+.56*sin(9*v),v,.4*cos(v*7)+.16*cos(33*v+u*3)]),(x,y)=>new T.Color(0x88bd57).multiplyScalar(.23+.76*y),leaf)
for(let i=0;i<(r?330:90);i++){
 let a=i*2.4,d=35+rand()*4
 place(ribbonKelp,d*cos(a),0,d*sin(a),.4+rand()*.51,3+rand()*6,.77,a)}
function plant(x,z,num,tall){
 for(let i=0;i<num;i++){
 let a=rand()*twoPi,d=rand()*(tall?1.36:.85),X=x+d*cos(a),Z=z+d*sin(a)
 place(tall?ribbonKelp:blade,X,height(X,Z)-.07,Z,tall?.22+rand()*.36:.052+rand()*.079,tall?3.7+rand()*6.4:.26+.68*rand(),tall?.73:.55,a,0,.39*rand()-.195)}}
function garland(p,x,y,z,len){
 for(let j=0;j<6;j++){
 let a=j*2.4
 mesh(p,grid(2,10,(u,v)=>[x+.38*cos(a)+(u-.5)*.158+.068*cos(v*7+j),y-v*len*(.58+.42*sin(j+1)),z+.38*sin(a)+v*.18]),0x699442,0,0,0,moss)}}
// Jellyfish garden
for(let [x,z] of [[-26,11],[-23,4],[-19,1],[-13,5],[-10,12],[-17,-2],[-9,1],[-23,19],[-11,18]])plant(x,z,r?15:6,true)
const tubeForms=[aqua,purple].map((m,i)=>template('tube'+i,()=>lathe([[.13,0],[.117,.62],[.19,.94],[.19,1],[.145,1.02],[.119,.94],[.08,.48]],14,.057,6),(x,y)=>y>.92?0xcfffff:i?0x683bad:0x028ba6,m))
const tendril=template('tentacle',()=>grid(6,9,(u,v)=>{let a=u*twoPi,d=.029+.039*Math.exp(-((v-.89)**2)*175);return [d*cos(a)+v*v*.162,v*.59,d*sin(a)]}),(x,y)=>y>.45?0xffeba8:0xf17197,shimmer(0xae374d,'grass'))
for(let [x,z,h] of [[-24,8,3.8],[-21,5,2.9],[-16,5,4.1],[-13,10,2.5],[-23,13,1.34],[-15,13,1.24],[-10,3,2.45],[-12,-4,1.48]]){
 for(let j=0;j<3;j++){
 let X=x+.55*j,Z=z-.68*j,Y=h*(.19+.29*j),w=2.4-.35*j
 place(terrace,X,Y*.51,Z,w,Y*.64,w*.8,j)
 for(let k=0;k<(r?12:6);k++){
 let a=k*2.4,d=.62+rand()*.49,l=.43+.69*rand()
 place(tubeForms[(k+j)%2],X+cos(a)*d,Y*1.01,Z+sin(a)*d,l,l,l,a,0,.34*sin(k))}}
 let glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0x78eaff,opacity:.33,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 glow.scale.set(3,3,1);glow.position.set(x+.5,h,z);zones.add(glow)}
for(let [x,z] of [[-21,12],[-16,11],[-19,7],[-11,6],[-8,-1]]){
 for(let j=0;j<(r?42:21);j++){let a=2.4*j,l=.9*rand()
 place(tendril,x+cos(a)*l,height(x,z),z+sin(a)*l,1,.91+rand()*.77,1,a)}
 for(let j=0;j<3;j++){let f=swimmer('gold',.36,true)
 anim.push(t=>{let a=t*1.14+j*2.09+.28*sin(t*2.6+j)
 f.position.set(x+.79*sin(a),.94+.17*sin(a*2+j),z+.55*cos(a));f.rotation.y=Math.atan2(.55*sin(a),.79*cos(a));f.rotation.z=.18*sin(3*a)})}}
for(let [x,z,span] of [[-19,11.6,1.19],[-22,9,.9],[-16,14,.78],[-12,4,1.03]]){
 let clam=group(zones,x,height(x,z)+.09,z);clam.scale.setScalar(span);clam.rotation.y=sin(x)*.48
 for(let s of [-1,1]){
 let valve=group(clam)
 mesh(valve,grid(48,16,(u,v)=>{
 let a=pi*u,fold=1+.119*sin(11*a),d=v*fold
 return [cos(a)*d,.09+.48*v+.22*sin(pi*v)+.083*v*cos(11*a),s*sin(a)*d*.62]}),(x,y)=>y>.53?0xffe9c1:0xac7764,0,0,0,ceramic)
 mesh(valve,grid(48,12,(u,v)=>{let a=pi*u;return [cos(a)*(1+.096*sin(11*a)),.59+.09*cos(11*a)+.047*sin(v*8),s*v*sin(a)*.58]}),(x,y,z)=>sin(x*31+z*14)>.5?0x12ebea:0x523ae1,0,0,0,mantle)
 anim.push(t=>valve.rotation.x=-s*(.14+.32*sin(t*.59+x)))}}
const column=template('pillar',()=>lathe([[.69,0],[.69,.12],[.51,.23],[.43,.39],[.37,3.34],[.52,3.49],[.63,3.57],[.63,3.78],[.001,3.78]],48,.055,16),0xc6b995,ceramic)
for(let [x,z,h,a] of [[-23,10,1.19,-.14],[-15,8,.92,.22],[-18,4,.76,-.19],[-11,6,.54,.3],[-21,9,.65,1.43]]){
 place(column,x,-.27,z,1,h,1,0,0,a)
 garland(zones,x-sin(a)*h*3.78,cos(a)*h*3.78-.28,z,1.5)}
const urn=template('amphora',()=>lathe([[.02,-.21],[.24,.13],[.41,.65],[.385,.85],[.156,1.04],[.142,1.28],[.21,1.33],[.19,1.4],[.12,1.36],[.09,1.1]]),(x,y)=>abs(y-.84)<.043||abs(y-.43)<.05?0x5e4336:0xc87748,ceramic)
for(let [x,z] of [[-20.9,13.4],[-20,13.6],[-17,8],[-13,5.1],[-9,5.3]]){
 let p=group(zones,x,-.19,z);p.rotation.z=.6*sin(x*4)
 p.add(urn.clone())
 for(let s of [-1,1])filament(p,[[s*.14,1.24,0],[s*.36,1.16,0],[s*.38,.82,0]],.048,0xba633d,ceramic)
 garland(p,0,.91,0,.59)}
// Ship approach. Curved planks build the chests and the diagonal braces.
for(let [x,z] of [[7,1],[12,1],[15,-4],[19,-9],[7,-8],[12,-8],[16,4],[21,-3],[9,6],[8,10]]){
 for(let k=0;k<4;k++)plant(x+cos(k*2)*1.1,z+sin(k*2),r?26:8,false)}
const ventMouth=template('chimney',()=>lathe([[.62,-.12],[.37,.38],[.28,.67],[.21,1],[.16,1.04],[.12,.69]],18,.13,7),0x423d42,volcanic)
const vents=[[8,-3],[14,-8],[19,-1],[9,9]]
for(let [x,z] of vents){
 let y=height(x,z)
 for(let i=0;i<7;i++){
 let a=i*2.4,d=.7+rand(),w=.38+rand()*.71
 place(boulder,x+d*cos(a),y,z+d*sin(a),w,w*(.84+rand()),w,i)}
 place(ventMouth,x,y,z,1,1.87,1)
 place(ventMouth,x+.47,y,z,1,1.34,1,0,0,-.22)}
if(r){
 let steam=new T.InstancedMesh(new T.IcosahedronGeometry(.032,1),glass,224),aux=new T.Object3D()
 steam.frustumCulled=false;zones.add(steam)
 anim.push(t=>{for(let i=0;i<224;i++){
 let [x,z]=vents[i%4],h=(i*.515+t*(.72+.037*(i%8)))%11
 aux.position.set(x+.24*sin(t+i)*(.3+h*.133),height(x,z)+1.86+h,z+.19*cos(i+t*1.51));aux.scale.setScalar(.57+(i%7)*.15);aux.updateMatrix();steam.setMatrixAt(i,aux.matrix)}
 steam.instanceMatrix.needsUpdate=true})}
function pipe(parent,points,width,mat=iron,col=0xe3c0a2){
 return filament(parent,points,width,col,mat,Math.max(8,points.length*3))}
function hoop(parent,x,y,z,d,w,mat){
 return mesh(parent,new T.TorusGeometry(d,w,7,36),0xffcc87,x,y,z,mat)}
const anchor=group(zones,12,height(12,-4)+.21,-4);anchor.rotation.set(-.37,.19,-.45)
pipe(anchor,[[0,0,0],[0,1.47,0],[0,3.04,0]],.166)
pipe(anchor,[[-1.16,2.5,0],[0,2.54,0],[1.16,2.5,0]],.109)
hoop(anchor,0,3.27,0,.291,.087,iron)
for(let s of [-1,1]){
 pipe(anchor,[[0,0,0],[s*.64,.17,0],[s*1.08,.58,0],[s*1.23,1.15,0]],.146)
 mesh(anchor,grid(12,8,(u,v)=>[s*(1.23-.13*v+.39*(u-.5)*(1-v)),.84+.63*v,.26*sin(pi*u)*(1-v)]),0xdaa37e,0,0,0,iron)}
let link=template('chain',()=>new T.TorusGeometry(.179,.049,6,18),0xb59064,iron)
anchor.updateMatrixWorld(true)
let start=new V(0,3.48,0).applyMatrix4(anchor.matrixWorld)
let chain=curve([start.toArray(),[14.44,1.74,-5.38],[15.02,height(15,-6)+.19,-6],[16.9,height(17,-8)+.19,-8],[17.3,height(17.3,-10)+.17,-10],[18,1.19,-13]])
for(let i=0;i<=34;i++){
 let p=chain.getPointAt(i/34),o=place(link,...p.toArray(),1.42,.77,1)
 o.quaternion.setFromUnitVectors(new V(1,0,0),chain.getTangentAt(i/34));o.rotateX(i*pi*.5)}
const cask=template('cask',()=>lathe([[.01,0],[.4,.01],[.426,.11],[.494,.61],[.43,1.14],[.413,1.25],[.001,1.25]],32,.012,16),0xf4d3a5,wood)
for(let [x,z,a] of [[9,-5,.28],[14.5,-1,-.16],[16,-7,.48],[17,-6,.06],[9,3,.28]]){
 let p=group(zones,x,height(x,z)-.06,z);p.rotation.z=a;p.add(cask.clone())
 for(let y of [.1,.36,.93,1.16])hoop(p,0,y,0,y<.2||y>1?.436:.483,.031,iron).rotation.x=pi/2}
const plank=template('plank',()=>grid(6,12,(u,v)=>{let a=v*twoPi;return [(u-.5)*1.36,.145*Math.sign(cos(a))*abs(cos(a))**.3,.045*Math.sign(sin(a))*abs(sin(a))**.3+.011*sin(u*6)]}),0xffce94,wood)
for(let [x,z] of [[10,-6],[16,1],[13,-10],[17,-9]]){
 let yaw=sin(x)*.42
 for(let j=0;j<5;j++)for(let k=0;k<4;k++){
 let a=yaw+k*pi*.5
 place(plank,x+.646*sin(a),height(x,z)+.09+j*.27,z+.646*cos(a),1,1,1,a)
 if(!k){let b=(j-2)*.27;place(plank,x+sin(yaw)*b,height(x,z)+1.36,z+cos(yaw)*b,1,1,1,yaw,pi/2)}}
 place(plank,x+sin(yaw)*.71,height(x,z)+.67,z+cos(yaw)*.71,1.3,.71,1,yaw,0,.77)}
const wheel=group(zones,10,height(10,-1)+.31,-1)
wheel.rotation.set(-.32,.44,.18)
hoop(wheel,0,0,0,.84,.084,bronze);hoop(wheel,0,0,0,.19,.081,bronze)
for(let i=0;i<8;i++){
 let a=i*pi/4
 pipe(wheel,[[0,0,0],[.74*cos(a),.74*sin(a),0],[1.14*cos(a),1.14*sin(a),0]],.043,bronze)
 mesh(wheel,lathe([[.038,0],[.064,.09],[.072,.218],[.001,.27]],12),0xffbd51,cos(a)*.93,sin(a)*.93,0,bronze).rotation.z=a-pi*.5}
const eel=template('eel',()=>grid(9,17,(u,v)=>{
 let d=.036*Math.min(1,Math.sqrt(1-v)*4.8)
 return [cos(twoPi*u)*d+.19*v*v,v,sin(twoPi*u)*d]}),(x,y,z)=>y>.9&&y<.96&&x>.168?0x091722:sin(y*44+z*32)>.57?0x6f4723:0xffedbc,eelSkin)
let eels=[]
for(let [x,z] of [[8,2],[12,-2],[17,-4],[14,5],[20,-8]]){
 let patch=group(zones,x,0,z),count=r?15:8
 let school=r?new T.InstancedMesh(eel.geometry,eel.material,count):null
 if(school){patch.add(school);school.boundingSphere=new T.Sphere(new V(0,1,0),2.6)}
 for(let j=0;j<count;j++){
 let a=j*2.4,d=rand()*1.12,dx=cos(a)*d,dz=sin(a)*d,o=r?new T.Object3D():eel.clone()
 if(!r)patch.add(o)
 o.position.set(dx,height(x+dx,z+dz)-.07,dz);o.rotation.y=a
 eels.push({o,j,school,x:x+dx,z:z+dz,h:.54+rand()*.69})}}
let observer=new V()
function eelMotion(t,dt){
 (r?.xr.isPresenting?r.xr.getCamera():cam).getWorldPosition(observer)
 for(let {o,j,school,x,z,h} of eels){
 let dist=Math.hypot(observer.x-x,observer.z-z,Math.max(0,observer.y-o.position.y-2.7))
 let extent=T.MathUtils.smoothstep(dist,1.18,3.77)
 o.scale.y=T.MathUtils.damp(o.scale.y,.005+h*extent,extent<.43?6:1.32,dt)
 o.rotation.z=.17*sin(t*1.5+x+z);o.updateMatrix()
 if(school){school.setMatrixAt(j,o.matrix);school.instanceMatrix.needsUpdate=true}}}
// Eagle rays share a swimming path, staggered on either side of the leader.
for(let i=0;i<4;i++){
 let f=group(life)
 for(let s of [-1,1]){
 let fin=mesh(f,grid(32,15,(u,v)=>[.68-u*.97-v*1.47*(1-u)**.66,.14*sin(pi*v)*(1-u)-.06*u,s*1.48*u]),
 (x,y,z)=>{let a=x*8,b=z*7+.21*sin(13*x);return Math.hypot(a-Math.round(a),b-Math.round(b))<.22?0xf6faff:0x15374c},0,0,0,swimmers[1])
 let pos=fin.geometry.attributes.position,base=pos.array.slice()
 anim.push(t=>{for(let k=0;k<pos.count;k++){let u=abs(base[3*k+2])/1.48;pos.setY(k,base[3*k+1]+.52*u**1.6*sin(t*1.77-u*2.15+i*.5))}pos.needsUpdate=true;if(r)fin.geometry.computeVertexNormals()})
 ribbon(f,0x203c51,[[.44,.04,.24*s],[.74,.016,.148*s],[.86,-.043,.07*s]],.143,.055,'y',skinMat)}
 eyes(f,.54,.084,.249,.043)
 filament(f,[[-.64,0,0],[-1.55,-.13,.08],[-2.66,-.27,.21]],.018,0x152931)
 f.scale.setScalar(i?.69:.82)
 anim.push(t=>{let a=t*.114-i*.28,off=[0,2.4,-2.4,.5][i];f.position.set(13+(6+off)*sin(a),4.15+.33*i+.42*sin(a*2),-.8+(5+off)*cos(a));f.rotation.set(.14*sin(a),Math.atan2((5+off)*sin(a),(6+off)*cos(a)),.065*cos(a*2),'YXZ')})}
for(let list of tiles.values()){
 let {geometry,material}=list[0],inst=new T.InstancedMesh(geometry,material,list.length)
 list.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix)})
 inst.computeBoundingSphere();inst.boundingSphere.radius+=.47;zones.add(inst)
 patches.push([inst,list[0].geometry===ribbonKelp.geometry?36:17])}

// Combine static pieces per material within each local habitat. Keep moving valves separate.
if(r){
 function fuse(parent){
 let byMaterial=new Map()
 for(let child of parent.children){
 if(!child.isMesh||child.isInstancedMesh)continue
 if(!byMaterial.has(child.material))byMaterial.set(child.material,[])
 byMaterial.get(child.material).push(child)}
 for(let [mat,list] of byMaterial){
 if(list.length<2)continue
 let meshes=list.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)})
 let merged=mergeGeometries(meshes)
 if(merged){parent.remove(...list);parent.add(new T.Mesh(merged,mat))}
 }}
 for(let g of zones.children)if(g.isGroup)fuse(g)
 fuse(zones)
}

const dust=group(world)
if(r){
 shafts(world,time)
 let pts=new T.BufferGeometry();pts.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:9600},(_,i)=>i%3===1?rand()*14:rand()*66-33),3))
 dust.add(new T.Points(pts,new T.PointsMaterial({map:halo,size:.114,opacity:.75,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xbeffff})))
 let sparkle=new T.MeshBasicMaterial({map:halo,transparent:true,opacity:.52,blending:T.AdditiveBlending,depthWrite:false})
 let flakes=scatter(new T.PlaneGeometry(.085,.085),sparkle,960)
 sparkle.side=T.DoubleSide
 for(let i=0;i<960;i++)flakes(rand()*54-27,rand()*11,rand()*52-26,1,1,1,0xc7faff,rand()*pi)
 dust.attach(batches.at(-1))
 let bubbles=new T.InstancedMesh(new T.SphereGeometry(1,10,7),glass,164),aux=new T.Object3D()
 bubbles.frustumCulled=false;world.add(bubbles)
 glass.emissive.set(0x174358);glass.opacity=.36;glass.forceSinglePass=true
 anim.push(t=>{for(let j=0;j<164;j++){
 let h=(j*.783+t*(.37+.05*(j%7)))%12
 let source=j%4
 if(source===0)aux.position.set(sub.position.x+.96+.09*h,sub.position.y+h,sub.position.z-.62)
 else if(source===1)aux.position.set(15+.11*h,5.45+h,-13.34)
 else aux.position.set(source===2?-4.9:5,h,-6.9)
 aux.position.x+=.16*sin(j+t);aux.position.z+=.19*cos(j*2+t)
 aux.scale.setScalar(.012+.004*(j%6)+h*.00051);aux.updateMatrix();bubbles.setMatrixAt(j,aux.matrix)}
 bubbles.instanceMatrix.needsUpdate=true})
 r.xr.setFramebufferScaleFactor(.9)
 r.xr.addEventListener('sessionstart',()=>{r.xr.setFoveation(.5);let s=r.xr.getSession(),rate=[90,72].find(h=>s.supportedFrameRates?.includes(h));if(rate&&s.updateTargetFrameRate)s.updateTargetFrameRate(rate).catch(()=>{})})
}
c.onpointerdown=e=>{document.body.classList.remove('clean');drag=e;c.setPointerCapture(e.pointerId)}
c.onpointermove=e=>{if(!drag)return;target-=(e.clientX-drag.clientX)*.003;up+=(e.clientY-drag.clientY)*.003;drag=e}
c.onlostpointercapture=()=>drag=null
c.onwheel=e=>{cam.fov=T.MathUtils.clamp(cam.fov+e.deltaY*.04,40,105);cam.updateProjectionMatrix()}
onkeydown=e=>{if(e.key==='ArrowRight')target+=.2;if(e.key==='ArrowLeft')target-=.2;if(e.key==='ArrowUp')up+=.15;if(e.key==='ArrowDown')up-=.15;if(e.key==='Escape')document.body.classList.remove('clean')}
function motion(e){if(!gyro||e.alpha==null)return
let rad=pi/180,q=new T.Quaternion().setFromEuler(new T.Euler(e.beta*rad,e.alpha*rad,-e.gamma*rad,'YXZ')).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-pi/2))
let v=new T.Vector3(0,0,-1).applyQuaternion(q),a=Math.atan2(v.x,-v.z),b=Math.asin(v.y)
if(base){target+=Math.atan2(Math.sin(a-base.a),Math.cos(a-base.a));up+=b-base.b}base={a,b}}
addEventListener('deviceorientation',motion)
function toggle(g){gyro=g;base=null;$('#gyro').classList.toggle('active',g)}
$('#gyro').onclick=async()=>{if(gyro)return toggle(false);try{if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw 0;toggle(true);setTimeout(()=>{if(gyro&&!base){toggle(false);note('No orientation data. Allow motion access or drag to explore.')}},2200)}catch{note('Motion access unavailable. Drag to explore.')}}

import {ocean} from './ocean.js'
const listen=ocean($('#sound'),$('#swim'),$('#vr'),note,ship,sub,whale,arch)
$('#help').onclick=()=>note('Drag to look. Use WASD or hold Swim to swim. Q / E change depth. In VR use the left stick or hold a trigger to glide, and the right stick to turn. Arrows beside the title take you to each habitat.')
let keys={},held=false,trigger=false,snap=false
addEventListener('keydown',e=>keys[e.code]=1);addEventListener('keyup',e=>keys[e.code]=0)
onblur=()=>{held=false;keys={};trigger=false}
$('#swim').onpointerdown=e=>{held=true;e.currentTarget.setPointerCapture(e.pointerId)}
$('#swim').onlostpointercapture=()=>held=false
async function enter(ar){if(!r||!navigator.xr)return note('Use a WebXR browser with WebGL 2 for immersive viewing.')
let before=rig.position.clone()
function restore(){arMode=false;world.visible=true;life.scale.setScalar(1);life.position.set(0,0,0);rig.position.copy(before);rig.rotation.y=0;cam.position.set(0,0,0);trigger=false;setTimeout(size,160)}
try{let session=await navigator.xr.requestSession(ar?'immersive-ar':'immersive-vr');toggle(false);arMode=ar;world.visible=!ar;cam.rotation.set(0,0,0)
if(ar){rig.position.set(0,0,0);life.scale.setScalar(.18);life.position.set(0,-.55,-1.1)}
session.addEventListener('selectstart',()=>trigger=true);session.addEventListener('selectend',()=>trigger=false)
session.addEventListener('end',restore,{once:true});await r.xr.setSession(session)}catch{restore();note('Immersive session unavailable. Check device support and permissions.')}}
$('#ar').onclick=()=>enter(true);$('#vr').onclick=()=>enter(false)
function swim(dt,xr){
let f=held||trigger||keys.KeyW?1:keys.KeyS?-1:0,s=keys.KeyD?1:keys.KeyA?-1:0,v=keys.KeyE?1:keys.KeyQ?-1:0
if(xr)for(let src of r.xr.getSession().inputSources){let a=src.gamepad?.axes;if(!a?.length)continue;let X=a[a.length-2],Y=a[a.length-1]
if(src.handedness==='right'){if(abs(X)>.7&&!snap){rig.rotation.y-=Math.sign(X)*pi/6;snap=true}if(abs(X)<.32)snap=false;if(abs(Y)>.22)v=-Y}
else{if(abs(Y)>.2)f=-Y;if(abs(X)>.2)s=X}}
let dir=(xr?r.xr.getCamera():cam).getWorldDirection(new V()),step=new V(-dir.z,0,dir.x).normalize().multiplyScalar(s).addScaledVector(dir,f)
step.y+=v;step.clampLength(0,1).multiplyScalar(dt*(xr?1.35:2.65))
let p=rig.position.clone().add(step);p.y=T.MathUtils.clamp(p.y,1.05,10)
if(Math.hypot(p.x,p.z)>30)return
let local=ship.worldToLocal(p.clone())
if(abs(local.x)<10.45&&abs(local.z)<breadth(local.x)+.76&&local.y<9.7)return
for(let obj of world.children){if(!obj.isGroup||!obj.userData.radius)continue;if(obj.position.distanceTo(p)<obj.userData.radius+.6)return}
if(abs(p.x-16)<1.9&&abs(p.z-10)<1.3&&p.y<2.8)return
p.y=Math.max(p.y,height(p.x,p.z)+.86);rig.position.copy(p)}
let prev=0,pressure=0
// Respond to sustained missed display intervals, leaving locomotion timing untouched.
function tuneXR(session,delta){
 let expected=1/(session.frameRate||72)
 pressure=T.MathUtils.clamp(pressure+(delta>expected*1.34?1:-.33),0,100)
 const low=pressure>48
 if(low!==tuneXR.low){r.xr.setFoveation(low?.85:.5);tuneXR.low=low}
}

const shadows=[]
for(let animal of life.children){if(animal.isInstancedMesh||animal.children.some(o=>o.isSprite))continue;let size=animal.scale.x
if(size<.52)continue
let shadow=footprint(world,0,0,size*.74,size*.43)
shadows.push([animal,shadow])}
function frame(ms){
let t=ms/1000,dt=Math.min(.07,t-prev);prev=t;time.value=t
let xr=r?.xr.isPresenting
if(!xr){up=T.MathUtils.clamp(up,-1.39,1.39);yaw+=(target-yaw)*(1-Math.exp(-9*dt));pitch+=(up-pitch)*(1-Math.exp(-9*dt));cam.rotation.set(pitch,-yaw,0,'YXZ')}
if(xr)tuneXR(r.xr.getSession(),dt);else pressure=0
if(!arMode){swim(dt,xr);eelMotion(t,dt)}
dust.position.y=sin(t*.21);dust.position.x=sin(t*.14)
for(let [patch,limit] of patches)patch.visible=rig.position.distanceToSquared(patch.boundingSphere.center)<(limit*(pressure>48?.54:1)+patch.boundingSphere.radius)**2
for(let fn of anim)fn(t);for(let step of schools)step(t,dt)
for(let [a,b] of shadows){b.position.x=a.position.x;b.position.z=a.position.z;b.position.y=height(a.position.x,a.position.z)+.054;b.rotation.z=a.rotation.y}
if(r)r.render(scene,cam);else paint(t)
listen(xr?r.xr.getCamera():cam)}
// Reduced-detail software projection for browsers without WebGL
let ctx=r?null:c.getContext('2d'),eye=new T.Matrix4(),mvp=new T.Matrix4()
function paint(t){
let w=c.width,h=c.height,bg=Math.max(w*1.5,h*2.72),k=h*.5/Math.tan(cam.fov*pi/360)
document.body.style.backgroundRepeat='repeat-x'
document.body.style.backgroundSize=bg+'px auto'
document.body.style.backgroundPosition=(w/2-bg*(.25+yaw/(2*pi))+.004*bg*sin(t*.54))+'px '+Math.min(0,Math.max(h-bg/2,h/2-bg*(.511-pitch/2.2)/2+4*sin(t)))+'px'
ctx.clearRect(0,0,w,h)
scene.updateMatrixWorld(true);eye.copy(cam.matrixWorldInverse);mvp.multiplyMatrices(cam.projectionMatrix,eye)
let horizon=h/2+k*Math.tan(pitch)+h*.06
if(horizon<h){
let gradient=ctx.createLinearGradient(0,horizon,0,horizon+h*.45)
gradient.addColorStop(0,'#188fb400');gradient.addColorStop(.29,'#78d9d85c');gradient.addColorStop(1,'#ffe7bc69')
ctx.fillStyle=gradient;ctx.fillRect(0,horizon,w,h-horizon)
ctx.lineWidth=1.8;ctx.strokeStyle='#fffbd821'
for(let i=0;i<15;i++){let v=.29+.71*i/14;ctx.beginPath();for(let x=0;x<w+10;x+=8){let a=(x+rig.position.x*73)/(17+34*v);ctx.lineTo(x,horizon+v*v*h*.6+v*(sin(a+i*4+t)*11+sin(a*2-t+i)*7))}ctx.stroke()}}
let fr=new T.Frustum().setFromProjectionMatrix(mvp),v=new V(),mat=new T.Matrix4()
if(!paint.frame||paint.frame.width!==w||paint.frame.height!==h){paint.frame=ctx.createImageData(w,h);paint.depth=new Float32Array(w*h);paint.buffer=document.createElement('canvas');paint.buffer.width=w;paint.buffer.height=h}
let pixels=paint.frame.data,depth=paint.depth;depth.fill(1e5);pixels.fill(0)
const glow=[]
scene.traverseVisible(o=>{
if(o.isSprite){let q=new V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(eye);if(q.z<-.4)glow.push([w/2-k*q.x/q.z,h/2+k*q.y/q.z,-k/q.z]);return}
if(o.material===lens||!o.isMesh||o===sea||!fr.intersectsObject(o))return
if(o.material===shadowMat){let q=new V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(eye);if(q.z<-.3){let radius=-o.scale.x*k/q.z;ctx.save();ctx.translate(w/2-k*q.x/q.z,h/2+k*q.y/q.z);ctx.scale(1,.24);let fall=ctx.createRadialGradient(0,0,0,0,0,radius);fall.addColorStop(0,'#00374852');fall.addColorStop(1,'#00374800');ctx.fillStyle=fall;ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore()}return}
let g=o.geometry,pos=g.attributes.position,clr=g.attributes.color,ix=g.index?.array,uv=g.attributes.uv?.array,albedo=o.material.userData.pixels
mat.multiplyMatrices(eye,o.matrixWorld)
let d=-mat.elements[14];if(o.parent===zones&&d>24)return;if(!o.userData.ridge&&o!==floor&&(d>36||d< -2))return
let light=g.shading||(g.shading=new Float32Array(pos.count)),nm=new T.Matrix3().getNormalMatrix(o.matrixWorld),nn=g.attributes.normal
if(nn)for(let i=0;i<pos.count;i++){v.fromBufferAttribute(nn,i).applyMatrix3(nm).normalize();light[i]=.84+.34*(v.y*.82-v.x*.34+v.z*.37)}
let a=g.screen||(g.screen=new Float32Array(pos.count*3))
for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(mat);let z=-v.z;a[3*i]=w*.5+k*v.x/z;a[3*i+1]=h*.5-k*v.y/z;a[3*i+2]=z}
let col=clr.array
for(let i=0;i<(ix?ix.length:pos.count);i+=3){let A=3*(ix?ix[i]:i),B=3*(ix?ix[i+1]:i+1),C=3*(ix?ix[i+2]:i+2)
let x=a[A],y=a[A+1],u=a[B],b=a[B+1],l=a[C],j=a[C+1],D=(u-x)*(j-y)-(l-x)*(b-y)
if(Math.abs(D)<.09||Math.min(a[A+2],a[B+2],a[C+2])<.12)continue
let x0=Math.max(0,Math.ceil(Math.min(x,u,l))),x1=Math.min(w-1,Math.floor(Math.max(x,u,l))),y0=Math.max(0,Math.ceil(Math.min(y,b,j))),y1=Math.min(h-1,Math.floor(Math.max(y,b,j)))
if(x1<x0||y1<y0)continue
let z=(a[A+2]+a[B+2]+a[C+2])/3,L=.94+.27*Math.max(-1,Math.min(1,((a[B+2]-a[A+2])*(l-x)-(a[C+2]-a[A+2])*(u-x))*k/(D*z)))
L=1+(L-1)*.26;let F=Math.min(.94,1-Math.exp(-z*z*.00146)),P=2*A/3,Q=2*B/3,R=2*C/3
let red=L*(1-F),green=red,blue=red
let da=(j-y)/D,db=(y-b)/D
for(let Y=y0;Y<=y1;Y++){
 let U=((x0-x)*(j-y)-(Y-y)*(l-x))/D,W=((Y-y)*(u-x)-(x0-x)*(b-y))/D
 for(let X=x0;X<=x1;X++,U+=da,W+=db){
 if(U<-.001||W<-.001||U+W>1.001)continue
 let I=Y*w+X,K=I*4,A0=1-U-W,Z=A0*a[A+2]+U*a[B+2]+W*a[C+2]
 if(Z>=depth[I])continue
 depth[I]=Z
 let J=albedo?4*((Math.floor(512*(uv[P]*A0+uv[Q]*U+uv[R]*W))&511)+512*(Math.floor(512*(1-uv[P+1]*A0-uv[Q+1]*U-uv[R+1]*W))&511)):0
 let ca=(.29+.71*(A0*light[A/3]+U*light[B/3]+W*light[C/3]))*(1+.095*Math.sin(Y*.047+X*.022+t*1.58)+.056*Math.cos(Y*.079-X*.04-t))
 pixels[K]=red*Math.sqrt(A0*col[A+0]+U*col[B+0]+W*col[C+0])*(albedo?albedo[J]:245)*ca+F*14;pixels[K+1]=green*Math.sqrt(A0*col[A+1]+U*col[B+1]+W*col[C+1])*(albedo?albedo[J+1]:255)*ca+F*120;pixels[K+2]=blue*Math.sqrt(A0*col[A+2]+U*col[B+2]+W*col[C+2])*(albedo?albedo[J+2]:255)*ca+F*154;pixels[K+3]=o===floor?Math.max(0,192*(1-Z/52)):o.userData.ridge?Math.max(0,230*(1-Z/83)):o.material.transparent?164:255
 }}}
})
paint.buffer.getContext('2d').putImageData(paint.frame,0,0);ctx.drawImage(paint.buffer,0,0)
ctx.globalCompositeOperation='screen'
for(let [x,y,d] of glow){let rad=ctx.createRadialGradient(x,y,0,x,y,d);rad.addColorStop(0,'#ff85ffb0');rad.addColorStop(1,'#7b86ff00');ctx.fillStyle=rad;ctx.fillRect(x-d,y-d,d*2,d*2)}
for(let source of [ship,sub,arch,...vents.map(([x,z])=>({getWorldPosition:v=>v.set(x,height(x,z)+1.85,z)}))]){
 let start=source.getWorldPosition(new V())
 if(source===ship)start.add(new V(-2,5.8,2.6))
 if(source===sub)start.add(new V(.95,.2,-.62))
 for(let j=0;j<28;j++){
 let y=(j*1.35+t*(.46+.061*(j%5)))%7
 let pt=new V(start.x+.133*sin(j+t),start.y+y,start.z+.24*cos(j-t)).applyMatrix4(eye)
 if(pt.z>=-.52)continue
 ctx.strokeStyle='#c2ffff8a';ctx.lineWidth=.74;ctx.beginPath();ctx.arc(w/2-k*pt.x/pt.z,h/2+k*pt.y/pt.z,Math.min(8,-k*(.011+.004*(j%5))/pt.z),0,pi*2);ctx.stroke()}}
for(let side of [-1,1]){
 let left=new V(1.4,.42,.674*side).applyMatrix4(sub.matrixWorld).applyMatrix4(eye),right=new V(5,-.61,side*1.3).applyMatrix4(sub.matrixWorld).applyMatrix4(eye)
 if(left.z<-.5&&right.z<-.5){
 let x=w/2-k*left.x/left.z,y=h/2+k*left.y/left.z,u=w/2-k*right.x/right.z,v=h/2+k*right.y/right.z
 let shine=ctx.createLinearGradient(x,y,u,v);shine.addColorStop(0,'#d8ffff7c');shine.addColorStop(1,'#a1eeff00')
 ctx.fillStyle=shine;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v+k*.62/right.z);ctx.lineTo(u,v-k*.62/right.z);ctx.closePath();ctx.fill()}}
ctx.globalCompositeOperation='source-over'
ctx.fillStyle='#dbffff85';for(let i=0;i<90;i++){ctx.beginPath();ctx.arc((i*137+15*sin(t+i))%w,h-(i*57+t*8)%h,1,0,pi*2);ctx.fill()}}
if(r)r.setAnimationLoop(frame);else requestAnimationFrame(function loop(ms){frame(ms);requestAnimationFrame(loop)})
