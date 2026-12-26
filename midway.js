import { event, copy } from "./api.js";

const $ = (i) => document.getElementById(i),
  cv = $("cv"),
  cx = cv.getContext("2d"),
  R = Math.PI / 180,
  still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const MID = [182.63, 28.21],
  END = 68,
  DEC = 30.5,
  NEAR = 400;
const my = (a) => Math.log(Math.tan(Math.PI / 4 + (a * R) / 2)) / R,
  iy = (y) => (2 * Math.atan(Math.exp(y * R)) - Math.PI / 2) / R;
const cl = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, k) => a + (b - a) * k,
  ease = (k) => k * k * (3 - 2 * k),
  nf = (n) => Math.round(n).toLocaleString("pt-BR");
let land = null,
  W = 0,
  H = 0,
  col = {},
  cam = { x: -50, y: 20, z: 0 },
  fly = null,
  phase = "guess",
  pin = null,
  tries = [],
  T = 0,
  playing = false,
  decided = false,
  sound = true,
  last = 0,
  dirty = true;

/* ---------- dados da batalha: s = segundo da animação ---------- */
const CAP = [
  [
    0,
    "Antes do amanhecer",
    "O Japão quer tomar o atol de Midway. Não sabe que os americanos decifraram parte do seu código naval e esperam a nordeste.",
  ],
  [6, "4h30", "Quatro porta-aviões japoneses lançam 108 aviões contra o atol."],
  [
    12.6,
    "Por volta de 6h30",
    "As bombas caem sobre Midway, mas a base resiste. O líder do ataque avisa que será preciso atacar de novo.",
  ],
  [
    18,
    "7h",
    "Enterprise e Hornet lançam seus aviões. O Yorktown começa às 8h38.",
  ],
  [
    23.4,
    "7h15",
    "Do lado japonês, o almirante Nagumo manda trocar o armamento da reserva: saem os torpedos contra navios, entram bombas contra terra.",
  ],
  [
    28.4,
    "8h20",
    "Um avião de reconhecimento avisa: há um porta-aviões americano na área.",
  ],
  [
    31,
    "Por volta de 9h20",
    "Os torpedeiros do Hornet atacam voando baixo e sem escolta. Os 15 são derrubados, e só um tripulante sobrevive.",
  ],
  [
    38.6,
    "10h22",
    "Os bombardeiros de mergulho chegam pelo alto. Em poucos minutos, Kaga, Akagi e Soryu estão em chamas.",
  ],
  [
    46,
    "Do meio-dia em diante",
    "O Hiryu, o único que restou, revida. Acerta o Yorktown com bombas e, no começo da tarde, com torpedos.",
  ],
  [
    54.4,
    "17h03",
    "Os americanos encontram o Hiryu. Quatro bombas o deixam em chamas.",
  ],
  [
    61,
    "Depois da batalha",
    "Os quatro porta-aviões japoneses vão a pique até o dia 5. O Yorktown afunda no dia 7, torpedeado por um submarino.",
  ],
];
const KB = [
    [0, 179, 31.9],
    [7, 179.65, 31.27],
    [30, 180.6, 30.4],
    [41, 180.85, 30.55],
    [60, 180.95, 31.5],
    [68, 180.95, 31.6],
  ],
  T16 = [
    [0, 185.1, 32.1],
    [18, 184.5, 31.6],
    [42, 184.1, 31.2],
    [68, 184.6, 31],
  ],
  T17 = [
    [0, 184.3, 32.6],
    [22, 183.9, 32.1],
    [48, 183.4, 31.8],
    [68, 183.4, 31.75],
  ];
const SHIPS = [
  { n: "Akagi", j: 1, bb: 1, p: KB, o: [0.3, -0.22], hit: [42.7], sink: 63.4 },
  { n: "Kaga", j: 1, p: KB, o: [-0.3, -0.22], hit: [42], sink: 62 },
  { n: "Soryu", j: 1, p: KB, o: [-0.3, 0.22], hit: [43.3], sink: 62.4 },
  { n: "Hiryu", j: 1, bb: 1, p: KB, o: [0.3, 0.22], hit: [58.5], sink: 64.2 },
  { n: "Enterprise", d: "6", p: T16, o: [-0.4, 0.12], hit: [] },
  { n: "Hornet", d: "8", p: T16, o: [0.42, -0.36], hit: [] },
  { n: "Yorktown", d: "5", p: T17, o: [0, 0], hit: [50, 53.6], sink: 65.6 },
];
const sh = (n) => SHIPS.find((s) => s.n === n),
  along = (p, t) => {
    let i = 0;
    while (i < p.length - 2 && t > p[i + 1][0]) i++;
    const a = p[i],
      b = p[i + 1],
      k = cl((t - a[0]) / (b[0] - a[0]), 0, 1);
    return [mix(a[1], b[1], k), mix(a[2], b[2], k)];
  };
