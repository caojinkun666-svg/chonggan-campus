'use strict';

// Each space faces its access road. Keep the crossing and the gates clear.
const campusEast=Math.PI/2,campusWest=-campusEast;
const campusParkingSpaces=[
  [-51,4.46,campusEast], [-38,4.46,campusEast], [-25,4.46,campusEast], [-6,4.46,campusEast],
  [5,4.46,campusEast], [46,4.46,campusEast], [55,-4.46,campusWest],
  [-67,-34,0], [67,-30,Math.PI], [-34,-72.2,campusWest], [28,-72.2,campusEast]
 ];
const outerParkingSpaces=[[-67,12],[-67,43],[67,15],[67,38],[-64,69],[42,-72]].map(([x,z],i)=>[x,z,i%2?Math.PI:0]);
const reservedCampusParking=[...campusParkingSpaces,...outerParkingSpaces].map(([x,z,angle])=>({x,z,angle,w:1.02,d:2.25}));
const waitingParking=[];
function parkWhenClear(x,z,heading,create){
 const dx=playerPos.x-x,dz=playerPos.z-z,c=Math.cos(heading),s=Math.sin(heading);
 if(groundAt(playerPos.x,playerPos.z)<2&&Math.abs(c*dx+s*dz)<1.4&&Math.abs(-s*dx+c*dz)<2.65){
  waitingParking.push({x,z,heading,create});return;
 }
 create();
}
function releaseParking(){
 const items=waitingParking.splice(0);
 for(const {x,z,heading,create} of items)parkWhenClear(x,z,heading,create);
}
async function buildCampusParking(){
 const spaces=campusParkingSpaces;
 const trim=simple(0xb7b8aa);
 for(let i=0;i<spaces.length;i++){
  if(campusBudgetExceeded())await campusYield();
  const [x,z,angle]=spaces[i];
  parkWhenClear(x,z,angle,()=>{makeCar(carPalette[i%carPalette.length],{x,z},angle,true).sign.visible=false;});
  const paint=new THREE.Group();
  paint.position.set(x,baseLevelGround(x,z)+.012,z);
  paint.rotation.y=-angle;paint.userData.noAutoCollision=true;scene.add(paint);
  for(const side of [-1,1])for(const end of [-1,1]){
   box(.075,.008,.68,trim,side*1.22,0,end*2.42,paint,false);
   box(.55,.008,.075,trim,side*.98,0,end*2.72,paint,false);
  }

 }
}

function buildCampusCrossing() {
 const stone=materials.stone, opening=4.8, centre=14;
 for(const side of [-1,1]){
  const left=centre-opening/2,right=centre+opening/2;
  for(const [lo,hi] of [[-60,left],[right,60]])box(hi-lo,.16,2,stone,(lo+hi)/2,.24,side*7);
  // The sloped landing connects the asphalt at z=6 to the lower brick plaza at z=8.
  const geo=new THREE.PlaneGeometry(opening,2);
  geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;
  for(let k=0;k<pos.count;k++)pos.setY(k,.135-.083*side*pos.getZ(k));
  geo.computeVertexNormals();mesh(geo,stone,centre,0,side*7,scene,false);
 }
 for(let x=-55;x<56;x+=5)if(Math.abs(x-centre)>3.7)horizontalMark(2.5,.12,0xe7dab5,x,0);
 for(let i=-4;i<=4;i++)horizontalMark(4.2,.58,0xf1ecde,centre,i*1.24);
}

function streetSteerLimit(speed) {
 const slow=.69/(1+.015*speed+.001*speed*speed);
 // Keep the tight parking circle; progressively lengthen the radius on the open road.
 const blend=THREE.MathUtils.smoothstep(speed,6,17);
 return slow*(1-.42*blend);
}

function facadePlinth(group,width,depth,isWorkshop){
 // A stone plinth and a continuous sill give the solid side walls a visible base.
 const baseStone=simple(isWorkshop?0x896f5c:0xa59b8d), sill=simple(isWorkshop?0xb99d7f:0xc6bbaa);
 for(const side of [-1,1]){
  box(.13,.34,depth,baseStone,side*(width/2+.17),.37,0,group);
  box(.16,.09,depth,sill,side*(width/2+.18),.58,0,group);
 }
 if(isWorkshop){
  const wing=(width-3.34)/2;
  for(const side of [-1,1])box(wing,.34,.14,baseStone,side*(1.67+wing/2),.37,-depth/2-.17,group);
 }else box(width,.34,.14,baseStone,0,.37,-depth/2-.17,group);

}

