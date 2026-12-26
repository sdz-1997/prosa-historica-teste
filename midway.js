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
  phase = "intro",
  pin = null,
  tries = [],
  T = 0,
  playing = false,
  decided = false,
  sound = true,
  last = 0,
  dirty = true;

/* ---------- plaquinha datilografada (estilo do episódio) ---------- */
export function typePlaque(el, main, sub = "") {
  if (!el) return;
  if (el._t) clearInterval(el._t);
  let m = el.querySelector(".plaque-main");
  let s = el.querySelector(".plaque-sub");
  if (!m) {
    m = document.createElement("span");
    m.className = "plaque-main";
    el.append(m);
  }
  if (sub && !s) {
    s = document.createElement("span");
    s.className = "plaque-sub";
    el.append(s);
  } else if (!sub && s) {
    s.remove();
    s = null;
  }
  m.classList.remove("plaque-cursor-target");
  if (s) s.classList.remove("plaque-cursor-target");
  if (still) {
    el.classList.remove("is-typing");
    m.textContent = main;
    if (s) s.textContent = sub;
    return;
  }
  el.classList.add("is-typing");
  m.textContent = "";
  if (s) s.textContent = "";
  m.classList.add("plaque-cursor-target");
  const full = sub ? main + "\n" + sub : main;
  let i = 0;
  el._t = setInterval(() => {
    i++;
    const cut = full.slice(0, i);
    const nl = cut.indexOf("\n");
    if (nl === -1) {
      m.textContent = cut;
    } else {
      m.classList.remove("plaque-cursor-target");
      m.textContent = main;
      if (s) {
        s.classList.add("plaque-cursor-target");
        s.textContent = cut.slice(nl + 1);
      }
    }
    if (i >= full.length) {
      clearInterval(el._t);
      el._t = 0;
      setTimeout(() => el.classList.remove("is-typing"), 650);
    }
  }, 24);
}

