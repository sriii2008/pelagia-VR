import * as T from 'three'
// Bake the expensive cellular field once, then advect two octaves per fragment.
export function optics(r,time,scene){
 const field=new T.WebGLRenderTarget(512,512,{depthBuffer:false,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 if(r){
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;
 vec2 site(vec2 p){p=mod(p,10.);return .5+.39*sin(mat2(12.38,4.14,72.42,8.77)*p);}
 void main(){
 vec2 p=st*10.,k=floor(p),f=fract(p);float first=9.,second=9.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec2 o=vec2(float(i),float(j));vec2 d=o+site(k+o)-f;float h=dot(d,d);
 second=min(second,max(h,first));first=min(h,first);}
 float gap=sqrt(second)-sqrt(first);
 gl_FragColor=vec4(exp(-18.*gap),exp(-6.*gap),sqrt(first),1.);}`}))
 r.setRenderTarget(field);r.render(quad,new T.Camera());r.setRenderTarget(null);quad.geometry.dispose();quad.material.dispose()
 }
 const sets=[]
 for(let n=0;n<8;n++){
 let maps=Array.from({length:3},()=>{let t=new T.Texture();t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t})
 maps[0].colorSpace=T.SRGBColorSpace;sets.push(maps)
 }
 for(let page=0;page<2;page++){
 let image=new Image()
 image.onload=()=>{for(let i=0;i<4;i++){
 const size=512,c=document.createElement('canvas');c.width=c.height=size
 let context=c.getContext('2d'),w=image.width/2,h=image.height/2
 context.drawImage(image,w*(i%2)+4,h*(i>>1)+4,w-8,h-8,0,0,size,size)
 const data=context.getImageData(0,0,size,size),pixels=data.data,normal=context.createImageData(size,size),rough=context.createImageData(size,size)
 let id=page*4+i,amount=[2.8,1.3,1.6,.52,.8,.28,.77,1.6][id]
 for(let j=0;j<size*size;j++){
 let k=j*4,lum=(pixels[k]+pixels[k+1]+pixels[k+2])/765
 let x=amount*(pixels[(k-4+pixels.length)%pixels.length]-pixels[(k+4)%pixels.length])/255
 let y=amount*(pixels[(k+size*4)%pixels.length]-pixels[(k-size*4+pixels.length)%pixels.length])/255
 let l=127/Math.hypot(x,y,1);normal.data.set([128+x*l,128+y*l,128+l,255],k)
 rough.data.set([255,235-85*lum,255,255],k)
 if(id===4||id===5){let f=(id===4?.58:.73)+lum*.55;pixels[k]=pixels[k+1]=pixels[k+2]=255*f}
 }
 sets[id][0].userData.pixels=pixels
 ;[data,normal,rough].forEach((d,k)=>{let canvas=document.createElement('canvas');canvas.width=canvas.height=size;canvas.getContext('2d').putImageData(d,0,0);let t=sets[id][k];t.image=canvas;t.needsUpdate=true})
 }}
 image.src='atlas'+page+'.png'
 }
 function material(id=-1,mode='',rough=.77){
 let mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:rough,metalness:id===2?.34:.035})
 if(id>=0&&!r)mat.userData=sets[id][0].userData; if(id>=0&&r){[mat.map,mat.normalMap,mat.roughnessMap]=sets[id]}
 mat.customProgramCacheKey=()=>mode
 mat.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{tide:time,waterGrid:{value:field.texture}})
 let bend=''
 if(mode==='swim'||mode==='fluke')bend=`
 float phase=tide*${mode==="fluke"?"2.25":"4.5"}+modelMatrix[3].x*.16;
 #ifdef USE_INSTANCING
 phase+=float(gl_InstanceID)*2.399+tide*(1.+.35*sin(float(gl_InstanceID)));
 #endif
 float tail=smoothstep(.28,1.16,.5-position.x);
 float wave=sin(phase-position.x*5.8)+.16*sin(2.*phase-position.x*11.);
 float flex=wave*tail*tail;
 transformed.${mode==="fluke"?"y":"z"}+=flex*.132;
 transformed.x+=.021*flex*flex;
 transformed.y+=sin(phase*.67+position.z)*max(0.,abs(position.z)-.065)*.29*smoothstep(-.32,.02,position.x);
 `
 if(mode==='grass')bend=`float lift=uv.y*uv.y;transformed.x+=lift*.23*sin(tide*1.1+position.x*1.7+position.y*1.4);transformed.z+=lift*.14*cos(position.z+tide*.73+position.y);`
 if(mode==='tendril')bend=`transformed.x+=sin(tide*2.3+position.y*5.+position.z*4.)*.13*max(0.,-position.y); transformed.z+=cos(tide*1.42+position.y*4.)*.12*position.y;`
 s.vertexShader='uniform float tide;varying vec3 wetPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+bend).replace('#include <project_vertex>',`
 vec4 wp4=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wp4=instanceMatrix*wp4;
 #endif
 wetPos=(modelMatrix*wp4).xyz;
 #include <project_vertex>`)
 s.fragmentShader='uniform float tide;uniform sampler2D waterGrid;varying vec3 wetPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 p=wetPos.xz+vec2(.31,-.21)*wetPos.y;
 float t=tide*.53;
 p+=vec2(sin(p.y*1.72+t)+cos(p.x*.83-t),sin(p.x*1.35-t)+cos(p.y+t))*.21;
 vec3 ca=texture2D(waterGrid,p*.109+vec2(.014,-.011)*t).rgb;
 vec3 cb=texture2D(waterGrid,p.yx*.172-vec2(-.017,.008)*t+ca.b*.023).rgb;
 float path=length(vViewPosition);
 float lens=(ca.r+cb.r)*.36+ca.g*cb.g*1.15;
 ${mode==='swim'?`float glint=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
 outgoingLight+=vec3(.038,.14,.19)*glint*(.64+.36*sin(11.*glint+t));`:''}
 outgoingLight*=vec3(.94,1.04,1.08)*(.85+lens*.89)*exp(-path*vec3(.031,.009,.003));
 outgoingLight+=vec3(.002,.023,.035)*(1.-exp(-path*.082));
 outgoingLight+=smoothstep(.77,1.95,max(outgoingLight.g,outgoingLight.b))*.045;
 #include <opaque_fragment>`)
 }
 return mat}
 return {material,sets}
}
export function shafts(world,time){
 // Integrate the glowing cross-section of each shaft along the per-eye camera ray.
 let mat=new T.ShaderMaterial({uniforms:{t:time},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.BackSide,
 vertexShader:`varying vec3 coord;varying vec3 eye;
 void main(){coord=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 coord;varying vec3 eye;uniform float t;
 void main(){vec3 ray=normalize(coord-eye);float q=clamp(dot(coord.xz,ray.xz)/max(.001,dot(ray.xz,ray.xz)),0.,length(coord-eye));vec3 p=coord-ray*q;float rad=length(p.xz);
 float a=exp(-rad*rad*4.8)*smoothstep(-.5,.42,p.y)*(1.-smoothstep(.42,.51,p.y));
 a*=.76+.14*sin(t*.87+10.*p.x)+.1*cos(t*.7+16.*p.z);
 gl_FragColor=vec4(.45,.88,1.,a*.155);
 }`})
 for(let [x,z,w] of [[-1,-7.95,2.3],[1,-10,.52],[-3,-9,.65],[15,11,2.7],[-18,10,2.4],[-20,-23,3.7],[20,-16,2.1]]){
 let beam=new T.Mesh(new T.CylinderGeometry(.96,1,1,32),mat);beam.scale.set(w,18,w);beam.position.set(x,7,z);beam.rotation.z=.32;world.add(beam)}
}
