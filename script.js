
const R=Math.random,U=(a,b)=>a+R()*(b-a),TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const easeIO=x=>{x=clamp(x,0,1);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const mkCanvas=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
const tex=c=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;const p2=n=>(n&(n-1))===0;if(!p2(c.width)||!p2(c.height)){t.minFilter=THREE.LinearFilter;t.generateMipmaps=false}return t};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const $=id=>document.getElementById(id);
// chuột / ngón tay điều khiển góc nhìn: không gian di chuyển theo con trỏ
const MS={x:0,y:0,tx:0,ty:0};
function setMouse(cx,cy){MS.tx=clamp(cx/Math.max(1,innerWidth)*2-1,-1,1);MS.ty=clamp(-(cy/Math.max(1,innerHeight)*2-1),-1,1)}
addEventListener("pointermove",e=>setMouse(e.clientX,e.clientY));
addEventListener("touchmove",e=>{if(e.touches&&e.touches[0])setMouse(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
const HAND="'Caveat','Dancing Script','Segoe Print','Bradley Hand',cursive";

// ================= renderer / camera =================
const canvas=$("gl");
const renderer=new THREE.WebGLRenderer(Object.assign({canvas,antialias:true,powerPreference:"high-performance"},window.__gl?{context:window.__gl}:{}));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x070a16,.008);
const camera=new THREE.PerspectiveCamera(34,1,.5,200);scene.add(camera);
const HTv=Math.tan(17*Math.PI/180),_v=new THREE.Vector3();
const LAY={tx:5,bx:-5,bz:1.2,D:20,w:1,h:1,a:1,Wv:20,Hv:11};
const world=new THREE.Group();scene.add(world);

// ================= nền đêm =================
const backCanvas=mkCanvas(2,2),backTex=new THREE.CanvasTexture(backCanvas);
backTex.encoding=THREE.sRGBEncoding;backTex.minFilter=THREE.LinearFilter;backTex.generateMipmaps=false;scene.background=backTex;
function drawBackdrop(w,h){const c=backCanvas;c.width=w;c.height=h;const g=c.getContext("2d"),r=rng(21);
 const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#03040c");sky.addColorStop(.6,"#080b1e");sky.addColorStop(1,"#12122c");g.fillStyle=sky;g.fillRect(0,0,w,h);
 backTex.needsUpdate=true}

// ================= ánh sáng =================
const hemi=new THREE.HemisphereLight(0x8fa8ff,0x141022,.55);scene.add(hemi);
const moon=new THREE.DirectionalLight(0xaac0ff,1.0);moon.position.set(-8,15,11);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);
Object.assign(moon.shadow.camera,{left:-16,right:16,top:14,bottom:-6,near:1,far:60});moon.shadow.bias=-.0006;moon.shadow.normalBias=.03;scene.add(moon);scene.add(moon.target);
const warm=new THREE.PointLight(0xffb070,2.2,15,1.5);scene.add(warm);
const bookLamp=new THREE.PointLight(0xffc27a,2.6,10,1.6);scene.add(bookLamp);
const readLight=new THREE.PointLight(0xffe6bd,0,18,1.3);camera.add(readLight);

// ================= mặt đất tuyết =================
{
 const ac=mkCanvas(256,256),g=ac.getContext("2d"),gr=g.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,"#fff");gr.addColorStop(.55,"#ddd");gr.addColorStop(.85,"#444");gr.addColorStop(1,"#000");g.fillStyle=gr;g.fillRect(0,0,256,256);
 const ground=new THREE.Mesh(new THREE.CircleGeometry(40,96),new THREE.MeshStandardMaterial({color:0xcdd6f0,roughness:.95,alphaMap:new THREE.CanvasTexture(ac),transparent:true}));
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;world.add(ground);
}
function lumpy(geo,seed){const p=geo.attributes.position,r=rng(seed),ph=[r()*6,r()*6,r()*6];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.12*Math.sin(x*5+ph[0])*Math.sin(z*5+ph[1])+.08*Math.sin(y*7+x*3+ph[2]);p.setXYZ(i,x*n,y*(1+.1*Math.sin(x*4+z*3+ph[0])),z*n)}
 geo.computeVertexNormals();return geo}
const MOUNDS=[];
{
 const r=rng(5),MN=72,domeG=lumpy(new THREE.SphereGeometry(1,28,16,0,TAU,0,Math.PI/2),3),peakG=lumpy(new THREE.LatheGeometry(Array.from({length:17},(_,i)=>{const rho=1-i/16;return new THREE.Vector2(Math.max(.002,rho),Math.pow(1-rho,1.35))}),26),5);
 const mat=new THREE.MeshStandardMaterial({color:0xf3f7ff,roughness:.88,emissive:0x1a2244,emissiveIntensity:.4}),list=[];
 for(let i=0;i<MN;i++){const a=r()*TAU,rr=2.4+r()*28,rad=(.7+r()*1.6)*(rr>9?1.5:1);list.push({x:Math.cos(a)*rr,z:Math.sin(a)*rr*.75-1,rad,h:(.3+r()*.9)*Math.max(.3,1.2-rr*.04),peak:i%2,rot:r()*TAU})}
 list.forEach(m=>{if(m.z>-10&&Math.abs(m.x)<24)m.h*=.1});const dm=list.filter(m=>!m.peak),pm=list.filter(m=>m.peak),d=new THREE.Object3D();
 const mk=(geo,arr)=>{const im=new THREE.InstancedMesh(geo,mat,arr.length);im.castShadow=true;im.receiveShadow=true;arr.forEach((m,i)=>{d.position.set(m.x,.01,m.z);d.rotation.set(0,m.rot,0);d.scale.set(m.rad,m.h,m.rad);d.updateMatrix();im.setMatrixAt(i,d.matrix)});world.add(im)};
 mk(domeG,dm);mk(peakG,pm);MOUNDS.push(...list);
}
// phong cảnh xa: đồi tuyết + rừng thông hai bên và phía sau, để không gian rộng hơn khi di chuột
{
 const r=rng(123),d=new THREE.Object3D();
 const hills=new THREE.InstancedMesh(new THREE.SphereGeometry(1,28,14,0,TAU,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xaab8e0,roughness:1,emissive:0x0c1330,emissiveIntensity:.5}),9);
 for(let i=0;i<9;i++){d.position.set(-70+i*17+r()*8,-.5,-48-r()*20);d.rotation.set(0,0,0);d.scale.set(16+r()*14,5+r()*6,12+r()*8);d.updateMatrix();hills.setMatrixAt(i,d.matrix)}world.add(hills);
 }
// ================= cây thông (mô hình mới: các cành lớn rủ xuống, đầu cành cong lên) =================
const TREE_H=8.2,BASE=.45,trR=y=>2.95*Math.pow(1-clamp((y-BASE)/TREE_H,0,1),.95)+.1;
function boughTex(snow){
 const c=mkCanvas(256,512),g=c.getContext("2d");g.translate(128,512);g.lineCap="round";
 g.strokeStyle="#2b1f12";g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(2,-150,-2,-330,0,-505);g.stroke();
 for(let i=0;i<24;i++){const y=-14-i*20,k=1-i/26,len=30+92*k;
  for(const sd of[-1,1]){const ang=-Math.PI/2+sd*(.98-.16*i/24);
   g.strokeStyle="#35261a";g.lineWidth=2.4;g.beginPath();g.moveTo(0,y);g.lineTo(Math.cos(ang)*len,y+Math.sin(ang)*len);g.stroke();
   const n=Math.round(len/5.5);for(let j=0;j<n;j++){const u=j/n,px=Math.cos(ang)*len*u,py=y+Math.sin(ang)*len*u,nl=(11+7*(1-u))*(.8+R()*.4);
    for(const s2 of[-1,1]){const a2=ang+s2*(1.0+R()*.3);g.strokeStyle=`hsl(${128+R()*22},${40+R()*22}%,${11+R()*17}%)`;g.lineWidth=2.6;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(a2)*nl,py+Math.sin(a2)*nl);g.stroke()}}}}
 if(snow){for(let i=0;i<46;i++){const y=-12-R()*470,sp=26+(1-(-y/512))*88,x=(R()-.5)*sp*1.3,rw=10+R()*22,rh=5+R()*9,gr=g.createRadialGradient(x,y-2,1,x,y,rw);
   gr.addColorStop(0,"rgba(255,255,255,.98)");gr.addColorStop(.6,"rgba(232,240,255,.92)");gr.addColorStop(1,"rgba(200,215,245,0)");g.fillStyle=gr;g.beginPath();g.ellipse(x,y,rw,rh,(R()-.5)*.6,0,TAU);g.fill()}}
 return tex(c)}
const TG=boughTex(false),TS=boughTex(true);
const bgeo=new THREE.PlaneGeometry(1,1,2,10);bgeo.translate(0,.5,0);bgeo.rotateX(-Math.PI/2);
{const p=bgeo.attributes.position;for(let i=0;i<p.count;i++){const l=-p.getZ(i);p.setY(i,p.getY(i)-.5*l+.75*l*l)}bgeo.computeVertexNormals()}
const matG=new THREE.MeshStandardMaterial({map:TG,alphaTest:.42,side:THREE.DoubleSide,roughness:.85}),matS=new THREE.MeshStandardMaterial({map:TS,alphaTest:.42,side:THREE.DoubleSide,roughness:1,emissive:0x1b2a55,emissiveIntensity:.3});
const treeG=new THREE.Group();world.add(treeG);
// ----- cây thông rậm lá: cành nhiều lớp + hàng nghìn chùm lá kim 3D -----
const TIPS=[];
const needleG=(()=>{const pos=[],col=[],r=rng(202);
 for(let i=0;i<90;i++){const t0=r()*.9,a=r()*TAU,len=.2+r()*.16,fw=.45+r()*.5,
   dir=new THREE.Vector3(Math.cos(a),Math.sin(a)*.75,fw).normalize(),base=new THREE.Vector3(0,0,t0*.7),tip=base.clone().addScaledVector(dir,len),side=new THREE.Vector3(-dir.y,dir.x,0).normalize().multiplyScalar(.014);
  for(const[v,k]of[[base.clone().add(side),.35],[base.clone().sub(side),.35],[tip,1]]){pos.push(v.x,v.y,v.z);col.push(k,k,k)}}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
 const n=[];for(let i=0;i<pos.length;i+=3){const v=new THREE.Vector3(pos[i],pos[i+1]+.12,pos[i+2]*.3).normalize();n.push(v.x,v.y,v.z)}g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));return g})();
{const cards=[],sprigs=[],N=30;
 for(let k=0;k<N;k++){const u0=k/N,ty=BASE+.65+u0*(TREE_H-1),R0=trR(ty),nb=Math.round(8+R0*7);
  for(let b=0;b<nb;b++){const a=(b+U(-.3,.3))/nb*TAU+k*2.4,L=R0*U(.86,1.1)+.12,y=ty+U(-.13,.13),pitch=-U(.08,.3)-(1-u0)*.12,yaw=Math.atan2(-Math.cos(a),-Math.sin(a));
   for(const roll of[U(-.3,.3),U(1.1,1.5)])cards.push({a,y,pitch,roll,yaw,len:L,w:L*U(.55,.75),snow:roll<1&&R()<.22});
   const tip=new THREE.Vector3(Math.cos(a)*L*.96,y+Math.sin(pitch)*L*.6,Math.sin(a)*L*.96);TIPS.push({p:tip,u0});
   const ns=Math.round(3+L*2.2);for(let j=0;j<ns;j++){const q=(j+.7)/ns,aa=a+U(-.28,.28)*(1.1-q),rr=L*q*.92;
    sprigs.push({x:Math.cos(aa)*rr,y:y+Math.sin(pitch)*rr*.6+U(-.1,.1),z:Math.sin(aa)*rr,yaw:Math.PI/2-aa+U(-.6,.6),pitch:U(-.25,.35),s:U(.55,.9)*(1-u0*.35),q,snow:q>.7&&R()<.2})}}}
 for(let i=0;i<70;i++){const u=R(),a=U(0,TAU);sprigs.push({x:Math.cos(a)*.12*(1-u),y:BASE+TREE_H-1+u*.9,z:Math.sin(a)*.12*(1-u),yaw:Math.PI/2-a,pitch:-U(.5,1.2),s:U(.45,.7)*(1-u*.4),q:.8,snow:false})}
 const d=new THREE.Object3D(),col=new THREE.Color();
 const mkCards=(list,mat,map)=>{const im=new THREE.InstancedMesh(bgeo,mat,list.length);im.castShadow=im.receiveShadow=true;
  im.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,alphaTest:.42});
  list.forEach((f,i)=>{d.position.set(.12*Math.cos(f.a),f.y,.12*Math.sin(f.a));d.rotation.set(f.pitch,f.yaw,f.roll,"YXZ");d.scale.set(f.w,f.len*.6,f.len);d.updateMatrix();im.setMatrixAt(i,d.matrix);const v=U(.75,1.05);col.setRGB(v*.95,v,v*.95);im.setColorAt(i,col)});treeG.add(im)};
 mkCards(cards.filter(f=>!f.snow),matG,TG);mkCards(cards.filter(f=>f.snow),matS,TS);
 const nm=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8,emissive:0x03150a,emissiveIntensity:.6});
 const im=new THREE.InstancedMesh(needleG,nm,sprigs.length);im.receiveShadow=true;
 sprigs.forEach((f,i)=>{d.position.set(f.x,f.y,f.z);d.rotation.set(f.pitch,f.yaw,U(-.5,.5),"YXZ");d.scale.setScalar(f.s);d.updateMatrix();im.setMatrixAt(i,d.matrix);
  if(f.snow)col.setRGB(.82,.9,1);else col.setHSL(U(.36,.43),U(.55,.75),U(.14,.24)+.12*f.q);im.setColorAt(i,col)});treeG.add(im)}
const core=new THREE.Mesh(new THREE.ConeGeometry(1.15,7.6,24,1,true),new THREE.MeshStandardMaterial({color:0x07150d,side:THREE.DoubleSide,roughness:1}));core.position.y=BASE+3.9;treeG.add(core);
{const c=mkCanvas(128,256),g=c.getContext("2d");g.fillStyle="#4a3322";g.fillRect(0,0,128,256);for(let i=0;i<240;i++){g.strokeStyle=`rgba(${20+R()*50|0},${12+R()*30|0},8,${.2+R()*.4})`;g.lineWidth=1+R()*3;const x=R()*128;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+8,80,x-8,170,x+4,256);g.stroke()}
 const bt=tex(c);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.42,1.4,18),new THREE.MeshStandardMaterial({map:bt,roughness:.95}));trunk.position.y=.5;trunk.castShadow=true;treeG.add(trunk);
 const mound=new THREE.Mesh(new THREE.SphereGeometry(1,32,12),new THREE.MeshStandardMaterial({color:0xf6f8ff,roughness:.95,emissive:0x151c38,emissiveIntensity:.4}));mound.scale.set(2.9,.3,2.9);mound.position.y=.03;mound.receiveShadow=true;treeG.add(mound)}
// ----- trang trí -----
const decor=new THREE.Group();treeG.add(decor);
const GIFTS=[];
const GLOWT=(()=>{const c=mkCanvas(128,128),g=c.getContext("2d"),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.18,"rgba(255,255,255,.7)");gr.addColorStop(.5,"rgba(255,255,255,.15)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
{
 const pal=[0xd2202e,0xf0c24a,0xdfe6f2,0x3f78e0,0xe0407f,0x35a36a],groups=pal.map(()=>[]);
 const cand=TIPS.filter(q=>q.u0<.9);
 for(let i=0;i<96;i++){const q=cand[Math.floor((i+R()*.8)/96*cand.length)],o=q.p.clone();o.x*=1.03;o.z*=1.03;groups[(i*5)%6].push({p:o,r:U(.14,.22)*(1-q.u0*.4)})}
 const sg=new THREE.SphereGeometry(1,26,18),d=new THREE.Object3D();
 groups.forEach((arr,gi)=>{const m=new THREE.MeshPhysicalMaterial({color:pal[gi],roughness:.2,metalness:.25,clearcoat:1,clearcoatRoughness:.08,emissive:pal[gi],emissiveIntensity:.08}),im=new THREE.InstancedMesh(sg,m,arr.length);im.castShadow=true;
  arr.forEach((o,i)=>{d.position.copy(o.p);d.position.y-=o.r*.95;d.scale.setScalar(o.r);d.updateMatrix();im.setMatrixAt(i,d.matrix)});decor.add(im);
  const cap=new THREE.InstancedMesh(new THREE.CylinderGeometry(.25,.3,.5,10),new THREE.MeshStandardMaterial({color:0xe8c46a,metalness:.9,roughness:.3}),arr.length);
  arr.forEach((o,i)=>{d.position.copy(o.p);d.position.y+=o.r*.08;d.scale.setScalar(o.r*.42);d.updateMatrix();cap.setMatrixAt(i,d.matrix)});decor.add(cap)});
}
const BULBS=[];
{
 const cols=[0xfff1c9,0xfff1c9,0xfff1c9,0xffc65a,0xff4a4a,0x6fb4ff,0xff8ad0],bg=new THREE.SphereGeometry(.07,12,8),gm=new THREE.SpriteMaterial({map:GLOWT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
 const wire=[],N=190;
 for(let i=0;i<N;i++){const u=i/(N-1),y=BASE+.8+u*(TREE_H-1.3),r=trR(y)+.14,a=u*TAU*8+1.1,q=new THREE.Vector3(r*Math.cos(a),y-.07*Math.abs(Math.sin(i*.9)),r*Math.sin(a));wire.push(q);
  const c=cols[Math.floor(R()*cols.length)],b=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:c,toneMapped:false}));b.position.copy(q);decor.add(b);
  const sp=new THREE.Sprite(gm.clone());sp.material.color.setHex(c);sp.position.copy(q);sp.scale.setScalar(.8);decor.add(sp);BULBS.push({sp,ph:U(0,TAU),sp0:U(2,4)})}
 decor.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire),900,.012,5),new THREE.MeshStandardMaterial({color:0x0e2a14,roughness:.6})));
}
const starG=new THREE.Group();starG.position.y=BASE+TREE_H+.3;treeG.add(starG);
{const sh=new THREE.Shape(),R1=.55,R2=.24;for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?R2:R1;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}sh.closePath();
 const geo=new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:3});geo.translate(0,0,-.08);
 const star=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xffd76a,metalness:.8,roughness:.3,emissive:0x8a5a10,emissiveIntensity:.9}));star.castShadow=true;starG.add(star);
 const g1=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWT,color:0xffe6a0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));g1.scale.setScalar(3.4);starG.add(g1);starG.userData.g1=g1;
 const sl=new THREE.PointLight(0xffd98a,1.4,7,1.8);sl.position.z=.6;starG.add(sl)}
// ----- sao xa -----
const starPts=[1,2].map(k=>{const n=k===1?900:220,geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(n*3),3));
 const p=new THREE.Points(geo,new THREE.PointsMaterial({color:0xfff4ff,size:k===1?.5:1.1,sizeAttenuation:true,transparent:true,opacity:.9,depthWrite:false,fog:false}));p.frustumCulled=false;world.add(p);return p});
function placeStars(){for(const p of starPts){const a=p.geometry.attributes.position.array,n=a.length/3;for(let i=0;i<n;i++){_v.set(U(-1.15,1.15),U(-.3,1.15),.5).unproject(camera);const d=_v.sub(camera.position).normalize(),dist=U(85,115);
  a[i*3]=camera.position.x+d.x*dist;a[i*3+1]=camera.position.y+d.y*dist;a[i*3+2]=camera.position.z+d.z*dist}p.geometry.attributes.position.needsUpdate=true}}
// ----- biển gỗ GEMGY treo trên cây -----
function woodCanvas(text){const c=mkCanvas(1024,320),g=c.getContext("2d"),r=rng(88);
 const gr=g.createLinearGradient(0,0,0,320);gr.addColorStop(0,"#9a6a3a");gr.addColorStop(.5,"#85552b");gr.addColorStop(1,"#6f4522");g.fillStyle=gr;g.fillRect(0,0,1024,320);
 for(let i=0;i<260;i++){const y=r()*320;g.strokeStyle=`rgba(${r()<.5?"50,28,12":"190,140,85"},${.12+r()*.25})`;g.lineWidth=.6+r()*2;g.beginPath();g.moveTo(0,y);for(let x=0;x<=1024;x+=64)g.lineTo(x,y+Math.sin(x*.01+i)*3+(r()-.5)*2);g.stroke()}
 for(let i=0;i<4;i++){const x=80+r()*860,y=40+r()*240;for(let k=4;k>0;k--){g.strokeStyle=`rgba(45,24,8,${.18+k*.07})`;g.lineWidth=2;g.beginPath();g.ellipse(x,y,k*9,k*5,0,0,TAU);g.stroke()}g.fillStyle="rgba(40,20,6,.6)";g.beginPath();g.ellipse(x,y,6,3.5,0,0,TAU);g.fill()}
 g.strokeStyle="rgba(40,22,8,.75)";g.lineWidth=16;g.strokeRect(0,0,1024,320);g.strokeStyle="rgba(190,140,85,.35)";g.lineWidth=3;g.strokeRect(14,14,996,292);
 if(text){g.font='900 215px Georgia,"Times New Roman",serif';g.textAlign="center";g.textBaseline="middle";const sp=30,ws=[...text].map(ch=>g.measureText(ch).width),tw=ws.reduce((a,b)=>a+b,0)+sp*(text.length-1);let x=512-tw/2;
  [...text].forEach((ch,i)=>{const cx=x+ws[i]/2;g.fillStyle="rgba(25,12,4,.7)";g.fillText(ch,cx+6,168);g.lineJoin="round";g.strokeStyle="#3a2210";g.lineWidth=12;g.strokeText(ch,cx,160);g.fillStyle="#f4ead0";g.fillText(ch,cx,160);x+=ws[i]+sp});
  for(let i=0;i<140;i++){g.strokeStyle=`rgba(128,80,40,${.3+r()*.4})`;g.lineWidth=1+r()*2;const sx=300+r()*430,sy=60+r()*200;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+(r()-.5)*40,sy+(r()-.5)*14);g.stroke()}}
 return c}
const signG=new THREE.Group(),SIGN_Y=4.15,SIGN_Z=trR(SIGN_Y)+1;signG.position.set(0,SIGN_Y,SIGN_Z);treeG.add(signG);
{const frontM=new THREE.MeshStandardMaterial({map:tex(woodCanvas("GEMGY")),roughness:.8}),sideM=new THREE.MeshStandardMaterial({map:tex(woodCanvas("")),roughness:.85});
 const board=new THREE.Mesh(new THREE.BoxGeometry(2.7,.85,.11),[sideM,sideM,sideM,sideM,frontM,sideM]);board.position.set(0,-1.0,0);board.castShadow=true;board.receiveShadow=true;signG.add(board);
 const ropeM=new THREE.MeshStandardMaterial({color:0xb28b55,roughness:1}),nailM=new THREE.MeshStandardMaterial({color:0x2a2a2e,metalness:.8,roughness:.4});
 for(const sx of[-1,1]){const cur=new THREE.CatmullRomCurve3([new THREE.Vector3(sx*1.15,-.58,.05),new THREE.Vector3(sx*.55,-.25,.04),new THREE.Vector3(0,.02,0)]);const rope=new THREE.Mesh(new THREE.TubeGeometry(cur,12,.022,6),ropeM);rope.castShadow=true;signG.add(rope);
  const nail=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),nailM);nail.position.set(sx*1.15,-.58,.07);signG.add(nail)}
 const snow=new THREE.Mesh(new THREE.SphereGeometry(1,20,10,0,TAU,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xf4f8ff,roughness:.95,emissive:0x1a2244,emissiveIntensity:.3}));snow.scale.set(1.2,.12,.12);snow.position.set(0,-.57,0);signG.add(snow);
 const stick=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,SIGN_Z,8),new THREE.MeshStandardMaterial({color:0x4a3322,roughness:1}));stick.rotation.x=Math.PI/2;stick.position.set(0,SIGN_Y+.02,SIGN_Z/2);stick.castShadow=true;stick.userData.noCopy=true;treeG.add(stick);
 const bm=new THREE.MeshStandardMaterial({color:0xb3121f,roughness:.4});for(const sx of[-1,1]){const l=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,10,18),bm);l.position.set(sx*.14,.07,.02);l.rotation.z=sx*.7;l.scale.set(1,1.3,1);signG.add(l)}const kn=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),bm);kn.position.set(0,.04,.02);signG.add(kn)}
