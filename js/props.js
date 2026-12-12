// Floating props for the "girl floating" page.
//
// Three props drift through the cabin next of the character: a sheet of
// paper, a pen and a spanner. They float (slow bob up and down) and they
// never stop turning - every one of them keeps a continuous three-axis
// rotation, the way loose objects behave in a zero-g cabin.
//
// No UI, no buttons: everything is driven by the same clock that plays the
// take, so the picture starts animating the moment the page is opened.
//
// Position: FIXED
// --------------
// Every prop has ONE fixed anchor: a spot in the picture (screen fractions
// of the frame) plus its own depth in front of the camera. The anchor is
// written down once and never re-picked, so the props do not hop from
// slot to slot while the character turns and drifts - they stay exactly
// where they were put, in every frame.
//
// Because the anchor is a place in the picture, the prop keeps that spot
// for every window shape: the camera pull for a narrow window moves it
// a little, but it never leaves its corner of the frame.
//
// The only movement is the vertical bob (amp ~0.04 world units): up and
// down, which is what makes a prop read as floating in zero gravity. The
// left/right and front/back position never changes.
//
// Rotation: irregular, but continuous
// -----------------------------------
// Each axis is driven by THREE sine waves with different periods and
// phases. Their sum does not repeat over a short window, so the motion
// looks random - a single sine per axis would show its period at once -
// but every term is a continuous function of time, so the angle can never
// jump between two frames. The rotation happens around the prop's own
// centre, and the three props use different wave sets.
//
// Size
// ----
// The three source models are on wildly different scales (the sheet is
// 7.9 units long, the pen 2506), so every prop is normalised first: its
// largest edge becomes 1 and its centre moves to the origin of its own
// group, so the rotation turns around the object itself.
//
// The size is then chosen from the prop's REAL silhouette: a few hundred
// points of the actual mesh are projected to the screen over a full turn,
// and the scale is set so that the average projected height equals
// sizeFrac of the character's apparent height. (An axis aligned bounding
// box would be much too pessimistic for a flat sheet or a thin tool - the
// corners of the box stick out far beyond the thing that is actually
// visible.)
//
// The size is fitted for the window shape in use, against the character's
// height in her standing pose (a fixed reference, so the props do not
// breathe with her pose).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

