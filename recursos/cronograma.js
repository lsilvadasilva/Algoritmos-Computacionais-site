/* =====================================================================
   Cronograma — Algoritmos Computacionais · FURG
   Lê a tabela #tabela-cronograma (colunas: Encontro, Unidade/aula,
   Data e horário, Tema, Conteúdo) e monta o calendário em
   #calendario-cronograma. A data deve estar no formato dd/mm/aaaa,
   seguida, se desejado, do horário (ex.: "09/03/2027, 19h00–20h40").
   ===================================================================== */
(function () {
  "use strict";

  const TIPOS = {
    aula: { rotulo: "Aula", cor: "#4F6187", texto: "#fff", prioridade: 2 },
    avaliacao: { rotulo: "Avaliação", cor: "#BF0A25", texto: "#fff", prioridade: 4 },
    semestre: { rotulo: "Início/fim do semestre", cor: "#F8AF00", texto: "#1d2433", prioridade: 1 },
    exame: { rotulo: "Exame", cor: "#DE790F", texto: "#1d2433", prioridade: 3 },
  };
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
    "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

  function tipoDe(tema) {
    const t = tema.toLowerCase();
    if (t.includes("semestre letivo")) return "semestre";
    if (t.includes("exame")) return "exame";
    if (t.includes("avaliação")) return "avaliacao";
    return "aula";
  }

  function lerEventos(tabela) {
    const eventos = [];
    tabela.querySelectorAll("tbody tr").forEach((tr) => {
      const c = tr.querySelectorAll("td");
      if (c.length < 4) return;
      const textoData = c[2].textContent.trim();
      const m = textoData.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
      if (!m) return;
      let ano = parseInt(m[3], 10);
      if (ano < 100) ano += 2000;
      const data = new Date(ano, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
      if (isNaN(data)) return;
      const horario = textoData.slice(m.index + m[0].length).replace(/^[\s,;–-]+/, "").trim();
      const tema = c[3].textContent.trim();
      const link = c[3].querySelector("a");
      eventos.push({
        data,
        horario,
        encontro: c[0].textContent.trim(),
        codigo: c[1].textContent.trim().replace(/^—$/, ""),
        tema,
        tipo: tipoDe(tema),
        href: link ? link.href : null,
      });
    });
    return eventos.sort((a, b) => a.data - b.data);
  }

  function chave(d) {
    return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
  }

  function descricao(e) {
    const partes = [];
    if (e.encontro) partes.push("Encontro " + e.encontro);
    partes.push(e.tema);
    if (e.horario) partes.push(e.horario);
    return partes.join(" · ");
  }

  function montar(alvo, eventos) {
    alvo.innerHTML = "";

    const legenda = document.createElement("div");
    legenda.className = "cal-legenda";
    Object.values(TIPOS).forEach((t) => {
      const s = document.createElement("span");
      s.innerHTML = '<i style="background:' + t.cor + '"></i>' + t.rotulo;
      legenda.appendChild(s);
    });
    const sHoje = document.createElement("span");
    sHoje.innerHTML = '<i class="cal-legenda-hoje"></i>Hoje';
    legenda.appendChild(sHoje);
    alvo.appendChild(legenda);

    if (!eventos.length) {
      const aviso = document.createElement("p");
      aviso.className = "cal-vazio";
      aviso.textContent =
        "As datas ainda não foram preenchidas. Quando a coluna “Data e horário” da tabela " +
        "tiver datas (dd/mm/aaaa), elas aparecerão aqui.";
      alvo.appendChild(aviso);
      return;
    }

    const porDia = new Map();
    eventos.forEach((e) => {
      const k = chave(e.data);
      if (!porDia.has(k)) porDia.set(k, []);
      porDia.get(k).push(e);
    });

    const hoje = chave(new Date());
    const grade = document.createElement("div");
    grade.className = "cal-meses";
    alvo.appendChild(grade);

    // o calendário sempre inclui o mês atual, para mostrar a data de hoje
    const agora = new Date();
    const mesAtual = new Date(agora.getFullYear(), agora.getMonth(), 1);
    const primeiro = eventos[0].data;
    const ultimo = eventos[eventos.length - 1].data;
    let inicio = new Date(primeiro.getFullYear(), primeiro.getMonth(), 1);
    let fim = new Date(ultimo.getFullYear(), ultimo.getMonth(), 1);
    if (mesAtual < inicio) inicio = mesAtual;
    if (mesAtual > fim) fim = mesAtual;

    for (let mes = new Date(inicio); mes <= fim; mes.setMonth(mes.getMonth() + 1)) {
      const ano = mes.getFullYear();
      const m = mes.getMonth();
      const caixa = document.createElement("section");
      caixa.className = "cal-mes";
      const titulo = document.createElement("h3");
      titulo.textContent = MESES[m][0].toUpperCase() + MESES[m].slice(1) + " de " + ano;
      caixa.appendChild(titulo);

      const tab = document.createElement("div");
      tab.className = "cal-grade";
      DIAS.forEach((d) => {
        const h = document.createElement("div");
        h.className = "cal-dia-semana";
        h.textContent = d;
        tab.appendChild(h);
      });
      const primeiroDia = new Date(ano, m, 1).getDay();
      for (let i = 0; i < primeiroDia; i++) tab.appendChild(document.createElement("div"));

      const diasNoMes = new Date(ano, m + 1, 0).getDate();
      const doMes = [];
      for (let d = 1; d <= diasNoMes; d++) {
        const data = new Date(ano, m, d);
        const k = chave(data);
        const evs = porDia.get(k);
        let cel;
        if (evs) {
          doMes.push(...evs);
          const principal = evs.reduce((a, b) =>
            TIPOS[b.tipo].prioridade > TIPOS[a.tipo].prioridade ? b : a);
          const comLink = evs.find((e) => e.href);
          cel = document.createElement(comLink ? "a" : "div");
          if (comLink) cel.href = comLink.href;
          cel.className = "cal-dia cal-evento cal-" + principal.tipo;
          cel.style.background = TIPOS[principal.tipo].cor;
          cel.style.color = TIPOS[principal.tipo].texto;
          cel.title = evs.map(descricao).join("\n");
          if (evs.length > 1) {
            const extra = document.createElement("span");
            extra.className = "cal-marcas";
            evs.filter((e) => e !== principal).forEach((e) => {
              const p = document.createElement("i");
              p.style.background = TIPOS[e.tipo].cor;
              extra.appendChild(p);
            });
            cel.appendChild(extra);
          }
        } else {
          cel = document.createElement("div");
          cel.className = "cal-dia";
        }
        if (k === hoje) {
          cel.classList.add("cal-hoje");
          cel.title = (cel.title ? cel.title + "\n" : "") + "Hoje";
          caixa.classList.add("cal-mes-atual");
        }
        const num = document.createElement("span");
        num.className = "cal-num";
        num.textContent = d;
        cel.prepend(num);
        tab.appendChild(cel);
      }
      caixa.appendChild(tab);

      if (doMes.length) {
        const lista = document.createElement("ul");
        lista.className = "cal-lista";
        doMes.forEach((e) => {
          const li = document.createElement("li");
          const dia = document.createElement("span");
          dia.className = "cal-lista-dia";
          dia.style.background = TIPOS[e.tipo].cor;
          dia.style.color = TIPOS[e.tipo].texto;
          dia.textContent = String(e.data.getDate()).padStart(2, "0") + " " + DIAS[e.data.getDay()];
          li.appendChild(dia);
          const txt = e.href ? document.createElement("a") : document.createElement("span");
          if (e.href) txt.href = e.href;
          txt.textContent = (e.encontro ? e.encontro + ". " : "") + e.tema +
            (e.horario ? " · " + e.horario : "");
          li.appendChild(txt);
          lista.appendChild(li);
        });
        caixa.appendChild(lista);
      }
      grade.appendChild(caixa);
    }
  }

  function iniciar() {
    const tabela = document.querySelector("#tabela-cronograma table");
    const alvo = document.getElementById("calendario-cronograma");
    if (!tabela) return;
    // Cor de fundo das linhas especiais da tabela (ver furg-doc.scss).
    tabela.querySelectorAll("tbody tr").forEach((tr) => {
      const c = tr.querySelectorAll("td");
      if (c.length < 4) return;
      const tipo = tipoDe(c[3].textContent);
      if (tipo === "semestre") tr.classList.add("linha-semestre");
      else if (tipo === "avaliacao" || tipo === "exame") tr.classList.add("linha-avaliacao");
    });
    if (!alvo) return;
    montar(alvo, lerEventos(tabela));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