// quà dưới gốc cây
function paperTex(base,kind,acc){const c=mkCanvas(128,128),g=c.getContext("2d");g.fillStyle=base;g.fillRect(0,0,128,128);g.fillStyle=acc;g.strokeStyle=acc;
 if(kind===0){for(let i=-4;i<12;i++){g.globalAlpha=.5;g.fillRect(i*16,0,6,128)}}else if(kind===1){for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.globalAlpha=.55;g.beginPath();g.arc(x*16+(y%2)*8+4,y*16+8,3.4,0,TAU);g.fill()}}
 else{g.globalAlpha=.6;g.lineWidth=2;for(let y=0;y<3;y++)for(let x=0;x<3;x++){g.save();g.translate(x*44+22,y*44+22);for(let i=0;i<3;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,-11);g.lineTo(0,11);g.stroke()}g.restore()}}
 const t=tex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
[[-30,2.9,[.8,.62,.7],20,"#c1272d",0,"#f0c24a",0xf0c24a],[25,3.0,[.6,.8,.6],-18,"#1e5aa8",1,"#ffffff",0xe8e8e8],[75,2.8,[.9,.55,.7],35,"#2e8b57",2,"#ffffff",0xd24b4b],
 [-70,3.1,[.55,.5,.55],8,"#7a3a9a",0,"#f4e3a0",0xf0c24a],[120,2.7,[.5,.42,.5],-25,"#d9822b",1,"#ffffff",0x3a7bd5]].forEach(([deg,dist,sz,yaw,base,kind,acc,rib])=>{
 const g=new THREE.Group(),a=deg*Math.PI/180;g.position.set(Math.cos(a)*dist*1.18,sz[1]/2,Math.sin(a)*dist*1.18);g.rotation.y=yaw*Math.PI/180;
 const box=new THREE.Mesh(new THREE.BoxGeometry(...sz),new THREE.MeshStandardMaterial({map:paperTex(base,kind,acc),roughness:.45}));box.castShadow=box.receiveShadow=true;g.add(box);
 const rm=new THREE.MeshStandardMaterial({color:rib,roughness:.3,metalness:.5}),w=.08;
 for(const[bx,by,bz]of[[sz[0]+.012,sz[1]+.012,w],[w,sz[1]+.012,sz[2]+.012]]){const r=new THREE.Mesh(new THREE.BoxGeometry(bx,by,bz),rm);r.castShadow=true;g.add(r)}
 for(const sg of[-1,1]){const l=new THREE.Mesh(new THREE.TorusGeometry(.11,.034,10,20),rm);l.position.set(sg*.11,sz[1]/2+.06,0);l.rotation.z=sg*.9;l.scale.set(1,1.3,1);g.add(l)}
 treeG.add(g);GIFTS.push(g)});
// ================= cuốn sách cổ =================
const NP=BOOK_PAGES.length,BK={pw:1.9,ph:2.6,T:Math.max(.5,.2+.09*NP),cov:.07};
function leatherTex(w,h,seed,design,title){const r=rng(seed),c=mkCanvas(w,h),g=c.getContext("2d");g.fillStyle="#5b3d22";g.fillRect(0,0,w,h);
 for(let i=0;i<800;i++){const x=r()*w,y=r()*h,rr=6+r()*34,l=28+r()*20|0,gr=g.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,`rgba(${l*2.2|0},${l*1.45|0},${l*.8|0},.22)`);gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(x-rr,y-rr,rr*2,rr*2)}
 for(let i=0;i<70;i++){let x=r()*w,y=r()*h;g.strokeStyle=`rgba(${r()<.5?"25,14,6":"214,194,150"},${.15+r()*.3})`;g.lineWidth=1;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(r()-.5)*70;y+=(r()-.5)*70;g.lineTo(x,y)}g.stroke()}
 if(design){g.strokeStyle="rgba(30,18,8,.85)";g.lineWidth=16;g.strokeRect(12,12,w-24,h-24);g.strokeStyle="rgba(205,165,95,.6)";g.lineWidth=3;g.strokeRect(26,26,w-52,h-52);
  g.setLineDash([8,8]);g.strokeStyle="rgba(215,180,115,.5)";g.strokeRect(40,40,w-80,h-80);g.setLineDash([]);
  if(!title){const my=h*.7;g.strokeStyle="rgba(205,165,95,.55)";g.lineWidth=2.5;g.beginPath();g.ellipse(w/2,my,w*.2,w*.2,0,0,TAU);g.stroke();g.beginPath();g.ellipse(w/2,my,w*.15,w*.15,0,0,TAU);g.stroke();
   for(let i=0;i<8;i++){g.save();g.translate(w/2,my);g.rotate(i*Math.PI/4);g.beginPath();g.moveTo(0,-w*.15);g.lineTo(0,-w*.2);g.stroke();g.restore()}
   g.fillStyle="rgba(205,165,95,.6)";g.beginPath();g.arc(w/2,my,5,0,TAU);g.fill()}
  if(title){g.textAlign="center";g.textBaseline="middle";let fs=96;g.font=`bold ${fs}px Georgia,"Times New Roman",serif`;const sp=10,tw=()=>[...title].reduce((a,ch)=>a+g.measureText(ch).width+sp,-sp);while(tw()>w*.72&&fs>36){fs-=4;g.font=`bold ${fs}px Georgia,serif`}
   let x=w/2-tw()/2;const cy=h*.165;for(const ch of title){const cw=g.measureText(ch).width;g.fillStyle="rgba(20,10,3,.85)";g.fillText(ch,x+cw/2+4,cy+5);g.strokeStyle="rgba(255,235,170,.55)";g.lineWidth=2;g.strokeText(ch,x+cw/2-1,cy-1);const gr=g.createLinearGradient(0,cy-fs/2,0,cy+fs/2);gr.addColorStop(0,"#f6dc8e");gr.addColorStop(.5,"#c99a3e");gr.addColorStop(1,"#8c6422");g.fillStyle=gr;g.fillText(ch,x+cw/2,cy);x+=cw+sp}
   g.strokeStyle="rgba(205,165,95,.75)";g.lineWidth=3;for(const ly of[.09,.245]){g.beginPath();g.moveTo(w*.22,h*ly);g.lineTo(w*.78,h*ly);g.stroke()}}
  if(!title)for(const[x,y]of[[40,40],[w-40,40],[40,h-40],[w-40,h-40]]){g.fillStyle="rgba(190,150,80,.8)";g.fillRect(x-22,y-22,44,44);g.fillStyle="rgba(60,40,20,.9)";g.beginPath();g.arc(x,y,6,0,TAU);g.fill()}}
 const t=tex(c);return t}
function parchment(w,h,seed){const r=rng(seed),c=mkCanvas(w,h),g=c.getContext("2d");g.fillStyle="#e9dcb8";g.fillRect(0,0,w,h);
 for(let i=0;i<500;i++){const x=r()*w,y=r()*h,rr=8+r()*40,gr=g.createRadialGradient(x,y,0,x,y,rr),l=r()<.5;gr.addColorStop(0,l?"rgba(255,248,225,.25)":"rgba(150,110,60,.12)");gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(x-rr,y-rr,rr*2,rr*2)}
 const eg=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.max(w,h)*.7);eg.addColorStop(0,"rgba(120,80,30,0)");eg.addColorStop(1,"rgba(120,80,30,.35)");g.fillStyle=eg;g.fillRect(0,0,w,h);return c}
function edgeTex(){const c=mkCanvas(64,256),g=c.getContext("2d");g.fillStyle="#e4d6aa";g.fillRect(0,0,64,256);for(let i=0;i<110;i++){g.strokeStyle=`rgba(${100+R()*60|0},${80+R()*40|0},40,${.2+R()*.35})`;g.lineWidth=1;const y=R()*256;g.beginPath();g.moveTo(0,y);g.lineTo(64,y+R()*3);g.stroke()}const t=tex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const lTex=leatherTex(564,768,3,true,BOOK_TITLE);
// khung ảnh trên bìa: chiếm ~2/3 bìa
function drawCover(im){const c=lTex.image,g=c.getContext("2d"),w=c.width,h=c.height,x=62,y=Math.round(h*.275),fw=w-124,fh=Math.round(h*.65);
 g.save();g.shadowColor="rgba(0,0,0,.6)";g.shadowBlur=14;g.shadowOffsetY=5;const gr=g.createLinearGradient(x,y,x+fw,y+fh);gr.addColorStop(0,"#f6dc8e");gr.addColorStop(.5,"#b5862f");gr.addColorStop(1,"#f0cf7a");g.fillStyle=gr;g.fillRect(x-14,y-14,fw+28,fh+28);g.restore();
 g.fillStyle="#efe4c6";g.fillRect(x,y,fw,fh);
 if(im){const k=Math.max(fw/im.width,fh/im.height),dw=im.width*k,dh=im.height*k;g.save();g.beginPath();g.rect(x,y,fw,fh);g.clip();g.drawImage(im,x+(fw-dw)/2,y+(fh-dh)/2,dw,dh);g.restore()}
 else{g.fillStyle="rgba(110,75,35,.65)";g.textAlign="center";g.textBaseline="middle";g.font="44px "+HAND;g.fillText("Ảnh bìa",w/2,y+fh/2)}
 g.strokeStyle="rgba(60,35,10,.8)";g.lineWidth=3;g.strokeRect(x,y,fw,fh);g.strokeRect(x-14,y-14,fw+28,fh+28);lTex.needsUpdate=true}
drawCover(null);if(BOOK_COVER&&location.protocol!=="file:"){const im=new Image();im.onload=()=>drawCover(im);im.src=BOOK_COVER}
const lTex2=leatherTex(512,768,9,true),spTex=leatherTex(128,768,13,false),lPlain=leatherTex(256,256,17,false),paperT=tex(parchment(512,700,4)),edgeT=edgeTex();
const leatherM=new THREE.MeshStandardMaterial({map:lTex,roughness:.7,metalness:.05}),leatherBack=new THREE.MeshStandardMaterial({map:lTex2,roughness:.7,metalness:.05}),
 leatherEdge=new THREE.MeshStandardMaterial({map:lPlain,roughness:.75}),paperM=new THREE.MeshStandardMaterial({map:paperT,roughness:.9}),
 edgeM=new THREE.MeshStandardMaterial({map:edgeT,roughness:.95}),brassM=new THREE.MeshStandardMaterial({color:0x9a7a3a,metalness:.85,roughness:.35}),strapM=new THREE.MeshStandardMaterial({map:lPlain,color:0x3a281a,roughness:.6});
const book=new THREE.Group();world.add(book);
const hingeG=new THREE.Group();book.add(hingeG);
const coverInnerM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,map:paperT});   // mặt trong bìa trước = trang ảnh số 1
{
 const cw=BK.pw+.1,ch=BK.ph+.12;
 const cg=new THREE.BoxGeometry(cw,ch,BK.cov);cg.translate(BK.pw/2,0,BK.cov/2);
 const front=new THREE.Mesh(cg,[leatherEdge,leatherEdge,leatherEdge,leatherEdge,leatherM,coverInnerM]);front.castShadow=true;hingeG.add(front);
 const back=new THREE.Mesh(cg.clone(),[leatherEdge,leatherEdge,leatherEdge,leatherEdge,paperM,leatherBack]);back.castShadow=true;book.add(back);
 const spg=new THREE.BoxGeometry(.2,ch,1);spg.translate(-.06,0,.5);const spine=new THREE.Mesh(spg,[leatherEdge,leatherEdge,leatherEdge,leatherEdge,new THREE.MeshStandardMaterial({map:spTex,roughness:.7}),leatherEdge]);spine.castShadow=true;book.add(spine);book.userData.spine=spine;
 for(const ry of[-.9,-.3,.3,.9]){const rb=new THREE.Mesh(new THREE.BoxGeometry(.05,.09,1),new THREE.MeshStandardMaterial({color:0x2b1c10,roughness:.6}));rb.position.set(-.17,ry,.5);book.add(rb);(book.userData.ribs=book.userData.ribs||[]).push(rb)}
 const bgR=new THREE.BoxGeometry(BK.pw*.97,BK.ph*.96,1);bgR.translate(BK.pw*.97/2+.02,0,.5);const blockR=new THREE.Mesh(bgR,[edgeM,edgeM,edgeM,edgeM,paperM,edgeM]);book.add(blockR);
 const bgL=new THREE.BoxGeometry(BK.pw*.97,BK.ph*.96,1);bgL.translate(-BK.pw*.97/2-.02,0,.5);const blockL=new THREE.Mesh(bgL,[edgeM,edgeM,edgeM,edgeM,paperM,edgeM]);book.add(blockL);
 book.userData.blockR=blockR;book.userData.blockL=blockL;
}
// mỗi tờ giấy: mặt trước (bên phải) = CHỮ của trang i, mặt sau (bên trái khi lật) = ẢNH của trang i+1; ảnh trang 1 nằm ở mặt trong bìa trước
const PG={w:512,h:700,card:{x:34,y:52,w:444,h:600},ph:{x:52,y:70,w:408,h:500},txt:{x:54,y:78,w:404,h:546}};
const textPages=BOOK_PAGES.map(cfg=>({text:cfg.text||"",c:mkCanvas(PG.w,PG.h)})),imgPages=BOOK_PAGES.map(()=>({img:null,c:mkCanvas(PG.w,PG.h)}));
textPages.forEach(p=>{p.t=tex(p.c)});imgPages.forEach(p=>{p.t=tex(p.c)});
coverInnerM.map=imgPages[0].t;coverInnerM.needsUpdate=true;
const blankBack=(()=>{const c=mkCanvas(PG.w,PG.h),g=c.getContext("2d");g.drawImage(parchment(PG.w,PG.h,31),0,0);g.strokeStyle="rgba(120,80,40,.35)";g.lineWidth=2;g.strokeRect(26,26,PG.w-52,PG.h-52);
 g.fillStyle="rgba(120,80,40,.35)";g.font="42px serif";g.textAlign="center";g.fillText("❄",PG.w/2,PG.h/2+14);return tex(c)})();
function wrapLines(g,text,maxW,maxLines){const out=[];for(const para of text.split("\n")){let line="";for(const word of para.split(" ")){const test=line?line+" "+word:word;if(g.measureText(test).width>maxW&&line){out.push(line);line=word}else line=test}out.push(line)}return out.slice(0,maxLines)}
function drawText(i){const p=textPages[i],c=p.c,g=c.getContext("2d");g.clearRect(0,0,PG.w,PG.h);g.drawImage(parchment(PG.w,PG.h,40+i),0,0);
 g.strokeStyle="rgba(110,70,30,.55)";g.lineWidth=3;g.strokeRect(22,22,PG.w-44,PG.h-44);g.lineWidth=1;g.strokeRect(30,30,PG.w-60,PG.h-60);
 const t=PG.txt;g.textAlign="left";g.textBaseline="alphabetic";
 let size=38,lines=[];for(const sz of[38,34,30,27,24,21]){size=sz;g.font=`600 ${sz}px ${HAND}`;lines=wrapLines(g,p.text,t.w-8,99);if(lines.length<=Math.floor(t.h/(sz*1.17)))break}
 const lh=size*1.17;g.strokeStyle="rgba(120,85,45,.28)";g.lineWidth=1.5;for(let k=1;k*lh<=t.h+2;k++){g.beginPath();g.moveTo(t.x,t.y+k*lh);g.lineTo(t.x+t.w,t.y+k*lh);g.stroke()}
 if(p.text){g.fillStyle="#0c0c0e";g.shadowColor="rgba(0,0,0,.25)";g.shadowBlur=1.5;lines.forEach((ln,k)=>g.fillText(ln,t.x+4,t.y+k*lh+lh*.8));g.shadowBlur=0}
 g.fillStyle="rgba(100,70,35,.65)";g.textAlign="center";g.font="22px serif";g.fillText("— "+(i+1)+" —",PG.w/2,PG.h-42);p.t.needsUpdate=true}
function drawImg(i){const p=imgPages[i],c=p.c,g=c.getContext("2d");g.clearRect(0,0,PG.w,PG.h);g.drawImage(parchment(PG.w,PG.h,60+i),0,0);
 g.strokeStyle="rgba(110,70,30,.55)";g.lineWidth=3;g.strokeRect(22,22,PG.w-44,PG.h-44);g.lineWidth=1;g.strokeRect(30,30,PG.w-60,PG.h-60);
 const cd=PG.card,f=PG.ph;g.save();g.shadowColor="rgba(60,30,10,.55)";g.shadowBlur=14;g.shadowOffsetY=4;g.fillStyle="#f8f2e4";g.fillRect(cd.x,cd.y,cd.w,cd.h);g.restore();
 if(p.img){const im=p.img,s=Math.max(f.w/im.width,f.h/im.height),dw=im.width*s,dh=im.height*s;g.save();g.beginPath();g.rect(f.x,f.y,f.w,f.h);g.clip();g.drawImage(im,f.x+(f.w-dw)/2,f.y+(f.h-dh)/2,dw,dh);g.restore()}
 else{g.fillStyle="rgba(150,115,70,.18)";g.fillRect(f.x,f.y,f.w,f.h);g.setLineDash([10,8]);g.strokeStyle="rgba(110,75,35,.55)";g.lineWidth=2;g.strokeRect(f.x+8,f.y+8,f.w-16,f.h-16);g.setLineDash([]);
  g.fillStyle="rgba(110,75,35,.6)";g.textAlign="center";g.font=`30px ${HAND}`;g.fillText(("video" in BOOK_PAGES[i]?"▶ Video trang ":"Ảnh trang ")+(i+1),f.x+f.w/2,f.y+f.h/2+8)}
 g.strokeStyle="rgba(0,0,0,.12)";g.lineWidth=1;g.strokeRect(f.x,f.y,f.w,f.h);
 for(const sx of[-1,1]){g.save();g.translate(PG.w/2+sx*(cd.w/2-26),cd.y+8);g.rotate(sx*-.7);g.fillStyle="rgba(232,214,170,.72)";g.fillRect(-34,-11,68,22);g.restore()}
 g.fillStyle="rgba(100,70,35,.55)";g.textAlign="center";g.font="22px serif";g.fillText("❄",PG.w/2,PG.h-34);p.t.needsUpdate=true}
for(let i=0;i<NP;i++){drawText(i);drawImg(i)}
const sheets=textPages.map((p,i)=>{const gr=new THREE.Group();book.add(gr);
 const fg=new THREE.PlaneGeometry(BK.pw*.96,BK.ph*.95,24,1);fg.translate(BK.pw*.96/2+.02,0,.002);
 const bg=new THREE.PlaneGeometry(BK.pw*.96,BK.ph*.95,24,1);bg.rotateY(Math.PI);bg.translate(BK.pw*.96/2+.02,0,-.002);
 gr.add(new THREE.Mesh(fg,new THREE.MeshStandardMaterial({map:p.t,roughness:.9})));gr.add(new THREE.Mesh(bg,new THREE.MeshStandardMaterial({map:i<NP-1?imgPages[i+1].t:blankBack,roughness:.9})));return gr});
BOOK_PAGES.forEach((cfg,i)=>{if(cfg.img){const im=new Image();im.onload=()=>{imgPages[i].img=im;drawImg(i)};im.onerror=()=>console.warn("Không tải được ảnh trang "+(i+1)+" (kiểm tra tên file trong thư mục anh).");im.src=cfg.img}});
if(document.fonts&&document.fonts.load)document.fonts.load("600 36px Caveat","Việt").then(()=>{for(let i=0;i<NP;i++){drawText(i);drawImg(i)}}).catch(()=>{});
// ----- trạng thái và hoạt ảnh -----
const BS={state:"closed",kMove:0,kMoveT:0,kc:0,kcT:0,cur:0,fk:Array(NP).fill(0),fkT:Array(NP).fill(0),home:{p:new THREE.Vector3(),q:new THREE.Quaternion(),s:1},tgt:{p:new THREE.Vector3(),s:1}};
const _q=new THREE.Quaternion(),_p=new THREE.Vector3();
function layoutBook(){
 const rest=LAY.a<.8?.9:1.35;
 // tư thế đọc: gắn theo camera, chiếm ~46% chiều ngang màn hình (điện thoại: ~90%)
 const dR=11,Hr=2*dR*HTv,Wr=Hr*LAY.a,spread=BK.pw*2+.2,fracW=LAY.a<.9?.92:.46;
 BS.tgt.s=fracW*Wr/spread;const cxs=LAY.a<.9?.5:.3,cys=LAY.a<.9?.44:.47;
 BS.tl=new THREE.Vector3((cxs-.5)*Wr,(.5-cys)*Hr,-dR);readLight.position.set(BS.tl.x,BS.tl.y+1.2,-dR+6);
}
// uốn trang: mép ngoài đi chậm hơn gáy, giữ nguyên chiều dài giấy
var DRAG=null;
function curlSheet(sh,f){
 const U0=sh.userData,d=f-(U0.f===undefined?f:U0.f);U0.f=f;
 U0.dir=U0.dir===undefined?1:U0.dir;if(Math.abs(d)>1e-4)U0.dir+=(Math.sign(d)-U0.dir)*.25;
 const key=f.toFixed(4)+"|"+U0.dir.toFixed(2);if(U0.key===key)return;U0.key=key;
 const W=BK.pw*.96,N=24,bend=-.9*U0.dir*Math.sin(Math.PI*f),X=[.02],Z=[0],A=[];
 for(let k=0;k<=N;k++)A[k]=Math.PI*f+bend*k/N;
 for(let k=1;k<=N;k++){const m=(A[k-1]+A[k])/2;X[k]=X[k-1]+W/N*Math.cos(m);Z[k]=Z[k-1]+W/N*Math.sin(m)}
 sh.children.forEach((mesh,side)=>{const g=mesh.geometry,pos=g.attributes.position;
  if(!g.userData.k)g.userData.k=Array.from({length:pos.count},(_,i)=>Math.round((pos.getX(i)-.02)/W*N));
  const off=side?-.002:.002;
  g.userData.k.forEach((k,i)=>{pos.setX(i,X[k]-Math.sin(A[k])*off);pos.setZ(i,Z[k]+Math.cos(A[k])*off)});
  pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()});
}
function applyBook(){
 const e=easeIO(BS.kMove),kc=BS.kc;readLight.intensity=2.4*e;
 BS.tgt.p.copy(BS.tl);camera.localToWorld(BS.tgt.p);_p.lerpVectors(BS.home.p,BS.tgt.p,e);book.position.copy(_p);_q.copy(BS.home.q).slerp(camera.quaternion,e);book.quaternion.copy(_q);book.scale.setScalar(BS.home.s+(BS.tgt.s-BS.home.s)*e);
 const ke=easeIO(kc),T=BK.T;let ph=0;for(let i=0;i<NP;i++)ph+=easeIO(BS.fk[i]);ph/=NP;
 const Rb=T*(1-ph),Lb=T*ph,zh=.07+T*(1-sstep(.55,.95,ke));   // gáy chỉ hạ thấp sau khi bìa đã lật qua phương thẳng đứng
 hingeG.position.z=zh;hingeG.rotation.y=-Math.PI*ke;
 const sp=book.userData.spine;sp.scale.z=zh+.07;book.userData.ribs.forEach(r=>{r.position.z=(zh+.07)*.5;r.scale.z=(zh+.07)*.9});
 const rTop=.07+Rb-.012,lTop=.07+Lb-.012,bR=book.userData.blockR,bL=book.userData.blockL;
 bR.scale.z=Math.max(Rb-.012,1e-4);bR.position.z=.07;bL.scale.z=Math.max(Lb-.012,1e-4);bL.position.z=.07;bL.visible=Lb>.03&&BS.fk[0]>=1; /* không che ảnh trang 1 khi đang lật */
 sheets.forEach((s,i)=>{const f=easeIO(BS.fk[i]);s.visible=kc>.02||BS.fk[i]>0;
  const zr=rTop+.001+(NP-1-i)*.0007,zl=lTop+.001+i*.0007;s.position.z=zr+(zl-zr)*f+Math.sin(Math.PI*f)*.22;curlSheet(s,f)});
}
function stepBook(dt){
 const mv=(v,tg,sp)=>v<tg?Math.min(tg,v+sp*dt):Math.max(tg,v-sp*dt);
 if(BS.state==="opening"){BS.kMove=mv(BS.kMove,1,.8);if(BS.kMove>=1){BS.kc=mv(BS.kc,1,.55);if(BS.kc>=1){BS.state="open";onOpened()}}}
 else if(BS.state==="closing"){   // lật ngược từng tờ về bên phải, rồi gập bìa lại, rồi trả sách về chỗ cũ
  let prevDone=true,allBack=true;for(let i=NP-1;i>=0;i--){if(BS.fk[i]>0){allBack=false;if(prevDone){BS.fk[i]=mv(BS.fk[i],0,3.4);prevDone=BS.fk[i]<.5}}}
  if(allBack){BS.kc=mv(BS.kc,0,.6);if(BS.kc<=0){BS.kMove=mv(BS.kMove,0,.8);if(BS.kMove<=0){BS.state="closed";onClosed()}}}}
 else if(BS.state==="open"){for(let i=0;i<NP;i++)if(!(DRAG&&DRAG.i===i))BS.fk[i]=mv(BS.fk[i],BS.fkT[i],1.9)}
 applyBook();
}
// ================= nút điều khiển =================
const flipEl=$("flip"),pn=$("pn"),prevB=$("prev"),nextB=$("next"),closeB=$("closeBtn");
function settled(){return BS.state==="open"&&BS.fk.every((v,i)=>Math.abs(v-BS.fkT[i])<.02)}
function updPager(){pn.textContent=(BS.cur+1)+" / "+NP;prevB.style.visibility=BS.cur>0?"visible":"hidden";nextB.style.visibility=BS.cur<NP-1?"visible":"hidden"}
function onOpened(){updPager()}
function onClosed(){flipEl.hidden=true;sty("storing")}
function openBook(){if(BS.state!=="closed")return;BS.state="opening"}
function closeBook(){if(BS.state!=="open")return;DRAG=null;BS.state="closing";flipEl.hidden=true;BS.cur=0;BS.fkT=BS.fkT.map(()=>0)}
function nextPage(){if(DRAG||!settled()||BS.cur>=NP-1)return;BS.fkT[BS.cur]=1;BS.cur++;updPager()}
function prevPage(){if(DRAG||!settled()||BS.cur<=0)return;BS.cur--;BS.fkT[BS.cur]=0;updPager()}
// ================= tuyết rơi dày đặc =================
let SPX=16;
const SN=21000,snowPos=new Float32Array(SN*3),snowV=new Float32Array(SN),snowP=new Float32Array(SN);
const flakeTex=crystal=>{const c=mkCanvas(64,64),g=c.getContext("2d");g.translate(32,32);
 if(!crystal){const gr=g.createRadialGradient(0,0,0,0,0,30);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.45,"rgba(255,255,255,.7)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(-32,-32,64,64)}
 else{g.strokeStyle="rgba(255,255,255,.95)";g.lineWidth=2.2;g.lineCap="round";for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,26);g.moveTo(0,14);g.lineTo(7,20);g.moveTo(0,14);g.lineTo(-7,20);g.stroke()}}return new THREE.CanvasTexture(c)};
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute("position",new THREE.BufferAttribute(snowPos,3));
const snowPts=new THREE.Points(snowGeo,new THREE.PointsMaterial({map:flakeTex(false),size:.17,transparent:true,depthWrite:false,opacity:.95}));snowPts.frustumCulled=false;world.add(snowPts);
const CN=2800,crPos=new Float32Array(CN*3),crV=new Float32Array(CN),crP=new Float32Array(CN);
const crGeo=new THREE.BufferGeometry();crGeo.setAttribute("position",new THREE.BufferAttribute(crPos,3));
const crPts=new THREE.Points(crGeo,new THREE.PointsMaterial({map:flakeTex(true),size:.42,transparent:true,depthWrite:false,opacity:.9}));crPts.frustumCulled=false;world.add(crPts);
function reseed(){for(let i=0;i<SN;i++){snowPos[i*3]=U(-SPX,SPX);snowPos[i*3+1]=U(0,17);snowPos[i*3+2]=U(-12,9);snowV[i]=U(.5,1.5);snowP[i]=U(0,TAU)}
 for(let i=0;i<CN;i++){crPos[i*3]=U(-SPX,SPX);crPos[i*3+1]=U(0,17);crPos[i*3+2]=U(-12,9);crV[i]=U(.4,1);crP[i]=U(0,TAU)}}
