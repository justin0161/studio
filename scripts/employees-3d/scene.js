// The AI team, modelled in 3D. Rendered to images by render.mjs; see README.md.
// Everyone is sculpted after Morgan, the mascot and manager: a round head on a soft body with a wavy hem,
// stubby arms, thick brows, the same eyes, the same lighting and a bold outline in their own
// colour, so they read as one family.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const BRAND = "#2563eb";
// Where Maxxe's cap sits on the head (head radii): height, forward, tilt back, roll, size, how far down it comes, crown height, peak length and droop, badge width.
// Where the laptop sits: offset from the left hand, its turn, and how far the lid is open (radians back from upright).
const LAPTOP = { at: [0.08, 0.05, 0.5], rot: [0.3, -0.42, 0.08], open: 0.28, scale: 0.86 };
const CAP = { y: 0.12, z: 0, tilt: -0.12, roll: -0.05, r: 1.07, depth: 1.15, tall: 0.96, peak: 0.66, droop: 0.22, badge: 0.5, badgeAt: 0.6 };

/* Each character: build, colours, face and pose. Sizes are in head radii.
   H = body height below the head, flare = how much the hem widens, lean/sweep = how the hem drifts,
   lobes/amp = the wavy hem, line = their outline colour. */
export const CAST = {
  caspa: {
    R: 1, H: 1.45, sx: 1, flare: 0.02, lean: -0.12, sweep: -0.14, lobes: 7, amp: 0.2, rotY: 0.18, tilt: 0.04,
    body: "#f6f4fb", sheen: "#d6e4ff", iris: "#3b82f6", deep: "#1d4ed8", line: BRAND,
    eye: { e: 0.22, th: 0.235, y: 0.1, up: 1.3, low: 0.66 },
    brows: [[-0.02, 0.06], [0.06, 0.12]], mouth: "smirk", arms: [[0.25, -0.55, 1], [1, -0.2]],
  },
  pip: {
    R: 1, H: 1.45, sx: 1, flare: 0.12, lean: 0.1, sweep: -0.1, lobes: 8, amp: 0.15, rotY: 0.2, tilt: 0.03,
    body: "#c9f4e2", sheen: "#ffffff", iris: "#10a678", deep: "#0b7a58", line: "#0e9f6e",
    eye: { e: 0.26, th: 0.28, y: 0.12, up: 0.78, low: 0.5 },
    brows: [[0.06, 0.14], [-0.06, 0.14]], mouth: "open", arms: [[-0.9, 0.9], [0.55, -0.9]],
  },
  bruno: {
    R: 1.06, H: 1.5, sx: 1.12, flare: 0.08, lean: -0.06, sweep: -0.08, lobes: 9, amp: 0.13, rotY: -0.18, tilt: 0,
    body: "#ffe6ad", sheen: "#fff6dd", iris: "#a8620e", deep: "#8a4f06", line: "#d97706",
    eye: { e: 0.24, th: 0.28, y: 0.12, up: 1.12, low: 0.82 },
    brows: [[-0.04, 0.08], [0.12, 0.16]], mouth: "smile", arms: [[-0.75, -0.75], [0.7, -0.25, 0.8]],
  },
  ziggy: {
    R: 0.98, H: 1.5, sx: 1, flare: 0.16, lean: 0.16, sweep: -0.14, lobes: 7, amp: 0.18, rotY: 0.24, tilt: -0.1,
    body: "#ffd2e9", sheen: "#fff0f8", iris: "#d42a87", deep: "#a8196a", line: "#db2777",
    eye: { e: 0.29, th: 0.29, y: 0.13, up: 0.66, low: 0.6 },
    brows: [[0.12, 0.2], [-0.12, 0.2]], mouth: "grin", arms: [[-0.85, -0.4], [0.75, 0.95]],
  },
  dex: {
    R: 0.92, H: 1.8, sx: 0.96, flare: 0.06, lean: -0.08, sweep: -0.1, lobes: 8, amp: 0.14, rotY: -0.14, tilt: 0,
    body: "#d3e3ff", sheen: "#f2f7ff", iris: "#2b5ae0", deep: "#1e3a8a", line: "#2563eb",
    eye: { e: 0.24, th: 0.29, y: 0.14, up: 0.86, low: 0.36 },
    brows: [[0.04, 0.24], [-0.14, 0.17]], mouth: "o", arms: [[-0.85, -0.55], [0.75, 0.55]],
  },
  quinn: {
    R: 0.94, H: 1.6, sx: 0.98, flare: 0.08, lean: -0.08, sweep: -0.1, lobes: 8, amp: 0.15, rotY: -0.14, tilt: 0.02,
    body: "#c4f1e8", sheen: "#effdf9", iris: "#0f8a7e", deep: "#115e59", line: "#0d9488",
    eye: { e: 0.25, th: 0.29, y: 0.14, up: 0.86, low: 0.45 },
    brows: [[0.06, 0.2], [-0.08, 0.16]], mouth: "smile", arms: [[-0.85, -0.55], [0.7, 0.4, 0.9]],
  },
  millie: {
    R: 1, H: 1.45, sx: 1, flare: 0.14, lean: 0.12, sweep: -0.12, lobes: 8, amp: 0.17, rotY: 0.12, tilt: 0.07,
    body: "#ffdcc7", sheen: "#fff1e8", iris: "#d2451a", deep: "#9a3412", line: "#ea580c",
    eye: { e: 0.26, th: 0.28, y: 0.12, up: 0.9, low: 0.48, wink: "left" },
    brows: [[-0.06, 0.04], [0.14, 0.18]], mouth: "smile", arms: [[-0.85, -0.6], [0.8, 0.35]],
  },
  scout: {
    R: 0.98, H: 1.5, sx: 0.98, flare: 0.08, lean: -0.08, sweep: -0.1, lobes: 8, amp: 0.16, rotY: -0.2, tilt: -0.03,
    body: "#dccfff", sheen: "#f5f0ff", iris: "#6d28d9", deep: "#4c1d95", line: "#7c3aed",
    eye: { e: 0.25, th: 0.28, y: 0.12, up: 1.02, low: 0.55 },
    brows: [[-0.16, 0.06], [0.18, 0.05]], mouth: "smile", arms: [[-0.8, -0.6], [0.55, 0.35, 0.95]],
  },
  dot: {
    R: 0.96, H: 1.4, sx: 1, flare: 0.13, lean: 0.1, sweep: -0.12, lobes: 9, amp: 0.15, rotY: 0.16, tilt: 0.05,
    body: "#ffc0b8", sheen: "#ffe9e5", iris: "#d42020", deep: "#991b1b", line: "#dc2626",
    eye: { e: 0.27, th: 0.28, y: 0.12, up: 0.82, low: 0.52 },
    brows: [[0.08, 0.16], [-0.04, 0.16]], mouth: "open", arms: [[-0.9, 0.85], [0.6, -0.05, 0.95]],
  },
  ace: {
    R: 1, H: 1.5, sx: 1.02, flare: 0.12, lean: -0.12, sweep: -0.12, lobes: 8, amp: 0.18, rotY: -0.18, tilt: -0.05,
    body: "#a9b4ff", sheen: "#eef0ff", iris: "#3f37c9", deep: "#26206e", line: "#4f46e5",
    eye: { e: 0.26, th: 0.28, y: 0.12, up: 0.92, low: 0.74 },
    brows: [[0.07, 0.1], [0.07, 0.1]], mouth: "smile", arms: [[-0.35, -0.2, 1], [0.75, -0.55, 0.7]],
  },
  maxxe: {
    R: 1, H: 1.45, sx: 1, flare: 0.12, lean: 0.1, sweep: -0.12, lobes: 8, amp: 0.16, rotY: 0.2, tilt: 0.04,
    body: "#a5ecf7", sheen: "#ecfeff", iris: "#0e86a8", deep: "#155e75", line: "#0891b2",
    eye: { e: 0.26, th: 0.28, y: 0.12, up: 0.9, low: 0.52 },
    brows: [[0.06, 0.16], [-0.02, 0.12]], mouth: "smile", arms: [[-0.85, -0.45], [0.55, -0.1, 1]],
  },
  penny: {
    R: 0.97, H: 1.45, sx: 1, flare: 0.13, lean: 0.12, sweep: -0.12, lobes: 8, amp: 0.16, rotY: 0.18, tilt: 0.05,
    body: "#d4f28f", sheen: "#f7fee7", iris: "#5b8f0b", deep: "#3f6212", line: "#65a30d",
    eye: { e: 0.26, th: 0.28, y: 0.12, up: 0.84, low: 0.5 },
    brows: [[0.06, 0.15], [-0.04, 0.15]], mouth: "smile", arms: [[-0.85, -0.55], [0.7, 0.3, 0.9]],
  },
};

