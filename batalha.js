import { event, copy } from "./api.js";

const $ = (i) => document.getElementById(i),
  cv = $("cv"),
  cx = cv.getContext("2d"),
  R = Math.PI / 180,
  still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const MID = [160.15, -9.6],
  END = 139.15,
  DEC = 61.45,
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

// Navegação por teclado é imediata, inclusive ao repetir uma tecla.
const root = document.documentElement;
document.addEventListener("keydown", () => { root.dataset.teclado = ""; }, true);
document.addEventListener("pointerdown", () => { delete root.dataset.teclado; }, true);

/* ---------- plaquinha datilografada, como no episódio. O texto inteiro já ocupa o lugar: a placa não muda de tamanho. ---------- */
export function datilografa(el) {
  clearInterval(el._t);
  let alvos = [...el.querySelectorAll(".plaque-main, .plaque-sub")];
  if (!alvos.length) alvos = [el];
  const textos = alvos.map((a) => a.textContent);
  const pronta = () => alvos.forEach((a, i) => (a.textContent = textos[i]));
  if (still || root.hasAttribute("data-teclado")) return pronta();
  const partes = alvos.map((a) => {
    const batido = new Text(),
      falta = document.createElement("span");
    a.replaceChildren(batido, falta);
    return [batido, falta];
  });
  const total = textos.join("").length;
  let n = 0;
  const bate = () => {
    let resto = n;
    partes.forEach(([batido, falta], i) => {
      const k = cl(resto, 0, textos[i].length);
      batido.data = textos[i].slice(0, k);
      falta.textContent = textos[i].slice(k);
      falta.className =
        resto >= 0 && k < textos[i].length ? "falta cursor" : "falta";
      resto -= textos[i].length;
    });
    if (n++ >= total) {
      clearInterval(el._t);
      pronta();
    }
  };
  bate();
  el._t = setInterval(bate, 22);
}

// Os pontos sobem até o total. Acontece uma vez por partida.
function conta(el, fim) {
  clearInterval(el._t);
  if (still || !fim || root.hasAttribute("data-teclado")) {
    el.textContent = nf(fim);
    return;
  }
  const t0 = performance.now(),
    passo = () => {
      const k = cl((performance.now() - t0) / 900, 0, 1);
      el.textContent = nf(fim * (1 - (1 - k) ** 3));
      if (k >= 1) clearInterval(el._t);
    };
  passo();
  el._t = setInterval(passo, 32);
}

/* ---------- a batalha é um filme em duas partes, com a voz do canal. T = segundo da montagem.
   Os vídeos saem de docs/arte/gerar-guadalcanal.py; se os cortes mudarem lá, mudar aqui. ---------- */