// ================= bố cục theo màn hình =================
function fit(){
 camera.clearViewOffset();
 const w=Math.max(1,Math.floor(innerWidth)),h=Math.max(1,Math.floor(innerHeight)),a=w/h;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(w,h,false);camera.aspect=a;
 const Ht=9.1,Wb=4.6,fx=a>=1?.74:.7;
 let D=Math.max(Ht/.8,Wb/(.46*a))/(2*HTv),ly=D*.41*2*HTv;
 const proj=(x,y,z)=>{_v.set(x,y,z).project(camera);return{x:(_v.x+1)/2*w,y:(1-_v.y)/2*h}};
 for(let i=0;i<10;i++){camera.position.set(0,ly+D*.105,D);camera.lookAt(0,ly,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const pb=proj(0,0,0),pt=proj(0,Ht,0),frac=(pb.y-pt.y)/h,target=Math.min(.8,Ht/(Math.max(Ht/.8,Wb/(.46*a))));D*=frac/target;ly-=(pb.y/h-.91)*(2*D*HTv)}
 camera.position.set(0,ly+D*.105,D);camera.lookAt(0,ly,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 LAY.cam={x:camera.position.x,y:camera.position.y,z:camera.position.z};LAY.ly=ly;const Hv=2*D*HTv,Wv=Hv*a;Object.assign(LAY,{D,Hv,Wv,w,h,a});LAY.tx=(fx-.5)*Wv;LAY.bx=(.25-.5)*Wv+ (a<.9?.2:0);LAY.bz=1.4;
 treeG.position.x=LAY.tx;warm.position.set(LAY.tx,3.4,1.2);
 moon.target.position.set(0,2,0);
 SPX=Math.max(20,Wv*.95);reseed();drawBackdrop(w,h);moon.position.set(-7.4,5.8,-14);placeStars();placeCastle();placeForest();layoutBook();layoutStory();applyBook();
}
// ================= lông, vải, vật liệu dùng chung =================
const furN=(()=>{const c=mkCanvas(128,128),g=c.getContext("2d"),r=rng(55);g.fillStyle="#000";g.fillRect(0,0,128,128);for(let i=0;i<1800;i++){g.fillStyle=`rgba(255,255,255,${.35+r()*.65})`;g.fillRect(r()*128,r()*128,1+r()*1.4,1+r()*2.2)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t})();
const FURC=0xf1f4fb,furBase=new THREE.MeshStandardMaterial({color:FURC,roughness:1,emissive:0x1a2036,emissiveIntensity:.35,bumpMap:furN,bumpScale:.8});
const shellMats=[0,1,2,3,4].map(k=>new THREE.MeshStandardMaterial({color:FURC,roughness:1,emissive:0x1a2036,emissiveIntensity:.3,transparent:true,opacity:.36-.06*k,alphaMap:furN,depthWrite:false}));
const whiteM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,bumpMap:furN,bumpScale:.6,emissive:0x1a2036,emissiveIntensity:.3});
const clothN=(()=>{const c=mkCanvas(64,64),g=c.getContext("2d"),r=rng(66);g.fillStyle="#808080";g.fillRect(0,0,64,64);for(let i=0;i<900;i++){const l=100+r()*90|0;g.fillStyle=`rgb(${l},${l},${l})`;g.fillRect(r()*64,r()*64,1,1)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4);return t})();
const coatM=new THREE.MeshStandardMaterial({color:0xb8141d,roughness:.9,bumpMap:clothN,bumpScale:.6,emissive:0x2a0306,emissiveIntensity:.3});
const skinM=new THREE.MeshStandardMaterial({color:0xf1b79c,roughness:.6}),cheekM=new THREE.MeshStandardMaterial({color:0xe9827a,roughness:.7}),blackM=new THREE.MeshStandardMaterial({color:0x16110f,roughness:.45,metalness:.1}),goldM=new THREE.MeshStandardMaterial({color:0xe3b341,metalness:.9,roughness:.3});
const SPHb=new THREE.SphereGeometry(1,22,14),Y_AX=new THREE.Vector3(0,1,0);
function fb(parent,x,y,z,sx,sy,sz,mat,shells){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);const m=new THREE.Mesh(SPHb,mat||furBase);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);
 if(shells)shellMats.forEach((sm,k)=>{const f=1+.02*(k+1),q=new THREE.Mesh(SPHb,sm);q.scale.set(sx*f,sy*f,sz*f);g.add(q)});return g}
function cyl(parent,x,y,z,rt,rb,h,mat){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,16),mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function edgeX(z){let lo=-90,hi=30;for(let i=0;i<18;i++){const m=(lo+hi)/2;_v.set(m,0,z).project(camera);if(_v.x<-1)lo=m;else hi=m}return(lo+hi)/2}

// ================= hạt tuyết bắn + mảnh giấy gói bị xé =================
const FXN=900,fxPos=new Float32Array(FXN*3).fill(-50),fxVel=new Float32Array(FXN*3),fxLife=new Float32Array(FXN);let fxI=0;
const fxGeo=new THREE.BufferGeometry();fxGeo.setAttribute("position",new THREE.BufferAttribute(fxPos,3));
const fxPts=new THREE.Points(fxGeo,new THREE.PointsMaterial({map:GLOWT,color:0xf4f8ff,size:.2,transparent:true,depthWrite:false,opacity:.95}));fxPts.frustumCulled=false;world.add(fxPts);
function burst(x,y,z,n,sp,up){for(let i=0;i<n;i++){const k=fxI++%FXN;fxPos[k*3]=x+U(-.12,.12);fxPos[k*3+1]=y;fxPos[k*3+2]=z+U(-.12,.12);fxVel[k*3]=U(-1,1)*sp;fxVel[k*3+1]=U(.35,1)*up;fxVel[k*3+2]=U(-1,1)*sp;fxLife[k]=U(.55,1.2)}}
function updFx(dt){for(let i=0;i<FXN;i++){if(fxLife[i]>0){fxLife[i]-=dt;fxVel[i*3+1]-=9*dt;fxPos[i*3]+=fxVel[i*3]*dt;fxPos[i*3+1]+=fxVel[i*3+1]*dt;fxPos[i*3+2]+=fxVel[i*3+2]*dt;
  if(fxPos[i*3+1]<.03){fxPos[i*3+1]=.03;fxVel[i*3]*=.4;fxVel[i*3+2]*=.4;fxVel[i*3+1]=0}if(fxLife[i]<=0)fxPos[i*3+1]=-50}}fxGeo.attributes.position.needsUpdate=true}
const SHN=120,shM=new THREE.InstancedMesh(new THREE.PlaneGeometry(.22,.14),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.5,metalness:.3}),SHN);shM.frustumCulled=false;shM.castShadow=true;world.add(shM);
const shards=Array.from({length:SHN},()=>({on:0,p:new THREE.Vector3(),v:new THREE.Vector3(),r:new THREE.Euler(),rv:new THREE.Vector3(),life:0,s:1})),SHCOL=[0x17603a,0xe3b341,0xb3121f,0xf1ead2],_shc=new THREE.Color();let shI=0;
for(let i=0;i<SHN;i++)shM.setColorAt(i,_shc.setHex(0xffffff));
function tearBits(x,y,z,n){for(let i=0;i<n;i++){const idx=shI++%SHN,s=shards[idx];s.on=1;s.p.set(x+U(-.3,.3),y+U(-.1,.3),z+U(-.3,.3));s.v.set(U(-2.8,2.8),U(2.2,5.5),U(-2.8,2.8));s.rv.set(U(-9,9),U(-9,9),U(-9,9));s.life=U(2.6,4.2);s.s=U(.7,1.7);shM.setColorAt(idx,_shc.setHex(SHCOL[i%4]))}shM.instanceColor.needsUpdate=true}
const _sd=new THREE.Object3D();
function updShards(dt){for(let i=0;i<SHN;i++){const s=shards[i];let sc=0;if(s.on){s.life-=dt;s.v.y-=9*dt;s.p.addScaledVector(s.v,dt);s.r.x+=s.rv.x*dt;s.r.y+=s.rv.y*dt;s.r.z+=s.rv.z*dt;
  if(s.p.y<.05){s.p.y=.05;s.v.multiplyScalar(.2);s.v.y=0;s.rv.multiplyScalar(.3)}if(s.life<=0)s.on=0;else sc=s.s*Math.min(1,s.life*1.5)}
 _sd.position.copy(s.p);_sd.rotation.copy(s.r);_sd.scale.setScalar(Math.max(sc,1e-4));_sd.updateMatrix();shM.setMatrixAt(i,_sd.matrix)}shM.instanceMatrix.needsUpdate=true}

// ================= hộp quà lớn như thật =================
const GIFT={W:1.7,H:1.2,D:1.7},giftG=new THREE.Group();world.add(giftG);
function giftPaper(bg){const c=mkCanvas(256,256),g=c.getContext("2d"),r=rng(14);g.fillStyle=bg||"#135c3c";g.fillRect(0,0,256,256);g.strokeStyle="rgba(255,215,120,.5)";g.lineWidth=2;for(let x=-256;x<=512;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x+256,256);g.moveTo(x,0);g.lineTo(x-256,256);g.stroke()}
 for(let i=0;i<500;i++){g.strokeStyle=`rgba(0,0,0,${r()*.07})`;g.beginPath();g.moveTo(r()*256,r()*256);g.lineTo(r()*256,r()*256);g.stroke()}
 for(let i=0;i<30;i++){const x=r()*256,y=r()*256,s=6+r()*8;g.strokeStyle="rgba(240,205,110,.9)";g.lineWidth=1.8;g.save();g.translate(x,y);g.rotate(r()*6);for(let k=0;k<3;k++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,-s);g.lineTo(0,s);g.stroke()}g.restore()}
 for(let i=0;i<60;i++){g.fillStyle=`rgba(240,205,110,${.4+r()*.4})`;g.beginPath();g.arc(r()*256,r()*256,1.4+r()*1.4,0,TAU);g.fill()}
 const t=tex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t}
