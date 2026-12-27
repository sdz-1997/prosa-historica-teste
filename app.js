import { api, copy, event, remember, session, uuid, isDemo } from "./api.js";
import { pauseBattle, syncLoginVisibility, typePlaque } from "./batalha.js";
import { videoURL } from "./media/previa.js";

const $ = (id) => document.getElementById(id);
const clip = $("clip");
let page = "stage",
  revision = 0,
  timer,
  origin = "stage",
  choice,
  product,
  authorized = [];
let order = remember("pedido"),
  draft = remember("tentativa");
event("abriu", "guadalcanal");

function typeCode(el, text) {
  if (el._t) clearInterval(el._t);
  el.dataset.value = text || "";
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || !text) {
    el.classList.remove("is-typing");
    el.textContent = text;
    return;
  }
  el.textContent = "";
  el.classList.add("is-typing");
  let i = 0;
  el._t = setInterval(() => {
    i++;
    el.textContent = text.slice(0, i);
    if (i >= text.length) {
      clearInterval(el._t);
      el._t = 0;
      setTimeout(() => el.classList.remove("is-typing"), 700);
    }
  }, 26);
}

function show(id) {
  clearTimeout(timer);
  clip.pause();
  if (id !== "stage") pauseBattle();
  page = id;
  revision++;
  $("error").textContent = "";
  $("stage").hidden = id !== "stage";
  $("story").hidden = id === "stage";
  if (id !== "stage") $("story").dataset.page = id;
  neve(["intro", "dilemma", "offer", "content"].includes(id));
  $("login").hidden = id !== "stage";
  if (id === "stage") syncLoginVisibility();
  $("back").hidden = id === "stage";
  $("paid").replaceChildren();
  if ($("code")._t) clearInterval($("code")._t);
  $("code").classList.remove("is-typing");
  $("code").textContent = "";
  delete $("code").dataset.value;
  for (const panel of document.querySelectorAll("#pages .panel"))
    panel.hidden = panel.id !== id;
  if (id === "intro")
    typePlaque($("stalinPlaque"), "CASA DE PAVLOV", "Praça 9 de Janeiro");
  if (id === "dilemma")
    typePlaque($("dilemmaPlaque"), "CASA DE PAVLOV", "Praça 9 de Janeiro");
  const el =
    id === "stage"
      ? document.querySelector("#ctl .panel:not([hidden])")
      : $(id);
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
// Neve caindo sobre a pintura. Só roda com a pintura na tela.
let nevando = 0;
const flocos = Array.from({ length: 110 }, () => ({
  x: Math.random(),
  y: Math.random(),
  p: 0.35 + Math.random() ** 2 * 0.95,
  f: Math.random() * 6.28,
}));
function neve(on) {
  cancelAnimationFrame(nevando);
  nevando = 0;
  if (!on || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const c = $("neve"),
    g = c.getContext("2d");
  let before = 0;
  const step = (now) => {
    nevando = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - (before || now)) / 1000);
    before = now;
    const d = Math.min(2, devicePixelRatio || 1),
      w = Math.round(c.clientWidth * d),
      h = Math.round(c.clientHeight * d);
    if (!w || !h) return;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#f3e9d7";
    for (const n of flocos) {
      n.y += (dt * 62 * n.p * d) / h;
      n.x -= (dt * (26 + 14 * Math.sin(now / 1400 + n.f)) * n.p * d) / w;
      if (n.y > 1.02) n.y = -0.02;
      if (n.x < -0.02) n.x = 1.02;
      g.globalAlpha = 0.28 + 0.5 * Math.min(1, n.p);
      g.beginPath();
      g.arc(n.x * w, n.y * h, 2.1 * n.p * d, 0, 6.283);
      g.fill();
    }
  };
  nevando = requestAnimationFrame(step);
}
function notice(title, info, action, label = "Tentar de novo") {
  $("noticeTitle").textContent = title;
  $("info").textContent = info;
  $("retry").textContent = label;
  $("retry").onclick = action;
  show("notice");
}
function run(button, task) {
  if (button.disabled) return;
  const view = revision;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  $("error").textContent = "";
  task(view)
    .catch((e) => {
      if (view === revision) $("error").textContent = e.message;
    })
    .finally(() => {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    });
}
$("back").onclick = () => {
  if (page === "content") return library();
  if (page === "signIn" && origin === "offer") return show("offer");
  if (page === "signIn" && origin === "pending" && order) return waitPayment();
  show("stage");
};