/* What each character does when you hover them: their job, acted out. Same sizes as CAST.
   arms/arms2 replace the pose (arms2 is a second frame, for a wave); prop moves the item in
   their hand: off is from the hand, at is a fixed spot on the body; rot is its rotation. */
export const ACTS = {
  caspa: { mouth: "open", arms: [[0.25, -0.55, 1], [0.45, 1, 0.3]], arms2: [[0.25, -0.55, 1], [1, 0.62, 0.3]] },
  pip: { bubble: true },
  bruno: { arms: [[-0.35, 0.25, 1], [0.35, 0.75, 0.9]], prop: { off: [-0.06, 0.16, 0.16], rot: [-0.1, -0.15, 0.06] } },
  millie: { mouth: "open", arms: [[-0.85, -0.6], [0.45, 1, 0.45]], prop: { off: [0.05, 0.16, 0.1], rot: [0.05, -0.3, -0.35] } },
  dex: { arms: [[-0.85, -0.55], [0.25, 0.7, 1]], prop: { at: [0.27, 0.12, 1.12], rot: [0, -0.15, 0.45] } },
  ziggy: { mouth: "open", arms: [[-0.85, -0.4], [0.35, 0.55, 1]], prop: { at: [0.32, -0.32, 1.02], rot: [0.2, -0.35, -1.25] } },
  scout: { arms: [[-0.35, 0.75, 1], [0.35, 0.75, 1]], prop: { at: [0, 0.14, 1.2], rot: [0, 0, 0] } },
  ace: { aim: true, eye: { wink: "left" }, arms: [[-0.2, 0.55, 1], [0.6, 0.2, 0.9]] },
  dot: { arms: [[-0.9, 0.85], [0.12, 1, 0.25]], prop: { at: [0.95, -0.06, 0.42], rot: [0.05, 0.75, -0.2] } },
  quinn: { mouth: "open", arms: [[-0.85, -0.55], [0.75, 0.75, 0.6]], prop: { at: [1.02, 0.3, 0.55], rot: [0.05, 0.45, -0.12] } },
  maxxe: { mouth: "open", sketch: true, arms: [[-0.75, 0.8, 0.5], [0.55, -0.1, 1]] },
  penny: { mouth: "open", trail: true, arms: [[-0.85, -0.55], [0.55, 0.95, 0.5]], prop: { at: [1.02, 0.4, 0.75], rot: [0.75, -0.55, 0.6] } },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ------------------------------------------------------------ the body */

// How far the hem drifts at a height (t = 0 at the head, 1 at the hem).
const drift = (c, t) => ({ x: c.lean * t * t * c.H * c.R, z: c.sweep * t * t * c.R });

function bodyGeometry(c) {
  const R = c.R, H = c.H * R, rc = 0.16 * R;
  const rAt = (t) => R * (1 + c.flare * Math.pow(t, 1.6) - 0.05 * Math.sin(Math.PI * Math.min(t * 1.4, 1)) ** 2 + 0.03 * Math.pow(t, 3));
  const pts = [];
  // the dome of the head
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * (Math.PI / 2); pts.push([R * Math.sin(a), R * Math.cos(a)]); }
  // the body, widening gently towards the hem
  for (let i = 1; i <= 60; i++) { const t = i / 60; pts.push([rAt(t), -t * (H - rc)]); }
  // a soft rounded hem, then a hollow underneath
  const rB = rAt(1);
  for (let i = 1; i <= 14; i++) { const a = (i / 14) * (Math.PI / 2); pts.push([rB - rc + rc * Math.cos(a), -(H - rc) - rc * Math.sin(a)]); }
  for (let i = 1; i <= 20; i++) { const t = i / 20; pts.push([(rB - rc) * (1 - t), -H + 0.3 * R * Math.sin((Math.PI / 2) * t)]); }
  // bottom to top, so the surface faces outwards
  let g = new THREE.LatheGeometry(pts.reverse().map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), 160);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z), phi = Math.atan2(x, z);
    // the wavy hem: rounded lobes hanging down, strongest at the bottom
    const w = clamp((-y - 0.45 * H) / (0.55 * H), 0, 1);
    const fade = clamp(r / (0.55 * R), 0, 1);
    const lobe = Math.pow(Math.abs(Math.cos((c.lobes * (phi + 0.2)) / 2)), 0.75);
    const k = w * w * (3 - 2 * w) * fade;
    y -= c.amp * R * lobe * k;
    x *= 1 + 0.05 * lobe * k; z *= 1 + 0.05 * lobe * k;
    const t = clamp(-y / H, 0, 1), d = drift(c, t);
    x = x * c.sx + d.x; z += d.z;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// A tube that is thick in the middle and tapers to soft points, like a drawn stroke.