const FALAS = [
  [0.36, "Os japoneses começaram a abrir uma pista de pouso no meio de um coqueiral,"],
  [4.56, "na costa norte de Guadalcanal."],
  [6.58, "De lá, os aviões deles iam alcançar a rota dos navios"],
  [10.16, "que levavam soldado e munição dos Estados Unidos pra Austrália."],
  [14.39, "Os primeiros barcos encostaram na areia às 9h10."],
  [18.08, "Os engenheiros americanos terminaram a pista usando o rolo compressor"],
  [21.74, "que os japoneses deixaram pra trás."],
  [24.43, "Enquanto isso, o comando japonês preparava uma viagem diferente,"],
  [28.47, "grande, com navio de carga de verdade."],
  [30.85, "Eles iam tentar mandar de uma vez só 7 mil soldados e a comida que faltava,"],
  [36.15, "e pra isso precisavam calar o campo americano por uma noite."],
  [44.15, "Dois couraçados japoneses vinham bombardear o campo americano"],
  [47.67, "pra deixar passar o comboio com os 7 mil soldados."],
  [50.87, "Pra parar os couraçados, os americanos tinham só cruzadores e contratorpedeiros,"],
  [55.97, "navios bem menores, e os próprios oficiais chamavam aquela missão de suicídio."],
  [62.15, "A noite estava muito escura, com pancadas fortes de chuva,"],
  [66.07, "e as duas frotas foram se encontrar quase sem se enxergar."],
  [69.73, "Quando os holofotes acenderam e os canhões começaram,"],
  [72.89, "os navios dos dois lados estavam misturados,"],
  [75.77, "alguns a menos de um quilômetro uns dos outros."],
  [78.87, "Um contratorpedeiro passou debaixo da proa do couraçado Hiei a uns 18 metros,"],
  [84.05, "atirando com tudo o que tinha."],
  [85.83, "Os oficiais na ponte desse navio também sacaram a pistola"],
  [89.23, "e atiraram contra o couraçado."],
  [93.15, "Os tiros de tão perto acertaram a ponte do couraçado,"],
  [96.43, "e o almirante japonês foi ferido e não lembrou de mais nada da batalha."],
  [101.03, "A parte de cima do couraçado pegou fogo,"],
  [103.61, "e quem viu comparou com um prédio inteiro em chamas no meio do mar."],
  [107.77, "O preço foi enorme,"],
  [109.71, "e entre aquela noite e a manhã seguinte morreram 1.439 marinheiros americanos."],
  [116.55, "Foi a batalha no mar mais cara da história da Marinha americana,"],
  [120.37, "e mesmo assim ela fez o que tinha ido fazer."],
  [123.45, "O couraçado não bombardeou o campo, e a pista amanheceu inteira."],
  [128.51, "Nos dias seguintes,"],
  [129.91, "os aviões que saíram justamente daquela pista afundaram o couraçado"],
  [134.15, "e foram atrás do comboio."],
  [135.79, "A maioria dos navios de carga foi pro fundo."],
];
// Plaquinhas: só data e lugar que as fontes confirmam.
const MARCOS = [
  [0, "Guadalcanal, 1942"],
  [14, "7 de agosto de 1942"],
  [18, "A pista troca de mãos"],
  [24.2, "Novembro de 1942"],
  [39.8, "13 de novembro de 1942"],
  [DEC, "13 de novembro, de madrugada"],
  [DEC + 53.6, "Ao amanhecer"],
  [DEC + 66.6, "Nos dias seguintes"],
];
const ABALOS = [44.1, DEC + 12.5, DEC + 22.6, DEC + 30.3];

/* ---------- filme: dois <video> se revezam; o próximo já fica carregado ---------- */
const FILMES = {
  abertura: { laco: true },
  parte1: { t0: 0 },
  ponte: { laco: true, desk: "0% 50%" },
  parte2: { t0: DEC },
  fim: { laco: true },
};
const posterEl = $("poster"),
  vids = [$("vidA"), $("vidB")];
let slot = 0,
  atual = null,
  alvo = null;

const ativo = () => vids[slot];
const parte = (t) => (decided && t >= DEC ? "parte2" : "parte1");
// No celular entra um corte em pé, que segue o assunto e pesa menos.
const arquivo = (nome, ext) =>
  "media/guadalcanal/" + (innerWidth >= 900 ? "" : "cel/") + nome + ext;

for (const v of vids) {
  const espera = (on) => {
    if (v === ativo()) $("scene").classList.toggle("espera", on && playing);
  };
  v.addEventListener("error", () => {
    if (!v.dataset.clip) return;
    v.dataset.failed = "1";
    v.classList.remove("active");
    espera(false);
  });
  v.addEventListener("loadeddata", () => {
    if (v !== ativo()) return;
    if (FILMES[atual]?.laco && still) return;
    v.classList.add("active");
    irPara();
  });
  v.addEventListener("seeked", () => v === ativo() && irPara());
  v.addEventListener("waiting", () => espera(true));
  v.addEventListener("playing", () => espera(false));
  v.addEventListener("seeked", () => espera(false));
}