/* ---------- dados da batalha: s = segundo da animação ---------- */
const CAP = [
  [
    0,
    "Semanas antes",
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
  [6, 181.2, 29.8, 5.8],
  [12.2, 182.4, 28.45, 3.2],
  [17.6, 183.7, 30.9, 4.8],
  [23.2, 180.7, 30.4, 3.6],
  [31, 181, 30.4, 3.4],
  [37, 181.4, 30.5, 4.2],
  [40.6, 180.9, 30.5, 2.6],
  [46, 182.2, 31.1, 4.8],
  [54.4, 182.2, 31.4, 5.4],
  [58, 181.5, 31.4, 4.4],
  [61, 182.2, 30.4, 7.2],
];
const shot = (t) => {
  let i = 0;
  while (i < SHOT.length - 1 && t >= SHOT[i + 1][0]) i++;
  const b = SHOT[i],
    a = SHOT[Math.max(0, i - 1)],
    k = still ? 1 : ease(cl((t - b[0]) / 2.2, 0, 1)),
    s = mix(a[3], b[3], k);
  // Janela #map já é exatamente a área visível acima da base em tinta.
  return {
    x: mix(a[1], b[1], k),
    y: my(mix(a[2], b[2], k)),
    z: Math.min((W - 36) / s, (H - 56) / (s * 0.88)),
  };
};

/* ---------- montagem de cinema: clipes (todos começam em 0) e mapa ---------- */
const CLIP_META = {
  abertura: { posMob: "50% 50%", posDesk: "50% 50%", loop: true },
  "01-plano-japones": { posMob: "50% 50%", posDesk: "50% 60%" },
  "01b-decifradores": { posMob: "42% 50%", posDesk: "50% 50%" },
  "02-decolagem": { posMob: "55% 48%", posDesk: "50% 48%" },
  "03-bombas-em-midway": { posMob: "48% 52%", posDesk: "50% 50%" },
  "04-lancamento": { posMob: "34% 52%", posDesk: "48% 50%" },
  "05-troca-de-armas": { posMob: "50% 52%", posDesk: "50% 50%" },
  "06-reconhecimento": { posMob: "52% 48%", posDesk: "50% 50%" },
  "07-nagumo": { posMob: "50% 82%", posDesk: "34% 50%", loop: true },
  "08-rente-a-agua": { posMob: "36% 52%", posDesk: "50% 50%" },
  "09-mergulho": { posMob: "45% 48%", posDesk: "48% 50%" },
  "10-impacto": { posMob: "36% 50%", posDesk: "50% 50%" },
  "11-hiryu-revida": { posMob: "34% 62%", posDesk: "46% 58%" },
  "12-fim-de-tarde": { posMob: "50% 62%", posDesk: "66% 45%", loop: true },
};

// [tStart, tEnd, clipName, clipOffset] — fora destes intervalos, entra o mapa.
const SEGMENTS = [
  [0, 2.75, "01-plano-japones", 0],
  [2.75, 6, "01b-decifradores", 0],
  [6, 10.3, "02-decolagem", 0],
  // 10.3 .. 12.6 => mapa
  [12.6, 18, "03-bombas-em-midway", 0],
  [18, 23.4, "04-lancamento", 0],
  [23.4, 28.4, "05-troca-de-armas", 0],
  [28.4, 30.5, "06-reconhecimento", 0],
  [30.5, 38.6, "08-rente-a-agua", 0],
  [38.6, 42, "09-mergulho", 0],
  [42, 46, "10-impacto", 0], // clarão cai em T=42,7, junto do hit do Akagi
  [46, 54.4, "11-hiryu-revida", 0],
  // 54.4 .. 61 => mapa
  [61, 69, "12-fim-de-tarde", 0],
];

const posterEl = $("poster"),
  vids = [$("vidA"), $("vidB")];
let activeSlot = 0,
  currentClip = null,
  preloadClip = null,
  lastSeekAt = 0,
  lastPausedTarget = -1,
  clipWantPlay = false;

for (const v of vids) {
  v.addEventListener("error", () => {
    v.dataset.failed = "1";
    v.classList.remove("active");
  });
  v.addEventListener("loadeddata", () => {
    if (v === vids[activeSlot] && v.dataset.clip === currentClip && !still) {
      v.classList.add("active");
      if (clipWantPlay && v.paused) {
        v.play().catch(() => {});
      }
      // Tempo arrastado antes de o clipe chegar: agora dá para ir ao ponto certo.
      if (phase === "bat" && !playing) syncVisual(true);
    }
  });
}

// No celular entra um corte em pé, com o assunto no centro e metade do peso.
function clipFile(name, ext) {
  return "media/midway/" + (innerWidth >= 900 ? "" : "cel/") + name + ext;
}

function clipPosition(name) {
  const m = CLIP_META[name] || {};
  return (innerWidth >= 900 ? m.posDesk : m.posMob) || "50% 50%";
}

function setMediaMode(mode, clipLabel = "map") {
  if ($("stage").dataset.media !== mode) {
    $("stage").dataset.media = mode;
    if (mode === "map") {
      clipWantPlay = false;
      for (const v of vids) {
        v.pause();
        v.classList.remove("active");
      }
      currentClip = null;
      dirty = true;
    }
  }
  $("stage").dataset.clip = clipLabel;
}

function loadInto(v, name) {
  v.classList.remove("active");
  if (!name) {
    if (v.dataset.clip) {
      v.pause();
      v.removeAttribute("src");
      v.removeAttribute("poster");
      v.dataset.clip = "";
      v.dataset.failed = "";
      v.load();
    }
    return;
  }
  if (v.dataset.clip === name) return;
  const meta = CLIP_META[name] || {};
  v.pause();
  v.dataset.clip = name;
  v.dataset.failed = "";
  v.loop = Boolean(meta.loop);
  v.muted = true;
  v.poster = clipFile(name, ".webp");
  v.src = clipFile(name, ".mp4");
  v.load();
}

function canSeekTo(v, t) {
  if (v.readyState < 1 || v.seeking) return false;
  if (!v.seekable || v.seekable.length === 0) return false;
  for (let i = 0; i < v.seekable.length; i++) {
    if (t >= v.seekable.start(i) - 0.05 && t <= v.seekable.end(i) + 0.05) {
      return true;
    }
  }
  return false;
}

function setClip(name, nextName, targetTime, shouldPlay, userScrub = false) {
  setMediaMode("film", name);
  $("film").style.setProperty("--clip-pos", clipPosition(name));
  clipWantPlay = shouldPlay;

  let switched = false;
  if (currentClip !== name) {
    switched = true;
    currentClip = name;
    lastPausedTarget = -1;
    lastSeekAt = performance.now();
    posterEl.parentElement.querySelector("source")?.remove();
    posterEl.src = clipFile(name, ".webp");

    if (!still) {
      const other = 1 - activeSlot;
      // Corte seco: esconde imediatamente o slot que sai antes de recarregar qualquer coisa.
      vids[activeSlot].pause();
      vids[activeSlot].classList.remove("active");

      if (vids[other].dataset.clip === name && !vids[other].dataset.failed) {
        activeSlot = other;
      } else {
        loadInto(vids[activeSlot], name);
      }

      const cur = vids[activeSlot];
      cur.loop = Boolean(CLIP_META[name]?.loop);
      if (cur.readyState >= 2 && !cur.dataset.failed) {
        cur.classList.add("active");
      } else {
        cur.classList.remove("active");
      }
      // Se o clipe pré-carregado já estava parado no fim ou deslocado, volta para o alvo uma vez.
      if (cur.readyState >= 1 && !cur.seeking) {
        const dur =
          Number.isFinite(cur.duration) && cur.duration > 0 ? cur.duration : 99;
        const wanted = cur.loop
          ? targetTime % dur
          : cl(targetTime, 0, Math.max(0, dur - 0.06));
        if (Math.abs(cur.currentTime - wanted) > 0.25 && canSeekTo(cur, wanted)) {
          try {
            cur.currentTime = wanted;
          } catch {}
        }
      }
    }
  }

  // Carrega o próximo clipe apenas no slot inativo (que já está visibility:hidden sem transição).
  if (!still) {
    const wantedNext = nextName || null;
    if (wantedNext !== preloadClip || switched) {
      preloadClip = wantedNext;
      const standby = vids[1 - activeSlot];
      if (standby.dataset.clip !== (wantedNext || "")) {
        loadInto(standby, wantedNext);
      }
    }
  }

  if (still) {
    for (const v of vids) {
      v.pause();
      v.classList.remove("active");
    }
    return;
  }

  const v = vids[activeSlot];
  if (v.dataset.failed) return;
  const meta = CLIP_META[name] || {};
  const hasDur = Number.isFinite(v.duration) && v.duration > 0;
  const dur = hasDur ? v.duration : 99;
  const clamped = meta.loop
    ? hasDur
      ? targetTime % dur
      : 0
    : cl(targetTime, 0, Math.max(0, dur - 0.06));
  const atEnd = !meta.loop && hasDur && targetTime >= dur - 0.08;

  if (shouldPlay) {
    lastPausedTarget = -1;
    // Só corrige drift se não estiver buscando e após >= 1 s desde a última busca/troca.
    const now = performance.now();
    if (
      !v.seeking &&
      (userScrub || now - lastSeekAt >= 1000) &&
      !meta.loop &&
      v.readyState >= 2
    ) {
      const drift = Math.abs(v.currentTime - clamped);
      if ((userScrub && drift > 0.15) || drift > 0.55) {
        if (canSeekTo(v, clamped)) {
          lastSeekAt = now;
          try {
            v.currentTime = clamped;
          } catch {}
        }
      }
    }
    if (!atEnd) {
      if (v.paused) {
        v.play().catch(() => {});
      }
    } else if (!v.paused) {
      v.pause();
    }
  } else {
    if (!v.paused) v.pause();
    // Pausado: só busca quando o alvo efetivamente mudar e não estiver buscando.
    if (
      !v.seeking &&
      Math.abs(clamped - lastPausedTarget) > 0.04 &&
      canSeekTo(v, clamped)
    ) {
      lastPausedTarget = clamped;
      lastSeekAt = performance.now();
      try {
        v.currentTime = clamped;
      } catch {}
    }
  }
}

function syncVisual(userScrub = false) {
  if (phase === "intro") {
    setClip("abertura", null, 0, true, false);
    return;
  }
  if (phase === "guess" || phase === "res") {
    setMediaMode("map", "map");
    // Adianta o primeiro clipe da batalha enquanto a pessoa está no mapa.
    if (!still && preloadClip !== SEGMENTS[0][2]) {
      preloadClip = SEGMENTS[0][2];
      loadInto(vids[1 - activeSlot], preloadClip);
    }
    return;
  }
  if (phase === "dec" || phase === "decR") {
    setClip("07-nagumo", "08-rente-a-agua", 0, true, false);
    return;
  }
  if (phase === "end") {
    setClip("12-fim-de-tarde", null, 0, true, false);
    return;
  }
  // phase === "bat": alterna filme e mapa seguindo T
  const idx = SEGMENTS.findIndex(([a, b]) => T >= a && T < b);
  if (idx === -1) {
    setMediaMode("map", "map");
    const nextSeg = SEGMENTS.find(([a]) => a > T);
    if (!still && nextSeg) {
      const nextName = nextSeg[2];
      if (preloadClip !== nextName) {
        preloadClip = nextName;
        loadInto(vids[1 - activeSlot], nextName);
      }
    }
    return;
  }
  const [tStart, , clipName, offset] = SEGMENTS[idx];
  const nextName =
    clipName === "06-reconhecimento"
      ? "07-nagumo"
      : SEGMENTS[idx + 1]?.[2] || null;
  const target = Math.max(0, T - tStart + offset);
  setClip(clipName, nextName, target, playing, userScrub);
}

/* ---------- desenho do mapa no traço do episódio ---------- */
const probe = document.body.appendChild(document.createElement("i"));
probe.hidden = true;
function paint() {
  for (const k of [
    "tinta",
    "mar-fundo",
    "mar",
    "mar-claro",
    "terra",
    "osso",
    "osso-marca",
    "dourado",
    "vermelho",
    "fogo",
  ]) {
    probe.style.color = `var(--${k})`;
    col[k] = getComputedStyle(probe).color;
  }
  dirty = true;
  drawPac();
}

const DEPTHS = [
  [-172, 34, "5140", 0],
  [-155, 22, "4820", 0],
  [-136, 36, "4180", 0],
  [-120, 12, "4960", 0],
  [162, 34, "5410", 0],
  [154, 18, "5690", 0],
  [-45, 28, "4710", 0],
  [-30, 6, "5230", 0],
  [-20, -20, "4890", 0],
  [75, -16, "4640", 0],
  [181, 31.2, "5240", 12],
  [184.2, 29.5, "4910", 12],
  [179.4, 27.6, "5586", 12],
  [183.4, 32.8, "5120", 12],
  [185.6, 30.8, "4680", 12],
];

function drawCompassRose(g, x, y, r) {
  g.save();
  g.translate(x, y);
  g.globalAlpha = 0.2;
  g.strokeStyle = col.osso;
  g.fillStyle = col.osso;
  g.lineWidth = 1.25;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const major = i % 2 === 0;
    const len = major ? r * 1.15 : r * 0.78;
    const w = major ? r * 0.14 : r * 0.08;
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, -len);
    g.lineTo(w, 0);
    g.lineTo(0, 0);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(0, -len);
    g.lineTo(-w, 0);
    g.lineTo(0, 0);
    g.closePath();
    g.stroke();
    g.restore();
  }
  g.font = '700 12px "IBM Plex Mono", monospace';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("N", 0, -r * 1.32);
  g.restore();
}

