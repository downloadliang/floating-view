// Procedural spaceship-cabin backdrop for the "girl floating" page.
//
// Everything here is generated at runtime from plain geometry + canvas
// textures: no external assets, no network requests, no UI.
//
// The layout follows the reference recording (floating.mp4): a warm beige
// metal cabin seen down its length, a long window on each side wall, a wide
// window in the back wall flanked by banks of cyan HUD screens, and the
// character floating in the middle of the cabin, in front of all of it.
//
// (Using a frame of the reference video as a background plate was evaluated
// and rejected: the frame contains the character, and removing her leaves a
// clearly visible ghost - her dark armour sits against a dark window, so no
// colour key can separate them. See README "已知落差".)
import * as THREE from 'three';

export const CABIN = {
  hw: 1.10,        // corridor half width (side walls at x = +/- hw)
  floorY: -0.55,   // deck level
  ceilY: 1.50,     // ceiling level
  backZ: -1.95,    // back wall
  frontZ: 3.60,    // walls continue behind the camera (the camera may
                    // retreat up to ~3.1 on very narrow windows)
  winZ0: -1.30,    // side window, near end
  winZ1: 0.55,     // side window, far end
  winY0: 0.05,
  winY1: 1.10
};

const rnd = (() => {
  let s = 20240517;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
})();

const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- textures

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d') };
}

function tex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// --- painted hull plating: blocks, seams, rivets, stains, stencils ---------
function hullTexture() {
  const { c, x } = canvas(1024, 1024);
  x.fillStyle = '#6f6b63';
  x.fillRect(0, 0, 1024, 1024);

  // irregular panel blocks in slightly different tones
  for (let i = 0; i < 70; i++) {
    const w = 70 + rnd() * 230, h = 60 + rnd() * 190;
    const px = rnd() * 1024, py = rnd() * 1024;
    const g = 92 + Math.floor(rnd() * 40);
    x.fillStyle = 'rgb(' + g + ',' + Math.floor(g * 0.96) + ',' + Math.floor(g * 0.88) + ')';
    x.fillRect(px, py, w, h);
    // dark recess + light top edge -> reads as bevelled metal
    x.fillStyle = 'rgba(28,24,20,0.42)';
    x.fillRect(px, py + h - 3, w, 3);
    x.fillStyle = 'rgba(255,250,235,0.10)';
    x.fillRect(px, py, w, 2);
    x.strokeStyle = 'rgba(34,29,24,0.65)';
    x.lineWidth = 2.5;
    x.strokeRect(px, py, w, h);
  }

  // long seams
  x.strokeStyle = 'rgba(38,32,26,0.55)';
  x.lineWidth = 4;
  for (let i = 0; i < 10; i++) {
    const px = Math.floor(rnd() * 1024);
    x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 1024); x.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const py = Math.floor(rnd() * 1024);
    x.beginPath(); x.moveTo(0, py); x.lineTo(1024, py); x.stroke();
  }

  // rivet rows
  for (let i = 0; i < 26; i++) {
    const px = rnd() * 1024, py = rnd() * 1024;
    const len = 40 + rnd() * 140;
    const vertical = rnd() > 0.5;
    x.fillStyle = 'rgba(30,26,22,0.55)';
    for (let k = 0; k < len; k += 13) {
      const rx = vertical ? px : px + k, ry = vertical ? py + k : py;
      x.beginPath(); x.arc(rx, ry, 2.1, 0, 6.283); x.fill();
      x.fillStyle = 'rgba(240,232,214,0.16)';
      x.beginPath(); x.arc(rx - 0.8, ry - 0.8, 1.1, 0, 6.283); x.fill();
      x.fillStyle = 'rgba(30,26,22,0.55)';
    }
  }

  // hazard stripes on a few plates
  for (let i = 0; i < 4; i++) {
    const px = rnd() * 900, py = rnd() * 900, w = 90 + rnd() * 120, h = 22;
    x.save();
    x.beginPath(); x.rect(px, py, w, h); x.clip();
    x.fillStyle = '#9a7a2c';
    x.fillRect(px, py, w, h);
    x.fillStyle = '#26241f';
    for (let k = -h; k < w; k += 26) {
      x.beginPath();
      x.moveTo(px + k, py + h); x.lineTo(px + k + 13, py + h);
      x.lineTo(px + k + 13 + h, py); x.lineTo(px + k + h, py);
      x.closePath(); x.fill();
    }
    x.restore();
    x.strokeStyle = 'rgba(30,26,22,0.6)'; x.lineWidth = 2;
    x.strokeRect(px, py, w, h);
  }

  // stencil markings
  x.fillStyle = 'rgba(226,222,210,0.28)';
  x.font = 'bold 26px monospace';
  const marks = ['S-07', 'CAB 2', 'O2 84%', 'A-17', 'NO STEP'];
  for (let i = 0; i < 8; i++) {
    x.save();
    x.translate(rnd() * 960, rnd() * 960);
    x.rotate((rnd() - 0.5) * 0.25);
    x.fillText(marks[Math.floor(rnd() * marks.length)], 0, 0);
    x.restore();
  }

  // grime and scuffs
  for (let i = 0; i < 160; i++) {
    const px = rnd() * 1024, py = rnd() * 1024, r = 10 + rnd() * 60;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(26,21,16,0.20)');
    g.addColorStop(1, 'rgba(26,21,16,0)');
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  x.strokeStyle = 'rgba(240,235,220,0.10)';
  x.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    x.beginPath();
    const px = rnd() * 1024, py = rnd() * 1024;
    x.moveTo(px, py);
    x.lineTo(px + (rnd() - 0.5) * 60, py + (rnd() - 0.5) * 20);
    x.stroke();
  }
  return c;
}

