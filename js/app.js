import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildCabin } from './cabin.js';
import { buildProps } from './props.js';

const MODEL_URL = 'models/girl_floating.glb';

// Camera derived from the reference recording (floating.mp4):
// the girl fills ~90% of the frame height while standing and drifts slightly
// right of centre, seen from a near-level, slightly low angle.
const CAM = {
  fov: 38,          // vertical fov, kept constant so the look stays the same
  near: 0.01,
  far: 200,
  position: new THREE.Vector3(0, 0.35, 1.99),   // reference framing (16:9)
  target: new THREE.Vector3(0, 0.42, 0.18)
};

// --- responsive framing ---------------------------------------------------
// The shot was composed for 16:9. The vertical fov is kept, so on a wider
// window the character keeps exactly the same size and simply more of the
// cabin comes into frame. On a narrower window the horizontal field shrinks
// and the character would start to touch the frame edges, so the camera
// pulls back along its own axis until she fits with a margin again.
//
// Wref is the widest silhouette fraction measured at 16:9 (0.366, see
// scripts/verify_viewer.js), MAX_W is how much of the frame width she may
// span at most, MAX_PULL limits how far the camera may retreat.
const FRAME = {
  refAspect: 16 / 9,
  refWidthFrac: 0.441,   // widest silhouette fraction at 16:9, rotation
                          // included (measured, see README)
  maxWidthFrac: 0.82,   // she may span at most this much of the frame width
  maxPull: 2.20,        // how far the camera may retreat at most
  centreShift: 0.013,   // keeps the silhouette horizontally centred (screen
                        // fractions of the frame width)
  lean: 0.0062          // world units the floating poses lean to the right
                          // when the window gets narrow (measured, see README)
};

// camera offset from the target, used as the "pull back" direction
const CAM_OFFSET = CAM.position.clone().sub(CAM.target);
const centreRef = new THREE.Vector3();

// apparent height of the character on screen (frame fraction) - the
// floating props are sized against it
let charScreenH = 0.68;
let charScreenRect = null;   // her silhouette on screen, standing

// --- continuous idle rotation ------------------------------------------------
// On top of the floating take the character keeps turning on all three axes,
// so the viewer always sees her from a changing angle. Every axis is a slow
// sine wave with its own period and phase, therefore the angle changes are
// continuous by construction (no frame to frame jumps) and the combination
// never repeats within a short cycle.
const SPIN = {
  x: { amp: 13 * Math.PI / 180, period: 11.3, phase: 0.0 },   // +-13 deg
  y: { amp: 15 * Math.PI / 180, period: 17.9, phase: 1.7 },   // +-15 deg
  z: { amp: 22 * Math.PI / 180, period: 23.1, phase: 3.1 }    // +-22 deg
};

function applyFraming() {
  const aspect = camera.aspect || FRAME.refAspect;
  // distance factor needed so the widest pose still fits horizontally
  const need = (FRAME.refWidthFrac * FRAME.refAspect / aspect) / FRAME.maxWidthFrac;
  const k = Math.min(Math.max(need, 1), FRAME.maxPull);
  camera.position.copy(CAM.target).addScaledVector(CAM_OFFSET, k);
  camera.lookAt(CAM.target);
  CAM.currentPull = k;
  // On a narrow window the floating poses lean to the right of the frame
  // centre, so she is nudged back towards the middle. The shift is at most
  // 1.4 cm in model space - invisible inside the cabin.
  if (pivot) {
    // The floating poses and the idle rotation push the silhouette a little
    // to the left of the frame centre. The correction is expressed in screen
    // fractions and converted to world units, so it works for every aspect.
    const depth = camera.position.z - centreRef.z;
    const frameW = 2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * aspect;
    pivot.position.x = centreRef.x + MODEL_OFFSET.x + FRAME.centreShift * frameW;
  }
}

// The character is nudged off the corridor axis so that her silhouette sits
// horizontally centred in the frame for every pose of the take.
const MODEL_OFFSET = new THREE.Vector3(0.08, 0, 0);

const viewport = document.getElementById('viewport');
const boot = document.getElementById('boot');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060c);
// a touch of depth haze so the far end of the cabin falls off into shadow
scene.fog = new THREE.Fog(0x0a0d14, 3.2, 13.0);

const camera = new THREE.PerspectiveCamera(CAM.fov, 1, CAM.near, CAM.far);
camera.position.copy(CAM.position);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
viewport.appendChild(renderer.domElement);

// --- the spaceship cabin (procedural, see cabin.js) ----------------------
const cabin = buildCabin(scene);