function world(g, c, w, h) {
  const seaGrad = g.createRadialGradient(
    w * 0.52,
    h * 0.48,
    Math.min(w, h) * 0.08,
    w * 0.52,
    h * 0.48,
    Math.max(w, h) * 0.85,
  );
  seaGrad.addColorStop(0, col["mar-claro"]);
  seaGrad.addColorStop(0.55, col.mar);
  seaGrad.addColorStop(1, col["mar-fundo"]);
  g.fillStyle = seaGrad;
  g.fillRect(0, 0, w, h);

  const dpr = g.canvas.width / w;
  const st = c.z > 30 ? 2 : c.z > 9 ? 10 : 30;

  g.lineWidth = 1;
  g.strokeStyle = col.osso;
  g.globalAlpha = 0.13;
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

  g.save();
  g.font = '400 11px "IBM Plex Mono", monospace';
  g.fillStyle = col.tinta;
  g.globalAlpha = 0.28;
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const [lo, la, num, minZ] of DEPTHS) {
    if (c.z < minZ) continue;
    const px = (near(lo, c.x) - c.x) * c.z + w / 2;
    const py = h / 2 - (my(la) - c.y) * c.z;
    if (px > 24 && px < w - 24 && py > 24 && py < h - 24) {
      g.fillText(num, px, py);
    }
  }
  g.restore();

  if (g === cx) {
    const r = w < 600 ? 30 : 54;
    const rx = w < 600 ? w - 48 : w - 98;
    const ry = w < 600 ? h - 54 : h - 98;
    drawCompassRose(g, rx, ry, r);
  }

  g.globalAlpha = 1;
  if (!land) return;
  const off = [];
  for (let k = -2; k <= 2; k++)
    if (
      (k * 360 + 360 - c.x) * c.z > -w / 2 &&
      (k * 360 - 360 - c.x) * c.z < w / 2
    )
      off.push(k * 360);
  const go = (f, dx = 0, dy = 0) => {
    for (const o of off) {
      g.save();
      g.setTransform(
        dpr * c.z,
        0,
        0,
        -dpr * c.z,
        dpr * (w / 2 + (o - c.x) * c.z + dx),
        dpr * (h / 2 + c.y * c.z + dy),
      );
      f();
      g.restore();
    }
  };

  g.lineJoin = "round";
  go(
    () => {
      g.fillStyle = "rgba(11, 10, 31, 0.36)";
      g.fill(land, "evenodd");
    },
    3.5,
    4.5,
  );
  go(
    () => {
      g.fillStyle = col.tinta;
      g.fill(land, "evenodd");
    },
    1.6,
    2.1,
  );
  go(() => {
    g.fillStyle = col.terra;
    g.fill(land, "evenodd");
    g.strokeStyle = col.tinta;
    g.lineWidth = 1.4 / c.z;
    g.stroke(land);
  });

  if (g === cx && c.z < 24) atlas(g, c, w, h);
}