function strokeGeometry(curve, radius, ends = 0.4) {
  const N = 40, M = 12, g = new THREE.TubeGeometry(curve, N, radius, M);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N, c = curve.getPointAt(u), f = ends + (1 - ends) * Math.pow(Math.sin(Math.PI * u), 0.6);
    for (let j = 0; j <= M; j++) {
      const k = i * (M + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(f).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------ helpers */

// Maxxe's cap badge: a white round patch with the folded M logo on it.
function capBadgeTexture() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 512;
  const x = cv.getContext("2d");
  x.fillStyle = "#ffffff"; x.beginPath(); x.arc(256, 256, 236, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "#dbe6fb"; x.lineWidth = 10; x.stroke();
  // The M, drawn on a 100-unit grid: two legs, then the two folded bands across them.
  x.save(); x.translate(256 - 150, 256 - 132); x.scale(3, 2.64);
  const poly = (fill, pts) => { x.fillStyle = fill; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  poly("#2449d1", [[0, 20], [28, 20], [28, 100], [0, 100]]);
  poly("#2d63e0", [[72, 20], [100, 20], [100, 100], [72, 100]]);
  poly("#5b4fe0", [[50, 76], [44, 62], [58, 44]]);
  poly("#2f6fe4", [[74, 0], [100, 0], [100, 24], [50, 76], [40, 62]]);
  poly("#47b2ee", [[0, 0], [26, 0], [64, 50], [50, 76], [0, 24]]);
  x.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function softTexture(color, inner = 1) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const x = cv.getContext("2d");
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color); gr.addColorStop(inner * 0.35, color); gr.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function eyeTexture(iris) {
  // An equirectangular eyeball: white with the iris facing +Z (u = 0.25, v = 0.5).
  const W = 1024, H = 512, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  x.fillStyle = "#fbfbff"; x.fillRect(0, 0, W, H);
  const cx = W * 0.25, cy = H * 0.5, ppr = W / (2 * Math.PI);
  const ri = 0.62 * ppr, rp = 0.3 * ppr;
  const c = new THREE.Color(iris);
  const lite = c.clone().lerp(new THREE.Color("#ffffff"), 0.45).getStyle(), dark = c.clone().multiplyScalar(0.45).getStyle();
  const g = x.createRadialGradient(cx, cy, rp * 0.8, cx, cy, ri);
  g.addColorStop(0, lite); g.addColorStop(0.55, c.getStyle()); g.addColorStop(0.9, dark); g.addColorStop(1, "#1a1030");
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, ri, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "rgba(255,255,255,.12)"; x.lineWidth = 2;
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * rp * 1.15, cy + Math.sin(a) * rp * 1.15); x.lineTo(cx + Math.cos(a) * ri * 0.85, cy + Math.sin(a) * ri * 0.85); x.stroke(); }
  x.fillStyle = "#0d0818"; x.beginPath(); x.arc(cx, cy, rp, 0, Math.PI * 2); x.fill();
  // a soft shadow under the upper lid
  const sh = x.createLinearGradient(0, cy - ri * 1.6, 0, cy - ri * 0.2);
  sh.addColorStop(0, "rgba(60,40,90,.35)"); sh.addColorStop(1, "rgba(60,40,90,0)");
  x.fillStyle = sh; x.fillRect(0, 0, W, cy);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function listTexture() {
  const cv = document.createElement("canvas"); cv.width = 210; cv.height = 260;
  const x = cv.getContext("2d");
  x.fillStyle = "#fffdf7"; x.fillRect(0, 0, 210, 260);
  for (let i = 0; i < 4; i++) {
    const y = 40 + i * 56;
    x.strokeStyle = "#16a34a"; x.lineWidth = 9; x.lineCap = "round"; x.lineJoin = "round";
    x.beginPath(); x.moveTo(22, y); x.lineTo(34, y + 12); x.lineTo(56, y - 12); x.stroke();
    x.fillStyle = "#cbbfa8"; x.beginPath(); x.roundRect(72, y - 6, 112 - (i % 2) * 30, 12, 6); x.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// A phone screen with a new text and a reply on its way.
function chatTexture() {
  const cv = document.createElement("canvas"); cv.width = 200; cv.height = 360;
  const x = cv.getContext("2d");
  x.fillStyle = "#fff7f7"; x.fillRect(0, 0, 200, 360);
  x.fillStyle = "#e5e7eb"; x.beginPath(); x.roundRect(16, 40, 130, 62, 18); x.fill();
  x.fillStyle = "#dc2626"; x.beginPath(); x.roundRect(54, 120, 130, 62, 18); x.fill();
  x.fillStyle = "#e5e7eb"; x.beginPath(); x.roundRect(16, 200, 110, 46, 18); x.fill();
  x.fillStyle = "#ffffff";
  for (const [cx, cy] of [[94, 151], [119, 151], [144, 151]]) { x.beginPath(); x.arc(cx, cy, 8, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = "#9ca3af"; x.beginPath(); x.roundRect(30, 62, 90, 10, 5); x.fill(); x.beginPath(); x.roundRect(30, 80, 60, 10, 5); x.fill();
  x.beginPath(); x.roundRect(30, 218, 70, 10, 5); x.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// A little website on a tablet: browser bar, menu, a big hero, a button and three cards.
function siteTexture() {
  const W = 400, H = 300, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#e2e8f0"; x.fillRect(0, 0, W, 34);
  [["#f87171", 20], ["#fbbf24", 40], ["#34d399", 60]].forEach(([col, cx]) => { x.fillStyle = col; x.beginPath(); x.arc(cx, 17, 6, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = "#ffffff"; x.beginPath(); x.roundRect(84, 8, 230, 18, 9); x.fill();
  x.fillStyle = "#1d4ed8"; x.beginPath(); x.roundRect(20, 48, 54, 14, 7); x.fill();
  x.fillStyle = "#cbd5e1"; for (const cx of [230, 280, 330]) { x.beginPath(); x.roundRect(cx, 51, 36, 9, 4.5); x.fill(); }
  const g = x.createLinearGradient(0, 74, W, 170); g.addColorStop(0, "#60a5fa"); g.addColorStop(1, "#1d4ed8");
  x.fillStyle = g; x.beginPath(); x.roundRect(18, 74, W - 36, 106, 14); x.fill();
  x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.roundRect(40, 100, 190, 18, 9); x.fill(); x.beginPath(); x.roundRect(40, 126, 130, 12, 6); x.fill();
  x.fillStyle = "#fde047"; x.beginPath(); x.roundRect(40, 148, 76, 20, 10); x.fill();
  x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.arc(320, 127, 34, 0, Math.PI * 2); x.fill();
  for (let k = 0; k < 3; k++) {
    const cx = 18 + k * 125;
    x.fillStyle = "#f1f5f9"; x.beginPath(); x.roundRect(cx, 194, 114, 90, 10); x.fill();
    x.fillStyle = ["#a5f3fc", "#ddd6fe", "#fef08a"][k]; x.beginPath(); x.roundRect(cx + 10, 204, 94, 40, 7); x.fill();
    x.fillStyle = "#cbd5e1"; x.beginPath(); x.roundRect(cx + 10, 254, 70, 9, 4.5); x.fill(); x.beginPath(); x.roundRect(cx + 10, 268, 46, 8, 4); x.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Red with white polka dots, for Dot's bow.
function dotsTexture() {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
  const x = cv.getContext("2d");
  x.fillStyle = "#e11d2e"; x.fillRect(0, 0, 256, 256);
  x.fillStyle = "#ffffff";
  for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(k * 44 + (r % 2) * 22 + 10, r * 44 + 12, 9, 0, Math.PI * 2); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function roundRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}

/* ------------------------------------------------------------ build one character */

export function build(id, { blink = false, act = 0 } = {}) {
  const A = act ? ACTS[id] : null;
  const c = A ? { ...CAST[id], arms: (act === 2 && A.arms2) || A.arms || CAST[id].arms, mouth: A.mouth ?? CAST[id].mouth, eye: { ...CAST[id].eye, ...A.eye } } : CAST[id];
  // Put the item in their hand where it goes (or where the action moves it).
  const put = (obj, hand, off, rot) => {
    const o = A?.prop;
    if (o?.at) obj.position.set(...o.at); else obj.position.copy(hand).add(V(...(o?.off ?? off)));
    obj.rotation.set(...(o?.rot ?? rot));
  };
  const group = new THREE.Group();
  const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  const skin = new THREE.MeshPhysicalMaterial({
    color: c.body, roughness: 0.4, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new THREE.Color(c.sheen),
    clearcoat: 0.4, clearcoatRoughness: 0.3, emissive: new THREE.Color(c.body), emissiveIntensity: 0.03,
  });
  const browMat = new THREE.MeshPhysicalMaterial({ color: c.deep, roughness: 0.42, clearcoat: 0.35, sheen: 0.4, sheenColor: new THREE.Color(c.iris) });
  const ink = new THREE.MeshPhysicalMaterial({ color: "#3a2348", roughness: 0.5 });

  const body = shadowy(new THREE.Mesh(bodyGeometry(c), skin));
  group.add(body);
  body.updateMatrixWorld(true);

  // Find a point on the body's surface from an angle around it (0 = facing us) and a height.
  const rc = new THREE.Raycaster();
  const surf = (th, y) => {
    const a = drift(c, clamp(-y / (c.H * c.R), 0, 1));
    const d = V(Math.sin(th), 0, Math.cos(th));
    rc.set(V(a.x, y, a.z).addScaledVector(d, 10), d.clone().negate());
    const h = rc.intersectObject(body, false)[0];
    return { p: h.point.clone(), n: (h.normal ?? h.face.normal).clone().normalize() };
  };
  const orient = (obj, n) => obj.quaternion.setFromUnitVectors(V(0, 0, 1), n);

  // Lay a flat shape onto the body like a decal: x is distance around, y is height.
  const conform = (geo, th0, y0, lift) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const s = surf(th0 + p.getX(i) / c.R, y0 + p.getY(i));
      const q = s.p.addScaledVector(s.n, lift + p.getZ(i));
      p.setXYZ(i, q.x, q.y, q.z);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const curveOn = (pts, lift) => new THREE.CatmullRomCurve3(pts.map(([th, y]) => { const s = surf(th, y); return s.p.addScaledVector(s.n, lift); }));

  /* eyes */
  const E = c.eye, e = E.e * c.R, eyeTex = eyeTexture(c.iris);
  const eyeMat = new THREE.MeshPhysicalMaterial({ map: eyeTex, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 });
  const eyes = [];
  const lidMat = skin.clone(); lidMat.clearcoat = 0; lidMat.sheen = 0.3; lidMat.color = new THREE.Color(c.body).multiplyScalar(0.93);
  for (const side of [-1, 1]) {
    const th = side * E.th, y = E.y * c.R;
    const closed = blink || (E.wink === "left" && side === -1) || (E.wink === "right" && side === 1);
    if (closed) {
      // a wink is a happy arch; a blink is a relaxed closed eye
      const happy = !blink, h = happy ? 0.07 : -0.035;
      const curve = curveOn([[th - 0.17, y - (happy ? 0.03 : 0)], [th, y + h], [th + 0.17, y - (happy ? 0.03 : 0)]], 0.012);
      group.add(new THREE.Mesh(strokeGeometry(curve, 0.034 * c.R, 0.35), ink));
      continue;
    }
    const s = surf(th, y);
    const g = new THREE.Group();
    g.position.copy(s.p).addScaledVector(s.n, -0.5 * e);
    orient(g, s.n);
    const ball = shadowy(new THREE.Mesh(new THREE.SphereGeometry(e, 48, 32), eyeMat));
    g.add(ball); eyes.push(ball);
    const lidUp = shadowy(new THREE.Mesh(new THREE.SphereGeometry(e * 1.05, 48, 24, 0, Math.PI * 2, 0, E.up), lidMat));
    const lidLow = shadowy(new THREE.Mesh(new THREE.SphereGeometry(e * 1.045, 48, 24, 0, Math.PI * 2, Math.PI - E.low, E.low), lidMat));
    // a little slant gives each of them their own look
    lidUp.rotation.z = side * ({ caspa: -0.06, bruno: -0.08, ziggy: 0.08, scout: -0.14, quinn: -0.06, dot: 0.06, ace: -0.14 }[id] ?? 0.02);
    g.add(lidUp, lidLow);
    group.add(g);
  }

  /* brows */
  if (c.brows) {
    c.brows.forEach(([slant, raise], i) => {
      // thick, arched and expressive, like the mascot's
      const side = i === 0 ? -1 : 1, th = side * (E.th + 0.02), y = (E.y + E.e * 1.5 + raise * 0.5) * c.R;
      const w = 0.2;
      const curve = curveOn([[th - w, y - slant * side * 0.35 * c.R - 0.035], [th - w * 0.35, y + 0.03], [th + w * 0.4, y + 0.025], [th + w, y + slant * side * 0.35 * c.R - 0.045]], 0.035);
      group.add(shadowy(new THREE.Mesh(strokeGeometry(curve, 0.062 * c.R, 0.45), browMat)));
    });
  }

  /* mouth */
  const my = (E.y - 0.36) * c.R;
  const dark = new THREE.MeshPhysicalMaterial({ color: "#3a0d22", roughness: 0.6 });
  const tongue = new THREE.MeshPhysicalMaterial({ color: "#ff6f91", roughness: 0.45, clearcoat: 0.3 });
  const teeth = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 0.5 });
  const flat = (shape, th0, y0, lift, mat) => group.add(new THREE.Mesh(conform(new THREE.ShapeGeometry(shape, 24), th0, y0, lift), mat));
  if (c.mouth === "open" || c.mouth === "grin") {
    const w = c.mouth === "grin" ? 0.27 : 0.2, h = c.mouth === "grin" ? 0.26 : 0.18;
    const s = new THREE.Shape();
    s.moveTo(-w, 0.02); s.quadraticCurveTo(0, -0.03, w, 0.02); s.bezierCurveTo(w * 0.9, -h, -w * 0.9, -h, -w, 0.02);
    flat(s, 0, my, 0.006, dark);
    const tg = new THREE.Shape(); tg.absellipse(0, -h * 0.62, w * 0.5, h * 0.3, 0, Math.PI * 2);
    flat(tg, 0, my, 0.01, tongue);
    if (c.mouth === "grin") { const tt = new THREE.Shape(); tt.moveTo(-w * 0.7, -0.005); tt.quadraticCurveTo(0, -0.04, w * 0.7, -0.005); tt.lineTo(w * 0.62, -0.055); tt.quadraticCurveTo(0, -0.085, -w * 0.62, -0.055); flat(tt, 0, my, 0.012, teeth); }
  } else if (c.mouth === "o") {
    const s = new THREE.Shape(); s.absellipse(0, -0.06, 0.075, 0.09, 0, Math.PI * 2);
    flat(s, 0, my, 0.006, dark);
  } else {
    const curve = c.mouth === "smirk"
      ? curveOn([[-0.2, my + 0.01], [-0.06, my - 0.04], [0.1, my - 0.035], [0.22, my + 0.045]], 0.01)
      : curveOn([[-0.17, my + 0.03], [0, my - 0.055], [0.17, my + 0.035]], 0.01);
    group.add(new THREE.Mesh(strokeGeometry(curve, 0.025 * c.R, 0.25), ink));
  }

  /* cheeks */
  const blushMat = new THREE.MeshBasicMaterial({ map: softTexture(id === "caspa" ? "rgba(150,190,255,.45)" : "rgba(255,110,140,.4)"), transparent: true, depthWrite: false });
  for (const side of id === "caspa" ? [] : [-1, 1]) {
    const geo = new THREE.PlaneGeometry(0.34, 0.2, 8, 6);
    group.add(new THREE.Mesh(conform(geo, side * (E.th + 0.25), (E.y - 0.24) * c.R, 0.004), blushMat));
  }

  /* arms */
  const hands = c.arms.map(([dx, dy, dz = 0.3], i) => {
    const side = i === 0 ? -1 : 1;
    const s = surf(side * 1.42, -0.55 * c.R);
    const dir = V(dx, dy, dz).normalize();
    const r = 0.15 * c.R, len = 0.3 * c.R;
    const arm = shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), skin));
    arm.position.copy(s.p).addScaledVector(dir, len / 2 + r * 0.1).addScaledVector(s.n, -r * 0.5);
    arm.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    group.add(arm);
    // a soft mitten of a hand
    const hand = shadowy(new THREE.Mesh(new THREE.SphereGeometry(r * 1.18, 32, 20), skin));
    hand.position.copy(s.p).addScaledVector(dir, len + r * 0.55).addScaledVector(s.n, -r * 0.5);
    hand.scale.set(1, 1.05, 0.85); hand.quaternion.copy(arm.quaternion);
    group.add(hand);
    return s.p.clone().addScaledVector(dir, len + r * 1.4);
  });

  /* signature items */
  const metal = new THREE.MeshPhysicalMaterial({ color: "#2b2838", roughness: 0.28, metalness: 0.4, clearcoat: 0.6 });
  if (id === "pip") {
    const band = shadowy(new THREE.Mesh(new THREE.TorusGeometry(c.R * 1.06, 0.05, 16, 64, Math.PI), metal));
    band.scale.x = c.sx; band.position.set(0, 0.04, -0.05); band.rotation.x = -0.12; group.add(band);
    const accent = new THREE.MeshPhysicalMaterial({ color: "#7cf5cf", roughness: 0.3, emissive: new THREE.Color("#2fd9a3"), emissiveIntensity: 0.4 });
    for (const side of [-1, 1]) {
      const cup = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 40), metal));
      cup.rotation.z = Math.PI / 2; cup.position.set(side * c.R * c.sx * 1.02, 0.02, -0.02); group.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 10, 40), accent);
      ring.rotation.y = Math.PI / 2; ring.position.set(side * (c.R * c.sx * 1.02 + 0.075), 0.02, -0.02); group.add(ring);
    }
    const mic = new THREE.CatmullRomCurve3([V(c.R * c.sx * 1.08, -0.08, 0.06), V(c.R * 1.06, -0.32, 0.55), V(0.72, -0.42, 0.98), V(0.36, -0.44, 1.12)]);
    group.add(shadowy(new THREE.Mesh(new THREE.TubeGeometry(mic, 32, 0.028, 10), metal)));
    const tip = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), metal)); tip.position.set(0.34, -0.44, 1.13); group.add(tip);
    if (A?.bubble) {
      // chatting to a customer: a speech bubble pops up
      const bub = new THREE.Group(); bub.position.set(0.78, 0.78, 0.55); bub.rotation.set(-0.1, -0.2, -0.08);
      const white = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.35, clearcoat: 0.7 });
      bub.add(shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(roundRectShape(0.62, 0.42, 0.18), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 }), white)));
      const tail = new THREE.Shape(); tail.moveTo(-0.2, -0.12); tail.lineTo(-0.3, -0.32); tail.lineTo(-0.04, -0.17); tail.closePath();
      bub.add(shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(tail, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 }), white)));
      const dotMat = new THREE.MeshPhysicalMaterial({ color: "#0e9f6e", roughness: 0.3, clearcoat: 0.6 });
      for (const x of [-0.15, 0, 0.15]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), dotMat); d.position.set(x, 0, 0.1); bub.add(d); }
      group.add(bub);
    }
  }
  if (id === "bruno") {
    const s = surf(0, -0.95 * c.R);
    const satin = new THREE.MeshPhysicalMaterial({ color: "#22306b", roughness: 0.3, sheen: 1, sheenColor: new THREE.Color("#9fb4ff"), clearcoat: 0.6 });
    const tie = new THREE.Group(); tie.position.copy(s.p).addScaledVector(s.n, 0.06); orient(tie, s.n);
    for (const side of [-1, 1]) {
      const lobe = shadowy(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), satin));
      lobe.scale.set(0.17, 0.11, 0.07); lobe.position.x = side * 0.14; lobe.rotation.z = side * 0.25; tie.add(lobe);
    }
    const knot = shadowy(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), satin)); knot.scale.set(0.06, 0.075, 0.06); knot.position.z = 0.03; tie.add(knot);
    group.add(tie);
    // a clipboard with today's list, all ticked off
    const cb = new THREE.Group(); put(cb, hands[1], [0.02, 0.12, 0.14], [-0.25, -0.45, 0.12]);
    const board = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(roundRectShape(0.5, 0.66, 0.05), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: "#8a5a2b", roughness: 0.5, clearcoat: 0.4 })));
    cb.add(board);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), new THREE.MeshBasicMaterial({ map: listTexture() })); sheet.position.set(0, -0.04, 0.045); cb.add(sheet);
    const clip = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.04), metal)); clip.position.set(0, 0.31, 0.05); cb.add(clip);
    group.add(cb);
  }
  if (id === "ziggy") {
    const lens = new THREE.MeshPhysicalMaterial({ color: "#2a1238", roughness: 0.05, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 });
    const frame = new THREE.MeshPhysicalMaterial({ color: "#ff4fa3", roughness: 0.25, clearcoat: 0.8 });
    const pts = [];
    for (const side of [-1, 1]) {
      const s = surf(side * 0.3, 0.72 * c.R);
      const geo = new THREE.ExtrudeGeometry(roundRectShape(0.36, 0.26, 0.12), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 4 });
      const m = shadowy(new THREE.Mesh(geo, lens)); m.position.copy(s.p).addScaledVector(s.n, 0.04); orient(m, s.n); m.rotateZ(side * -0.08); group.add(m);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 40), frame); rim.scale.y = 0.75; rim.position.copy(m.position).addScaledVector(s.n, 0.03); rim.quaternion.copy(m.quaternion); group.add(rim);
      pts.push(m.position.clone().addScaledVector(s.n, 0.03));
    }
    const mid = pts[0].clone().add(pts[1]).multiplyScalar(0.5).add(V(0, 0.05, 0.03));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pts[0].clone().add(V(0.15, 0.02, 0)), mid, pts[1].clone().add(V(-0.15, 0.02, 0))), 16, 0.02, 8), frame));
    // a megaphone, ready to make some noise
    const mp = new THREE.Group(); put(mp, hands[1], [0.02, 0.06, 0.1], [0.25, -0.5, -0.75]); mp.scale.setScalar(1.35);
    const shell = new THREE.MeshPhysicalMaterial({ color: "#ffd23f", roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide });
    const inner = new THREE.MeshPhysicalMaterial({ color: "#2563eb", roughness: 0.5, side: THREE.BackSide });
    const cone = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.1, 0.55, 40, 1, true), shell)); cone.position.y = 0.28; mp.add(cone);
    const coneIn = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.095, 0.54, 40, 1, true), inner); coneIn.position.y = 0.28; mp.add(coneIn);
    const lip = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 12, 48), new THREE.MeshPhysicalMaterial({ color: "#ff4fa3", roughness: 0.3, clearcoat: 0.8 })));
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.555; mp.add(lip);
    const grip = shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 6, 12), new THREE.MeshPhysicalMaterial({ color: "#2b1a4a", roughness: 0.35, clearcoat: 0.6 })));
    grip.position.set(0, 0.06, 0.1); grip.rotation.x = 0.4; mp.add(grip);
    group.add(mp);
  }
  if (id === "dex" || id === "quinn") {
    const frame = new THREE.MeshPhysicalMaterial({ color: "#1d2240", roughness: 0.25, metalness: 0.2, clearcoat: 0.9 });
    const glass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.02, transparent: true, opacity: 0.14, clearcoat: 1 });
    const centers = [];
    for (const side of [-1, 1]) {
      const s = surf(side * E.th, E.y * c.R);
      const pos = s.p.clone().addScaledVector(s.n, e * 0.82);
      const ring = shadowy(new THREE.Mesh(new THREE.TorusGeometry(e * 1.22, 0.032, 14, 56), frame)); ring.position.copy(pos); orient(ring, s.n); group.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(e * 1.2, 48), glass); disc.position.copy(pos); orient(disc, s.n); group.add(disc);
      centers.push(pos);
      const back = surf(side * 1.25, E.y * c.R + 0.05);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pos.clone().add(V(side * e * 1.2, 0.03, 0)), back.p.clone().addScaledVector(back.n, 0.25).add(V(0, 0.02, 0.15)), back.p.clone().addScaledVector(back.n, 0.02)), 16, 0.022, 8), frame));
    }
    const bridgeMid = centers[0].clone().add(centers[1]).multiplyScalar(0.5).add(V(0, 0.06, 0.04));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(centers[0].clone().add(V(e * 1.15, 0.03, 0)), bridgeMid, centers[1].clone().add(V(-e * 1.15, 0.03, 0))), 16, 0.026, 8), frame));
    // a curl of hair
    const curl = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 1.6; curl.push(V(0.02 + Math.sin(a) * 0.14 * t, c.R * 0.96 + t * 0.28 + Math.sin(a) * 0.02, Math.cos(a) * 0.1 * t - 0.05)); }
    group.add(shadowy(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 48, 0.055, 12), skin)));
    if (id === "quinn") {
      // a quote, with its lines, a total and a tick
      const paper = new THREE.Group(); put(paper, hands[1], [0.08, 0.22, 0.12], [-0.1, -0.35, -0.12]);
      const sheet = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(roundRectShape(0.46, 0.6, 0.05), { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.55, clearcoat: 0.3 })));
      paper.add(sheet);
      const ink = new THREE.MeshBasicMaterial({ color: "#94a3b8" }), teal = new THREE.MeshBasicMaterial({ color: "#0d9488" });
      [0.17, 0.08, -0.01].forEach((y, i) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(i ? 0.26 : 0.3, 0.035), ink); l.position.set(-0.03 - (i ? 0.02 : 0), y, 0.04); paper.add(l); });
      const tot = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.05), teal); tot.position.set(0.09, -0.13, 0.04); paper.add(tot);
      const badge = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32), teal); badge.position.set(-0.11, -0.15, 0.041); paper.add(badge);
      const tick = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.145, -0.15, 0.045), V(-0.12, -0.175, 0.045), V(-0.08, -0.125, 0.045)]), 12, 0.012, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
      paper.add(tick);
      group.add(paper);
    } else {
    // a magnifying glass
    const gold = new THREE.MeshPhysicalMaterial({ color: "#e8b64c", roughness: 0.2, metalness: 0.9 });
    const mg = new THREE.Group(); put(mg, hands[1], [0.12, 0.2, 0.1], [0.15, -0.4, -0.5]);
    const rim = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 16, 48), gold)); mg.add(rim);
    const len = new THREE.Mesh(new THREE.CircleGeometry(0.23, 40), new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0, transparent: true, opacity: 0.3, clearcoat: 1 })); mg.add(len);
    const handle = shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.3, 6, 12), new THREE.MeshPhysicalMaterial({ color: "#3a2a5c", roughness: 0.35, clearcoat: 0.6 })));
    handle.position.set(0, -0.44, 0); mg.add(handle);
    group.add(mg);
    }
  }
  if (id === "caspa") {
    // a baseball cap with the Maxxe M on a white patch, worn just a touch back
    const cloth = new THREE.MeshPhysicalMaterial({ color: "#2563eb", roughness: 0.62, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color("#93b8ff"), clearcoat: 0.08 });
    const peakMat = new THREE.MeshPhysicalMaterial({ color: "#1d4ed8", roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color("#7aa2ff"), clearcoat: 0.12 });
    const capG = new THREE.Group(); capG.position.set(0, CAP.y, CAP.z); capG.rotation.set(CAP.tilt, 0, CAP.roll);
    const R = c.R * CAP.r;
    const crown = shadowy(new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32, 0, Math.PI * 2, 0, CAP.depth), cloth)); crown.scale.y = CAP.tall; capG.add(crown);
    // stitched seams from the button down to the band
    const seam = new THREE.MeshPhysicalMaterial({ color: "#1e40af", roughness: 0.7 });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const pts = Array.from({ length: 12 }, (_, i) => { const th = (i / 11) * CAP.depth * 0.98; return V(Math.sin(th) * Math.sin(a) * R * 1.004, Math.cos(th) * R * CAP.tall * 1.004, Math.sin(th) * Math.cos(a) * R * 1.004); });
      capG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 6), seam));
    }
    const button = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 12), cloth)); button.scale.y = 0.55; button.position.y = R * CAP.tall; capG.add(button);
    const rimY = Math.cos(CAP.depth) * R * CAP.tall, rimR = Math.sin(CAP.depth) * R;
    // the peak: a rounded, slightly curved visor out the front
    const ps = new THREE.Shape(); ps.moveTo(-rimR * 0.8, 0);
    ps.bezierCurveTo(-rimR * 0.82, CAP.peak, rimR * 0.82, CAP.peak, rimR * 0.8, 0); ps.lineTo(-rimR * 0.8, 0);
    const pg = new THREE.ExtrudeGeometry(ps, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 32 });
    const pp = pg.attributes.position; // bend it down at the sides, like a worn-in cap
    for (let i = 0; i < pp.count; i++) { const px = pp.getX(i); pp.setZ(i, pp.getZ(i) + (px * px) * 0.3); }
    pg.computeVertexNormals();
    const peak = shadowy(new THREE.Mesh(pg, peakMat)); peak.rotation.x = Math.PI / 2 + CAP.droop; peak.position.set(0, rimY + 0.01, rimR * 0.72); capG.add(peak);
    // the badge on the front panel
    const bw = CAP.badge, bth = CAP.depth * CAP.badgeAt;
    const badge = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 48, 24, Math.PI / 2 - bw / 2, bw, bth - bw * 0.45, bw * 0.9),
      new THREE.MeshPhysicalMaterial({ map: capBadgeTexture(), transparent: true, roughness: 0.5, clearcoat: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }));
    badge.scale.y = CAP.tall; capG.add(badge);
    group.add(capG);
    // a silver laptop, open, resting on the left hand, with a website on the screen
    const alu = new THREE.MeshPhysicalMaterial({ color: "#d9dde4", metalness: 0.65, roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.2 });
    const lap = new THREE.Group();
    lap.position.copy(hands[0]).add(V(...LAPTOP.at)); lap.rotation.set(...LAPTOP.rot); lap.scale.setScalar(LAPTOP.scale);
    const LW = 1.0, LD = 0.66;
    const slab = (h) => new THREE.ExtrudeGeometry(roundRectShape(LW, LD, 0.05), { depth: h, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 });
    const base = shadowy(new THREE.Mesh(slab(0.035), alu)); base.rotation.x = -Math.PI / 2; lap.add(base);
    const keys = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.84, LD * 0.4), new THREE.MeshPhysicalMaterial({ color: "#2b2f37", roughness: 0.7 }));
    keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.0445, -LD * 0.12); lap.add(keys);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.34, LD * 0.24), new THREE.MeshPhysicalMaterial({ color: "#c6cbd3", metalness: 0.5, roughness: 0.35 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.0445, LD * 0.28); lap.add(pad);
    // the lid, hinged at the back and opened a little past upright
    const lid = new THREE.Group(); lid.position.set(0, 0.045, -LD / 2 + 0.01); lid.rotation.x = -LAPTOP.open; lap.add(lid);
    const shell = shadowy(new THREE.Mesh(slab(0.022), alu)); shell.position.set(0, LD / 2, -0.03); lid.add(shell);
    const bezel = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.96, LD * 0.94), new THREE.MeshPhysicalMaterial({ color: "#0b0d12", roughness: 0.2, clearcoat: 1 }));
    bezel.position.set(0, LD / 2, 0.001); lid.add(bezel);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.88, LD * 0.84), new THREE.MeshBasicMaterial({ map: siteTexture() }));
    screen.position.set(0, LD / 2 + 0.008, 0.003); lid.add(screen);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(0.11, 40), new THREE.MeshBasicMaterial({ map: capBadgeTexture(), transparent: true }));
    logo.position.set(0, LD / 2, -0.04); logo.rotation.y = Math.PI; lid.add(logo);
    group.add(lap);
  }
  if (id === "millie") {
    const felt = new THREE.MeshPhysicalMaterial({ color: "#5b2a91", roughness: 0.85, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color("#b48cff") });
    const beret = new THREE.Group(); beret.position.set(0.14, c.R * 0.86, -0.04); beret.rotation.set(-0.12, 0, -0.32);
    const cap = shadowy(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), felt)); cap.scale.set(c.R * 0.98, 0.3, c.R * 0.95); beret.add(cap);
    const nub = shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.08, 6, 12), felt)); nub.position.y = 0.33; beret.add(nub);
    group.add(beret);
    // an envelope, ready to send
    const env = new THREE.Group(); put(env, hands[1], [0.12, 0.08, 0.12], [0.1, -0.35, 0.25]);
    const paper = new THREE.MeshPhysicalMaterial({ color: "#fffaf3", roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color("#ffe7cf") });
    const card = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(roundRectShape(0.62, 0.42, 0.04), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), paper));
    env.add(card);
    const flapS = new THREE.Shape(); flapS.moveTo(-0.3, 0.2); flapS.lineTo(0.3, 0.2); flapS.lineTo(0, -0.04); flapS.closePath();
    const flapM = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(flapS, { depth: 0.012, bevelEnabled: false }), new THREE.MeshPhysicalMaterial({ color: "#fff1e2", roughness: 0.6 })));
    flapM.position.z = 0.045; env.add(flapM);
    const heart = new THREE.Shape(); heart.moveTo(0, -0.06); heart.bezierCurveTo(-0.11, 0.01, -0.06, 0.09, 0, 0.04); heart.bezierCurveTo(0.06, 0.09, 0.11, 0.01, 0, -0.06);
    const seal = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ color: "#e5484d", roughness: 0.35, clearcoat: 0.6 })));
    seal.position.set(0, -0.02, 0.06); env.add(seal);
    group.add(env);
  }

  if (id === "scout") {
    // a detective's hat, tipped at an angle
    const felt = new THREE.MeshPhysicalMaterial({ color: "#3b4252", roughness: 0.8, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color("#8b95ab") });
    const hat = new THREE.Group(); hat.position.set(-0.08, c.R * 0.84, -0.02); hat.rotation.set(-0.1, 0, 0.22);
    const brim = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(c.R * 0.98, c.R * 1.02, 0.05, 64), felt)); hat.add(brim);
    const crown = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(c.R * 0.5, c.R * 0.6, 0.42, 48), felt)); crown.position.y = 0.23; hat.add(crown);
    const dent = new THREE.Mesh(new THREE.SphereGeometry(c.R * 0.5, 32, 12, 0, Math.PI * 2, 0, 0.5), felt); dent.scale.y = 0.35; dent.position.y = 0.44; hat.add(dent);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(c.R * 0.605, c.R * 0.605, 0.09, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: "#c7a24a", roughness: 0.35, metalness: 0.5 }));
    band.position.y = 0.08; hat.add(band);
    group.add(hat);
    // binoculars, ready to look
    const bino = new THREE.Group(); put(bino, hands[1], [-0.02, 0.1, 0.12], [0.15, -0.5, 0.1]); bino.scale.setScalar(1.3);
    const lensMat = new THREE.MeshPhysicalMaterial({ color: "#5a8bd6", roughness: 0.05, metalness: 0.3, clearcoat: 1 });
    for (const side of [-1, 1]) {
      const barrel = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.34, 32), metal)); barrel.rotation.x = Math.PI / 2; barrel.position.x = side * 0.13; bino.add(barrel);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 32), lensMat); lens.position.set(side * 0.13, 0, 0.172); bino.add(lens);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 10, 32), new THREE.MeshPhysicalMaterial({ color: "#c7a24a", roughness: 0.3, metalness: 0.7 })); ring.position.set(side * 0.13, 0, 0.17); bino.add(ring);
    }
    const bridge = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.16), metal)); bino.add(bridge);
    group.add(bino);
  }

  if (id === "dot") {
    // a big polka-dot bow, perched on her head
    const cloth = new THREE.MeshPhysicalMaterial({ map: dotsTexture(), roughness: 0.45, sheen: 0.8, sheenColor: new THREE.Color("#ffb4b4"), clearcoat: 0.5 });
    const bow = new THREE.Group(); bow.position.set(0.34, c.R * 0.95, 0.08); bow.rotation.set(-0.25, 0.1, -0.35); bow.scale.setScalar(1.3);
    for (const side of [-1, 1]) {
      const loop = shadowy(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), cloth));
      loop.scale.set(0.26, 0.17, 0.11); loop.position.x = side * 0.24; loop.rotation.z = side * 0.32; bow.add(loop);
      const tail = shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 6, 12), cloth));
      tail.position.set(side * 0.09, -0.15, 0); tail.rotation.z = side * 0.5; bow.add(tail);
    }
    const knot = shadowy(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), cloth)); knot.scale.set(0.09, 0.1, 0.09); knot.position.z = 0.03; bow.add(knot);
    group.add(bow);
    // a phone in her hand, with a text coming in and her reply on its way
    const ph = new THREE.Group(); put(ph, hands[1], [0.06, 0.16, 0.14], [-0.15, -0.35, -0.12]);
    const caseMat = new THREE.MeshPhysicalMaterial({ color: "#b91c1c", roughness: 0.3, clearcoat: 0.9 });
    const shell = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(roundRectShape(0.34, 0.6, 0.07), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 }), caseMat));
    ph.add(shell);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.52), new THREE.MeshBasicMaterial({ map: chatTexture() })); screen.position.z = 0.058; ph.add(screen);
    group.add(ph);
    // a little ringing badge above the phone
    const badge = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 0.8 })));
    badge.position.copy(ph.position).add(V(0.17, 0.33, 0.02)); group.add(badge);
    const dotIn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), new THREE.MeshPhysicalMaterial({ color: "#ef4444", roughness: 0.3, emissive: new THREE.Color("#ef4444"), emissiveIntensity: 0.3 }));
    dotIn.position.copy(badge.position).add(V(0, 0, 0.045)); group.add(dotIn);
  }

  if (id === "ace") {
    const gold = new THREE.MeshPhysicalMaterial({ color: "#f5c542", roughness: 0.22, metalness: 0.85, clearcoat: 0.6 });
    const star = (outer, inner = outer * 0.48) => {
      const sh = new THREE.Shape();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? inner : outer, a = Math.PI / 2 + (k * Math.PI) / 5; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      sh.closePath();
      return new THREE.ExtrudeGeometry(sh, { depth: outer * 0.22, bevelEnabled: true, bevelThickness: outer * 0.08, bevelSize: outer * 0.07, bevelSegments: 3 });
    };
    // neat, side-parted hair: swept across in a smooth fringe, the look of someone who means business
    const hairMat = new THREE.MeshPhysicalMaterial({ color: "#26206e", roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15, sheen: 0.5, sheenColor: new THREE.Color("#8f8cff") });
    [[0.08, 0.07, 0.05], [0.04, 0.075, 0.06], [0.0, 0.08, 0.065], [-0.04, 0.075, 0.055], [-0.08, 0.065, 0.04]].forEach(([dy, r, hump]) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, th = -0.55 + t * 1.15, y = (0.93 - t * 0.3 + dy) * c.R;
        const sp = surf(th, Math.min(y, 0.97 * c.R));
        pts.push(sp.p.addScaledVector(sp.n, 0.02 + Math.sin(t * Math.PI) * hump));
      }
      group.add(shadowy(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 16), hairMat)));
    });
    // a sharp navy tie with a gold tie bar
    const satin = new THREE.MeshPhysicalMaterial({ color: "#1e1b4b", roughness: 0.32, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color("#6366f1"), clearcoat: 0.5 });
    const knotS = new THREE.Shape(); knotS.moveTo(-0.075, 0.05); knotS.lineTo(0.075, 0.05); knotS.lineTo(0.05, -0.06); knotS.lineTo(-0.05, -0.06); knotS.closePath();
    group.add(shadowy(new THREE.Mesh(conform(new THREE.ExtrudeGeometry(knotS, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 6 }), 0, -0.62 * c.R, 0.006), satin)));
    const blade = new THREE.Shape(); blade.moveTo(-0.045, 0); blade.lineTo(0.045, 0); blade.lineTo(0.1, -0.5); blade.lineTo(0, -0.6); blade.lineTo(-0.1, -0.5); blade.closePath();
    group.add(shadowy(new THREE.Mesh(conform(new THREE.ExtrudeGeometry(blade, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 4 }), 0, -0.69 * c.R, 0.004), satin)));
    const bar = new THREE.Shape(); bar.moveTo(-0.11, 0.014); bar.lineTo(0.11, 0.014); bar.lineTo(0.11, -0.014); bar.lineTo(-0.11, -0.014); bar.closePath();
    group.add(new THREE.Mesh(conform(new THREE.ExtrudeGeometry(bar, { depth: 0.012, bevelEnabled: false }), 0, -0.93 * c.R, 0.04), gold));
    // a gold star pin on his lapel: top marks
    const bs = surf(0.5, -0.72 * c.R);
    const badge = shadowy(new THREE.Mesh(star(0.1), gold)); badge.position.copy(bs.p).addScaledVector(bs.n, 0.02); orient(badge, bs.n); badge.rotateZ(-0.15); group.add(badge);

    // his signature tool: a crossbow, because he shoots straight
    const wood = new THREE.MeshPhysicalMaterial({ color: "#5b3a22", roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2, sheen: 0.3, sheenColor: new THREE.Color("#c08457") });
    const steel = new THREE.MeshPhysicalMaterial({ color: "#2d2a5a", roughness: 0.22, metalness: 0.7, clearcoat: 0.8 });
    const limbMat = new THREE.MeshPhysicalMaterial({ color: "#4f46e5", roughness: 0.25, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 });
    const xb = new THREE.Group();
    // the stock, from the shoulder end (x = -0.62) to the front (x = 0.5)
    const stockS = new THREE.Shape();
    stockS.moveTo(-0.62, 0.04); stockS.quadraticCurveTo(-0.64, -0.12, -0.56, -0.17); stockS.lineTo(-0.36, -0.1);
    stockS.quadraticCurveTo(-0.22, -0.05, -0.1, -0.055); stockS.lineTo(0.5, -0.035); stockS.lineTo(0.52, 0.035); stockS.lineTo(-0.3, 0.05); stockS.quadraticCurveTo(-0.5, 0.07, -0.62, 0.04);
    const stock = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(stockS, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4, curveSegments: 16 }), wood));
    stock.position.z = -0.035; xb.add(stock);
    // the rail on top, the grip and trigger underneath
    const rail = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.05), steel)); rail.position.set(0.18, 0.062, 0); xb.add(rail);
    const gripS = new THREE.Shape(); gripS.moveTo(-0.16, -0.04); gripS.lineTo(-0.05, -0.04); gripS.lineTo(-0.1, -0.24); gripS.quadraticCurveTo(-0.15, -0.27, -0.2, -0.24); gripS.closePath();
    const grip = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(gripS, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 }), wood)); grip.position.z = -0.03; xb.add(grip);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 8, 24, Math.PI), steel); guard.position.set(-0.01, -0.06, 0); guard.rotation.z = Math.PI; xb.add(guard);
    // the bow: two swept limbs at the front, gold-capped, with the string drawn back
    const front = 0.42, tips = [];
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([V(front, 0.06, 0), V(front + 0.03, 0.06, side * 0.2), V(front - 0.02, 0.06, side * 0.38), V(front - 0.12, 0.06, side * 0.5)]);
      xb.add(shadowy(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.03, 12), limbMat)));
      const cap = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), gold)); cap.position.set(front - 0.12, 0.06, side * 0.5); xb.add(cap);
      tips.push(V(front - 0.12, 0.06, side * 0.5));
    }
    const nock = V(-0.06, 0.08, 0);
    const string = new THREE.MeshPhysicalMaterial({ color: "#f1f0ff", roughness: 0.5 });
    for (const t of tips) xb.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(t, nock), 4, 0.008, 6), string));
    const hub = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 20), steel)); hub.position.set(front, 0.06, 0); xb.add(hub);
    // the bolt, loaded and ready: gold tip, red flights
    const bolt = new THREE.Group();
    const shaft = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 10), new THREE.MeshPhysicalMaterial({ color: "#e5e7eb", roughness: 0.35, clearcoat: 0.6 })));
    shaft.rotation.z = Math.PI / 2; bolt.add(shaft);
    const head = shadowy(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 16), gold)); head.rotation.z = -Math.PI / 2; head.position.x = 0.41; bolt.add(head);
    const flight = new THREE.MeshPhysicalMaterial({ color: "#ef4444", roughness: 0.45, side: THREE.DoubleSide });
    for (const a of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
      const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(0.13, 0); fs.lineTo(0.05, 0.05); fs.closePath();
      const f = new THREE.Mesh(new THREE.ShapeGeometry(fs), flight); f.position.x = -0.36; f.rotation.x = a; bolt.add(f);
    }
    bolt.position.set(0.06, 0.1, 0); xb.add(bolt);
    // held across his body, aimed up and away; when he aims, it comes up level
    // (tipped towards us so you see the bow spread wide, the way you'd draw one)
    xb.rotation.order = "ZYX";
    if (A?.aim) { xb.position.set(0.3, -0.5, 1.1); xb.rotation.set(0.75, 0.15, 0.3); }
    else { xb.position.set(0.1, -0.8, 1.08); xb.rotation.set(1.05, 0.1, 0.45); }
    xb.scale.setScalar(1.55);
    group.add(xb);
    if (A?.aim) {
      // ...and straight into the bullseye
      const target = new THREE.Group(); target.position.set(1.5, 0.5, 0.35); target.rotation.set(0, -0.55, 0.05);
      [["#ffffff", 0.36], ["#ef4444", 0.29], ["#ffffff", 0.21], ["#ef4444", 0.13], ["#f5c542", 0.06]].forEach(([col, r], k) => {
        const ring = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 48), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.5 })));
        ring.rotation.x = Math.PI / 2; ring.position.z = k * 0.012; target.add(ring);
      });
      const hit = new THREE.Group(); hit.position.set(0, 0, 0.06);
      const hs = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 10), new THREE.MeshPhysicalMaterial({ color: "#e5e7eb", roughness: 0.35 })));
      hs.rotation.x = Math.PI / 2; hs.position.z = 0.17; hit.add(hs);
      for (const a of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
        const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(0, 0.12); fs.lineTo(0.05, 0.04); fs.closePath();
        const f = new THREE.Mesh(new THREE.ShapeGeometry(fs), flight); f.position.z = 0.22; f.rotation.set(-Math.PI / 2, 0, a); hit.add(f);
      }
      target.add(hit);
      group.add(target);
    }
  }


  if (id === "maxxe") {
    // a designer's beret, worn at a jaunty angle
    const felt = new THREE.MeshPhysicalMaterial({ color: "#155e75", roughness: 0.75, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color("#67e8f9") });
    const beret = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.66, 48, 32), felt));
    beret.scale.set(1, 0.34, 1); beret.position.set(0.18, 0.9 * c.R, -0.05); beret.rotation.set(0.12, 0, -0.32); group.add(beret);
    const band = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 12, 48), felt));
    band.position.set(0.12, 0.84 * c.R, -0.03); band.rotation.set(Math.PI / 2 + 0.12, 0.3, 0); group.add(band);
    const stalk = shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.07, 6, 10), felt));
    stalk.position.set(0.28, 1.12 * c.R, -0.05); stalk.rotation.z = -0.5; group.add(stalk);
    // the tablet with a website being designed on it
    const tab = new THREE.Group(); tab.position.set(0.82, -0.62, 0.92); tab.rotation.set(-0.12, -0.38, 0.08);
    const shell = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(roundRectShape(0.92, 0.7, 0.07), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ color: "#1f2937", roughness: 0.25, metalness: 0.3, clearcoat: 0.9 })));
    shell.position.z = -0.02; tab.add(shell);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.62), new THREE.MeshBasicMaterial({ map: siteTexture() }));
    screen.position.z = 0.03; tab.add(screen);
    group.add(tab);
    // a stylus: cyan with a violet tip
    const pen = new THREE.Group();
    const barrel = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 16), new THREE.MeshPhysicalMaterial({ color: "#22d3ee", roughness: 0.25, clearcoat: 0.9 })));
    pen.add(barrel);
    const nib = shadowy(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 16), new THREE.MeshPhysicalMaterial({ color: "#2563eb", roughness: 0.3, clearcoat: 0.6 }))); nib.position.y = 0.295; pen.add(nib);
    const cap = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.031, 16, 10), new THREE.MeshPhysicalMaterial({ color: "#f1f5f9", roughness: 0.3 }))); cap.position.y = -0.25; pen.add(cap);
    pen.position.copy(hands[0]).add(V(-0.02, 0.12, 0.05)); pen.rotation.set(0.1, 0, 0.45);
    if (A?.sketch) {
      // held up high, with a sparkle trail: done, and it looks great
      pen.position.copy(hands[0]).add(V(0, 0.14, 0.08)); pen.rotation.set(0.15, 0, 0.35);
      pen.updateMatrixWorld(true);
      const tip = pen.localToWorld(V(0, 0.34, 0));
      const glow = new THREE.MeshPhysicalMaterial({ color: "#fde047", emissive: new THREE.Color("#facc15"), emissiveIntensity: 0.5, roughness: 0.3 });
      [[-0.08, 0.14, 0.07], [0.12, 0.2, 0.05], [-0.2, -0.04, 0.045], [0.06, 0.36, 0.035]].forEach(([dx, dy, r]) => {
        const sp = shadowy(new THREE.Mesh(new THREE.OctahedronGeometry(r), glow)); sp.position.copy(tip).add(V(dx, dy, 0.05)); sp.scale.set(0.7, 1.3, 0.7); sp.rotation.z = 0.3; group.add(sp);
      });
    }
    group.add(pen);
  }

  if (id === "penny") {
    // a hair bun with a pencil through it, ready to write
    const bun = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.27, 40, 28), new THREE.MeshPhysicalMaterial({ color: "#4d7c0f", roughness: 0.6, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color("#bef264") })));
    bun.position.set(-0.5, c.R * 0.9, 0.02); group.add(bun);
    const pencil = new THREE.Group(); pencil.position.copy(bun.position).add(V(0.02, 0.04, 0.24)); pencil.rotation.set(0.35, 0, 1.05); pencil.scale.setScalar(1.25);
    const wood = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 6), new THREE.MeshPhysicalMaterial({ color: "#facc15", roughness: 0.4, clearcoat: 0.4 }))); pencil.add(wood);
    const tip = shadowy(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), new THREE.MeshPhysicalMaterial({ color: "#f5d0a9", roughness: 0.6 }))); tip.position.y = 0.36; pencil.add(tip);
    const rub = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.07, 12), new THREE.MeshPhysicalMaterial({ color: "#f472b6", roughness: 0.6 }))); rub.position.y = -0.345; pencil.add(rub);
    group.add(pencil);
    // a paper plane: an email on its way
    const paper = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color("#ecfccb"), side: THREE.DoubleSide });
    const fold = new THREE.MeshPhysicalMaterial({ color: "#d9f99d", roughness: 0.6, side: THREE.DoubleSide });
    const tri = (pts, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return shadowy(new THREE.Mesh(g, mat)); };
    const nose = [0.42, 0, 0], tc = [-0.3, 0, 0], tl = [-0.3, 0.07, 0.27], tr = [-0.3, 0.07, -0.27], keel = [-0.3, -0.12, 0];
    const pl = new THREE.Group(); put(pl, hands[1], [0.12, 0.1, 0.18], [0.7, -0.6, 0.3]); pl.scale.setScalar(A?.trail ? 1.05 : 1.3);
    pl.add(tri([nose, tc, tl], paper), tri([nose, tr, tc], paper), tri([nose, keel, tc], fold));
    group.add(pl);
    if (A?.trail) {
      // ...and off it goes
      const dash = new THREE.MeshPhysicalMaterial({ color: "#84cc16", roughness: 0.5 });
      [[-0.38, -0.3, 0.2], [-0.5, -0.42, 0.14], [-0.26, -0.48, 0.1]].forEach(([x, y, l]) => {
        const d = shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(0.025, l, 6, 10), dash));
        d.position.copy(pl.position).add(V(x, y, 0)); d.rotation.z = Math.PI / 2 + 0.6; group.add(d);
      });
    }
  }

  group.rotation.y = c.rotY;
  group.rotation.z = c.tilt;
  group.updateMatrixWorld(true);
  return { group, eyes };
}