// --- the floating props (paper, pen, spanner) ---------------------------
// They are built right away so the scene is complete from the first frame;
// each prop scales itself to the character once its own model has loaded.
const props = buildProps(scene);

// --- lighting: warm cabin light, character kept as the brightest subject --
scene.add(new THREE.HemisphereLight(0x3a3226, 0x0a0b0e, 0.30));

const key = new THREE.DirectionalLight(0xfff0dc, 2.7);
key.position.set(-1.6, 2.4, 2.2);
scene.add(key);

const fill = new THREE.DirectionalLight(0x9fc4ff, 0.45);
fill.position.set(2.2, 0.6, 1.4);
scene.add(fill);

const rim = new THREE.DirectionalLight(0x86b9ff, 1.25);
rim.position.set(1.4, 1.8, -2.2);
scene.add(rim);

const rimWarm = new THREE.DirectionalLight(0xffb37a, 0.7);
rimWarm.position.set(-1.8, 0.9, -2.0);
scene.add(rimWarm);

// warm practical lights inside the cabin (ceiling strips + back consoles)
const cabinLamps = [
  [0.66, 1.34, 0.90, 3.6, 5.0],
  [-0.66, 1.34, 0.90, 3.6, 5.0],
  [0.66, 1.34, -1.40, 3.0, 4.5],
  [-0.66, 1.34, -1.40, 3.0, 4.5],
  [0.0, 1.10, -2.10, 2.0, 4.0],
  [0.78, 0.10, -1.55, 0.7, 2.0],
  [-0.78, 0.10, -1.55, 0.7, 2.0]
];
for (const [x, y, z, power, dist] of cabinLamps) {
  const pl = new THREE.PointLight(0xffd9a4, power, dist, 2.0);
  pl.position.set(x, y, z);
  scene.add(pl);
}
// cool spill from the console screens
const glow = new THREE.PointLight(0x49c8ff, 1.6, 3.2, 2.0);
glow.position.set(0, 0.55, -2.35);
scene.add(glow);

// --- deep-space backdrop: a few faint stars, nothing else
let stars = null;
{
  const count = 700;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const r = 60 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = r * Math.cos(phi);
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    c.setHSL(0.58 + Math.random() * 0.08, 0.35, 0.45 + Math.random() * 0.4);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  stars = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.55, sizeAttenuation: true, vertexColors: true,
    transparent: true, opacity: 0.7, depthWrite: false
  }));
  scene.add(stars);
}


// --- background music: the original soundtrack of the reference recording ---
const BGM_SRC = 'audio/floating_bgm.mp3';
const BGM_VOLUME = 0.32;   // ambience level: the animation stays the subject
const bgm = new Audio(BGM_SRC);
bgm.loop = true;
bgm.volume = BGM_VOLUME;
bgm.preload = 'auto';
let bgmStarted = false;
let bgmBlocked = false;
let bgmLastSync = 0;

function playBgm() {
  const p = bgm.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      bgmBlocked = false;
      // the music and the take start at the same instant
      elapsed = 0;
      bgmLastSync = performance.now();
    }).catch(() => { bgmBlocked = true; });
  }
}

function startBgm() {
  if (bgmStarted) return;
  bgmStarted = true;
  const p = bgm.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      bgmBlocked = false;
      // the music and the take start at the same instant
      elapsed = 0;
      bgmLastSync = performance.now();
    }).catch(() => {
      // the browser blocked the autoplay: resume on the first user gesture
      bgmBlocked = true;
      const resume = () => {
        bgm.play().then(() => {
          bgmBlocked = false;
          elapsed = 0;
          bgmLastSync = performance.now();
        }).catch(() => {});
      };
      window.addEventListener('pointerdown', resume, { once: true });
      window.addEventListener('keydown', resume, { once: true });
      window.addEventListener('touchstart', resume, { once: true });
    });
  }
}

const clock = new THREE.Clock();
let mixer = null;
let model = null;
let pivot = null;      // rotates the character around her own hips
let spinTime = 0;      // continuous clock for the rotation (never wrapped)
let propTime = 0;      // continuous clock for the floating props
let action = null;      // main track
let fadeAction = null;  // head track used for the loop crossfade
let duration = 0;
let elapsed = 0;
const FADE = 0.75;     // seconds of crossfade at the loop seam

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  applyFraming();          // responsive: re-fit for the new window shape
  // the props are sized against the character, so her apparent height is
  // measured again for the new projection and the props are refitted
  if (model) measureCharSilhouetteHeight();
  if (props) props.fitToFrame(camera, charScreenH, CAM.currentPull || 1);   // keep the props inside the frame
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
resize();