function atlas(g, c, w, h) {
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  const small = w < 600;
  const hasDesktopTextCol = w >= 900 && (phase === "guess" || phase === "res");
  const names = [
    ["AMÉRICA", -105, 49],
    ["DO NORTE", -105, 49, 1],
    ["AMÉRICA", -60, -9],
    ["DO SUL", -60, -9, 1],
    ["ÁFRICA", 19, 9],
    ["EUROPA", 26, 53],
    ["ÁSIA", 95, 50],
    ["OCEANIA", 134, -25],
    ["PACÍFICO", -157, 6],
    ["ATLÂNTICO", -31, 15],
    ["ÍNDICO", 84, -25],
  ];
  for (const [i, [label, lo, la, second]] of names.entries()) {
    const [x, y] = P(near(lo, c.x), la),
      water = i >= 8,
      fs = cl(c.z * 3.1, small ? 11 : 12.5, small ? 14.5 : 17);
    if (c.z < 2.2 && (label === "EUROPA" || label === "OCEANIA")) continue;
    if (water && c.z < 1.55) continue;
    g.font = `700 ${fs}px "IBM Plex Mono", monospace`;
    const tw = g.measureText(label).width;
    if (x - tw / 2 < 12 || x + tw / 2 > w - 12 || y < 62 || y > h - 34)
      continue;
    const yy = y + (second ? fs * 1.2 : 0);
    // Nunca escreve nome atrás da coluna de texto no computador.
    if (hasDesktopTextCol && x - tw / 2 < 520 && yy > h - 430) continue;
    g.lineWidth = 4;
    g.strokeStyle = col.tinta;
    g.globalAlpha = water ? 0.85 : 0.94;
    if (water) {
      g.strokeText("OCEANO", x, yy - fs * 1.25);
      g.strokeText(label, x, yy);
      g.fillStyle = col.osso;
      g.fillText("OCEANO", x, yy - fs * 1.25);
      g.fillText(label, x, yy);
    } else {
      g.strokeText(label, x, yy);
      g.fillStyle = col.osso;
      g.fillText(label, x, yy);
    }
  }
  g.restore();
}

const P = (lo, la) => [
  (lo - cam.x) * cam.z + W / 2,
  H / 2 - (my(la) - cam.y) * cam.z,
];
const near = (lo, x) => lo + 360 * Math.round((x - lo) / 360);

function mapLabel(g, s, x, y, sz = 13, al = "center") {
  const txt = s.toUpperCase();
  g.save();
  g.font = `700 ${sz}px "IBM Plex Mono", monospace`;
  g.textAlign = al;
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = 4.5;
  g.strokeStyle = col.tinta;
  g.strokeText(txt, x, y);
  g.fillStyle = col.osso;
  g.fillText(txt, x, y);
  g.restore();
}

function ringMark(lo, la, color, lab, active = false) {
  const [x, y] = P(near(lo, cam.x), la);
  cx.save();
  cx.strokeStyle = col.tinta;
  cx.lineWidth = active ? 6 : 4;
  cx.beginPath();
  cx.arc(x, y, active ? 18 : 13, 0, Math.PI * 2);
  cx.stroke();

  cx.strokeStyle = color;
  cx.lineWidth = active ? 3 : 2.2;
  cx.beginPath();
  cx.arc(x, y, active ? 18 : 13, 0, Math.PI * 2);
  cx.stroke();

  if (active) {
    cx.beginPath();
    cx.arc(x, y, 24, -0.5, 4.4);
    cx.stroke();
    cx.fillStyle = color;
    cx.beginPath();
    cx.arc(x, y, 3.5, 0, Math.PI * 2);
    cx.fill();
  }
  cx.restore();
  if (lab) mapLabel(cx, lab, x, y + (active ? 32 : 24), 12);
}

function atoll() {
  const [x, y] = P(near(MID[0], cam.x), MID[1]),
    r = cl(cam.z * 0.16, 8, 28);
  cx.save();
  cx.fillStyle = col["mar-claro"];
  cx.strokeStyle = col.tinta;
  cx.lineWidth = 2;
  cx.beginPath();
  cx.arc(x, y, r * 1.25, 0, Math.PI * 2);
  cx.fill();
  cx.stroke();

  cx.strokeStyle = col.osso;
  cx.lineWidth = Math.max(1.5, r * 0.12);
  cx.beginPath();
  cx.arc(x, y, r, -0.4, 4.1);
  cx.stroke();

  cx.fillStyle = col.terra;
  cx.strokeStyle = col.tinta;
  cx.lineWidth = 1.5;
  cx.beginPath();
  cx.ellipse(x - r * 0.15, y + r * 0.45, r * 0.42, r * 0.2, -0.35, 0, 7);
  cx.fill();
  cx.stroke();
  cx.beginPath();
  cx.ellipse(x + r * 0.52, y + r * 0.35, r * 0.26, r * 0.18, 0.5, 0, 7);
  cx.fill();
  cx.stroke();
  cx.restore();

  if (x >= 0 && x < W && y >= 0 && y < H)
    mapLabel(
      cx,
      "Midway",
      cl(x, 42, W - 42),
      y + r * 1.25 + 24 > H ? y - r * 1.25 - 12 : y + r * 1.25 + 20,
      13,
    );
}