function carrega(v, nome) {
  if (v.dataset.clip === nome) return;
  v.pause();
  v.classList.remove("active");
  v.dataset.clip = nome;
  v.dataset.failed = "";
  v.loop = Boolean(FILMES[nome].laco);
  v.muted = true;
  v.src = arquivo(nome, ".mp4");
  v.load();
}
function prepara(nome) {
  if (still && FILMES[nome].laco) return;
  carrega(vids[1 - slot], nome);
}
function mostra(nome) {
  $("stage").dataset.media = "film";
  $("stage").dataset.clip = nome;
  $("film").style.setProperty(
    "--clip-pos",
    (innerWidth >= 900 && FILMES[nome].desk) || "50% 50%",
  );
  if (atual === nome) return;
  atual = nome;
  posterEl.parentElement.querySelector("source")?.remove();
  posterEl.src = arquivo(nome, ".webp");
  ativo().pause();
  ativo().classList.remove("active");
  if (vids[1 - slot].dataset.clip === nome) slot = 1 - slot;
  if (still && FILMES[nome].laco) return;
  carrega(ativo(), nome);
  if (ativo().readyState >= 2) ativo().classList.add("active");
}
function mapa() {
  $("stage").dataset.media = $("stage").dataset.clip = "map";
  for (const v of vids) v.pause();
  dirty = true;
}
// Leva o vídeo ao ponto pedido assim que ele puder ir. Enquanto procura, só o último pedido vale.
function irPara(t) {
  if (t !== undefined) alvo = t;
  const v = ativo();
  if (alvo === null || v.readyState < 1 || v.seeking) return;
  const t0 = alvo;
  alvo = null;
  if (Math.abs(v.currentTime - t0) > 0.04) v.currentTime = t0;
}
function toca() {
  const v = ativo(),
    laco = FILMES[atual].laco;
  if (still && laco) return;
  v.muted = laco || !sound;
  v.play().catch((e) => {
    if (e.name !== "NotAllowedError") return;
    if (!laco && sound) {
      sound = false;
      soundBtn();
      v.muted = true;
      v.play().catch(para);
    } else if (!laco) para();
  });
}
function para() {
  playing = false;
  if (phase === "bat") ativo().pause();
  $("scene").classList.remove("espera");
  btn();
}
function cena() {
  if (phase === "intro") {
    mostra("abertura");
    toca();
  } else if (phase === "guess" || phase === "res") {
    mapa();
    prepara("parte1");
  } else if (phase === "dec" || phase === "decR") {
    mostra("ponte");
    toca();
    prepara("parte2");
  } else if (phase === "end") {
    mostra("fim");
    toca();
  }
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
  [156, -6, "3180", 12],
  [163.5, -13, "4470", 12],
  [166, -5, "2890", 12],
  [154, -14, "4120", 12],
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

function marcaIlha() {
  ringMark(MID[0], MID[1], col.vermelho, "", true);
  const [x, y] = P(near(MID[0], cam.x), MID[1]);
  if (x >= 0 && x < W && y >= 0 && y < H)
    mapLabel(cx, "Guadalcanal", cl(x, 66, W - 66), y + 40 > H ? y - 36 : y + 40, 13);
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
      marcaIlha();
    }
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
  "Dica: foi numa ilha do oceano Pacífico, ao sul da linha do Equador.",
  "Última dica: fica nas Ilhas Salomão, a nordeste da Austrália.",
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
  $("pinPulse").classList.remove("marcado");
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
        ? "Guadalcanal, nas Ilhas Salomão"
        : "Recriação da Batalha de Guadalcanal, com narração e legendas.",
  );
  const placa = $(p === "pIntro" ? "head" : p).querySelector(".plaque:not(#clk)");
  if (placa) datilografa(placa);
  cena();
  $(p).tabIndex = -1;
  (guessing ? cv : $(p)).focus({ preventScroll: true });
  window.scrollTo(0, 0);
  size();
}

function flyTo(c, ms = 1800, cb) {
  const dx = near(cam.x, c.x);
  cam.x = dx;
  if (still || root.hasAttribute("data-teclado")) ms = 0;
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
  $("ttl").textContent = "Onde foi a Batalha de Guadalcanal?";
  show("pGuess");
  cam = { x: -50, y: 20, z: Math.max(H / 208, W / 305) };
  limit();
  dirty = true;
}