const posOf = (s, t) => {
  const stop = s.j && s.hit.length ? s.hit[0] + 0.5 : 99,
    q = along(s.p, Math.min(t, stop));
  return [q[0] + s.o[0], q[1] + s.o[1]];
};
const at = (x, t) => (x === "Midway" ? MID : posOf(sh(x), t));
const FLY = [
  // origem, destino, saída, chegada, quantos, lado, curva
  ["Akagi", "Midway", 7, 13, 8, 1, 0.1],
  ["Hiryu", "Midway", 7.3, 13.4, 8, 1, 0.16],
  ["Midway", "Akagi", 16, 29, 7, 1, 0.12],
  ["Midway", "Hiryu", 16.5, 30, 7, 1, 0.06],
  ["Hornet", "Akagi", 19, 34, 9, 0, -0.1, "low"],
  ["Enterprise", "Kaga", 19.6, 42, 10, 0, -0.42],
  ["Yorktown", "Soryu", 22, 43.2, 8, 0, 0.05],
  ["Hiryu", "Yorktown", 46.6, 50, 8, 1, 0.12],
  ["Hiryu", "Yorktown", 50.6, 53.6, 6, 1, -0.1],
  ["Enterprise", "Hiryu", 54, 58.5, 10, 0, 0.14],
];
const SHOT = [
  [0, 182, 30.2, 8],
  [6, 180.6, 30.1, 5.4],
  [12.2, 182.4, 28.45, 3],
  [17.6, 183.7, 30.9, 4.6],
  [23.2, 180.7, 30.4, 3.4],
  [31, 181, 30.4, 3.2],
  [37, 181.4, 30.5, 4],
  [40.6, 180.9, 30.5, 2.4],
  [46, 182.2, 31.1, 4.6],
  [54.4, 182, 31.2, 4.8],
  [58, 181, 31.3, 3],
  [61, 182.2, 30.4, 7.2],
];
const shot = (t) => {
  let i = 0;
  while (i < SHOT.length - 1 && t >= SHOT[i + 1][0]) i++;
  const b = SHOT[i],
    a = SHOT[Math.max(0, i - 1)],
    k = still ? 1 : ease(cl((t - b[0]) / 2.2, 0, 1)),
    s = mix(a[3], b[3], k);
  return {
    x: mix(a[1], b[1], k),
    y: my(mix(a[2], b[2], k)),
    z: Math.min(W / s, (H - 38) / (s * 0.88)),
  };
};