new GLTFLoader().load(
  MODEL_URL,
  (gltf) => {
    model = gltf.scene;
    scene.add(model);

    const clips = gltf.animations || [];
    if (clips.length) {
      // the single clip of girl_floating.fbx is the "floating" take
      const clip = clips.reduce((a, b) => (b.duration > a.duration ? b : a), clips[0]);
      duration = clip.duration;
      mixer = new THREE.AnimationMixer(gltf.scene);

      action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopOnce, Infinity);
      action.clampWhenFinished = true;
      action.play();

      // The take does not loop on its own: the last frames show the girl
      // lying sideways while the first frames show her standing, so a plain
      // repeat would pop. We dissolve the tail into the head instead.
      // NOTE: mixer.clipAction(clip) hands back the *same* action for the
      // same clip, so the second track needs its own clip object (new uuid,
      // same tracks) to obtain an independent action. Both actions share the
      // same PropertyMixer per track, so three.js blends them by weight.
      const fadeClip = new THREE.AnimationClip(clip.name + '::fade', clip.duration, clip.tracks);
      fadeAction = mixer.clipAction(fadeClip);
      fadeAction.setLoop(THREE.LoopOnce, Infinity);
      fadeAction.clampWhenFinished = true;
      fadeAction.play();
      fadeAction.setEffectiveWeight(0);
    }

    // put her on the rotation pivot (hips) before the first frame is drawn
    buildPivot();

    // measure her, so the floating props can be scaled against her
    measureCharacter();
    // the props are sized against her apparent height on screen, so they
    // do not breathe with her pose
    measureCharSilhouetteHeight();
    props.fitToFrame(camera, charScreenH, CAM.currentPull || 1);
    updateProps();

    // the music starts with the animation
    startBgm();

    // hand over to the renderer: no UI, no text, just the picture
    viewport.classList.add('ready');
    boot.classList.add('hide');
    setTimeout(() => boot.remove(), 900);
  },
  undefined,
  (err) => {
    console.error(err);
    document.body.style.background = '#1a0508';
  }
);

// Renders one frame of the loop at phase p (seconds into the take).
// Two independent actions share the same PropertyMixer per track, so
// three.js blends them by weight: track A plays the take at p, track B
// plays the same take at (p + FADE) mod duration. The weights are chosen so
// the rendered pose is continuous across the loop seam: the tail of the take
// dissolves into the head, and the head takes over during the first FADE
// seconds of the new pass. Without this the girl would pop from lying
// sideways back to standing every 10 seconds.
function applyPhase(p) {
  // The take does not loop by itself: its last frames show the girl lying
  // sideways while its first frames show her standing, so a plain repeat
  // would pop. Two independent actions share the same PropertyMixer per
  // track, so three.js blends them by weight:
  //   track A plays the take at p
  //   track B plays the same take at (p + FADE) mod duration
  // During the last FADE seconds of a pass the tail (A) dissolves into the
  // head (B). At the wrap the rendered pose is therefore pose(0) on both
  // sides, so position and velocity are continuous across the seam.
  // wB is the weight of the "head" track:
  //   p in [0, FADE)        : 1 -> 0   (the head takes over the new pass)
  //   p in [FADE, D-FADE)   : 0         (plain playback of the take)
  //   p in (D-FADE, D]      : 0 -> 1   (the tail dissolves into the head)
  // At the wrap (p = D -> p = 0) the rendered pose is the same on both sides
  // and the motion direction is unchanged, so the repeat has no jump.
  let wB = 0;
  if (p < FADE) {
    wB = 1 - p / FADE;
  } else if (p > duration - FADE) {
    wB = (p - (duration - FADE)) / FADE;
  }

  action.time = p;
  action.setEffectiveWeight(1 - wB);

  fadeAction.time = (p + FADE) % duration;
  fadeAction.setEffectiveWeight(wB);

  mixer.update(0);
}

// The three rotation angles, as continuous slow waves.
function applySpin() {
  if (!pivot) return;
  const w = 2 * Math.PI;
  pivot.rotation.x = SPIN.x.amp * Math.sin(w * spinTime / SPIN.x.period + SPIN.x.phase);
  pivot.rotation.y = SPIN.y.amp * Math.sin(w * spinTime / SPIN.y.period + SPIN.y.phase);
  pivot.rotation.z = SPIN.z.amp * Math.sin(w * spinTime / SPIN.z.period + SPIN.z.phase);
}

// freeze on a single phase of the loop (verification helper)
function freezeAt(p, pure) {
  frozen = true;
  frozenPhase = p % duration;
  frozenPure = !!pure;
}

