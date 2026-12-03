'use strict';
const interiorFloorFit=[],cinemaRestSeats=[];
// Analytic two-bone reach with an explicit elbow pole keeps the joint on a natural side.
reachHand=function(a,side,target,elbowHeight=1.05){const arm=a.model.getObjectByName(side+'Arm'),fore=a.model.getObjectByName(side+'ForeArm'),hand=a.model.getObjectByName(side+'Hand');if(!arm||!fore||!hand)return;a.group.updateMatrixWorld(true);const A=arm.getWorldPosition(new THREE.Vector3),B=fore.getWorldPosition(new THREE.Vector3),C=hand.getWorldPosition(new THREE.Vector3),l1=A.distanceTo(B),l2=B.distanceTo(C),direction=target.clone().sub(A);let d=direction.length();if(d<.001||l1<.001||l2<.001)return;direction.normalize();d=THREE.MathUtils.clamp(d,Math.abs(l1-l2)+.015,l1+l2-.015);const end=A.clone().addScaledVector(direction,d),pole=a.group.localToWorld(new THREE.Vector3(side==='Right'?.55:-.55,elbowHeight,.03)).sub(A),perp=pole.addScaledVector(direction,-pole.dot(direction)).normalize(),along=(l1*l1+d*d-l2*l2)/(2*d),bend=Math.sqrt(Math.max(0,l1*l1-along*along)),elbow=A.clone().addScaledVector(direction,along).addScaledVector(perp,bend);aimJoint(arm,fore,elbow);aimJoint(fore,hand,end);a.group.updateMatrixWorld(true);};
const naturalLife=animateLifeActor;
animateLifeActor=function(a,t){
 naturalLife(a,t);
 const s=a.lifeSpec;
 if(s.type==='basket'||s.type==='tennis')return;
 if(s.type==='study'){
  // Writing hand moves across the desk; the other holds the page at the near edge.
  for(const side of ['Left','Right']){
   const writing=side==='Right',phase=t*2.4+s.x;
   const target=a.group.localToWorld(new THREE.Vector3(writing?.19+.032*Math.sin(phase):-.20,0,writing?-.55+.019*Math.sin(phase*1.9):-.53));
   target.y=s.y+(writing?.87:.865);
   reachHand(a,side,target);
  }
  return;
 }
 // Alternate a brief waist-height gesture with several seconds at rest.
 const cycle=(t+Math.abs(s.x*.49+s.z*.37))%(s.type==='explain'?4.2:6.6);
 if(cycle>=2.4)return;
 const amount=Math.sin(Math.PI*cycle/2.4)**2;
 const side=s.type==='buy'?'Left':'Right',sign=side==='Right'?1:-1;
 const wrist=a.lifeBones.get(side+'Hand').b.getWorldPosition(new THREE.Vector3());
 const hip=a.lifeBones.get('Hips').b.getWorldPosition(new THREE.Vector3());
 const local=a.group.worldToLocal(hip);
 const reach=s.type==='explain'?.31:s.type==='sell'?.27:.20;
 const target=a.group.localToWorld(local.add(new THREE.Vector3(sign*.235,s.type==='explain'?.16:.07,-reach)));
 reachHand(a,side,wrist.lerp(target,amount));
};
const naturalSeated=seatedBones;seatedBones=function(a,pose){naturalSeated(a,pose);for(const p of pose)if(/^(Left|Right)(Arm|ForeArm)$/.test(p.b.name))p.b.quaternion.copy(p.q);a.group.updateMatrixWorld(true);const hip=a.model.getObjectByName('Hips');if(!hip)return;const origin=a.group.worldToLocal(hip.getWorldPosition(new THREE.Vector3));for(const side of ['Left','Right'])reachHand(a,side,a.group.localToWorld(origin.clone().add(new THREE.Vector3(side==='Right'?.23:-.23,.10,-.33))));};
const fittedStreet=makeStreet;makeStreet=async function(){await campusYield();await fittedStreet();const floors=new Map;function floorMat(kind,w,d){const key=kind+':'+w+':'+d;if(floors.has(key))return floors.get(key);const tex=new THREE.TextureLoader().load('floor-'+kind+'.webp');tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(w/2.5,d/2.5);tex.anisotropy=4;const m=new THREE.MeshStandardMaterial({map:tex,roughness:kind==='cinema'?.98:.84,side:THREE.DoubleSide});floors.set(key,m);return m;}
 for(const r of interiors){if(campusBudgetExceeded())await campusYield();const kind=r.name.includes('影院')?'cinema':r.name.includes('美术馆')||r.name.includes('画廊')||r.name.includes('艺术展')?'limestone':r.group.userData.shopName?'terrazzo':'oak',l=lifts.find(l=>l.room.group===r.group),levels=l?l.levels:[.2],mat=floorMat(kind,r.w*2,r.d*2);for(const o of r.group.children){if(campusBudgetExceeded())await campusYield();if(o.userData.floorDeck&&levels.some(y=>Math.abs(o.position.y-y)<.03))o.material=mat;else if(o.geometry?.type==='BoxGeometry'&&o.position.y<.21&&o.position.y>.05&&o.geometry.parameters.height<.25&&o.geometry.parameters.width>r.w*1.8&&o.geometry.parameters.depth>r.d*1.8)o.material=mat;}interiorFloorFit.push({room:r.name,kind,levels:levels.length});}
 const r=interiors.find(r=>r.name.includes('短剧影院'));if(r)for(let row=0;row<3;row++){if(campusBudgetExceeded())await campusYield();for(const side of [-1,1]){if(campusBudgetExceeded())await campusYield();for(let col=0;col<3;col++){if(campusBudgetExceeded())await campusYield();const x=r.x+side*(1.5+col*1.25),z=r.z-1+row*1.8,sign=new THREE.Object3D;const seat={x,z,sitX:x,sitZ:z-.14,seatY:.73,heading:0,kind:3,title:'影院观影座椅',sign,cinema:true,room:r,exits:[[0,-.9],[0,.9],[-side*1.25,-.9],[-side*1.25,.9]]};campusSeats.push(seat);cinemaRestSeats.push(seat);}}}
};
const cinemaRestUpdate=updateExpansion;updateExpansion=function(dt){cinemaRestUpdate(dt);if(sitting?.cinema)return;const floor=groundAt(playerPos.x,playerPos.z);let seat=null,best=1.4;if(floor<1&&!driving)for(const s of cinemaRestSeats){if(Math.abs(playerPos.x-s.room.x)>s.room.w||Math.abs(playerPos.z-s.room.z)>s.room.d)continue;const d=Math.hypot(playerPos.x-s.x,playerPos.z-s.z);if(d<best){best=d;seat=s;}}if(nearSeat?.cinema)nearSeat=null;if(seat){nearSeat=seat;$('#hint').textContent='E · 坐下观影 / 起身';$('#interact').textContent='E · 坐下观影';$('#interact').disabled=false;}};
const cinemaInteract=interact;interact=function(){if(sitting?.cinema)return standFromSeat();if(nearSeat?.cinema&&!panel.open)return sitOnSeat(nearSeat);cinemaInteract();};$('#interact').onclick=interact;
