'use strict';

// The same eight pieces of each generated moulding fit a portrait, a poster or a wide cinema screen.
window.campusFrames = (() => {
 const pending = [];
 const signs = new Map();
 const finishes = new Map();
 const enamel=new Image(),aurora=new Image();
 enamel.onload=enamel.onerror=aurora.onload=aurora.onerror=refreshSigns;
 aurora.src='campus-reverie.webp';
 enamel.src='campus-enamel-192.png';
 function finish(name) {
  if (finishes.has(name)) return finishes.get(name);
  const slice = name === 'prism' ? 34 : 57;
  const image = new Image(), canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=544;
  const ctx=canvas.getContext('2d'),cool=name==='prism';
  ctx.fillStyle=cool?'#5d797b':'#8d6b43';ctx.fillRect(0,0,768,544);
  const grain=ctx.createLinearGradient(0,512,0,544);
  grain.addColorStop(0,cool?'#31484c':'#553b2b');
  grain.addColorStop(.48,cool?'#719191':'#b28b61');
  grain.addColorStop(1,cool?'#45595d':'#765237');ctx.fillStyle=grain;ctx.fillRect(0,512,768,32);
  for(let i=0;i<40;i++){ctx.fillStyle=i%3?'#fff1':'#2112';ctx.fillRect(i*19,512+(i*13)%28,11+(i*17)%37,1);}
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({map,roughness:cool?.48:.69,metalness:cool?.28:.12,vertexColors:true});
  const palette = {slice,image,material};
  finishes.set(name, palette);
  image.onload = () => {
   ctx.drawImage(image,0,0,768,512);map.needsUpdate = true;
  };

  image.src = 'frame-' + name + '.webp';
  return palette;
 }
 function decorateSign(texture) {
  const image=enamel, slice=21;
  if (!image.naturalWidth) return;
  const canvas = texture.image, ctx = canvas.getContext('2d');
  const rail = Math.max(2, Math.round(canvas.height * .075));
  const sx = [0,slice,image.width-slice,image.width], sy = [0,slice,image.height-slice,image.height];
  const dx = [0,rail,canvas.width-rail,canvas.width], dy = [0,rail,canvas.height-rail,canvas.height];
  for (let row=0; row<3; row++) for (let col=0; col<3; col++) {
   if (row===1 && col===1) continue;
   ctx.drawImage(image,sx[col],sy[row],sx[col+1]-sx[col],sy[row+1]-sy[row],
    dx[col],dy[row],dx[col+1]-dx[col],dy[row+1]-dy[row]);
  }
  texture.needsUpdate = true;
 }
 function refreshSigns() {
  if(!enamel.complete||!aurora.complete)return;
  let count = 0;
  for (const [texture,ink] of signs) {
   signs.delete(texture);drawSign(texture,ink.text,ink.base,ink.color);
   if (++count === 12) break;
  }
  if (signs.size) requestAnimationFrame(refreshSigns);
 }
 function mount(anchor, width, height, name, offset=.012, rail=Math.min(.092,Math.min(width,height)*.061)) {
  pending.push({anchor,width,height,name,offset,rail});
 }
 // Place the back of the moulding against the finished wall, including room linings and both faces of an exhibit partition.
 function seatOnWall(anchor,width,height) {
  const parent=anchor.parent;
  if(!parent||parent===scene||Math.abs(anchor.rotation.x)>.005)return;
  const dx=Math.sin(anchor.rotation.y),dz=Math.cos(anchor.rotation.y);
  const alongX=Math.abs(dx)>.999;
  if(!alongX&&Math.abs(dz)<.999)return;
  const axis=alongX?'x':'z',span=alongX?'z':'x',sign=Math.sign(alongX?dx:dz);
  let nearest=null;
  for(const o of parent.children){
   if(o===anchor||o.geometry?.type!=='BoxGeometry'||o.rotation.y||o.rotation.x||o.rotation.z)continue;
   const p=o.geometry.parameters,thickness=alongX?p.width:p.depth,length=alongX?p.depth:p.width;
   if(thickness>.9||p.height<height*.87||length<width*.92)continue;
   if(Math.abs(o.position[span]-anchor.position[span])>(length-width*.9)/2+.03||
      Math.abs(o.position.y-anchor.position.y)>(p.height-height*.86)/2+.04)continue;
   const surface=o.position[axis]+sign*thickness/2;
   const gap=(anchor.position[axis]-surface)*sign;
   if(gap<-.035||gap>.48||(nearest&&gap>=nearest.gap))continue;
   nearest={gap,surface};
  }
  if(nearest)anchor.position[axis]=nearest.surface+sign*.036;
 }
 let signPlate;
 function paintSign(canvas,base){
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  g.fillStyle=base;g.fillRect(0,0,w,h);
  if(!signPlate&&aurora.naturalWidth){
   signPlate=document.createElement('canvas');signPlate.width=640;signPlate.height=160;
   const plate=signPlate.getContext('2d'),cropHeight=aurora.naturalWidth/4;
   plate.drawImage(aurora,0,(aurora.naturalHeight-cropHeight)*.74,aurora.naturalWidth,cropHeight,0,0,640,160);
   const glaze=plate.createLinearGradient(0,0,640,0);
   glaze.addColorStop(0,'#14274d55');glaze.addColorStop(.28,'#111b37a8');
   glaze.addColorStop(.7,'#17233c9e');glaze.addColorStop(1,'#24274652');
   plate.fillStyle=glaze;plate.fillRect(0,0,640,160);
  }
  if(signPlate)g.drawImage(signPlate,0,0,w,h);
 }
 function drawSign(texture,text,base,color){
  const canvas=texture.image,g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  paintSign(canvas,base);
  g.save();g.strokeStyle='#bad0df';g.strokeRect(3,3,w-6,h-6);
  g.font='600 '+(text.length>10?48:64)+'px Microsoft YaHei,sans-serif';
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
  g.shadowColor='#0a1532';g.shadowBlur=3;g.shadowOffsetY=1;
  g.fillText(text,w/2,h/2,w*.91);g.restore();
  if(enamel.naturalWidth)decorateSign(texture);
  texture.needsUpdate=true;
  if(!aurora.complete||!enamel.complete)signs.set(texture,{text,base,color});
 }
 // The front print keeps its original UVs. Back, reveals and bevels share a solid finish strip in the same atlas and draw call.
 function addMoulding(batch,anchor,width,height,offset,rail,slice,point){
  const halfW=width/2,halfH=height/2,crest=offset+rail*.37;
  const contour=(out,z)=>[[-halfW-out,-halfH-out,z],[halfW+out,-halfH-out,z],[halfW+out,halfH+out,z],[-halfW-out,halfH+out,z]];
  const back=contour(rail*.95,-.036),edge=contour(rail,offset),outer=contour(rail*.82,crest),inner=contour(rail*.19,crest);
  const throat=contour(0,offset-.007),swatch=[[0,.012],[1,.012],[1,.048],[0,.048]];
  function quad(verts,uv,shade){
   const first=batch.positions.length/3;
   for(let j=0;j<4;j++){
    point.fromArray(verts[j]).applyMatrix4(anchor.matrixWorld);
    batch.positions.push(point.x,point.y,point.z);batch.uv.push(...uv[j]);batch.color.push(shade,shade,shade);
   }
   batch.indices.push(first,first+1,first+2,first,first+2,first+3);
  }
  function band(a,b,shade){
   for(let i=0;i<4;i++){const k=(i+1)%4;quad([a[i],a[k],b[k],b[i]],swatch,shade);}
  }
  quad([back[3],back[2],back[1],back[0]],swatch,.46);
  band(back,edge,.68);band(edge,outer,.9);band(inner,throat,.82);
  const x=[outer[0][0],inner[0][0],inner[1][0],outer[1][0]],y=[outer[0][1],inner[0][1],inner[2][1],outer[2][1]];
  const us=[0,slice/768,1-slice/768,1],vs=[32,32+slice,544-slice,544].map(v=>v/544);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   if(i===1&&j===1)continue;
   quad([[x[i],y[j],crest],[x[i+1],y[j],crest],[x[i+1],y[j+1],crest],[x[i],y[j+1],crest]],
    [[us[i],vs[j]],[us[i+1],vs[j]],[us[i+1],vs[j+1]],[us[i],vs[j+1]]],1);
  }
 }
 async function build() {
  const cells = new Map(), point = new THREE.Vector3();
  for (const {anchor,width,height,name,offset,rail} of pending) {
   if (campusBudgetExceeded()) await campusYield();
   let root=anchor;
   while (root.parent) root=root.parent;
   if (root!==scene) continue;
   if(anchor.isMesh)seatOnWall(anchor,width,height);
   anchor.updateWorldMatrix(true,false);
   point.setFromMatrixPosition(anchor.matrixWorld);
   const cell=Math.floor(point.x/20)+','+Math.floor(point.z/20)+','+name;
   if (!cells.has(cell)) cells.set(cell,{name,positions:[],uv:[],color:[],indices:[],count:0});
   const batch=cells.get(cell);
   addMoulding(batch,anchor,width,height,offset,rail,finish(name).slice,point);
   batch.count++;
  }
  for (const batch of cells.values()) {
   if (campusBudgetExceeded()) await campusYield();
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(batch.uv,2));
   geometry.setAttribute('color',new THREE.Float32BufferAttribute(batch.color,3));
   geometry.setIndex(batch.indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
   const trim=new THREE.Mesh(geometry,finish(batch.name).material);
   trim.name='Exhibit frames · '+batch.name; trim.userData.frameCount=batch.count;
   trim.userData.noAutoCollision=true; trim.matrixAutoUpdate=false; scene.add(trim);
  }
  pending.length=0;
 }
 return {mount, build, drawSign, paintSign, decorateSign, seatOnWall};
})();
