'use strict';
const campusTouchDevice=matchMedia('(pointer: coarse)').matches||/iPad|iPhone|iPod|Android/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;const campusSafari=/Safari/i.test(navigator.userAgent)&&!/Chrome|Chromium|Edg/i.test(navigator.userAgent);const campusLowQuality=new URLSearchParams(location.search).get('quality')==='low'||(campusTouchDevice&&new URLSearchParams(location.search).get('quality')!=='standard');window.campusLoadState=window.campusLoadState||{stage:'准备场景',models:0,events:[]};let sharedHeroTexture=null;
function loadStage(text){campusRecord(text);const el=document.querySelector('#loading');if(el)el.textContent=text;}
function timedParse(loader,data,name){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(name+'解析超时')),35000);loader.parse(data,'',v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(Error(name+'解析失败：'+(e.message||e)))});});}
// Physically based street scene, animated glTF people, and kinematic driving.
let scene,camera,renderer,hero,clock,sun,environment,ready=false;
let cars=[],colliders=[],festivalLights=[],actors=[],traffic=[],buildings=[],palmLeaves=[],materials={};
let driving=null,nearVehicle=null,jumpHeight=0,jumpVelocity=0,grounded=true,engineAudio=null;
let driverActor,heroAsset,personAsset,civilianAsset,carAsset,heroActor,modelsReady=false;
const groundY=.20,worldBound=130,carPalette=[0x24646d,0x994b42,0xc6c6b5,0x394b62,0xb7a37a];
const textureCache=new Map(),materialCache=new Map();
const map=$('#map').getContext('2d');
function bytes(b64){const s=atob(b64),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b.buffer}
// Texture transforms belong to a material, while equal URLs share their decoded image and GPU source.
function campusTexture(url) {
 let source=textureCache.get(url);
 if(!source){
  source=new THREE.TextureLoader().load(url);
  textureCache.set(url,source);
 }
 return source.clone();
}
function pbr(group,repeatX=1,repeatY=1,tint=0xffffff){const key=group+','+repeatX+','+repeatY+','+tint;if(materialCache.has(key))return materialCache.get(key);const props={color:tint,roughness:1,metalness:0};for(const [channel,url] of Object.entries(WORLD_ASSETS.textures[group])){if(campusTouchDevice&&channel!=='Color')continue;const t=campusTexture(url);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(channel==='Color'){t.colorSpace=THREE.SRGBColorSpace;props.map=t}else if(channel==='NormalGL')props.normalMap=t;else if(channel==='Roughness')props.roughnessMap=t;else if(channel==='AmbientOcclusion')props.aoMap=t}props.normalScale=new THREE.Vector2(group==='asphalt'?.45:.65,group==='asphalt'?.45:.65);const m=new THREE.MeshStandardMaterial(props);materialCache.set(key,m);return m}
function simple(color,roughness=.8,metalness=0){const k=[color,roughness,metalness].join();if(!materialCache.has(k))materialCache.set(k,new THREE.MeshStandardMaterial({color,roughness,metalness}));return materialCache.get(k)}
function mesh(geometry,material,x=0,y=0,z=0,parent=scene,shadow=true){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=shadow;parent.add(m);return m}
const boxGeometries=new Map();function box(w,h,d,m,x=0,y=0,z=0,parent=scene,shadow=true){const key=[w,h,d].join();if(!boxGeometries.has(key))boxGeometries.set(key,new THREE.BoxGeometry(w,h,d));return mesh(boxGeometries.get(key),typeof m==='number'?simple(m):m,x,y,z,parent,shadow)}
function cyl(rt,rb,h,m,x,y,z,parent=scene){return mesh(new THREE.CylinderGeometry(rt,rb,h,16),typeof m==='number'?simple(m):m,x,y,z,parent)}
function plane(w,h,m,x,y,z,rx=-Math.PI/2,parent=scene){const o=mesh(new THREE.PlaneGeometry(w,h),m,x,y,z,parent,false);o.rotation.x=rx;return o}
function textTexture(text,bg='#162c30',fg='#f0e3c4',size=1024) {
 const c=document.createElement('canvas'); c.width=size; c.height=size/4;
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 window.campusFrames.drawSign(t,text,bg,fg);
 return t;
}
function label(text){const t=textTexture(text,'#18343bd9','#efead8',512),s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(2.6,.65,1);return s}
function horizontalMark(w,d,color,x,z){return box(w,.012,d,simple(color),x,.228,z,scene,false)}
function facadeSign(text,x,y,z,w,rotation=0){const m=new THREE.MeshStandardMaterial({map:textTexture(text),roughness:.7,emissive:0x29464c,emissiveIntensity:.15});const p=plane(w,w/4,m,x,y,z,0);p.rotation.y=rotation;return p}
let facadeMaps=[];function facadeMaterial(index){if(!facadeMaps[index%4]){const t=campusTexture(IMAGEGEN_ASSETS.facades);t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(.5,.5);t.offset.set((index%2)*.5,index%4<2?.5:0);t.anisotropy=8;facadeMaps[index%4]=new THREE.MeshStandardMaterial({map:t,roughness:.86,metalness:0})}return facadeMaps[index%4]}
function buildBuilding(x,z,w,d,h,color,name,index){if([0,2,3,11].includes(index))return buildAccessibleBuilding(x,z,w,d,h,color,name,index);const group=new THREE.Group;group.position.set(x,0,z);scene.add(group);const outline=new THREE.Shape();outline.moveTo(-w/2+.16,-d/2);outline.lineTo(w/2-.16,-d/2);outline.lineTo(w/2,-d/2+.16);outline.lineTo(w/2,d/2-.16);outline.lineTo(w/2-.16,d/2);outline.lineTo(-w/2+.16,d/2);outline.lineTo(-w/2,d/2-.16);outline.lineTo(-w/2,-d/2+.16);outline.closePath();const geometry=new THREE.ExtrudeGeometry(outline,{depth:h,bevelEnabled:true,bevelSegments:1,bevelSize:.07,bevelThickness:.06,steps:1});const shell=mesh(geometry,pbr('plaster',4,4,color),0,0,0,group);shell.rotation.x=-Math.PI/2;const material=facadeMaterial(index);for(const side of [-1,1]){const front=plane(w-.12,h,material,0,h/2,side*(d/2+.075),0,group);front.rotation.y=side===1?0:Math.PI;const lateral=plane(d-.12,h,facadeMaterial((index+1)%4),side*(w/2+.075),h/2,0,0,group);lateral.rotation.y=side*Math.PI/2;const sign=facadeSign(name,x,h*.372,z+side*(d/2+.10),Math.min(w*.65,7.2),side===1?0:Math.PI);sign.scale.y=.55;for(const height of [h*.35,h*.98]){const sill=plane(w,.12,materials.concrete,0,height,side*(d/2+.17),-Math.PI/2,group);sill.scale.y=2.2}}
 const capShape=new THREE.Shape();capShape.moveTo(-w/2-.18,-d/2-.18);capShape.lineTo(w/2+.18,-d/2-.18);capShape.lineTo(w/2+.18,d/2+.18);capShape.lineTo(-w/2-.18,d/2+.18);capShape.closePath();const hole=new THREE.Path;hole.moveTo(-w/2+.15,-d/2+.15);hole.lineTo(-w/2+.15,d/2-.15);hole.lineTo(w/2-.15,d/2-.15);hole.lineTo(w/2-.15,-d/2+.15);hole.closePath();capShape.holes.push(hole);const rim=mesh(new THREE.ExtrudeGeometry(capShape,{depth:.23,bevelEnabled:true,bevelSize:.05,bevelThickness:.04,bevelSegments:1}),materials.concrete,0,h-.1,0,group);rim.rotation.x=-Math.PI/2;for(let k=0;k<2;k++){const xx=(k-.5)*w*.45;box(1.4,.9,1.6,materials.lightMetal,xx,h+.55,0,group);for(const side of [-1,1])cyl(.04,.04,h,materials.darkMetal,side*(w/2-.3),h/2,d/2+.2,group)}colliders.push({x,z,w:w/2+.48,d:d/2+.48});buildings.push(group);return group}