function smoke(x, y, t0, k = 1) {
  const a = T - t0;
  if (a < 0) return;
  const u = cl(a / 1.1, 0, 1),
    z = cl(cam.z / 90, 0.65, 1.45) * k;
  cx.save();
  if (a < 0.7) {
    cx.strokeStyle = col.osso;
    cx.globalAlpha = 1 - a / 0.7;
    cx.lineWidth = 2.5;
    cx.beginPath();
    cx.arc(x, y, a * 42 * z, 0, 7);
    cx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const g = still ? i / 10 : (T * 0.3 + i / 10) % 1;
    cx.globalAlpha = u * (1 - g * 0.8) * 0.85;
    cx.fillStyle = g < 0.22 ? col.fogo : g < 0.55 ? "#5a3326" : "#2f1e1c";
    const w = Math.sin(i * 2.3 + T) * 3.5 * g;
    cx.beginPath();
    cx.arc(x + (g * 26 + w) * z, y - g * 40 * z, (4 + g * 12) * z, 0, 7);
    cx.fill();
  }
  cx.globalAlpha = u;
  cx.fillStyle = col.fogo;
  cx.beginPath();
  cx.arc(x, y, (4.5 + Math.sin(T * 16) * 1.1) * z, 0, 7);
  cx.fill();
  cx.restore();
}

function ship(s) {
  const a = posOf(s, T),
    b = posOf(s, T + 0.4),
    [x, y] = P(...a),
    [x2, y2] = P(...b);
  if (x < -90 || x > W + 90 || y < -90 || y > H + 90) return;
  const h =
    Math.hypot(x2 - x, y2 - y) > 0.02 ? Math.atan2(y2 - y, x2 - x) : s.h || 0;
  s.h = h;
  const L = cl(cam.z * 0.44, 28, 76),
    w = L * 0.22,
    gone = s.sink ? cl((T - s.sink) / 1.6, 0, 1) : 0,
    moving = !(s.hit.length && T > s.hit.at(-1) + 0.5);

  cx.save();
  cx.translate(x, y);
  cx.rotate(h);

  if (moving) {
    cx.strokeStyle = col.osso;
    cx.globalAlpha = 0.65;
    cx.lineWidth = 1.6;
    cx.setLineDash([L * 0.16, L * 0.1]);
    cx.beginPath();
    cx.moveTo(-L * 0.48, -w * 0.26);
    cx.lineTo(-L * 1.35, -w * 0.82);
    cx.moveTo(-L * 0.48, w * 0.26);
    cx.lineTo(-L * 1.35, w * 0.82);
    cx.moveTo(-L * 0.52, 0);
    cx.lineTo(-L * 1.12, 0);
    cx.stroke();
    cx.setLineDash([]);
  }

  cx.globalAlpha = 1 - gone;
  const k = 1 - gone * 0.35;
  cx.scale(k, k);

  cx.beginPath();
  cx.moveTo(-L / 2, -w / 2);
  cx.lineTo(L * 0.32, -w / 2);
  cx.quadraticCurveTo(L * 0.47, -w * 0.36, L / 2, 0);
  cx.quadraticCurveTo(L * 0.47, w * 0.36, L * 0.32, w / 2);
  cx.lineTo(-L / 2, w / 2);
  cx.closePath();
  cx.fillStyle = s.j ? "#c99f62" : "#9c947d";
  cx.fill();
  cx.strokeStyle = col.tinta;
  cx.lineWidth = 2;
  cx.stroke();

  cx.strokeStyle = col.tinta;
  cx.globalAlpha = (1 - gone) * 0.45;
  cx.lineWidth = 1;
  cx.setLineDash([L * 0.08, L * 0.05]);
  cx.beginPath();
  cx.moveTo(-L * 0.42, 0);
  cx.lineTo(L * 0.38, 0);
  cx.stroke();
  cx.setLineDash([]);
  cx.globalAlpha = 1 - gone;

  cx.fillStyle = s.j ? "#4c4338" : "#2b3944";
  cx.strokeStyle = col.tinta;
  cx.lineWidth = 1.4;
  const iyOff = s.bb ? -w * 0.56 : w * 0.26;
  cx.fillRect(L * 0.02, iyOff, L * 0.14, w * 0.3);
  cx.strokeRect(L * 0.02, iyOff, L * 0.14, w * 0.3);

  if (s.j) {
    cx.fillStyle = col.vermelho;
    cx.beginPath();
    cx.arc(L * 0.3, 0, w * 0.32, 0, Math.PI * 2);
    cx.fill();
  } else {
    cx.fillStyle = col.tinta;
    cx.font = `700 ${Math.max(8, w * 0.72)}px "IBM Plex Mono", monospace`;
    cx.textAlign = "center";
    cx.textBaseline = "middle";
    cx.fillText(s.d, L * 0.3, 0.5);
  }
  cx.restore();

  if (gone < 1) {
    for (const t of s.hit) {
      smoke(x + (t === 53.6 ? L * 0.2 : 0), y, t, 1 - gone);
    }
  }
  if (gone) {
    cx.save();
    cx.strokeStyle = col.vermelho;
    cx.lineWidth = 2.4;
    cx.globalAlpha = 0.9 * gone;
    cx.beginPath();
    cx.moveTo(x - 7, y - 7);
    cx.lineTo(x + 7, y + 7);
    cx.moveTo(x + 7, y - 7);
    cx.lineTo(x - 7, y + 7);
    cx.stroke();
    cx.restore();
  }
  labelShip(s, x, y, w / 2 + L * 0.16 + 15);
}