// freeze on a single frame of the raw take, without the loop crossfade
function applyRaw(t) {
  action.time = t % duration;
  action.setEffectiveWeight(1);
  fadeAction.setEffectiveWeight(0);
  mixer.update(0);
}

// --- rotation pivot -------------------------------------------------------
// The character is rotated around her own hips, so she turns in place like
// on a display stand instead of flying away. The mesh geometry of an
// FBX-derived GLB lives around the origin, so the bind pose bounding box is
// useless - the average hip position over the whole take is used instead.
// --- character metrics, used to scale the floating props ----------------
// The props are sized against the character, so her extent has to be known
// first. The take is sampled because she turns and floats, so a single
// pose would not be representative: the largest vertical extent over the
// whole take is used (that is what the viewer perceives as her height).
let charMetrics = { height: 1, centre: new THREE.Vector3(), depth: 1 };

function measureCharacter() {
  if (!model || !mixer || !action) return;
  const save = action.time;
  const steps = 20;
  let maxY = 0;
  const centre = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    action.time = duration * i / steps;
    mixer.update(0);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    if (size.y > maxY) maxY = size.y;
    centre.add(box.getCenter(new THREE.Vector3()));
  }
  action.time = save;
  mixer.update(0);
  model.updateMatrixWorld(true);
  centre.multiplyScalar(1 / (steps + 1));
  charMetrics = { height: maxY, centre, depth: 1 };
  updateProps();
}

// depth of the character from the camera (along the view direction)
function characterDepth() {
  if (!model) return 1;
  model.updateMatrixWorld(true);
  const c = new THREE.Vector3();
  model.getWorldPosition(c);
  const d = c.clone().sub(camera.position);
  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd);
  const depth = d.dot(fwd);
  return depth > 0.2 ? depth : 1;
}

// The bones of the character are the honest outline of where she is on
// screen - the mesh bounding box of an animated model is the bind pose and
// would be wrong. Their screen rectangle gives her apparent height, which
// is what the props are sized against.
const bonePoints = [];
function collectBonePoints() {
  bonePoints.length = 0;
  if (!model) return bonePoints;
  model.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  model.traverse(o => {
    if (o.isBone) bonePoints.push(o.getWorldPosition(v).clone());
  });
  return bonePoints;
}

// A stable reference for the character's apparent height on screen: the
// largest vertical extent she reaches over the whole take, measured with
// the idle rotation at rest. It does not depend on the pose of the current
// frame, so the props keep a constant size while the take plays (the take
// has her standing in the first half and lying sideways in the second,
// which would otherwise make the props breathe).
function measureCharScreenRef() {
  if (!model || !mixer || !action) return charScreenH;
  const save = action.time;
  const saveRot = pivot ? { x: pivot.rotation.x, y: pivot.rotation.y, z: pivot.rotation.z } : null;
  if (pivot) pivot.rotation.set(0, 0, 0);   // the idle rotation is not part of the reference
  const steps = 20;
  let best = 0;
  for (let i = 0; i <= steps; i++) {
    action.time = duration * i / steps;
    mixer.update(0);
    const h = measureCharScreen();
    if (h > best) best = h;
  }
  action.time = save;
  mixer.update(0);
  if (pivot) pivot.rotation.set(saveRot.x, saveRot.y, saveRot.z);
  model.updateMatrixWorld(true);
  charScreenH = Math.max(best, 0.05);
  return charScreenH;
}