const paperGM=new THREE.MeshStandardMaterial({map:giftPaper(),roughness:.35,metalness:.35,bumpMap:furN,bumpScale:.25}),ribGM=new THREE.MeshStandardMaterial({color:0xb3121f,roughness:.3,metalness:.25,emissive:0x2a0306,emissiveIntensity:.3}),tissueM=new THREE.MeshStandardMaterial({color:0xfbeef0,roughness:1,flatShading:true});
const gp={};
function gbox(w,h,d,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.castShadow=true;o.receiveShadow=true;return o}
{
 const base=gbox(GIFT.W,.06,GIFT.D,paperGM);base.position.y=.03;giftG.add(base);
 const side=(name,w,pivot,rotY)=>{const hg=new THREE.Group();hg.position.set(...pivot);giftG.add(hg);const p=gbox(w,GIFT.H,.05,paperGM);p.position.y=GIFT.H/2+.03;p.rotation.y=rotY;hg.add(p);const rb=gbox(.22,GIFT.H+.01,.06,ribGM);rb.position.y=GIFT.H/2+.03;rb.rotation.y=rotY;hg.add(rb);gp[name]=hg};
 side("front",GIFT.W,[0,0,GIFT.D/2],0);side("back",GIFT.W,[0,0,-GIFT.D/2],0);side("left",GIFT.D,[-GIFT.W/2,0,0],Math.PI/2);side("right",GIFT.D,[GIFT.W/2,0,0],Math.PI/2);
 const lid=new THREE.Group();lid.position.y=GIFT.H+.03;giftG.add(lid);gp.lid=lid;
 const l1=gbox(GIFT.W+.08,.14,GIFT.D+.08,paperGM);l1.position.y=.07;lid.add(l1);const r1=gbox(.24,.15,GIFT.D+.1,ribGM);r1.position.y=.075;lid.add(r1);const r2=gbox(GIFT.W+.1,.15,.24,ribGM);r2.position.y=.075;lid.add(r2);
 const bow=new THREE.Group();bow.position.set(0,GIFT.H+.03+.15,0);giftG.add(bow);gp.bow=bow;gp.bowRest=bow.position.clone();
 for(const sx of[-1,1]){for(const up of[0,1]){const lp=new THREE.Mesh(new THREE.TorusGeometry(.26,.065,12,28),ribGM);lp.castShadow=true;lp.scale.set(1,1.5,.55);lp.position.set(sx*.3,.18+up*.12,0);lp.rotation.set(0,sx*(.35+up*.2),sx*(.9-.5*up));bow.add(lp)}
  const tail=gbox(.16,.02,.62,ribGM);tail.position.set(sx*.22,-.02,.34);tail.rotation.set(.2,sx*.5,sx*.15);bow.add(tail)}
 const knot=new THREE.Mesh(SPHb,ribGM);knot.scale.set(.15,.13,.13);knot.position.y=.1;knot.castShadow=true;bow.add(knot);
 const liningM=new THREE.MeshStandardMaterial({color:0x8d0a1c,roughness:.75,emissive:0x2a0208,emissiveIntensity:.5});
 const put=(par,w,h,d,m,x,y,z)=>{const o=gbox(w,h,d,m);o.position.set(x,y,z);par.add(o);return o};
 for(const[n,w,ax,out]of[["front",GIFT.W,0,1],["back",GIFT.W,0,-1],["left",GIFT.D,1,-1],["right",GIFT.D,1,1]]){const g=new THREE.Group();g.rotation.y=ax?Math.PI/2:0;gp[n].add(g);const o=ax?out:out,H=GIFT.H;
  put(g,w-.1,H-.1,.012,liningM,0,H/2+.03,-o*.034);
  for(const y of[.08,H-.02])put(g,w+.02,.055,.075,goldM,0,y,0);
  for(const x of[-.15,.15,-w/2+.03,w/2-.03])put(g,.035,H,.068,goldM,x,H/2+.03,0);
  const md=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.03,28),goldM);md.rotation.x=Math.PI/2;md.position.set(0,H*.52,o*.045);g.add(md);
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.11),ribGM);gem.scale.z=.6;gem.position.set(0,H*.52,o*.08);g.add(gem)}
 for(const s of[-1,1]){put(gp.lid,GIFT.W+.12,.035,.035,goldM,0,.01,s*(GIFT.D/2+.045));put(gp.lid,.035,.035,GIFT.D+.12,goldM,s*(GIFT.W/2+.045),.01,0)}
 put(giftG,GIFT.W*.66,.1,GIFT.D*.56,liningM,0,.11,0);put(giftG,GIFT.W*.7,.035,GIFT.D*.6,goldM,0,.075,0);
}
// ---------- hiệu ứng mở quà: cột sáng, pháo giấy, hạc giấy, hào quang ----------
const addM=(map,color,extra)=>Object.assign({map,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0,toneMapped:false},extra||{});
const beamT=(()=>{const c=mkCanvas(64,256),g=c.getContext("2d"),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(1,"rgba(255,255,255,.9)");g.fillStyle=gr;for(let x=0;x<64;x+=8)g.fillRect(x,0,5,256);return tex(c)})();
const beams=[[2,1,0xffd36a],[1.2,.45,0xfff3d0]].map(([a,b,c])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(a,b,9,36,1,true),new THREE.MeshBasicMaterial(addM(beamT,c,{side:THREE.DoubleSide,fog:false})));world.add(m);return m});
const raysT=(()=>{const c=mkCanvas(512,512),g=c.getContext("2d");g.translate(256,256);const gr=g.createRadialGradient(0,0,60,0,0,256);gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(.22,"rgba(255,255,255,.95)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;
 for(let i=0;i<24;i++){g.rotate(TAU/24);g.beginPath();g.moveTo(0,0);const w=i%2?9:22;g.lineTo(256,-w);g.lineTo(256,w);g.fill()}return tex(c)})();
const halos=[[raysT,0xffc850,3.8],[raysT,0xfff0c0,2.7],[GLOWT,0xffa820,2.6]].map(([m,c,sz])=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial(addM(m,c,{depthTest:false,fog:false})));sp.userData.sz=sz;world.add(sp);return sp});
const orbGeo=new THREE.BufferGeometry();orbGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(36*3),3));
const orb=new THREE.Points(orbGeo,new THREE.PointsMaterial(addM(GLOWT,0xffe9a0,{size:.2})));orb.frustumCulled=false;world.add(orb);
const gLight=new THREE.PointLight(0xffc860,0,12,1.4);world.add(gLight);
const inst=(geo,m,n)=>{const o=new THREE.InstancedMesh(geo,m,n);o.frustumCulled=false;o.visible=false;world.add(o);return o};
const NC=240,conf=inst(new THREE.PlaneGeometry(.13,.08),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false}),NC),CF=[];
for(let i=0;i<NC;i++){conf.setColorAt(i,new THREE.Color([0xffd45e,0xe8243a,0x2fd07a,0xffffff,0x4aa8ff][i%5]));CF.push({p:new THREE.Vector3(),v:new THREE.Vector3(),r:U(0,6),life:0})}
const paperTri=a=>{const g=new THREE.BufferGeometry(),uv=[];for(let i=0;i<a.length;i+=3)uv.push(a[i]*.7+.5,a[i+2]*.6+a[i+1]*.4+.5);g.setAttribute("position",new THREE.Float32BufferAttribute(a,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g};
const cMap=giftPaper("#22a066"),craneM=new THREE.MeshStandardMaterial({map:cMap,emissiveMap:cMap,emissive:0xffffff,emissiveIntensity:.65,roughness:.5,side:THREE.DoubleSide,flatShading:true});
const NB=80,N=[0,0,.25],T=[0,0,-.25],A=[0,.16,0],B=[0,-.1,0],Lf=[-.1,0,0],Rt=[.1,0,0];
const cBody=inst(paperTri([N,A,Lf,N,Lf,B,N,Rt,A,N,B,Rt,T,Lf,A,T,B,Lf,T,A,Rt,T,Rt,B,[-.05,0,.15],[.05,0,.15],[0,.5,.6],[0,.5,.6],[0,.4,.58],[0,.36,.8],[-.05,0,-.15],[.05,0,-.15],[0,.58,-.72]].flat()),craneM,NB);
const wings=[1,-1].map(k=>({k,m:inst(paperTri([0,.04,.22,0,.04,-.22,k*1.05,.12,-.08]),craneM,NB)}));
const CRN={t:-1,a:[]},_o=new THREE.Object3D(),_w=new THREE.Matrix4(),_w2=new THREE.Matrix4(),_gc=new THREE.Vector3();_o.rotation.order="YXZ";
let GFX=0,HAL=0,GEVX=0;
function giftFx(dt){
 const s=ST.s,tt=ST.t,G=ST.G,open=s==="tear"&&tt>=1||s==="lift";
 GFX+=((open?1:0)-GFX)*Math.min(1,dt*(open?6:2.5));
 beams.forEach((b,i)=>{b.position.set(G.x,4.5,G.z);b.rotation.y=t*(i?-1.4:.8);b.material.opacity=GFX*(.5+.1*Math.sin(t*9+i));b.visible=GFX>.01});
 gLight.position.set(G.x,2.4,G.z+.6);gLight.intensity=3*GFX;
 const boom=(n,y)=>{for(let i=0;i<n;i++){const c=CF[GEVX++%NC],a=U(0,TAU),r=U(.5,3.2);c.p.set(G.x,y,G.z);c.v.set(Math.cos(a)*r,U(3,8),Math.sin(a)*r);c.life=U(2.5,4)}conf.visible=true};
 const at=x=>s==="tear"&&tt>=x&&tt-dt<x;
 if(at(1)){boom(170,2.6);spark(_gc.set(G.x,2.8,G.z),90,GOLD,4,4);burst(G.x,2.8,G.z,80,5,5);pulse(G.x,G.z,6,0xffd36a)}
 if(at(1.9)){boom(70,1.6);spark(_gc.set(G.x,2,G.z),60,ROSE,4,3);pulse(G.x,G.z,4,0xff8090)}
 if(at(2.6)){spark(_gc.set(G.x,1.5,G.z),60,MINT,3,3);pulse(G.x,G.z,5,0x80ffc0)}
 if(open&&Math.random()<dt*25)spark(_gc.set(G.x+U(-1,1),1,G.z+U(-1,1)),3,GOLD,.6,4);
 if(conf.visible){let any=0;CF.forEach((c,i)=>{let k=0;if(c.life>0){any=1;c.life-=dt;c.v.y-=6*dt;c.v.multiplyScalar(1-1.1*dt);c.p.addScaledVector(c.v,dt);if(c.p.y<.05)c.p.y=.05;k=clamp(c.life,0,1)}_o.position.copy(c.p);_o.rotation.set(c.r+t*7,c.r*2+t*3,c.r);_o.scale.setScalar(Math.max(k,1e-4));_o.updateMatrix();conf.setMatrixAt(i,_o.matrix)});conf.instanceMatrix.needsUpdate=true;conf.visible=!!any}
 // hộp quà hóa thành đàn hạc giấy bay đi
 if(s==="lift"&&tt>=.75&&CRN.t<0){CRN.t=0;CRN.a=Array.from({length:NB},(_,i)=>{const x=U(-1.9,1.9),z=U(-1.9,1.9);return{p:new THREE.Vector3(G.x+x,U(.2,2.6),G.z+z),v:new THREE.Vector3(x*U(.5,1.3),U(.8,2.6),z*U(.3,1)),d:i/NB*.9,ph:U(0,6),sz:U(.42,.7)}});pulse(G.x,G.z,5,0x80ffc0);[cBody,wings[0].m,wings[1].m].forEach(m=>m.visible=true)}
 if(CRN.t>=0&&cBody.visible){CRN.t+=dt;CRN.a.forEach((c,i)=>{const a=CRN.t-c.d;let k=0;if(a>0){c.v.x+=(-(c.p.z-G.z)*.45+Math.sin(t*2+c.ph)*.5)*dt;c.v.z+=(c.p.x-G.x)*.45*dt;c.v.y+=.35*dt;c.p.addScaledVector(c.v,dt);k=c.sz*sstep(0,.35,a)*(1-sstep(5,6.5,a));if(Math.random()<dt*1.5)spark(c.p,1,GOLD,.2,.2)}
   _o.position.copy(c.p);_o.rotation.set(-.4*Math.atan2(c.v.y,Math.hypot(c.v.x,c.v.z)),Math.atan2(c.v.x,c.v.z),0);_o.scale.setScalar(Math.max(k,1e-4));_o.updateMatrix();cBody.setMatrixAt(i,_o.matrix);
   for(const w of wings)w.m.setMatrixAt(i,_w.multiplyMatrices(_o.matrix,_w2.makeRotationZ(w.k*(.15+.8*Math.sin(t*11+c.ph)))))});
  cBody.instanceMatrix.needsUpdate=true;wings.forEach(w=>w.m.instanceMatrix.needsUpdate=true);if(CRN.t>7.5)[cBody,wings[0].m,wings[1].m].forEach(m=>m.visible=false)}
 // hào quang quanh cuốn sách
 const glow=s==="tear"&&tt>1.3||s==="lift"||s==="present"||s==="storing"&&tt<2.7||s==="fetching"&&tt>4.8;
 HAL+=((glow?1:0)-HAL)*Math.min(1,dt*3);
 _gc.set(.95*book.scale.x,0,0).applyQuaternion(book.quaternion).add(book.position);
 halos.forEach((h,i)=>{h.position.copy(_gc);h.scale.setScalar(h.userData.sz*(1+.07*Math.sin(t*3+i*2)));h.material.rotation=t*(i%2?-.35:.25);h.material.opacity=HAL*(i===2?.3:.6);h.visible=HAL>.01});
 orb.visible=HAL>.01;orb.material.opacity=HAL;const q=orbGeo.attributes.position.array;
 for(let i=0;i<36;i++){const a=i/36*TAU+t*(i%2?1.3:-.9),r=.85+.25*Math.sin(t*2+i);q.set([_gc.x+Math.cos(a)*r,_gc.y+Math.sin(a)*r*.85,_gc.z+Math.sin(a*2+i)*.3],i*3)}orbGeo.attributes.position.needsUpdate=true}
function bounceOut(k){return 1-Math.pow(1-k,3)}
const GEV=[.75,1.2,1.85,2.0,2.15,2.3];
function updateGift(){
 const s=ST.s;let tt=-1;
 if(s==="tear")tt=ST.t;else if(ST.tore)tt=99;
 const pr=(a,d)=>clamp((tt-a)/d,0,1);
 giftG.rotation.z=tt>0&&tt<1?Math.sin(tt*48)*.055*tt:0;
 // nơ bị giật ra
 {const k=pr(.6,.8);const ek=k;gp.bow.position.set(gp.bowRest.x-1.8*ek,gp.bowRest.y+2.2*ek-3.5*ek*ek,gp.bowRest.z+.6*ek);gp.bow.rotation.set(2*ek,0,3*ek)}
 {const k=pr(1.0,.9);gp.lid.position.set(2.2*k,GIFT.H+.03+4.2*k-5.4*k*k,.5*k);gp.lid.rotation.set(.5*k+Math.sin(k*9)*.15*(1-k),0,-.5*k*1.3)}
 const fall=(g,st,sign,axis)=>{const k=pr(st,.8),th=sign*(1.57*(1-Math.pow(1-k,3))+.12*Math.sin(k*Math.PI*3)*(1-k));g.rotation[axis]=th};
 fall(gp.front,1.7,1,"x");fall(gp.left,1.85,1,"z");fall(gp.right,2.0,-1,"z");fall(gp.back,2.15,-1,"x");
 // các mảnh giấy văng ra theo từng cú xé
 if(tt>=0)GEV.forEach((e,i)=>{if(tt>=e&&!ST.ev[i]){ST.ev[i]=1;const w=ST.G,G=GS;if(i===0)tearBits(w.x,1.4*G,w.z,30);else if(i===1)tearBits(w.x+.4*G,1.3*G,w.z,34);else if(i===2)tearBits(w.x,.5*G,w.z+G,22);else if(i===3)tearBits(w.x-G,.5*G,w.z,22);else if(i===4)tearBits(w.x+G,.5*G,w.z,22);else tearBits(w.x,.5*G,w.z-G,22)}});
 let sc=1;if(s==="lift")sc=1-sstep(.8,1.6,ST.t);else if(["present","reading","storing","summon","board","fly","gone","arrive","alight","fetching"].includes(s))sc=0;
 giftG.scale.setScalar(Math.max(sc*GS,1e-3));giftG.visible=sc>.01;
}

// ================= ông già Noel 3D (bản nâng cấp) =================
const SK=1.9,BKK=1.82,GS=2.25,RS=1.35;   // cỡ ông già, cỡ sách theo tay, cỡ hộp quà
const SAN={arm:{},leg:{},fing:[],lids:[]};
const stdM=(color,roughness,extra)=>new THREE.MeshStandardMaterial(Object.assign({color,roughness},extra||{}));
const skin2=stdM(0xe9ab8c,.55,{emissive:0x3a140c,emissiveIntensity:.25}),noseM=stdM(0xdd7f6c,.45,{emissive:0x3a0e08,emissiveIntensity:.25}),
 blushM=stdM(0xe58a7c,.7,{transparent:true,opacity:.55}),lipM=stdM(0xa9443f,.5),mouthM=stdM(0x3a0d0d,.8),
 beardM=stdM(0xf4f2ee,.75,{emissive:0x2a2e3c,emissiveIntensity:.35,bumpMap:furN,bumpScale:.25}),
 irisM=stdM(0x3d6f9e,.2),pupilM=stdM(0x07070a,.15),eyeM=stdM(0xf7f4ef,.25),glintM=new THREE.MeshBasicMaterial({color:0xffffff}),
 velvetM=stdM(0xb30f1b,.72,{emissive:0x33040a,emissiveIntensity:.35,bumpMap:clothN,bumpScale:.5}),
 pantsM=stdM(0x8d0c16,.85,{bumpMap:clothN,bumpScale:.6}),leatherM2=stdM(0x17100d,.3,{metalness:.25}),
 gloveM=stdM(0x14603c,.7,{bumpMap:clothN,bumpScale:.7,emissive:0x04180e,emissiveIntensity:.4}),
 sackM=stdM(0x8a5a30,.95,{bumpMap:clothN,bumpScale:1.4});
function mesh(parent,geo,mat,x,y,z,sx,sy,sz){const m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);if(sx!==undefined)m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
const ball=(p,m,x,y,z,sx,sy,sz)=>mesh(p,SPHb,m,x,y,z,sx,sy===undefined?sx:sy,sz===undefined?sx:sz);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// ống thuôn dần: dùng cho ria, mũ, lọn râu
function taper(pts,r0,r1,seg,rad){const cv=new THREE.CatmullRomCurve3(pts),g=new THREE.TubeGeometry(cv,seg,1,rad,false),p=g.attributes.position,c=new THREE.Vector3(),v=new THREE.Vector3();
 for(let i=0;i<=seg;i++){cv.getPointAt(i/seg,c);const r=r0+(r1-r0)*(i/seg);for(let j=0;j<=rad;j++){const k=i*(rad+1)+j;v.fromBufferAttribute(p,k).sub(c).multiplyScalar(r).add(c);p.setXYZ(k,v.x,v.y,v.z)}}
 g.computeVertexNormals();return g}
// dáng thân áo khoác: [y, bán kính]
const COAT=[[-.2,.5],[-.08,.52],[.15,.53],[.32,.54],[.55,.5],[.72,.44],[.86,.35],[.95,.17],[.98,.001]];
function coatR(y){for(let i=1;i<COAT.length;i++){const[a,ra]=COAT[i-1],[b,rb]=COAT[i];if(y<=b)return ra+(rb-ra)*clamp((y-a)/(b-a),0,1)}return .001}
const bellyAt=y=>.11*Math.exp(-Math.pow((y-.24)/.24,2)),frontZ=y=>coatR(y)*.86+bellyAt(y);
function coatGeo(y0,y1,off,n){const pts=[];for(let i=0;i<=n;i++){const y=y0+(y1-y0)*i/n;pts.push(new THREE.Vector2(coatR(y)+off,y))}
 const g=new THREE.LatheGeometry(pts,48),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=Math.hypot(x,z)||1,f=Math.max(0,z/d);p.setZ(i,z*.86+bellyAt(y)*f*f)}
 g.computeVertexNormals();return g}
// viền lông: nhiều chùm lông nhỏ
const TUFTG=new THREE.IcosahedronGeometry(1,1);
function tufts(parent,n,posFn,size){const im=new THREE.InstancedMesh(TUFTG,furBase,n),d=new THREE.Object3D(),r=rng(n*7+3);
 for(let i=0;i<n;i++){const q=posFn(i/n,r);d.position.set(q[0]+(r()-.5)*size,q[1]+(r()-.5)*size,q[2]+(r()-.5)*size);d.rotation.set(r()*6,r()*6,r()*6);const s=size*(.75+r()*.6);d.scale.set(s,s,s);d.updateMatrix();im.setMatrixAt(i,d.matrix)}
 im.castShadow=true;parent.add(im);return im}
const ring=(parent,n,rx,rz,y,size,cz)=>tufts(parent,n,u=>[Math.cos(u*TAU)*rx,y,Math.sin(u*TAU)*rz+(cz||0)],size);
function limb(parent,r0,r1,len,mat){const pts=[new THREE.Vector2(.001,-len-r1*.6),new THREE.Vector2(r1*.8,-len-r1*.35),new THREE.Vector2(r1,-len),new THREE.Vector2((r0+r1)*.54,-len*.5),new THREE.Vector2(r0,0),new THREE.Vector2(r0*.8,r0*.55),new THREE.Vector2(.001,r0*.8)];
 return mesh(parent,new THREE.LatheGeometry(pts,24),mat)}
const LOCKG=taper([V(0,0,0),V(.022,-.05,.016),V(-.012,-.1,.022),V(.016,-.15,.004)],.03,.004,10,6);
function locks(parent,n,fn){const im=new THREE.InstancedMesh(LOCKG,beardM,n),d=new THREE.Object3D(),r=rng(n+17);
 for(let i=0;i<n;i++){fn(d,r,i);d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.castShadow=true;parent.add(im);return im}
function mkHead(head){
 ball(head,skin2,0,.22,0,.215,.23,.21);
 for(const s of[-1,1]){
  ball(head,skin2,s*.215,.21,-.01,.045,.065,.035);ball(head,noseM,s*.232,.208,.002,.022,.035,.014);
  ball(head,skin2,s*.1,.17,.145,.075,.06,.065);ball(head,blushM,s*.118,.172,.19,.045,.032,.024);
  const ex=s*.078;
  ball(head,eyeM,ex,.258,.182,.036,.027,.028);ball(head,irisM,ex,.257,.208,.017,.018,.006);ball(head,pupilM,ex,.257,.213,.009,.01,.004);ball(head,glintM,ex+.006,.264,.217,.0045);
  const lid=new THREE.Group();lid.position.set(ex,.283,.186);head.add(lid);ball(lid,skin2,0,0,.006,.04,.012,.032);SAN.lids.push(lid);
  const brow=new THREE.Group();brow.position.set(s*.085,.31,.19);head.add(brow);SAN[s<0?"browL":"browR"]=brow;
  mesh(brow,taper([V(-s*.055,-.004,.008),V(0,.022,.02),V(s*.065,0,-.012)],.02,.007,10,8),beardM);
  const gl=mesh(head,new THREE.TorusGeometry(.052,.0055,8,32),goldM,ex,.232,.243);gl.rotation.y=s*.16;
  mesh(head,taper([V(ex+s*.05,.24,.236),V(s*.19,.248,.13),V(s*.222,.235,.02)],.005,.004,12,6),goldM);
 }
 mesh(head,taper([V(-.028,.245,.246),V(0,.256,.262),V(.028,.245,.246)],.005,.005,8,6),goldM);
 ball(head,skin2,0,.215,.205,.032,.05,.03);ball(head,noseM,0,.182,.232,.052,.044,.045);
 const mouth=new THREE.Group();mouth.position.set(0,.078,.205);head.add(mouth);SAN.mouth=mouth;
 ball(mouth,mouthM,0,0,0,.058,.028,.02);ball(mouth,lipM,0,-.025,.008,.048,.012,.016);
 // râu: lớp nền + hàng trăm lọn xoăn
 const beard=new THREE.Group();beard.position.set(0,.06,.02);head.add(beard);SAN.beard=beard;beard.scale.y=.72;
 ball(beard,beardM,0,-.14,.13,.17,.2,.12);
 locks(beard,330,(d,r)=>{let u,v,x,y;do{u=r()*2-1;v=r();x=u*.26*(1-.6*v*v);y=.1-.46*v+.1*u*u*(1-v)}while(Math.abs(x)<.085&&y>-.02);
  d.position.set(x,y,.195-.17*u*u+.07*Math.sin(Math.PI*v)*(1-u*u)-.05*v+.28*v*v+(r()-.5)*.04);
  d.rotation.set(-.25+r()*.3,u*.9+(r()-.5)*.5,u*.45+(r()-.5)*.35);const s=.65+r()*.6;d.scale.set(s,s*(.8+v*.45),s)});
 // ria mép
 for(const s of[-1,1])for(let k=0;k<3;k++)mesh(head,taper([V(s*.008,.14-k*.008,.25),V(s*.08,.095-k*.014,.262-k*.012),V(s*.165,.075-k*.012,.205),V(s*.235,.125-k*.022,.13)],.03-k*.004,.003,20,8),beardM);
 // tóc hai bên và sau gáy
 locks(head,190,(d,r)=>{const a=Math.PI*(.62+r()*.76),y=.1+r()*.22;d.position.set(Math.sin(a)*.215,y,Math.cos(a)*.21);d.rotation.set((r()-.5)*.3,a,(r()-.5)*.5);const s=.8+r()*.6;d.scale.set(s,s,s)});
 // mũ
 const hat=new THREE.Group();hat.position.set(0,.385,-.015);hat.rotation.x=-.14;head.add(hat);
 ring(hat,150,.215,.212,0,.042);
 {const c=mkCanvas(512,128),g=c.getContext("2d");g.fillStyle="#f2c65a";g.fillRect(0,0,512,128);g.fillStyle="#14603c";g.fillRect(10,10,492,108);
  g.font="900 88px 'Arial Black',Arial,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillStyle="#fff3cf";g.fillText(BOOK_TITLE,256,68,460);const map=tex(c);
  mesh(hat,new THREE.CylinderGeometry(.262,.268,.11,40,1,true,-1,2),stdM(0xffffff,.5,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.35}),0,.035,0)}
 const top=new THREE.Group();hat.add(top);SAN.hatTop=top;
 mesh(top,taper([V(0,-.01,0),V(.01,.2,-.05),V(.13,.32,-.13),V(.3,.27,-.18),V(.4,.08,-.19)],.208,.022,36,24),velvetM);
 const pom=new THREE.Group();pom.position.set(.4,.08,-.19);top.add(pom);SAN.pom=pom;ball(pom,furBase,0,-.05,0,.065);
 tufts(pom,70,(u,r)=>{const a=r()*TAU,z=r()*2-1,q=Math.sqrt(1-z*z);return[Math.cos(a)*q*.075,z*.075-.05,Math.sin(a)*q*.075]},.028);
}
function mkHand(el,s){const hand=new THREE.Group();hand.position.y=-.45;el.add(hand);
 ball(hand,gloveM,0,-.045,0,.085,.095,.055);
 for(let i=0;i<4;i++){const f=new THREE.Group();f.position.set((i-1.5)*.04,-.11,0);hand.add(f);limb(f,.023,.021,.055,gloveM);
  const f2=new THREE.Group();f2.position.y=-.06;f.add(f2);limb(f2,.021,.019,.04,gloveM);SAN.fing.push([f,f2])}
 const th=new THREE.Group();th.position.set(-s*.07,-.03,.02);th.rotation.set(-.4,0,-s*.7);hand.add(th);limb(th,.03,.024,.065,gloveM);
 return hand}
function chestLogo(parent){
 const c=mkCanvas(1024,448),g=c.getContext("2d");
 g.fillStyle="#f2c65a";g.fillRect(0,0,1024,448);g.fillStyle="#fff8e6";g.fillRect(26,26,972,396);g.strokeStyle="#14603c";g.lineWidth=12;g.strokeRect(48,48,928,352);
 g.font="900 230px 'Arial Black',Arial,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillStyle="#a80f1c";g.fillText(BOOK_TITLE,512,234,860);
 const map=tex(c),geo=new THREE.PlaneGeometry(1,1,32,12),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const a=p.getX(i)*1.7,y=.15+p.getY(i)*.34,R=coatR(y)+.075,f=Math.cos(a);p.setXYZ(i,Math.sin(a)*R,y,f*R*.86+bellyAt(y)*f*f)}
 geo.computeVertexNormals();
 mesh(parent,geo,stdM(0xffffff,.55,{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.3}))}
function mkSanta(){
 const root=new THREE.Group(),hips=new THREE.Group();hips.position.y=1.2;root.add(hips);SAN.hips=hips;
 ball(hips,pantsM,0,-.03,0,.36,.2,.3);
 const spine=new THREE.Group();spine.position.y=.05;hips.add(spine);SAN.spine=spine;
 mesh(spine,coatGeo(-.2,.98,0,36),velvetM);
 tufts(spine,300,(u,r)=>{const a=u*TAU,y=-.19+(r()-.5)*.07,R=coatR(y)+.015,f=Math.max(0,Math.sin(a));return[Math.cos(a)*R,y,Math.sin(a)*R*.86+bellyAt(y)*f*f]},.052);
 mesh(spine,coatGeo(.12,.27,.014,4),leatherM2);
 for(let i=0;i<=26;i++){const y=-.14+i*.038;if(y<.34)continue;for(const x of[-.028,.028])ball(spine,furBase,x,y,frontZ(y)+.008,.042,.036,.036)}
 chestLogo(spine);
 ring(spine,110,.2,.18,.91,.05,.02);
 // túi quà sau lưng
 const sack=new THREE.Group();sack.position.set(-.12,.5,-.62);spine.add(sack);SAN.sack=sack;
 mesh(sack,lumpy(new THREE.SphereGeometry(1,32,22),41),sackM,0,0,0,.4,.46,.34);
 mesh(sack,taper([V(0,.38,0),V(.08,.5,.06),V(.16,.6,.16)],.13,.07,10,14),sackM);
 mesh(sack,new THREE.TorusGeometry(.12,.022,8,24),goldM,.06,.48,.04).rotation.x=Math.PI/2-.5;
 for(const[x,y,z,c,rz]of[[-.14,.47,0,0x1e5aa8,.3],[.02,.52,-.12,0x2e8b57,-.35]]){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.set(.2,.5,rz);sack.add(g);mesh(g,new THREE.BoxGeometry(.2,.2,.2),stdM(c,.4));mesh(g,new THREE.BoxGeometry(.205,.205,.045),goldM);mesh(g,new THREE.BoxGeometry(.045,.205,.205),goldM)}
 mesh(spine,taper([V(-.14,.95,-.48),V(.12,.93,-.1),V(.36,.82,.17),V(.48,.5,.2),V(.3,.27,-.45)],.028,.028,40,8),sackM);
 const head=new THREE.Group();head.position.set(0,1.0,.02);spine.add(head);SAN.head=head;head.scale.setScalar(1.12);mkHead(head);
 for(const s of[-1,1]){
  const sh=new THREE.Group();sh.position.set(s*.5,.76,0);spine.add(sh);limb(sh,.16,.12,.46,velvetM);
  const el=new THREE.Group();el.position.y=-.46;sh.add(el);limb(el,.12,.115,.34,velvetM);
  ring(el,70,.115,.115,-.37,.046);mkHand(el,s);
  SAN.arm[s]={sh,el,hand:el.children[el.children.length-1]};
  const hp=new THREE.Group();hp.position.set(s*.2,-.1,0);hips.add(hp);limb(hp,.19,.14,.48,pantsM);
  const kn=new THREE.Group();kn.position.y=-.5;hp.add(kn);limb(kn,.14,.12,.36,pantsM);
  const foot=new THREE.Group();foot.position.y=-.42;kn.add(foot);
  mesh(foot,new THREE.CylinderGeometry(.14,.13,.24,24),leatherM2,0,-.02,0);
  ball(foot,leatherM2,0,-.115,.09,.14,.09,.23);
  mesh(foot,new THREE.BoxGeometry(.27,.045,.46),stdM(0x2c1c12,.9),0,-.185,.07);
  ring(foot,80,.14,.14,.11,.052);
  mesh(foot,new THREE.BoxGeometry(.11,.075,.02),goldM,0,.0,.138);mesh(foot,new THREE.BoxGeometry(.07,.04,.022),leatherM2,0,0,.14);
  SAN.leg[s]={hip:hp,knee:kn}}
 return root}