// --- darker deck plating with grating --------------------------------------
function deckTexture() {
  const { c, x } = canvas(1024, 1024);
  x.fillStyle = '#3f3d3a';
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 26; i++) {
    const w = 120 + rnd() * 260, h = 120 + rnd() * 240;
    const px = rnd() * 1024, py = rnd() * 1024;
    const g = 46 + Math.floor(rnd() * 26);
    x.fillStyle = 'rgb(' + g + ',' + g + ',' + (g - 3) + ')';
    x.fillRect(px, py, w, h);
    x.strokeStyle = 'rgba(16,15,14,0.75)';
    x.lineWidth = 4;
    x.strokeRect(px, py, w, h);
  }
  // grating strips
  x.fillStyle = 'rgba(14,13,12,0.55)';
  for (let i = 0; i < 8; i++) {
    const py = rnd() * 1024;
    x.fillRect(0, py, 1024, 26);
    x.fillStyle = 'rgba(120,116,108,0.22)';
    for (let k = 0; k < 1024; k += 16) x.fillRect(k, py + 3, 8, 20);
    x.fillStyle = 'rgba(14,13,12,0.55)';
  }
  // scuffs
  for (let i = 0; i < 120; i++) {
    const px = rnd() * 1024, py = rnd() * 1024;
    x.strokeStyle = 'rgba(190,186,175,' + (0.04 + rnd() * 0.10).toFixed(2) + ')';
    x.lineWidth = 1 + rnd() * 3;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + (rnd() - 0.5) * 90, py + (rnd() - 0.5) * 30);
    x.stroke();
  }
  return c;
}