// --- the props ------------------------------------------------------------
//
// anchor   : fixed spot in the picture (screen fractions of the frame,
//            0,0 = top left) and the depth in front of the camera
// sizeFrac : average apparent height of the prop as a fraction of the
//            character's apparent height on screen
// bob      : vertical bob amplitude (world units) + its period/phase
// spin     : per axis, a list of sine waves (amplitude in radians,
//            period in seconds, phase in radians)
export const PROPS = [
  {
    name: 'paper',
    file: 'models/paper.glb',
    type: 'gltf',
    sizeFrac: 0.30,
    anchor: { x: 0.162, y: 0.300 },
    tz: 1.30,
    // the sheet lies flat in the XZ plane, so it is stood up (its normal
    // turns from Y to Z) and turned slightly: flat-on to the camera it
    // reads as a sheet of paper instead of a thin line
    orient: [Math.PI / 2 * 0.86, 0.0, 0.12],
    // the sheet lies diagonally in the picture, like a loose page drifting
    // in zero gravity: a flat-on sheet would need a lot of room in a
    // narrow window
    tilt: 0.70,
    // the GLB has no textures and leaves metalness at its default (1), so
    // the sheet would render as a dark blue mirror - it is given a plain
    // paper material instead
    material: { color: 0xf2ead2, metalness: 0.0, roughness: 0.88 },
    bob: { amp: 0.045, period: 6.3, phase: 0.4 },
    spin: {
      x: [
        { amp: 14.0 * Math.PI / 180, period: 7.3, phase: 0.00 },
        { amp: 9.0 * Math.PI / 180, period: 11.9, phase: 2.10 },
        { amp: 5.0 * Math.PI / 180, period: 19.7, phase: 4.40 }
      ],
      y: [
        { amp: 13.5 * Math.PI / 180, period: 9.7, phase: 1.20 },
        { amp: 8.4 * Math.PI / 180, period: 16.3, phase: 3.30 },
        { amp: 4.6 * Math.PI / 180, period: 23.1, phase: 5.60 }
      ],
      z: [
        { amp: 11.0 * Math.PI / 180, period: 6.1, phase: 0.60 },
        { amp: 7.0 * Math.PI / 180, period: 13.7, phase: 2.90 },
        { amp: 4.0 * Math.PI / 180, period: 20.3, phase: 4.20 }
      ]
    }
  },
  {
    name: 'pen',
    file: 'models/pen.fbx',
    type: 'fbx',
    sizeFrac: 0.30,
    anchor: { x: 0.900, y: 0.220 },
    tz: 1.10,
    // the pen is long (its own Y axis), so it is stood up on screen and
    // leaned a little: a pen that points at the camera is foreshortened
    // into a short stub and would have to be scaled far too small
    orient: [0.12, 0.22, 0.10],
    tilt: 0.14,
    // the FBX carries its own embedded textures (base colour, normal,
    // roughness, metalness) and they load fine, so only the metalness is
    // kept in a sane range
    material: { metalness: 0.35, roughness: 0.45 },
    bob: { amp: 0.038, period: 7.9, phase: 2.1 },
    spin: {
      x: [
        { amp: 12.0 * Math.PI / 180, period: 8.9, phase: 2.80 },
        { amp: 7.6 * Math.PI / 180, period: 15.3, phase: 0.90 },
        { amp: 4.2 * Math.PI / 180, period: 22.9, phase: 4.60 }
      ],
      y: [
        { amp: 14.0 * Math.PI / 180, period: 6.7, phase: 0.40 },
        { amp: 8.0 * Math.PI / 180, period: 12.9, phase: 2.60 },
        { amp: 4.4 * Math.PI / 180, period: 19.7, phase: 5.10 }
      ],
      z: [
        { amp: 12.5 * Math.PI / 180, period: 10.3, phase: 1.70 },
        { amp: 7.2 * Math.PI / 180, period: 17.1, phase: 4.10 },
        { amp: 3.8 * Math.PI / 180, period: 24.7, phase: 2.30 }
      ]
    }
  },
  {
    name: 'wrench',
    file: 'models/Wrench.glb',
    type: 'gltf',
    sizeFrac: 0.30,
    anchor: { x: 0.905, y: 0.780 },
    tz: 1.45,
    // the spanner is long (X) and flat (Y is its thickness): it is stood
    // up on screen with its flat face towards the camera (so the whole
    // tool is seen, not just its edge) and then leaned a little
    orient: [Math.PI / 4, Math.PI / 2, Math.PI / 4],
    tilt: 0.14,
    material: { color: 0xb8c2cc, metalness: 0.8, roughness: 0.35 },
    bob: { amp: 0.042, period: 8.7, phase: 4.0 },
    spin: {
      x: [
        { amp: 13.0 * Math.PI / 180, period: 7.7, phase: 4.90 },
        { amp: 7.8 * Math.PI / 180, period: 14.1, phase: 1.60 },
        { amp: 4.3 * Math.PI / 180, period: 21.7, phase: 3.30 }
      ],
      y: [
        { amp: 15.0 * Math.PI / 180, period: 9.3, phase: 3.10 },
        { amp: 8.6 * Math.PI / 180, period: 16.9, phase: 5.40 },
        { amp: 4.5 * Math.PI / 180, period: 23.7, phase: 0.70 }
      ],
      z: [
        { amp: 11.5 * Math.PI / 180, period: 8.3, phase: 2.40 },
        { amp: 7.4 * Math.PI / 180, period: 13.1, phase: 4.80 },
        { amp: 4.1 * Math.PI / 180, period: 20.9, phase: 1.10 }
      ]
    }
  }
];

// the cabin is a corridor: the props must stay inside these walls
const CABIN = { hw: 1.02, floorY: -0.40, ceilY: 1.40 };
// keep the props this far from the frame edge (screen fraction)
const MARGIN = 0.03;
// how many rotation samples are used to measure a prop over a full turn
const TURN_SAMPLES = 36;
// how many points of the mesh are sampled to measure the real silhouette
const PROBE_POINTS = 260;
// the small scale used to measure a prop (the linear range of the
// perspective)
const PROBE = 0.02;

