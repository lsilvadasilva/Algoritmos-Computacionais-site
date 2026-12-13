/* =====================================================================
   Guia de referência (cheat sheet) — Algoritmos Computacionais · FURG
   Estrutura esperada no .qmd:

   :::: {.guia-categoria titulo="Entrada e saída" cor="#4F6187"}
   ::: {.verbete nome="print()" aula="U1A1"}
   Descrição e exemplos (blocos .executar)
   :::
   ::::

   O script transforma cada categoria em um cartão com "chips"; ao clicar
   em um chip, a descrição abre em uma janela (dialog). Há também busca.
   ===================================================================== */
(function () {
  "use strict";

  function attr(el, nome) {
    return el.getAttribute("data-" + nome) ?? el.getAttribute(nome) ?? "";
  }

  function iniciar() {
    const categorias = [...document.querySelectorAll(".guia-categoria")];
    if (!categorias.length) return;

    const ancora = categorias[0];
    const busca = document.createElement("input");
    busca.type = "search";
    busca.className = "guia-busca";
    busca.placeholder = "Buscar (ex.: split, laço, arquivo, KeyError)…";
    busca.setAttribute("aria-label", "Buscar no guia");
    const legenda = document.createElement("div");
    legenda.className = "guia-legenda";
    legenda.textContent =
      "Clique em um item para ver a descrição e exemplos que podem ser executados. " +
      "Cada item indica a unidade e a aula em que ele é apresentado na disciplina.";
    const grade = document.createElement("div");
    grade.className = "guia-categorias";
    ancora.parentNode.insertBefore(busca, ancora);
    ancora.parentNode.insertBefore(legenda, ancora);
    ancora.parentNode.insertBefore(grade, ancora);

    const deposito = document.createElement("div");
    deposito.hidden = true;
    document.body.appendChild(deposito);

    const dialogo = document.createElement("dialog");
    dialogo.className = "guia-dialogo";
    dialogo.innerHTML =
      '<div class="guia-dialogo-topo"><h3></h3><span class="guia-cat-rotulo"></span>' +
      '<button type="button" class="guia-fechar" aria-label="Fechar">&times;</button></div>' +
      '<div class="guia-dialogo-corpo"></div>';
    document.body.appendChild(dialogo);
    const dTitulo = dialogo.querySelector("h3");
    const dCat = dialogo.querySelector(".guia-cat-rotulo");
    const dCorpo = dialogo.querySelector(".guia-dialogo-corpo");
    let aberto = null;

    function fechar() {
      if (aberto) deposito.appendChild(aberto);
      aberto = null;
      if (dialogo.open) dialogo.close();
    }
    dialogo.querySelector(".guia-fechar").addEventListener("click", fechar);
    dialogo.addEventListener("close", () => {
      if (aberto) deposito.appendChild(aberto);
      aberto = null;
    });
    dialogo.addEventListener("click", (ev) => {
      if (ev.target === dialogo) fechar(); // clique no fundo
    });

    const itens = [];
    categorias.forEach((cat) => {
      const titulo = attr(cat, "titulo") || "Categoria";
      const cor = attr(cat, "cor");
      const cartao = document.createElement("section");
      cartao.className = "guia-cat";
      if (cor) cartao.style.setProperty("--cor-cat", cor);
      const h = document.createElement("h2");
      h.textContent = titulo;
      const lista = document.createElement("div");
      lista.className = "guia-itens";
      cartao.append(h, lista);
      grade.appendChild(cartao);

      cat.querySelectorAll(".verbete").forEach((v) => {
        const nome = attr(v, "nome");
        const aula = attr(v, "aula") || attr(v, "encontro");
        if (aula && !v.querySelector(".guia-encontro")) {
          const e = document.createElement("div");
          e.className = "guia-encontro";
          const m = aula.match(/^U(\d+)A(\d+)$/i);
          e.textContent = m
            ? "Apresentado na Unidade " + m[1] + ", aula " + m[2]
            : "Apresentado na aula " + aula;
          v.insertBefore(e, v.firstChild);
        }
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "guia-item";
        chip.textContent = nome;
        chip.addEventListener("click", () => {
          fechar();
          dTitulo.textContent = nome;
          dCat.textContent = titulo;
          dCorpo.appendChild(v);
          aberto = v;
          dialogo.showModal();
          dCorpo.scrollTop = 0;
        });
        lista.appendChild(chip);
        deposito.appendChild(v);
        itens.push({ chip, cartao, texto: (nome + " " + v.textContent).toLowerCase() });
      });
      cat.remove();
    });

    function normalizar(s) {
      return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    }
    itens.forEach((it) => (it.texto = normalizar(it.texto)));
    busca.addEventListener("input", () => {
      const q = normalizar(busca.value.trim());
      itens.forEach((it) => (it.chip.hidden = q !== "" && !it.texto.includes(q)));
      grade.querySelectorAll(".guia-cat").forEach((c) => {
        const visiveis = c.querySelectorAll(".guia-item:not([hidden])").length;
        c.classList.toggle("vazia", visiveis === 0);
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
