(() => {
'use strict';
const {THREE, GLTFLoader, MeshoptDecoder, mergeGeometries} = window.Detailers3D;

const stage = document.querySelector('.garage-hero');
if (stage) start(stage).catch(error => console.warn('La portada 3D no se pudo iniciar.', error));

async function start(stage) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .91;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08090b);
  const camera = new THREE.PerspectiveCamera(38, 1, .08, 55);
  const bay = new THREE.Group();
  scene.add(bay);
  const wall = new THREE.MeshStandardMaterial({ color: 0x0c1119, roughness: .64, metalness: .17 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: .55, metalness: .32 });
  const ceiling = new THREE.MeshStandardMaterial({ color: 0x252a31, roughness: .8 });
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.7,4.1,4.8), toneMapped: false });
  const diffuser = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6,2.7,2.85), toneMapped: false });
  const conduit = new THREE.MeshStandardMaterial({ color: 0x174d99, roughness: .53 });

  function box(w,h,d,x,y,z,material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);
    bay.add(mesh);
    return mesh;
  }

  box(.14,3.6,17,-4.2,1.8,0,wall);
  box(.14,3.6,17,4.2,1.8,0,wall);
  box(8.4,3.6,.14,0,1.8,-6.2,wall);
  box(8.4,.12,17,0,3.66,0,ceiling);
  for (let z=-5.65; z<=6.75; z+=1.23) {
    for (let sign of [-1,1]) {
      box(.11,.22,1.16,4.06*sign,.11,z,trim);
      box(.046,3.5,.033,4.113*sign,1.78,z+.57,trim);
      if (z<4) {
        box(.095,2.12,.105,4.105*sign,1.57,z,trim);
        box(.039,2.03,.036,4.042*sign,1.57,z,led);
      }
    }
    for (let x=-3.8; x<=3.9; x+=.95) {
      box(.018,.013,1.25,x,3.585,z,trim);
      box(.94,.013,.019,x,3.585,z+.61,trim);
    }
  }
  for (let x=-3.35;x<3.5;x+=1.34) {
    box(.105,2.16,.08,x,1.52,-6.08,trim);
    box(.038,2.05,.025,x,1.52,-6.02,led);
  }
  for (let side of [-1,1]) {
    box(.042,3.45,.05,4.05*side,1.76,-3.63,conduit);
    box(.044,.044,4.3,4.052*side,3.45,-1.5,conduit);
  }
  for (let x=-1.25;x<=1.3;x+=.625) {
    for (let z=-4.8; z<=4.9; z+=.91) box(.597,.035,.872,x,3.563,z,diffuser);
  }
  for (let x of [-3.1,3.1]) {
    for (let z=-5;z<5;z+=1.32) {
      const fixture = new THREE.Mesh(new THREE.CylinderGeometry(.076,.085,.042,16),trim);
      fixture.position.set(x,3.557,z);
      bay.add(fixture);
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(.049,.05,.004,16),led);
      bulb.position.set(x,3.535,z);
      bay.add(bulb);
    }
  }

  function floorTexture() {
    const textureCanvas = document.createElement('canvas');
    textureCanvas.width = textureCanvas.height = 256;
    const context = textureCanvas.getContext('2d');
    for (let row=0;row<4;row++) {
      for (let col=0;col<4;col++) {
        context.save();
        context.translate(col*64+32,row*64+32);
        context.rotate((row+col)%2 ? Math.PI/2 : 0);
        context.fillStyle = (row+col)%2 ? '#878b90' : '#9b9ea0';
        context.fillRect(-32,-32,64,64);
        for (let line=-29;line<32;line+=5) {
          context.fillStyle='#5b5e64';
          context.fillRect(-30,line,60,2);
          context.fillStyle='#bbc0c4';
          context.fillRect(-30,line+2,60,1);
        }
        context.strokeStyle='#50535a';
        context.strokeRect(-31.5,-31.5,63,63);
        context.restore();
      }
    }
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return texture;
  }
  const texture = floorTexture();
  const tiles = texture.clone();
  tiles.repeat.set(9,18);
  const mat = new THREE.MeshStandardMaterial({ map: tiles,color: 0x33363c,roughness: .43,metalness: .26 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12,24),mat);
  ground.rotation.x = -Math.PI/2;
  bay.add(ground);
  const blueTiles = texture.clone();
  blueTiles.repeat.set(3.35,5.8);
  const blue = new THREE.MeshStandardMaterial({ map: blueTiles,color: 0x123780,roughness: .58,metalness: .1 });
  const treatmentBay = new THREE.Mesh(new THREE.PlaneGeometry(4.4,7.65),blue);
  treatmentBay.rotation.x = -Math.PI/2;
  treatmentBay.position.y = .004;
  bay.add(treatmentBay);

  const staticGeometry = new Map();
  bay.updateMatrixWorld(true);
  for (const part of [...bay.children]) {
    if (part === ground || part === treatmentBay) continue;
    const byMaterial = staticGeometry.get(part.material) || [];
    byMaterial.push(part.geometry.applyMatrix4(part.matrixWorld));
    staticGeometry.set(part.material,byMaterial);
    part.removeFromParent();
  }
  for (const [material, pieces] of staticGeometry) {
    bay.add(new THREE.Mesh(mergeGeometries(pieces),material));
    for (const geometry of pieces) geometry.dispose();
  }
  const plate = new Image();
  plate.className = 'garage-photo';
  plate.alt = '';
  plate.src = new URL('assets/img/galpon-fondo.webp',document.baseURI).href;
  const plateReady = plate.decode().then(() => true, () => false);
  const reflection = new THREE.PMREMGenerator(renderer);
  const environment = reflection.fromScene(scene,.007,.1,25,{position:new THREE.Vector3(0,.8,0),size:256});
  scene.environment = environment.texture;
  scene.environmentIntensity = .87;
  reflection.dispose();
  scene.add(new THREE.HemisphereLight(0xdce9ff,0x343b48,.57));
  for (let [x,y,z,intensity] of [[-3.9,2.45,1.9,1.15],[2.8,3.3,-1.1,.89],[0,2.9,4.8,.33]]) {
    const light = new THREE.DirectionalLight(0xe9f2ff,intensity);
    light.position.set(x,y,z);
    scene.add(light);
  }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const modelBytes = await new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = new URL('assets/sf90-model.js',document.baseURI).href;
    script.onload = () => {
      const content = window.detailersSF90;
      delete window.detailersSF90;
      script.remove();
      if (!content) return reject(new Error('Falta el modelo de la SF90'));
      resolve(Uint8Array.from(atob(content),character => character.charCodeAt(0)).buffer);
    };
    script.onerror = reject;
    document.head.append(script);
  });
  const {scene: model} = await loader.parseAsync(modelBytes,'');
  // Align the source model’s front and rear axles with the center of the bay.
  model.rotation.y = Math.PI/2 - .24;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  const partBounds = new THREE.Box3();
  model.traverse(child => {
    if (!child.isMesh) return;
    if (/^Plane/.test(child.name)) {
      child.visible = false;
      return;
    }
    bounds.union(partBounds.setFromObject(child,true));
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (let material of materials) {
      if (material.name === 'body paint') {
        material.color.setRGB(.53,.006,.011);
        material.metalness = .18;
        material.roughness = .15;
        material.clearcoat = .7;
        material.clearcoatRoughness = .07;
        material.envMapIntensity = 1.15;
      }
      if (material.name === 'lights' && material.map) {
        material.emissive.setRGB(.045,.055,.075);
        material.emissiveMap = material.map;
      }
      if (material.name === 'rubber') {
        material.color.multiplyScalar(.63);
        material.roughness = .76;
      }
      if (material.name === 'glass') {
        material.depthWrite = false;
        material.color.setRGB(.018,.025,.034);
        material.envMapIntensity = .27;
        material.metalness = .02;
        material.clearcoat = .31;
        material.opacity = .83;
        material.roughness = .083;
        material.specularIntensity = .25;
      }
    }
  });
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.set(-center.x,-bounds.min.y+.02,-center.z);
  const car = new THREE.Group();
  car.add(model);
  scene.add(car);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext('2d');
  const shade = ctx.createRadialGradient(64,64,10,64,64,64);
  shade.addColorStop(0,'#000000ec');
  shade.addColorStop(.54,'#00000094');
  shade.addColorStop(.82,'#00000028');
  shade.addColorStop(1,'#00000000');
  ctx.fillStyle = shade;
  ctx.fillRect(0,0,128,128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.15,5.6),
    new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false }));
  shadow.rotation.x = -Math.PI/2;
  shadow.position.y = .008;
  car.add(shadow);
  const contactMaterial = shadow.material.clone();
  contactMaterial.opacity = .76;
  for (const x of [-.79,.79]) {
    for (const z of [-1.08,1.16]) {
      const contact = new THREE.Mesh(new THREE.PlaneGeometry(.79,1),contactMaterial);
      contact.rotation.x = -Math.PI/2;
      contact.position.set(x,.012,z);
      car.add(contact);
    }
  }

  let yaw = 0;
  let target = 0;
  let pointer = null;
  let previousX = 0;
  let started = performance.now();
  let lastTime = started;
  let visible = true;
  let frame = 0;
  let touched = false;

  function updateSize() {
    const {clientWidth:width,clientHeight:height} = stage;
    if (!width || !height) return;
    renderer.setSize(width,height,false);
    camera.aspect = width/height;
    camera.updateProjectionMatrix();
    schedule();
  }

  function draw(now) {
    frame = 0;
    if (!visible) return;
    const delta = Math.min((now-lastTime)/1000,.05);
    lastTime = now;
    if (!touched && !reduced.matches) {
      const t = Math.max(0,(now-started-650)/1000);
      target = Math.sin(Math.min(t/4.4,1)*Math.PI)*-.22;
    }
    yaw += (target-yaw)*(reduced.matches ? 1 : 1-Math.exp(-12*delta));
    car.rotation.y = yaw;
    const mobile = camera.aspect < .85;
    const horizontal = 2.16*Math.abs(Math.cos(yaw)) + 4.48*Math.abs(Math.sin(yaw));
    const distance = mobile ? 6.35 : 6.05;
    const usableWidth = mobile ? .76 : .72;
    const fitFov = THREE.MathUtils.radToDeg(2*Math.atan(horizontal/(2*(distance-.45)*camera.aspect*usableWidth)));
    camera.fov = Math.max(38,fitFov);
    camera.updateProjectionMatrix();
    camera.position.set(0,mobile ? 1.45 : 1.25,distance);
    camera.lookAt(0,.61,0);
    renderer.render(scene,camera);
    if ((!touched && !reduced.matches && now-started < 5200) || Math.abs(yaw-target)>.001) schedule();
  }

  function schedule() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }

  stage.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    previousX = event.clientX;
    touched = true;
    stage.setPointerCapture(pointer);
    stage.classList.add('is-grabbing');
  });
  stage.addEventListener('pointermove',event => {
    if (pointer !== event.pointerId) return;
    target += (event.clientX-previousX)*.011;
    previousX = event.clientX;
    schedule();
  });
  for (let name of ['pointerup','pointercancel','lostpointercapture']) {
    stage.addEventListener(name,event => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      stage.classList.remove('is-grabbing');
    });
  }
  stage.addEventListener('keydown',event => {
    if (!['ArrowLeft','ArrowRight','Home'].includes(event.key)) return;
    event.preventDefault();
    touched = true;
    target = event.key === 'Home' ? Math.round(target/(Math.PI*2))*Math.PI*2 : target+(event.key === 'ArrowLeft' ? -.23 : .23);
    schedule();
  });
  if (await plateReady) {
    bay.visible = false;
    scene.background = null;
    stage.append(plate);
  }
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.addEventListener('webglcontextlost', () => {
    stage.classList.remove('is-3d-ready');
    stage.removeAttribute('tabindex');
    visible = false;
  });
  stage.append(renderer.domElement);
  updateSize();
  draw(performance.now());
  stage.classList.add('is-3d-ready');
  stage.tabIndex = 0;
  stage.setAttribute('aria-label','Ferrari SF90 3D. Arrastrá o usá las flechas para girar. Inicio vuelve al frente.');
  new ResizeObserver(updateSize).observe(stage);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && !renderer.getContext().isContextLost();
    if (visible) schedule();
  });
  observer.observe(stage);
}

})();