function fleetRings() {
  const groups = [
    { ships: SHIPS.filter((s) => s.j), color: col.vermelho, label: "FROTA JAPONESA" },
    { ships: SHIPS.filter((s) => !s.j && s.p === T16), color: col.osso, label: "" },
    { ships: SHIPS.filter((s) => !s.j && s.p === T17), color: col.osso, label: "" },
  ];
  for (const grp of groups) {
    const alive = grp.ships.filter((s) => !(s.sink && T > s.sink));
    if (!alive.length) continue;
    const pts = alive.map((s) => P(...posOf(s, T)));
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const myy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    let rad = 28;
    for (const [px, py] of pts) rad = Math.max(rad, Math.hypot(px - mx, py - myy) + 28);
    if (mx < -rad || mx > W + rad || myy < -rad || myy > H + rad) continue;
    cx.save();
    cx.strokeStyle = col.tinta;
    cx.lineWidth = 4;
    cx.globalAlpha = 0.6;
    cx.beginPath();
    cx.arc(mx, myy, rad, 0, Math.PI * 2);
    cx.stroke();
    cx.strokeStyle = grp.color;
    cx.lineWidth = 2.2;
    cx.globalAlpha = 0.92;
    cx.beginPath();
    cx.arc(mx, myy, rad, 0, Math.PI * 2);
    cx.stroke();
    cx.restore();
    if (grp.label && myy - rad > 56) {
      mapLabel(cx, grp.label, cl(mx, 80, W - 80), myy - rad - 14, 12);
    }
  }
}

function plane(x, y, h, j, a = 1, sz = 1) {
  cx.save();
  cx.globalAlpha = a;
  cx.translate(x, y);
  cx.rotate(h);
  const z = cl(cam.z / 75, 0.85, 1.35) * sz;
  cx.scale(z, z);

  cx.fillStyle = j ? col.osso : "#5a7d96";
  cx.strokeStyle = col.tinta;
  cx.lineWidth = 1.4;
  cx.beginPath();
  cx.ellipse(0, 0, 7.5, 1.8, 0, 0, Math.PI * 2);
  cx.fill();
  cx.stroke();

  cx.beginPath();
  cx.moveTo(3.4, 0);
  cx.lineTo(0.8, -8.5);
  cx.lineTo(-1.8, -8.5);
  cx.lineTo(-1.4, 8.5);
  cx.lineTo(0.8, 8.5);
  cx.closePath();
  cx.fill();
  cx.stroke();

  cx.fillRect(-6.8, -3.2, 2.2, 6.4);
  cx.strokeRect(-6.8, -3.2, 2.2, 6.4);

  if (j) {
    cx.fillStyle = col.vermelho;
    for (const q of [-5.4, 5.4]) {
      cx.beginPath();
      cx.arc(-0.2, q, 1.5, 0, Math.PI * 2);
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
  cx.save();
  cx.setLineDash([4, 7]);
  cx.lineWidth = 2;
  cx.strokeStyle = j ? col.vermelho : col.osso;
  cx.globalAlpha = 0.72;
  cx.beginPath();
  for (let k = 0; k <= f + 0.001; k += 0.04) {
    const p = q(k);
    k ? cx.lineTo(...p) : cx.moveTo(...p);
  }
  cx.stroke();
  cx.restore();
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
          cx.save();
          cx.globalAlpha = al;
          cx.fillStyle = col.fogo;
          cx.beginPath();
          cx.arc(
            p[0] - Math.sin(h) * o,
            p[1] + Math.cos(h) * o,
            5 + 9 * (1 - al),
            0,
            7,
          );
          cx.fill();
          cx.restore();
        }
      }
    } else if (T > t1) al = 1 - (T - t1) / 0.5;
    if (al > 0) plane(p[0] - Math.sin(h) * o, p[1] + Math.cos(h) * o, h, j, al);
  }
}