/* ---------- desenho ---------- */
const probe = document.body.appendChild(document.createElement("i"));
probe.hidden = true;
function paint() {
  for (const k of [
    "bg",
    "ink",
    "soft",
    "sea",
    "shoal",
    "land",
    "red",
    "halo",
    "usa",
  ]) {
    probe.style.color = `var(--${k})`;
    col[k] = getComputedStyle(probe).color;
  }
  dirty = true;
  drawPac();
}
function world(g, c, w, h) {
  g.fillStyle = col.sea;
  g.fillRect(0, 0, w, h);
  const dpr = g.canvas.width / w;
  const st = c.z > 30 ? 1 : c.z > 9 ? 10 : 30;
  g.lineWidth = 1;
  g.strokeStyle = col.shoal;
  g.globalAlpha = 0.48;
  g.beginPath();
  for (
    let x = Math.ceil((c.x - w / 2 / c.z) / st) * st;
    x <= c.x + w / 2 / c.z;
    x += st
  ) {
    const q = (x - c.x) * c.z + w / 2;
    g.moveTo(q, 0);
    g.lineTo(q, h);
  }
  for (
    let a = Math.ceil(iy(c.y - h / 2 / c.z) / st) * st;
    a <= Math.min(85, iy(c.y + h / 2 / c.z));
    a += st
  ) {
    const q = h / 2 - (my(a) - c.y) * c.z;
    if (q >= 0 && q <= h) {
      g.moveTo(0, q);
      g.lineTo(w, q);
    }
  }
  g.stroke();
  g.globalAlpha = 1;
  if (!land) return;
  const off = [];
  for (let k = -2; k <= 2; k++)
    if (
      (k * 360 + 360 - c.x) * c.z > -w / 2 &&
      (k * 360 - 360 - c.x) * c.z < w / 2
    )
      off.push(k * 360);
  const go = (f) => {
    for (const o of off) {
      g.save();
      g.setTransform(
        dpr * c.z,
        0,
        0,
        -dpr * c.z,
        dpr * (w / 2 + (o - c.x) * c.z),
        dpr * (h / 2 + c.y * c.z),
      );
      f();
      g.restore();
    }
  };
  g.lineJoin = "round";
  if (c.z < 25) {
    for (const [width, alpha] of [
      [22, 0.22],
      [14, 0.32],
      [7, 0.65],
    ])
      go(() => {
        g.globalAlpha = alpha;
        g.strokeStyle = col.shoal;
        g.lineWidth = width / c.z;
        g.stroke(land);
      });
  }
  go(() => {
    g.fillStyle = col.land;
    g.fill(land, "evenodd");
    g.strokeStyle = "#796e54";
    g.lineWidth = 0.8 / c.z;
    g.stroke(land);
  });
  if (g === cx && c.z < 24) atlas(g, c, w, h, st);
}
function atlas(g, c, w, h, step) {
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  const small = w < 600;
  const names = [
    ["AMÉRICA", -105, 49],
    ["DO NORTE", -105, 49, 1],
    ["AMÉRICA", -60, -9],
    ["DO SUL", -60, -9, 1],
    ["ÁFRICA", 19, 9],
    ["EUROPA", 26, 53],
    ["ÁSIA", 95, 50],
    ["OCEANIA", 134, -25],
    ["Pacífico", -157, 5],
    ["Atlântico", -31, 15],
    ["Índico", 84, -25],
  ];
  for (const [i, [label, lo, la, second]] of names.entries()) {
    const [x, y] = P(near(lo, c.x), la),
      water = i >= 8,
      fs = cl(c.z * 3.5, small ? 11.5 : 14, small ? 16 : 21);
    if (c.z < 2.4 && (label === "EUROPA" || label === "OCEANIA")) continue;
    g.font =
      (water ? "italic " : "") +
      "600 " +
      (water ? Math.min(fs + 3, Math.max(12, c.z * 5)) : fs) +
      "px Barlow";
    g.fillStyle = water ? "#f0efe1" : "#433e34";
    g.globalAlpha = water ? 0.86 : 0.92;
    g.letterSpacing = small ? ".25px" : "1.8px";
    if (
      x - g.measureText(label).width / 2 < 3 ||
      x + g.measureText(label).width / 2 > w - 3
    )
      continue;
    g.lineWidth = 3;
    g.strokeStyle = water ? col.sea : col.land;
    const yy = y + (second ? fs * 1.12 : 0);
    if (water && c.z >= 1.55) {
      g.strokeStyle = col.sea;
      g.lineWidth = 2;
      g.strokeText("Oceano", x, yy - fs * 1.35);
      g.strokeText(label, x, yy);
      g.fillText("Oceano", x, yy - fs * 1.35);
      g.fillText(label, x, yy);
    } else if (water) continue;
    else {
      g.strokeText(label, x, yy);
      g.fillText(label, x, yy);
    }
  }
  g.font = "600 13px Barlow";
  g.letterSpacing = "0px";
  for (
    let a = Math.ceil((c.x - w / 2 / c.z) / step) * step;
    a <= c.x + w / 2 / c.z;
    a += step
  ) {
    const x = (a - c.x) * c.z + w / 2;
    if (x < 26 || x > w - 26) continue;
    const lo = ((a + 540) % 360) - 180,
      label = Math.abs(lo) + "°" + (lo < 0 ? " O" : lo > 0 ? " L" : "");
    g.fillStyle = col.ink;
    g.globalAlpha = 0.8;
    g.fillRect(x - 23, 0, 46, 21);
    g.globalAlpha = 1;
    g.fillStyle = col.halo;
    g.fillText(label, x, 10);
  }
  g.restore();
}
const P = (lo, la) => [
  (lo - cam.x) * cam.z + W / 2,
  H / 2 - (my(la) - cam.y) * cam.z,
];
const near = (lo, x) => lo + 360 * Math.round((x - lo) / 360);
function text(g, s, x, y, sz = 15, al = "center") {
  g.font = `700 ${sz}px Barlow,"Segoe UI",sans-serif`;
  g.textAlign = al;
  g.lineJoin = "round";
  g.lineWidth = 4;
  g.strokeStyle = col.halo;
  g.strokeText(s, x, y);
  g.fillStyle = col.ink;
  g.fillText(s, x, y);
}
function flag(lo, la, c, lab) {
  const [x, y] = P(near(lo, cam.x), la);
  cx.fillStyle = "rgba(0,0,0,.25)";
  cx.beginPath();
  cx.ellipse(x + 5, y + 1, 8, 3, 0, 0, 7);
  cx.fill();
  cx.fillStyle = col.ink;
  cx.fillRect(x - 1.5, y - 34, 3, 34);
  cx.fillStyle = c;
  cx.beginPath();
  cx.moveTo(x + 1, y - 34);
  cx.quadraticCurveTo(x + 11, y - 39, x + 24, y - 32);
  cx.lineTo(x + 20, y - 25);
  cx.lineTo(x + 24, y - 17);
  cx.quadraticCurveTo(x + 11, y - 23, x + 1, y - 18);
  cx.fill();
  if (lab) text(cx, lab, x, y + 18);
}
function atoll() {
  const [x, y] = P(near(MID[0], cam.x), MID[1]),
    r = cl(cam.z * 0.16, 7, 30);
  cx.fillStyle = col.shoal;
  cx.beginPath();
  cx.arc(x, y, r * 1.25, 0, 7);
  cx.fill();
  cx.strokeStyle = "#fff";
  cx.lineWidth = r * 0.12;
  cx.beginPath();
  cx.arc(x, y, r, -0.4, 4.1);
  cx.stroke();
  cx.fillStyle = col.land;
  cx.beginPath();
  cx.ellipse(x - r * 0.15, y + r * 0.5, r * 0.42, r * 0.2, -0.35, 0, 7);
  cx.fill();
  cx.beginPath();
  cx.ellipse(x + r * 0.55, y + r * 0.38, r * 0.26, r * 0.18, 0.5, 0, 7);
  cx.fill();
  if (x >= 0 && x < W && y >= 0 && y < H)
    text(
      cx,
      "Midway",
      cl(x, 31, W - 31),
      y + r * 1.25 + 18 > H ? y - r * 1.25 - 6 : y + r * 1.25 + 17,
    );
}
function smoke(x, y, t0, k = 1) {
  const a = T - t0;
  if (a < 0) return;
  const u = cl(a / 1.2, 0, 1),
    z = cl(cam.z / 90, 0.6, 1.5) * k;
  if (a < 0.8) {
    cx.strokeStyle = "#fff";
    cx.globalAlpha = 1 - a / 0.8;
    cx.lineWidth = 3;
    cx.beginPath();
    cx.arc(x, y, a * 44 * z, 0, 7);
    cx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const g = still ? i / 14 : (T * 0.32 + i / 14) % 1;
    cx.globalAlpha = u * (1 - g) * 0.55;
    cx.fillStyle = g < 0.25 ? "#ff9d2e" : "#2a2c2e";
    const w = Math.sin(i * 2.4 + T) * 4 * g;
    cx.beginPath();
    cx.arc(x + (g * 34 + w) * z, y - g * 46 * z, (4 + g * 13) * z, 0, 7);
    cx.fill();
  }
  cx.globalAlpha = u;
  cx.fillStyle = "#ffcf4a";
  cx.beginPath();
  cx.arc(x, y, (4 + Math.sin(T * 17) * 1.2) * z, 0, 7);
  cx.fill();
  cx.globalAlpha = 1;
}
function ship(s) {
  const a = posOf(s, T),
    b = posOf(s, T + 0.4),
    [x, y] = P(...a),
    [x2, y2] = P(...b);
  if (x < -80 || x > W + 80 || y < -80 || y > H + 80) return;
  let h =
    Math.hypot(x2 - x, y2 - y) > 0.02 ? Math.atan2(y2 - y, x2 - x) : s.h || 0;
  s.h = h;
  const L = cl(cam.z * 0.42, 26, 74),
    w = L * 0.2,
    gone = s.sink ? cl((T - s.sink) / 1.6, 0, 1) : 0,
    moving = !(s.hit.length && T > s.hit.at(-1) + 0.5);
  cx.save();
  cx.translate(x, y);
  cx.rotate(h);
  if (moving) {
    cx.fillStyle = "#fff";
    cx.globalAlpha = 0.4;
    cx.beginPath();
    cx.moveTo(L * 0.45, 0);
    cx.lineTo(-L * 1.3, -w * 1.2);
    cx.lineTo(-L * 0.9, 0);
    cx.lineTo(-L * 1.3, w * 1.2);
    cx.fill();
  }
  cx.globalAlpha = 1 - gone;
  const k = 1 - gone * 0.35;
  cx.scale(k, k);
  const hull = (d, c) => {
    cx.fillStyle = c;
    cx.beginPath();
    cx.moveTo(-L / 2, -w / 2 + d);
    cx.lineTo(L * 0.32, -w / 2 + d);
    cx.quadraticCurveTo(L * 0.47, -w * 0.38 + d, L / 2, d);
    cx.quadraticCurveTo(L * 0.47, w * 0.38 + d, L * 0.32, w / 2 + d);
    cx.lineTo(-L / 2, w / 2 + d);
    cx.fill();
  };
  hull(L * 0.06, "rgba(0,0,0,.3)");
  hull(0, s.j ? "#d9b27a" : "#3e5563");
  cx.strokeStyle = s.j ? "#a97e45" : "#7d96a3";
  cx.lineWidth = 1;
  cx.setLineDash([L * 0.08, L * 0.05]);
  cx.beginPath();
  cx.moveTo(-L * 0.44, 0);
  cx.lineTo(L * 0.4, 0);
  cx.stroke();
  cx.setLineDash([]);
  cx.fillStyle = s.j ? "#6b4f2a" : "#1d2c35";
  cx.fillRect(L * 0.02, s.bb ? -w * 0.55 : w * 0.28, L * 0.13, w * 0.27);
  if (s.j) {
    cx.fillStyle = "#cf2318";
    cx.beginPath();
    cx.arc(L * 0.31, 0, w * 0.33, 0, 7);
    cx.fill();
  } else {
    cx.fillStyle = "#fff";
    cx.font = `700 ${w * 0.8}px Barlow,sans-serif`;
    cx.textAlign = "center";
    cx.textBaseline = "middle";
    cx.fillText(s.d, L * 0.31, 1);
    cx.textBaseline = "alphabetic";
  }
  cx.restore();
  cx.globalAlpha = 1;
  if (gone < 1)
    for (const t of s.hit) {
      cx.save();
      if (gone) {
        cx.beginPath();
        cx.rect(0, 0, W, H);
        cx.clip();
      }
      smoke(x + (t === 53.6 ? L * 0.2 : 0), y, t, 1 - gone);
      cx.restore();
    }
  if (gone) {
    cx.strokeStyle = "#fff";
    cx.lineWidth = 2;
    cx.globalAlpha = 0.8 * gone;
    cx.beginPath();
    cx.moveTo(x - 8, y - 8);
    cx.lineTo(x + 8, y + 8);
    cx.moveTo(x + 8, y - 8);
    cx.lineTo(x - 8, y + 8);
    cx.stroke();
    cx.globalAlpha = 1;
  }
  labelShip(s, x, y, w / 2 + L * 0.16 + 14);
}
function plane(x, y, h, j, a = 1, sz = 1) {
  cx.save();
  cx.globalAlpha = a;
  cx.translate(x, y);
  cx.rotate(h);
  const z = cl(cam.z / 75, 0.8, 1.35) * sz;
  cx.scale(z, z);
  const b = (c) => {
    cx.fillStyle = c;
    cx.beginPath();
    cx.ellipse(0, 0, 7, 1.6, 0, 0, 7);
    cx.fill();
    cx.beginPath();
    cx.moveTo(3.4, 0);
    cx.lineTo(0.8, -8);
    cx.lineTo(-1.6, -8);
    cx.lineTo(-1.2, 8);
    cx.lineTo(0.8, 8);
    cx.fill();
    cx.fillRect(-6.6, -3, 2, 6);
  };
  cx.translate(3, 5);
  b("rgba(0,0,0,.22)");
  cx.translate(-3, -5);
  b(j ? "#f7f3e6" : col.usa);
  if (j) {
    cx.fillStyle = "#cf2318";
    for (const q of [-5.4, 5.4]) {
      cx.beginPath();
      cx.arc(-0.2, q, 1.5, 0, 7);
      cx.fill();
    }
  }
  cx.restore();
}
function flight([a, b, t0, t1, n, j, bend, low]) {
  if (T < t0 || T > t1 + (low ? 2.6 : 0.5)) return;
  const A = at(a, t0),
    B = at(b, t1),
    dx = B[0] - A[0],
    dy = B[1] - A[1],
    C = [(A[0] + B[0]) / 2 - dy * bend * 2, (A[1] + B[1]) / 2 + dx * bend * 2];
  const q = (k) =>
    P(
      (1 - k) ** 2 * A[0] + 2 * k * (1 - k) * C[0] + k * k * B[0],
      (1 - k) ** 2 * A[1] + 2 * k * (1 - k) * C[1] + k * k * B[1],
    );
  const f = cl((T - t0) / (t1 - t0), 0, 1);
  cx.setLineDash([3, 7]);
  cx.lineWidth = 2;
  cx.strokeStyle = j ? col.red : col.usa;
  cx.globalAlpha = 0.65;
  cx.beginPath();
  for (let k = 0; k <= f + 0.001; k += 0.04) {
    const p = q(k);
    k ? cx.lineTo(...p) : cx.moveTo(...p);
  }
  cx.stroke();
  cx.setLineDash([]);
  cx.globalAlpha = 1;
  const gap =
    19 /
    Math.max(
      60,
      Math.hypot((B[0] - A[0]) * cam.z, (my(B[1]) - my(A[1])) * cam.z),
    );
  const spread = Math.min(1, f * 6, (1 - f) * 8 + 0.35);
  for (let i = 0; i < n; i++) {
    const k = cl(f - Math.floor(i / 3) * gap, 0, 1);
    if (!k) continue;
    const p = q(k),
      p2 = q(Math.min(1.02, k + 0.01)),
      h = Math.atan2(p2[1] - p[1], p2[0] - p[0]),
      o = ((i % 3) - 1) * 19 * spread;
    let al = 1;
    if (low) {
      const die = t1 - 2.6 + i * 0.42;
      if (T > die) {
        al = 1 - (T - die) / 0.7;
        if (al > 0) {
          cx.globalAlpha = al;
          cx.fillStyle = "#ff9d2e";
          cx.beginPath();
          cx.arc(
            p[0] - Math.sin(h) * o,
            p[1] + Math.cos(h) * o,
            5 + 9 * (1 - al),
            0,
            7,
          );
          cx.fill();
        }
      }
    } else if (T > t1) al = 1 - (T - t1) / 0.5;
    if (al > 0) plane(p[0] - Math.sin(h) * o, p[1] + Math.cos(h) * o, h, j, al);
  }
}
// Quando dois navios se aproximam, afaste as legendas, sem mudar as rotas.
const labels = [];
function labelShip(s, x, y, offset) {
  if (x < 0 || x > W || y < 0 || y > H) return;
  cx.font = "700 14px Barlow";
  const half = cx.measureText(s.n).width / 2 + 3;
  const left = cl(x, half, W - half);
  for (const dy of [
    offset,
    -offset + 9,
    offset + 19,
    -offset - 10,
    offset + 38,
  ]) {
    const top = y + dy;
    if (
      top < 15 ||
      top > H - 4 ||
      labels.some(
        ([a, b, r]) => Math.abs(a - left) < half + r && Math.abs(b - top) < 17,
      )
    )
      continue;
    labels.push([left, top, half, s.n]);
    break;
  }
}
function battle() {
  labels.length = 0;
  atoll();
  if (T > 13 && T < 24) {
    const [x, y] = P(...MID);
    smoke(x - 6, y + 6, 13, 0.8);
    smoke(x + 12, y + 5, 13.6, 0.7);
  }
  for (const s of SHIPS) ship(s);
  if (T > 27 && T < 44) {
    const c = along(KB, T),
      n = 6;
    for (let i = 0; i < n; i++) {
      const an = T * 0.9 + (i * 6.28) / n,
        [x, y] = P(c[0] + Math.cos(an) * 0.85, c[1] + Math.sin(an) * 0.62);
      plane(x, y, -an - 1.57, 1, cl(Math.min(T - 27, 44 - T), 0, 1), 0.85);
    }
  }
  for (const f of FLY) flight(f);
  for (const [x, y, , n] of labels) text(cx, n, x, y, 14);
}
function draw() {
  world(cx, cam, W, H);
  if (phase === "guess" || phase === "res") {
    tries.forEach((t, i) =>
      flag(
        t.p[0],
        t.p[1],
        t.d < NEAR ? "#2f9e52" : col.soft,
        phase === "res" ? "" : String(i + 1) + "ª",
      ),
    );
    if (pin) flag(pin[0], pin[1], col.red);
    if (phase === "res") {
      const b = best();
      if (b) {
        const m = P(near(MID[0], cam.x), MID[1]),
          g = P(near(b.p[0], near(MID[0], cam.x)), b.p[1]);
        cx.strokeStyle = col.red;
        cx.lineWidth = 3;
        cx.setLineDash([8, 6]);
        cx.beginPath();
        cx.moveTo(...g);
        cx.lineTo(...m);
        cx.stroke();
        cx.setLineDash([]);
      }
      atoll();
    }
  } else battle();
}