const santaG=mkSanta();santaG.scale.setScalar(SK);santaG.visible=false;world.add(santaG);
const SJ={sp:0,spT:0,hd:0,hy:0,lsh:0,lab:.1,lel:.2,rsh:0,rab:.1,rel:.2,lhi:0,lkn:0,rhi:0,rkn:0,hipY:1.2};
function kneelBase(T){T.lhi=1.5;T.lkn=-1.5;T.rhi=-.3;T.rkn=-1.45;T.sp=.3;T.hd=.1;T.hipY=.74}
function poseTarget(mode,ph,tt){
 const T={sp:0,spT:0,hd:0,hy:0,lsh:0,lab:.22,lel:.25,rsh:0,rab:.22,rel:.25,lhi:0,lkn:0,rhi:0,rkn:0,hipY:-1};
 switch(mode){
  case"idle":{const b=Math.sin(t*1.8);T.lsh=.05;T.rsh=.05;T.sp=.02*b;T.hd=.03*b;T.hy=.18*Math.sin(t*.6);break}
  case"walk":{const s=Math.sin(ph),c=Math.cos(ph);T.lhi=.55*s;T.rhi=-.55*s;T.lkn=-(.06+.9*Math.max(0,c));T.rkn=-(.06+.9*Math.max(0,-c));T.lsh=-.55*s;T.rsh=.55*s;T.lel=.4+.2*Math.max(0,-s);T.rel=.4+.2*Math.max(0,s);T.spT=.14*s;T.sp=.07;T.hd=.04*Math.sin(2*ph);break}
  case"run":{const s=Math.sin(ph),c=Math.cos(ph);T.lhi=.95*s;T.rhi=-.95*s;T.lkn=-(.2+1.5*Math.max(0,c));T.rkn=-(.2+1.5*Math.max(0,-c));T.lsh=-.95*s;T.rsh=.95*s;T.lel=1.45;T.rel=1.45;T.lab=.35;T.rab=.35;T.spT=.2*s;T.sp=.36;T.hd=-.24;break}
  case"brake":{T.lhi=.75;T.rhi=-.5;T.lkn=-.55;T.rkn=-.35;T.lsh=.6;T.rsh=.6;T.lab=1.2;T.rab=1.2;T.lel=.4;T.rel=.4;T.sp=-.32;T.hd=.12;break}
  case"kneel":kneelBase(T);break;
  case"tear":{kneelBase(T);const s=Math.sin(tt*9);if(tt<.6){T.lsh=T.rsh=1.5;T.lel=T.rel=.4;T.lab=T.rab=.05}else if(tt<1.3){const k=(tt-.6)/.7;T.lsh=T.rsh=1.5-.3*k;T.lel=T.rel=.4+1.0*k;T.lab=T.rab=.05+.8*k;T.sp=.2}else{T.lsh=1.3+.65*s;T.rsh=1.3-.65*s;T.lel=.6+.5*s;T.rel=.6-.5*s;T.lab=T.rab=.3+.25*Math.abs(s);T.sp=.42}T.spT=.18*s;T.hd=.22;break}
  case"reach":{kneelBase(T);T.lsh=T.rsh=1.05;T.lel=T.rel=.45;T.sp=.52;T.hd=.32;break}
  case"dig":{kneelBase(T);const s=Math.sin(ph);T.lsh=1.0+.65*s;T.rsh=1.0-.65*s;T.lel=.8+.5*s;T.rel=.8-.5*s;T.sp=.55+.1*Math.sin(2*ph);T.spT=.16*s;T.hd=.4;break}
  case"place":{kneelBase(T);T.lsh=T.rsh=.9;T.lel=T.rel=.65;T.sp=.55;T.hd=.4;break}
  case"pat":{kneelBase(T);const s=Math.sin(tt*12);T.lsh=1.1+.35*s;T.rsh=1.1-.35*s;T.lel=.35;T.rel=.35;T.sp=.52;T.hd=.35;break}
  case"hold":{T.lsh=T.rsh=.75;T.lel=T.rel=1.25;T.lab=-.08;T.rab=-.08;T.sp=-.05;T.hd=.04*Math.sin(t*1.8);T.hy=.06*Math.sin(t*.9);break}
  case"summon":{T.rsh=2.5;T.rab=.55;T.rel=.25+.12*Math.sin(t*10);T.lsh=1.55;T.lab=.5;T.lel=.35;T.sp=-.09;T.hd=-.14;break}
  case"cast":case"cast0":{T.rsh=2.45;T.rab=.3;T.rel=.2+.08*Math.sin(t*26);T.sp=-.1;T.hd=-.1;if(mode==="cast"){T.lsh=.75;T.lel=1.25;T.lab=-.08}else{T.lsh=1.5;T.lab=.35;T.lel=.3}break}
  case"push":{T.lsh=T.rsh=1.45;T.lel=T.rel=.25+.05*Math.sin(t*20);T.lab=T.rab=.02;T.sp=.08;break}
  case"sit":case"sitwave":{T.lhi=T.rhi=1.5;T.lkn=T.rkn=-1.5;T.hipY=.6;T.lsh=T.rsh=.55;T.lel=T.rel=.85;T.hd=-.05;if(mode==="sitwave"){T.rsh=.35;T.rab=2.35;T.rel=.65+.55*Math.sin(t*8)}break}
  case"wave":{T.rsh=.35;T.rab=2.35;T.rel=.65+.55*Math.sin(t*8);T.lsh=.3;T.lab=.55;T.lel=1.1;T.sp=-.04;T.spT=.05*Math.sin(t*4);T.hy=.15;T.hd=-.06;break}
 }
 return T}
function applySanta(dt,rate,ex){
 const T=poseTarget(ST.mode,ST.ph,ST.t),k=Math.min(1,dt*rate);
 for(const key in SJ){if(key==="hipY")continue;SJ[key]+=(T[key]-SJ[key])*k}
 const L1=.5,L2=.62,reachL=L1*Math.cos(SJ.lhi)+L2*Math.cos(SJ.lhi+SJ.lkn),reachR=L1*Math.cos(SJ.rhi)+L2*Math.cos(SJ.rhi+SJ.rkn),auto=.1+Math.max(reachL,reachR),tgt=T.hipY>0?T.hipY:auto;
 SJ.hipY+=(tgt-SJ.hipY)*Math.min(1,dt*rate*1.2);
 SAN.hips.position.y=SJ.hipY+ex;SAN.spine.rotation.set(SJ.sp,SJ.spT,0);SAN.head.rotation.set(SJ.hd,SJ.hy,0);
 SAN.arm[-1].sh.rotation.set(-SJ.lsh,0,-SJ.lab);SAN.arm[-1].el.rotation.x=-SJ.lel;SAN.arm[1].sh.rotation.set(-SJ.rsh,0,SJ.rab);SAN.arm[1].el.rotation.x=-SJ.rel;
 SAN.leg[-1].hip.rotation.x=-SJ.lhi;SAN.leg[-1].knee.rotation.x=-SJ.lkn;SAN.leg[1].hip.rotation.x=-SJ.rhi;SAN.leg[1].knee.rotation.x=-SJ.rkn;
 // biểu cảm và chuyển động phụ: chớp mắt, cười, râu + mũ đung đưa, ngón tay
 const m=ST.mode,move=m==="walk"||m==="run",talk=BUB.on&&BUB.age<1.7;
 const blink=(t%3.7)<.13?1:0;for(const l of SAN.lids){l.position.y=.283-.024*blink;l.scale.y=1+1.5*blink}
 SAN.mouth.scale.y=talk?.7+.8*Math.abs(Math.sin(t*9)):.55;
 const up=talk?.012:0;SAN.browL.position.y=SAN.browR.position.y=.31+up;
 SAN.beard.rotation.x=(move?.09*Math.sin(ST.ph*2):.015*Math.sin(t*1.8))-SJ.hd*.35+(talk?.03*Math.sin(t*18):0);
 SAN.hatTop.rotation.z=move?.09*Math.sin(ST.ph*2-.8):.025*Math.sin(t*1.4);
 SAN.pom.rotation.z=move?.7*Math.sin(ST.ph*2-1.7):.12*Math.sin(t*2.1);
 SAN.spine.scale.setScalar(1+.008*Math.sin(t*2));
 SAN.sack.rotation.z=move?.09*Math.sin(ST.ph):0;SAN.sack.position.y=.5+(move?.04*Math.abs(Math.cos(ST.ph)):0);
 const curl=m==="sitwave"||m==="wave"||m==="brake"?.05:m==="hold"||m==="dig"||m==="tear"?1:.4;
 for(const[a,b]of SAN.fing){a.rotation.x+=(-curl*.8-a.rotation.x)*k;b.rotation.x+=(-curl-b.rotation.x)*k}}

// ================= hiệu ứng theo từng hành động =================
const santaKey=new THREE.PointLight(0xffd9b0,0,11,1.5),santaRim=new THREE.PointLight(0x7fb4ff,0,9,1.6);world.add(santaKey,santaRim);
const SPN=600,spPos=new Float32Array(SPN*3).fill(-50),spCol=new Float32Array(SPN*3),spBase=new Float32Array(SPN*3),spVel=new Float32Array(SPN*3),spLife=new Float32Array(SPN),spMax=new Float32Array(SPN);let spI=0;
const spGeo=new THREE.BufferGeometry();spGeo.setAttribute("position",new THREE.BufferAttribute(spPos,3));spGeo.setAttribute("color",new THREE.BufferAttribute(spCol,3));
const spPts=new THREE.Points(spGeo,new THREE.PointsMaterial({map:GLOWT,size:.3,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));spPts.frustumCulled=false;world.add(spPts);
const GOLD=[1,.8,.35],ICE=[.6,.85,1],ROSE=[1,.45,.55],MINT=[.5,1,.65];
function spark(p,n,col,spread,up){for(let i=0;i<n;i++){const k=spI++%SPN,j=k*3;spPos.set([p.x+U(-.1,.1),p.y+U(-.1,.1),p.z+U(-.1,.1)],j);spVel.set([U(-1,1)*spread,U(-.4,1)*up,U(-1,1)*spread],j);spBase.set(col,j);spLife[k]=spMax[k]=U(.6,1.3)}}
const FPN=44,fpM=new THREE.InstancedMesh(new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2),stdM(0x7f8fc0,1,{transparent:true,opacity:.55,depthWrite:false}),FPN);fpM.frustumCulled=false;world.add(fpM);
const fps=Array.from({length:FPN},()=>({x:0,z:0,a:0,life:0}));let fpI=0;
const CHN=90,chM=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),stdM(0xf3f7ff,.9,{flatShading:true,emissive:0x1a2244,emissiveIntensity:.4}),CHN);chM.frustumCulled=false;chM.castShadow=true;world.add(chM);
const chunks=Array.from({length:CHN},()=>({p:new THREE.Vector3(0,-50,0),v:new THREE.Vector3(),life:0,s:.1}));let chI=0;
function toss(p,n,dx,dz){for(let i=0;i<n;i++){const c=chunks[chI++%CHN];c.p.copy(p);c.v.set(dx+U(-1,1),U(2,4.5),dz+U(-1,1));c.life=U(.8,1.5);c.s=U(.05,.13)}}
const RINGS=Array.from({length:6},()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.visible=false;world.add(m);return{m,t:9,r:1}});let rgI=0;
function pulse(x,z,r,hex){const q=RINGS[rgI++%RINGS.length];q.t=0;q.r=r;q.m.position.set(x,.08,z);q.m.material.color.setHex(hex);q.m.visible=true}
// bong bóng lời thoại
const bubC=mkCanvas(512,192),bubT=tex(bubC),bubS=new THREE.Sprite(new THREE.SpriteMaterial({map:bubT,transparent:true,depthTest:false,depthWrite:false,fog:false}));bubS.renderOrder=20;bubS.visible=false;world.add(bubS);
const BUB={on:false,age:0,dur:0};
function say(text,dur){const g=bubC.getContext("2d");g.clearRect(0,0,512,192);g.fillStyle="rgba(255,250,238,.96)";g.strokeStyle="#c9a35a";g.lineWidth=6;
 const x=8,y=8,w=496,h=132,r=40;g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(286,y+h);g.lineTo(256,184);g.lineTo(226,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();g.fill();g.stroke();
 let size=54;do{g.font=`600 ${size}px ${HAND}`;size-=2}while(g.measureText(text).width>450&&size>24);
 g.fillStyle="#8a1220";g.textAlign="center";g.textBaseline="middle";g.fillText(text,256,76);bubT.needsUpdate=true;BUB.on=true;BUB.age=0;BUB.dur=dur||2.6}
const LINES={peek:"Ơ… ai gọi ông đấy?",comeOut:"Ho ho ho! Giáng sinh đến rồi!",summon:"Tuần lộc ơi, đón ông!",board:"Lên xe thôi nào!",fly:"Hẹn gặp lại!",tear:"Xem trong hộp có gì nào…",lift:"Ồ, một cuốn sách!",present:"Quà của con đây!",arrive:"Ho ho ho! Ông quay lại đây!"};
const AF={s:"",mode:"",step:0,em:0,pat:0,waving:false,said:""};
const _hl=new THREE.Vector3(),_hr=new THREE.Vector3(),_c=new THREE.Vector3(),_d=new THREE.Object3D();
function actionFx(dt){
 const S=ST,m=S.mode,vis=santaG.visible,fx=Math.sin(S.yaw),fz=Math.cos(S.yaw);
 if(S.s!==AF.s){AF.s=S.s;AF.said="";if(LINES[S.s])say(LINES[S.s]);else BUB.on=false;
  if(S.s==="present"){_c.set(S.x,2.6,S.z+1);spark(_c,90,GOLD,2.4,2.2);pulse(S.x,S.z,3,0xffd27a)}}
 if(m!==AF.mode){if(vis&&m==="kneel"){burst(S.x,.12,S.z,30,2.2,2.2);pulse(S.x,S.z,2,0x9fc4ff)}
  if(m==="brake"){burst(S.x+fx,.15,S.z+fz,60,3.2,3.6);pulse(S.x,S.z,2.6,0xcfe0ff)}AF.mode=m}
 santaG.updateMatrixWorld(true);
 SAN.arm[-1].hand.localToWorld(_hl.set(0,-.09,.03));SAN.arm[1].hand.localToWorld(_hr.set(0,-.09,.03));
 // bước chân: dấu chân và tuyết bắn
 if(vis&&(m==="walk"||m==="run")){const sg=Math.sign(Math.sin(S.ph))||1;if(sg!==AF.step){AF.step=sg;const x=S.x+fz*.3*sg,z=S.z-fx*.3*sg,f=fps[fpI++%FPN];f.x=x;f.z=z;f.a=S.yaw;f.life=7;burst(x,.08,z,m==="run"?16:7,1.1,m==="run"?2.4:1.5)}}
 AF.em+=dt;const tick=AF.em>.05;if(tick)AF.em=0;
 if(vis&&tick){
  if(m==="tear"&&S.t>.4){spark(_hl,3,GOLD,1.8,2);spark(_hr,3,S.t%.6<.3?ROSE:MINT,1.8,2)}
  if(m==="cast"||m==="cast0"||m==="push"){spark(_hr,4,ROSE,1.2,1.4);spark(_hl,m==="push"?4:0,ROSE,1.2,1.4)}
  if(m==="reach"){spark(_hl,2,GOLD,.6,1);spark(_hr,2,GOLD,.6,1)}
  if(m==="hold"){const a=t*3.2;_c.copy(_hl).add(_hr).multiplyScalar(.5);_c.x+=Math.cos(a)*.75;_c.z+=Math.sin(a)*.75;_c.y+=.25*Math.sin(a*.7);spark(_c,2,GOLD,.15,.3)}
  if(m==="wave"||m==="sitwave"){spark(_hr,4,[GOLD,ICE,ROSE,MINT][(t*5|0)%4],.5,.7)}
  if(m==="run")spark(_c.set(S.x-fx,1.6+U(-1,1),S.z-fz),2,ICE,.3,.2)}
 if(vis&&m==="pat"){const sg=Math.sign(Math.sin(S.t*12));if(sg!==AF.pat){AF.pat=sg;const p=sg>0?_hl:_hr;burst(p.x,.3,p.z,12,1.8,1.6);pulse(p.x,p.z,.9,0xcfe0ff)}}
 const waving=m==="wave"&&S.s==="idle0";if(waving&&!AF.waving)say("Ú òa! Suỵt…",1.1);AF.waving=waving;
 // cập nhật hạt, dấu chân, cục tuyết, vòng sáng
 for(let i=0;i<SPN;i++){const j=i*3;if(spLife[i]<=0)continue;spLife[i]-=dt;spVel[j+1]-=1.2*dt;for(let k=0;k<3;k++)spPos[j+k]+=spVel[j+k]*dt;const f=Math.max(0,spLife[i]/spMax[i])*(.7+.3*Math.sin(t*22+i));for(let k=0;k<3;k++)spCol[j+k]=spBase[j+k]*f;if(spLife[i]<=0)spPos[j+1]=-50}
 spGeo.attributes.position.needsUpdate=spGeo.attributes.color.needsUpdate=true;
 fps.forEach((f,i)=>{if(f.life>0)f.life-=dt;const s=clamp(f.life,0,1);_d.position.set(f.x,.035,f.z);_d.rotation.set(0,f.a,0);_d.scale.set(Math.max(.17*s,1e-4),1,Math.max(.3*s,1e-4));_d.updateMatrix();fpM.setMatrixAt(i,_d.matrix)});fpM.instanceMatrix.needsUpdate=true;
 chunks.forEach((c,i)=>{let s=0;if(c.life>0){c.life-=dt;c.v.y-=10*dt;c.p.addScaledVector(c.v,dt);if(c.p.y<.06){c.p.y=.06;c.v.set(0,0,0)}s=c.s*clamp(c.life*2,0,1)}_d.position.copy(c.p);_d.rotation.set(c.life*7,c.life*5,0);_d.scale.setScalar(Math.max(s,1e-4));_d.updateMatrix();chM.setMatrixAt(i,_d.matrix)});chM.instanceMatrix.needsUpdate=true;
 for(const q of RINGS){if(!q.m.visible)continue;q.t+=dt;const k=q.t/.7;q.m.scale.setScalar(.2+q.r*Math.sqrt(k));q.m.material.opacity=.8*(1-k);if(k>=1)q.m.visible=false}
 // đèn đi theo ông già để nổi khối
 santaKey.intensity+=((vis?1.5-.9*FOC:0)-santaKey.intensity)*Math.min(1,dt*3);santaRim.intensity=santaKey.intensity*1.2;
 santaKey.position.set(S.x+1.2,4,S.z+3.6);santaRim.position.set(S.x-2.2,4.2,S.z-2);
 // bong bóng thoại
 if(BUB.on){BUB.age+=dt;if(BUB.age>BUB.dur)BUB.on=false}
 bubS.visible=BUB.on&&vis;if(bubS.visible){const k=Math.min(1,BUB.age*5)*Math.min(1,(BUB.dur-BUB.age)*4),sc=Math.max(.01,k)*(LAY.a<.9?2.8:3.5)*(1-.25*FOC);bubS.scale.set(sc,sc*.375,1);
  bubS.position.set(S.x,lerp(S.y+(SAN.hips.position.y+2.2)*santaG.scale.x+.25,6.5,FOC),S.z)}}

// ================= tuần lộc 3D ghé gặm cây thông =================
const DS=1.4,deerG=new THREE.Group();deerG.visible=false;world.add(deerG);
const DR={legs:[]};
function mkDeer(deerG,DR,look){const hide=stdM(0x8a5a34,.9,{bumpMap:furN,bumpScale:1.2,emissive:0x1c0e06,emissiveIntensity:.35}),dark=stdM(0x4f321f,.9,{bumpMap:furN,bumpScale:.8}),
  cream=stdM(0xe8d9bd,.95,{bumpMap:furN,bumpScale:1}),horn=stdM(0xcaa36a,.6,{emissive:0x2a1c0a,emissiveIntensity:.3}),hoof=stdM(0x1c130d,.35),
  red=new THREE.MeshStandardMaterial({color:0xff2b2b,emissive:0xd51010,emissiveIntensity:.8,roughness:.25});
 const body=new THREE.Group();body.position.y=1.22;deerG.add(body);DR.body=body;
 mesh(body,taper([V(0,0,-.72),V(0,-.04,-.25),V(0,-.03,.2),V(0,.06,.62)],.34,.36,24,24),hide);
 ball(body,hide,0,0,-.7,.36,.37,.34);ball(body,hide,0,.06,.6,.38,.42,.36);ball(body,cream,0,-.17,-.02,.27,.19,.6);ball(body,cream,0,.04,-.98,.17,.2,.08);
 ball(body,cream,0,.24,-1.04,.09,.13,.09);
 tufts(body,200,(u,r)=>{const a=r()*TAU,y=r();return[Math.cos(a)*.24*(1-y*.4),.28-y*.55,.72+Math.abs(Math.sin(a))*.17]},.055);
 // tấm choàng hoa văn, đốm lông, vớ sọc và đồ trang trí trên gạc
 {const [base,edge]=[["#b3121f","#14603c"],["#14603c","#b3121f"],["#1d4f9c","#e0407f"],["#6a2c91","#14603c"],["#c2410c","#1d4f9c"]][look],
   c=mkCanvas(512,256),g=c.getContext("2d");g.fillStyle=base;g.fillRect(0,0,512,256);
  for(const y of[0,212]){g.fillStyle=edge;g.fillRect(0,y,512,44);g.strokeStyle="#ffd45e";g.lineWidth=7;g.beginPath();for(let x=0;x<=512;x+=32)g.lineTo(x,y+(x/32%2?10:34));g.stroke()}
  for(let i=0;i<7;i++){const x=40+i*72,y=i%2?100:156;g.strokeStyle="#fff6df";g.lineWidth=6;g.beginPath();for(let k=0;k<3;k++){const a=k*Math.PI/3,dx=Math.cos(a)*27,dy=Math.sin(a)*27;g.moveTo(x-dx,y-dy);g.lineTo(x+dx,y+dy)}g.stroke();g.fillStyle="#ffd45e";g.beginPath();g.arc(x,i%2?176:80,9,0,TAU);g.fill()}
  const map=tex(c),cg=new THREE.CylinderGeometry(.395,.395,.95,40,1,true,Math.PI-1.9,3.8);cg.rotateX(Math.PI/2);
  mesh(body,cg,stdM(0xffffff,.65,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.22,side:THREE.DoubleSide}),0,0,-.08);
  for(const z of[-.56,.4]){const t1=mesh(body,new THREE.TorusGeometry(.398,.028,8,40,3.8),goldM,0,0,z);t1.rotation.z=Math.PI/2-1.9}
  for(const s of[-1,1])for(const[y,z]of[[.13,-.74],[.02,-.88],[.22,-.85]])ball(body,cream,s*(.3-Math.abs(z+.74)),y,z,.05,.05,.04)}
 // vòng cổ đỏ + chuông vàng
 const neck=new THREE.Group();neck.position.set(0,.16,.7);body.add(neck);DR.neck=neck;
 mesh(neck,taper([V(0,-.08,-.08),V(0,.28,.16),V(0,.62,.36),V(0,.78,.48)],.25,.15,20,20),hide);
 const col=mesh(neck,new THREE.TorusGeometry(.245,.045,10,32),velvetM,0,.2,.11);col.rotation.x=Math.PI/2+.5;
 for(const x of[-.12,0,.12]){ball(neck,goldM,x,.1-Math.abs(x)*-.1,.37-Math.abs(x)*.5,.055);}
 const head=new THREE.Group();head.position.set(0,.8,.5);neck.add(head);DR.head=head;
 ball(head,hide,0,.04,.02,.2,.2,.23);mesh(head,taper([V(0,.02,.1),V(0,-.04,.3),V(0,-.08,.46)],.15,.095,12,18),hide);
 ball(head,cream,0,-.08,.45,.11,.095,.11);ball(head,red,0,-.045,.545,.066,.06,.055);
 const jaw=new THREE.Group();jaw.position.set(0,-.12,.16);head.add(jaw);DR.jaw=jaw;ball(jaw,cream,0,-.035,.2,.085,.04,.2);
 for(const s of[-1,1]){
  ball(head,eyeM,s*.135,.09,.17,.052,.056,.042);ball(head,pupilM,s*.158,.09,.199,.028,.032,.018);ball(head,glintM,s*.165,.108,.216,.009);
  const ear=new THREE.Group();ear.position.set(s*.17,.15,-.07);ear.rotation.set(-.3,0,-s*1);head.add(ear);DR[s<0?"earL":"earR"]=ear;ball(ear,hide,0,.12,0,.065,.15,.035);ball(ear,cream,0,.12,.025,.038,.1,.018);
  // gạc nhiều nhánh
  const horns=[[V(s*.08,.19,-.02),V(s*.22,.45,-.1),V(s*.42,.66,-.12),V(s*.46,.95,-.02)],[V(s*.19,.4,-.08),V(s*.2,.54,.12),V(s*.18,.68,.17)],[V(s*.37,.62,-.12),V(s*.62,.74,-.14),V(s*.7,.9,-.1)],[V(s*.44,.8,-.08),V(s*.34,.98,.02)]];
  [[.42,.66,-.12,0xe0303f],[.62,.74,-.14,0x3f9cf0],[.2,.54,.12,0x35c26a]].forEach(([x,y,z,c])=>ball(head,stdM(c,.2,{metalness:.5,emissive:c,emissiveIntensity:.35}),s*x,y-.11,z,.055));
  horns.forEach((h,i)=>{const r=i?.032:.05;mesh(head,taper(h,r,.014,16,8),horn);ball(head,horn,h[h.length-1].x,h[h.length-1].y,h[h.length-1].z,.017)})}
 for(const[x,z,front]of[[-.22,.52,1],[.22,.52,1],[-.22,-.6,0],[.22,-.6,0]]){
  const hip=new THREE.Group();hip.position.set(x,-.08,z);body.add(hip);limb(hip,.15,.085,.52,hide);
  const knee=new THREE.Group();knee.position.y=-.52;hip.add(knee);limb(knee,.085,.06,.46,dark);
  mesh(knee,new THREE.CylinderGeometry(.075,.1,.13,16),hoof,0,-.55,.015);for(let j=0;j<3;j++)mesh(knee,new THREE.CylinderGeometry(.074,.072,.055,16),j%2?cream:velvetM,0,-.3-j*.055,0);DR.legs.push({hip,knee,front,ph:(front?0:Math.PI*.5)+(x>0?Math.PI:0)})}}
