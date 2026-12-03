'use strict';

// Each space faces its access road. Keep the crossing and the gates clear.
async function buildCampusParking() {
 const east=Math.PI/2, west=-east;
 const spaces=[
  [-51,4.46,east], [-38,4.46,east], [-25,4.46,east], [-6,4.46,east],
  [5,4.46,east], [46,4.46,east], [55,-4.46,west],
  [-67,-34,0], [67,-30,Math.PI], [-34,-72.2,west], [28,-72.2,east]
 ];
 const trim=simple(0xb7b8aa);
 for(let i=0;i<spaces.length;i++){
  if(campusBudgetExceeded())await campusYield();
  const [x,z,angle]=spaces[i];
  const car=makeCar(carPalette[i%carPalette.length],{x,z},angle,true);
  const paint=new THREE.Group();
  paint.position.set(x,baseLevelGround(x,z)+.012,z);
  paint.rotation.y=-angle;paint.userData.noAutoCollision=true;scene.add(paint);
  for(const side of [-1,1])for(const end of [-1,1]){
   box(.075,.008,.68,trim,side*1.22,0,end*2.42,paint,false);
   box(.55,.008,.075,trim,side*.98,0,end*2.72,paint,false);
  }
  car.sign.visible=false;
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