const labels = [];
function labelShip(s, x, y, offset) {
  if (x < 0 || x > W || y < 0 || y > H) return;
  cx.font = '700 12px "IBM Plex Mono", monospace';
  const half = cx.measureText(s.n.toUpperCase()).width / 2 + 4;
  const left = cl(x, half + 8, W - half - 8);
  for (const dy of [
    offset,
    -offset + 9,
    offset + 19,
    -offset - 10,
    offset + 38,
  ]) {
    const top = y + dy;
    if (
      top < 54 ||
      top > H - 24 ||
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
  fleetRings();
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
  for (const [x, y, , n] of labels) mapLabel(cx, n, x, y, 12);
}

function draw() {
  world(cx, cam, W, H);
  if (phase === "guess" || phase === "res") {
    tries.forEach((t, i) =>
      ringMark(
        t.p[0],
        t.p[1],
        t.d < NEAR ? col.dourado : col.osso,
        phase === "res" ? "" : String(i + 1) + "ª",
        false,
      ),
    );
    if (pin) ringMark(pin[0], pin[1], col.vermelho, "", true);
    if (phase === "res") {
      const b = best();
      if (b) {
        const m = P(near(MID[0], cam.x), MID[1]),
          g = P(near(b.p[0], near(MID[0], cam.x)), b.p[1]);
        cx.save();
        cx.strokeStyle = col.vermelho;
        cx.lineWidth = 3;
        cx.setLineDash([8, 6]);
        cx.beginPath();
        cx.moveTo(...g);
        cx.lineTo(...m);
        cx.stroke();
        cx.restore();
      }
      ringMark(MID[0], MID[1], col.vermelho, "", true);
      atoll();
    }
  } else if (phase === "bat") {
    battle();
  }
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
const mapHelp = cv.getAttribute("aria-label");

export function syncLoginVisibility() {
  const inAction =
    phase === "bat" || phase === "dec" || phase === "decR";
  if (!$("stage").hidden) {
    $("login").hidden = inAction;
  }
}

function show(p) {
  const guessing = p === "pGuess";
  $("stage").dataset.state = p;
  for (const el of document.querySelectorAll("#ctl .panel"))
    el.hidden = el.id !== p;
  $("zoom").hidden = !guessing;
  $("stageCredit").hidden = guessing || p === "pRes";
  $("coords").hidden = true;
  syncLoginVisibility();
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
  if (p === "pIntro") typePlaque($("introPlaque"), "4 DE JUNHO DE 1942");
  if (p === "pRes") typePlaque($("resPlaque"), "ATOL DE MIDWAY", "Pacífico Norte");
  if (p === "pDec")
    typePlaque($("decPlaque"), "CHUICHI NAGUMO", "Ponte do Akagi");
  if (p === "pDecR")
    typePlaque($("decRPlaque"), "CHUICHI NAGUMO", "Ponte do Akagi");
  if (p === "pEnd")
    typePlaque($("endPlaque"), "FIM DE TARDE", "4 de junho de 1942");
  syncVisual(false);
  $(p).tabIndex = -1;
  $(p).focus({ preventScroll: true });
  window.scrollTo(0, 0);
  size();
}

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

function enterGuess() {
  phase = "guess";
  $("ttl").textContent = "Onde foi a Batalha de Midway?";
  show("pGuess");
  cam = { x: -50, y: 20, z: Math.max(H / 208, W / 305) };
  limit();
  dirty = true;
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

function countUp(el, end) {
  clearInterval(el._t);
  if (still || !end) {
    el.textContent = nf(end);
    return;
  }
  const t0 = performance.now();
  el.textContent = "0";
  el._t = setInterval(() => {
    const k = cl((performance.now() - t0) / 1100, 0, 1);
    el.textContent = nf(end * (1 - (1 - k) ** 3));
    if (k >= 1) clearInterval(el._t);
  }, 32);
}

function reveal(quick) {
  $("ttl").textContent = "Batalha de Midway";
  phase = "res";
  pin = null;
  show("pRes");
  $("zoom").hidden = true;
  const b = best();
  countUp($("pts"), score());
  $("verdict").textContent = !b
    ? "Era aqui"
    : b.d < 50
      ? "Em cheio!"
      : b.d < NEAR
        ? "Você acertou"
        : b.d < 2500
          ? "Passou perto"
          : "Passou longe";
  $("resTxt").textContent = !b
    ? "Midway é um atol no meio do Pacífico Norte, a noroeste do Havaí."
    : b.d < 50
      ? "Você marcou bem em cima do atol."
      : b.d < NEAR
        ? `Seu palpite ficou a ${nf(b.d)} km do atol.`
        : `Seu melhor palpite ficou a ${nf(b.d)} km. Midway fica no meio do Pacífico Norte, a noroeste do Havaí.`;

  // Calcula o enquadramento dentro da área livre do mapa (no celular: janela superior; no computador: à direita da coluna de texto).
  const g = b ? near(b.p[0], MID[0]) : MID[0],
    y0 = b ? my(b.p[1]) : my(MID[1]),
    y1 = my(MID[1]);
  const desktop = innerWidth >= 900;
  const leftPad = desktop ? 48 + Math.min(520, W * 0.44) + 72 : 56;
  const rightPad = desktop ? 64 : 56;
  const topPad = desktop ? 96 : 74;
  const botPad = desktop ? 72 : 52;
  const availW = Math.max(160, W - leftPad - rightPad);
  const availH = Math.max(140, H - topPad - botPad);
  const spanX = Math.max(14, Math.abs(g - MID[0]) * 1.18);
  const spanY = Math.max(10, Math.abs(y0 - y1) * 1.25);
  const minZ = Math.max(H / 235, W / 360);
  const maxZ = Math.min(W / 36, 26);
  const z = cl(Math.min(availW / spanX, availH / spanY), minZ, maxZ);
  const cxBox = leftPad + availW / 2;
  const cyBox = topPad + availH / 2;
  const camX = (g + MID[0]) / 2 - (cxBox - W / 2) / z;
  const camY = (y0 + y1) / 2 + (cyBox - H / 2) / z;
  flyTo({ x: camX, y: camY, z }, quick ? 0 : 1800);
}

function buildTicks() {
  const wrap = $("seekTicks");
  if (!wrap || wrap.childElementCount) return;
  for (const [sec] of CAP) {
    if (sec <= 0 || sec >= END) continue;
    const tick = document.createElement("i");
    tick.style.left = (sec / END) * 100 + "%";
    wrap.append(tick);
  }
}

function shipSVG(isJp) {
  // Silhueta arredondada de porta-aviões: convés reto e comprido com pontas suaves, ilha pequena, chama e linha d'água
  const island = isJp
    ? '<rect x="14" y="7" width="4" height="3.5" rx="1"/><rect x="15.4" y="4.5" width="1.2" height="3" rx="0.6"/>'
    : '<rect x="22" y="6.5" width="4.5" height="4" rx="1"/><rect x="23.6" y="4" width="1.2" height="3" rx="0.6"/>';
  return (
    '<svg class="ship-icon" viewBox="0 0 40 20" aria-hidden="true">' +
    '<g class="hull-group">' +
    '<rect x="2" y="10.5" width="36" height="2.2" rx="1.1"/>' +
    '<path d="M5.5 12.5h29c.6 0 1 .6.7 1.2l-1.4 2.2c-.3.5-.8.8-1.4.8H8.2c-.6 0-1.1-.3-1.4-.8L5.4 13.7c-.3-.6.1-1.2.1-1.2z"/>' +
    island +
    "</g>" +
    '<path class="water" fill="none" stroke="#1B6A6E" stroke-width="1.8" stroke-linecap="round" d="M2 16.5q4-2 8 0t8 0t8 0t8 0t5 0"/>' +
    '<g class="flame">' +
    '<circle cx="19" cy="3.5" r="3" fill="#5A3326"/>' +
    '<circle cx="22.5" cy="2" r="2.2" fill="#3D221A"/>' +
    '<path fill="#FF7A1A" d="M14 10.5c0-4 2.5-6.5 4.2-8.5c1.5 2.2 3.8 4.5 3.8 8.5z"/>' +
    '<path fill="#FFE066" d="M16.2 10.5c0-2 1-3.4 2-4.6c1 1.2 1.8 2.6 1.8 4.6z"/>' +
    "</g></svg>"
  );
}

function start() {
  event("iniciou_batalha", "midway");
  phase = "bat";
  T = 0;
  ci = -1;
  decided = false;
  $("ttl").textContent = "Batalha de Midway";
  buildTicks();
  playing = true;
  show("pBat");
  $("zoom").hidden = true;
  last = 0;
  cap();
  audio();
  cam = shot(0);
  syncVisual(false);
  btn();
}

function btn() {
  const label = playing ? "Pausar" : T >= END ? "Rever" : "Continuar";
  $("play").setAttribute("aria-label", label);
  $("play").querySelector("span").textContent = label;
  $("play")
    .querySelector("use")
    .setAttribute("href", playing ? "#pause" : "#start");
}

function replay(el, cls) {
  if (still) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
function fleetSide(isJp, label, cls, state) {
  return (
    `<div class="fleet-side ${cls}"><span class="fleet-tag">${label}</span>` +
    SHIPS.map((s, j) =>
      Boolean(s.j) === isJp
        ? `<span class="carrier ${state[j]}" title="${s.n}">${shipSVG(isJp)}<span class="ship-name">${s.n}</span></span>`
        : "",
    ).join("") +
    "</div>"
  );
}

let ci = -1;
function cap() {
  let i = 0;
  while (i < CAP.length - 1 && T >= CAP[i + 1][0]) i++;
  if (i !== ci) {
    ci = i;
    typePlaque($("clk"), CAP[i][1]);
    $("cap").textContent = CAP[i][2];
    replay($("cap"), "entra");
  }
  $("seek").value = T;
  $("seekFill").style.width = cl((T / END) * 100, 0, 100) + "%";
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
    $("fleet").innerHTML =
      fleetSide(true, "Japão", "jp", state) +
      '<span class="fleet-sep" aria-hidden="true"></span>' +
      fleetSide(false, "EUA", "us", state);
  }
}

function decide() {
  playing = false;
  decided = true;
  phase = "dec";
  show("pDec");
  hush();
}

function answer(a) {
  event("decisao", "midway", a ? "atacar" : "recolher");
  phase = "decR";
  show("pDecR");
  $("dT").textContent = a ? "Nagumo não arriscou" : "Foi a escolha de Nagumo";
  $("dX").textContent = a
    ? "O contra-almirante Yamaguchi, a bordo do Hiryu, defendia atacar logo. Nagumo preferiu recolher os aviões e preparar um ataque completo."
    : "Ele quis atacar com força total. O contra-almirante Yamaguchi achava a demora perigosa, e historiadores ainda debatem se havia saída melhor.";
}

function finish() {
  playing = false;
  phase = "end";
  const state = SHIPS.map((s) => (s.sink ? "gone" : ""));
  $("placar").innerHTML =
    fleetSide(true, "Japão", "jp", state) + fleetSide(false, "EUA", "us", state);
  show("pEnd");
  hush();
  event("terminou_batalha", "midway");
  $("mine").textContent = best()
    ? "Seu resultado foi de " + nf(score()) + (score() === 1 ? " ponto." : " pontos.")
    : "";
}

function seek(v) {
  T = decided ? +v : Math.min(+v, DEC);
  cap();
  dirty = true;
  if (!decided && T >= DEC) decide();
  else if (T >= END) finish();
  else syncVisual(true);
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
  $("snd").setAttribute("aria-label", "Sem som");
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
  } else if (phase === "bat") {
    if (playing) {
      const o = T,
        oldCaption = ci;
      T = Math.min(END, T + dt);
      for (const b of BOOMS)
        if (o < b && T >= b) {
          boom();
          replay($("scene"), "abalo");
        }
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
      else syncVisual(false);
    }
    cam = shot(T);
  }
  if (dirty && W && $("stage").dataset.media === "map") {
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
  if (currentClip) {
    $("film").style.setProperty("--clip-pos", clipPosition(currentClip));
  }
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
  ["Midway, 1942", -177.37, 28.21, 0, -14],
  ["Guadalcanal, 1942", 160, -9.5, 0, -14],
  ["Golfo de Leyte, 1944", 125.5, 10.8, 0, 24],
  ["Iwo Jima, 1945", 141.3, 24.8, 8, -14],
  ["Okinawa, 1945", 128, 26.5, -6, 24],
];

function drawPac() {
  const c = $("pac"),
    r = c.getBoundingClientRect();
  if (!r.width || !col.mar) return;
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
  g.strokeStyle = col.vermelho;
  g.lineWidth = 2.2;
  g.setLineDash([5, 6]);
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[1], p[2]) : g.moveTo(p[1], p[2])));
  g.stroke();
  g.setLineDash([]);
  for (const [, x, y] of pts) {
    g.strokeStyle = col.tinta;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = col.vermelho;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = col.osso;
    g.beginPath();
    g.arc(x, y, 3, 0, Math.PI * 2);
    g.fill();
  }
  for (const [n, x, y, ox, oy] of pts) {
    const s = r.width < 520 ? 11 : 12.5;
    g.font = `700 ${s}px "IBM Plex Mono", monospace`;
    const w = g.measureText(n.toUpperCase()).width / 2 + 8;
    mapLabel(g, n, cl(x + ox, w, r.width - w), y + oy, s);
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
    .join(" · ");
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

$("startGame").onclick = enterGuess;
$("zin").onclick = () => zoomAt(1.6);
$("zout").onclick = () => zoomAt(0.625);
$("ok").onclick = confirm_;
$("skip").onclick = () => reveal();
$("go").onclick = start;
$("play").onclick = () => {
  if (fly) fly = null;
  if (T >= END) {
    start();
    return;
  }
  playing = !playing;
  audio();
  if (!playing) hush();
  syncVisual(false);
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
  const label = sound ? "Som ligado" : "Som desligado";
  $("snd").setAttribute("aria-label", label);
  $("snd").querySelector("span").textContent = label;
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
  phase = "bat";
  playing = true;
  show("pBat");
  audio();
  syncVisual(false);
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
  const lab = $("share").querySelector("span") || $("share");
  if (await copy(s)) lab.textContent = "Copiado";
  else {
    $("mine").textContent = s;
    lab.textContent = "Copie acima";
  }
  setTimeout(() => (lab.textContent = "Copiar resultado"), 2500);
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
    for (const v of vids) v.pause();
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
show("pIntro");
requestAnimationFrame(frame);
