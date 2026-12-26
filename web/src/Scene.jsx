import {useEffect,useRef} from 'react';
import * as T from 'three';
const C={standing:'#1f9d68',accused:'#d99a1c',broken:'#c0323c'},R=['I','II','III','IV','V'];
export default function Scene({items,onPick}){
 const ref=useRef(),cb=useRef();cb.current=onPick;
 useEffect(()=>{const el=ref.current;let r;try{r=new T.WebGLRenderer({antialias:true,alpha:true})}catch{el.innerHTML='<img src="vow.svg" alt="" width="240">';return}
  r.setPixelRatio(Math.min(devicePixelRatio,2));el.append(r.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,100),world=new T.Group(),seal=new T.Group(),ring=new T.Group(),sun=new T.DirectionalLight('#fff',2);
  sun.position.set(3,6,5);world.add(seal,ring);scene.add(world,sun,new T.HemisphereLight('#fff','#7078b0',2.4));
  const mat=(color,metalness=.5)=>new T.MeshStandardMaterial({color,metalness,roughness:.32}),gold=mat('#d6ad4e',.7),white=mat('#fff',.1);
  const add=(g,m,to=seal)=>{const x=new T.Mesh(g,m);to.add(x);return x};
  add(new T.CylinderGeometry(1.45,1.45,.3,64),mat('#110fff',.3)).rotation.x=Math.PI/2;add(new T.TorusGeometry(1.45,.12,16,90),gold);
  for(let i=0;i<40;i++){const a=i/20*Math.PI;add(new T.SphereGeometry(.1,10,10),gold).position.set(Math.cos(a)*1.6,Math.sin(a)*1.6,0)}
  const vg=new T.ExtrudeGeometry(new T.Shape([[-.95,.7],[-.52,.7],[0,-.3],[.52,.7],[.95,.7],[.18,-.85],[-.18,-.85]].map(p=>new T.Vector2(...p))),{depth:.1,bevelSize:.03,bevelThickness:.03});
  add(vg,white).position.z=.17;const back=add(vg,white);back.rotation.y=Math.PI;back.position.z=-.17;
  for(let i=0;i<3;i++)add(new T.TorusGeometry(3.2+i*.14,.008,6,160),gold,world).rotation.x=Math.PI/2+(i-1)*.08;
  const tablets=items.map((p,i)=>{const c=document.createElement('canvas');c.width=128;c.height=176;const x=c.getContext('2d');
   x.fillStyle='#fff';x.fillRect(0,0,128,176);x.strokeStyle=x.fillStyle=C[p.status];x.lineWidth=12;x.strokeRect(6,6,116,164);x.textAlign='center';x.font='bold 54px serif';x.fillText(R[i],64,84);x.font='600 22px sans-serif';x.fillText(p.status,64,134);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const side=mat(C[p.status]),face=new T.MeshBasicMaterial({map});
   const m=add(new T.BoxGeometry(1,1.38,.12),[side,side,side,side,face,face],ring),a=(i+.5)/items.length*Math.PI*2;
   m.position.set(Math.sin(a)*2.9,0,Math.cos(a)*2.9);m.rotation.y=a;m.userData.n=p.number;return m});
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,d=r.domElement;let x0=null,moved=0,tilt=0,t=0;
  const at=e=>{const b=d.getBoundingClientRect();return new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2)};
  d.onpointerdown=e=>{x0=e.clientX;moved=0;d.setPointerCapture(e.pointerId)};
  d.onpointermove=e=>{tilt=-at(e).y;if(x0===null)return;const dx=e.clientX-x0;ring.rotation.y+=dx*.008;moved+=Math.abs(dx);x0=e.clientX};
  d.onpointercancel=()=>{x0=null};
  d.onpointerup=e=>{x0=null;if(moved>5)return;const ray=new T.Raycaster();ray.setFromCamera(at(e),cam);const h=ray.intersectObjects(tablets)[0];if(h)cb.current?.(h.object.userData.n)};
  const ro=new ResizeObserver(()=>{const W=el.clientWidth,H=el.clientHeight;r.setSize(W,H);cam.aspect=W/H;const z=11/Math.min(1,W/H);cam.position.set(0,z*.27,z);cam.lookAt(0,0,0);cam.updateProjectionMatrix()});ro.observe(el);
  r.setAnimationLoop(()=>{if(!still){t+=.016;if(x0===null)ring.rotation.y+=.004;seal.rotation.y=Math.sin(t*.6)*.6;seal.position.y=Math.sin(t)*.08}world.rotation.x+=(tilt*.18-world.rotation.x)*.05;r.render(scene,cam)});
  return()=>{r.setAnimationLoop(null);ro.disconnect();scene.traverse(o=>{o.geometry?.dispose();[o.material].flat().forEach(m=>{m?.map?.dispose();m?.dispose()})});r.dispose();r.forceContextLoss();el.replaceChildren()}
 },[items.map(p=>p.status).join()]);
 return <figure className="stage"><div ref={ref} className="scene" role="img" aria-label={'3D seal with promises: '+items.map(p=>p.status).join(', ')}/><figcaption className="legend">{Object.entries(C).map(([k,c])=><span key={k}><i style={{background:c}}/>{k}</span>)}<span>Drag to turn</span></figcaption></figure>}