// The character's apparent height on screen, measured on the rendered
// pixels: she is drawn alone against a black background, standing at the
// start of the take, with the idle rotation at rest. That is the number
// the props are sized against - the same thing a viewer compares them to,
// and the same number the verification script measures.
function measureCharSilhouetteHeight() {
  if (!model || !renderer) return charScreenH;
  const propVis = props ? props.records.map(r => r.root.visible) : [];
  if (props) props.records.forEach(r => { r.root.visible = false; });
  const cabinVis = cabin.visible;
  const starsVis = stars ? stars.visible : false;
  const bg = scene.background;
  const rot = pivot ? { x: pivot.rotation.x, y: pivot.rotation.y, z: pivot.rotation.z } : null;
  const saveTime = action ? action.time : 0;
  cabin.visible = false;
  if (stars) stars.visible = false;   // the stars are bright dots all over the frame
  scene.background = new THREE.Color(0x000000);
  if (pivot) pivot.rotation.set(0, 0, 0);
  if (action) applyPhase(0);              // the start of the take: she stands
  renderer.render(scene, camera);
  const w = renderer.domElement.width, h = renderer.domElement.height;
  const ctx = document.createElement('canvas');
  ctx.width = w; ctx.height = h;
  const c2 = ctx.getContext('2d');
  c2.drawImage(renderer.domElement, 0, 0);
  const d = c2.getImageData(0, 0, w, h).data;
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 18 || d[i+1] > 18 || d[i+2] > 18) {
      const px = (i / 4) % w;
      const py = ((i / 4) / w) | 0;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
      n++;
    }
  }
  // restore
  if (props) props.records.forEach((r, i) => { r.root.visible = propVis[i]; });
  cabin.visible = cabinVis;
  if (stars) stars.visible = starsVis;
  scene.background = bg;
  if (rot && pivot) pivot.rotation.set(rot.x, rot.y, rot.z);
  if (action) { action.time = saveTime; mixer.update(0); }
  renderer.render(scene, camera);
  if (n < 200) return charScreenH;
  charScreenH = Math.max((y1 - y0) / h, 0.05);
  charScreenRect = { x0: x0 / w, x1: x1 / w, y0: y0 / h, y1: y1 / h, h: charScreenH };
  return charScreenH;
}

function measureCharScreen() {
  const pts = collectBonePoints();
  if (!pts.length) return charScreenH;
  let y0 = 1e9, y1 = -1e9;
  const v = new THREE.Vector3();
  for (const p of pts) {
    v.copy(p).project(camera);
    const sy = 1 - (v.y * 0.5 + 0.5);
    if (sy < y0) y0 = sy;
    if (sy > y1) y1 = sy;
  }
  charScreenH = Math.max(y1 - y0, 0.05);
  return charScreenH;
}

// one call per frame: places and animates the three floating props
function updateProps() {
  if (!props) return;
  props.update(propTime, camera, CAM.currentPull || 1);
}

function buildPivot() {
  model.updateMatrixWorld(true);
  let hips = null;
  model.traverse(o => { if (o.isBone && !hips && /hips/i.test(o.name)) hips = o; });

  const centre = new THREE.Vector3();
  if (hips && mixer && action) {
    const v = new THREE.Vector3();
    const save = action.time;
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      action.time = duration * i / steps;
      mixer.update(0);
      model.updateMatrixWorld(true);
      centre.add(hips.getWorldPosition(v));
    }
    centre.multiplyScalar(1 / (steps + 1));
    action.time = save;
    mixer.update(0);
    model.updateMatrixWorld(true);
  } else if (hips) {
    centre.copy(hips.getWorldPosition(new THREE.Vector3()));
  } else {
    centre.copy(new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3()));
  }
  centreRef.copy(centre);

  pivot = new THREE.Group();
  pivot.add(model);
  model.position.set(-centre.x, -centre.y, -centre.z);
  pivot.position.set(centre.x, centre.y, centre.z);
  scene.add(pivot);
  applyFraming();
}

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (mixer && duration > 0) {
    if (frozen) {
      if (frozenPure) {
        applyRaw(frozenPhase);
      } else {
        applyPhase(frozenPhase);
      }
    } else {
      elapsed += dt;
      spinTime += dt;
      propTime += dt;
      applySpin();
      updateProps();
      applyPhase(elapsed % duration);
      // The mp3 is exactly one take long (10.0333 s), so the browser loop
      // keeps it aligned on its own; a rare, throttled re-sync corrects the
      // small drift that mp3 padding may introduce over many loops.
      if (bgmStarted && !bgm.paused && !bgm.seeking &&
          performance.now() - bgmLastSync > 2000) {
        bgmLastSync = performance.now();
        const target = elapsed % duration;
        if (Math.abs(bgm.currentTime - target) > 0.25) bgm.currentTime = target;
      }
    }
  }
  renderer.render(scene, camera);
});

// --- verification hooks (headless only, no UI shown to users)
let frozen = false;
let frozenPhase = 0;
let frozenPure = false;

