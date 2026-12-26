import { modo } from "./config.js";
if (!["api", "demo"].includes(modo)) throw new Error("Modo inválido");
export const isDemo = modo === "demo";
const local = isDemo ? import("./demo.js") : null;
document.getElementById("demo").hidden = !isDemo;
document.documentElement.classList.toggle("demo", isDemo);
export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  return [...b]
    .map(
      (n, i) =>
        ([4, 6, 8, 10].includes(i) ? "-" : "") +
        n.toString(16).padStart(2, "0"),
    )
    .join("");
}
export function remember(name, value) {
  try {
    name = "prosa-" + modo + "-" + name;
    if (value === null) sessionStorage.removeItem(name);
    else if (value !== undefined)
      sessionStorage.setItem(name, JSON.stringify(value));
    else return JSON.parse(sessionStorage.getItem(name));
  } catch {
    /* O jogo continua mesmo se o armazenamento estiver bloqueado. */
  }
}
const v = new URLSearchParams(location.search).get("v");
export const session = {
  sessao: remember("sessao") || uuid(),
  video: v && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(v) ? v : undefined,
};
remember("sessao", session.sessao);

export async function api(
  path,
  { body, headers = {}, method = body ? "POST" : "GET" } = {},
) {
  if (isDemo) return (await local).demo(path, { body, method });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch("/api/" + path, {
      method,
      signal: controller.signal,
      cache: "no-store",
      headers: body
        ? { "Content-Type": "application/json", ...headers }
        : headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 204) return;
    const data = await res.json();
    if (!res.ok)
      throw Object.assign(
        new Error(
          data.erro?.mensagem || "Não foi possível concluir. Tente novamente.",
        ),
        { status: res.status },
      );
    return data;
  } catch (e) {
    if (e.status) throw e;
    throw new Error(
      "Não foi possível conectar. Confira a internet e tente novamente.",
    );
  } finally {
    clearTimeout(timer);
  }
}
export function event(nome, batalha, opcao) {
  if (isDemo) return;
  api("eventos", { body: { ...session, nome, batalha, opcao } }).catch(
    () => {},
  );
}
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
