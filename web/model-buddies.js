import * as T from './vendor-three.js';

let cleanup=[];
export function disposeModels(){for(const fn of cleanup) fn();cleanup=[];}
// Native toy sculptures rather than generated portraits. No external assets or requests.
export function mountModels(){
  for(const element of document.querySelectorAll('[data-model-buddy]')){
    const id=element.dataset.modelBuddy;
    try{
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,100);
      camera.position.set(0,1.2,8);camera.lookAt(0,1.2,0);
      const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(300,300,false);
      renderer.outputColorSpace=T.SRGBColorSpace;element.append(renderer.domElement);
      scene.add(new T.HemisphereLight(0xffffff,0x777799,3));
      const light=new T.DirectionalLight(0xffffff,4);light.position.set(-3,5,5);scene.add(light);
      const toy=new T.Group();scene.add(toy);
      const skin=id==='four_arms'?0xda4d43:0xffd5b0, hair=id==='gwen_tennyson'?0xca5528:0x66412e;
      function part(color,x,y,z,sx,sy,sz,shape='sphere'){
        const geometry=shape==='box'?new T.BoxGeometry(1,1,1):new T.SphereGeometry(1,24,18);
        const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.7,metalness:0}));
        mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);toy.add(mesh);return mesh;
      }
      // Oversized face, rounded body, plush hands and shoes.
      const alien=id==='four_arms',girl=id==='gwen_tennyson';
      part(skin,0,2.05,0,.65,.68,.53);
      part(girl?0x55a8dd:0xf7f5ed,0,.94,0,alien?.66:.46,.62,.3);
      if(!girl) part(0x242b2b,0,1.02,.295,.12,.52,.025,'box');
      for(const side of [-1,1]){
        part(skin,side*.66,2.04,0,.13,.18,.13);
        part(girl?0x24344c:alien?0x21272a:0x57774a,side*.23,.23,0,.22,.38,.24);
        part(girl?0xf2f0ed:0x262e2f,side*.24,-.08,.10,.26,.16,.36);
        const arm=part(girl?0x55a8dd:alien?skin:0xf7f5ed,side*(alien?.78:.57),1.08,0,alien?.25:.18,.41,.19);arm.rotation.z=side*.18;
        part(skin,side*(alien?.84:.63),.69,.02,.20,.20,.20);
        // Iris and pupil face the camera. Four Arms gets four eyes.
        for(const y of alien?[2.23,1.98]:[2.14]){
          part(0xffffff,side*.25,y,.477,.13,alien?.075:.17,.065);
          part(alien?0x9bdf44:girl?0x55a8df:0x77a844,side*.25,y,.535,.078,alien?.06:.12,.035);
          part(0x172225,side*.25,y,.56,.041,alien?.04:.075,.025);
          part(0xffffff,side*.23,y+.035,.58,.02,.026,.012);
        }
      }
      const smile=new T.TorusGeometry(.12,.024,8,24,Math.PI);
      const mouth=new T.Mesh(smile,new T.MeshStandardMaterial({color:0x623632}));mouth.rotation.z=Math.PI;mouth.position.set(0,1.85,.52);toy.add(mouth);
      if(alien){
        for(const side of [-1,1]){
          const arm=part(skin,side*.82,.53,-.03,.24,.34,.21);arm.rotation.z=side*.58;
          part(skin,side*1.0,.29,.02,.23,.2,.22);
          part(0x333434,side*.8,.60,.04,.24,.09,.22);
        }
        part(0x202827,0,2.63,-.02,.22,.13,.26);
      } else {
        part(hair,0,2.55,-.06,.67,.26,.51);
        for(const [x,y,angle] of [[-.43,2.48,-.3],[-.15,2.63,.1],[.22,2.57,.4],[.47,2.45,.6]]){
          const tuft=part(hair,x,y,.28,.24,.26,.26);tuft.rotation.z=angle;
        }
        if(girl){part(hair,-.56,1.89,-.19,.20,.53,.33);part(hair,.56,1.89,-.19,.20,.53,.33);part(hair,0,1.96,-.48,.63,.56,.17);}
        else {part(0x252d2d,-.65,.80,.05,.23,.12,.23);part(0x9ae34f,-.65,.81,.27,.10,.10,.03);}
      }
      // A textbook makes these study companions, with a smooth toy cover.
      const book=part(girl?0xc796dc:0x75ba78,.36,.91,.41,.27,.34,.075,'box');book.rotation.z=-.12;
      part(0xffffff,.36,.92,.49,.21,.26,.01,'box');
      toy.rotation.y=-.12;
      let raf;
      function frame(time){
        const motion=document.documentElement.dataset.motion!=='false' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
        toy.position.y=motion?Math.sin(time/700)*.025:0;
        toy.rotation.y=-.12+(motion?Math.sin(time/1800)*.12:0);
        renderer.render(scene,camera);raf=requestAnimationFrame(frame);
      }
      raf=requestAnimationFrame(frame);
      cleanup.push(()=>{cancelAnimationFrame(raf);scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose();});renderer.dispose();renderer.forceContextLoss();});
    }catch {element.textContent='3D unavailable';}
  }
}