/* ------------------------------------------------------------ render */

export function render(id, opts = {}) {
  const size = opts.size ?? 1200;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(size, size);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;

  const key = new THREE.DirectionalLight("#fff4e8", 2.4); key.position.set(-3, 4, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 });
  const fill = new THREE.DirectionalLight("#dfe8ff", 0.7); fill.position.set(4, 1, 3);
  // The brand light: a violet rim from behind, on every character.
  const rim = new THREE.DirectionalLight(BRAND, id === "caspa" ? 4.2 : 3.2); rim.position.set(2.5, 3, -4);
  const rim2 = new THREE.DirectionalLight("#ffffff", 1.4); rim2.position.set(-3, 2, -3);
  scene.add(key, fill, rim, rim2, new THREE.HemisphereLight("#ffffff", "#c9b8ff", 0.35));

  const { group, eyes } = build(id, opts);
  scene.add(group);

  // frame each character so they fill the picture
  // (always from the open-eyed resting pose, so the blink and action frames line up exactly)
  const box = new THREE.Box3().setFromObject(opts.blink || opts.act ? build(id).group : group), mid = box.getCenter(V(0, 0, 0)), dim = box.getSize(V(0, 0, 0));
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const span = Math.max(dim.x, dim.y) * 1.2;
  cam.position.set(mid.x + 0.3, mid.y + 0.5, mid.z + span / 2 / Math.tan((12 * Math.PI) / 180) + dim.z / 2);
  cam.lookAt(mid);
  // eyes look just past the camera, as if at the person reading
  const look = { pip: V(0.6, 0.4, 0), bruno: V(-0.3, 0.2, 0), ziggy: V(1.2, 0.8, 0), dex: V(1.4, 1.2, 0), millie: V(0.2, 0, 0), caspa: V(0.3, 0.3, 0), scout: V(-0.4, 0.2, 0), quinn: V(-0.5, 0.3, 0), dot: V(0.5, 0.4, 0), ace: V(0.3, 0.3, 0), maxxe: V(0.4, 0.4, 0), penny: V(0.5, 0.4, 0) }[id];
  for (const ball of eyes) ball.lookAt(cam.position.clone().add(look));

  renderer.render(scene, cam);
  return outlined(renderer.domElement, CAST[id].line).toDataURL("image/png");
}

// The mascot's signature: a bold outline in their colour, with a faint glow around it.
function outlined(src, color) {
  const W = src.width, H = src.height, w = Math.round(W * 0.016);
  const make = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; return cv; };
  const sil = make(), sx = sil.getContext("2d");
  sx.drawImage(src, 0, 0); sx.globalCompositeOperation = "source-in"; sx.fillStyle = color; sx.fillRect(0, 0, W, H);
  const out = make(), o = out.getContext("2d");
  o.globalAlpha = 0.35; o.filter = `blur(${w * 1.6}px)`; o.drawImage(sil, 0, 0);
  o.filter = "none"; o.globalAlpha = 1;
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; o.drawImage(sil, Math.cos(a) * w, Math.sin(a) * w); }
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; o.drawImage(sil, Math.cos(a) * w * 0.5, Math.sin(a) * w * 0.5); }
  o.drawImage(src, 0, 0);
  return out;
}