function barkTexture(){const c=document.createElement('canvas');c.width=256;c.height=512;const a=c.getContext('2d');a.fillStyle='#817564';a.fillRect(0,0,256,512);for(let i=0;i<15000;i++){let v=70+Math.random()*65;a.fillStyle='rgba('+v+','+(v*.85)+','+(v*.67)+',.4)';a.fillRect(Math.random()*256,Math.random()*512,1+Math.random()*3,1+Math.random()*12)}for(let y=0;y<512;y+=32){a.strokeStyle='#443f3590';a.lineWidth=4;a.beginPath();a.moveTo(0,y);a.bezierCurveTo(70,y+9,180,y-9,256,y);a.stroke()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,5);return t}
let palmGeometry,palmMaterial,trunkMaterial;function createPalmGeometry(){const pos=[],uv=[];for(let f=0;f<9;f++){const angle=f*Math.PI*2/9;const radius=2.1+(f%3)*.17;const point=(t,side)=>{const r=t*radius,y=Math.sin(t*Math.PI)*.45-t*t*.7;const spread=Math.sin(t*Math.PI)*.5*side;return [Math.cos(angle)*r+Math.cos(angle+Math.PI/2)*spread,y,Math.sin(angle)*r+Math.sin(angle+Math.PI/2)*spread]};for(let j=0;j<25;j++){const t=j/25,t2=(j+1)/25;for(const side of [-1,1]){const a=point(t,0),b=point(t2,0),c=point(Math.min(1,t+.035),side),d=point(Math.min(1,t2+.025),side*.85);pos.push(...a,...b,...c,...c,...b,...d);uv.push(t,0,t2,0,t,1,t,1,t2,0,t2,1)}}}const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g}
function palm(x,z,h=6.5){if(!palmGeometry){palmGeometry=createPalmGeometry();palmMaterial=new THREE.MeshStandardMaterial({color:0x486b32,side:THREE.DoubleSide,roughness:.85});trunkMaterial=new THREE.MeshStandardMaterial({map:barkTexture(),roughness:1})}const g=new THREE.Group;g.position.set(x,.2,z);scene.add(g);const trunk=cyl(.10,.23,h,trunkMaterial,0,h/2,0,g);trunk.rotation.z=.025*Math.sin(x);const leaves=mesh(palmGeometry,palmMaterial,0,h,0,g);leaves.rotation.y=x*.8;leaves.scale.setScalar(.9+Math.cos(z)*.12);palmLeaves.push(leaves);return g}
function bench(x,z,angle=0){const g=new THREE.Group;g.position.set(x,.2,z);g.rotation.y=angle;scene.add(g);for(let i=0;i<5;i++)box(1.8,.07,.10,materials.wood,0,.52,-.24+i*.13,g);for(let i=0;i<4;i++)box(1.8,.10,.08,materials.wood,0,.73+i*.12,.36,g);for(const s of [-1,1]){box(.08,.5,.6,materials.darkMetal,s*.68,.26,0,g);box(.08,.7,.08,materials.darkMetal,s*.68,.72,.36,g)}}
function streetLamp(x,z){const g=new THREE.Group;g.position.set(x,0,z);scene.add(g);cyl(.065,.13,6.5,materials.darkMetal,0,3.25,0,g);const neck=cyl(.045,.045,1.25,materials.darkMetal,.5,6.48,0,g);neck.rotation.z=Math.PI/2;box(.65,.09,.28,materials.lightMetal,1.05,6.49,0,g);box(.5,.02,.22,new THREE.MeshStandardMaterial({color:0xffe8b3,emissive:0xffcf79,emissiveIntensity:.4}),1.05,6.43,0,g,false)}
function cornerProps(x,z){cyl(.24,.26,.85,materials.darkMetal,x,.63,z);cyl(.28,.28,.06,materials.lightMetal,x,1.08,z);box(.08,.8,.05,materials.darkMetal,x+.45,.63,z);box(.35,.25,.04,simple(0x345e6c),x+.45,1.15,z);const trash=box(.25,.012,.18,simple(0xddd3ba),x+1,.23,z+.3,scene,false);trash.rotation.y=x}
function streetDetails(){for(const x of [-8.7,8.7,44.7])for(let z=-53;z<57;z+=15){palm(x,z,6.2+(z%3)*.15);streetLamp(x-1,z+5)}for(let z=-48;z<56;z+=14)bench(55,z,Math.PI/2);for(const x of [-7.3,7.3,43.5])for(const z of [-27,10,43])cornerProps(x,z);
 // Manholes and utility covers with embossed-looking rings.
 for(const z of [-28,18,44]){cyl(.48,.48,.025,materials.darkMetal,-2,.234,z);for(let i=0;i<6;i++)box(.65,.015,.025,materials.lightMetal,-2,.252,z-.25+i*.1,scene,false)}
 // Overhead telephone cables and crossroad traffic signals.
 for(let z=-50;z<55;z+=30){cyl(.09,.12,7.8,materials.wood,-6.9,3.9,z);for(const offset of [-.4,.4]){const points=[];for(let k=0;k<=20;k++)points.push(new THREE.Vector3(-6.9+offset,7.3-Math.sin(k/20*Math.PI)*.55,z+k*1.5));const curve=new THREE.CatmullRomCurve3(points);mesh(new THREE.TubeGeometry(curve,20,.016,4,false),materials.darkMetal)}}
 for(const x of [-6.9,6.9])for(const z of [-6.9,6.9]){cyl(.06,.1,3.8,materials.darkMetal,x,1.9,z);box(.26,.8,.22,materials.darkMetal,x,3.45,z);for(let i=0;i<3;i++){const c=[0xb95d46,0xcfa850,0x75a075][i];mesh(new THREE.SphereGeometry(.065,10,8),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i===2?.6:.05}),x,3.7-i*.23,z+.14)}}
 // Posters use the actual project covers as textures on gallery walls.
 for(const [x,z,p,rot] of [[-9.98,-20,4,Math.PI/2],[9.98,-20,16,-Math.PI/2],[-9.98,20,27,Math.PI/2],[9.98,20,40,-Math.PI/2]]){const poster=portfolioPlane(p,2.6,1.85,{roughness:.75},x,1.9,z,0);poster.rotation.y=rot}
 // Shop pavement signs, painted curb edges, planting boxes, café tables.
 for(const [x,z,title] of [[-8,18,'青竹茶馆'],[8,15,'今日放映'],[-8,-20,'设计 · 展览'],[43,14,'悦享时光']]){const g=new THREE.Group;g.position.set(x,.2,z);scene.add(g);const board=box(.75,1.1,.09,materials.wood,0,.65,0,g);board.rotation.x=-.1;const s=plane(.68,.8,new THREE.MeshStandardMaterial({map:textTexture(title,'#203b37'),roughness:.9}),0,.75,.075,0,g);for(const a of [-1,1])box(.07,1.2,.07,materials.wood,a*.36,.6,.22,g)}
 for(let i=0;i<4;i++){const x=-25+i*4;box(3.2,.14,2,simple(i%2?0x4a645a:0x8e5a45),x,2.6,8.5);for(const dx of [-1.4,1.4])cyl(.035,.035,2.4,materials.darkMetal,x+dx,1.4,8.5);box(2.6,1,1,materials.wood,x,.7,8.5);for(let k=0;k<5;k++)mesh(new THREE.SphereGeometry(.17,10,8),simple(0x6c8750),x-1+k*.5,1.37,8.5)}
}
async function assetBuffer(key){const value=WORLD_ASSETS[key];return value.startsWith('assets/')?resourceFetch(value):bytes(value);}
async function loadPeople(){
 const loader=new AssetLoaders.GLTFLoader();
 const parse=(key,name)=>assetBuffer(key).then(data=>timedParse(loader,data,name));
 const [person,civilian]=await Promise.all([
  parse('person','主角模型'),
  parse('civilian','校园人物').catch(error=>{console.warn(error);return null;})
 ]);
 personAsset=person;civilianAsset=civilian||person;modelsReady=true;campusLoadState.models=2;
}
async function loadCampusCars(){
 if(carAsset||campusLoadState.carMode==='loading')return;
 campusLoadState.carMode='loading';
 const useCompatible=location.protocol!=='file:'&&(campusTouchDevice||campusSafari);
 let draco;
 try {
  const loader=new AssetLoaders.GLTFLoader();
  if(!useCompatible){
   try{
    if(WORLD_ASSETS.decoderUrl)WORLD_ASSETS.decoder=await resourceFetch(WORLD_ASSETS.decoderUrl,'text');
    draco=new AssetLoaders.DRACOLoader();draco.setDecoderConfig({type:'js'});draco.setWorkerLimit(1);
    draco._loadLibrary=()=>Promise.resolve(WORLD_ASSETS.decoder);loader.setDRACOLoader(draco);
    carAsset=await timedParse(loader,await assetBuffer('car'),'车辆');campusLoadState.carMode='full';
   }catch(error){if(location.protocol==='file:')throw error;console.warn(error);}
  }
  if(!carAsset){
   carAsset=await timedParse(new AssetLoaders.GLTFLoader(),await resourceFetch('car-compatible.glb'),'兼容车辆');
   campusLoadState.carMode=useCompatible?'compatible':'compatible-fallback';
  }
  await buildCampusParking();await buildDistrictCars();
  campusLoadState.models=3;
 }catch(error){
  campusLoadState.carMode='unavailable';recordCampusError(error.message);
 }finally{draco?.dispose();campusEarlyResources.clear();}
}
// Both rigs face +Z before the actor's heading is applied. Solve in that shared
// upright frame; the artists' local shoulder and elbow axes differ between rigs.
function campusArmRig(model) {
 const point=b=>b.getWorldPosition(new THREE.Vector3());
 const arms=['Left','Right'].map(side=>({
  upper:model.getObjectByName(side+'Arm'), elbow:model.getObjectByName(side+'ForeArm'),
  wrist:model.getObjectByName(side+'Hand')
 }));
 const across=point(arms[1].upper).sub(point(arms[0].upper));
 across.y=0;across.normalize();
 const up=new THREE.Vector3(0,1,0),forward=up.clone().cross(across).normalize();
 return {arms,across,forward,up};
}
function fitArmSwing(rig,gait) {
 const idle=gait==='Idle',run=gait==='Run',clamp=THREE.MathUtils.clamp;
 for(const [i,{upper,elbow,wrist}] of rig.arms.entries()){
  const shoulder=upper.getWorldPosition(new THREE.Vector3());
  const hinge=elbow.getWorldPosition(new THREE.Vector3());
  const palm=wrist.getWorldPosition(new THREE.Vector3());
  const humerus=hinge.clone().sub(shoulder),forearm=palm.clone().sub(hinge);
  const sagittal=v=>Math.atan2(v.dot(rig.forward),-v.y);
  const swing=idle?-.04:clamp(sagittal(humerus),run?-.79:-.48,run?.77:.48);
  const flex=idle?.135:clamp(sagittal(forearm)-sagittal(humerus),run?.86:.15,run?1.42:.64);
  const outward=i?1:-1;
  function target(origin,angle,width,length){
   const axis=rig.forward.clone().multiplyScalar(Math.sin(angle)).addScaledVector(rig.up,-Math.cos(angle));
   return axis.addScaledVector(rig.across,width*outward).normalize().multiplyScalar(length).add(origin);
  }
  const joint=target(shoulder,swing,idle?.13:run?.16:.14,humerus.length());
  aimJoint(upper,elbow,joint);
  aimJoint(elbow,wrist,target(joint,swing+flex,idle?.026:run?-.09:.018,forearm.length()));
 }
}
// Bake only the four arm tracks once per source rig. All actors then use the
// usual mixer, including blending back to idle after sitting or striking.
function fitGaitArms(model,clip,gait) {
 const rig=campusArmRig(model),bones=rig.arms.flatMap(arm=>[arm.upper,arm.elbow]);
 const mixer=new THREE.AnimationMixer(model),action=mixer.clipAction(clip);
 action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
 const samples=Math.max(12,Math.ceil(clip.duration*24)),times=[],tracks=bones.map(()=>[]);
 const raw=bones.map(()=>new THREE.Quaternion());
 for(let i=0;i<=samples;i++){
  const t=i*clip.duration/samples;
  mixer.setTime(t);bones.forEach((b,j)=>raw[j].copy(b.quaternion));
  fitArmSwing(rig,gait);times.push(t);
  bones.forEach((b,j)=>{tracks[j].push(...b.quaternion.toArray());b.quaternion.copy(raw[j]);});
 }
 mixer.stopAllAction();mixer.uncacheRoot(model);model.updateMatrixWorld(true);
 const names=new Set(bones.map(b=>b.name+'.quaternion'));
 clip.tracks=clip.tracks.filter(track=>!names.has(track.name));
 bones.forEach((b,j)=>clip.tracks.push(new THREE.QuaternionKeyframeTrack(b.name+'.quaternion',times,tracks[j])));
}
function prepareGaitClips(model,asset) {
 const clips=asset.animations.map(c=>c.clone());
 for(const clip of clips)for(const track of clip.tracks){
  if(!track.name.toLowerCase().includes('hips')||!track.name.endsWith('.position'))continue;
  for(let i=0;i<track.values.length;i+=3){track.values[i]=track.values[0];track.values[i+2]=track.values[2];}
 }
 const walk=clips.find(c=>/walk/i.test(c.name))||clips[0];
 const idle=makeIdle(model,walk);
 const hasRun=clips.some(c=>/run/i.test(c.name));
 if(!hasRun){
  const run=walk.clone();run.name='CampusRun';clips.push(run);
 }
 for(const clip of clips){
  const isRun=/run/i.test(clip.name);
  fitGaitArms(model,clip,isRun?'Run':'Walk');
  if(isRun&&!hasRun){
   for(const track of clip.tracks)track.scale(1/1.65);
   clip.resetDuration();
  }
 }
 clips.push(idle);return clips;
}
// Save the shoe's level orientation before sampling the walk. The two rigs use
// different ankle axes, so turn around the model's vertical, not a bone Euler axis.
function standingFootTargets(model) {
 const targets = [];
 const basis = model.getWorldQuaternion(new THREE.Quaternion());
 const up = new THREE.Vector3(0, 1, 0).applyQuaternion(basis);
 for (const [side, sign] of [['Left', 1], ['Right', -1]]) {
  const foot = model.getObjectByName(side + 'Foot');
  const toe = model.getObjectByName(side + 'ToeBase');
  if (!foot || !toe) continue;
  const forward = toe.getWorldPosition(new THREE.Vector3())
   .sub(foot.getWorldPosition(new THREE.Vector3()))
   .applyQuaternion(basis.clone().invert());
  const yaw = Math.atan2(forward.x, forward.z);
  // On these boots the ankle-to-toe joint points farther out than the visible sole.
  const toeOut = sign * THREE.MathUtils.clamp(sign * yaw, THREE.MathUtils.degToRad(12), THREE.MathUtils.degToRad(15));
  const turn = new THREE.Quaternion().setFromAxisAngle(up, toeOut - yaw);
  const level = foot.getWorldQuaternion(new THREE.Quaternion()).premultiply(turn);
  targets.push({foot, toe, level, toeRest: toe.quaternion.clone()});
 }
 return targets;
}