// --- what you see through a window -----------------------------------------
function spaceTexture(kind) {
  const { c, x } = canvas(1024, 1024);
  const grd = x.createLinearGradient(0, 0, 0, 1024);
  grd.addColorStop(0, '#04060d');
  grd.addColorStop(0.5, '#07121d');
  grd.addColorStop(1, '#0a1d2b');
  x.fillStyle = grd;
  x.fillRect(0, 0, 1024, 1024);

  // layered nebula
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 9; i++) {
      const px = rnd() * 1024, py = rnd() * 820, r = 90 + rnd() * 260;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      const hue = kind === 'side' ? '105,180,230' : '80,130,215';
      const a = 0.16 - layer * 0.04;
      g.addColorStop(0, 'rgba(' + hue + ',' + a.toFixed(2) + ')');
      g.addColorStop(1, 'rgba(' + hue + ',0)');
      x.fillStyle = g;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }

  // planet limb (teal earth glow) along the bottom edge of the side windows
  if (kind !== 'back') {
    const g3 = x.createRadialGradient(520, 1120, 90, 520, 1120, 620);
    g3.addColorStop(0, 'rgba(120,240,220,0.95)');
    g3.addColorStop(0.35, 'rgba(45,150,175,0.60)');
    g3.addColorStop(0.75, 'rgba(15,55,90,0.25)');
    g3.addColorStop(1, 'rgba(10,30,55,0)');
    x.fillStyle = g3;
    x.fillRect(0, 0, 1024, 1024);
    // cloud bands on the limb
    for (let i = 0; i < 26; i++) {
      const py = 760 + rnd() * 240;
      x.fillStyle = 'rgba(220,250,245,' + (0.03 + rnd() * 0.06).toFixed(2) + ')';
      x.beginPath();
      x.ellipse(520 + (rnd() - 0.5) * 700, py, 90 + rnd() * 180, 6 + rnd() * 10, 0, 0, 6.283);
      x.fill();
    }
  }

  // stars, a few with flares
  for (let i = 0; i < 900; i++) {
    const px = rnd() * 1024, py = rnd() * 1024;
    const b = 0.25 + rnd() * 0.7;
    const s = rnd() > 0.96 ? 3.0 : (rnd() > 0.8 ? 1.8 : 1.1);
    x.fillStyle = 'rgba(255,255,255,' + b.toFixed(2) + ')';
    x.fillRect(px, py, s, s);
    if (s > 2.5) {
      x.fillStyle = 'rgba(200,225,255,0.35)';
      x.fillRect(px - 4, py + 1, 11, 1);
      x.fillRect(px + 1, py - 4, 1, 11);
    }
  }
  return c;
}

// --- cyan HUD read-out for the console screens ------------------------------
function hudTexture(seed) {
  const { c, x } = canvas(512, 384);
  x.fillStyle = '#03101a';
  x.fillRect(0, 0, 512, 384);
  // grid
  x.strokeStyle = 'rgba(70,225,255,0.20)';
  x.lineWidth = 1;
  for (let i = 16; i < 512; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 384); x.stroke(); }
  for (let i = 12; i < 384; i += 24) { x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
  const cyan = 'rgba(130,240,255,0.88)';

  // radar scope
  const cx = 150 + (seed % 3) * 24, cy = 150, r = 74;
  x.strokeStyle = cyan; x.lineWidth = 3;
  x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.stroke();
  x.lineWidth = 2;
  x.beginPath(); x.arc(cx, cy, r * 0.62, 0, 6.283); x.stroke();
  x.beginPath(); x.arc(cx, cy, r * 0.3, 0, 6.283); x.stroke();
  x.beginPath();
  x.moveTo(cx - r - 14, cy); x.lineTo(cx + r + 14, cy);
  x.moveTo(cx, cy - r - 14); x.lineTo(cx, cy + r + 14);
  x.stroke();
  // sweep + blips
  const a0 = seed * 1.1;
  x.strokeStyle = 'rgba(130,240,255,0.55)'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(cx, cy);
  x.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); x.stroke();
  x.fillStyle = 'rgba(160,250,255,0.95)';
  for (let i = 0; i < 5; i++) {
    const a = a0 + i * 1.2, rr = r * (0.25 + (i * 0.17) % 0.7);
    x.fillRect(cx + Math.cos(a) * rr - 2, cy + Math.sin(a) * rr - 2, 4, 4);
  }

  // bar read-outs
  for (let i = 0; i < 6; i++) {
    const w = 30 + ((seed * 13 + i * 37) % 130);
    x.fillStyle = 'rgba(90,210,240,0.35)';
    x.fillRect(300, 40 + i * 46, 180, 14);
    x.fillStyle = i % 3 === 0 ? 'rgba(255,150,60,0.9)' : cyan;
    x.fillRect(300, 40 + i * 46, w, 14);
  }
  // small square indicators
  x.fillStyle = cyan;
  for (let i = 0; i < 10; i++) {
    x.fillRect(300 + i * 18, 330, 10, 10);
  }
  x.fillStyle = 'rgba(255,150,60,0.9)';
  x.fillRect(340, 328, 34, 14);
  return c;
}