// freeze on a raw frame of the take (no loop crossfade) - used to compare
// against the reference recording frame by frame
window.__seek = (t) => { freezeAt(t, true); };
// freeze on a phase of the loop as the viewer sees it
window.__setPhase = (p) => { freezeAt(p, false); };
window.__resume = () => { frozen = false; elapsed = frozenPhase; };
window.__setCam = (p) => {
  if (p.pos) camera.position.set(p.pos[0], p.pos[1], p.pos[2]);
  if (p.target) { CAM.target.set(p.target[0], p.target[1], p.target[2]); camera.lookAt(CAM.target); }
  if (p.fov) { camera.fov = p.fov; camera.updateProjectionMatrix(); }
  if (p.yaw !== undefined) {
    // orbit the camera around the target on the horizontal plane
    const t = CAM.target;
    const dx = camera.position.x - t.x, dz = camera.position.z - t.z;
    const r = Math.hypot(dx, dz);
    const a = Math.atan2(dx, dz) + p.yaw;
    camera.position.set(t.x + r * Math.sin(a), camera.position.y, t.z + r * Math.cos(a));
    camera.lookAt(t);
  }
};
window.__measure = (imgUrl) => new Promise((resolve) => {
  const w = 480, h = 270;
  const src = new Image();
  src.crossOrigin = 'anonymous';
  src.onload = () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(imgUrl ? src : renderer.domElement, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i+1], b = d[i+2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const sat = mx - mn;
      if (b > 70 && b - g > 30 && sat > 40 && b > r - 25) {
        const p = i / 4, px = p % w, py = (p / w) | 0;
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (py < y0) y0 = py; if (py > y1) y1 = py;
        n++;
      }
    }
    if (n < 200) return resolve(null);
    resolve({ x0: x0/w, x1: x1/w, y0: y0/h, y1: y1/h,
              cx: (x0+x1)/2/w, cy: (y0+y1)/2/h,
              w: (x1-x0)/w, h: (y1-y0)/h, n });
  };
  src.onerror = () => resolve(null);
  src.src = imgUrl || renderer.domElement.toDataURL('image/png');
});
window.__info = () => ({ duration, time: action ? action.time : 0 });
window.__framing = () => ({
  aspect: +camera.aspect.toFixed(4),
  fov: camera.fov,
  pull: +(CAM.currentPull || 1).toFixed(4),
  position: camera.position.toArray().map(v => +v.toFixed(4)),
  target: CAM.target.toArray(),
  canvas: { attrW: renderer.domElement.width, attrH: renderer.domElement.height,
            cssW: Math.round(renderer.domElement.getBoundingClientRect().width),
            cssH: Math.round(renderer.domElement.getBoundingClientRect().height),
            dpr: window.devicePixelRatio }
});
window.__bgmState = () => ({
  exists: !!bgm,
  src: bgm.src.split('/').pop(),
  paused: bgm.paused,
  currentTime: +bgm.currentTime.toFixed(3),
  volume: bgm.volume,
  blocked: bgmBlocked,
  readyState: bgm.readyState,
  loop: bgm.loop
});
window.__resumeBgm = () => { bgm.play().then(() => { bgmBlocked = false; elapsed = 0; }).catch(() => {}); };
// move the character inside the cabin (used to centre her on screen)
window.__setModelOffset = (x, y, z) => { model.position.set(x, y, z); };
window.__model = () => model;
window.__localBones = () => {
  const out = [];
  const v = new THREE.Vector3();
  const m = window.__model();
  m.updateMatrixWorld(true);
  m.traverse(o => { if (o.isBone) out.push({ name: o.name, p: m.worldToLocal(o.getWorldPosition(v.clone())).toArray().map(n => +n.toFixed(4)) }); });
  return out;
};
window.__bones = () => {
  const out = [];
  const v = new THREE.Vector3();
  model.updateMatrixWorld(true);
  model.traverse(o => { if (o.isBone) out.push({ name: o.name, p: o.getWorldPosition(v).toArray().map(n => +n.toFixed(4)) }); });
  return out;
};
window.__spinAngles = () => pivot ? {
  x: +(pivot.rotation.x * 180 / Math.PI).toFixed(4),
  y: +(pivot.rotation.y * 180 / Math.PI).toFixed(4),
  z: +(pivot.rotation.z * 180 / Math.PI).toFixed(4),
  spinTime: +spinTime.toFixed(4)
} : null;
window.__setSpinTime = (t) => { spinTime = t; applySpin(); };
// --- prop hooks (verification only, no UI) ---------------------------------
window.__props = () => props.boxes(camera);
window.__propPositions = () => props.positions();
window.__propsDebug2 = () => props.debug();
window.__propsLocal = () => props.records.map(r => ({ name: r.spec.name, size: r.localSize, unit: +r.unit.toFixed(4) }));
window.__propsDebug = () => ({
  charRect: props.debugRect ? { ...props.debugRect } : null,
  bonePoints: 0,
  charBox: (() => {
    const b = new THREE.Box3().setFromObject(pivot);
    return { min: b.min.toArray().map(v => +v.toFixed(3)), max: b.max.toArray().map(v => +v.toFixed(3)) };
  })(),
  pivotPos: pivot ? pivot.position.toArray().map(v => +v.toFixed(3)) : null,
  camPos: camera.position.toArray().map(v => +v.toFixed(3)),
  charHeight: +charMetrics.height.toFixed(4)
});
window.__propAngles = () => props.angles();
// the projected screen rectangle of every prop (the rotation applied)
window.__propRects = () => props.screenRects(camera);
// calibration helpers (verification only)
window.__setPropOrient = (name, r) => props.setOrient(name, r);
window.__propUnitExtents = () => props.unitExtents(camera);
window.__setPropScale = (name, scale, unlock) => props.setScale(name, scale, unlock);
window.__setPropAnchor = (name, x, y) => props.setAnchor(name, x, y);
// refit the props against the current character height (calibration)
window.__refitProps = () => {
  measureCharSilhouetteHeight();
  props.fitToFrame(camera, charScreenH, CAM.currentPull || 1);
  return { charScreenH: +charScreenH.toFixed(5) };
};
// the character's apparent height on screen, from her bones - the same
// measure the props are sized against
window.__charScreenH = () => +charScreenH.toFixed(5);
// her apparent height and silhouette, measured again on the pixels (the
// reference the props are sized against)
window.__charSilRef = () => {
  const h = measureCharSilhouetteHeight();
  return { h: +h.toFixed(5), rect: charScreenRect };
};
// the character's silhouette on screen, measured on the pixels: the cabin
// and the props are hidden and the background is cleared, so what is left
// is the character alone
window.__charSil = () => new Promise((resolve) => {
  const vis = props.records.map(r => r.root.visible);
  props.records.forEach(r => { r.root.visible = false; });
  const cabinVis = cabin.visible;
  const starsVis = stars ? stars.visible : false;
  const bg = scene.background;
  cabin.visible = false;
  if (stars) stars.visible = false;   // the stars are bright dots all over the frame
  scene.background = new THREE.Color(0x000000);
  renderer.render(scene, camera);
  const w = renderer.domElement.width, h = renderer.domElement.height;
  const src = new Image();
  src.crossOrigin = 'anonymous';
  const restore = () => {
    props.records.forEach((r, i) => { r.root.visible = vis[i]; });
    cabin.visible = cabinVis;
    if (stars) stars.visible = starsVis;
    scene.background = bg;
    renderer.render(scene, camera);
  };
  src.onload = () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 18 || d[i+1] > 18 || d[i+2] > 18) {
        const p = i / 4, px = p % w, py = (p / w) | 0;
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (py < y0) y0 = py; if (py > y1) y1 = py;
        n++;
      }
    }
    restore();
    if (n < 200) return resolve(null);
    resolve({ cx: +((x0+x1)/2/w).toFixed(4), cy: +((y0+y1)/2/h).toFixed(4),
              w: +((x1-x0)/w).toFixed(4), h: +((y1-y0)/h).toFixed(4),
              areaFrac: +(n / (w * h)).toFixed(5), n });
  };
  src.onerror = () => { restore(); resolve(null); };
  src.src = renderer.domElement.toDataURL('image/png');
});
window.__propState = () => ({
  count: props.records.length,
  ready: props.records.filter(r => r.ready).length,
  names: props.records.map(r => r.spec.name),
  charHeight: +charMetrics.height.toFixed(4)
});
window.__setPropTime = (t) => { propTime = t; updateProps(); };
// silhouette of one prop alone: the cabin, the character and the other
// props are hidden and the background is cleared, so what is left on the
// canvas is exactly the prop - that gives its real screen share
window.__propSil = (name) => new Promise((resolve) => {
  const rec = props.records.find(r => r.spec.name === name);
  if (!rec || !rec.ready) return resolve(null);
  const vis = props.records.map(r => r.root.visible);
  props.records.forEach(r => { r.root.visible = (r === rec); });
  const cabinVis = cabin.visible;
  const charVis = pivot ? pivot.visible : false;
  const bg = scene.background;
  cabin.visible = false;
  if (pivot) pivot.visible = false;
  scene.background = new THREE.Color(0x000000);
  renderer.render(scene, camera);
  const w = renderer.domElement.width, h = renderer.domElement.height;
  const src = new Image();
  src.crossOrigin = 'anonymous';
  const restore = () => {
    props.records.forEach((r, i) => { r.root.visible = vis[i]; });
    cabin.visible = cabinVis;
    if (pivot) pivot.visible = charVis;
    scene.background = bg;
    renderer.render(scene, camera);
  };
  src.onload = () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i+1], b = d[i+2];
      if (r > 26 || g > 26 || b > 26) {
        const p = i / 4, px = p % w, py = (p / w) | 0;
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (py < y0) y0 = py; if (py > y1) y1 = py;
        n++;
      }
    }
    restore();
    if (n < 40) return resolve(null);
    resolve({ cx: +((x0+x1)/2/w).toFixed(4), cy: +((y0+y1)/2/h).toFixed(4),
              w: +((x1-x0)/w).toFixed(4), h: +((y1-y0)/h).toFixed(4),
              areaFrac: +(n / (w * h)).toFixed(5), n });
  };
  src.onerror = () => { restore(); resolve(null); };
  src.src = renderer.domElement.toDataURL('image/png');
});
window.__spinSpec = () => ({
  x: { ampDeg: +(SPIN.x.amp * 180 / Math.PI).toFixed(2), period: SPIN.x.period, phase: SPIN.x.phase },
  y: { ampDeg: +(SPIN.y.amp * 180 / Math.PI).toFixed(2), period: SPIN.y.period, phase: SPIN.y.phase },
  z: { ampDeg: +(SPIN.z.amp * 180 / Math.PI).toFixed(2), period: SPIN.z.period, phase: SPIN.z.phase },
  centre: centreRef.toArray().map(v => +v.toFixed(4))
});
// hide the cabin so the character can be measured on its own
window.__setCabin = (v) => { cabin.visible = !!v; };
// silhouette of the character alone: warm hair OR suit pixels
window.__sil = () => new Promise((resolve) => {
  const w = renderer.domElement.width, h = renderer.domElement.height;
  const src = new Image();
  src.crossOrigin = 'anonymous';
  src.onload = () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i+1], b = d[i+2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const sat = mx - mn;
      const warm = (r > 110 && r - b > 70 && sat > 60 && g < r);
      const suit = (sat > 60 && ((r > 90 && b > 95 && g < r * 0.8) || (b > 130 && g > 120 && r < 120 && b - r > 60)));
      if (warm || suit) {
        const p = i / 4, px = p % w, py = (p / w) | 0;
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (py < y0) y0 = py; if (py > y1) y1 = py;
        n++;
      }
    }
    if (n < 200) return resolve(null);
    resolve({ cx: +((x0+x1)/2/w).toFixed(4), cy: +((y0+y1)/2/h).toFixed(4),
              w: +((x1-x0)/w).toFixed(4), h: +((y1-y0)/h).toFixed(4), n });
  };
  src.onerror = () => resolve(null);
  src.src = renderer.domElement.toDataURL('image/png');
});