function makeIdle(model, walk) {
 const feet = standingFootTargets(model);
 const mixer = new THREE.AnimationMixer(model);
 const firstStep = new Map();
 const bindWrists=['Left','Right'].map(side=>{const b=model.getObjectByName(side+'Hand');return [b,b.quaternion.clone()];});
 mixer.clipAction(walk).play();
 mixer.setTime(walk.duration * .25);
 model.traverse(bone => {
  if (bone.isBone) firstStep.set(bone, {rotation: bone.quaternion.clone(), position: bone.position.clone()});
 });
 mixer.setTime(walk.duration * .75);
 const tracks = [];
 const rotations = new Map();
 for (const [bone, first] of firstStep) {
  const rotation = first.rotation.slerp(bone.quaternion, .5).toArray();
  const track = new THREE.QuaternionKeyframeTrack(bone.name + '.quaternion', [0, 3], [...rotation, ...rotation]);
  tracks.push(track);
  rotations.set(bone, track);
  if (/hips/i.test(bone.name)) {
   const position = first.position.lerp(bone.position, .5).toArray();
   tracks.push(new THREE.VectorKeyframeTrack(bone.name + '.position', [0, 3], [...position, ...position]));
  }
 }
 mixer.stopAllAction();
 const idle = new THREE.AnimationClip('Idle', 3, tracks);
 mixer.clipAction(idle).play();
 mixer.update(.01);
 fitArmSwing(campusArmRig(model),'Idle');
 for(const [bone,neutral] of bindWrists)bone.quaternion.slerp(neutral,.72);
 for (const {foot, toe, level, toeRest} of feet) {
  const parent = foot.parent.getWorldQuaternion(new THREE.Quaternion());
  foot.quaternion.copy(parent.invert().multiply(level));
  toe.quaternion.copy(toeRest);
 }
 // Bake the corrected pose once per rig. The normal mixer handles crossfades.
 for (const [bone, track] of rotations) {
  bone.quaternion.toArray(track.values, 0);
  bone.quaternion.toArray(track.values, 4);
 }
 const chest=model.getObjectByName('Spine'), chestTrack=rotations.get(chest);
 if(chestTrack){
  const rest=chest.quaternion.clone(), lift=rest.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),.018));
  chestTrack.times=new Float32Array([0,1.35,3]);chestTrack.values=new Float32Array([...rest.toArray(),...lift.toArray(),...rest.toArray()]);
 }
 mixer.stopAllAction();mixer.uncacheRoot(model);
 return idle;
}
const actorPrepared=new WeakMap;
function makeActor(asset,tint=0xffffff,scale=1.85){const group=new THREE.Group,model=AssetLoaders.clone(asset.scene);group.add(model);let prepared=actorPrepared.get(asset);let clips=prepared?.clips;if(!clips){clips=prepareGaitClips(model,asset);prepared={clips};actorPrepared.set(asset,prepared);}const mixer=new THREE.AnimationMixer(model),actions={};for(const c of clips){const n=/run/i.test(c.name)?'Run':/idle/i.test(c.name)?'Idle':'Walk';actions[n]=mixer.clipAction(c)}actions.Idle.play();actions.Idle.time=((actors.length*.618)%1)*actions.Idle.getClip().duration;mixer.update(.01);model.updateMatrixWorld(true);if(!prepared.bounds){const b=new THREE.Box3().setFromObject(model,true);prepared.bounds={height:b.max.y-b.min.y,minY:b.min.y-model.position.y};}const height=prepared.bounds.height;model.scale.multiplyScalar(scale/height);model.updateMatrixWorld(true);model.position.y=-prepared.bounds.minY*scale/height;model.rotation.y=Math.PI;model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true;o.material=o.material.clone();o.material.color.multiply(new THREE.Color(tint));o.material.roughness=.82;o.material.metalness=0;if(asset===personAsset){const t=sharedHeroTexture||(sharedHeroTexture=new THREE.TextureLoader().load(IMAGEGEN_ASSETS.hero));t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=8;o.material.map=t;o.material.needsUpdate=true}if(o.material.map)o.material.map.anisotropy=4}});const actor={group,model,mixer,actions,current:'Idle',baseY:model.position.y};actors.push(actor);return actor}
function setAction(actor,name){if(!actor||actor.current===name)return;const next=actor.actions[name]||actor.actions.Walk;if(!next)return;actor.actions[actor.current]?.fadeOut(.16);next.reset().fadeIn(.16).play();actor.current=name}
function carSurface(part,color) {
 const source=part.material, name=part.name, reflections=!!scene.environment;
 let material;
 if (name==='body' || name==='blue' || /^(Body_Color|_0098_DodgerBlue)$/.test(source.name)) {
  material=reflections
   ? new THREE.MeshPhysicalMaterial({color,metalness:.78,roughness:.23,clearcoat:1,clearcoatRoughness:.14,envMapIntensity:1.1})
   : new THREE.MeshStandardMaterial({color,metalness:.23,roughness:.45});
 } else if (name==='glass' || /Glass_Gray/.test(source.name)) {
  material=new THREE.MeshStandardMaterial({color:0x71848b,metalness:.12,roughness:reflections ? .08 : .3,
   transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.15});
 } else {
  material=source.clone();
  if (/tire/i.test(name) || /tires/i.test(source.name)) {
   material.color.setHex(0x242725);material.roughness=.94;material.metalness=0;
  } else if (/^(rim|metal|chrome)(_|$)/i.test(name)) {
   material.metalness=reflections ? .9 : .23;material.roughness=reflections ? .22 : .45;
  }
 }
 // The simplified car joins inner and outer panels at coincident vertices.
 // Derive the visible face normal there to avoid black seams on the car body.
 if (window.campusLoadState.carMode?.startsWith('compatible')) material.flatShading=true;
 return material;
}
function makeCar(color,position,angle=0,parked=true){const root=new THREE.Group,model=carAsset.scene.clone(true);root.add(model);if(!carAsset.campusBounds)carAsset.campusBounds=new THREE.Box3().setFromObject(model);const bounds=carAsset.campusBounds,size=bounds.getSize(new THREE.Vector3),sc=4.45/size.z;model.scale.setScalar(sc);model.updateMatrixWorld(true);model.position.y=-(bounds.min.y-carAsset.scene.position.y)*sc;model.rotation.y=0;model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material=carSurface(o,color)}});root.position.set(position.x,groundY,position.z);root.rotation.y=-angle;scene.add(root);const wheels=['wheel_fl','wheel_fr','wheel_rl','wheel_rr'].map(n=>model.getObjectByName(n)).filter(Boolean),c={mesh:root,model,wheels,frontPivots:[],parked,heading:angle,speed:0,steer:0,entered:false,bodyColor:color};for(const w of wheels.slice(0,2)){const pivot=new THREE.Group;pivot.position.copy(w.position);w.parent.add(pivot);pivot.add(w);w.position.set(0,0,0);c.frontPivots.push(pivot)}registerCampusVehicle(c);addCampusCarDetail(c);groundVehicle(c);cars.push(c);if(parked){const sign=label(campusTouchDevice?'轻点上车':'F · 上车驾驶');sign.scale.set(1.9,.47,1);sign.position.set(0,2.15,0);root.add(sign);c.sign=sign}return c}
function canMove(x,z,radius=.28){return x>-worldBound+radius&&x<worldBound-radius&&z>-120+radius&&z<120-radius&&!colliders.some(c=>(c.minY===undefined||c.minY<groundY+jumpHeight+1.65)&&(c.maxY===undefined||c.maxY>groundY+jumpHeight+.15)&&Math.abs(x-c.x)<c.w+radius&&Math.abs(z-c.z)<c.d+radius)}
function insideCar(x,z,c,pad=.25){const p=c.mesh.position,dx=x-p.x,dz=z-p.z,s=Math.sin(c.heading),co=Math.cos(c.heading),localX=co*dx+s*dz,localZ=-s*dx+co*dz;return Math.abs(localX)<1.02+pad&&Math.abs(localZ)<2.25+pad}
function canWalk(x,z){return characterCanWalk(x,z)}
function carCanMove(x,z,heading,ignore=driving){return !queryVehicleCollision(ignore,x,z,heading)}
function jump(){
 if(!ready||panel.open||heroActor?.ragdoll||driving||!grounded)return;
 beginCampusJump(heroActor);
}
// Seat the driver once from an immutable standing pose. AnimationMixer does not
// overwrite every constant track on each frame, so additive per-frame rotations
// previously accumulated and twisted the arms and legs.
function prepareDriverPose(){
 if(!driverActor.standingPose){
  driverActor.mixer.setTime(0);
  driverActor.standingPose=[];
  driverActor.model.traverse(b=>{if(b.isBone)driverActor.standingPose.push({bone:b,quaternion:b.quaternion.clone(),position:b.position.clone(),scale:b.scale.clone()})});
 }
 for(const pose of driverActor.standingPose){
  const b=pose.bone;b.quaternion.copy(pose.quaternion);b.position.copy(pose.position);b.scale.copy(pose.scale);
  if(/^(Left|Right)UpLeg$/.test(b.name))b.rotation.x-=1.1;
  if(/^(Left|Right)Leg$/.test(b.name))b.rotation.x+=1.25;
 }
 driverActor.model.updateMatrixWorld(true);
}
function fitWheelHands(actor,car){
 const rim=car.model.getObjectByName('steering_leather')||car.model.getObjectByName('steering_wheel');
 if(!rim)return;
 car.mesh.updateWorldMatrix(true,true);
 const inverse=car.mesh.matrixWorld.clone().invert(),bounds=new THREE.Box3();
 rim.traverse(part=>{
  if(!part.isMesh)return;
  if(!part.geometry.boundingBox)part.geometry.computeBoundingBox();
  bounds.union(part.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(part.matrixWorld)));
 });
 if(bounds.isEmpty())return;
 const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 for(const side of ['Left','Right']){
  const grip=center.clone();
  grip.x+=(side==='Right'?1:-1)*size.x*.43;
  grip.y+=size.y*.15;
  grip.z+=.025;
  reachHand(actor,side,car.mesh.localToWorld(grip),.75);
 }
}
function toggleVehicle() {
 if (!ready || panel.open || heroActor?.ragdoll) return;
 if(!carAsset&&campusLoadState.carMode==='unavailable'){loadCampusCars();return;}
 if (driving) {exitVehicle();return;}
 if (!grounded) {toast('落地后再上车');return;}
 if (!nearVehicle) {toast('靠近带有 F 标记的停放车辆即可上车');return;}
 driving=nearVehicle; driving.entered=true; driving.speed=0; driving.steer=0; driving.shiftWait=0; driving.blockedContact=false;
 driving.walkPitch=cameraPitch; cameraPitch=.22; resetMouseLook();
 hero.visible=false;
 if (!driverActor) driverActor=makeActor(campusHeroAsset(),0xffffff,1.7);
 driving.mesh.add(driverActor.group);
 driverActor.group.position.set(-.37,-.50,.05); driverActor.group.rotation.set(0,0,0); driverActor.group.visible=true;
 prepareDriverPose();fitWheelHands(driverActor,driving);
 playerPos.x=driving.mesh.position.x; playerPos.z=driving.mesh.position.z; yaw=driving.heading;
 keys={}; jumpHeight=jumpVelocity=0; grounded=true;
 speedReadout.textContent='0'; gearReadout.textContent='已停稳'; $('#vehicleHud').hidden=false;
 setDriveControls(true);
 if (driving.sign) driving.sign.visible=false;
 toast(campusTouchDevice?'左手转向，右手踩油门。按住「刹 / 倒」可刹停并倒车。':'已上车 · W 加速，S 刹停后倒车，空格刹车'); startEngine();
}
function exitVehicle(force=false){
 const car=driving;
 if(!car)return false;
 if(!force){
  if(Math.abs(car.speed)>1.4){toast(campusTouchDevice?'请先刹车，停稳后轻点「下车」':'请先按空格刹车，停稳后按 F 下车');return false;}
  const cos=Math.cos(car.heading),sin=Math.sin(car.heading);
  const candidates=[[-1.65,0],[1.65,0],[-1.7,2.7],[1.7,2.7],[0,3.1],[0,-3.1]];
  let exit=null;
  for(const [side,along] of candidates){
   const x=car.mesh.position.x+cos*side+sin*along,z=car.mesh.position.z+sin*side-cos*along;
   if(canWalk(x,z)){exit={x,z};break;}
  }
  if(!exit){toast('车门旁空间不足，请把车停到开阔位置');return false;}
  playerPos.x=exit.x;playerPos.z=exit.z;
  hero.position.set(exit.x,groundAt(exit.x,exit.z),exit.z);
 }
 car.speed=0;car.parked=true;car.entered=false;
 if(car.sign)car.sign.visible=true;
 cameraPitch=car.walkPitch??.24; resetMouseLook();
 driving=null;nearVehicle=force?null:car;keys={};hero.visible=true;setDriveControls(false);
 if(driverActor)driverActor.group.visible=false;
 $('#vehicleHud').hidden=true;stopEngine();
 if(!force)toast('已下车 · 继续探索作品街区');
 return true;
}
function startEngine(){try{if(!engineAudio){const context=new (window.AudioContext||window.webkitAudioContext),osc=context.createOscillator(),gain=context.createGain(),filter=context.createBiquadFilter();osc.type='sawtooth';filter.type='lowpass';filter.frequency.value=160;gain.gain.value=0;osc.connect(filter).connect(gain).connect(context.destination);osc.start();engineAudio={context,osc,gain,filter}}engineAudio.context.resume();engineAudio.gain.gain.setTargetAtTime(.018,engineAudio.context.currentTime,.1)}catch{}}
function stopEngine(){if(engineAudio)engineAudio.gain.gain.setTargetAtTime(0,engineAudio.context.currentTime,.1)}
const campusDrive = {forwardLimit:22, reverseLimit:5, forwardAcceleration:7.8, wheelbase:2.6};
function pedalSpeed(car,pedal,brake,dt) {
 const speed=car.speed, magnitude=Math.abs(speed);
 if (brake || speed*pedal<0 || !pedal) {
  const slowing=brake ? 14 + magnitude*.15 : pedal ? 13.5 : 1.1 + magnitude*.13;
  const next=Math.sign(speed)*Math.max(0,magnitude-slowing*dt);
  if (!brake && pedal && speed*pedal<0 && next===0) car.shiftWait=.22;
  if (brake || !pedal) car.shiftWait=0;
  return next;
 }
 if (car.shiftWait>0) {car.shiftWait=Math.max(0,car.shiftWait-dt);return 0;}
 const limit=pedal>0 ? campusDrive.forwardLimit : campusDrive.reverseLimit;
 const acceleration=(pedal>0 ? campusDrive.forwardAcceleration : 3.6)*(1-.25*Math.min(magnitude/limit,1));
 return pedal*Math.min(limit,magnitude+acceleration*dt);
}
function advanceCampusCar(car,travel,dt) {
 if (!travel) return 0;
 const turn=Math.tan(car.steer)*travel/campusDrive.wheelbase;
 const heading=car.heading+turn, mid=car.heading+turn*.5;
 const pos=car.mesh.position, dx=Math.sin(mid)*travel, dz=-Math.cos(mid)*travel;
 const hit=queryVehicleCollision(car,pos.x+dx,pos.z+dz,heading);
 if (!hit) {
  pos.x+=dx; pos.z+=dz; car.heading=heading; car.blockedContact=false;
  return travel;
 }
 // At a shallow angle keep the legal part of the motion along a wall.
 const dot=dx*hit.normal.x+dz*hit.normal.z;
 const severity=Math.abs(dot/travel);
 if (!hit.other && severity<.32) {
  const sx=dx-hit.normal.x*dot, sz=dz-hit.normal.z*dot;
  if (!queryVehicleCollision(car,pos.x+sx,pos.z+sz,car.heading)) {
   pos.x+=sx; pos.z+=sz; car.speed*=Math.exp(-4*dt); car.blockedContact=false;
   return Math.sign(travel)*Math.hypot(sx,sz);
  }
 }
 if (!car.blockedContact) {
  if (Math.abs(car.speed)>1.4) vehicleImpact(car,hit,car.speed);
  const now=performance.now();
  if (now-(car.obstacleHintAt??-Infinity)>2500) {
   toast('遇到障碍，松开油门后可倒车驶离'); car.obstacleHintAt=now;
  }
 }
 car.blockedContact=true; car.speed=0;
 return 0;
}
function driveStep(dt) {
 const car=driving;
 if (!car) return;
 const forward=!!(keys.w||keys.arrowup), reverse=!!(keys.s||keys.arrowdown);
 const steer=Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft));
 const pedal=Number(forward)-Number(reverse);
 const brake=keys[' '] || keys.brakePointer!==undefined || keys.brakeTapUntil>performance.now() || (forward&&reverse);
 const slowing=brake || car.speed*pedal<0;
 // Bound both steering time and distance travelled per collision check, even on a slow frame.
 const maxTravel=(Math.abs(car.speed)+campusDrive.forwardAcceleration*dt)*dt;
 const steps=Math.max(1,Math.ceil(dt*30),Math.ceil(maxTravel/.30));
 const slice=dt/steps;
 let rolled=0;
 for (let step=0;step<steps;step++) {
  const before=car.speed;
  car.speed=pedalSpeed(car,pedal,brake,slice);
  const speed=Math.abs(car.speed);
  const maxSteer=streetSteerLimit(speed);
  car.steer=THREE.MathUtils.damp(car.steer,steer*maxSteer,!steer || car.steer*steer<0 ? 22 : 13,slice);
  const travel=(before+car.speed)*.5*slice;
  rolled+=advanceCampusCar(car,travel,slice);
  if (travel && car.blockedContact) break;
 }
 car.mesh.rotation.y=-car.heading;
 for (const pivot of car.frontPivots) pivot.rotation.y=-car.steer;
 for (const wheel of car.wheels) wheel.rotation.x-=rolled*2.5;
 playerPos.x=car.mesh.position.x; playerPos.z=car.mesh.position.z;
 const now=performance.now(), speed=Math.abs(car.speed);
 if (touchLookId===null && now-lastLookAt>800 && speed>.6) {
  const lag=Math.atan2(Math.sin(car.heading-yaw),Math.cos(car.heading-yaw));
  yaw+=lag*(1-Math.exp(-dt*(4+Math.min(speed,10)*.25)));
 }
 const kmh=String(Math.round(speed*3.6));
 if (speedReadout.textContent!==kmh) speedReadout.textContent=kmh;
 const gear=slowing&&speed>.05 ? '制动' : speed<.05 ? '已停稳' : car.speed<0 ? 'R · 倒车' : 'D · 前进';
 if (gearReadout.textContent!==gear) gearReadout.textContent=gear;
 if (engineAudio) {
  const t=engineAudio.context.currentTime;
  engineAudio.gain.gain.setTargetAtTime(.018,t,.1);
  engineAudio.osc.frequency.setTargetAtTime(38+speed*4,t,.12);
  engineAudio.filter.frequency.setTargetAtTime(160+speed*20,t,.12);
 }
}
const speedReadout=$('#speed'), gearReadout=$('#driveGear') || $('#vehicleHud small'), driveButton=$('#driveBtn');
function setDriveControls(active) {
 document.body.classList.toggle('campus-driving',active);
 const up=document.querySelector('[data-key="arrowup"]'),down=document.querySelector('[data-key="arrowdown"]');
 up.textContent=active?'油门':'↑'; down.textContent=active?'刹 / 倒':'↓';
 up.setAttribute('aria-label',active?'加速':'向前移动，触屏长按奔跑');
 down.setAttribute('aria-label',active?'刹停后倒车':'向后移动');
 jumpButton.textContent=active?(campusTouchDevice?'刹车':'空格 · 刹车'):'空格 · 跳跃';
 resizeCampusHud();
}
const jumpButton=$('#jumpBtn');
const forwardButton = document.querySelector('[data-key="arrowup"]');
forwardButton.setAttribute('aria-label','向前移动，触屏长按奔跑');
forwardButton.addEventListener('pointerdown', event => {
 if (!driving && event.pointerType === 'touch') keys.touchRunAt = performance.now() + 550;
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
 forwardButton.addEventListener(type, () => { delete keys.touchRunAt; });
}
jumpButton.onclick=jump;
jumpButton.style.touchAction='none';
jumpButton.addEventListener('pointerdown',event=>{
 if(!driving||event.button!==0||keys.brakePointer!==undefined)return;
 jumpButton.setPointerCapture(event.pointerId);
 keys.brakePointer=event.pointerId;
});
function releaseBrakePointer(event){
 if(keys.brakePointer===event.pointerId)delete keys.brakePointer;
}
for(const type of ['pointerup','pointercancel','lostpointercapture']){
 jumpButton.addEventListener(type,releaseBrakePointer);
}
// Activation from a keyboard or assistive technology has no pointer hold.
jumpButton.addEventListener('click',event=>{
 if(driving&&event.detail===0)keys.brakeTapUntil=performance.now()+200;
});
driveButton.onclick=toggleVehicle;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){keys={};stopEngine();}
 else if(driving && !window.campusIntro?.active)startEngine();
});
function groundAt(x,z){if(interiors.some(r=>Math.abs(x-r.x)<r.w+.15&&Math.abs(z-r.z)<r.d+.15))return .20;const dx=Math.min(...[-36,0,36].map(a=>Math.abs(x-a))),dz=Math.min(...[-36,0,36].map(a=>Math.abs(z-a)));return dx<6||dz<6?.22:dx<9||dz<9?.34:.2}
function makeSky(){const t=new THREE.TextureLoader().load(IMAGEGEN_ASSETS.sky);t.colorSpace=THREE.SRGBColorSpace;t.repeat.y=1.6;t.offset.y=-.6;const sky=new THREE.Mesh(new THREE.SphereGeometry(300,48,32),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,depthWrite:false,fog:false}));sky.rotation.y=.6;skyDome=sky;scene.add(sky)}
function initMaterials(){materials.concrete=pbr('plaster',2,1,0xccccba);materials.stone=pbr('paving',2,1,0xb6b5ad);materials.darkMetal=simple(0x39403f,.62,.52);materials.lightMetal=simple(0x9a9e98,.5,.7);materials.wood=new THREE.MeshStandardMaterial({map:barkTexture(),color:0xa49275,roughness:.85});materials.glass=new THREE.MeshPhysicalMaterial({color:0x7f999e,metalness:.35,roughness:.14,envMapIntensity:.8,clearcoat:.8});materials.shopGlass=new THREE.MeshPhysicalMaterial({color:0x35484a,metalness:.25,roughness:.2,envMapIntensity:.8});}
async function makeStreet(){await campusYield();box(450,.15,450,simple(0x4e899c,.25,.35),0,-.75,0,scene,false);box(130,.65,138,pbr('paving',45,45,0xcec2a1),0,-.25,0);box(118,.12,124,pbr('paving',38,38,0xb4ad96),0,.12,0);
 for(const x of [-36,0,36]){if(campusBudgetExceeded())await campusYield();plane(12,125,pbr('asphalt',4,42,0xc9c7bf),x,.216,0);for(const side of [-1,1]){if(campusBudgetExceeded())await campusYield();box(3,.18,125,pbr('paving',1.5,62,0xd3cfbd),x+side*7.5,.25,0);box(.18,.22,125,materials.concrete,x+side*6.05,.24,0);horizontalMark(.10,125,0xdfd6ae,x+side*5.5,0)}for(let z=-59;z<60;z+=6){if(campusBudgetExceeded())await campusYield();if([-36,0,36].some(v=>Math.abs(z-v)<7))continue;horizontalMark(.09,2.5,0xc5ab68,x-.12,z);horizontalMark(.09,2.5,0xc5ab68,x+.12,z)}}
 for(const z of [-36,0,36]){if(campusBudgetExceeded())await campusYield();plane(119,12,pbr('asphalt',40,4,0xc9c7bf),0,.217,z);for(const side of [-1,1]){if(campusBudgetExceeded())await campusYield();box(119,.18,3,pbr('paving',60,1.5,0xd3cfbd),0,.25,z+side*7.5);box(119,.22,.18,materials.concrete,0,.24,z+side*6.05)}for(let x=-56;x<56;x+=6){if(campusBudgetExceeded())await campusYield();if([-36,0,36].some(v=>Math.abs(x-v)<7))continue;horizontalMark(2.5,.1,0xc5ab68,x,z)}}
 for(const x of [-36,0,36]){if(campusBudgetExceeded())await campusYield();for(const z of [-36,0,36]){if(campusBudgetExceeded())await campusYield();for(let k=-4;k<=4;k+=1.3){if(campusBudgetExceeded())await campusYield();horizontalMark(.62,2.5,0xd9d4bf,x+k,z+4.7);horizontalMark(.62,2.5,0xd9d4bf,x+k,z-4.7)}}}
 box(7,.18,124,pbr('paving',4,70,0xcec1a6),55,.24,0);for(let z=-58;z<=58;z+=4){if(campusBudgetExceeded())await campusYield();cyl(.035,.05,1.15,materials.darkMetal,59,.85,z);if(z<58)box(.05,.06,4,materials.darkMetal,59,1.34,z+2)}
 const definitions=[[-20,-21,19,18,16,0xe6ddc9,'山水设计馆'],[20,-21,19,18,20,0xd0d9ce,'星海 · 公共艺术'],[-20,20,19,17,12,0xd2c8b9,'青竹茶馆'],[20,20,19,17,15,0xe5d1b5,'海风放映室'],[-49,-20,10,20,11,0xc9c8b9,'空间研究所'],[49,-20,9,18,13,0xcad4c2,'文化展览馆'],[-49,18,10,17,9,0xd1c7b7,'海风邮局'],[49,20,8,13,9,0xcbd3bc,'悦享中心'],[-19,-50,20,10,11,0xccd3cd,'创作工作室'],[20,-50,19,10,16,0xd1c7b7,'灵感档案'],[-20,50,18,10,10,0xd4c9ae,'创作工坊'],[21,50,18,10,13,0xe0ccbb,'好运小镇 · 游戏社']];definitions.forEach((args,i)=>buildBuilding(...args,i));
 box(132,.65,7,materials.concrete,0,6,-62);for(let x=-55;x<=55;x+=22){if(campusBudgetExceeded())await campusYield();box(1,6,1,materials.concrete,x,3,-62);}for(const z of [-65.5,-58.5]){if(campusBudgetExceeded())await campusYield();box(132,.8,.18,materials.lightMetal,0,6.6,z);}streetDetails();
}
async function populate(){await campusYield();heroActor=makeActor(personAsset,0xffffff);hero=heroActor.group;hero.position.set(playerPos.x,groundAt(playerPos.x,playerPos.z),playerPos.z);scene.add(hero);for(let i=0;i<npcs.length;i++){if(campusBudgetExceeded())await campusYield();const n=npcs[i],actor=makeActor(i%3===0?personAsset:civilianAsset,[0xffffff,0xbed0bd,0xd8c8b5,0xb6c7d3][i%4],1.73+(i%3)*.06);n.mesh=actor.group;n.actor=actor;n.mesh.position.set(n.x,groundAt(n.x,n.z),n.z);n.mesh.rotation.y=(i%2?1:-1)*Math.PI/2;scene.add(n.mesh);const sign=label(n.role?.startsWith('district-shop-')?n.name:n.short);sign.position.set(0,2.55,0);n.mesh.add(sign);n.label=sign;const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:0xefcc89}));marker.position.set(n.x,3.12,n.z);scene.add(marker);n.marker=marker}for(let i=0;i<6;i++){if(campusBudgetExceeded())await campusYield();const actor=makeActor(i%2?civilianAsset:personAsset,0xd8d7cc,1.74);actor.group.position.set(i%2?-8:8,.34,-46+i*14);actor.group.rotation.y=i%2?0:Math.PI;scene.add(actor.group)}
 for(let i=0;i<32;i++){if(campusBudgetExceeded())await campusYield();const a=i*Math.PI/16,l=mesh(new THREE.SphereGeometry(.065,8,6),new THREE.MeshBasicMaterial({color:[0xf1d394,0xc5debd,0xd3b4bf][i%3]}),Math.cos(a)*7,4+Math.sin(a*2)*.3,Math.sin(a)*7,scene,false);l.visible=progress.ending;festivalLights.push(l)}}
