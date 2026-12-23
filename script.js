const CHAVE = "caderneta";
const $ = id => document.getElementById(id);
const reais = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = d => d.split("-").reverse().join("/");
const hoje = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD local

let dividas = [];
try { dividas = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) {}

function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(dividas)); }
  catch (e) { alert("Não foi possível salvar neste navegador."); }
  mostrar();
}

function status(d) {
  if (d.pagoEm) return "pago";
  if (d.vencimento < hoje()) return "atrasado";
  return d.vencimento === hoje() ? "hoje" : "pendente";
}

function botao(texto, acao) {
  const b = document.createElement("button");
  b.textContent = texto;
  b.onclick = acao;
  return b;
}

function mostrar() {
  const soma = lista => reais(lista.reduce((s, d) => s + d.valor, 0));
  $("total").textContent = soma(dividas.filter(d => !d.pagoEm));
  $("atrasado").textContent = soma(dividas.filter(d => status(d) === "atrasado"));
  $("recebido").textContent = soma(dividas.filter(d => d.pagoEm?.startsWith(hoje().slice(0, 7))));

  $("lista").replaceChildren(...[...dividas]
    .sort((a, b) => !!a.pagoEm - !!b.pagoEm || a.vencimento.localeCompare(b.vencimento))
    .map(d => {
      const li = document.createElement("li");
      li.className = status(d);
      li.innerText = `${d.nome}: ${reais(d.valor)}\n${d.pagoEm ? "Pago em " + dataBR(d.pagoEm) : "Vence em " + dataBR(d.vencimento)}${d.nota ? "\n" + d.nota : ""}\n`;

      if (!d.pagoEm) {
        let tel = d.telefone.replace(/\D/g, "");
        if (tel.length === 10 || tel.length === 11) tel = "55" + tel;
        if (tel) {
          const a = document.createElement("a");
          const msg = `Oi, ${d.nome}! Passando para lembrar do valor de ${reais(d.valor)}, com vencimento em ${dataBR(d.vencimento)}.`;
          a.href = `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;
          a.target = "_blank";
          a.textContent = "Cobrar no WhatsApp";
          li.append(a);
        }
        const dia = (d.vencimento > hoje() ? d.vencimento : hoje()).replaceAll("-", "");
        const ag = document.createElement("a");
        ag.href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
          action: "TEMPLATE",
          text: `Cobrar ${d.nome}: ${reais(d.valor)}`,
          dates: `${dia}T090000/${dia}T093000`
        });
        ag.target = "_blank";
        ag.textContent = "Lembrar na agenda";
        li.append(ag);
        li.append(botao("Marcar como pago", () => { d.pagoEm = hoje(); salvar(); }));
      }
      li.append(
        botao("Anotar", () => {
          const n = prompt("Anotação:", d.nota);
          if (n !== null) { d.nota = n; salvar(); }
        }),
        botao("Apagar", () => {
          if (confirm(`Apagar a dívida de ${d.nome}?`)) { dividas = dividas.filter(x => x !== d); salvar(); }
        })
      );
      return li;
    }));
}

$("form").onsubmit = e => {
  e.preventDefault();
  dividas.push({
    id: Date.now(),
    nome: $("nome").value.trim(),
    telefone: $("telefone").value,
    valor: Number($("valor").value),
    vencimento: $("vencimento").value,
    nota: $("nota").value.trim()
  });
  e.target.reset();
  salvar();
};

$("exportar").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(dividas)], { type: "application/json" }));
  a.download = `caderneta-${hoje()}.json`;
  a.click();
};

$("importar").onchange = async e => {
  try {
    const dados = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(dados) || !dados.every(d => d.nome && d.vencimento && typeof d.valor === "number")) throw 0;
    if (confirm("Substituir a lista atual pelo backup?")) { dividas = dados; salvar(); }
  } catch (err) { alert("Esse arquivo não é um backup válido."); }
  e.target.value = "";
};

mostrar();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
