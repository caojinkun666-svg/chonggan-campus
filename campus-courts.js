'use strict';

// Paint lines and colored zones into one physical surface so they remain legible at a distance.
function campusCourtFloor(tennis, group) {
 const width=tennis?18:15, depth=tennis?32:24, canvas=document.createElement('canvas');
 const px=40;canvas.width=width*px;canvas.height=depth*px;
 const ctx=canvas.getContext('2d');ctx.scale(px,px);ctx.translate(width/2,depth/2);
 const rect=(x,z,w,d,color)=>{ctx.fillStyle=color;ctx.fillRect(x,z,w,d);};
 const line=(x,z,u,v)=>{ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(u,v);ctx.stroke();};
 const arc=(x,z,r,a,b)=>{ctx.beginPath();ctx.arc(x,z,r,a,b);ctx.stroke();};
 ctx.lineWidth=.075;ctx.strokeStyle='#fff3db';ctx.lineJoin='round';
 rect(-width/2,-depth/2,width,depth,tennis?'#476e65':'#36635e');
 if(tennis){
  rect(-5.485,-11.885,10.97,23.77,'#517d96');rect(-4.115,-6.4,8.23,12.8,'#6893a4');
  ctx.strokeRect(-5.485,-11.885,10.97,23.77);
  for(const x of [-4.115,4.115])line(x,-11.885,x,11.885);
  for(const z of [-6.4,6.4])line(-4.115,z,4.115,z);
  line(0,-6.4,0,6.4);for(const side of [-1,1])line(0,11.885*side,0,11.5*side);
 }else{
  rect(-6,-10,12,20,'#bb7658');
  for(const side of [-1,1]){
   ctx.save();ctx.scale(1,side);rect(-2.05,5.65,4.1,4.35,'#925c4c');
   ctx.strokeRect(-2.05,5.65,4.1,4.35);
   arc(0,5.65,1.55,Math.PI,2*Math.PI);
   ctx.setLineDash([.23,.19]);arc(0,5.65,1.55,0,Math.PI);ctx.setLineDash([]);
   line(-5.15,10,-5.15,9.25);arc(0,9.25,5.15,Math.PI,2*Math.PI);line(5.15,9.25,5.15,10);
   arc(0,9.15,.92,Math.PI,2*Math.PI);ctx.restore();
  }
  ctx.strokeRect(-6,-10,12,20);line(-6,0,6,0);arc(0,0,1.49,0,Math.PI*2);
 }
 // Fine aggregate is baked once; a deterministic grain avoids a shimmering screen-space effect.
 ctx.resetTransform();let seed=514;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 ctx.fillStyle='rgba(255,246,218,.065)';
 for(let i=0;i<16000;i++)ctx.fillRect(rand()*canvas.width,rand()*canvas.height,1.4,1.4);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
 const mat=new THREE.MeshStandardMaterial({map:texture,roughness:.91});
 box(width,.18,depth,simple(0x53675e),0,.14,0,group,false);
 plane(width,depth,mat,0,tennis?.245:.24,0,-Math.PI/2,group);
}
function courtGroup(name,x,z){
 const group=new THREE.Group();group.name=name;group.userData.noAutoCollision=true;
 group.position.set(x,0,z);scene.add(group);return group;
}
function courtLines(parent,points,color){
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 const object=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color}));parent.add(object);return object;
}
function buildBasketCourt(){
 const group=courtGroup('南苑 · 篮球场',-29,-23);campusCourtFloor(false,group);
 const frame=simple(0x254948,.6,.25),white=simple(0xf3e4cd),orange=simple(0xd86434);
 const glass=new THREE.MeshStandardMaterial({color:0xc4e2df,opacity:.35,transparent:true,roughness:.28,depthWrite:false});
 for(const side of [-1,1]){
  const mount=side*11.25,board=side*9.94,rim=side*9.62;
  box(.65,.12,.76,frame,0,.30,mount,group);box(.18,3.13,.18,frame,0,1.85,mount,group);
  box(.37,1.55,.4,simple(0x39756d),0,1.05,mount,group);
  box(.14,.13,1.35,frame,0,3.39,(mount+board)/2,group);
  const brace=box(.095,.1,1.5,frame,0,3.08,(mount+board)/2,group);brace.rotation.x=side*.44;
  wallCollider(-29,-23+mount,.65,.76,'篮架护垫',.23,3.45);
  box(1.82,1.07,.055,glass,0,3.61,board,group,false);
  for(const y of [3.075,4.145])box(1.88,.047,.073,frame,0,y,board,group);
  for(const x of [-.91,.91])box(.05,1.09,.075,frame,x,3.61,board,group);
  for(const y of [3.30,3.70])box(.58,.032,.016,white,0,y,board-side*.038,group);
  for(const x of [-.275,.275])box(.032,.4,.016,white,x,3.50,board-side*.038,group);
  const ring=mesh(new THREE.TorusGeometry(.234,.025,8,32),orange,0,3.29,rim,group);
  ring.rotation.x=Math.PI/2;box(.13,.06,.13,orange,0,3.28,board-side*.1,group);
  const points=[];
  for(let k=0;k<14;k++)for(let band=0;band<4;band++)for(const swing of [-1,1]){
   const a=(k+(band%2)*.5)*Math.PI/7,b=a+swing*Math.PI/14;
   points.push(Math.cos(a)*(.232-band*.023),3.285-band*.095,rim+Math.sin(a)*(.232-band*.023),
               Math.cos(b)*(.232-(band+1)*.023),3.285-(band+1)*.095,rim+Math.sin(b)*(.232-(band+1)*.023));
  }
  courtLines(group,points,0xe9e6d5);
 }
}
function courtMeshMaterial(diagonal){
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
 g.strokeStyle=diagonal?'#465853':'#303e43';g.lineWidth=diagonal?3.6:4;
 g.beginPath();
 if(diagonal){g.moveTo(-32,32);g.lineTo(32,-32);g.moveTo(0,64);g.lineTo(64,0);g.moveTo(32,96);g.lineTo(96,32);g.moveTo(0,0);g.lineTo(64,64);}
 else {g.moveTo(0,0);g.lineTo(64,0);g.moveTo(0,0);g.lineTo(0,64);}
 g.stroke();const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;
 return new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true,depthWrite:false});
}
function buildTennisCourt(){
 const group=courtGroup('南苑 · 网球场',-32,-53);campusCourtFloor(true,group);
 const iron=simple(0x304d4a,.55,.25),chain=courtMeshMaterial(true),net=courtMeshMaterial(false);
 function fence(x,z,length,alongZ){
  const geo=new THREE.PlaneGeometry(length,2.35),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*length*4.7,uv.getY(i)*11);
  const edge=mesh(geo,chain,x,1.46,z,group,false);if(alongZ)edge.rotation.y=Math.PI/2;
  const count=Math.ceil(length/3.9);
  for(let i=0;i<=count;i++){const shift=length*(i/count-.5);cyl(.038,.045,2.52,iron,x+(alongZ?0:shift),1.49,z+(alongZ?shift:0),group);}
  box(alongZ?.055:length,.055,alongZ?length:.055,iron,x,2.66,z,group);
  wallCollider(-32+x,-53+z,alongZ?.1:length,alongZ?length:.1,'网球场围网',.23,2.5);
 }
 for(const side of [-1,1]){
  // The lower facade of E building abuts the east runoff.
  const boundary=side>0?8.04:8.91;
  fence(side*boundary,0,31.6,true);
  // Both baselines have a gate so crossing between the two halves remains possible.
  for(const end of [-1,1])fence(side*(boundary+1.57)/2,end*15.81,boundary-1.57,false);
 }
 const geo=new THREE.PlaneGeometry(12,1,20,1),p=geo.attributes.position,uv=geo.attributes.uv;
 const crest=x=>1.16+.15*(x/6)**2;
 for(let i=0;i<p.count;i++){const x=p.getX(i),top=p.getY(i)>0;p.setY(i,top?crest(x):.28);uv.setXY(i,uv.getX(i)*80,uv.getY(i)*15);}
 mesh(geo,net,0,0,0,group,false);
 const tapeGeometry=geo.clone(),v=tapeGeometry.attributes.position;
 for(let i=0;i<v.count;i++)v.setY(i,crest(v.getX(i))-(p.getY(i)<.3?.055:0));
 mesh(tapeGeometry,new THREE.MeshStandardMaterial({color:0xf6f1df,side:THREE.DoubleSide}),0,0,.003,group,false);
 for(const x of [-6,6])cyl(.055,.065,1.18,iron,x,.82,0,group);
 wallCollider(-32,-53,12,.085,'网球中网',.245,1.04);
}
function makeCampusRacket(a){
 // Keep the racket in a meter-scale group. The rig's hand includes the artist's import scale.
 const r=new THREE.Group();r.name='网球拍';r.userData.dynamicCabin=true;r.userData.noAutoCollision=true;
 scene.add(r);r.visible=false;
 const rim=mesh(new THREE.TorusGeometry(.126,.013,7,36),simple(0xd17c4f),0,.43,0,r);
 rim.scale.y=1.36;cyl(.017,.019,.22,simple(0x334548),0,.105,0,r);
 const wires=[];
 for(const s of [-1,1]){wires.push(0,.20,0,s*.083,.30,0);}
 for(let j=-4;j<=4;j++){
  const f=j/5,q=Math.sqrt(1-f*f);
  wires.push(f*.121,.43-q*.159,0,f*.121,.43+q*.159,0,-q*.121,.43+f*.159,0,q*.121,.43+f*.159,0);
 }
 courtLines(r,wires,0x838e85);a.racket=r;
}