mkDeer(deerG,DR,0);deerG.scale.setScalar(DS);
// vụn lá rơi khi gặm
const LBN=60,lbM=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1),stdM(0x2f8a4c,.8,{emissive:0x0a2a14,emissiveIntensity:.6}),LBN);lbM.frustumCulled=false;world.add(lbM);
const leafs=Array.from({length:LBN},()=>({p:new THREE.Vector3(0,-50,0),v:new THREE.Vector3(),life:0}));let lbI=0;
const DE={s:"wait",t:0,next:6,x:0,z:0,yaw:0,ph:0,dip:0,em:0};
function rightX(z){let lo=-30,hi=90;for(let i=0;i<18;i++){const m=(lo+hi)/2;_v.set(m,0,z).project(camera);if(_v.x>1)hi=m;else lo=m}return(lo+hi)/2}
const _mz=new THREE.Vector3();
function updDeer(dt){
 const E=DE;E.t+=dt;
 // điểm đứng gặm: trước-phải cây (màn hình dọc thì lệch ra phía trước)
 const an=LAY.a<.9?1.2:.6,D=4.6,tx=LAY.tx+D*Math.cos(an),tz=D*Math.sin(an),far=Math.max(rightX(tz)+2.6,tx+3);
 const turn=a=>{const d=Math.atan2(Math.sin(a-E.yaw),Math.cos(a-E.yaw));E.yaw+=d*Math.min(1,dt*3)},go=(s)=>{E.s=s;E.t=0};
 let walk=false,dipT=0,eat=false;
 if(E.s==="wait"){if(E.t>E.next){go("in");E.x=far;E.z=tz;E.yaw=-Math.PI/2}}
 else if(E.s==="in"){walk=true;turn(-Math.PI/2);E.x=Math.max(tx,E.x-1.7*dt);E.z=tz;if(E.x<=tx)go("eat")}
 else if(E.s==="eat"){E.x=tx;E.z=tz;turn(Math.atan2(LAY.tx-tx,-tz));dipT=E.t>1&&E.t<8?1:0;eat=E.t>1.8&&E.t<8;if(E.t>9.4)go("out")}
 else{walk=true;turn(Math.PI/2);E.x+=1.9*dt*Math.max(0,Math.sin(E.yaw));if(E.x>=far){go("wait");E.next=U(18,32)}}
 deerG.visible=E.s!=="wait";
 E.dip+=(dipT-E.dip)*Math.min(1,dt*2.5);if(walk)E.ph+=dt*5.2;
 deerG.position.set(E.x,walk?Math.abs(Math.sin(E.ph))*.07:0,E.z);deerG.rotation.y=E.yaw;
 for(const l of DR.legs){const s=walk?Math.sin(E.ph+l.ph):0,c=walk?Math.cos(E.ph+l.ph):0;l.hip.rotation.x=-.45*s;l.knee.rotation.x=(l.front?1:-.6)*.7*Math.max(0,c)+(l.front?0:-.04)}
 const chew=eat?Math.sin(t*11):0,tug=eat?Math.sin(t*3.7):0;
 DR.neck.rotation.x=E.dip*(.42+.09*tug)+(walk?.05*Math.sin(E.ph*2):0);
 DR.head.rotation.set(-E.dip*.2+.07*chew*E.dip,eat?.18*Math.sin(t*2.1):.06*Math.sin(t*.9),eat?.1*tug:0);
 DR.jaw.rotation.x=eat?.3*Math.abs(chew):0;
 DR.earL.rotation.x=-.3+.25*Math.max(0,Math.sin(t*5.3))**6;DR.earR.rotation.x=-.3+.25*Math.max(0,Math.sin(t*4.1+2))**6;
 treeG.rotation.z=eat?.007*Math.sin(t*13)*Math.max(0,tug):0;
 if(eat){E.em+=dt;if(E.em>.12){E.em=0;deerG.updateMatrixWorld(true);DR.head.localToWorld(_mz.set(0,-.12,.55));for(let i=0;i<3;i++){const q=leafs[lbI++%LBN];q.p.copy(_mz);q.v.set(U(-.8,.8),U(-.2,1.4),U(-.8,.8));q.life=U(.9,1.8)}}}
 leafs.forEach((q,i)=>{let s=0;if(q.life>0){q.life-=dt;q.v.y-=4*dt;q.p.addScaledVector(q.v,dt);if(q.p.y<.05){q.p.y=.05;q.v.set(0,0,0)}s=.07*clamp(q.life*2,0,1)}_d.position.copy(q.p);_d.rotation.set(q.life*9,q.life*6,0);_d.scale.setScalar(Math.max(s,1e-4));_d.updateMatrix();lbM.setMatrixAt(i,_d.matrix)});lbM.instanceMatrix.needsUpdate=true}

// ================= cỗ xe tuần lộc bay đón ông già Noel =================
const rig=new THREE.Group();rig.visible=false;rig.rotation.order="YXZ";rig.scale.setScalar(RS);world.add(rig);
const TEAM=[];
{const red=stdM(0xb3121f,.35,{metalness:.35,emissive:0x2a0308,emissiveIntensity:.6}),green=stdM(0x14603c,.5),wood=stdM(0x6b3f22,.7);
 const box=(w,h,l,m,x,y,z)=>mesh(rig,new THREE.BoxGeometry(w,h,l),m,x,y,z);
 box(1.9,.14,2.7,wood,0,.4,0);
 for(const s of[-1,1]){box(.13,.55,2.3,red,s*.98,.72,-.15);mesh(rig,taper([V(s*.98,1.02,-1.3),V(s*.98,.98,-.3),V(s*.98,.9,.6),V(s*.98,1.15,1.25)],.07,.07,30,10),goldM);
  mesh(rig,taper([V(s*.85,.07,-1.55),V(s*.85,.02,0),V(s*.85,.06,1.3),V(s*.85,.45,1.85),V(s*.85,.8,1.6),V(s*.85,.65,1.4)],.075,.05,48,10),goldM);
  for(const z of[-.8,.8])box(.08,.36,.08,goldM,s*.85,.23,z);
  ball(rig,goldM,s*.98,1.15,1.25,.11);ball(rig,new THREE.MeshBasicMaterial({color:0xffd27a}),s*1.0,1.25,-1.3,.12)}
 // ghế ngồi đỏ, lưng cao bọc nhung
 box(1.6,.28,.85,velvetM,0,.84,-.55);box(1.8,1.55,.2,red,0,1.35,-1.25);box(1.5,1.15,.08,velvetM,0,1.45,-1.12);
 mesh(rig,new THREE.CylinderGeometry(.14,.14,1.9,20),goldM,0,2.15,-1.25).rotation.z=Math.PI/2;
 box(1.9,.55,.14,red,0,.7,1.3);mesh(rig,lumpy(new THREE.SphereGeometry(1,28,20),57),sackM,0,1.05,-1.85,.7,.75,.55);
 // đàn 4 tuần lộc và dây cương
 const rein=stdM(0x5a2a14,.6);
 [[-.7,3.3],[.7,3.3],[-.7,5.6],[.7,5.6]].forEach(([x,z],i)=>{const g=new THREE.Group(),dr={legs:[]};mkDeer(g,dr,i+1);g.position.set(x,.02,z);g.scale.setScalar(.95);rig.add(g);TEAM.push({g,dr,ph:i*1.3})});
 for(const s of[-1,1]){mesh(rig,taper([V(s*.6,1.05,1.35),V(s*.95,1.25,2.5),V(s*.92,1.45,3.75),V(s*.95,1.3,4.9),V(s*.9,1.45,6.05)],.022,.022,48,6),rein);
  for(let k=0;k<6;k++)ball(rig,goldM,s*.94,1.27+.09*(k%2),2+k*.75,.065)}}
const RG={mode:"off",t:0,em:0};const _rp=new THREE.Vector3(),_rq=new THREE.Vector3(),_seat=new THREE.Vector3();
const FLY_IN=5,FLY_OUT=4.8;
const rigGo=m=>{RG.mode=m;RG.t=0};
// đường bay: k=0 ở trên trời, k=1 đáp đất (in) — out bay ngược lên trời bên kia
// đường bay cong: cổng lâu đài <-> chỗ đỗ. s=0 ở đầu đường, s=1 ở cuối đường
const FP=[0,1,2,3].map(()=>new THREE.Vector3());
function flyPath(out,H){const m=Math.min(1,LAY.a*1.2),G=CASTLE.gate;
 if(out){FP[0].copy(H);FP[1].set(H.x-7*m,H.y+3,H.z+1);FP[2].set(G.x+2*m,G.y-3,G.z+13);FP[3].copy(G)}
 else{FP[0].copy(G);FP[1].set(G.x+9*m,G.y-2,G.z+12);FP[2].set(H.x+11*m,H.y,H.z-5);FP[3].copy(H)}}
function bez(s,v){const a=1-s;return v.set(0,0,0).addScaledVector(FP[0],a*a*a).addScaledVector(FP[1],3*a*a*s).addScaledVector(FP[2],3*a*s*s).addScaledVector(FP[3],s*s*s)}
const parkYaw=()=>LAY.a<.9?-.55:-.82;
const SEAT=new THREE.Vector3(0,.46,-.45),SIDE=new THREE.Vector3(1.75,0,-.3);
function updRig(dt){
 RG.t+=dt;rig.visible=RG.mode!=="off";if(!rig.visible)return;
 const H=ST.Q;let yaw=parkYaw(),pitch=0,air=false;
 if(RG.mode==="park")rig.position.set(H.x,H.y,H.z);
 else{const out=RG.mode==="out",D=out?FLY_OUT:FLY_IN,k=clamp(RG.t/D,0,1),sv=out?Math.pow(k,1.5):1-Math.pow(1-k,1.6);flyPath(out,H);bez(sv,rig.position);
  bez(clamp(sv-.02,0,1),_rp);bez(clamp(sv+.02,0,1),_rq);pitch=clamp(-Math.atan2(_rq.y-_rp.y,Math.hypot(_rq.x-_rp.x,_rq.z-_rp.z)+1e-4),-.24,.24)*sstep(0,.35,out?k:1-k);air=out||k<.93;
  const near=out?1-sv:sv;                        // 0 = ngay cổng lâu đài
  rig.scale.setScalar(RS*(.2+.8*sstep(0,.75,near)));
  const fy=Math.atan2(_rq.x-_rp.x,_rq.z-_rp.z),d=Math.atan2(Math.sin(fy-yaw),Math.cos(fy-yaw));yaw+=d*sstep(0,.25,out?sv:1-sv);
  if(!out&&RG.t<=dt+1e-3)gateFlash();
  if(k>=1){rig.scale.setScalar(RS);if(out){RG.mode="off";rig.visible=false;gateFlash()}else{RG.mode="park";burst(H.x,.2,H.z,70,3.5,3.2);pulse(H.x,H.z,5,0xcfe0ff)}}}
 if(RG.mode==="park")rig.scale.setScalar(RS);
 rig.rotation.set(pitch,yaw,air?.04*Math.sin(t*3):0);
 // chặn đất: điểm thấp nhất của xe và đàn tuần lộc không bao giờ lọt dưới mặt tuyết
 {rig.updateMatrixWorld(true);let low=1e9;for(const x of[-1,1])for(const[y,z]of[[0,-1.6],[0,1.9],[0,2.7],[0,6.1],[.3,7]])low=Math.min(low,_rp.set(x,y,z).applyMatrix4(rig.matrixWorld).y);
  const floor=H.y+(air?.16*rig.scale.x:0);if(low<floor)rig.position.y+=floor-low}
 for(const d of TEAM){const ph=t*9+d.ph;for(const l of d.dr.legs){const s=air?Math.sin(ph+(l.front?0:2.4)):0;l.hip.rotation.x=s*.8;l.knee.rotation.x=air?(l.front?1:-.5)*(.4+.6*Math.max(0,Math.cos(ph))):0}
  d.g.position.y=.02+(air?.16*Math.sin(ph*.5):0);d.dr.neck.rotation.x=(air?.12:.05)*Math.sin(t*(air?4.5:1.6)+d.ph);d.dr.head.rotation.y=air?0:.25*Math.sin(t*.9+d.ph)}
 rig.updateMatrixWorld(true);rig.localToWorld(_seat.copy(SEAT));
 RG.em+=dt;if(air&&RG.em>.035){RG.em=0;rig.localToWorld(_rp.set(U(-.9,.9),.1,-1.7));spark(_rp,5,Math.random()<.5?GOLD:ICE,.6,.5)}}

// ---------- hai tay với theo một điểm (IK) ----------
const v3=(x,y,z)=>new THREE.Vector3(x,y,z),_sa=new THREE.Vector3();
const _ik=[0,1,2,3,4,5,6,7].map(()=>new THREE.Vector3()),_m1=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_qa=new THREE.Quaternion();
function armIK(side,target,w){ // target: toạ độ cục bộ của ông già
 const A=SAN.arm[side],a=.46,c=.5,[p,t1,v,e,n,vn,vp]=_ik;
 santaG.updateMatrixWorld(true);p.copy(target);santaG.localToWorld(p);SAN.spine.worldToLocal(p);t1.copy(p).sub(A.sh.position);
 const d=clamp(t1.length(),.2,a+c-.005);t1.normalize();const bend=Math.acos(clamp((d*d-a*a-c*c)/(2*a*c),-1,1));
 v.set(0,-a-c*Math.cos(bend),c*Math.sin(bend)).normalize();
 vp.set(0,-1,0);vp.addScaledVector(v,-vp.dot(v));if(vp.lengthSq()<1e-6)vp.set(0,0,-1);vp.normalize();
 e.set(side*.9,-.5,-.45);e.addScaledVector(t1,-e.dot(t1)).normalize();
 _m1.makeBasis(v,vp,n.crossVectors(v,vp));_m2.makeBasis(t1,e,vn.crossVectors(t1,e));_m2.multiply(_m1.transpose());_qa.setFromRotationMatrix(_m2);
 A.sh.quaternion.slerp(_qa,w);A.el.rotation.x+=(-bend-A.el.rotation.x)*w}

// ================= tia sét (dải tam giác gấp khúc, mặt phẳng XY) =================
function mkBolt(parent,color,width,fog){const N=12,pos=new Float32Array(N*18),geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
 const mk=(c,op)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,blending:fog?THREE.NormalBlending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false}));m.frustumCulled=false;parent.add(m);return m};
 const mesh1=mk(color,.95);
 return{mesh:mesh1,set(ax,ay,bx,by,amp,z){const pts=[];const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  for(let i=0;i<=N;i++){const u=i/N,o=(i&&i<N)?U(-amp,amp):0;pts.push([ax+dx*u+nx*o,ay+dy*u+ny*o])}
  for(let i=0;i<N;i++){const[x0,y0]=pts[i],[x1,y1]=pts[i+1],w0=width*(1-i/N*.8),w1=width*(1-(i+1)/N*.8);
   pos.set([x0+nx*w0,y0+ny*w0,z,x0-nx*w0,y0-ny*w0,z,x1+nx*w1,y1+ny*w1,z,x1+nx*w1,y1+ny*w1,z,x0-nx*w0,y0-ny*w0,z,x1-nx*w1,y1-ny*w1,z],i*18)}
  geo.attributes.position.needsUpdate=true}}}

// ================= cánh cổng không gian =================
const portal=new THREE.Group();portal.visible=false;world.add(portal);
const POR={p:new THREE.Vector3(),open:0,em:0,R:1.75};
const vortexM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0}},
 vertexShader:"varying vec2 vUv;void main(){vUv=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
 fragmentShader:`varying vec2 vUv;uniform float uT;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float r=length(vUv),a=atan(vUv.y,vUv.x),sw=a+2.6/(r+.25)-uT*2.2;
  float n=nz(vec2(cos(sw),sin(sw))*3.+r*4.-uT)*.65+nz(vec2(cos(sw*2.),sin(sw*2.))*4.-r*7.+uT*2.)*.35;
  float arm=pow(.5+.5*sin(sw*4.+n*4.),3.);
  vec3 c=mix(vec3(.02,0.,.05),vec3(.45,0.,.12),smoothstep(.1,.7,r)*n*1.6);
  c+=vec3(1.,.12,.08)*arm*smoothstep(.15,.8,r);c+=vec3(1.,.55,.25)*smoothstep(.75,.95,r)*(.5+n);
  c+=vec3(.6,.3,1.)*smoothstep(.62,.8,n)*(1.-r)*.9;c+=vec3(1.,.9,1.)*step(.985,h(floor(vec2(sw*12.,r*30.+uT*9.))))*r;
  gl_FragColor=vec4(c,smoothstep(1.,.9,r));}`});