// O cartaz fica parado enquanto não há clipe. O botão também funciona sem reprodução automática.
$("preview").onclick = () => {
  event("iniciou_previa", "stalingrado");
  show("intro");
  clip.hidden = true;
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  if (videoURL && !still) {
    clip.src = videoURL;
    clip.hidden = false;
    clip.muted = true;
    clip.play().catch(() => {
      if (page === "intro") clip.hidden = true;
    });
  }
};
function decision() {
  if (page !== "intro") return;
  show("dilemma");
  clip.hidden = true;
}
$("advance").onclick = clip.onended = decision;
$("low").onclick = () => choose("porao");
$("high").onclick = () => choose("alto");
function choose(option) {
  choice = option;
  event("decisao", "stalingrado", option);
  event("terminou_previa", "stalingrado", option);
  if (order) return waitPayment();
  loadOffer();
}
async function loadOffer() {
  const current = revision;
  $("low").disabled = $("high").disabled = true;
  try {
    const { produtos } = await api("catalogo");
    if (current !== revision) return;
    product =
      produtos.find((p) => p.id === "stalingrado") ||
      produtos.find((p) => p.batalhas.includes("stalingrado"));
    if (
      !product ||
      !Number.isSafeInteger(product.preco_centavos) ||
      product.moeda !== "BRL"
    )
      throw new Error("A batalha está indisponível no momento.");
    $("product").textContent =
      product.id === "stalingrado" ? "Stalingrado" : product.nome;
    $("pitch").textContent =
      choice === "porao"
        ? "Fuzil no porão. A defesa começa agora."
        : "Fuzil no alto do prédio. A defesa começa agora.";
    $("vantagens").hidden = product.id !== "stalingrado";
    $("included").textContent =
      product.id === "stalingrado"
        ? "Nesta versão de teste, o pagamento é simulado e libera uma cena curta."
        : "O pagamento é simulado e libera conteúdo de teste.";
    $("price").textContent = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: product.moeda,
    }).format(product.preco_centavos / 100);
    show("offer");
    event("viu_oferta", "stalingrado");
  } catch (e) {
    if (current === revision)
      notice("Oferta indisponível", e.message, loadOffer);
  } finally {
    $("low").disabled = $("high").disabled = false;
  }
}

$("buy").onclick = () =>
  run($("buy"), async (current) => {
    event("clicou_comprar", "stalingrado");
    if (!draft || draft.body.produto !== product.id)
      draft = { key: uuid(), body: { ...session, produto: product.id } };
    remember("tentativa", draft);
    const data = await api("pedidos", {
      body: draft.body,
      headers: { "Idempotency-Key": draft.key },
    });
    order = { pedido: data.pedido };
    if (!isDemo) {
      const url = new URL(data.checkout_url, location.href);
      if (url.origin !== location.origin && url.protocol !== "https:") {
        order = null;
        throw new Error("Endereço de pagamento inválido.");
      }
      order = { pedido: data.pedido, segredo: data.segredo, url: url.href };
    }
    remember("pedido", order);
    draft = null;
    remember("tentativa", null);
    if (current === revision) waitPayment();
  });
function waitPayment() {
  if (isDemo) {
    $("pending").querySelector("h1").textContent = "Pagamento simulado";
    $("payText").textContent =
      "Aprove a simulação para receber seu código de teste.";
    $("checkout").hidden = $("check").hidden = true;
    $("simulate").hidden = false;
    $("simulate").onclick = () => poll(true);
  } else $("checkout").href = order.url;
  $("status").textContent = "";
  show("pending");
  if (!isDemo || order.approved) poll();
}
let checking = false;
async function poll(manual = false) {
  if (
    page !== "pending" ||
    checking ||
    !order ||
    (isDemo && !manual && !order.approved)
  )
    return;
  checking = true;
  const current = revision;
  clearTimeout(timer);
  try {
    const data = await api(
      "pedidos/" + encodeURIComponent(order.pedido),
      isDemo ? {} : { headers: { Authorization: "Bearer " + order.segredo } },
    );
    if (current !== revision) return;
    if (data.status === "aprovado" && data.codigo_acesso) {
      if (isDemo) {
        order.approved = true;
        remember("pedido", order);
      }
      show("approved");
      typeCode($("code"), data.codigo_acesso);
      $("copyCode").querySelector("span").textContent = "Copiar código";
    } else if (["recusado", "expirado", "estornado"].includes(data.status)) {
      clearOrder();
      notice(
        "Pagamento " + data.status,
        "O acesso não foi liberado.",
        loadOffer,
        "Voltar à oferta",
      );
    } else if (manual)
      $("status").textContent = "Ainda não recebemos a confirmação.";
    $("error").textContent = "";
  } catch (e) {
    if (current === revision) {
      if (e.status === 404) {
        clearOrder();
        notice(
          "Pedido não encontrado",
          e.message,
          loadOffer,
          "Voltar à oferta",
        );
      } else $("error").textContent = e.message;
    }
  } finally {
    checking = false;
    if (page === "pending") timer = setTimeout(poll, 3000);
  }
}
function clearOrder() {
  order = null;
  remember("pedido", null);
  $("checkout").removeAttribute("href");
}
$("check").onclick = () => poll(true);
window.addEventListener("focus", () => poll());
$("copyCode").onclick = async () => {
  const codeText = $("code").dataset.value || $("code").textContent;
  const done = await copy(codeText);
  if (page !== "approved") return;
  if (!done) window.getSelection().selectAllChildren($("code"));
  $("copyCode").querySelector("span").textContent = done
    ? "Código copiado"
    : "Código selecionado. Use Copiar.";
};