// The drill and rally each own their performers and prop. Hand poses are sampled before the ball.
const courtTeams={basket:[],tennis:[]};
const courtStations=[[-32.3,-22.8],[-27,-18.1],[-25.9,-26.1],[-29.9,-30.7]];
const courtUp=new THREE.Vector3(0,1,0);
function courtPoint(a,x,y,z){return a.group.localToWorld(new THREE.Vector3(x,y,z));}
function courtHand(a,side){return a.lifeBones.get(side+'Hand').b.getWorldPosition(new THREE.Vector3());}
function plantCourtActor(a,t,stride,crouch,twist){
 const bones=a.lifeBones;
 if(!a.courtRest){
  a.group.updateWorldMatrix(true,true);const sole=actorSoleHeight(a);
  a.courtRest=['LeftFoot','RightFoot'].map(n=>bones.get(n).b.getWorldPosition(new THREE.Vector3()).y-(Number.isFinite(sole)?sole:a.group.position.y));
 }
 // Small alternating weight transfers at the ankles, knee flexion and a counter-rotation of the shoulders.
 const step=Math.sin(t)*stride;
 for(const [side,sg] of [['Left',-1],['Right',1]]){
  poseBone(a,side+'UpLeg',-.19-crouch*.27+sg*step,sg*(.065+stride*.11));
  poseBone(a,side+'Leg',.25+crouch*.45-sg*step*.73);
  poseBone(a,side+'Foot',-.06-crouch*.17-sg*step*.27);
  poseBone(a,side+'Arm',-.16);poseBone(a,side+'ForeArm',-.45);
 }
 const spine=bones.get('Spine')||bones.get('Spine1');if(spine){spine.b.quaternion.copy(spine.q);spine.b.rotateX(-.085-crouch*.08);spine.b.rotateY(twist);}
 a.group.updateWorldMatrix(true,true);
 let min=Infinity;['LeftFoot','RightFoot'].forEach((name,i)=>{min=Math.min(min,bones.get(name).b.getWorldPosition(new THREE.Vector3()).y-a.courtRest[i]);});
 a.group.position.y+=a.lifeSpec.y-min;a.group.updateWorldMatrix(true,true);
}
function courtEase(x){x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x);}
function courtArc(out,from,to,q,height){
 out.lerpVectors(from,to,q);out.y+=4*q*(1-q)*height;return out;
}
function actBasket(t,players){
 const beat=3.6,turn=Math.floor(t/beat),owner=turn%4,next=(owner+1)%4,phase=t-turn*beat;
 const shot=owner===2,release=2.65,receive=phase/beat,palm=[];
 for(const [i,a] of players.entries()){
  const active=i===owner,receiver=i===next,station=courtStations[i];
  const sideTravel=.55*Math.sin(t*1.0+i*1.7),stride=.11+.17*Math.abs(Math.cos(t+i*1.7));
  a.group.position.set(station[0]+sideTravel,a.lifeSpec.y,station[1]+.32*Math.sin(.95*t+i));
  // Rotate toward the ball then open toward the next receiver.
  const target=courtStations[active?(shot?3:next):owner];
  let targetX=shot&&active?-29:target[0],targetZ=shot&&active?-32.62:target[1];
  const heading=Math.atan2(a.group.position.x-targetX,a.group.position.z-targetZ);
  const delta=Math.atan2(Math.sin(heading-a.group.rotation.y),Math.cos(heading-a.group.rotation.y));
  const since=t-a.courtYawTime;
  a.group.rotation.y+=delta*(since>=0&&since<.4 ? 1-Math.exp(-since*10) : 1);
  a.courtYawTime=t;
  const lift=courtEase((phase-1.97)/.68),osc=(1+Math.cos(phase*Math.PI*3))*.5;
  plantCourtActor(a,t*4+i,stride,.28+(active?(1-osc)*.48:.21*Math.sin(t*2+i)),active ? .16*Math.sin(phase*3) : .08);
  // Push off just before release; the next player rises to collect the rebound.
  const jump=shot&&(active||receiver)?THREE.MathUtils.clamp((phase-(active?2.40:3.24))/(active ? .57 : .36),0,1):0;
  a.group.position.y+=4*jump*(1-jump)*(active ? .21 : .13);
  let h=1.05,z=-.31;
  if(active){h=THREE.MathUtils.lerp(.93+.27*osc,shot?1.77:1.3,lift);z=-.29-.21*lift;}
  if(receiver){h=1.04+.19*courtEase((receive-.62)/.34);z=-.33-.12*courtEase((receive-.62)/.34);}
  // Attacking hands meet the incoming ball at chest height before the first push.
  if(active&&phase<.28){const u=courtEase(phase/.28);h=THREE.MathUtils.lerp(1.23,h,u);z=THREE.MathUtils.lerp(-.45,z,u);}
  reachHand(a,'Right',courtPoint(a,.31,h,z));
  reachHand(a,'Left',courtPoint(a,active&&lift>.5?-.15:-.32,active?1.02+lift*(shot?.48:.2):1.14,active?-.30:-.36));
  palm[i]=courtHand(a,'Right');palm[i].y-=.098;
 }
 const start=palm[owner],end=palm[next],ball=basketBall.position;
 if(phase<2){
  // Three pushes; the top of each bounce meets the dribbler's moving palm.
  const s=(phase*1.5)%1,height=1-(2*Math.min(s,1-s))**2;
  ball.copy(start);ball.y=.36+(start.y-.36)*height;
 }else if(phase<=release)ball.copy(start);
 else {
  const u=(phase-release)/(beat-release);
  if(shot){
   const rim=new THREE.Vector3(-29,3.31,-32.62);
   if(u<.62)courtArc(ball,start,rim,u/.62,1.08);
   else courtArc(ball,rim,end,(u-.62)/.38,.06);
  }else courtArc(ball,start,end,u,.39);
 }
 basketBall.rotation.set(t*3.7,0,t*1.5);
}
const rallyDuration=2.04;
function actTennis(t,players){
 const duration=rallyDuration,segment=Math.floor(t/duration),sender=segment%2,q=(t/duration)%1;
 const sweet=[];
 for(const [i,a] of players.entries()){
  const side=i?1:-1,elapsed=((t/duration-i)%2+2)%2;
  const offset=elapsed<1?elapsed:elapsed-2; // Signed phase around this player's impact.
  const prep=courtEase((offset+.53)/.35)*(1-courtEase((offset+.12)/.13));
  const follow=courtEase((offset+.10)/.16)*(1-courtEase((offset-.12)/.34));
  const lane=Math.sin(t*Math.PI/(duration*2)-i*1.6);
  a.group.position.set(-32+lane*2,a.lifeSpec.y,-53+side*(10.45+.21*Math.cos(t*2.25+i)));
  const otherX=-32+2*Math.sin(t*Math.PI/(duration*2)-(1-i)*1.6);
  a.group.rotation.y=Math.atan2(a.group.position.x-otherX,a.group.position.z-(-53-side*10.45));
  plantCourtActor(a,t*6.4+i,.17+.12*Math.abs(Math.cos(t*1.4+i)),.6-follow*.33,prep*.40-follow*.50);
  const handTarget=courtPoint(a,.33+.13*prep-.38*follow,1.0-.14*prep+.28*follow,-.26+.41*prep-.21*follow);
  reachHand(a,'Right',handTarget);reachHand(a,'Left',courtPoint(a,-.30-.12*prep,1.13+.13*prep,-.32+.18*follow));
  const hand=courtHand(a,'Right'),direction=new THREE.Vector3(.87+.12*prep-.65*follow,.25-.58*prep+.51*follow,.72*prep-.7*follow-.26).normalize().applyQuaternion(a.group.quaternion);
  a.racket.position.copy(hand);a.racket.quaternion.setFromUnitVectors(courtUp,direction);
  a.racket.rotateY(a.group.rotation.y+.28+follow*.5);
  const wrist=a.lifeBones.get('RightHand').b;
  a.racketGrip??=new THREE.Quaternion();
  wrist.getWorldQuaternion(a.racketGrip).invert().multiply(a.racket.quaternion);
  sweet[i]=a.racket.position.clone().addScaledVector(direction,.43);
 }
 // A single shallow bounce in the receiving half follows each return.
 const start=sweet[sender],end=sweet[1-sender],bounce=new THREE.Vector3().lerpVectors(start,end,.74);
 bounce.y=.279;
 if(q<.73)courtArc(tennisBall.position,start,bounce,q/.73,1.77);
 else courtArc(tennisBall.position,bounce,end,(q-.73)/.27,.31);
}
function updateTennisRally(t,team,interrupted){
 if(interrupted||team.breakPoint){
  let pause=team.breakPoint;
  if(!pause){
   const rallyTime=t-(team.startTime||0);
   pause=team.breakPoint={since:t,drop:tennisBall.position.clone(),serve:Math.max(0,Math.round(rallyTime/rallyDuration))*rallyDuration};
  }
  for(const a of team){
   const wrist=a.lifeBones.get('RightHand').b;
   wrist.getWorldPosition(a.racket.position);
   if(a.racketGrip)wrist.getWorldQuaternion(a.racket.quaternion).multiply(a.racketGrip);
  }
  const age=Math.max(0,t-pause.since);
  tennisBall.position.copy(pause.drop);
  tennisBall.position.y=Math.max(.279,pause.drop.y-4.9*age*age);
  if(interrupted){delete pause.collect;return;}
  if(tennisBall.position.y>.280)return;
  pause.collect??=t;
  const q=courtEase((t-pause.collect)/.72);
  actTennis(pause.serve,team);
  const handoff=tennisBall.position.clone();
  tennisBall.position.copy(pause.drop);tennisBall.position.y=.279;
  tennisBall.position.lerp(handoff,q);
  if(q>=1){team.startTime=t-pause.serve;team.breakPoint=null;}
  return;
 }
 actTennis(t-(team.startTime||0),team);
}
function updateCampusCourts(t,floor,observer=playerPos){
 for(const kind of ['basket','tennis']){
  const isBasket=kind==='basket',team=courtTeams[kind],ball=isBasket?basketBall:tennisBall;
  if(!ball||!team.length)continue;
  const playing=Math.abs(floor-.24)<1&&Math.hypot(observer.x+(isBasket?29:32),observer.z+(isBasket?23:53))<(campusTouchDevice?30:34);
  const interrupted=team.some(a=>a.ragdoll);
  for(const a of team){a.model.visible=playing||!!a.ragdoll;a.bubble.visible=false;if(a.racket)a.racket.visible=playing;}
  ball.visible=playing&&(!isBasket||!interrupted);
  if(!ball.visible||t<team.lastTick){team.lastTick=undefined;team.breakPoint=null;team.startTime=0;}
  if(!ball.visible)continue;
  if(t>=team.lastTick&&t-team.lastTick<1/(campusTouchDevice?24:36))continue;
  team.lastTick=t;
  if(isBasket)actBasket(t,team);else updateTennisRally(t,team,interrupted);
 }
}