// --- small equipment display ----------------------------------------------
function miniScreenTexture(seed) {
  const { c, x } = canvas(256, 128);
  x.fillStyle = '#05161c';
  x.fillRect(0, 0, 256, 128);
  x.strokeStyle = 'rgba(80,220,200,0.5)';
  x.lineWidth = 2;
  x.beginPath();
  for (let i = 0; i <= 256; i += 4) {
    const y = 64 + Math.sin(i * 0.08 + seed) * 26 * Math.sin(i * 0.013);
    i === 0 ? x.moveTo(i, y) : x.lineTo(i, y);
  }
  x.stroke();
  x.fillStyle = 'rgba(120,235,210,0.8)';
  x.font = 'bold 20px monospace';
  x.fillText(['O2 96%', 'PWR 78', 'CO2 04', 'TMP 21C'][seed % 4], 10, 26);
  return c;
}

// ---------------------------------------------------------------- helpers

function box(w, h, d, mat, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  return m;
}

function panel(w, h, mat) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

function tube(points, radius, mat, seg) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg || 32, radius, 6, false), mat);
}

// ---------------------------------------------------------------- builder

export function buildCabin(scene) {
  const C = CABIN;
  const cabin = new THREE.Group();
  cabin.name = 'cabin';

  const hull = new THREE.MeshStandardMaterial({
    map: tex(hullTexture(), [2, 2]), color: 0x8c877d, roughness: 0.88, metalness: 0.16
  });
  const hullDark = new THREE.MeshStandardMaterial({
    map: tex(hullTexture(), [1, 1]), color: 0x55524c, roughness: 0.92, metalness: 0.18
  });
  const deck = new THREE.MeshStandardMaterial({
    map: tex(deckTexture(), [3, 6]), color: 0xb0aba2, roughness: 0.92, metalness: 0.14
  });
  const metal = new THREE.MeshStandardMaterial({ color: 0x474440, roughness: 0.42, metalness: 0.78 });
  const metalDark = new THREE.MeshStandardMaterial({ color: 0x24221f, roughness: 0.55, metalness: 0.7 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x171615, roughness: 0.96, metalness: 0.04 });
  const copper = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.45, metalness: 0.8 });
  const lampWarm = new THREE.MeshStandardMaterial({
    color: 0xfff2da, emissive: 0xffe3b4, emissiveIntensity: 1.05, roughness: 0.35
  });
  const accent = new THREE.MeshStandardMaterial({
    color: 0xffb066, emissive: 0xff7a26, emissiveIntensity: 1.3, roughness: 0.5
  });
  const accentBlue = new THREE.MeshStandardMaterial({
    color: 0x9fe4ff, emissive: 0x3ac0ff, emissiveIntensity: 1.4, roughness: 0.5
  });
  const ledGreen = new THREE.MeshStandardMaterial({
    color: 0x9dffbe, emissive: 0x35e06a, emissiveIntensity: 1.1, roughness: 0.4
  });
  const ledRed = new THREE.MeshStandardMaterial({
    color: 0xffc2c2, emissive: 0xff2f2f, emissiveIntensity: 1.1, roughness: 0.4
  });
  const spaceSide = new THREE.MeshStandardMaterial({
    map: tex(spaceTexture('side')), emissiveMap: tex(spaceTexture('side')),
    emissive: 0xffffff, emissiveIntensity: 1.15, color: 0x000000,
    roughness: 1, metalness: 0, side: THREE.DoubleSide
  });
  const spaceBack = new THREE.MeshStandardMaterial({
    map: tex(spaceTexture('back')), emissiveMap: tex(spaceTexture('back')),
    emissive: 0xffffff, emissiveIntensity: 1.05, color: 0x000000,
    roughness: 1, metalness: 0, side: THREE.DoubleSide
  });

  const len = C.frontZ - C.backZ;
  const midZ = (C.frontZ + C.backZ) / 2;
  const wallH = C.ceilY - C.floorY;

  // ---- deck --------------------------------------------------------------
  const floor = panel(2 * C.hw, len, deck);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, C.floorY, midZ);
  cabin.add(floor);

  // ---- ceiling -----------------------------------------------------------
  const ceiling = panel(2 * C.hw, len, hullDark);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, C.ceilY, midZ);
  cabin.add(ceiling);

  for (let z = C.backZ + 0.35; z < C.frontZ; z += 0.75) {
    cabin.add(box(2 * C.hw - 0.02, 0.06, 0.12, metal, 0, C.ceilY - 0.03, z));
  }
  // warm strip lights along both ceiling edges
  for (const s of [-1, 1]) {
    cabin.add(box(0.11, 0.04, len - 0.2, lampWarm, s * 0.84, C.ceilY - 0.06, midZ));
    cabin.add(box(0.17, 0.07, len - 0.2, metalDark, s * 0.84, C.ceilY - 0.03, midZ));
    // short lamp housings
    for (let z = C.backZ + 0.6; z < C.frontZ; z += 1.2) {
      cabin.add(box(0.22, 0.05, 0.30, metal, s * 0.84, C.ceilY - 0.10, z));
    }
  }
  // ceiling vents and cable trays
  for (const z of [C.backZ + 0.9, -0.6, 1.0]) {
    cabin.add(box(1.0, 0.10, 0.55, metalDark, 0, C.ceilY - 0.05, z));
    for (let i = -4; i <= 4; i++) {
      cabin.add(box(0.05, 0.06, 0.5, metal, i * 0.11, C.ceilY - 0.09, z));
    }
  }
  for (const s of [-1, 1]) {
    cabin.add(box(0.13, 0.09, len - 0.6, metalDark, s * 0.30, C.ceilY - 0.07, midZ));
    // hanging cables
    cabin.add(tube([
      [s * 0.30, C.ceilY - 0.12, 0.9],
      [s * 0.26, C.ceilY - 0.30, 0.75],
      [s * 0.22, C.ceilY - 0.22, 0.55],
      [s * 0.20, C.ceilY - 0.10, 0.35]
    ], 0.018, rubber, 18));
  }

  // ---- side walls --------------------------------------------------------
  for (const s of [-1, 1]) {
    const x = s * C.hw;
    const wz0 = C.winZ0, wz1 = C.winZ1, wy0 = C.winY0, wy1 = C.winY1;

    const below = panel(len, wy0 - C.floorY, hull);
    below.rotation.y = -s * Math.PI / 2;
    below.position.set(x, (C.floorY + wy0) / 2, midZ);
    cabin.add(below);

    const above = panel(len, C.ceilY - wy1, hull);
    above.rotation.y = -s * Math.PI / 2;
    above.position.set(x, (wy1 + C.ceilY) / 2, midZ);
    cabin.add(above);

    const frontLen = C.frontZ - wz1;
    const front = panel(frontLen, wallH, hull);
    front.rotation.y = -s * Math.PI / 2;
    front.position.set(x, C.floorY + wallH / 2, wz1 + frontLen / 2);
    cabin.add(front);

    const backLen = wz0 - C.backZ;
    const back = panel(backLen, wallH, hull);
    back.rotation.y = -s * Math.PI / 2;
    back.position.set(x, C.floorY + wallH / 2, C.backZ + backLen / 2);
    cabin.add(back);

    // window frame
    const frameIn = x - s * 0.03;
    const winW = wz1 - wz0, winH = wy1 - wy0, winC = (wz0 + wz1) / 2;
    cabin.add(box(0.07, 0.10, winW + 0.14, metal, frameIn, wy1, winC));
    cabin.add(box(0.07, 0.10, winW + 0.14, metal, frameIn, wy0, winC));
    cabin.add(box(0.07, winH, 0.10, metal, frameIn, (wy0 + wy1) / 2, wz0));
    cabin.add(box(0.07, winH, 0.10, metal, frameIn, (wy0 + wy1) / 2, wz1));
    // frame bolts
    for (let k = 0; k < 8; k++) {
      const zz = lerp(wz0, wz1, k / 7);
      cabin.add(box(0.03, 0.04, 0.04, metalDark, frameIn - s * 0.02, wy1, zz));
      cabin.add(box(0.03, 0.04, 0.04, metalDark, frameIn - s * 0.02, wy0, zz));
    }

    // space seen through the window
    const view = panel(winW + 0.6, winH + 0.6, spaceSide);
    view.rotation.y = -s * Math.PI / 2;
    view.position.set(x + s * 0.30, (wy0 + wy1) / 2, winC);
    cabin.add(view);

    // hull ribs
    for (let z = C.backZ + 0.5; z < C.frontZ; z += 0.9) {
      cabin.add(box(0.05, wallH, 0.16, metalDark, x - s * 0.02, C.floorY + wallH / 2, z));
    }

    // equipment racks with small displays and indicator LEDs
    for (let i = 0; i < 3; i++) {
      const z = [-1.75, -0.60, 0.55][i];
      cabin.add(box(0.16, 0.52, 0.42, metal, x - s * 0.08, C.floorY + 0.34, z));
      const scr = panel(0.20, 0.13, new THREE.MeshStandardMaterial({
        map: tex(miniScreenTexture(i + (s > 0 ? 1 : 3))),
        emissiveMap: tex(miniScreenTexture(i + (s > 0 ? 1 : 3))),
        emissive: 0xffffff, emissiveIntensity: 1.2, color: 0x000000, roughness: 0.6
      }));
      scr.rotation.y = -s * Math.PI / 2;
      scr.position.set(x - s * 0.165, C.floorY + 0.44, z);
      cabin.add(scr);
      cabin.add(box(0.03, 0.035, 0.035, ledGreen, x - s * 0.17, C.floorY + 0.56, z - 0.12));
      cabin.add(box(0.03, 0.035, 0.035, ledRed, x - s * 0.17, C.floorY + 0.56, z + 0.12));
    }

    // pipe run + conduit
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, len - 0.4, 10), metal);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x - s * 0.09, C.floorY + 0.38, midZ);
    cabin.add(pipe);
    const pipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, len - 0.9, 8), copper);
    pipe2.rotation.x = Math.PI / 2;
    pipe2.position.set(x - s * 0.09, C.floorY + 0.50, midZ);
    cabin.add(pipe2);
    // pipe clamps
    for (let z = C.backZ + 0.6; z < C.frontZ; z += 1.1) {
      cabin.add(box(0.05, 0.10, 0.05, metalDark, x - s * 0.07, C.floorY + 0.38, z));
    }
    // cable bundle drooping from the ceiling to the racks
    cabin.add(tube([
      [x - s * 0.10, C.ceilY - 0.12, -0.2],
      [x - s * 0.16, C.ceilY - 0.45, -0.45],
      [x - s * 0.12, C.ceilY - 0.70, -0.62],
      [x - s * 0.13, C.floorY + 0.62, -0.72]
    ], 0.016, rubber, 22));
  }

  // ---- back wall ---------------------------------------------------------
  const bw = C.hw;
  const bx0 = -0.78, bx1 = 0.78, by0 = 0.00, by1 = 1.28;
  const backWall = (w, h, cx, cy) => {
    const p = panel(w, h, hull);
    p.position.set(cx, cy, C.backZ);
    return p;
  };
  cabin.add(backWall(bw - bx1, wallH, (bw + bx1) / 2, C.floorY + wallH / 2));
  cabin.add(backWall(bx1 + bw, wallH, (-bw - bx1) / 2, C.floorY + wallH / 2));
  cabin.add(backWall(bx1 - bx0, by0 - C.floorY, 0, (C.floorY + by0) / 2));
  cabin.add(backWall(bx1 - bx0, C.ceilY - by1, 0, (by1 + C.ceilY) / 2));

  // back window frame + space
  cabin.add(box(bx1 - bx0 + 0.16, 0.09, 0.10, metal, 0, by1, C.backZ + 0.05));
  cabin.add(box(bx1 - bx0 + 0.16, 0.09, 0.10, metal, 0, by0, C.backZ + 0.05));
  cabin.add(box(0.09, by1 - by0, 0.10, metal, bx0, (by0 + by1) / 2, C.backZ + 0.05));
  cabin.add(box(0.09, by1 - by0, 0.10, metal, bx1, (by0 + by1) / 2, C.backZ + 0.05));
  const backView = panel(2.6, 2.1, spaceBack);
  backView.position.set(0, 0.58, C.backZ - 0.35);
  cabin.add(backView);

  // console banks with cyan screens, flanking the back window
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * 0.94, 0, C.backZ + 0.16);
    g.rotation.y = -s * 0.38;
    g.add(box(0.40, 1.14, 0.14, metalDark, 0, 0.55, 0));
    g.add(box(0.44, 0.06, 0.18, metal, 0, 1.13, 0));
    for (let i = 0; i < 3; i++) {
      const t = tex(hudTexture(i + (s > 0 ? 1 : 4)));
      const scr = panel(0.32, 0.27, new THREE.MeshStandardMaterial({
        map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.5,
        color: 0x000000, roughness: 0.6
      }));
      scr.position.set(0, 0.90 - i * 0.36, 0.075);
      g.add(scr);
    }
    // small knobs and LEDs on the console frame
    g.add(box(0.045, 0.045, 0.02, ledGreen, -0.15, 1.01, 0.08));
    g.add(box(0.045, 0.045, 0.02, accent, 0.15, 1.01, 0.08));
    cabin.add(g);
  }

  // overhead light bar above the back window
  cabin.add(box(1.3, 0.07, 0.10, lampWarm, 0, 1.34, C.backZ + 0.10));
  cabin.add(box(1.42, 0.10, 0.14, metalDark, 0, 1.37, C.backZ + 0.12));

  // storage rack on the left of the back wall
  for (let i = 0; i < 3; i++) {
    const y = C.floorY + 0.18 + i * 0.28;
    cabin.add(box(0.34, 0.03, 0.5, metal, -0.86, y, C.backZ + 0.22));
    const crate = box(0.22 + rnd() * 0.08, 0.16, 0.3, metalDark,
      -0.86 + (rnd() - 0.5) * 0.04, y + 0.10, C.backZ + 0.22);
    cabin.add(crate);
  }
  for (const dx of [-0.17, 0.17]) {
    cabin.add(box(0.03, 0.86, 0.03, metal, -0.86 + dx, C.floorY + 0.46, C.backZ + 0.45));
  }

  // ---- deck clutter ------------------------------------------------------
  const crate = new THREE.Group();
  crate.position.set(0.74, C.floorY, 0.72);
  crate.rotation.y = -0.28;
  crate.add(box(0.40, 0.30, 0.54, metalDark, 0, 0.15, 0));
  crate.add(box(0.36, 0.03, 0.50, metal, 0, 0.31, 0));
  crate.add(box(0.10, 0.03, 0.06, accent, 0, 0.33, 0.18));
  crate.add(box(0.08, 0.03, 0.06, ledGreen, -0.10, 0.33, -0.16));
  cabin.add(crate);

  const bench = new THREE.Group();
  bench.position.set(-0.76, C.floorY, 0.48);
  bench.rotation.y = 0.22;
  bench.add(box(0.36, 0.16, 0.90, metalDark, 0, 0.09, 0));
  bench.add(box(0.30, 0.02, 0.84, rubber, 0, 0.18, 0));
  bench.add(box(0.30, 0.02, 0.20, accent, 0, 0.19, 0.30));
  cabin.add(bench);

  // floor guide stripes
  for (const s of [-1, 1]) {
    cabin.add(box(0.05, 0.01, len - 0.6, accent, s * 0.40, C.floorY + 0.006, midZ));
  }

  scene.add(cabin);
  return cabin;
}
