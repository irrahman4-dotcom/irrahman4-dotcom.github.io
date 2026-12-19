// 3D viewers. Each <div class="v3" data-model="heatsink|nozzle|wing|turbofan"> shows a picture first,
// then loads its model when it comes near the screen. If WebGL is missing, the picture stays.
import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';

const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
// cam: camera position, width: how much of the model must fit across the box
const VIEW = {
  turbofan: {cam: [.84, .5, 1.06], target: [.055, -.035, 0], fov: 28, spin: 0, fit: 1.21},
  heatsink: {cam: [.95, .86, 1.1], target: [0, -.035, 0], fov: 32, spin: 0, fit: 1.1},
  wing: {cam: [-.3, .88, 1.1], target: [.02, 0, .06], fov: 30, spin: 0, fit: 1.95},
  nozzle: {cam: [.16, .22, 1.2], target: [0, 0, 0], fov: 34, spin: 0, fit: 1}
};

async function start(box) {
  const name = box.dataset.model, v = VIEW[name];
  const gl = new THREE.WebGLRenderer({antialias: true, alpha: true});
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.toneMapping = name === 'wing' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;   // keep the pressure colours exact
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .03).texture;
  scene.environmentIntensity = {heatsink: .55, wing: .42, turbofan:.56}[name] ?? .8;
  const key = new THREE.DirectionalLight(0xffffff, {heatsink: 3.2, wing: 1.1}[name] ?? 1.6); name === 'heatsink' ? key.position.set(-2.4, 1.4, 1) : key.position.set(-1, 2, 2); scene.add(key);
  const cam = new THREE.PerspectiveCamera(v.fov, 1, .01, 20);

  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`models/${name}.glb`);
  scene.add(g.scene);
  if(name==='turbofan') g.scene.traverse(o=>{
    if(!o.isMesh) return;
    const m=o.material;
    if(m.name==='cap') m.color.set(0xf56826);
    if(['color','color-3'].includes(m.name)){
      m.color.set(0x8c9cb1);m.metalness=.62;m.roughness=.36;
    }
  });
  let rotor = null;
  if (name === 'heatsink') g.scene.traverse(o => { if (o.isMesh) { o.material.color.set(0x8f98aa); o.material.metalness = .85; o.material.roughness = .42; } });
  g.scene.traverse(o => { if (/Fan/.test(o.name)) rotor ??= o; });
  if (name === 'wing') g.scene.traverse(o => { if (o.isMesh) { o.material.metalness = 0; o.material.roughness = .7; } });
  if (name === 'nozzle') {
    // The Mach number field from the simulation, on the nozzle's centre plane.
    const tex = await new THREE.TextureLoader().loadAsync('img/mach.webp');
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(1.8862, .8621); geo.translate(-.0569, .0043, .001);
    scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false})));
  }

  const c = gl.domElement;
  c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', box.dataset.label + ' Use the arrow keys to rotate.');
  const orbit = new OrbitControls(cam, c);
  orbit.enableZoom = orbit.enablePan = false; orbit.enableDamping = true;
  orbit.minPolarAngle = .35; orbit.maxPolarAngle = 2.5;
  orbit.autoRotate = !still && v.spin > 0; orbit.autoRotateSpeed = v.spin * 2;
  c.style.touchAction = 'pan-y';
  orbit.target.set(...v.target);
  orbit.addEventListener('start', () => { orbit.autoRotate = false; size.set = 1; });

  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w) return;
    gl.setSize(w, h); cam.aspect = w / h;
    const far = Math.max(1, v.fit / cam.aspect);   // step back on narrow screens
    if (!size.done || size.far !== far) { cam.position.set(...v.cam).multiplyScalar(far); size.done = 1; size.far = far; }
    if (name === 'nozzle' && !size.set) {   // slide sideways so the exhaust runs off the right edge
      const half = Math.tan(v.fov * Math.PI / 360) * cam.position.z * cam.aspect, x = Math.min(0, .84 - half);
      cam.position.x += x - orbit.target.x; orbit.target.x = x;
    }
    cam.updateProjectionMatrix(); orbit.update(); gl.render(scene, cam);
  };
  const ro = new ResizeObserver(size); ro.observe(box); size();
  c.addEventListener('keydown', e => {
    const s = {ArrowLeft: -.15, ArrowRight: .15}[e.key]; if (!s) return;
    e.preventDefault(); orbit.autoRotate = false; size.set = 1;
    cam.position.sub(orbit.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), s).add(orbit.target);
  });
  box.append(c); box.classList.add('on');

  const clock = new THREE.Clock(); let seen = true, run = !still;
  const btn = box.parentElement.querySelector('[data-spin]');
  if (btn) {
    btn.hidden = false;
    const update = () => {
      btn.setAttribute('aria-label',run?'Pause fan':'Spin fan');
      btn.title = btn.getAttribute('aria-label');
      btn.classList.toggle('stopped',!run);
    };
    update();
    btn.onclick = () => { run = !run; update(); };
  }
  new IntersectionObserver(e => seen = e[0].isIntersecting).observe(box);
  let dirty=true; orbit.addEventListener("change",()=>dirty=true);
  gl.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .05); if (!seen) return;
    if (rotor && run) rotor.rotateX(dt * 1.5);
    orbit.update(dt); if (dirty || (rotor && run)) gl.render(scene, cam); dirty=false;
  });
}

const near = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  near.unobserve(e.target);
  start(e.target).catch(err => console.warn('3D view unavailable', err));
}), {rootMargin: '400px'});
document.querySelectorAll('.v3').forEach(b => near.observe(b));