portal.add(new THREE.Mesh(new THREE.CircleGeometry(1,72),vortexM));
const rimM=[[0xe8050c,.085,1],[0xffa070,.02,1.05],[0x6a10d0,.05,1.14]].map(([c,w,r])=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,w,10,90),new THREE.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,toneMapped:false}));portal.add(m);return m});
const porGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWT,color:0xc00018,depthWrite:false,transparent:true,opacity:.6}));porGlow.scale.setScalar(4.6);porGlow.position.z=-.2;portal.add(porGlow);
const porBolts=Array.from({length:14},(_,i)=>mkBolt(portal,i%3?0xff0a1e:0xff8a95,i%3?.06:.03,true));
const porLight=new THREE.PointLight(0xff2a30,0,14,1.5);world.add(porLight);
const SUCK=Array.from({length:160},()=>({a:U(0,TAU),r:U(.2,2.6),v:U(.6,1.6)})),suckPos=new Float32Array(480),suckGeo=new THREE.BufferGeometry();suckGeo.setAttribute("position",new THREE.BufferAttribute(suckPos,3));
{const p=new THREE.Points(suckGeo,new THREE.PointsMaterial({map:GLOWT,color:0xff6a50,size:.22,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));p.frustumCulled=false;portal.add(p)}
function updPortal(dt){
 const o=POR.open;portal.visible=o>.01;porLight.intensity=3.2*o*(.8+.2*Math.sin(t*23));porLight.position.copy(POR.p);porLight.position.z+=1;
 if(!portal.visible)return;
 portal.position.copy(POR.p);portal.quaternion.copy(camera.quaternion);portal.scale.setScalar(POR.R*o*(1+.02*Math.sin(t*9)));
 vortexM.uniforms.uT.value=t;rimM.forEach((m,i)=>{m.rotation.z=t*(i%2?-1:1.4);m.scale.setScalar(1+.025*Math.sin(t*(11+i*5)))});
 POR.em+=dt;if(POR.em>.07){POR.em=0;porBolts.forEach((b,i)=>{b.mesh.visible=R()<.65;const a=i/porBolts.length*TAU+U(-.25,.25),a2=a+U(-.45,.45),r2=U(1.45,2.3);b.set(Math.cos(a),Math.sin(a),Math.cos(a2)*r2,Math.sin(a2)*r2,.16,.02)})}
 SUCK.forEach((q,i)=>{q.r-=q.v*dt*(1.2+1/(q.r+.4))*.7;q.a+=dt*2.4/(q.r+.3);if(q.r<.08){q.r=U(1.6,2.6);q.a=U(0,TAU)}suckPos.set([Math.cos(q.a)*q.r,Math.sin(q.a)*q.r,.06],i*3)});suckGeo.attributes.position.needsUpdate=true}

// ================= không gian nứt vỡ (lớp phủ màn hình) =================
const crackC=$("crack"),cg2=crackC.getContext("2d");
const CR={t:-1,x:0,y:0,cells:[],rays:[],big:0};
function startCrack(world3,big){
 const w=crackC.width=innerWidth,h=crackC.height=innerHeight;_vp.copy(world3).project(camera);
 const cx=CR.x=(_vp.x+1)/2*w,cy=CR.y=(1-_vp.y)/2*h,Rm=Math.hypot(w,h),N=17,radii=[0,.045,.11,.21,.36,.58,1.05].map(k=>k*Rm);
 const ang=Array.from({length:N},(_,i)=>(i+U(-.3,.3))/N*TAU);
 CR.rays=ang.map(a=>radii.map(r=>{const aa=a+(r?U(-.09,.09):0),rr=r*U(.85,1.15);return[cx+Math.cos(aa)*rr,cy+Math.sin(aa)*rr]}));
 CR.cells=[];for(let i=0;i<N;i++){const A=CR.rays[i],B=CR.rays[(i+1)%N];for(let j=0;j<radii.length-1;j++){const pts=[A[j],A[j+1],B[j+1],B[j]],mx=pts.reduce((s,p)=>s+p[0],0)/4,my=pts.reduce((s,p)=>s+p[1],0)/4,d=Math.hypot(mx-cx,my-cy)||1;
   CR.cells.push({pts,mx,my,vx:(mx-cx)/d*U(120,460),vy:(my-cy)/d*U(120,460)-U(0,160),rv:U(-4,4),sh:R()})}}
 CR.t=0;CR.big=big}
function updCrack(dt){
 const g=cg2,GROW=.85,END=2.2;if(CR.t<0&&POR.open<=0){if(CR.dirty){g.clearRect(0,0,crackC.width,crackC.height);CR.dirty=false}return}
 const w=crackC.width,h=crackC.height;g.clearRect(0,0,w,h);CR.dirty=true;
 if(POR.open>0){_vp.copy(POR.p).project(camera);const px=(_vp.x+1)/2*w,py=(1-_vp.y)/2*h,gr=g.createRadialGradient(px,py,h*.12,px,py,Math.max(w,h)*.75);gr.addColorStop(0,"rgba(60,0,20,0)");gr.addColorStop(.35,`rgba(40,0,28,${.34*POR.open})`);gr.addColorStop(1,`rgba(4,0,14,${.7*POR.open})`);g.fillStyle=gr;g.fillRect(0,0,w,h)}
 if(CR.t<0)return;CR.t+=dt;const T=CR.t;if(T>END){CR.t=-1;return}
 const Rm=Math.hypot(w,h),dim=sstep(0,.3,T)*(1-sstep(1.1,END,T))*CR.big;
 {const gr=g.createRadialGradient(CR.x,CR.y,0,CR.x,CR.y,Rm*.8);gr.addColorStop(0,`rgba(255,40,40,${.28*dim})`);gr.addColorStop(.35,`rgba(70,0,20,${.34*dim})`);gr.addColorStop(1,`rgba(5,0,12,${.55*dim})`);g.fillStyle=gr;g.fillRect(0,0,w,h)}
 g.lineJoin="bevel";g.shadowColor="#ff1a2a";g.shadowBlur=14;
 if(T<GROW){const reach=Math.pow(T/GROW,.55)*Rm*.8*(CR.big?1:.35);
  const line=(a,b,lw)=>{if(Math.hypot(a[0]-CR.x,a[1]-CR.y)>reach)return;g.lineWidth=lw;g.strokeStyle="rgba(255,235,240,.95)";g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()};
  CR.rays.forEach((ray,i)=>{const nx=CR.rays[(i+1)%CR.rays.length];for(let j=0;j<ray.length-1;j++){line(ray[j],ray[j+1],Math.max(1,4.2-j*.6));if(j&&(i+j)%3)line(ray[j],nx[j],1.4)}})}
 else{const u=T-GROW,al=1-sstep(.25,END-GROW,u);
  for(const c of CR.cells){if(!CR.big&&Math.hypot(c.mx-CR.x,c.my-CR.y)>Rm*.3)continue;
   g.save();g.translate(c.mx+c.vx*u,c.my+c.vy*u+520*u*u);g.rotate(c.rv*u);const k=1-.45*u;g.scale(k,k*(1-.5*Math.abs(Math.sin(c.rv*u))));
   g.beginPath();c.pts.forEach((p,i)=>i?g.lineTo(p[0]-c.mx,p[1]-c.my):g.moveTo(p[0]-c.mx,p[1]-c.my));g.closePath();
   g.fillStyle=`rgba(${c.sh<.5?"255,90,110":"170,190,255"},${(.04+.16*c.sh)*al})`;g.fill();g.strokeStyle=`rgba(255,230,238,${.85*al})`;g.lineWidth=1.3;g.stroke();g.restore()}
  if(u<.22){g.fillStyle=`rgba(255,200,205,${(1-u/.22)*.75*(CR.big?1:.4)})`;g.fillRect(0,0,w,h)}}
 g.shadowBlur=0}

// ================= lâu đài cổ trên mây sấm sét =================
const CASTLE={g:new THREE.Group(),gate:new THREE.Vector3(),flash:0,em:0,bt:[]};world.add(CASTLE.g);
{const G=CASTLE.g,M=(c,e,ei,extra)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.9,emissive:e,emissiveIntensity:ei,fog:false},extra||{}));
 const bt=(()=>{const c=mkCanvas(128,128),g=c.getContext("2d"),r=rng(91);g.fillStyle="#b9b3c8";g.fillRect(0,0,128,128);for(let y=0;y<8;y++)for(let x=-1;x<6;x++){const l=130+r()*90|0;g.fillStyle=`rgb(${l},${l-6},${l+14})`;g.fillRect(x*26+(y%2)*13+1,y*16+1,24,14)}const t=tex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t})();
 const F={map:bt,flatShading:true},stone=M(0x9a94b4,0x14102a,.45,F),dark=M(0x5a5478,0x0e0a1c,.45,F),roof=M(0x34479a,0x0a1038,.55,{flatShading:true,metalness:.25,roughness:.55}),snow=M(0xdbe4ff,0x2a3560,.45),gold=M(0xffd36a,0x9a6a10,.8,{metalness:.6,roughness:.35}),
  flagM=M(0xc8102e,0x500010,.8,{side:THREE.DoubleSide}),win=new THREE.MeshBasicMaterial({color:0xffc45a,fog:false,toneMapped:false}),rock=M(0x55455c,0x150e1e,.6,{flatShading:true});
 const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);G.add(o);return o};
 const box=(w,h,d,m,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z),cyl=(rt,rb,h,n,m,x,y,z)=>add(new THREE.CylinderGeometry(rt,rb,h,n),m,x,y,z),cone=(r,h,n,m,x,y,z)=>add(new THREE.ConeGeometry(r,h,n),m,x,y,z);
 const arch=(w,h)=>{const sh=new THREE.Shape();sh.moveTo(-w/2,0);sh.lineTo(-w/2,h-w/2);sh.absarc(0,h-w/2,w/2,Math.PI,0,true);sh.lineTo(w/2,0);return new THREE.ShapeGeometry(sh,10)};
 const WG=arch(.2,.42),FG=arch(.3,.52),glM=new THREE.SpriteMaterial({map:GLOWT,color:0xffa840,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.45,fog:false});
 const window1=(x,y,z,a,glow)=>{const sx=Math.sin(a),cz=Math.cos(a);add(FG,gold,x,y-.05,z).rotation.y=a;add(WG,win,x+sx*.015,y,z+cz*.015).rotation.y=a;if(glow){const g=new THREE.Sprite(glM);g.position.set(x+sx*.08,y+.2,z+cz*.08);g.scale.setScalar(.85);G.add(g)}};
 CASTLE.flags=[];
 const tower=(x,z,r,h,rh)=>{cyl(r,r*1.12,h,12,stone,x,h/2,z);cyl(r*1.3,r*1.02,.3,12,dark,x,h,z);add(new THREE.TorusGeometry(r*1.3,.045,6,24),gold,x,h+.16,z).rotation.x=Math.PI/2;
  for(let k=0;k<8;k++){const a=k*TAU/8;box(r*.36,.22,.14,dark,x+Math.sin(a)*r*1.2,h+.27,z+Math.cos(a)*r*1.2).rotation.y=a}
  cone(r*1.3,rh,10,roof,x,h+.15+rh/2,z);cone(r*.56,rh*.42,10,snow,x,h+.17+rh*.79,z);cyl(.025,.025,.6,6,gold,x,h+rh+.38,z);
  const fg=new THREE.BufferGeometry();fg.setAttribute("position",new THREE.Float32BufferAttribute([0,0,0,0,-.28,0,.62,-.14,0],3));fg.computeVertexNormals();CASTLE.flags.push(add(fg,flagM,x,h+rh+.68,z));
  for(const a of[0,1.57,-1.57,3.14])for(const k of h>3.5?[.38,.7]:[.55])window1(x+Math.sin(a)*r*1.1,h*k,z+Math.cos(a)*r*1.1,a,a===0)};
 const wall=(cx,cz,len,h,ry)=>{const g=new THREE.Group();g.position.set(cx,0,cz);g.rotation.y=ry;G.add(g);const p=(w,hh,d,m,x,y)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m);o.position.set(x,y,0);g.add(o)};
  p(len,h,.42,dark,0,h/2);p(len,.08,.52,snow,0,h);for(let x=-len/2+.2;x<len/2-.1;x+=.45)p(.24,.26,.46,dark,x,h+.15)};
 wall(-2.15,2,2.3,1.5,0);wall(2.15,2,2.3,1.5,0);wall(0,-2,6.6,1.8,0);wall(-3.3,0,4,1.5,Math.PI/2);wall(3.3,0,4,1.5,Math.PI/2);
 for(const x of[-3.3,3.3]){tower(x,2,.52,2.8,1.6);tower(x,-2,.6,3.7,1.9)}
 // cổng thành
 box(1.9,2.4,1,stone,0,1.2,2.1);cone(1.45,1.2,4,roof,0,3,2.1).rotation.y=Math.PI/4;tower(-1.15,2.35,.34,3,1.35);tower(1.15,2.35,.34,3,1.35);
 // chính điện mái chóp hai sườn, có trụ đỡ
 box(3,3.5,2.1,stone,0,1.75,-.35);
 {const sh=new THREE.Shape();sh.moveTo(-1.7,0);sh.lineTo(0,1.55);sh.lineTo(1.7,0);add(new THREE.ExtrudeGeometry(sh,{depth:2.3,bevelEnabled:false}),roof,0,3.5,-1.5);box(.1,.1,2.36,snow,0,5.05,-.35)}
 for(const x of[-1.55,1.55])for(const z of[.72,-1.42])box(.24,3.3,.24,dark,x,1.65,z);
 for(const x of[-.9,-.3,.3,.9])window1(x,2.65,.71,0,true);window1(0,3.85,.82,0,true);
 for(const z of[-.9,0])for(const s of[-1,1])window1(s*1.51,2.4,z,s*1.57);
 tower(-1.9,-.6,.44,4.7,2);tower(1.9,-.6,.44,5,2);tower(0,-1.45,.74,6.2,2.7);
 // cổng lớn và bậc thềm: nơi cỗ xe tuần lộc đi ra, đi vào
 add(arch(1.45,1.75),gold,0,0,2.62);add(arch(1.18,1.6),win,0,0,2.64);
 for(let k=0;k<3;k++)box(1.6+k*.4,.14,.36,snow,0,-.02-k*.13,2.8+k*.34);
 const gg=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWT,color:0xffb860,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.6,fog:false}));gg.position.set(0,.8,2.85);G.add(gg);CASTLE.gg=gg;
 // đảo đá bay có nhũ đá
 const rg=lumpy(new THREE.ConeGeometry(4.8,3.8,24,7),71);rg.rotateX(Math.PI);add(rg,rock,0,-1.9,0).scale.z=.75;cyl(4.85,4.85,.25,28,snow,0,-.14,0).scale.z=.75;
 for(const[x,y,z,r]of[[-3,-1.9,.8,.6],[2.8,-2.2,.5,.7],[-1.2,-3,1.2,.45],[1.3,-3.3,-.8,.5]])cone(r,r*3,7,rock,x,y,z).rotation.x=Math.PI;
 CASTLE.L=[[0xffc080,1.25,7,4,8],[0x6f8cff,1.3,-8,7,-2]].map(([c,n,x,y,z])=>{const l=new THREE.PointLight(c,n,100,1);l.position.set(x,y,z);G.add(l);return l});
 // mây dông
 const cloudT=(()=>{const c=mkCanvas(256,128),g=c.getContext("2d"),r=rng(63);for(let i=0;i<60;i++){const x=55+r()*146,y=45+r()*40,rr=14+r()*30,gr=g.createRadialGradient(x,y-rr*.3,0,x,y,rr);gr.addColorStop(0,"rgba(255,255,255,.55)");gr.addColorStop(.6,"rgba(190,190,210,.35)");gr.addColorStop(1,"rgba(150,150,180,0)");g.fillStyle=gr;g.fillRect(x-rr,y-rr,rr*2,rr*2)}return tex(c)})();
 CASTLE.clouds=[];const r=rng(19);
 for(let i=0;i<14;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudT,color:i%2?0x17142e:0x2a2248,transparent:true,depthWrite:false,fog:false,opacity:.92}));const x=(r()-.5)*13,w=5+r()*4;sp.position.set(x,-1.5+r()*5.2-Math.abs(x)*.25,-3.2-r());sp.scale.set(w,w*.55,1);sp.renderOrder=-2;G.add(sp);CASTLE.clouds.push({sp,x,ph:r()*TAU})}for(let i=0;i<26;i++){const front=i<16,sp=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudT,color:[0x39325a,0x574a7a,0x221d3c][i%3],transparent:true,depthWrite:false,fog:false,opacity:.95}));
  const x=(r()-.5)*11,y=(front?-1.95:-.6)-r()*1.7+Math.abs(x)*.08,w=3.4+r()*2.8;sp.position.set(x,y,front?3.4+r():-3.4-r());sp.scale.set(w,w*.5,1);G.add(sp);CASTLE.clouds.push({sp,x,ph:r()*TAU})}
 CASTLE.flashM=[-2.8,0,2.8].map(x=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWT,color:0xb9a8ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false}));sp.position.set(x,-1.8,2);sp.scale.set(6,3.6,1);G.add(sp);return sp});
 CASTLE.bt=Array.from({length:5},(_,i)=>mkBolt(G,i%2?0x8a5cff:0xb89cff,.11,true));}
function placeCastle(){const dist=52,tall=LAY.a<.9,hv=2*dist*HTv;_v.set(tall?-.45:-.64,tall?.4:.24,.5).unproject(camera);const d=_v.sub(camera.position).normalize();
 const G=CASTLE.g;G.position.copy(camera.position).addScaledVector(d,dist);const sc=Math.min(hv*.4/11,hv*LAY.a*(tall?.56:.31)/10);G.scale.setScalar(sc);G.userData.y=G.position.y;CASTLE.sc=sc;CASTLE.L.forEach(l=>l.distance=24*sc);G.rotation.set(.13,.5,0);
 G.updateMatrixWorld(true);CASTLE.gate.set(0,.5,1.5);G.localToWorld(CASTLE.gate)}
function gateFlash(){CASTLE.flash=1;spark(CASTLE.gate,70,GOLD,3,3)}
function updCastle(dt){const C=CASTLE,G=C.g;G.position.y=G.userData.y+Math.sin(t*.6)*.18;C.flash=Math.max(0,C.flash-dt*1.2);
 {const k=easeIO(clamp(t/INTRO,0,1));G.rotation.set(.13,lerp(-.45,.45,k)+Math.sin(t*.14)*.2*k,0);G.updateMatrixWorld(true);C.gate.set(0,.6,2.75).applyMatrix4(G.matrixWorld)}
 C.flags.forEach((f,i)=>f.rotation.y=Math.sin(t*2.4+i)*.5);C.gg.scale.setScalar(3+6*C.flash+.2*Math.sin(t*3));
 for(const c of C.clouds)c.sp.position.x=c.x+Math.sin(t*.22+c.ph)*.45;
 C.em+=dt;if(C.em>.09){C.em=0;const strike=(t%2.1)<.7||(t%3.7)<.4;
  C.bt.forEach((b,i)=>{b.mesh.visible=strike&&R()<.6;if(b.mesh.visible){const x=U(-5,5),up=i<2;b.set(x,up?U(5,7.5):U(-1.7,-.9),x+U(-2,2),up?U(1.5,3):U(-5.5,-3.6),.45,up?-2.4:2.9)}});
  C.flashM.forEach(m=>m.material.opacity=strike&&R()<.55?U(.35,.85):0)}}

// ================= rừng thông: bản sao của cây chính, nhỏ dần về xa =================
const FOREST=[];
// dây đèn: dùng chung dữ liệu với cây chính nên nhấp nháy y hệt
const FB=[0,1,2].map(g=>{const list=[];for(let i=g;i<190;i+=3)list.push(i);const pos=new Float32Array(list.length*3),col=new Float32Array(list.length*3),geo=new THREE.BufferGeometry();
 list.forEach((bi,j)=>{const p=BULBS[bi].sp.position;pos.set([p.x,p.y,p.z],j*3)});geo.setAttribute("position",new THREE.BufferAttribute(pos,3));geo.setAttribute("color",new THREE.BufferAttribute(col,3));return{list,col,geo}});
// bản nhẹ cho rừng: ít lá kim hơn nhưng to bản hơn, quả châu ít mặt hơn
const needleLite=needleG.clone();needleLite.setDrawRange(0,16*3);
{const p=needleLite.attributes.position;for(let i=0;i<16*3;i+=3){const ax=p.getX(i),ay=p.getY(i),bx=p.getX(i+1),by=p.getY(i+1),mx=(ax+bx)/2,my=(ay+by)/2;p.setXY(i,mx+(ax-mx)*3.2,my+(ay-my)*3.2);p.setXY(i+1,mx+(bx-mx)*3.2,my+(by-my)*3.2)}}
const ballLite=new THREE.SphereGeometry(1,10,8);
//          x so với cây chính, z, cỡ
const FSPEC=[[6.8,-5,.74],[12.5,-9,.66],[3.2,-13,.57],[-3.8,-17,.52],[9,-19,.5],[17,-15,.52],[-11,-15,.5],[-19,-12,.54],[-25.5,-19,.46],[-7,-24,.42],[1,-25,.4],[14,-25,.4],[-16,-25,.4],[23,-22,.44]];
{const skip=new Set([signG,...GIFTS]);
 const copy=(src,dst,g1)=>{for(const o of src.children){
   if(skip.has(o)||o.isLight||o.userData.noCopy||(o.isMesh&&!o.isInstancedMesh&&o.material.isMeshBasicMaterial)||(src===decor&&o.isSprite)||(o.isMesh&&o.geometry.type==="TubeGeometry"))continue;
   let n;
   if(o.isInstancedMesh){n=new THREE.InstancedMesh(o.geometry===needleG?needleLite:o.geometry.type==="SphereGeometry"?ballLite:o.geometry,o.material,o.count);n.instanceMatrix=o.instanceMatrix;n.instanceColor=o.instanceColor;n.frustumCulled=false}
   else if(o.isMesh)n=new THREE.Mesh(o.geometry,o.material);
   else if(o.isSprite){n=new THREE.Sprite(o.material)}
   else if(o.isPoints){n=new THREE.Points(o.geometry,o.material);n.frustumCulled=false}
   else n=new THREE.Group();
   n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale);dst.add(n);if(o===starG.userData.g1)g1.s=n;copy(o,n,g1)}};
 FSPEC.forEach(([x,z,sc],i)=>{const g=new THREE.Group(),g1={};copy(treeG,g,g1);
  FB.forEach(f=>{const p=new THREE.Points(f.geo,new THREE.PointsMaterial({map:GLOWT,size:2.7*sc,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));p.frustumCulled=false;g.add(p)});
  g.scale.setScalar(sc);g.rotation.y=i*2.4;world.add(g);FOREST.push({g,x,z,g1})})}
function placeForest(){const k=LAY.a<.9?Math.max(.38,LAY.a/1.57):Math.max(1,LAY.a/1.57);for(const f of FOREST){f.g.position.set(LAY.tx+f.x*k,0,f.z);_v.set(f.g.position.x,3,f.z).project(camera);f.g.visible=Math.abs(_v.x)<1.6}}   // cây ngoài màn hình thì không vẽ
function updForest(){const c=new THREE.Color();FB.forEach(f=>{f.list.forEach((bi,j)=>{const sp=BULBS[bi].sp;c.copy(sp.material.color).multiplyScalar(sp.material.opacity);f.col.set([c.r,c.g,c.b],j*3)});f.geo.attributes.color.needsUpdate=true});
 for(const f of FOREST)if(f.g1.s)f.g1.s.scale.copy(starG.userData.g1.scale)}
// ----- núi tuyết nhọn phía xa (cực quang nằm sau) -----
{const r=rng(321),geo=lumpy(new THREE.ConeGeometry(1,1,9,6),83),m=new THREE.MeshStandardMaterial({color:0x8f9fd0,roughness:1,flatShading:true,emissive:0x111a3c,emissiveIntensity:.8});
 for(let i=0;i<13;i++){const hgt=9+r()*8,o=new THREE.Mesh(geo,m);o.position.set(-90+i*15+r()*7,hgt*.42,-72-r()*12);o.scale.set(8+r()*6,hgt,6);o.rotation.y=r()*6;world.add(o)}}

// ================= kịch bản =================
const ST={s:"idle0",t:0,pk:0,lean:0,leg:0,Q:{x:0,z:0},x:0,z:0,yaw:0,ph:0,v:0,mode:"idle",tore:false,dig:0,cover:0,fill:0,pile:0,mark:0,yaw0:1.4,act:null,side:{x:0,z:0},ev:[0,0,0,0,0,0],scoopT:0,dustT:0,waveT:3,G:{x:0,z:0},K:{x:0,z:0},P:{x:0,z:0},W:{x:0,z:0}};
const btnBox=$("btnBox"),btnBook=$("btnBook"),tapHint=$("tapHint");
function updUI(){btnBox.hidden=true;tapHint.hidden=ST.s!=="idle0";btnBook.hidden=!(ST.s==="present"||ST.s==="gone")}
function sty(s){ST.s=s;ST.t=0;updUI()}
function layoutStory(){const S=ST;const tall=LAY.a<.9;S.G.x=LAY.tx-(tall?2.5:5.2);S.G.z=tall?3.6:.7;if(tall)S.G.x=edgeX(S.G.z)+5.3;S.K.x=S.G.x-3.3;S.K.z=S.G.z+.1;S.P.x=S.K.x+2.75;S.P.z=S.K.z+.55;S.W.x=Math.max(S.K.x-5.6,edgeX(S.K.z)+(tall?1.3:3.4));S.W.z=S.K.z+.3;
 S.Q.z=S.K.z-3.6;S.Q.y=0;S.Q.x=tall?S.K.x+1:S.K.x+1.9;
 giftG.position.set(S.G.x,0,S.G.z);giftG.rotation.y=.1;POR.p.set(S.P.x+.5,3,S.P.z);bookLamp.position.set(S.G.x+1,3.2,S.G.z+3.4)}
// vị trí nấp sau cây: out=1 là ló ra bên trái tán cây
function peekAt(dt,out){const S=ST;S.pk+=(out-S.pk)*Math.min(1,dt*5);S.x=LAY.tx-(trR(3.6)+.45)*S.pk;S.z=-3.1;S.lean=.24*S.pk}
const lerp=(a,b,k)=>a+(b-a)*k;
const sitYaw=()=>LAY.a<.9?-.5:-.6;
const faceTo=(dt,a)=>{let d=a-ST.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));ST.yaw+=d*Math.min(1,dt*6)};
function updateStory(dt){
 const S=ST;S.t+=dt;S.dt=dt;let mode="idle",rate=11,v=0,ex=0;const tt=S.t;S.lean=0;S.y=0;S.tilt=0;S.seated=false;updRig(dt);
 switch(S.s){
  case"idle0":{   // nấp sau cây, thỉnh thoảng ló đầu ra dòm
   santaG.visible=true;const c=tt%6.5,out=c>1.4&&c<4.4?1:0;peekAt(dt,out);faceTo(dt,.25);mode=out&&c>2.4&&c<3.5?"wave":"idle";break}
  case"peek":{   // bấm nút: ló ra, thụt vào, ló ra lần nữa rồi mới bước ra
   const out=(tt<1.2||(tt>2&&tt<3.6))?1:0;peekAt(dt,out);faceTo(dt,out?.15+.5*Math.sin(tt*4):.25);mode="idle";if(tt>3.6){S.leg=0;sty("comeOut")}break}
  case"comeOut":{const P=[[LAY.tx-4.8,-2.4],[S.K.x,-1.7],[S.K.x,S.K.z]][S.leg],dx=P[0]-S.x,dz=P[1]-S.z,d=Math.hypot(dx,dz);
   v=3.2;mode="walk";if(d>.01){S.x+=dx/d*Math.min(d,v*dt);S.z+=dz/d*Math.min(d,v*dt);faceTo(dt,Math.atan2(dx,dz))}
   if(d<.08&&++S.leg>2){S.leg=2;S.tore=true;sty("tear")}break}
  case"tear":{mode="tear";faceTo(dt,Math.PI/2);if(tt>4.2)sty("lift");break}
  case"lift":{faceTo(dt,tt<.8?Math.PI/2:0);mode=tt<.9?"reach":"hold";if(tt>2.1)sty("present");break}
  case"present":{faceTo(dt,0);mode="hold";break}
  case"reading":{faceTo(dt,0);mode=BS.kMove>.7?"idle":"hold";break}
  case"storing":{S.yaw0=CAST_YAW();faceTo(dt,S.yaw0);S.x=S.K.x;S.z=S.K.z;
   mode=tt<.4?"hold":tt<2.7?"cast":tt<4.7?"push":"idle";
   if(tt>.1&&tt<2.7)line("Cánh cổng không gian… MỞ!");else if(tt>=2.7&&tt<4.9)line("Cất giữ thật an toàn nhé!");
   cross(.8,()=>startCrack(POR.p,1));cross(5.35,()=>{burst(POR.p.x,POR.p.y,POR.p.z,60,4,3)});
   POR.open=easeIO(sstep(1.6,2.5,tt))*(1-easeIO(sstep(4.75,5.4,tt)));
   if(tt>6.2)sty("summon");break}
  case"summon":{faceTo(dt,0);mode="wave";if(RG.mode==="off"&&tt>.8)rigGo("in");if(RG.mode==="park")sty("board");break}
  case"board":{ // bước tới hông xe rồi trèo lên ghế
   const side=rig.localToWorld(_sa.copy(SIDE));S.ph+=dt*7;
   if(tt<1.2){const k=sstep(0,1.2,tt);S.x=lerp(S.K.x,side.x,k);S.z=lerp(S.K.z,side.z,k);mode="walk";v=2;faceTo(dt,Math.atan2(side.x-S.K.x,side.z-S.K.z))}
   else{const k=easeIO(clamp((tt-1.2)/1.1,0,1));S.x=lerp(side.x,_seat.x,k);S.z=lerp(side.z,_seat.z,k);S.y=lerp(0,_seat.y,k)+Math.sin(Math.PI*k)*1.3;faceTo(dt,rig.rotation.y);mode=k<.35?"walk":"sit";if(k>=1){S.yaw=rig.rotation.y;S.seated=true}}
   if(tt>2.9){rigGo("out");sty("fly")}break}
  case"fly":{S.x=_seat.x;S.y=_seat.y;S.z=_seat.z;S.seated=true;mode="sitwave";rate=30;if(RG.mode==="off"){santaG.visible=false;sty("gone")}break}
  case"gone":{santaG.visible=false;mode="idle";break}
  case"arrive":{if(RG.mode==="off"&&tt<.1){rigGo("in");updRig(0)}santaG.visible=true;S.x=_seat.x;S.y=_seat.y;S.z=_seat.z;S.seated=true;mode="sitwave";rate=30;
   if(RG.mode==="park")sty("alight");break}
  case"alight":{const side=rig.localToWorld(_sa.copy(SIDE));S.ph+=dt*7;
   if(tt<.5){S.x=_seat.x;S.y=_seat.y;S.z=_seat.z;S.seated=true;mode="sit"}
   else if(tt<1.5){const k=easeIO(clamp(tt-.5,0,1));S.x=lerp(_seat.x,side.x,k);S.z=lerp(_seat.z,side.z,k);S.y=lerp(_seat.y,0,k)+Math.sin(Math.PI*k)*1.3;faceTo(dt,Math.atan2(S.K.x-side.x,S.K.z-side.z));mode="walk"}
   else{const k=sstep(1.5,2.7,tt);S.x=lerp(side.x,S.K.x,k);S.z=lerp(side.z,S.K.z,k);mode="walk";v=2;faceTo(dt,Math.atan2(S.K.x-side.x,S.K.z-side.z))}
   if(tt>2.7){rigGo("out");sty("fetching")}break}
  case"fetching":{S.yaw0=CAST_YAW();S.x=S.K.x;S.z=S.K.z;faceTo(dt,tt<5.4?S.yaw0:0);
   mode=tt<2.7?"cast0":tt<4.7?"push":"hold";
   if(tt>.1&&tt<2.7)line("Trả lại đây nào… MỞ!");else if(tt>=3.4&&tt<5.4)line("Sách của con đây!");
   cross(.8,()=>startCrack(POR.p,1));cross(5.55,()=>{burst(POR.p.x,POR.p.y,POR.p.z,60,4,3)});
   POR.open=easeIO(sstep(1.6,2.5,tt))*(1-easeIO(sstep(4.95,5.6,tt)));
   if(tt>6.6){POR.open=0;sty("reading");openBook()}
   break}
 }
 if(mode==="walk"||mode==="run"){S.ph+=Math.max(S.v,v)*dt*(mode==="run"?1.7:2.1)}
 S.v=v;S.mode=mode;
 if(mode==="walk"||mode==="run")ex=Math.abs(Math.sin(S.ph))*(mode==="run"?.08:.045);
 applySanta(dt,rate,ex);
 santaG.position.set(S.x,0,S.z);santaG.rotation.order="YXZ";santaG.rotation.set(S.tilt,S.yaw,S.lean);santaG.position.y+=S.y;
 if(S.seated){santaG.rotation.copy(rig.rotation);S.yaw=rig.rotation.y}
 santaG.scale.setScalar(S.seated?SK*rig.scale.x/RS:SK);
 SAN.sack.visible=!(S.seated||S.s==="board"||S.s==="alight"||S.s==="storing"||S.s==="fetching");
 if(S.s!=="storing"&&S.s!=="fetching")POR.open=0;
 updateGift();actionFx(dt);
}
const CAST_YAW=()=>Math.atan2(ST.P.x-ST.K.x,ST.P.z-ST.K.z)-.25;
// chạy một lần khi thời gian của cảnh đi qua mốc x
function cross(x,fn){if(ST.t>=x&&ST.t-ST.dt<x)fn()}
// lời thoại theo từng bước, mỗi câu nói một lần
function line(text){if(AF.said!==text){AF.said=text;say(text,1.9)}}
// ----- tư thế cuốn sách khi nằm trong hộp / trên tay / dưới hố -----
const _hp=new THREE.Vector3(),_yq=new THREE.Quaternion(),_off=new THREE.Vector3(),_E=new THREE.Euler();
const BPA={p:new THREE.Vector3(),q:new THREE.Quaternion()},BPB={p:new THREE.Vector3(),q:new THREE.Quaternion()};
function poseOf(name,o){
 if(name==="box"){o.p.set(ST.G.x-.285*BKK,.6,ST.G.z-.2*BKK);o.q.identity()}
 else if(name==="hands"){santaG.updateMatrixWorld(true);_hp.set(0,.66,.84);SAN.spine.localToWorld(_hp);_yq.setFromAxisAngle(Y_AX,ST.yaw);o.q.copy(_yq);_off.set(.228,0,.16).multiplyScalar(BKK).applyQuaternion(_yq);o.p.copy(_hp).sub(_off)}
 else{o.q.copy(camera.quaternion);const s=.3*BKK;_off.set(.95*s,0,.3*s-.35).applyQuaternion(o.q);o.p.copy(POR.p).sub(_off)}}
