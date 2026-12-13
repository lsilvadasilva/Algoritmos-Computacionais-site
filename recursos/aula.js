/* =====================================================================
   Recursos das apresentações — Algoritmos Computacionais · FURG
   - Momentos da aula: slides "# Título {.momento .m-abertura}" recebem cor
     de fundo e ícone; os slides seguintes mostram um selo do momento.
   - Enquete:   ::: {.enquete}  pergunta + lista; a opção certa contém
                [texto]{.correta}
   - Cronômetro: ::: {.cronometro minutos="45" troca="15"}  rótulo  :::
   ===================================================================== */
(function () {
  "use strict";

  const ICONES = {
    lampada:
      '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.1V17h5v-1.1c0-.8.4-1.5 1.1-2.1A6 6 0 0 0 12 3z"/>',
    codigo: '<polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/><path d="M14 4l-4 16"/>',
    duplas:
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.2" cy="9" r="2.8"/><path d="M16.5 14.1c3-.2 5.2 1.9 5.2 5.4"/>',
    bandeira: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4.5L17 13H5"/>',
    pergunta:
      '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .9-1 1.6v.6"/><circle cx="12" cy="17.2" r=".7" fill="currentColor"/>',
    lapis: '<path d="M4 20l4.2-1L19 8.2 15.8 5 5 15.8 4 20z"/><path d="M13.8 7l3.2 3.2"/>',
    alerta: '<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.3" r=".7" fill="currentColor"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>',
  };

  const MOMENTOS = {
    abertura: { rotulo: "Abertura", cor: "#F8AF00", claro: false, icone: "lampada" },
    demonstrativa: { rotulo: "Programação demonstrativa", cor: "#DE790F", claro: false, icone: "codigo" },
    pratica: { rotulo: "Prática em duplas", cor: "#4F6187", claro: true, icone: "duplas" },
    fechamento: { rotulo: "Fechamento", cor: "#BF0A25", claro: true, icone: "bandeira" },
    erros: { rotulo: "Erros comuns", cor: "#F8AF00", claro: false, icone: "alerta" },
    duvidas: { rotulo: "Dúvidas das listas", cor: "#4F6187", claro: true, icone: "pergunta" },
    orientacoes: { rotulo: "Orientações", cor: "#BF0A25", claro: true, icone: "lista" },
  };

  function svg(nome) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONES[nome] || "") +
      "</svg>"
    );
  }

  function chaveMomento(sec) {
    for (const c of sec.classList) if (c.startsWith("m-") && MOMENTOS[c.slice(2)]) return c.slice(2);
    return null;
  }

  /* ------------------------------ momentos ----------------------------- */
  function prepararMomentos(Reveal) {
    const slides = Reveal.getSlides();
    const ordem = slides
      .filter((s) => s.classList.contains("momento"))
      .map((s) => chaveMomento(s))
      .filter(Boolean);
    let atual = null;
    for (const s of slides) {
      if (s.classList.contains("momento")) {
        atual = chaveMomento(s);
        const m = MOMENTOS[atual];
        if (m) {
          s.setAttribute("data-background-color", m.cor);
          if (m.claro) s.classList.add("texto-claro");
          const h1 = s.querySelector("h1");
          if (h1 && !s.querySelector(".momento-conteudo")) {
            const caixa = document.createElement("div");
            caixa.className = "momento-conteudo";
            const ic = document.createElement("div");
            ic.className = "momento-icone";
            ic.innerHTML = svg(m.icone);
            const txt = document.createElement("div");
            txt.className = "momento-texto";
            // move o h1 e o conteúdo seguinte para a caixa
            const filhos = [...s.childNodes];
            filhos.forEach((n) => txt.appendChild(n));
            caixa.append(ic, txt);
            s.appendChild(caixa);
            if (ordem.length > 1) {
              const trilha = document.createElement("div");
              trilha.className = "momento-trilha";
              ordem.forEach((k, i) => {
                const passo = document.createElement("span");
                passo.className = "momento-passo" + (k === atual ? " atual" : "");
                passo.innerHTML = '<b>' + (i + 1) + '</b> ' + MOMENTOS[k].rotulo;
                trilha.appendChild(passo);
              });
              s.appendChild(trilha);
            }
          }
        }
        s.dataset.momentoDivisor = "1";
      }
      if (s.id === "title-slide" || s.classList.contains("capa")) s.dataset.momentoAtual = "";
      else s.dataset.momentoAtual = atual || "";
    }
    Reveal.sync();

    const reveal = document.querySelector(".reveal");
    const faixa = document.createElement("div");
    faixa.className = "momento-faixa momento-oculto";
    const selo = document.createElement("div");
    selo.className = "momento-selo momento-oculto";
    reveal.append(faixa, selo);

    function atualizar() {
      const s = Reveal.getCurrentSlide();
      if (!s) return;
      const chave = s.dataset.momentoAtual;
      const m = MOMENTOS[chave];
      const divisor = s.dataset.momentoDivisor === "1";
      if (!m || divisor) {
        faixa.classList.add("momento-oculto");
        selo.classList.add("momento-oculto");
        return;
      }
      faixa.style.backgroundColor = m.cor;
      selo.style.backgroundColor = m.cor;
      selo.style.color = m.claro ? "#fff" : "#1d2433";
      selo.innerHTML = svg(m.icone) + "<span>" + m.rotulo + "</span>";
      faixa.classList.remove("momento-oculto");
      selo.classList.remove("momento-oculto");
    }
    Reveal.on("slidechanged", atualizar);
    atualizar();
  }

  /* ------------------------------ enquete ------------------------------ */
  function prepararEnquetes() {
    document.querySelectorAll(".enquete").forEach((enq) => {
      const listas = enq.querySelectorAll("ul");
      listas.forEach((ul) => {
        ul.querySelectorAll(":scope > li").forEach((li) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "enquete-opcao";
          if (li.querySelector(".correta")) b.classList.add("correta");
          const txt = document.createElement("span");
          txt.className = "enquete-texto";
          while (li.firstChild) txt.appendChild(li.firstChild);
          const votos = document.createElement("span");
          votos.className = "enquete-votos";
          votos.textContent = "0";
          b.append(txt, votos);
          b.title = "Clique para somar um voto (Shift+clique para tirar)";
          b.addEventListener("click", (ev) => {
            ev.stopPropagation();
            const n = Math.max(0, parseInt(votos.textContent, 10) + (ev.shiftKey ? -1 : 1));
            votos.textContent = n;
          });
          li.appendChild(b);
        });
      });
      const acoes = document.createElement("div");
      acoes.className = "enquete-acoes";
      const rev = document.createElement("button");
      rev.type = "button";
      rev.textContent = "Revelar resposta";
      const zerar = document.createElement("button");
      zerar.type = "button";
      zerar.className = "secundario";
      zerar.textContent = "Zerar";
      rev.addEventListener("click", (ev) => {
        ev.stopPropagation();
        enq.classList.toggle("enquete-revelada");
        rev.textContent = enq.classList.contains("enquete-revelada") ? "Ocultar resposta" : "Revelar resposta";
      });
      zerar.addEventListener("click", (ev) => {
        ev.stopPropagation();
        enq.querySelectorAll(".enquete-votos").forEach((v) => (v.textContent = "0"));
        enq.classList.remove("enquete-revelada");
        rev.textContent = "Revelar resposta";
      });
      acoes.append(rev, zerar);
      enq.appendChild(acoes);
    });
  }

  /* ----------------------------- cronômetro ---------------------------- */
  function atributo(el, nome, padrao) {
    return el.getAttribute("data-" + nome) ?? el.getAttribute(nome) ?? padrao;
  }

  function prepararCronometros() {
    document.querySelectorAll(".cronometro").forEach((el) => {
      const minutos = parseFloat(atributo(el, "minutos", "10"));
      const troca = parseFloat(atributo(el, "troca", "0"));
      const rotulo = el.textContent.trim();
      el.innerHTML = "";
      const visor = document.createElement("span");
      visor.className = "cronometro-visor";
      const aviso = document.createElement("span");
      aviso.className = "cronometro-aviso";
      aviso.textContent = rotulo;
      const bIni = document.createElement("button");
      bIni.type = "button";
      bIni.textContent = "Iniciar";
      const bZer = document.createElement("button");
      bZer.type = "button";
      bZer.className = "secundario";
      bZer.textContent = "Reiniciar";
      el.append(visor, bIni, bZer, aviso);

      let restante = minutos * 60;
      let timer = null;
      const fmt = (s) => {
        const m = Math.floor(s / 60);
        const ss = Math.floor(s % 60);
        return String(m).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
      };
      const mostrar = () => (visor.textContent = fmt(restante));
      mostrar();
      bIni.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (timer) {
          clearInterval(timer);
          timer = null;
          bIni.textContent = "Continuar";
          return;
        }
        bIni.textContent = "Pausar";
        timer = setInterval(() => {
          restante = Math.max(0, restante - 1);
          mostrar();
          const decorrido = minutos * 60 - restante;
          if (troca > 0 && decorrido > 0 && decorrido % (troca * 60) === 0 && restante > 0) {
            aviso.textContent = "Troquem os papéis!";
            el.classList.remove("troca");
            void el.offsetWidth;
            el.classList.add("troca");
            setTimeout(() => (aviso.textContent = rotulo), 8000);
          }
          if (restante === 0) {
            clearInterval(timer);
            timer = null;
            el.classList.add("acabou");
            aviso.textContent = "Tempo esgotado";
            bIni.textContent = "Iniciar";
          }
        }, 1000);
      });
      bZer.addEventListener("click", (ev) => {
        ev.stopPropagation();
        clearInterval(timer);
        timer = null;
        restante = minutos * 60;
        el.classList.remove("acabou", "troca");
        aviso.textContent = rotulo;
        bIni.textContent = "Iniciar";
        mostrar();
      });
    });
  }


  /* ------------------------------ quadro de desenho ------------------------------
     ::: {.quadro-desenho fundo="../recursos/labirinto-1.svg"}   (fundo opcional)
     :::
     Caneta sobre a imagem (ou sobre um quadro em branco): cores, espessura,
     desfazer e limpar. Funciona com mouse, caneta e toque.                         */
  const CORES_CANETA = ["#BF0A25", "#4F6187", "#DE790F", "#3a7d1e", "#1d2433"];

  function prepararQuadros() {
    document.querySelectorAll(".quadro-desenho").forEach((el) => {
      const fundo = atributo(el, "fundo", "");
      const altura = atributo(el, "altura", "420");
      const rotulo = el.textContent.trim();
      el.innerHTML = "";

      const barra = document.createElement("div");
      barra.className = "quadro-barra";
      const area = document.createElement("div");
      area.className = "quadro-area" + (fundo ? "" : " quadro-branco");
      const canvas = document.createElement("canvas");
      canvas.className = "quadro-canvas";
      if (fundo) {
        const img = document.createElement("img");
        img.src = fundo;
        img.alt = rotulo || "Figura para desenhar por cima";
        img.className = "quadro-fundo";
        img.style.height = altura + "px";
        img.draggable = false;
        img.addEventListener("load", ajustar);
        area.appendChild(img);
      } else {
        area.style.height = altura + "px";
      }
      area.appendChild(canvas);

      let cor = CORES_CANETA[0];
      let espessura = 6;
      const tracos = [];
      let atual = null;

      CORES_CANETA.forEach((c, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "quadro-cor" + (i === 0 ? " ativa" : "");
        b.style.background = c;
        b.title = "Cor da caneta";
        b.addEventListener("click", (ev) => {
          ev.stopPropagation();
          cor = c;
          barra.querySelectorAll(".quadro-cor").forEach((x) => x.classList.remove("ativa"));
          b.classList.add("ativa");
        });
        barra.appendChild(b);
      });
      const bEsp = document.createElement("button");
      bEsp.type = "button";
      bEsp.textContent = "Traço grosso";
      const bDesf = document.createElement("button");
      bDesf.type = "button";
      bDesf.textContent = "Desfazer";
      const bLimpa = document.createElement("button");
      bLimpa.type = "button";
      bLimpa.className = "secundario";
      bLimpa.textContent = "Limpar";
      barra.append(bEsp, bDesf, bLimpa);
      if (rotulo) {
        const r = document.createElement("span");
        r.className = "quadro-rotulo";
        r.textContent = rotulo;
        barra.appendChild(r);
      }
      el.append(barra, area);

      const ctx = canvas.getContext("2d");
      function ajustar() {
        const w = area.clientWidth, h = area.clientHeight;
        if (!w || !h) return;
        canvas.width = w * 2;
        canvas.height = h * 2;
        redesenhar();
      }
      function desenharTraco(t) {
        if (t.pontos.length < 1) return;
        ctx.strokeStyle = t.cor;
        ctx.lineWidth = t.esp * 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        const [x0, y0] = t.pontos[0];
        ctx.moveTo(x0 * canvas.width, y0 * canvas.height);
        for (const [x, y] of t.pontos) ctx.lineTo(x * canvas.width, y * canvas.height);
        if (t.pontos.length === 1) ctx.lineTo(x0 * canvas.width + 0.1, y0 * canvas.height);
        ctx.stroke();
      }
      function redesenhar() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        tracos.forEach(desenharTraco);
      }
      function ponto(ev) {
        const r = canvas.getBoundingClientRect();   // já considera a escala do reveal.js
        return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height];
      }
      canvas.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!canvas.width) ajustar();
        canvas.setPointerCapture(ev.pointerId);
        atual = { cor, esp: espessura, pontos: [ponto(ev)] };
        tracos.push(atual);
        redesenhar();
      });
      canvas.addEventListener("pointermove", (ev) => {
        if (!atual) return;
        ev.preventDefault();
        atual.pontos.push(ponto(ev));
        redesenhar();
      });
      const fim = () => (atual = null);
      canvas.addEventListener("pointerup", fim);
      canvas.addEventListener("pointercancel", fim);
      bEsp.addEventListener("click", (ev) => {
        ev.stopPropagation();
        espessura = espessura === 6 ? 12 : 6;
        bEsp.textContent = espessura === 6 ? "Traço grosso" : "Traço fino";
      });
      bDesf.addEventListener("click", (ev) => {
        ev.stopPropagation();
        tracos.pop();
        redesenhar();
      });
      bLimpa.addEventListener("click", (ev) => {
        ev.stopPropagation();
        tracos.length = 0;
        redesenhar();
      });
      new ResizeObserver(ajustar).observe(area);
      if (window.Reveal && window.Reveal.on) window.Reveal.on("slidechanged", () => setTimeout(ajustar, 50));
    });
  }

  function ajustarListas() {
    // respeita o atributo start de listas numeradas de exercícios (a, b, c…)
    document.querySelectorAll(".exercicios ol[start]").forEach((ol) => {
      const ini = parseInt(ol.getAttribute("start"), 10);
      if (ini > 1) ol.style.counterReset = "ex " + (ini - 1);
    });
  }

  /* Rastreio sincronizado: em um slide com código de linhas realçadas
     (code-line-numbers="|1|2|..."), elementos com passo="k" aparecem junto
     com o k-ésimo realce. */
  function sincronizarPassos(R) {
    R.getSlides().forEach((slide) => {
      const passos = slide.querySelectorAll("[data-passo]");
      if (!passos.length) return;
      const etapas = slide.querySelectorAll("div.sourceCode pre code.fragment");
      etapas.forEach((c, i) => c.setAttribute("data-fragment-index", String(i + 1)));
      passos.forEach((el) => {
        el.classList.add("fragment");
        el.setAttribute("data-fragment-index", el.getAttribute("data-passo"));
      });
    });
    R.sync();
  }

  function iniciar() {
    ajustarListas();
    prepararQuadros();
    prepararEnquetes();
    prepararCronometros();
    const R = window.Reveal;
    if (!R) return;
    const aoFicarPronto = () => {
      sincronizarPassos(R);
      prepararMomentos(R);
    };
    if (R.isReady && R.isReady()) aoFicarPronto();
    else R.on("ready", aoFicarPronto);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
