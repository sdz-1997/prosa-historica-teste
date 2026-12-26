// Demonstração pública. Este código só dá acesso ao exemplo abaixo.
const product = {
  id: "stalingrado",
  nome: "Stalingrado: a Casa de Pavlov",
  preco_centavos: 1990,
  moeda: "BRL",
  batalhas: ["stalingrado"],
};
const code = "PROSA-TEST-EABC-2345";
const scene = {
  titulo: "A Casa de Pavlov",
  periodo: "Stalingrado, 1942",
  texto:
    "Da janela do prédio de quatro andares, os defensores viam a Praça 9 de Janeiro. O Volga ficava perto. O sargento Pavlov tomou o prédio. Depois, o tenente Afanasiev comandou a defesa, que durou cerca de 58 dias.",
  aviso: "Fim da cena de teste.",
};
let access = false;
try {
  access = localStorage.getItem("prosa-demo") === "sim";
} catch {}
export function demo(path, { body, method } = {}) {
  if (path === "catalogo") return { produtos: [product] };
  if (path === "pedidos") return { pedido: "demo", status: "pendente" };
  if (path === "pedidos/demo")
    return { pedido: "demo", status: "aprovado", codigo_acesso: code };
  if (path === "acesso") {
    if (body && body.codigo !== code.replaceAll("-", ""))
      throw new Error("Confira o código da versão de teste.");
    if (method === "DELETE" || body) {
      access = Boolean(body);
      try {
        if (access) localStorage.setItem("prosa-demo", "sim");
        else localStorage.removeItem("prosa-demo");
      } catch {}
    }
    return { produtos: access ? [product.id] : [] };
  }
  if (path === "conteudo/stalingrado/cena-teste.json" && access) return scene;
  throw new Error("Este conteúdo não está disponível na versão de teste.");
}
