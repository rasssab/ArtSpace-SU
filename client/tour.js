import * as THREE from '/vendor/three/three.module.js';

// Actual 3D geometry: a gallery room with artwork planes on its walls.
export function mountTour(container, gallery, onSelection) {
  const artworks=gallery.artworks;
  if(!artworks.length)throw new Error('Add an artwork to open this room.');
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.setClearColor(0x272823);
  container.append(renderer.domElement);
  renderer.domElement.tabIndex=0;
  renderer.domElement.setAttribute('aria-label','Interactive 3D exhibition. Drag to look around and click an artwork.');
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(59,1,.1,100);
  const theme={Ivory:['#e7dfd0','#91816e'],Charcoal:['#4a4b48','#8d8072'],Terracotta:['#ac7664','#a17f68']}[gallery.theme]||['#e7dfd0','#91816e'];
  const wallMaterial=new THREE.MeshStandardMaterial({color:theme[0],roughness:.95});
  const floorMaterial=new THREE.MeshStandardMaterial({color:theme[1],roughness:.78});
  const ceilingMaterial=new THREE.MeshStandardMaterial({color:'#eee9df',roughness:1});
  const box=(w,h,d,material,x,y,z)=>{
    const obj=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    obj.position.set(x,y,z);scene.add(obj);return obj;
  };
  box(12.4,.16,10.4,floorMaterial,0,-.08,0);
  box(12.4,.15,10.4,ceilingMaterial,0,4.15,0);
  box(12.4,4.2,.2,wallMaterial,0,2.1,-5.1);
  box(.2,4.2,10.4,wallMaterial,-6.1,2.1,0);
  box(.2,4.2,10.4,wallMaterial,6.1,2.1,0);
  box(12.4,4.2,.2,wallMaterial,0,2.1,5.1);
  const trim=new THREE.MeshStandardMaterial({color:'#393834'});
  box(12,.11,.09,trim,0,.055,-4.94);
  box(.09,.11,10,trim,-5.94,.055,0);
  box(.09,.11,10,trim,5.94,.055,0);
  const joint=new THREE.MeshStandardMaterial({color:'#71685b',roughness:1});
  for(let x=-5.5;x<6;x+=1.1)box(.01,.002,10,joint,x,.002,0);
  for(let z=-4.5;z<5;z+=1.5)box(12,.002,.01,joint,0,.003,z);
  scene.add(new THREE.AmbientLight(0xffffff,.76));
  const lightMaterial=new THREE.MeshBasicMaterial({color:'#fff1d4'});
  for(const x of [-3.8,0,3.8]){
    box(2.6,.06,.24,lightMaterial,x,4.04,-2.9);
    const light=new THREE.PointLight('#fff2db',13,14,1.8);light.position.set(x,3.8,-2.8);scene.add(light);
  }
  const fill=new THREE.PointLight('#ffffff',9,12,2);fill.position.set(0,3.6,3.2);scene.add(fill);
  // Minimal central gallery bench.
  box(2.8,.20,.75,new THREE.MeshStandardMaterial({color:'#59483e'}),0,.55,.7);
  for(const x of [-1.1,1.1]) box(.13,.55,.6,trim,x,.275,.7);

  const frames=[],clickable=[],loader=new THREE.TextureLoader();
  let disposed=false,dirty=true;
  const layouts=artworks.length<=3
    ? artworks.map((_,i)=>({x:(i-(artworks.length-1)/2)*3.25,z:-4.96,rotation:0,nx:0,nz:1}))
    : artworks.map((_,i)=>i<2?{x:(i-.5)*3.25,z:-4.96,rotation:0,nx:0,nz:1}:i<4?{x:-5.96,z:-2.7+(i-2)*3.25,rotation:Math.PI/2,nx:1,nz:0}:{x:5.96,z:-2.7+(i-4)*3.25,rotation:-Math.PI/2,nx:-1,nz:0});
  artworks.forEach((art,i)=>{
    const l=layouts[i];
    const group=new THREE.Group();group.position.set(l.x,2.15,l.z);group.rotation.y=l.rotation;scene.add(group);
    const frame=new THREE.Mesh(new THREE.BoxGeometry(1.96,2.5,.095),new THREE.MeshStandardMaterial({color:'#352c25',roughness:.65}));group.add(frame);
    const mat=new THREE.Mesh(new THREE.PlaneGeometry(1.83,2.37),new THREE.MeshBasicMaterial({color:'#f6f1e5'}));mat.position.z=.05;group.add(mat);
    const photo=new THREE.Mesh(new THREE.PlaneGeometry(1.65,2.17),new THREE.MeshBasicMaterial({color:'#c4b5a0'}));
    photo.position.z=.055;photo.userData.index=i;group.add(photo);clickable.push(photo);
    loader.load(art.image_url,texture=>{
      if(disposed){texture.dispose();return}
      texture.colorSpace=THREE.SRGBColorSpace;
      const aspect=texture.image.width/texture.image.height;
      let w=1.65,h=w/aspect;
      if(h>2.17){h=2.17;w=h*aspect}
      photo.geometry.dispose();photo.geometry=new THREE.PlaneGeometry(w,h);
      photo.material.color.set('#ffffff');photo.material.map=texture;photo.material.needsUpdate=true;dirty=true;
    });
    const labelCanvas=document.createElement('canvas');labelCanvas.width=400;labelCanvas.height=90;
    const ctx=labelCanvas.getContext('2d');ctx.fillStyle='#f7f3eb';ctx.fillRect(0,0,400,90);ctx.fillStyle='#2c2b27';ctx.font='bold 23px Arial';ctx.fillText(art.title.slice(0,29),14,33);ctx.font='17px Arial';ctx.fillText(art.artist.slice(0,34),14,63);
    const labelTexture=new THREE.CanvasTexture(labelCanvas);labelTexture.colorSpace=THREE.SRGBColorSpace;
    const name=new THREE.Mesh(new THREE.PlaneGeometry(.9,.2),new THREE.MeshBasicMaterial({map:labelTexture}));name.position.set(0,-1.42,.045);group.add(name);
    frames.push(l);
  });
  let index=-1,goal=new THREE.Vector3(0,1.95,3.1),target=new THREE.Vector3(0,1.95,-4),look=target.clone(),moving=true;
  camera.position.copy(goal);camera.lookAt(look);
  function room(){index=-1;goal.set(0,1.95,3.1);target.set(0,1.95,-4);moving=true;onSelection(-1)}
  function focus(i){
    index=(i+artworks.length)%artworks.length;
    const l=frames[index];
    goal.set(l.x+l.nx*3.15,2.08,l.z+l.nz*3.15);
    target.set(l.x,2.12,l.z);
    moving=true;onSelection(index);
  }
  let dragging=false,startX=0,startY=0,lastX=0,lastY=0,travel=0,yaw=0,pitch=0;
  const keys=new Set(),ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
  function setAngles(){const d=new THREE.Vector3();camera.getWorldDirection(d);yaw=Math.atan2(-d.x,-d.z);pitch=Math.asin(d.y)}
  function rotate(dx,dy){moving=false;yaw-=dx*.004;pitch=Math.max(-.85,Math.min(.85,pitch+dy*.004));camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);dirty=true}
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{canvas.focus();dragging=true;startX=lastX=e.clientX;startY=lastY=e.clientY;travel=0;setAngles();canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;travel+=Math.hypot(e.clientX-lastX,e.clientY-lastY);if(travel>4)rotate(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY});
  canvas.addEventListener('pointerup',e=>{
    dragging=false;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(travel>7)return;
    const rect=canvas.getBoundingClientRect();mouse.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
    ray.setFromCamera(mouse,camera);const hit=ray.intersectObjects(clickable)[0];if(hit)focus(hit.object.userData.index);
  });
  canvas.addEventListener('pointercancel',()=>{dragging=false});
  const keydown=e=>{const key=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){e.preventDefault();keys.add(key);moving=false}};
  canvas.addEventListener('keydown',keydown);canvas.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));canvas.addEventListener('blur',()=>keys.clear());
  function resize(){const w=container.clientWidth||640,h=container.clientHeight||420;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  let frame,prev=performance.now();
  function render(now){
    if(disposed)return;
    const dt=Math.min((now-prev)/1000,.05);prev=now;
    const shouldRender=moving||keys.size||dirty;
    if(moving){const blend=1-Math.exp(-6*dt);camera.position.lerp(goal,blend);look.lerp(target,blend);camera.lookAt(look);if(camera.position.distanceTo(goal)<.003&&look.distanceTo(target)<.003)moving=false}
    if(keys.size){
      const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();
      const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
      const vector=new THREE.Vector3();
      if(keys.has('w')||keys.has('arrowup'))vector.add(forward);
      if(keys.has('s')||keys.has('arrowdown'))vector.sub(forward);
      if(keys.has('d')||keys.has('arrowright'))vector.add(right);
      if(keys.has('a')||keys.has('arrowleft'))vector.sub(right);
      camera.position.addScaledVector(vector,dt*2.2);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-5.5,5.5);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-4.4,4.4);
    }
    if(shouldRender){renderer.render(scene,camera);dirty=false}frame=requestAnimationFrame(render);
  }
  frame=requestAnimationFrame(render);
  return {room,focus,next:()=>focus(index+1),prev:()=>focus(index<0?artworks.length-1:index-1),dispose(){
    disposed=true;cancelAnimationFrame(frame);observer.disconnect();
    scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});
    renderer.dispose();canvas.remove();
  }};
}