// head-localisation helper: finds the largest connected blob of "copper hair"
// pixels, which is the most reliable landmark on both the reference video and
// this page (the suit colour is ambiguous against the spaceship interior).
window.__measureHead = () => new Promise((resolve) => {
  const w = renderer.domElement.width, h = renderer.domElement.height;
  const src = new Image();
  src.crossOrigin = 'anonymous';
  src.onload = () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const r = d[i*4], g = d[i*4+1], b = d[i*4+2];
      const sat = Math.max(r,g,b) - Math.min(r,g,b);
      if (r > 130 && r - b > 70 && g > 25 && g < 130 && sat > 90) mask[i] = 1;
    }
    // largest connected component (iterative flood fill)
    const seen = new Uint8Array(w * h);
    let best = null;
    for (let s0 = 0; s0 < w * h; s0++) {
      if (!mask[s0] || seen[s0]) continue;
      const stack = [s0]; seen[s0] = 1;
      let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      while (stack.length) {
        const j = stack.pop();
        const y = (j / w) | 0, x = j % w;
        n++;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0   && mask[j-1]   && !seen[j-1])   { seen[j-1] = 1;   stack.push(j-1); }
        if (x < w-1 && mask[j+1]   && !seen[j+1])   { seen[j+1] = 1;   stack.push(j+1); }
        if (y > 0   && mask[j-w]   && !seen[j-w])   { seen[j-w] = 1;   stack.push(j-w); }
        if (y < h-1 && mask[j+w]   && !seen[j+w])   { seen[j+w] = 1;   stack.push(j+w); }
      }
      if (n > 80 && (!best || n > best.n)) best = { n, x0, x1, y0, y1 };
    }
    if (!best) return resolve(null);
    resolve({ cx: (best.x0+best.x1)/2/w, cy: (best.y0+best.y1)/2/h,
              w: (best.x1-best.x0)/w, h: (best.y1-best.y0)/h, n: best.n });
  };
  src.onerror = () => resolve(null);
  src.src = renderer.domElement.toDataURL('image/png');
});
window.__phase = () => (frozen ? frozenPhase : elapsed % duration);