function confirm_() {
  if (!pin || phase !== "guess") return;
  const d = dist(pin, MID);
  tries.push({ p: pin, d });
  event("palpite", "guadalcanal", String(tries.length));
  $("coords").hidden = true;
  pin = null;
  $("ok").disabled = true;
  $("pinPulse").classList.remove("marcado");
  list();
  dirty = true;
  if (d < NEAR || tries.length === 3) reveal();
  else {
    $("msg").textContent = HINT[tries.length - 1];
    cv.focus({ preventScroll: true });
  }
}

function reveal(quick) {
  $("ttl").textContent = "Batalha de Guadalcanal";
  phase = "res";
  pin = null;
  show("pRes");
  $("zoom").hidden = true;
  const b = best();
  conta($("pts"), score());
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
    ? "Guadalcanal fica nas Ilhas Salomão, a nordeste da Austrália."
    : b.d < 50
      ? "Você marcou bem em cima da ilha."
      : b.d < NEAR
        ? `Seu palpite ficou a ${nf(b.d)} km da ilha.`
        : `Seu melhor palpite ficou a ${nf(b.d)} km. Guadalcanal fica nas Ilhas Salomão, a nordeste da Austrália.`;

  // Calcula o enquadramento dentro da área livre do mapa (no celular: janela superior; no computador: à direita da coluna de texto).
  const g = b ? near(b.p[0], MID[0]) : MID[0],
    y0 = b ? my(b.p[1]) : my(MID[1]),
    y1 = my(MID[1]);
  const desktop = innerWidth >= 900;
  const leftPad = desktop ? $("overlay").getBoundingClientRect().right + 56 : 44;
  const rightPad = desktop ? 64 : 56;
  const topPad = desktop ? 96 : 74;
  const botPad = desktop ? 72 : 88;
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
  if (wrap.childElementCount) return;
  for (const [sec] of MARCOS) {
    if (!sec) continue;
    const tick = document.createElement("i");
    tick.style.left = (sec / END) * 100 + "%";
    wrap.append(tick);
  }
}