/* ---------- jogo ---------- */
const dist = (a, b) => {
  const s =
    Math.sin(((b[1] - a[1]) * R) / 2) ** 2 +
    Math.cos(a[1] * R) *
      Math.cos(b[1] * R) *
      Math.sin(((b[0] - a[0]) * R) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
};
const best = () =>
    tries.length ? tries.reduce((a, b) => (b.d < a.d ? b : a)) : null,
  sq = (d) => (d < NEAR ? "🟩" : d < 2500 ? "🟨" : "🟥");
const score = () => {
  const b = best();
  return b
    ? Math.round(
        1000 *
          Math.exp(-Math.max(0, b.d - 60) / 2500) *
          [1, 0.8, 0.6][tries.indexOf(b)],
      )
    : 0;
};
const HINT = [
  "Dica: foi no oceano Pacífico, ao norte da linha do Equador.",
  "Última dica: é um atol minúsculo, a uns 2.100 km a noroeste de Honolulu, no Havaí.",
];
function show(p) {
  const guessing = p === "pGuess";
  $("stage").dataset.state = p;
  for (const el of document.querySelectorAll("#ctl .panel"))
    el.hidden = el.id !== p;
  $("zoom").hidden = !guessing;
  $("north").hidden = !guessing && p !== "pRes";
  document.querySelector("#map .credit").hidden = !$("north").hidden;
  $("coords").hidden = true;
  cv.tabIndex = guessing ? 0 : -1;
  cv.setAttribute("role", guessing ? "application" : "img");
  cv.setAttribute(
    "aria-label",
    guessing
      ? mapHelp
      : p === "pRes"
        ? "Atol de Midway no Pacífico Norte"
        : "Recriação da Batalha de Midway. Acompanhe as legendas.",
  );
  $(p).tabIndex = -1;
  $(p).focus({ preventScroll: true });
  window.scrollTo(0, 0);
  size();
}
const mapHelp = cv.getAttribute("aria-label");
function flyTo(c, ms = 1800, cb) {
  const dx = near(cam.x, c.x);
  cam.x = dx;
  if (still) ms = 0;
  fly = { a: { ...cam }, b: c, t: 0, ms, cb };
  dirty = true;
}
function list() {
  $("attemptText").textContent =
    "Tentativa " + Math.min(3, tries.length + 1) + " de 3";
  document
    .querySelectorAll("#attempt i")
    .forEach((el, i) => el.classList.toggle("marked", i <= tries.length));
  $("tries").replaceChildren(
    ...tries.map((t, i) => {
      const d = document.createElement("div");
      const dot = document.createElement("i");
      if (t.d < 2500) dot.className = "close";
      d.append(dot, i + 1 + "ª tentativa a " + nf(t.d) + " km de distância");
      return d;
    }),
  );
}
function confirm_() {
  if (!pin || phase !== "guess") return;
  const d = dist(pin, MID);
  tries.push({ p: pin, d });
  event("palpite", "midway", String(tries.length));
  $("coords").hidden = true;
  pin = null;
  $("ok").disabled = true;
  list();
  dirty = true;
  if (d < NEAR || tries.length === 3) reveal();
  else {
    $("msg").textContent = HINT[tries.length - 1];
    cv.focus({ preventScroll: true });
  }
}
function reveal(quick) {
  $("ttl").textContent = "Batalha de Midway";
  phase = "res";
  pin = null;
  show("pRes");
  $("zoom").hidden = true;
  $("pts").textContent = nf(score());
  const b = best();
  $("resTxt").textContent = !b
    ? "Midway é um atol no meio do Pacífico Norte, a noroeste do Havaí."
    : b.d < 50
      ? "Em cheio! Você marcou bem em cima do atol."
      : b.d < NEAR
        ? `Acertou! Seu palpite ficou a ${nf(b.d)} km do atol.`
        : `Seu melhor palpite ficou a ${nf(b.d)} km. Midway fica no meio do Pacífico Norte, a noroeste do Havaí.`;
  const g = b ? near(b.p[0], MID[0]) : MID[0],
    y0 = b ? my(b.p[1]) : my(MID[1]),
    y1 = my(MID[1]),
    z = Math.max(
      H / 230,
      Math.min(
        W / 60,
        W / (Math.abs(g - MID[0]) * 1.35 + 12),
        H / (Math.abs(y0 - y1) * 1.5 + 12),
      ),
    );
  flyTo({ x: (g + MID[0]) / 2, y: (y0 + y1) / 2, z }, quick ? 0 : 1800);
}
function start() {
  event("iniciou_batalha", "midway");
  phase = "bat";
  T = 0;
  decided = false;
  $("ttl").textContent = "Batalha de Midway";
  show("pBat");
  $("zoom").hidden = true;
  last = 0;
  cap();
  audio();
  const s = shot(0);
  playing = true;
  flyTo(s, 2600);
  btn();
}
function btn() {
  $("play").querySelector("span").textContent = playing
    ? "Pausar"
    : T >= END
      ? "Rever"
      : "Continuar";
  $("play")
    .querySelector("use")
    .setAttribute("href", playing ? "#pause" : "#start");
}
let ci = -1;
function cap() {
  let i = 0;
  while (i < CAP.length - 1 && T >= CAP[i + 1][0]) i++;
  if (i !== ci) {
    ci = i;
    $("clk").textContent = CAP[i][1];
    $("cap").textContent = CAP[i][2];
  }
  $("seek").value = T;
  const sec = Math.floor(T);
  const time = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  if ($("time").textContent !== time) {
    $("time").textContent = time;
    $("seek").setAttribute("aria-valuetext", time);
  }
  const state = SHIPS.map((s) =>
    s.sink && T > s.sink ? "gone" : s.hit.some((t) => T > t) ? "fire" : "",
  );
  if (state.join() !== cap.k) {
    cap.k = state.join();
    $("fleet").innerHTML = ["Japão", "EUA"]
      .map(
        (side, i) =>
          "<div><b>" +
          side +
          "</b>" +
          SHIPS.map((s, j) =>
            Boolean(s.j) === (i === 0)
              ? '<span class="' + state[j] + '">' + s.n + "</span>"
              : "",
          ).join("") +
          "</div>",
      )
      .join("");
  }
}
function decide() {
  playing = false;
  decided = true;
  show("pDec");
  hush();
}
function answer(a) {
  event("decisao", "midway", a ? "atacar" : "recolher");
  show("pDecR");
  $("dT").textContent = a ? "Nagumo não arriscou" : "Foi a escolha de Nagumo";
  $("dX").textContent = a
    ? "O contra-almirante Yamaguchi, a bordo do Hiryu, defendia atacar logo. Nagumo preferiu recolher os aviões e preparar um ataque completo."
    : "Ele quis atacar com força total. O contra-almirante Yamaguchi achava a demora perigosa, e historiadores ainda debatem se havia saída melhor.";
}
function finish() {
  playing = false;
  phase = "end";
  show("pEnd");
  hush();
  event("terminou_batalha", "midway");
  $("mine").textContent = best()
    ? "Seu resultado foi de " + nf(score()) + " pontos."
    : "";
}
function seek(v) {
  T = decided ? +v : Math.min(+v, DEC);
  cap();
  dirty = true;
  if (!decided && T >= DEC) decide();
  else if (T >= END) finish();
}
/* ---------- som gerado na hora ---------- */
let ac, eng;
function audio() {
  if (!sound) return;
  if (ac) {
    resumeAudio();
    return;
  }
  try {
    ac = new AudioContext();
    const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
      d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    audio.n = n;
    eng = ac.createGain();
    eng.gain.value = 0;
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 260;
    f.connect(eng);
    eng.connect(ac.destination);
    for (const h of [62, 65.5, 93]) {
      const o = ac.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = h;
      o.connect(f);
      o.start();
    }
    const w = ac.createBufferSource();
    w.buffer = n;
    w.loop = true;
    w.connect(f);
    w.start();
    resumeAudio();
  } catch (e) {
    ac = null;
    blocked();
  }
}
function blocked() {
  sound = false;
  hush();
  soundBtn();
  $("snd").querySelector("span").textContent = "Sem som";
}
function resumeAudio() {
  if (ac?.state === "suspended") ac.resume().catch(blocked);
}
const hush = () => {
  if (ac) eng.gain.setTargetAtTime(0, ac.currentTime, 0.2);
};
function boom() {
  if (!ac || !sound) return;
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain(),
    t = ac.currentTime;
  s.buffer = audio.n;
  f.type = "lowpass";
  f.frequency.setValueAtTime(900, t);
  f.frequency.exponentialRampToValueAtTime(60, t + 1.3);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
  s.connect(f);
  f.connect(g);
  g.connect(ac.destination);
  s.start(t, 0, 1.6);
}
const BOOMS = [13, 13.6, ...SHIPS.flatMap((s) => s.hit)];

/* ---------- laço ---------- */
function frame(now) {
  const dt = Math.min(0.05, (now - (last || now)) / 1000);
  last = now;
  if (fly) {
    fly.t += dt * 1000;
    const k = fly.ms ? ease(cl(fly.t / fly.ms, 0, 1)) : 1,
      { a, b } = fly;
    cam = {
      x: mix(a.x, b.x, k),
      y: mix(a.y, b.y, k),
      z: Math.exp(mix(Math.log(a.z), Math.log(b.z), k)),
    };
    dirty = true;
    if (k >= 1) {
      const c = fly.cb;
      fly = null;
      c && c();
    }
  } else if (phase === "bat" || phase === "end") {
    if (playing) {
      const o = T,
        oldCaption = ci;
      T = Math.min(END, T + dt);
      for (const b of BOOMS) if (o < b && T >= b) boom();
      if (ac && sound)
        eng.gain.setTargetAtTime(
          FLY.some((f) => T > f[2] && T < f[3]) ? 0.05 : 0.012,
          ac.currentTime,
          0.3,
        );
      cap();
      if (!still || oldCaption !== ci || BOOMS.some((t) => o < t && T >= t))
        dirty = true;
      if (!decided && T >= DEC) decide();
      else if (T >= END) finish();
    }
    cam = shot(T);
  }
  if (dirty && W) {
    draw();
    dirty = false;
  }
  requestAnimationFrame(frame);
}
function size() {
  const r = cv.getBoundingClientRect(),
    d = Math.min(2, devicePixelRatio || 1);
  if (!r.width) return;
  const reset =
    !cam.z ||
    (phase === "guess" &&
      !pin &&
      !tries.length &&
      W !== r.width &&
      cam.z <= Math.max(H / 208, W / 305) + 0.01);
  W = r.width;
  H = r.height;
  if (reset) cam.z = Math.max(H / 208, W / 305);
  cv.width = W * d;
  cv.height = H * d;
  cx.setTransform(d, 0, 0, d, 0, 0);
  limit();
  dirty = true;
}
function limit() {
  const mn = Math.max(H / 210, W / 360);
  if (phase === "guess") {
    cam.z = cl(cam.z, mn, 60);
    const s = H / 2 / cam.z;
    cam.y = cl(cam.y, -82 + s, 122 - s);
    if (cam.x > 180) cam.x -= 360;
    if (cam.x < -180) cam.x += 360;
  }
}
const PACB = [
  ["Pearl Harbor, 1941", -157.95, 21.35, 0, 24],
  ["Mar de Coral, 1942", 155, -14, 0, 24],
  ["Midway, 1942", -177.37, 28.21, 0, -12],
  ["Guadalcanal, 1942", 160, -9.5, 0, -12],
  ["Golfo de Leyte, 1944", 125.5, 10.8, 0, 24],
  ["Iwo Jima, 1945", 141.3, 24.8, 8, -12],
  ["Okinawa, 1945", 128, 26.5, -6, 24],
];
function drawPac() {
  const c = $("pac"),
    r = c.getBoundingClientRect();
  if (!r.width || !col.sea) return;
  const d = Math.min(2, devicePixelRatio || 1),
    g = c.getContext("2d");
  c.width = r.width * d;
  c.height = r.height * d;
  g.setTransform(d, 0, 0, d, 0, 0);
  const q = { x: 164, y: 7, z: Math.min(r.width / 104, r.height / 72) };
  world(g, q, r.width, r.height);
  const pts = PACB.map(([n, lo, la, ox, oy]) => [
    n,
    (near(lo, q.x) - q.x) * q.z + r.width / 2,
    r.height / 2 - (my(la) - q.y) * q.z,
    ox,
    oy,
  ]);
  g.strokeStyle = col.red;
  g.lineWidth = 2;
  g.setLineDash([5, 6]);
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[1], p[2]) : g.moveTo(p[1], p[2])));
  g.stroke();
  g.setLineDash([]);
  for (const [n, x, y, ox, oy] of pts) {
    g.fillStyle = col.halo;
    g.beginPath();
    g.arc(x, y, 8, 0, 7);
    g.fill();
    g.fillStyle = col.red;
    g.beginPath();
    g.arc(x, y, 5.5, 0, 7);
    g.fill();
  }
  for (const [n, x, y, ox, oy] of pts) {
    const s = r.width < 520 ? 13 : 15;
    g.font = `700 ${s}px Barlow`;
    const w = g.measureText(n).width / 2 + 6;
    text(g, n, cl(x + ox, w, r.width - w), y + oy, s);
  }
}