function login() {
  origin = page;
  if (order && page !== "pending") return waitPayment();
  show("signIn");
  const current = revision;
  api("acesso")
    .then(({ produtos }) => {
      if (current === revision && produtos.length && !$("input").value) {
        authorized = produtos;
        library();
      }
    })
    .catch(() => {});
}
$("login").onclick = $("access").onclick = $("useCode").onclick = login;
$("signIn").onsubmit = (e) => {
  e.preventDefault();
  authenticate(
    e.submitter || $("signIn").querySelector("button"),
    $("input").value,
  );
};
$("enter").onclick = () =>
  authenticate($("enter"), $("code").dataset.value || $("code").textContent);
function authenticate(button, code) {
  run(button, async (current) => {
    const codigo = code.toUpperCase().replace(/[-\s]/g, "");
    if (!/^PROSA[A-HJKM-NP-Z2-9]{12}$/.test(codigo))
      throw new Error("Confira as 12 letras e números depois de PROSA.");
    const data = await api("acesso", { body: { codigo } });
    if (current !== revision) return;
    $("input").value = "";
    authorized = data.produtos;
    if (page === "approved") clearOrder();
    library();
  });
}
async function library() {
  show("library");
  const current = revision;
  $("titles").textContent = "Carregando…";
  try {
    const { produtos } = await api("catalogo");
    if (current !== revision) return;
    const ids = authorized.map((p) => (typeof p === "string" ? p : p.id));
    const meta = {
      stalingrado: {
        name: "Stalingrado",
        sub: "Casa de Pavlov · 1942",
        img: "media/stalingrado.webp",
      },
      termopilas: { name: "Termópilas", sub: "480 a.C." },
      "constantinopla-1453": { name: "Constantinopla", sub: "1453" },
      waterloo: { name: "Waterloo", sub: "1815" },
      "monte-castelo": { name: "Monte Castelo", sub: "1945" },
    };
    const battles = new Set(
      produtos.filter((p) => ids.includes(p.id)).flatMap((p) => p.batalhas),
    );
    $("titles").replaceChildren();
    for (const id of battles) {
      const item = meta[id] || { name: id, sub: "" };
      const button = document.createElement("button");
      button.className = "battle-cover";
      if (item.img) {
        const img = document.createElement("img");
        img.src = item.img;
        img.alt = "";
        button.append(img);
      }
      if (item.sub) {
        const sub = document.createElement("span");
        sub.className = "battle-cover-meta";
        sub.textContent = item.sub;
        button.append(sub);
      }
      const title = document.createElement("span");
      title.className = "battle-cover-title";
      title.textContent = item.name;
      button.append(title);
      button.onclick = () =>
        run(button, async (current) => {
          const scene = await api(
            "conteudo/" + encodeURIComponent(id) + "/cena-teste.json",
          );
          if (current !== revision) return;
          show("content");
          $("chapter").textContent = scene.titulo || item.name;
          $("paid").textContent = [scene.periodo, scene.texto, scene.aviso]
            .filter(Boolean)
            .join("\n\n");
        });
      $("titles").append(button);
    }
    if (!battles.size) $("titles").textContent = "Nenhuma batalha liberada.";
  } catch (e) {
    if (current === revision) notice("Minhas batalhas", e.message, library);
  }
}
$("shelf").onclick = library;
$("exit").onclick = () =>
  run($("exit"), async (current) => {
    await api("acesso", { method: "DELETE" });
    authorized = [];
    if (current === revision) show("stage");
  });
if (order) waitPayment();