function updateHome(){
 const h=BS.home,s=ST.s,t=ST.t;h.s=.3*BKK;let a="box",b="box",k=0,arc=0;
 if(s==="lift"){b="hands";k=sstep(.5,1.7,t);arc=.4}
 else if(s==="present"||s==="reading"){a=b="hands"}
 else if(s==="storing"){a="hands";b="portal";k=easeIO(sstep(2.7,4.6,t));arc=.9}
 else if(s==="fetching"){a="portal";b="hands";k=easeIO(sstep(2.8,4.8,t));arc=.9}
 else if(s==="summon"||s==="board"||s==="fly"||s==="gone"||s==="arrive"||s==="alight"){a=b="portal"}
 poseOf(a,BPA);poseOf(b,BPB);const sa=a==="hands"?.24:.3,sb=b==="hands"?.24:.3;h.s=(sa+(sb-sa)*k)*BKK;h.p.lerpVectors(BPA.p,BPB.p,k);h.p.y+=arc*Math.sin(Math.PI*k);h.q.copy(BPA.q).slerp(BPB.q,k);
 // đi vào / đi ra cổng: xoay tròn và thu nhỏ quanh tâm cuốn sách
 let vis=!(s==="summon"||s==="board"||s==="fly"||s==="gone"||s==="arrive"||s==="alight");
 if(s==="storing"||s==="fetching"){const inK=s==="storing"?k:1-k,sh=1-sstep(.65,1,inK),c0=_bc.set(.95*h.s,0,.3*h.s).applyQuaternion(h.q).add(h.p);
  h.q.multiply(_qy.setFromAxisAngle(Y_AX,TAU*(s==="storing"?k:k-1)));h.s*=Math.max(sh,.001);h.p.copy(c0).sub(_off.set(.95*h.s,0,.3*h.s).applyQuaternion(h.q));
  vis=s==="storing"?inK<.995:t>2.8}
 book.visible=vis||BS.state!=="closed"}
const _bc=new THREE.Vector3(),_qy=new THREE.Quaternion()
// ----- nút lật trang: cố định ở góc trái, chỉ hiện khi sách đã mở -----
function layoutFlip(){const hide=BS.state!=="open";if(flipEl.hidden!==hide)flipEl.hidden=hide;layoutVideo()}
// ----- video đặt đúng vào khung ảnh của trang -----
const vid=$("vid");let vidPage=-1,videoOn=false;const _vp=new THREE.Vector3();
vid.addEventListener("play",()=>{videoOn=true;bgm.pause()});
for(const ev of["pause","ended"])vid.addEventListener(ev,()=>{videoOn=false});
function layoutVideo(){
 const cfg=BOOK_PAGES[BS.cur],show=!!(cfg&&cfg.video)&&settled();
 if(!show){if(!vid.hidden){vid.pause();vid.hidden=true}return}
 if(vidPage!==BS.cur){vidPage=BS.cur;vid.src=cfg.video;if(cfg.img)vid.poster=cfg.img;else vid.removeAttribute("poster")}
 const fw=BK.pw*.96,fh=BK.ph*.95,z=BS.cur>0?sheets[BS.cur-1].position.z+.01:.1,f=PG.ph;
 const pt=(px,py)=>{_vp.set(-(fw+.02)+px/PG.w*fw,(.5-py/PG.h)*fh,z);book.updateMatrixWorld(true);book.localToWorld(_vp).project(camera);return[(_vp.x+1)/2*innerWidth,(1-_vp.y)/2*innerHeight]};
 const[x0,y0]=pt(f.x,f.y),[x1,y1]=pt(f.x+f.w,f.y+f.h);
 Object.assign(vid.style,{left:x0+"px",top:y0+"px",width:(x1-x0)+"px",height:(y1-y0)+"px"});
 if(vid.hidden){vid.hidden=false;vid.play().catch(()=>{})}
}

// ================= cực quang xanh lá + sao băng + bụi phép thuật =================
const auroraMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,uniforms:{uT:{value:0},uI:{value:0}},
 vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
 fragmentShader:`varying vec2 vUv;uniform float uT;uniform float uI;
 float h(float n){return fract(sin(n)*43758.5453);}
 float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i.x+i.y*57.),h(i.x+1.+i.y*57.),f.x),mix(h(i.x+(i.y+1.)*57.),h(i.x+1.+(i.y+1.)*57.),f.x),f.y);}
 float curtain(vec2 uv,float off,float sp){float x=uv.x*5.+off;float w=sin(x*1.3+uT*.30*sp)*.5+sin(x*2.7-uT*.45*sp)*.25+sin(x*.6+uT*.12*sp)*.4;float base=.28+.1*w+off*.01;
  float rays=nz(vec2(uv.x*70.+off*9.,uT*.5*sp))*.65+.35;float vert=smoothstep(base-.05,base,uv.y)*exp(-(uv.y-base)*4.2);return vert*rays;}
 void main(){float c=curtain(vUv,0.,1.)+.7*curtain(vUv,3.7,.8);
  vec3 g=mix(vec3(.12,1.,.45),vec3(.2,.75,.95),smoothstep(.3,.75,vUv.y));g=mix(g,vec3(.7,.35,.95),smoothstep(.55,.95,vUv.y)*.45);
  float edge=smoothstep(0.,.14,vUv.x)*smoothstep(1.,.86,vUv.x);gl_FragColor=vec4(g*c*uI*edge*1.5,c*uI*edge);}`});
const aurora=new THREE.Mesh(new THREE.PlaneGeometry(320,60),auroraMat);aurora.position.set(0,20,-105);aurora.renderOrder=-10;world.add(aurora);
BULBS.forEach((b,i)=>{b.grp=i%3;b.u=i/BULBS.length});
const DUST=[0,1].map(g=>{const n=150,pos=new Float32Array(n*3),data=Array.from({length:n},()=>({a:U(0,TAU),y:U(.4,8.4),v:U(.35,.9),o:U(0,1.2)}));const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
 const p=new THREE.Points(geo,new THREE.PointsMaterial({map:GLOWT,color:g?0xffb0d8:0xffe08a,size:.22,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9}));p.frustumCulled=false;treeG.add(p);return{p,pos,data}});
const GLIT=[0,1].map(g=>{const n=300,pos=new Float32Array(n*3),r=rng(300+g);for(let i=0;i<n;i++){const a=r()*TAU,rr=1.5+r()*13;pos.set([Math.cos(a)*rr+LAY.tx*.5,.06,Math.sin(a)*rr*.7-1],i*3)}
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));const p=new THREE.Points(geo,new THREE.PointsMaterial({map:GLOWT,color:0xdfeaff,size:.17,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));p.frustumCulled=false;world.add(p);return p});
const shootTex=(()=>{const c=mkCanvas(256,16),g=c.getContext("2d"),gr=g.createLinearGradient(0,0,256,0);gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(.85,"rgba(220,235,255,.9)");gr.addColorStop(1,"rgba(255,255,255,1)");g.fillStyle=gr;g.beginPath();g.moveTo(0,8);g.lineTo(256,2);g.lineTo(256,14);g.closePath();g.fill();return new THREE.CanvasTexture(c)})();
const shootM=new THREE.Mesh(new THREE.PlaneGeometry(9,.5),new THREE.MeshBasicMaterial({map:shootTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0}));shootM.visible=false;world.add(shootM);
const SHT={t:-1,next:5,x:0,y:0,vx:0,vy:0};
const flareTex=(()=>{const c=mkCanvas(128,128),g=c.getContext("2d");g.translate(64,64);const gr=g.createRadialGradient(0,0,0,0,0,64);gr.addColorStop(0,"rgba(255,255,255,.9)");gr.addColorStop(.25,"rgba(255,235,170,.35)");gr.addColorStop(1,"rgba(255,235,170,0)");g.fillStyle=gr;g.fillRect(-64,-64,128,128);
 g.fillStyle="rgba(255,240,200,.85)";for(let k=0;k<4;k++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(-3,0);g.lineTo(0,-62);g.lineTo(3,0);g.closePath();g.fill()}return new THREE.CanvasTexture(c)})();
const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:flareTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.8}));flare.scale.setScalar(4);starG.add(flare);
function updateFxAll(dt,ap){
 updFx(dt);updShards(dt);
 // cực quang: sáng liên tục, chỉ lung linh nhẹ
 auroraMat.uniforms.uT.value=t;auroraMat.uniforms.uI.value=window.__aur!==undefined?window.__aur:(.85+.1*Math.sin(t*.35))*sstep(.2,3.2,t);
 // ba kiểu nhấp nháy của dây đèn
 for(const b of BULBS){let f;
  if(b.grp===0){f=.7+.3*Math.sin(t*b.sp0+b.ph)}
  else if(b.grp===1){f=.35+.65*Math.max(0,Math.sin(b.u*38-t*4.2))}
  else{f=.8+.2*Math.sin(t*2+b.ph);b.sp.material.color.setHSL((t*.07+b.u*3)%1,.9,.62)}
  b.sp.material.opacity=Math.min(1,f)*ap;b.sp.scale.setScalar(.6+.5*f)}
 // bụi phép thuật xoắn bay lên quanh cây
 DUST.forEach((D,g)=>{const a=D.pos;D.data.forEach((q,i)=>{q.y+=q.v*dt;if(q.y>8.7)q.y=.3;q.a+=dt*(.5+.2*g);const r=trR(q.y)+.45+.12*Math.sin(t*1.5+q.o*5);a[i*3]=r*Math.cos(q.a);a[i*3+1]=q.y;a[i*3+2]=r*Math.sin(q.a)});D.p.geometry.attributes.position.needsUpdate=true;D.p.material.opacity=.9*ap});
 GLIT.forEach((p,g)=>{p.material.opacity=ap*(.15+.85*Math.max(0,Math.sin(t*2.2+g*Math.PI)))});
 // sao băng
 if(SHT.t<0&&t>SHT.next){SHT.t=0;const L=-30+U(-10,10);SHT.x=-35+U(-15,10);SHT.y=36+U(-4,8);SHT.vx=U(55,75);SHT.vy=-U(14,24);shootM.visible=true}
 if(SHT.t>=0){SHT.t+=dt;const k=SHT.t/1.1;SHT.x+=SHT.vx*dt;SHT.y+=SHT.vy*dt;shootM.position.set(SHT.x,SHT.y,-90);shootM.rotation.z=Math.atan2(SHT.vy,SHT.vx);shootM.material.opacity=Math.sin(Math.min(1,k)*Math.PI);if(k>=1){SHT.t=-1;SHT.next=t+U(6,12);shootM.visible=false}}
 flare.material.rotation=t*.25;flare.scale.setScalar(3.6+1.4*Math.sin(t*2.6));
}

btnBox.onclick=()=>{if(ST.s==="idle0")sty("peek")};
btnBook.onclick=()=>{if(ST.s==="present"){sty("reading");openBook()}else if(ST.s==="gone"){sty("arrive")}};
nextB.onclick=nextPage;prevB.onclick=prevPage;closeB.onclick=closeBook;updUI();
// ================= vòng lặp =================
let t=0,paused=false,last=null,FOC=0,GZ=0;
const INTRO=5,_vi=new THREE.Vector3();
function step(dt){
 t+=dt;
 const sm=1-Math.exp(-dt*2.6);MS.x+=(MS.tx+Math.sin(t*.23)*.08-MS.x)*sm;MS.y+=(MS.ty+Math.sin(t*.19+1)*.05-MS.y)*sm;
 const zoom=(ST.s==="storing"&&ST.t<5.6)||(ST.s==="fetching"&&ST.t<5.4);FOC+=((zoom?1:0)-FOC)*Math.min(1,dt*1.8);
 {const e=easeIO(FOC),far=Math.max(1,1.2/LAY.a),mx=(ST.K.x+ST.P.x)/2+.4,pz=ST.P.z;
  camera.position.set(lerp(LAY.cam.x-MS.x*5.2,mx-MS.x,e),lerp(LAY.cam.y-MS.y*2.4,5-MS.y*.5,e),lerp(LAY.cam.z+Math.abs(MS.x)*.8,pz+15.5*far,e));
  if(CR.t>=0&&CR.big){const a=.28*Math.max(0,1-Math.abs(CR.t-.9)/1.1);camera.position.x+=U(-a,a);camera.position.y+=U(-a,a)}
  camera.lookAt(lerp(0,mx,e),lerp(LAY.ly,3.1,e),lerp(0,pz,e));camera.updateMatrixWorld()}
 if(camera.view&&camera.view.enabled){camera.clearViewOffset()}
 GZ+=((ST.s==="tear"||ST.s==="lift"&&ST.t<1.8?1:0)-GZ)*Math.min(1,dt*1.8);
 if(t>=INTRO&&GZ>.003){const W=LAY.w,H=LAY.h,z=1+.6*GZ;_vi.set(ST.G.x,2.3,ST.G.z).project(camera);const w=W/z,h=H/z;camera.setViewOffset(W,H,clamp((_vi.x+1)/2*W-w/2,0,W-w),clamp((1-_vi.y)/2*H-h/2,0,H-h),w,h)}
 if(t<INTRO){const W=LAY.w,H=LAY.h,sc=CASTLE.sc;
  const hv=2*52*HTv,zs=Math.max(1.7,Math.min(4,.92/Math.max(11*sc/hv,10*sc/(hv*LAY.a)))),z=Math.pow(zs,1-easeIO(clamp((t-.5)/(INTRO-.5),0,1)));
  _vi.set(0,3.2,0).applyMatrix4(CASTLE.g.matrixWorld).project(camera);const w=W/z,h=H/z;
  camera.setViewOffset(W,H,clamp((_vi.x+1)/2*W-w/2,0,W-w),clamp((1-_vi.y)/2*H-h/2,0,H-h),w,h)}
 signG.rotation.z=Math.sin(t*1.1)*.045+Math.sin(t*2.3)*.01;signG.rotation.x=Math.sin(t*.9+1)*.015;
 const ap=sstep(.2,3.2,t);
 hemi.intensity=.55*ap*(1-.45*FOC);moon.intensity=1.0*ap*(1-.4*FOC);warm.intensity=2.2*ap*(1+.06*Math.sin(t*3.1))*(1-.55*FOC);bookLamp.intensity=2.6*ap*(1+.05*Math.sin(t*2.3))*(1-.75*FOC);
 treeG.scale.setScalar(.7+.3*easeIO(sstep(0,2.6,t)));treeG.position.y=(1-easeIO(sstep(0,2.6,t)))*-.3;
 const sp=.5+.5*Math.sin(t*2.6);starG.userData.g1.material.opacity=(.6+.4*sp)*ap;starG.userData.g1.scale.setScalar(2.6+1.1*sp);starG.rotation.y=Math.sin(t*.6)*.5;
 // tuyết dày
 {const a=snowPos,gust=Math.sin(t*.7)*.6+Math.sin(t*1.9)*.4;
  for(let i=0;i<SN;i++){const k=i*3;a[k+1]-=snowV[i]*dt*1.5;a[k]+=(gust*.7+Math.sin(t*.8+snowP[i])*.3)*dt;a[k+2]+=Math.cos(t*.6+snowP[i])*.15*dt;
   if(a[k+1]<0||giftG.visible&&a[k+1]<3.6&&Math.abs(a[k]-ST.G.x)<2.2&&Math.abs(a[k+2]-ST.G.z)<2.2){a[k+1]=17;a[k]=U(-SPX,SPX);a[k+2]=U(-12,9)}if(a[k]>SPX)a[k]=-SPX;if(a[k]<-SPX)a[k]=SPX}
  snowGeo.attributes.position.needsUpdate=true;
  for(let i=0;i<CN;i++){const k=i*3;crPos[k+1]-=crV[i]*dt;crPos[k]+=(gust*.5+Math.sin(t*.7+crP[i])*.35)*dt;if(crPos[k+1]<0||giftG.visible&&crPos[k+1]<3.6&&Math.abs(crPos[k]-ST.G.x)<2.2&&Math.abs(crPos[k+2]-ST.G.z)<2.2){crPos[k+1]=17;crPos[k]=U(-SPX,SPX);crPos[k+2]=U(-12,9)}}
  crGeo.attributes.position.needsUpdate=true}
 updateStory(dt);updDeer(dt);updateHome();stepBook(dt);giftFx(dt);layoutFlip();updateFxAll(dt,ap);updPortal(dt);updCrack(dt);updCastle(dt);updForest();
}
function frame(now){const dt=last===null||paused?0:Math.min(.05,(now-last)/1000);last=now;step(dt);renderer.render(scene,camera);requestAnimationFrame(frame)}
fit();addEventListener("resize",()=>{fit()});step(0);requestAnimationFrame(frame);
// ================= nhạc nền =================
const AUDIO_SRC="nhac.mp3";
const bgm=new Audio();bgm.loop=true;bgm.volume=.9;bgm.preload="auto";bgm.autoplay=true;
const mb=$("music"),hint=$("hint");let muted=false;
function playBgm(){if(!bgm.src||muted||paused||videoOn)return;bgm.play().then(()=>{hint.hidden=true}).catch(()=>{hint.hidden=false})}
bgm.src=AUDIO_SRC;playBgm();bgm.addEventListener("canplaythrough",playBgm);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&bgm.paused)playBgm()});
setInterval(()=>{if(bgm.paused&&!muted&&!paused&&!videoOn)playBgm()},700);
["pointerdown","pointerup","touchstart","touchend","keydown","click"].forEach(e=>addEventListener(e,()=>{if(bgm.paused)playBgm()}));
mb.onclick=()=>{muted=!muted;bgm.muted=muted;mb.textContent=muted?"Bật nhạc":"Tắt nhạc";if(muted)hint.hidden=true;else if(bgm.paused)playBgm()};


// ================= chạm hộp quà, kéo để lật trang =================
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function hit(e,obj){ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,camera);return ray.intersectObject(obj,true).length>0}
function onScreen(x,y){const v=new THREE.Vector3(x,y,.1);book.updateMatrixWorld();book.localToWorld(v).project(camera);return{x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight}}
const unease=f=>{let a=0,b=1;for(let i=0;i<24;i++){const m=(a+b)/2;if(easeIO(m)<f)a=m;else b=m}return(a+b)/2};
let down=null;
canvas.addEventListener("pointerdown",e=>{
 down={x:e.clientX,y:e.clientY};
 if(DRAG||!settled())return;
 const o=onScreen(0,0),W=Math.abs(onScreen(BK.pw,0).x-o.x),H=Math.abs(onScreen(0,BK.ph/2).y-o.y),dx=e.clientX-o.x;
 if(Math.abs(e.clientY-o.y)>H*1.15||Math.abs(dx)>W*1.15)return;
 const fwd=dx>0,i=fwd?BS.cur:BS.cur-1;
 if(i<0||i>=NP-1)return;
 DRAG={i,fwd,id:e.pointerId,x:e.clientX,W,f:fwd?0:1,v:0,t:performance.now(),last:e.clientX};
 canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove",e=>{
 if(DRAG&&e.pointerId===DRAG.id){const now=performance.now();DRAG.v=(e.clientX-DRAG.last)/Math.max(1,now-DRAG.t);DRAG.last=e.clientX;DRAG.t=now;
  DRAG.f=clamp((DRAG.fwd?0:1)-(e.clientX-DRAG.x)/(DRAG.W*1.5),0,1);BS.fk[DRAG.i]=unease(DRAG.f);return}
 const can=(ST.s==="idle0"&&hit(e,giftG))||((ST.s==="present"||ST.s==="gone")&&hit(e,ST.s==="gone"?giftG:book));
 canvas.style.cursor=can?"pointer":settled()?"grab":"";
});
function endDrag(e){
 if(!DRAG||e.pointerId!==DRAG.id)return;
 const {i,fwd,f}=DRAG,v=performance.now()-DRAG.t<120?DRAG.v:0;DRAG=null;
 const go=e.type==="pointerup"&&(fwd?(v<-.4||(f>.4&&v<.4)):(v>.4||(f<.6&&v>-.4)));
 if(go){BS.fkT[i]=fwd?1:0;BS.cur=fwd?i+1:i;updPager()}
}
canvas.addEventListener("pointercancel",endDrag);
canvas.addEventListener("pointerup",e=>{
 endDrag(e);
 if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>10)return;
 if(ST.s==="idle0"&&hit(e,giftG))btnBox.onclick();
 else if((ST.s==="present"&&(hit(e,book)||hit(e,giftG)))||(ST.s==="gone"&&hit(e,giftG)))btnBook.onclick();
});