/* ---------- controles ---------- */
const ptr = new Map();
let moved = 0,
  pinch = 0;
const zoomAt = (f, x = W / 2, y = H / 2) => {
  if (phase !== "guess") return;
  fly = null;
  const lx = cam.x + (x - W / 2) / cam.z,
    ly = cam.y - (y - H / 2) / cam.z;
  cam.z = cl(cam.z * f, Math.max(H / 210, W / 360), 60);
  cam.x = lx - (x - W / 2) / cam.z;
  cam.y = ly + (y - H / 2) / cam.z;
  limit();
  dirty = true;
};
const place = (x, y) => {
  let lo = cam.x + (x - W / 2) / cam.z;
  lo = ((((lo + 540) % 360) + 360) % 360) - 180;
  pin = [lo, iy(cam.y - (y - H / 2) / cam.z)];
  $("coords").textContent = pin
    .slice()
    .reverse()
    .map(
      (n, i) =>
        Math.abs(n).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) +
        "° " +
        (i ? (n < 0 ? "O" : "L") : n < 0 ? "S" : "N"),
    )
    .join("  ·  ");
  $("coords").hidden = false;
  $("ok").disabled = false;
  dirty = true;
};
cv.addEventListener("pointerdown", (e) => {
  if (phase !== "guess") return;
  cv.setPointerCapture(e.pointerId);
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 1) moved = 0;
  pinch = 0;
});
cv.addEventListener("pointermove", (e) => {
  const o = ptr.get(e.pointerId);
  if (!o || phase !== "guess") return;
  const n = [e.clientX, e.clientY];
  ptr.set(e.pointerId, n);
  if (ptr.size === 1) {
    const dx = n[0] - o[0],
      dy = n[1] - o[1];
    moved += Math.hypot(dx, dy);
    if (moved > 6) {
      fly = null;
      cam.x -= dx / cam.z;
      cam.y += dy / cam.z;
      limit();
      dirty = true;
    }
  } else {
    moved = 99;
    const [a, b] = [...ptr.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]),
      r = cv.getBoundingClientRect();
    if (pinch)
      zoomAt(d / pinch, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
    pinch = d;
  }
});
const up = (e) => {
  if (!ptr.delete(e.pointerId)) return;
  pinch = 0;
  if (e.type === "pointerup" && !ptr.size && moved <= 6 && phase === "guess") {
    const r = cv.getBoundingClientRect();
    place(e.clientX - r.left, e.clientY - r.top);
  }
};
cv.addEventListener("pointerup", up);
cv.addEventListener("pointercancel", up);
cv.addEventListener(
  "wheel",
  (e) => {
    if (phase !== "guess") return;
    e.preventDefault();
    const r = cv.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  },
  { passive: false },
);
cv.addEventListener("keydown", (e) => {
  if (phase !== "guess") return;
  const s = (e.shiftKey ? 6 : 40) / cam.z,
    m = {
      ArrowLeft: [-s, 0],
      ArrowRight: [s, 0],
      ArrowUp: [0, s],
      ArrowDown: [0, -s],
    }[e.key];
  if (m) {
    cam.x += m[0];
    cam.y += m[1];
    limit();
  } else if (e.key === "+" || e.key === "=") zoomAt(1.4);
  else if (e.key === "-") zoomAt(0.7);
  else if (e.key === "Enter") place(W / 2, H / 2);
  else return;
  e.preventDefault();
  dirty = true;
});
$("zin").onclick = () => zoomAt(1.6);
$("zout").onclick = () => zoomAt(0.625);
$("ok").onclick = confirm_;
$("skip").onclick = () => reveal();
$("go").onclick = start;
$("play").onclick = () => {
  if (fly) fly = null;
  playing = !playing;
  audio();
  if (!playing) hush();
  btn();
};
$("seek").oninput = (e) => {
  fly = null;
  playing = false;
  hush();
  seek(e.target.value);
  btn();
};
function soundBtn() {
  $("snd").querySelector("span").textContent = sound
    ? "Som ligado"
    : "Som desligado";
  $("snd")
    .querySelector("use")
    .setAttribute("href", sound ? "#speaker" : "#mute");
  $("snd").setAttribute("aria-pressed", sound);
}
$("snd").onclick = () => {
  sound = !sound;
  soundBtn();
  sound ? audio() : hush();
};
$("dA").onclick = () => answer(1);
$("dB").onclick = () => answer(0);
$("dGo").onclick = () => {
  show("pBat");
  playing = true;
  audio();
  btn();
};
$("again").onclick = start;
const original = $("msg").textContent;
$("new").onclick = () => {
  tries = [];
  pin = null;
  phase = "guess";
  T = 0;
  list();
  $("ok").disabled = true;
  $("ttl").textContent = "Onde foi a Batalha de Midway?";
  $("msg").textContent = original;
  show("pGuess");
  flyTo({ x: -50, y: 20, z: Math.max(H / 208, W / 305) }, 900, limit);
};
$("share").onclick = async () => {
  const b = best(),
    s =
      "Batalha do Dia: Midway\n" +
      (b
        ? tries.map((t) => sq(t.d)).join("") +
          " " +
          nf(score()) +
          " pontos, melhor palpite a " +
          nf(b.d) +
          " km"
        : "Assisti à batalha no mapa animado");
  if (await copy(s)) $("share").textContent = "Copiado";
  else {
    $("mine").textContent = s;
    $("share").textContent = "Copie acima";
  }
  setTimeout(() => ($("share").textContent = "Copiar resultado"), 2500);
};
$("more").onclick = () => {
  $("sources").showModal();
  drawPac();
};
$("close").onclick = () => $("sources").close();
export function pauseBattle() {
  if (phase === "bat") {
    playing = false;
    fly = null;
    hush();
    btn();
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseBattle();
});

new ResizeObserver(size).observe($("map"));
new ResizeObserver(() => drawPac()).observe($("pac"));

document.fonts?.ready.then(() => {
  dirty = true;
  drawPac();
});
fetch("land.json")
  .then((r) => r.json())
  .then((a) => {
    land = new Path2D();
    for (const p of a) {
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i] / 10,
          y = my(cl(p[i + 1] / 10, -84, 84));
        i ? land.lineTo(x, y) : land.moveTo(x, y);
      }
      land.closePath();
    }
    dirty = true;
    drawPac();
  })
  .catch(() => {
    $("msg").textContent =
      "O mapa não carregou. Recarregue a página para tentar de novo.";
  });
size();
paint();
requestAnimationFrame(frame);