function watchCampusViewport() {
 const canvas=renderer.domElement, size=new THREE.Vector2();
 let scheduled=false;
 function fit() {
  const width=canvas.clientWidth, height=canvas.clientHeight;
  if (!width || !height) return;
  renderer.getSize(size);
  if (size.x===width && size.y===height && camera.aspect===width/height) return;
  renderer.setSize(width,height,false);
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
 }
 function schedule() {
  if (scheduled) return;
  scheduled=true;
  requestAnimationFrame(()=>{ scheduled=false; fit(); });
 }
 // Native fullscreen can resize the page at any point during asynchronous model loading.
 if (typeof ResizeObserver!=='undefined') new ResizeObserver(schedule).observe(canvas);
 window.addEventListener('resize',schedule);
 window.visualViewport?.addEventListener('resize',schedule);
 document.addEventListener('fullscreenchange',schedule);
 document.addEventListener('webkitfullscreenchange',schedule);
 fit();
 return fit;
}
async function init(){try{if(!window.THREE||!window.AssetLoaders)throw Error('图形文件未能加载');scene=new THREE.Scene;scene.fog=new THREE.Fog(0xb3c4c6,70,220);camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.08,400);renderer=new THREE.WebGLRenderer({canvas:$('#world'),antialias:!campusTouchDevice,powerPreference:campusTouchDevice?'low-power':'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,campusLowQuality?.8:1.1));const fitViewport=watchCampusViewport();renderer.shadowMap.enabled=!campusLowQuality;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;makeSky();scene.add(new THREE.HemisphereLight(0xc9e2f5,0x8d866f,.8));sun=new THREE.DirectionalLight(0xffedcf,3.0);sun.position.set(-30,55,30);sun.castShadow=!campusLowQuality;sun.shadow.mapSize.set(campusTouchDevice?512:1024,campusTouchDevice?512:1024);Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,near:1,far:160});sun.shadow.normalBias=.035;sun.shadow.bias=-.00012;scene.add(sun,sun.target);try{if(campusTouchDevice)throw Error('移动设备使用基础环境照明');const data=new AssetLoaders.RGBELoader().parse(await assetBuffer("environment"));const t=new THREE.DataTexture(data.data,data.width,data.height,THREE.RGBAFormat,data.type);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.LinearSRGBColorSpace;t.needsUpdate=true;const pm=new THREE.PMREMGenerator(renderer);environment=pm.fromEquirectangular(t).texture;scene.environment=environment;t.dispose();pm.dispose()}catch(e){console.warn('Environment reflection fallback',e.message)}initMaterials();await campusPhase('正在准备南苑广场与人物',.12,()=>Promise.all([loadPeople(),makeStreet()]));await campusPhase('正在布置校园人物',.58,async()=>{await populate();if(typeof fitCampusHeroStance==='function')fitCampusHeroStance(heroActor);});await campusPhase('正在建立碰撞与整理场景',.8,()=>initExpansion());await campusPhase('正在准备广场视角',.95,async()=>{fitViewport();camera.position.set(playerPos.x,3.1,playerPos.z+5);camera.lookAt(playerPos.x,1.7,playerPos.z-4);for(const h of hotspots)h.mark.visible=false;for(const a of actors)a.model.visible=a===heroActor||a.group.position.distanceToSquared(hero.position)<22*22;await prepareSpawnView();});clock=new THREE.Clock;ready=true;window.campusLoadState.readyMs=Math.round(performance.now()-window.campusLoadState.started);campusRecord('校园已就绪',1);$('#loading').style.display='none';updateQuest();animate();loadCampusCars()}catch(e){console.error(e);window.campusIntro?.close();campusError(e.message);const loading=$('#loading');
loading.innerHTML='<div style="max-width:550px;padding:30px"><strong></strong><p>可查看右下角加载诊断，重试或先浏览作品。</p><button type="button" data-reload>重新加载</button> <button type="button" data-catalog>打开作品目录</button></div>';
loading.querySelector('strong').textContent='场景未能启动：'+String(e.message);
loading.querySelector('[data-reload]').onclick=()=>location.reload();
loading.querySelector('[data-catalog]').onclick=()=>showDirectory();
loading.style.pointerEvents='auto'}}
function targetNpc(){if(!progress.started||progress.done.size===workDefs.length||target===null)return npcs[0];return npcs[target+1]}
function drawMap(){const scale=1.65,c=120;map.clearRect(0,0,240,240);map.fillStyle='#6c9caa';map.fillRect(0,0,240,240);map.fillStyle='#8b9e87';map.fillRect(15,8,210,224);map.fillStyle='#b5baa7';for(const v of [-36,0,36]){map.fillRect(c+v*scale-8,16,16,210);map.fillRect(16,c+v*scale-8,208,16)}map.fillStyle='#405f62';for(const v of [-36,0,36]){map.fillRect(c+v*scale-5,16,10,210);map.fillRect(16,c+v*scale-5,208,10)}for(const b of colliders){map.fillStyle='#d2c9b3';map.fillRect(c+(b.x-b.w)*scale,c+(b.z-b.d)*scale,b.w*2*scale,b.d*2*scale)}const t=storyTarget()||targetNpc();map.strokeStyle='#efd29a';map.lineWidth=1.5;map.setLineDash([3,4]);map.beginPath();map.moveTo(c+playerPos.x*scale,c+playerPos.z*scale);map.lineTo(c+t.x*scale,c+t.z*scale);map.stroke();map.setLineDash([]);for(const n of npcs){map.fillStyle=n.role==='work'&&progress.done.has(n.id)?'#9cdaae':'#e4e7d0';map.beginPath();map.arc(c+n.x*scale,c+n.z*scale,2.5,0,7);map.fill()}for(const v of cars){if(!v.parked)continue;map.fillStyle='#80c8de';map.fillRect(c+v.mesh.position.x*scale-2,c+v.mesh.position.z*scale-3,4,6)}map.save();map.translate(c+t.x*scale,c+t.z*scale);map.rotate(Math.PI/4);map.fillStyle='#f3ce7d';map.fillRect(-3.5,-3.5,7,7);map.restore();map.save();map.translate(c+playerPos.x*scale,c+playerPos.z*scale);map.rotate(driving?driving.heading:yaw);map.fillStyle='#fff';map.strokeStyle='#264e53';map.lineWidth=1.5;map.beginPath();map.moveTo(0,-6);map.lineTo(4.5,5);map.lineTo(0,3);map.lineTo(-4.5,5);map.closePath();map.fill();map.stroke();map.restore();map.font='11px sans-serif';map.fillStyle='#fff';map.fillText('N',116,12)}
function stepCampusPhysics(seconds,step){
 const count=Math.ceil(seconds/.033);
 for(let i=0;i<count;i++)step(seconds/count);
}
function updateTraffic(dt){for(const c of traffic){let s=c.cruise;const fx=c.mesh.position.x+Math.sin(c.heading)*5,fz=c.mesh.position.z-Math.cos(c.heading)*5;if(!driving&&Math.hypot(fx-playerPos.x,fz-playerPos.z)<3.8)s=0;if(cars.some(o=>o!==c&&Math.hypot(fx-o.mesh.position.x,fz-o.mesh.position.z)<3.8))s=0;c.speed=THREE.MathUtils.damp(c.speed,s,4,dt);const x=c.mesh.position.x+Math.sin(c.heading)*c.speed*dt,z=c.mesh.position.z-Math.cos(c.heading)*c.speed*dt;if(Math.abs(z)>54){c.mesh.position.z=z>0?-53.5:53.5;continue}const hit=queryVehicleCollision(c,x,z,c.heading);if(hit){if(Math.abs(c.speed)>1.5)vehicleImpact(c,hit,c.speed);c.speed=0}else{c.mesh.position.x=x;c.mesh.position.z=z}for(const w of c.wheels)w.rotation.x-=c.speed*dt*2.5}}
function moveOnFoot(seconds,sprinting){
 const forward=Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown));
 const right=Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft));
 const length=Math.hypot(forward,right);
 if(!length||seconds<=0){moving=false;return;}
 const distance=(sprinting?5.7:2.5)*seconds/length;
 const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*right)*distance;
 const dz=(-Math.cos(yaw)*forward+Math.sin(yaw)*right)*distance;
 // Keep each collision probe shorter than the player's radius, including on slow frames.
 const steps=Math.ceil(Math.hypot(dx,dz)/.10);
 const x=playerPos.x,z=playerPos.z;
 for(let i=0;i<steps;i++){
  if(dx&&canWalk(playerPos.x+dx/steps,playerPos.z))playerPos.x+=dx/steps;
  if(dz&&canWalk(playerPos.x,playerPos.z+dz/steps))playerPos.z+=dz/steps;
 }
 const movedX=playerPos.x-x,movedZ=playerPos.z-z;
 moving=Math.hypot(movedX,movedZ)>.00001;
 if(moving){
  const desired=Math.atan2(-movedX,-movedZ),angle=desired-hero.rotation.y;
  hero.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-seconds*14));
 }
}
let mapTick=0;const cameraLook=new THREE.Vector3,cameraIdeal=new THREE.Vector3;function animate(){requestAnimationFrame(animate);if(!document.hidden && window.campusIntro?.phase==='story'){clock.getDelta();drawCampusOverture();return;}leaveCampusOverture();if(document.hidden||window.campusIntro?.active||panel.open){if(typeof campusStrike!=='undefined')campusStrike.cancel();clock.getDelta();return;}const footSeconds=Math.min(clock.getDelta(),.25),elapsed=footSeconds,dt=footSeconds;time+=dt;const sprinting=keys.shift||(keys.arrowup&&performance.now()>=keys.touchRunAt);if(!panel.open&&!heroActor.ragdoll){turnAtScreenEdge(dt);if(keys.q)yaw-=dt*1.5;if(keys.r)yaw+=dt*1.5;if(driving){driveStep(elapsed);moving=false}else moveOnFoot(footSeconds,sprinting);}else{moving=false;if(driving)driving.speed=0;stopEngine()}if(!panel.open)advanceCampusJump(heroActor,footSeconds);hero.position.set(playerPos.x,groundAt(playerPos.x,playerPos.z)+jumpHeight,playerPos.z);hero.visible=!driving;if(!heroActor.ragdoll)setAction(heroActor,heroActor.jumpMotion?.name||(moving?(sprinting?'Run':'Walk'):'Idle'));for(const a of actors){const visible=a===heroActor||a===driverActor||a.group.position.distanceToSquared(hero.position)<(campusLowQuality?23*23:34*34);a.model.visible=visible;if(a!==driverActor&&!a.ragdoll&&visible&&!a.ambient)a.mixer.update(a===heroActor?footSeconds:dt);}
 if(typeof seatFeetOnGround==='function')seatFeetOnGround(dt);
 const distance = driving ? 8.2 : indoor ? Math.min(zoom, 3.6) : zoom;
 const focusY = driving ? 1.0 : 1.25;
 const groundHeight = groundAt(playerPos.x, playerPos.z);
 const sinYaw = Math.sin(yaw), cosYaw = Math.cos(yaw);
 const sinPitch = Math.sin(cameraPitch), cosPitch = Math.cos(cameraPitch);
 const room = typeof currentStorey !== 'undefined' && currentStorey ? currentStorey.room : null;
 let boom = distance;
 for (let d = .55; d < distance; d += .2) {
   const x = playerPos.x - sinYaw * d, z = playerPos.z + cosYaw * d;
   const outsideRoom = room && (Math.abs(x - room.x) > room.w - .35 || Math.abs(z - room.z) > room.d - .35);
   if (outsideRoom || colliders.some(b =>
     Math.abs(x - b.x) < b.w + .1 && Math.abs(z - b.z) < b.d + .1 &&
     (b.minY === undefined || b.minY < groundHeight + 2.7) &&
     (b.maxY === undefined || b.maxY > groundHeight + 1.8))) {
     boom = Math.max(.65, d - .25);
     break;
   }
 }
 cameraIdeal.set(playerPos.x - sinYaw * boom * cosPitch, groundHeight + focusY + boom * sinPitch + jumpHeight * .35, playerPos.z + cosYaw * boom * cosPitch);
 cameraIdeal.y = Math.max(groundHeight + .25, cameraIdeal.y);
 if (indoor) cameraIdeal.y = Math.min(cameraIdeal.y, groundHeight + 3.1);
 if(campusStoryHandoff){camera.position.copy(cameraIdeal);campusStoryHandoff=false;}
 camera.position.lerp(cameraIdeal, 1 - Math.exp(-(driving ? elapsed : dt) * 12));
 cameraLook.set(sinYaw * cosPitch, -sinPitch, -cosYaw * cosPitch).multiplyScalar(20).add(camera.position);
 camera.lookAt(cameraLook);
 if (boom < 1.4 && !driving) hero.visible = false;
 sun.position.set(playerPos.x-32,55,playerPos.z+28);sun.target.position.set(playerPos.x,0,playerPos.z);if(!panel.open)stepCampusPhysics(dt,updateTraffic);near=null;let nearest=3.1;for(let i=0;i<npcs.length;i++){const n=npcs[i],d=Math.hypot(playerPos.x-n.x,playerPos.z-n.z);if(d<nearest&&Math.abs(n.mesh.position.y-groundAt(playerPos.x,playerPos.z))<1.8&&!driving&&!n.actor.ragdoll){nearest=d;near=i}const isTarget=n===(storyTarget()||targetNpc());n.marker.position.y=3.14+Math.sin(time*2+i)*.10;n.marker.rotation.y=time;n.marker.material.color.setHex(isTarget?0xf1ce7c:n.role==='work'&&progress.done.has(n.id)?0x97c994:0xbcd4c7);n.marker.scale.setScalar(isTarget?1.3:.75);const labelDistance=camera.position.distanceTo(n.mesh.position);const shopkeeper=n.role?.startsWith('district-shop-');n.label.visible=d<(shopkeeper?9:24)&&labelDistance>3.5;const labelWidth=(shopkeeper?1.55:2.6)*Math.min(1,labelDistance/9);n.label.scale.set(labelWidth,labelWidth/4,1);if(d<4&&!n.actor.ragdoll){const desired=Math.atan2(playerPos.x-n.x,playerPos.z-n.z)+Math.PI;const delta=Math.atan2(Math.sin(desired-n.mesh.rotation.y),Math.cos(desired-n.mesh.rotation.y));n.mesh.rotation.y+=delta*(1-Math.exp(-dt*3))}}for(const l of festivalLights)l.visible=progress.ending||stormStory.step===5;for(let i=0;i<palmLeaves.length;i++)palmLeaves[i].rotation.z=Math.sin(time*.65+i)*.025;
 if(waitingParking.length)releaseParking();nearVehicle=null;let vdist=3.5;for(const c of cars){if(!c.parked||c.entered)continue;const d=Math.hypot(playerPos.x-c.mesh.position.x,playerPos.z-c.mesh.position.z);if(d<vdist&&groundAt(playerPos.x,playerPos.z)<1){vdist=d;nearVehicle=c}if(c.sign)c.sign.visible=!driving&&d<13&&camera.position.distanceTo(c.mesh.position)>4.5}const driveLabel=driving?(campusTouchDevice?'下车':'F · 下车'):nearVehicle?(campusTouchDevice?'上车驾驶':'F · 上车驾驶'):campusLoadState.carMode==='unavailable'&&!carAsset?'重试加载车辆':!cars.length?'车辆准备中':campusTouchDevice?'寻找车辆':'F · 寻找车辆';if(driveButton.textContent!==driveLabel)driveButton.textContent=driveLabel;driveButton.disabled=!driving&&!nearVehicle&&(campusLoadState.carMode!=='unavailable'||!!carAsset);$('#hint').textContent=driving?(campusTouchDevice?'到达目的地后停稳，轻点下车':'驾车探索南苑 · 到达目的地后停稳，按 F 下车'):near!==null?npcs[near].name+(campusTouchDevice?' · 轻点交谈':' · 按 E 交谈'):nearVehicle?(campusTouchDevice?'轻点上车，沿街寻找下一份作品':'F · 上车，沿街寻找下一份作品'):'追随金色标记，寻找下一段创作故事';$('#interact').textContent=driving?'先停稳下车，再与人物交谈':near===null?(campusTouchDevice?'靠近人物后轻点交谈':'靠近人物后按 E 交谈'):(campusTouchDevice?'轻点与 ':'E · 与 ')+(npcs[near].name.split(' · ')[1]||npcs[near].name)+' 交谈';$('#interact').disabled=near===null||!!driving;const t=targetNpc();$('#distance').textContent='◆ '+t.short+' · '+Math.round(Math.hypot(playerPos.x-t.x,playerPos.z-t.z))+' m';$('#district').textContent=playerPos.x>40?'东岸 · 滨海步道':playerPos.x<-32?'西街 · 文化街区':playerPos.z<-32?'北街 · 创作工作室':playerPos.z>32?'南街 · 游戏与手绘':playerPos.z<0?'艺术街 · 灵感展区':'南苑 · 创作节广场';updateExpansion(dt);showNearbyPaintings();if(++mapTick%3===0)drawMap();if(typeof campusStrike==='undefined'){renderer.render(scene,camera);return;}campusStrike.frame(elapsed);try{renderer.render(scene,camera)}finally{campusStrike.releasePose()}}