// The resting orientation of a prop: the euler angles of the model,
// plus an optional tilt in the picture plane (a rotation about the depth
// axis). The tilt keeps the flat face of the prop pointing the same way
// while it leans on screen.
function applyOrient(rec) {
  const e = new THREE.Euler(rec.spec.orient[0], rec.spec.orient[1], rec.spec.orient[2], 'XYZ');
  const qb = new THREE.Quaternion().setFromEuler(e);
  const t = rec.spec.tilt || 0;
  if (t) {
    const qt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), t);
    rec.orient.quaternion.copy(qt).multiply(qb);
  } else {
    rec.orient.quaternion.copy(qb);
  }
}

export function buildProps(scene) {
  const records = [];
  let lastCamera = null;   // the camera of the last frame
  let lastCharH = 0.68;    // the character's apparent height of that frame
  const gltfLoader = new GLTFLoader();
  const fbxLoader = new FBXLoader();

  for (const spec of PROPS) {
    const root = new THREE.Group();          // world position (fixed anchor)
    const spin = new THREE.Group();          // the three-axis rotation
    const orient = new THREE.Group();        // the resting orientation
    const norm = new THREE.Group();          // normalises the model (scale)
    root.add(spin);
    spin.add(orient);
    orient.add(norm);
    scene.add(root);

    const rec = {
      spec,
      root,
      spin,
      orient,
      norm,
      model: null,
      points: [],            // a sample of the real mesh, in orient space
      scale: 0.001,          // nothing is shown before the fit
      maxScale: 0.001,       // the largest scale that still fits the frame
      anchor: { x: spec.anchor.x, y: spec.anchor.y },
      pull: 1,            // how far the camera had to retreat for the window
      ready: false
    };
    records.push(rec);

    const onLoad = (obj) => {
      if (!obj) return;
      rec.model = obj;
      // Measure the model in its own space, before it is parented. The
      // box is the size the model would occupy if it were dropped into
      // the orient group unchanged.
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const centre = box.getCenter(new THREE.Vector3());
      const unit = Math.max(size.x, size.y, size.z) || 1;
      rec.unit = unit;
      rec.localSize = size.toArray().map(v => +v.toFixed(4));

      // A sample of the real surface, in the space the model occupies.
      // The silhouette of a flat sheet or a thin tool is much smaller
      // than its bounding box, and the sample is what the size is
      // measured from.
      const pts = [];
      const v = new THREE.Vector3();
      obj.traverse(o => {
        if (!o.isMesh || !o.geometry) return;
        const pos = o.geometry.attributes.position;
        if (!pos) return;
        const step = Math.max(1, Math.ceil(pos.count / (PROBE_POINTS / 8)));
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          pts.push(v.clone());
        }
      });
      if (!pts.length) {
        for (let i = 0; i < 8; i++) {
          pts.push(new THREE.Vector3(
            i & 1 ? box.max.x : box.min.x,
            i & 2 ? box.max.y : box.min.y,
            i & 4 ? box.max.z : box.min.z));
        }
      }

      // Normalise: the largest edge becomes 1 and the centre moves to the
      // origin, so the rotation turns around the object itself. The model
      // keeps its own transform - the normalisation is a parent group, so
      // nothing is applied twice.
      norm.scale.setScalar(1 / unit);
      norm.position.set(-centre.x / unit, -centre.y / unit, -centre.z / unit);
      norm.add(obj);

      // the sample, in the space of the orient group
      rec.points = pts.map(p => p.clone().sub(centre).multiplyScalar(1 / unit));

      // The resting orientation. It is built as a quaternion so that a
      // screen plane tilt can be applied on top of it: the tilt turns the
      // prop in the picture (about the depth axis) without changing which
      // way its flat face points.
      applyOrient(rec);

      // material: the shipped GLBs have no textures, so a plain, sane
      // material is used instead of the default (which would be a dark
      // mirror, because glTF leaves metalness at 1 when it is not given)
      if (spec.material) {
        obj.traverse(o => {
          if (!o.isMesh) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          const fixed = mats.map(m => {
            const c = new THREE.MeshStandardMaterial({
              color: spec.material.color !== undefined ? spec.material.color : (m.color ? m.color.getHex() : 0xcccccc),
              metalness: spec.material.metalness !== undefined ? spec.material.metalness : m.metalness,
              roughness: spec.material.roughness !== undefined ? spec.material.roughness : m.roughness
            });
            if (m.map) c.map = m.map;
            if (m.normalMap) { c.normalMap = m.normalMap; c.normalScale = m.normalScale.clone(); }
            return c;
          });
          o.material = Array.isArray(o.material) ? fixed : fixed[0];
        });
      }
      rec.ready = true;
      // the models arrive one by one - as soon as one is in, the sizes
      // are fitted again, so every prop ends up with its final scale
      if (lastCamera) fitToFrame(lastCamera, lastCharH);
    };

    if (spec.type === 'fbx') {
      fbxLoader.load(spec.file, onLoad, undefined, (e) => console.error('prop failed:', spec.name, e));
    } else {
      gltfLoader.load(spec.file, (gltf) => onLoad(gltf.scene), undefined, (e) => console.error('prop failed:', spec.name, e));
    }
  }

  const _corner = new THREE.Vector3();
  const _fwd = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const fp = { x0: 0, x1: 0, y0: 0, y1: 0 };

  // The screen rectangle of the prop's real silhouette: the sampled points
  // of the mesh are put through the rotation and projected.
  function silhouetteRect(rec, camera, out) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const m = rec.orient.matrixWorld;
    for (let i = 0; i < rec.points.length; i++) {
      _corner.copy(rec.points[i]).applyMatrix4(m).project(camera);
      const sx = (_corner.x * 0.5 + 0.5);
      const sy = (1 - (_corner.y * 0.5 + 0.5));
      if (sx < x0) x0 = sx; if (sx > x1) x1 = sx;
      if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
    }
    out.x0 = x0; out.x1 = x1; out.y0 = y0; out.y1 = y1;
    return out;
  }

  // the world point that appears at the given screen position, tz in front
  // of the camera. The camera basis is worked out here, so the function
  // is correct no matter when it is called.
  function unproject(camera, sx, sy, tz) {
    camera.getWorldDirection(_fwd);
    _right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    _dir.copy(_fwd)
      .addScaledVector(_right, (sx - 0.5) * 2 * tanHalf * camera.aspect)
      .addScaledVector(_up, (0.5 - sy) * 2 * tanHalf)
      .normalize();
    return _dir.multiplyScalar(tz).add(camera.position);
  }

  // puts the prop at its anchor (without the bob) so the footprint can be
  // measured
  function placeAtAnchor(rec, camera) {
    const pos = unproject(camera, rec.anchor.x, rec.anchor.y, rec.spec.tz * rec.pull);
    rec.root.position.copy(pos);
    rec.root.updateMatrixWorld(true);
    return pos;
  }

  function spinAngle(waves, t, w) {
    let a = 0;
    for (const s of waves) a += s.amp * Math.sin(w * t / s.period + s.phase);
    return a;
  }

  // --- the per frame update ---------------------------------------------

  function update(t, camera, pull) {
    const w = 2 * Math.PI;
    lastCamera = camera;
    // The camera retreats on a narrow window. The props float in the same
    // cabin as the character, so they retreat with it: their distance in
    // front of the camera grows with the pull, which keeps them the same
    // size in the picture in every window shape.
    const k = pull || 1;
    let pulled = false;
    for (const rec of records) {
      if (Math.abs(rec.pull - k) > 1e-6) { rec.pull = k; pulled = true; }
    }
    if (pulled && lastCharH) fitToFrame(lastCamera, lastCharH, k);

    for (const rec of records) {
      if (!rec.ready) continue;
      const spec = rec.spec;

      // --- rotation: three sine waves per axis, summed. Continuous by
      // construction (every term is smooth in t), but the combination has
      // no visible period.
      rec.spin.rotation.x = spinAngle(spec.spin.x, t, w);
      rec.spin.rotation.y = spinAngle(spec.spin.y, t, w);
      rec.spin.rotation.z = spinAngle(spec.spin.z, t, w);

      // --- size: fixed for a given window shape. The scale was measured
      // once (over a full turn) so that the prop's average projected
      // height is sizeFrac of the character's apparent height; it is never
      // allowed to grow beyond the size that still fits the frame.
      rec.root.scale.setScalar(Math.min(rec.scale, rec.maxScale));

      // --- position: the fixed anchor, plus the vertical bob
      placeAtAnchor(rec, camera);
      const bob = spec.bob.amp * Math.sin(w * t / spec.bob.period + spec.bob.phase);
      rec.root.position.y += bob;
      // the anchor is inside the corridor by construction, but the bob can
      // push it a little - clamp it back inside the walls
      rec.root.position.x = Math.min(Math.max(rec.root.position.x, -CABIN.hw), CABIN.hw);
      rec.root.position.y = Math.min(Math.max(rec.root.position.y, CABIN.floorY), CABIN.ceilY);
      rec.root.updateMatrixWorld(true);
    }
  }

  // Measures the prop's real silhouette over a full turn. The mean height
  // is what the size is based on; the half extents around the anchor are
  // what decides how big the prop may get before it leaves the frame.
  function measure(rec, camera, w) {
    let hw = 0, hh = 0, hSum = 0;
    for (let i = 0; i < TURN_SAMPLES; i++) {
      const t = i * (24 / TURN_SAMPLES);
      rec.spin.rotation.x = spinAngle(rec.spec.spin.x, t, w);
      rec.spin.rotation.y = spinAngle(rec.spec.spin.y, t, w);
      rec.spin.rotation.z = spinAngle(rec.spec.spin.z, t, w);
      placeAtAnchor(rec, camera);
      silhouetteRect(rec, camera, fp);
      hw = Math.max(hw, Math.max(fp.x1 - rec.anchor.x, rec.anchor.x - fp.x0));
      hh = Math.max(hh, Math.max(fp.y1 - rec.anchor.y, rec.anchor.y - fp.y0));
      hSum += Math.max(fp.y1 - fp.y0, 0);
    }
    return { hAvg: hSum / TURN_SAMPLES, halfW: hw, halfH: hh, rect: fp };
  }

  // Measures every prop over a full turn and derives
  //   - the scale that gives the wanted average projected height
  //   - the largest scale that still keeps the prop inside the frame
  // Called when the window changes - the anchors never move.
  function fitToFrame(camera, charScreenH, pull) {
    const w = 2 * Math.PI;
    lastCamera = camera;
    lastCharH = charScreenH;
    const k = pull || 1;
    for (const rec of records) rec.pull = k;
    for (const rec of records) {
      if (!rec.ready) continue;
      const target = rec.spec.sizeFrac * charScreenH;

      // The size is found by measuring, not by arithmetic:
      //
      // The projected height of a prop is proportional to its scale only
      // while the prop is small compared to its distance from the camera.
      // A prop at scale 1 would stick far out of the frame, and there the
      // perspective bends the relation badly - so the measurement is
      // taken at a small probe scale (the linear range) and the result is
      // iterated, each round measuring at the scale it just computed.
      rec.root.scale.setScalar(PROBE);
      let m = measure(rec, camera, w);
      if (m.hAvg < 1e-9) continue;
      let scale = PROBE * target / m.hAvg;
      for (let it = 0; it < 3; it++) {
        rec.root.scale.setScalar(scale);
        m = measure(rec, camera, w);
        if (m.hAvg < 1e-9) break;
        const next = scale * target / m.hAvg;
        if (Math.abs(next - scale) < scale * 1e-4) { scale = next; break; }
        scale = next;
      }

      // The largest scale that still leaves the frame edge alone. The half
      // extents were measured at the candidate scale, so they are scaled
      // back to a unit scale before the limit is computed. The vertical
      // bob is reserved as well: it moves the prop up and down, and it
      // must not push it out of the frame.
      rec.root.scale.setScalar(scale);
      m = measure(rec, camera, w);
      let max = Infinity;
      const ax = rec.anchor.x, ay = rec.anchor.y;
      const bob = rec.spec.bob.amp /
        (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * rec.spec.tz * k);
      if (m.halfW > 1e-6) {
        const hw1 = m.halfW / scale;   // half width per unit of scale
        max = Math.min(max, (ax - MARGIN) / hw1);
        max = Math.min(max, (1 - MARGIN - ax) / hw1);
      }
      if (m.halfH > 1e-6) {
        const hh1 = m.halfH / scale;   // half height per unit of scale
        max = Math.min(max, (ay - MARGIN - bob) / hh1);
        max = Math.min(max, (1 - MARGIN - ay - bob) / hh1);
      }
      rec.maxScale = Math.max(max, 0.0001);
      rec.scale = Math.min(scale, rec.maxScale);
      rec.root.scale.setScalar(rec.scale);

      // the result, measured again at the final scale
      const fin = measure(rec, camera, w);
      rec.measured = {
        hAvg: +fin.hAvg.toFixed(5),
        ratio: +(fin.hAvg / charScreenH).toFixed(4),
        scale: +rec.scale.toFixed(5),
        maxScale: +rec.maxScale.toFixed(5),
        target: +target.toFixed(5)
      };
    }
  }

  // Angles of every prop (degrees) - used by the verification script
  function angles() {
    return records.map(r => ({
      name: r.spec.name,
      x: +(r.spin.rotation.x * 180 / Math.PI).toFixed(4),
      y: +(r.spin.rotation.y * 180 / Math.PI).toFixed(4),
      z: +(r.spin.rotation.z * 180 / Math.PI).toFixed(4)
    }));
  }

  // World position of every prop (the position must stay fixed)
  function positions() {
    return records.map(r => ({
      name: r.spec.name,
      x: +r.root.position.x.toFixed(5),
      y: +r.root.position.y.toFixed(5),
      z: +r.root.position.z.toFixed(5)
    }));
  }

  // The screen rectangle of every prop right now
  function screenRects(camera) {
    const rr = { x0: 0, x1: 0, y0: 0, y1: 0 };
    return records.map(r => {
      r.root.updateMatrixWorld(true);
      silhouetteRect(r, camera, rr);
      return {
        name: r.spec.name,
        ready: r.ready,
        screen: {
          x0: +rr.x0.toFixed(4), x1: +rr.x1.toFixed(4),
          y0: +rr.y0.toFixed(4), y1: +rr.y1.toFixed(4),
          w: +(rr.x1 - rr.x0).toFixed(4),
          h: +(rr.y1 - rr.y0).toFixed(4)
        }
      };
    });
  }

  // World bounding box of every prop
  function boxes(camera) {
    return records.map(r => {
      r.root.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(r.root);
      const s = b.getSize(new THREE.Vector3());
      const c = b.getCenter(new THREE.Vector3());
      return {
        name: r.spec.name,
        ready: r.ready,
        scale: +r.scale.toFixed(5),
        maxScale: +r.maxScale.toFixed(5),
        unit: r.unit ? +r.unit.toFixed(4) : null,
        size: s.toArray().map(v => +v.toFixed(4)),
        centre: c.toArray().map(v => +v.toFixed(4))
      };
    });
  }

  // --- calibration helpers (verification only) ---------------------------
  function setOrient(name, r, tilt) {
    const rec = records.find(x => x.spec.name === name);
    if (!rec) return false;
    rec.spec.orient = [r[0], r[1], r[2]];
    rec.spec.tilt = tilt === undefined ? 0 : tilt;
    applyOrient(rec);
    return true;
  }

  function setAnchor(name, x, y) {
    const rec = records.find(r => r.spec.name === name);
    if (!rec) return false;
    if (x !== undefined) { rec.anchor.x = x; rec.spec.anchor.x = x; }
    if (y !== undefined) { rec.anchor.y = y; rec.spec.anchor.y = y; }
    return true;
  }

  function setScale(name, scale, unlock) {
    const rec = records.find(x => x.spec.name === name);
    if (!rec) return false;
    rec.scale = scale;
    rec.maxScale = unlock ? Infinity : rec.maxScale;
    rec.root.scale.setScalar(Math.min(rec.scale, rec.maxScale));
    return true;
  }

  // The footprint of a prop per unit of scale, measured in the linear
  // range of the perspective (a small probe scale).
  function unitExtents(camera) {
    const w = 2 * Math.PI;
    const out = [];
    for (const rec of records) {
      if (!rec.ready) continue;
      rec.root.scale.setScalar(PROBE);
      const m = measure(rec, camera, w);
      out.push({
        name: rec.spec.name,
        hAvg: +(m.hAvg / PROBE).toFixed(6),
        halfW: +(m.halfW / PROBE).toFixed(6),
        halfH: +(m.halfH / PROBE).toFixed(6)
      });
    }
    return out;
  }

  return { records, update, angles, boxes, positions, screenRects, fitToFrame,
           setOrient, unitExtents, setScale, setAnchor,
           debug: () => records.map(r => ({
             name: r.spec.name, anchor: r.anchor,
             scale: +r.scale.toFixed(6),
             maxScale: +r.maxScale.toFixed(6),
             unit: r.unit ? +r.unit.toFixed(4) : null,
             localSize: r.localSize || null,
             points: r.points.length,
             measured: r.measured || null
           })) };
}