function replay(el, cls) {
  if (still || root.hasAttribute("data-teclado")) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function start() {
  event("iniciou_batalha", "guadalcanal");
  T = 0;
  fala = marco = -1;
  decided = false;
  playing = true;
  phase = "bat";
  $("ttl").textContent = "Batalha de Guadalcanal";
  buildTicks();
  show("pBat");
  mostra("parte1");
  irPara(0);
  toca();
  cap();
  btn();
}

function btn() {
  const label = playing ? "Pausar" : "Continuar";
  $("play").setAttribute("aria-label", label);
  $("play").querySelector("span").textContent = label;
  $("play")
    .querySelector("use")
    .setAttribute("href", playing ? "#pause" : "#start");
}

let fala = -1,
  marco = -1;
const ultimo = (lista) => {
  let i = lista.length - 1;
  while (i > 0 && T + 0.05 < lista[i][0]) i--;
  return i;
};
function cap() {
  const f = ultimo(FALAS),
    m = ultimo(MARCOS);
  if (m !== marco) {
    marco = m;
    $("clk").textContent = MARCOS[m][1];
    datilografa($("clk"));
  }
  if (f !== fala) {
    fala = f;
    $("cap").textContent = FALAS[f][1];
  }
  $("seek").value = T;
  $("seekFill").style.transform = `scaleX(${cl(T / END, 0, 1)})`;
  const sec = Math.floor(T),
    time = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  if ($("time").textContent !== time) {
    $("time").textContent = time;
    $("seek").setAttribute("aria-valuetext", time);
  }
}

function decide() {
  playing = false;
  phase = "dec";
  T = DEC;
  show("pDec");
}

function answer(a) {
  event("decisao", "guadalcanal", a ? "enfrentar" : "recuar");
  phase = "decR";
  show("pDecR");
  $("dT").textContent = a ? "Foi o que eles fizeram" : "Eles não recuaram";
  $("dX").textContent = a
    ? "O contra-almirante Callaghan levou 13 navios, em fila, direto para a frota japonesa."
    : "Com o caminho livre, os couraçados arrasariam a pista. O contra-almirante Callaghan levou 13 navios, em fila, direto para eles.";
}

function segue() {
  decided = true;
  playing = true;
  phase = "bat";
  T = DEC;
  show("pBat");
  mostra("parte2");
  irPara(0);
  toca();
  cap();
  btn();
}

function finish() {
  playing = false;
  phase = "end";
  show("pEnd");
  event("terminou_batalha", "guadalcanal");
  $("mine").textContent = best()
    ? "No mapa, você fez " + nf(score()) + (score() === 1 ? " ponto." : " pontos.")
    : "";
}

// Chegou ao fim da parte: decisão ou desfecho. Devolve true quando trocou de tela.
function passou() {
  if (!decided && T >= DEC - 0.06) return decide(), true;
  if (T >= END - 0.06) return finish(), true;
  if (playing && atual === "parte1" && T >= DEC - 0.06) segue();
  return false;
}

function seek(v) {
  T = decided ? v : Math.min(v, DEC);
  cap();
  if (passou()) return;
  const p = parte(T);
  mostra(p);
  irPara(T - FILMES[p].t0);
}

/* ---------- quadro a quadro ---------- */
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
  }
  if (phase === "bat" && playing) {
    const v = ativo(),
      antes = T;
    // O relógio é o do vídeo: voz, imagem e legenda nunca se separam. Se o vídeo falhar, a legenda segue sozinha.
    if (v.dataset.failed) T = Math.min(END, T + dt);
    else if (alvo === null && !v.seeking && v.readyState >= 2)
      T = v.ended ? (atual === "parte1" ? DEC : END) : FILMES[atual].t0 + v.currentTime;
    if (T !== antes && !passou()) {
      cap();
      if (ABALOS.some((t) => antes < t && T >= t && T - antes < 1))
        replay($("scene"), "abalo");
    }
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
  // Um único pulso parte do ponto tocado. A marca geográfica continua no mapa.
  if (!still && !root.hasAttribute("data-teclado")) {
    const pulse = $("pinPulse");
    pulse.style.left = x + "px";
    pulse.style.top = y + "px";
    replay(pulse, "marcado");
  }
  $("ok").disabled = false;
  dirty = true;
};
cv.addEventListener("pointerdown", (e) => {
  if (phase !== "guess") return;
  $("pinPulse").classList.remove("marcado");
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
  if (playing) return para();
  playing = true;
  toca();
  btn();
};
// Arrastar pausa; soltar continua de onde a pessoa largou, se estava tocando.
let tocava = false;
$("seek").oninput = (e) => {
  tocava ||= playing;
  if (playing) para();
  seek(+e.target.value);
};
$("seek").onchange = () => {
  if (tocava && phase === "bat") {
    playing = true;
    toca();
    btn();
  }
  tocava = false;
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
  if (phase === "bat") ativo().muted = !sound;
};
$("dA").onclick = () => answer(1);
$("dB").onclick = () => answer(0);
$("dGo").onclick = segue;
$("again").onclick = start;
const original = $("msg").textContent;
$("new").onclick = () => {
  tries = [];
  pin = null;
  phase = "guess";
  T = 0;
  list();
  $("ok").disabled = true;
  $("ttl").textContent = "Onde foi a Batalha de Guadalcanal?";
  $("msg").textContent = original;
  show("pGuess");
  flyTo({ x: -50, y: 20, z: Math.max(H / 208, W / 305) }, 900, limit);
};
$("share").onclick = async () => {
  const b = best(),
    s =
      "Batalha do Dia: Guadalcanal\n" +
      (b
        ? tries.map((t) => sq(t.d)).join("") +
          " " +
          nf(score()) +
          " pontos, melhor palpite a " +
          nf(b.d) +
          " km"
        : "Assisti à batalha");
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
  if (phase === "bat") para();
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

