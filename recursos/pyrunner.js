/* =====================================================================
   Executor de Python no navegador (Pyodide)
   Algoritmos Computacionais · FURG · Prof. Luciano Silva

   Uso no Quarto (markdown):

     ```{.python .executar}
     print("Olá!")
     ```

   - Ctrl+Enter (ou Shift+Enter) executa; Tab/Shift+Tab indentam.
   - input() abre uma caixa de diálogo (ou usa valores pré-definidos com
     o atributo entrada="3|5" no bloco ou em uma div ao redor).
   - Arquivos virtuais (Unidade 7, módulos próprios):

     ::: {.arquivo nome="temperaturas.txt"}
     ```
     21.5
     22.0
     ```
     :::

     Todos os arquivos da página são gravados na pasta do programa antes
     de cada execução. Arquivos criados ou alterados pelo programa são
     mostrados abaixo da saída.
   ===================================================================== */
(function () {
  "use strict";

  const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  const LIMITE_SEGUNDOS = 5;
  const PASTA = "/home/pyodide";

  /* ------------------------------------------------------------------ */
  /* Realce de sintaxe (simples, sem dependências)                      */
  /* ------------------------------------------------------------------ */
  const PALAVRAS_CHAVE = new Set(
    ("False None True and as assert break class continue def del elif else " +
      "except finally for from global if import in is lambda nonlocal not or " +
      "pass raise return try while with yield").split(" ")
  );
  const EMBUTIDAS = new Set(
    ("print input int float str bool len range type abs round min max sum " +
      "sorted list tuple dict set open help enumerate zip isinstance reversed " +
      "next iter divmod pow chr ord any all").split(" ")
  );
  const TOKEN = new RegExp(
    [
      "(#[^\\n]*)", // 1 comentário
      "((?:[rRbBfFuU]{1,2})?(?:\"\"\"[\\s\\S]*?(?:\"\"\"|$)|'''[\\s\\S]*?(?:'''|$)|\"(?:\\\\.|[^\"\\\\\\n])*\"?|'(?:\\\\.|[^'\\\\\\n])*'?))", // 2 string
      "(\\b\\d[\\d_]*(?:\\.\\d*)?(?:[eE][+-]?\\d+)?|\\.\\d+(?:[eE][+-]?\\d+)?)", // 3 número
      "([A-Za-z_\\u00C0-\\u024F][\\w\\u00C0-\\u024F]*)", // 4 identificador
      "([^\\s\\w])", // 5 operador / pontuação
    ].join("|"),
    "g"
  );

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function realcar(codigo, linguagem) {
    if (linguagem !== "python") return esc(codigo);
    let saida = "";
    let ultimo = 0;
    let anterior = "";
    let m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(codigo))) {
      saida += esc(codigo.slice(ultimo, m.index));
      const t = m[0];
      let classe = null;
      if (m[1]) classe = "tk-com";
      else if (m[2]) classe = "tk-str";
      else if (m[3]) classe = "tk-num";
      else if (m[4]) {
        if (PALAVRAS_CHAVE.has(t)) classe = "tk-kw";
        else if (anterior === "def") classe = "tk-fn";
        else if (EMBUTIDAS.has(t)) classe = "tk-bi";
        anterior = t;
      } else if (m[5]) classe = "tk-op";
      if (!m[4]) anterior = "";
      saida += classe ? `<span class="${classe}">${esc(t)}</span>` : esc(t);
      ultimo = TOKEN.lastIndex;
      if (t.length === 0) TOKEN.lastIndex++;
    }
    return saida + esc(codigo.slice(ultimo));
  }

  /* ------------------------------------------------------------------ */
  /* Editor: textarea transparente sobre um <pre> realçado               */
  /* ------------------------------------------------------------------ */
  function inserirTexto(ta, texto) {
    ta.focus();
    let ok = false;
    try {
      ok = document.execCommand("insertText", false, texto);
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      ta.setRangeText(texto, ta.selectionStart, ta.selectionEnd, "end");
      ta.dispatchEvent(new Event("input"));
    }
  }

  function criarEditor(codigoInicial, linguagem, aoExecutar) {
    const raiz = document.createElement("div");
    raiz.className = "pyr-editor";
    raiz.innerHTML =
      '<div class="pyr-linhas" aria-hidden="true"></div>' +
      '<div class="pyr-area"><pre class="pyr-realce" aria-hidden="true"><code></code></pre>' +
      '<textarea class="pyr-texto" spellcheck="false" autocapitalize="off" ' +
      'autocomplete="off" autocorrect="off" wrap="off" aria-label="Editor de código"></textarea></div>';
    const linhas = raiz.querySelector(".pyr-linhas");
    const code = raiz.querySelector("code");
    const ta = raiz.querySelector("textarea");

    function atualizar() {
      const v = ta.value;
      code.innerHTML = realcar(v, linguagem) + (v === "" || v.endsWith("\n") ? " " : "");
      const n = v.split("\n").length;
      let nums = "";
      for (let i = 1; i <= n; i++) nums += (i > 1 ? "\n" : "") + i;
      linhas.textContent = nums;
    }

    ta.value = codigoInicial;
    atualizar();
    ta.addEventListener("input", atualizar);

    ta.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        ta.blur();
        return;
      }
      ev.stopPropagation(); // não deixa o reveal.js interpretar as teclas
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey || ev.shiftKey)) {
        ev.preventDefault();
        if (aoExecutar) aoExecutar();
        return;
      }
      const v = ta.value;
      const ini = ta.selectionStart;
      const fim = ta.selectionEnd;
      const inicioLinha = v.lastIndexOf("\n", ini - 1) + 1;

      if (ev.key === "Tab") {
        ev.preventDefault();
        if (ini === fim && !ev.shiftKey) {
          inserirTexto(ta, "    ");
          return;
        }
        // indenta / desindenta as linhas selecionadas
        const fimBloco = v.indexOf("\n", fim - (fim > ini && v[fim - 1] === "\n" ? 1 : 0));
        const ate = fimBloco === -1 ? v.length : fimBloco;
        const bloco = v.slice(inicioLinha, ate);
        const novo = bloco
          .split("\n")
          .map((l) => (ev.shiftKey ? l.replace(/^ {1,4}/, "") : "    " + l))
          .join("\n");
        ta.setSelectionRange(inicioLinha, ate);
        inserirTexto(ta, novo);
        ta.setSelectionRange(inicioLinha, inicioLinha + novo.length);
        return;
      }
      if (ev.key === "Enter" && !ev.altKey) {
        ev.preventDefault();
        const linha = v.slice(inicioLinha, ini);
        let recuo = (linha.match(/^ */) || [""])[0];
        if (/:\s*(#.*)?$/.test(linha)) recuo += "    ";
        inserirTexto(ta, "\n" + recuo);
        return;
      }
      if (ev.key === "Backspace" && ini === fim && ini > inicioLinha) {
        const antes = v.slice(inicioLinha, ini);
        if (/^ +$/.test(antes)) {
          ev.preventDefault();
          const apagar = antes.length % 4 === 0 ? 4 : antes.length % 4;
          ta.setSelectionRange(ini - apagar, ini);
          inserirTexto(ta, "");
        }
      }
    });
    // impede que cliques/rodas no editor mudem de slide
    ["pointerdown", "wheel", "touchstart"].forEach((t) =>
      raiz.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
    );

    return {
      el: raiz,
      textarea: ta,
      obter: () => ta.value,
      definir: (t) => {
        ta.value = t;
        atualizar();
      },
    };
  }

  /* ------------------------------------------------------------------ */
  /* Pyodide                                                            */
  /* ------------------------------------------------------------------ */
  const CODIGO_INICIAL = String.raw`
import sys, os, io, time, builtins, linecache, traceback, importlib, pydoc
import js

os.makedirs("${PASTA}", exist_ok=True)
os.chdir("${PASTA}")
if "${PASTA}" not in sys.path:
    sys.path.insert(0, "${PASTA}")
pydoc.pager = lambda texto, *args: sys.stdout.write(pydoc.plain(texto))

class _TempoEsgotado(BaseException):
    pass

class _SaidaExcessiva(BaseException):
    pass

_estado = {"prazo": 0.0, "cont": 0, "chars": 0}

class _Fluxo(io.TextIOBase):
    def __init__(self, tipo):
        self.tipo = tipo
    def writable(self):
        return True
    def write(self, s):
        s = str(s)
        _estado["chars"] += len(s)
        if _estado["chars"] > 30000:
            raise _SaidaExcessiva()
        js.pyrPonte.escrever(s, self.tipo)
        return len(s)
    def flush(self):
        pass

_saida = _Fluxo("out")
_erro = _Fluxo("err")

def _input(mensagem=""):
    mensagem = str(mensagem)
    _saida.write(mensagem)
    t0 = time.monotonic()
    r = js.pyrPonte.ler(mensagem)
    _estado["prazo"] += time.monotonic() - t0
    if r is None:
        raise KeyboardInterrupt("entrada cancelada")
    r = str(r)
    js.pyrPonte.escrever(r + "\n", "in")
    return r

def _eh_usuario(nome):
    return nome in ("<programa>", "<stdin>") or nome.startswith("${PASTA}/")

def _rastro_local(frame, evento, arg):
    _estado["cont"] += 1
    if _estado["cont"] % 1000 == 0 and time.monotonic() > _estado["prazo"]:
        raise _TempoEsgotado()
    return _rastro_local

def _rastro_global(frame, evento, arg):
    if _eh_usuario(frame.f_code.co_filename):
        return _rastro_local
    return None

_DICAS = {
    "IndentationError": "Erro de indentação: o recuo (espaços no início da linha) não combina com a estrutura do programa. Blocos de if, while, for e def precisam de recuo (4 espaços).",
    "SyntaxError": "Erro de sintaxe: o Python não conseguiu entender o código. Confira aspas, parênteses e dois-pontos perto da linha indicada (às vezes o problema está na linha anterior).",
    "UnboundLocalError": "Uma variável local foi usada dentro da função antes de receber um valor.",
    "ModuleNotFoundError": "Módulo não encontrado: confira o nome escrito no import.",
    "FileNotFoundError": "Arquivo não encontrado: confira o nome do arquivo e se ele está na mesma pasta do programa.",
    "NameError": "Um nome (variável ou função) foi usado sem ter sido definido antes. Confira a grafia (maiúsculas e minúsculas contam) e se a atribuição vem antes do uso.",
    "TypeError": "Operação com tipos incompatíveis (por exemplo, somar texto com número) ou chamada de função com argumentos errados. Use type() para conferir os tipos.",
    "ValueError": "O valor tem o tipo certo, mas não pode ser usado. Exemplo: int('abc') ou float('1,5') — no Python o separador decimal é o ponto.",
    "ZeroDivisionError": "Divisão por zero. Verifique o divisor antes de dividir.",
    "IndexError": "Índice fora dos limites: a posição pedida não existe. Os índices vão de 0 até len(...) - 1.",
    "KeyError": "A chave pedida não existe no dicionário. Use 'in' para verificar antes ou o método get().",
    "AttributeError": "Este tipo de valor não tem o método ou atributo pedido. Confira a grafia e o tipo do valor.",
    "AssertionError": "Um assert falhou: a condição testada resultou em False, ou seja, o resultado foi diferente do esperado.",
    "RecursionError": "Chamadas de função demais, uma dentro da outra (recursão sem fim).",
}

_DICAS_TYPEERROR = [
    (("does not support item assignment", "doesn't support item deletion", "does not support item deletion"),
     "Este valor é imutável: não é possível alterar ou apagar um elemento dele (strings e tuplas não permitem). Crie um novo valor e atribua-o à variável."),
    (("not subscriptable",),
     "Este valor não aceita índices nem fatias ([ ]). Confira o tipo com type(): ele pode ser None (resultado de uma função sem return) ou um número."),
    (("not callable",),
     "Este valor não é uma função e não pode ser chamado com ( ). Confira se um nome de função não foi reaproveitado como variável."),
    (("not iterable",),
     "Este valor não pode ser percorrido com for (nem desempacotado). Para repetir N vezes, use range(N)."),
    (("argument",),
     "A função foi chamada com argumentos errados: confira quantos ela espera e em que ordem."),
]

def _dica_especifica(e):
    if isinstance(e, TypeError):
        msg = str(e)
        for trechos, dica in _DICAS_TYPEERROR:
            if any(t in msg for t in trechos):
                return dica
        return "Operação com tipos incompatíveis (por exemplo, somar texto com número). Use type() para conferir os tipos."
    return None

def _mostrar_erro(e):
    tb = e.__traceback__
    while tb is not None and not _eh_usuario(tb.tb_frame.f_code.co_filename):
        tb = tb.tb_next
    texto = "".join(traceback.format_exception(type(e), e, tb))
    texto = texto.replace('File "<programa>"', 'File "programa.py"')
    js.pyrPonte.escrever(texto, "err")
    dica = _dica_especifica(e)
    if dica is None:
        for classe in type(e).__mro__:
            if classe.__name__ in _DICAS:
                dica = _DICAS[classe.__name__]
                break
    if dica:
        js.pyrPonte.escrever("Dica: " + dica + "\n", "dica")

def _instantaneo():
    r = {}
    for nome in os.listdir("${PASTA}"):
        caminho = os.path.join("${PASTA}", nome)
        if os.path.isfile(caminho):
            r[nome] = os.stat(caminho).st_mtime_ns
    return r

import codeop

_consoles = {}

def _exibir(valor):
    """Equivalente ao sys.displayhook do shell: mostra o repr do valor."""
    if valor is not None:
        builtins._ = valor
        _saida.write(repr(valor) + "\n")

def _console_reiniciar(ident):
    _consoles.pop(ident, None)

def _console(ident, fonte, limite):
    """Executa uma entrada do shell interativo. Retorna "mais" se o comando
    estiver incompleto (prompt ...) ou "ok" quando terminou."""
    ns = _consoles.setdefault(ident, {"__name__": "__main__", "__builtins__": builtins})
    try:
        codigo = codeop.compile_command(fonte, "<stdin>", "single")
    except (SyntaxError, OverflowError, ValueError) as e:
        _mostrar_erro(e)
        return "ok"
    if codigo is None:
        return "mais"
    importlib.invalidate_caches()
    antigos = (sys.stdout, sys.stderr, builtins.input, sys.displayhook)
    sys.stdout, sys.stderr, builtins.input, sys.displayhook = _saida, _erro, _input, _exibir
    _estado.update(prazo=time.monotonic() + limite, cont=0, chars=0)
    try:
        sys.settrace(_rastro_global)
        try:
            exec(codigo, ns)
        finally:
            sys.settrace(None)
    except SystemExit:
        pass
    except _TempoEsgotado:
        js.pyrPonte.escrever("Execução interrompida: passou de %d segundos (laço infinito?)\n" % limite, "aviso")
    except _SaidaExcessiva:
        js.pyrPonte.escrever("\nExecução interrompida: saída grande demais.\n", "aviso")
    except KeyboardInterrupt:
        js.pyrPonte.escrever("KeyboardInterrupt\n", "err")
    except BaseException as e:
        _mostrar_erro(e)
    finally:
        sys.stdout, sys.stderr, builtins.input, sys.displayhook = antigos
    return "ok"

def _executar(codigo, limite, modo="programa"):
    linecache.cache["<programa>"] = (len(codigo), None, codigo.splitlines(True), "<programa>")
    for nome, mod in list(sys.modules.items()):
        arq = getattr(mod, "__file__", None) or ""
        if arq.startswith("${PASTA}/"):
            del sys.modules[nome]
    importlib.invalidate_caches()
    antes = _instantaneo()
    time.sleep(0.002)
    ns = {"__name__": "__main__", "__builtins__": builtins}
    antigos = (sys.stdout, sys.stderr, builtins.input)
    sys.stdout, sys.stderr, builtins.input = _saida, _erro, _input
    _estado.update(prazo=time.monotonic() + limite, cont=0, chars=0)
    try:
        objeto = compile(codigo, "<programa>", "exec")
        sys.settrace(_rastro_global)
        try:
            exec(objeto, ns)
        finally:
            sys.settrace(None)
    except SystemExit:
        pass
    except _TempoEsgotado:
        js.pyrPonte.escrever(
            "\nExecução interrompida: o programa passou de %d segundos.\n"
            "Possível laço infinito — a condição do laço chega a ficar falsa?\n" % limite, "aviso")
    except _SaidaExcessiva:
        js.pyrPonte.escrever("\nExecução interrompida: saída grande demais (possível laço infinito).\n", "aviso")
    except KeyboardInterrupt:
        js.pyrPonte.escrever("\nExecução interrompida: a entrada de dados foi cancelada.\n", "aviso")
    except BaseException as e:
        _mostrar_erro(e)
    finally:
        sys.stdout, sys.stderr, builtins.input = antigos
    depois = _instantaneo()
    alterados = []
    for nome, mtime in depois.items():
        if nome.endswith(".pyc") or antes.get(nome) == mtime:
            continue
        try:
            with open(os.path.join("${PASTA}", nome), encoding="utf-8", errors="replace") as f:
                alterados.append([nome, f.read(20000)])
        except Exception:
            pass
    return alterados
`;

  let promessaPyodide = null;
  function obterPyodide() {
    if (!promessaPyodide) {
      promessaPyodide = new Promise((resolve, reject) => {
        const iniciar = async () => {
          try {
            const py = await window.loadPyodide({ indexURL: PYODIDE_URL });
            py.runPython(CODIGO_INICIAL);
            resolve(py);
          } catch (e) {
            reject(e);
          }
        };
        if (window.loadPyodide) return iniciar();
        const s = document.createElement("script");
        s.src = PYODIDE_URL + "pyodide.js";
        s.onload = iniciar;
        s.onerror = () => reject(new Error("Não foi possível carregar o Pyodide (verifique a conexão com a internet)."));
        document.head.appendChild(s);
      });
      promessaPyodide.catch(() => {
        promessaPyodide = null;
      });
    }
    return promessaPyodide;
  }

  /* Ponte JS ⇄ Python: a execução é síncrona, então a saída é acumulada
     e mostrada ao final; input() usa uma caixa de diálogo. */
  const ponte = {
    segmentos: [],
    fila: [],
    escrever(texto, tipo) {
      const ult = this.segmentos[this.segmentos.length - 1];
      if (ult && ult.tipo === tipo) ult.texto += texto;
      else this.segmentos.push({ texto: String(texto), tipo: String(tipo) });
    },
    ler(mensagem) {
      if (this.fila.length) return this.fila.shift();
      const todo = this.segmentos.map((s) => s.texto).join("");
      const linhas = todo.split("\n");
      const contexto = linhas.slice(-4, -1).filter((l) => l.trim()).join("\n");
      const r = window.prompt((contexto ? contexto + "\n\n" : "") + (mensagem || "Entrada:"), "");
      return r === null ? null : r;
    },
  };
  window.pyrPonte = ponte;

  /* ------------------------------------------------------------------ */
  /* Arquivos virtuais                                                  */
  /* ------------------------------------------------------------------ */
  const arquivos = []; // {nome, obter}

  function gravarArquivos(py) {
    for (const a of arquivos) {
      let t = a.obter();
      if (t && !t.endsWith("\n")) t += "\n";
      py.FS.writeFile(PASTA + "/" + a.nome, t, { encoding: "utf8" });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Widgets                                                            */
  /* ------------------------------------------------------------------ */
  let ocupado = false;
  const persistir = !document.querySelector(".reveal");
  let contadorBlocos = 0;

  function chaveArmazenamento(id) {
    return "pyr:" + location.pathname + ":" + id;
  }
  function lerSalvo(id) {
    if (!persistir) return null;
    try {
      return localStorage.getItem(chaveArmazenamento(id));
    } catch (e) {
      return null;
    }
  }
  function salvar(id, valor, original) {
    if (!persistir) return;
    try {
      if (valor === original) localStorage.removeItem(chaveArmazenamento(id));
      else localStorage.setItem(chaveArmazenamento(id), valor);
    } catch (e) {
      /* armazenamento indisponível */
    }
  }

  function atributo(el, nome) {
    let n = el;
    for (let i = 0; i < 4 && n; i++, n = n.parentElement) {
      const v = n.getAttribute("data-" + nome) ?? n.getAttribute(nome);
      if (v !== null) return v;
    }
    return null;
  }

  function textoDoBloco(pre) {
    const code = pre.querySelector("code") || pre;
    return code.textContent.replace(/\n$/, "");
  }

  function botao(classe, rotulo, titulo) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pyr-btn " + classe;
    b.innerHTML = rotulo;
    if (titulo) b.title = titulo;
    return b;
  }

  function elementoSubstituivel(pre) {
    return (
      pre.closest(".code-copy-outer-scaffold") ||
      pre.closest("div.sourceCode") ||
      pre
    );
  }

  function montarExecutavel(pre) {
    const original = textoDoBloco(pre);
    const id = "b" + contadorBlocos++;
    const salvo = lerSalvo(id);
    const entradaPadrao = atributo(pre, "entrada");

    const caixa = document.createElement("div");
    caixa.className = "pyr";
    const barra = document.createElement("div");
    barra.className = "pyr-barra";
    barra.innerHTML = '<span class="pyr-titulo"><span class="pyr-logo">Py</span> Python</span><span class="pyr-espaco"></span>';
    const bExec = botao("pyr-executar", "&#9654; Executar", "Executar (Ctrl+Enter)");
    const bRest = botao("pyr-restaurar", "&#8634;", "Restaurar o código original");
    const bCopia = botao("pyr-copiar", "&#10697;", "Copiar o código");
    barra.append(bExec, bRest, bCopia);

    const saida = document.createElement("div");
    saida.className = "pyr-saida";
    saida.hidden = true;
    saida.innerHTML = '<div class="pyr-saida-topo"><span>Saída</span><button type="button" class="pyr-limpar" title="Limpar a saída">&times;</button></div><div class="pyr-saida-corpo"></div>';
    const corpo = saida.querySelector(".pyr-saida-corpo");
    saida.querySelector(".pyr-limpar").addEventListener("click", () => {
      saida.hidden = true;
      corpo.innerHTML = "";
    });

    let editor;
    async function executar() {
      if (ocupado) return;
      ocupado = true;
      bExec.disabled = true;
      bExec.innerHTML = "&#8987; Executando";
      saida.hidden = false;
      corpo.innerHTML = '<pre class="pyr-out pyr-aviso">Carregando o Python… (a primeira execução demora alguns segundos)</pre>';
      try {
        const py = await obterPyodide();
        await new Promise((r) => setTimeout(r, 20));
        gravarArquivos(py);
        ponte.segmentos = [];
        ponte.fila = entradaPadrao ? entradaPadrao.split("|") : [];
        const fn = py.globals.get("_executar");
        const res = fn(editor.obter(), LIMITE_SEGUNDOS, "programa");
        const alterados = res.toJs();
        res.destroy();
        fn.destroy();
        mostrarSaida(corpo, ponte.segmentos, alterados);
      } catch (e) {
        corpo.innerHTML = "";
        const p = document.createElement("pre");
        p.className = "pyr-out pyr-err";
        p.textContent = String(e && e.message ? e.message : e);
        corpo.appendChild(p);
      } finally {
        ocupado = false;
        bExec.disabled = false;
        bExec.innerHTML = "&#9654; Executar";
      }
    }

    editor = criarEditor(salvo ?? original, "python", executar);
    editor.textarea.addEventListener("input", () => salvar(id, editor.obter(), original));
    editor.textarea.addEventListener("focus", () => obterPyodide().catch(() => {}), { once: true });
    bExec.addEventListener("pointerenter", () => obterPyodide().catch(() => {}), { once: true });
    bExec.addEventListener("click", executar);
    bRest.addEventListener("click", () => {
      editor.definir(original);
      salvar(id, original, original);
    });
    bCopia.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(editor.obter());
        bCopia.innerHTML = "&#10003;";
      } catch (e) {
        editor.textarea.select();
        document.execCommand("copy");
        bCopia.innerHTML = "&#10003;";
      }
      setTimeout(() => (bCopia.innerHTML = "&#10697;"), 1200);
    });

    caixa.append(barra, editor.el, saida);
    elementoSubstituivel(pre).replaceWith(caixa);
  }

  function mostrarSaida(corpo, segmentos, alterados) {
    corpo.innerHTML = "";
    const pre = document.createElement("pre");
    pre.className = "pyr-out";
    if (!segmentos.length) {
      const s = document.createElement("span");
      s.className = "pyr-vazio";
      s.textContent = "(o programa não mostrou nada na tela)";
      pre.appendChild(s);
    }
    for (const seg of segmentos) {
      const s = document.createElement("span");
      s.className = "pyr-" + seg.tipo;
      s.textContent = seg.texto;
      pre.appendChild(s);
    }
    corpo.appendChild(pre);
    for (const [nome, conteudo] of alterados || []) {
      const d = document.createElement("div");
      d.className = "pyr-gravado";
      const t = document.createElement("div");
      t.className = "pyr-gravado-nome";
      t.textContent = "Arquivo gravado pelo programa: " + nome;
      const c = document.createElement("pre");
      c.textContent = (conteudo || "").replace(/^\uFEFF/, "") || "(arquivo vazio)";
      d.append(t, c);
      corpo.appendChild(d);
    }
  }

  function montarArquivo(div) {
    const pre = div.querySelector("pre");
    if (!pre) return;
    const nome = atributo(div, "nome") || "dados.txt";
    const original = textoDoBloco(pre);
    const id = "a-" + nome;
    const salvo = lerSalvo(id);
    const caixa = document.createElement("div");
    caixa.className = "pyr pyr-arquivo";
    const barra = document.createElement("div");
    barra.className = "pyr-barra";
    const titulo = document.createElement("span");
    titulo.className = "pyr-titulo";
    titulo.innerHTML = '<span class="pyr-logo pyr-logo-arq">&#128196;</span> ';
    titulo.appendChild(document.createTextNode(nome));
    const espaco = document.createElement("span");
    espaco.className = "pyr-espaco";
    const dica = document.createElement("span");
    dica.className = "pyr-dica-arq";
    dica.textContent = "arquivo na pasta do programa";
    const bRest = botao("pyr-restaurar", "&#8634;", "Restaurar o conteúdo original");
    barra.append(titulo, espaco, dica, bRest);
    const ling = nome.endsWith(".py") ? "python" : "texto";
    const editor = criarEditor(salvo ?? original, ling, null);
    editor.textarea.addEventListener("input", () => salvar(id, editor.obter(), original));
    bRest.addEventListener("click", () => {
      editor.definir(original);
      salvar(id, original, original);
    });
    caixa.append(barra, editor.el);
    arquivos.push({ nome, obter: editor.obter });
    div.innerHTML = "";
    div.appendChild(caixa);
  }


  /* ------------------------------------------------------------------ */
  /* Console: simula o shell interativo do Python (>>>)                  */
  /* ------------------------------------------------------------------ */
  let contadorConsoles = 0;

  // separa a lista de comandos em instruções (uma por linha, juntando
  // linhas recuadas ou com parênteses/colchetes/chaves abertos)
  function separarComandos(texto) {
    const linhas = texto.replace(/\s+$/, "").split("\n");
    const itens = [];
    let atual = null;
    let abertos = 0;
    for (const l of linhas) {
      const continua = atual && (abertos > 0 || /^\s/.test(l) || /:\s*(#.*)?$/.test(atual[atual.length - 1]));
      if (continua) atual.push(l);
      else {
        if (!l.trim()) continue;
        atual = [l];
        itens.push(atual);
        abertos = 0;
      }
      const semTexto = l.replace(/("([^"\\]|\\.)*"|'([^'\\]|\\.)*'|#.*$)/g, "");
      for (const c of semTexto) {
        if ("([{".includes(c)) abertos++;
        else if (")]}".includes(c)) abertos--;
      }
    }
    return itens;
  }

  function montarConsole(pre) {
    const comandos = separarComandos(textoDoBloco(pre));
    const ident = "c" + contadorConsoles++;
    const caixa = document.createElement("div");
    caixa.className = "pyr pyr-console";
    caixa.innerHTML =
      '<div class="pyr-barra"><span class="pyr-titulo"><span class="pyr-logo">Py</span> Shell do Python</span>' +
      '<span class="pyr-espaco"></span><span class="pyr-console-dica"></span></div>' +
      '<div class="pyr-console-corpo"><div class="pyr-console-hist"></div>' +
      '<div class="pyr-console-linha"><span class="pyr-prompt">&gt;&gt;&gt; </span>' +
      '<input class="pyr-console-entrada" type="text" spellcheck="false" autocomplete="off" ' +
      'autocapitalize="off" aria-label="Comando do shell do Python"></div></div>';
    const barra = caixa.querySelector(".pyr-barra");
    const bProx = botao("pyr-executar", "Enter &#9166;", "Executa o próximo comando (Enter)");
    const bRein = botao("pyr-restaurar", "&#8634;", "Reiniciar o shell");
    barra.append(bProx, bRein);
    const dica = caixa.querySelector(".pyr-console-dica");
    const corpo = caixa.querySelector(".pyr-console-corpo");
    const hist = caixa.querySelector(".pyr-console-hist");
    const promptEl = caixa.querySelector(".pyr-prompt");
    const entrada = caixa.querySelector(".pyr-console-entrada");

    let fila = comandos.map((c) => c.slice());
    let buffer = null; // linhas acumuladas de um comando incompleto
    let ocupadoConsole = false;
    const historico = [];
    let posHist = 0;

    function atualizarDica() {
      dica.textContent = fila.length
        ? `Enter: próximo comando (${fila.length} restante${fila.length > 1 ? "s" : ""})`
        : comandos.length ? "fim da lista — digite outros comandos" : "digite um comando e tecle Enter";
    }

    function escreverHist(texto, classe) {
      const s = document.createElement("span");
      s.className = classe;
      s.textContent = texto;
      hist.appendChild(s);
    }
    function rolar() {
      corpo.scrollTop = corpo.scrollHeight;
    }

    async function executarLinha(linha) {
      escreverHist(promptEl.textContent, "pyr-prompt");
      escreverHist(linha + "\n", "pyr-console-cmd");
      if (linha.trim()) historico.push(linha);
      posHist = historico.length;
      if (buffer === null && !linha.trim()) {
        rolar();
        return;
      }
      buffer = buffer === null ? [linha] : buffer.concat([linha]);
      let py;
      try {
        if (!promessaPyodide) escreverHist("Carregando o Python… (só na primeira vez)\n", "pyr-aviso");
        py = await obterPyodide();
      } catch (e) {
        escreverHist(String(e.message || e) + "\n", "pyr-err");
        buffer = null;
        return;
      }
      gravarArquivos(py);
      ponte.segmentos = [];
      ponte.fila = [];
      const fn = py.globals.get("_console");
      const estado = fn(ident, buffer.join("\n"), LIMITE_SEGUNDOS);
      fn.destroy();
      for (const seg of ponte.segmentos) escreverHist(seg.texto, "pyr-" + seg.tipo);
      if (estado === "mais") promptEl.textContent = "... ";
      else {
        buffer = null;
        promptEl.textContent = ">>> ";
      }
      rolar();
    }

    async function digitar(texto) {
      entrada.value = "";
      const passo = Math.max(12, Math.min(40, 900 / Math.max(1, texto.length)));
      for (const c of texto) {
        entrada.value += c;
        await new Promise((r) => setTimeout(r, passo));
      }
      await new Promise((r) => setTimeout(r, 150));
    }

    async function proximo() {
      if (ocupadoConsole) return;
      ocupadoConsole = true;
      try {
        const digitado = entrada.value;
        if (digitado.trim() || !fila.length || buffer !== null) {
          entrada.value = "";
          await executarLinha(digitado);
        } else {
          const cmd = fila.shift();
          for (const linha of cmd) {
            await digitar(linha);
            entrada.value = "";
            await executarLinha(linha);
          }
          if (buffer !== null) await executarLinha(""); // linha vazia encerra o bloco
        }
      } finally {
        ocupadoConsole = false;
        atualizarDica();
      }
    }

    entrada.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        entrada.blur();
        return;
      }
      ev.stopPropagation();
      if (ev.key === "Enter") {
        ev.preventDefault();
        proximo();
      } else if (ev.key === "ArrowUp" && historico.length) {
        ev.preventDefault();
        posHist = Math.max(0, posHist - 1);
        entrada.value = historico[posHist];
      } else if (ev.key === "ArrowDown" && historico.length) {
        ev.preventDefault();
        posHist = Math.min(historico.length, posHist + 1);
        entrada.value = historico[posHist] || "";
      }
    });
    ["pointerdown", "wheel", "touchstart"].forEach((t) =>
      caixa.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
    );
    corpo.addEventListener("click", () => entrada.focus());
    entrada.addEventListener("focus", () => obterPyodide().catch(() => {}), { once: true });
    bProx.addEventListener("click", () => {
      proximo();
      entrada.focus();
    });
    bRein.addEventListener("click", async () => {
      if (ocupadoConsole) return;
      hist.innerHTML = "";
      fila = comandos.map((c) => c.slice());
      buffer = null;
      promptEl.textContent = ">>> ";
      entrada.value = "";
      if (promessaPyodide) {
        try {
          const py = await obterPyodide();
          py.globals.get("_console_reiniciar")(ident);
        } catch (e) {
          /* nada */
        }
      }
      atualizarDica();
    });
    caixa._pyrProximo = proximo;
    atualizarDica();
    // Fora dos slides (listas, guia), os comandos ficam visíveis acima do shell
    if ((persistir || atributo(pre, "mostrar") === "sim") && comandos.length) {
      const roteiro = document.createElement("div");
      roteiro.className = "pyr-console-roteiro";
      const rotulo = document.createElement("div");
      rotulo.className = "pyr-console-roteiro-rotulo";
      rotulo.textContent = "Comandos (tecle Enter no shell para executar cada um)";
      const listagem = document.createElement("pre");
      const code = (pre.querySelector("code") || pre).cloneNode(true);
      listagem.appendChild(code);
      roteiro.append(rotulo, listagem);
      corpo.before(roteiro);
    }
    elementoSubstituivel(pre).replaceWith(caixa);
  }

  // Nos slides, Enter (fora de campos de texto) avança o console do slide atual
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" || ev.ctrlKey || ev.altKey || ev.metaKey || ev.shiftKey) return;
    const alvo = ev.target;
    if (alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.isContentEditable)) return;
    if (!window.Reveal || !window.Reveal.getCurrentSlide) return;
    const slide = window.Reveal.getCurrentSlide();
    const consoles = slide ? slide.querySelectorAll(".pyr-console") : [];
    if (consoles.length === 1) {
      ev.preventDefault();
      ev.stopPropagation();
      consoles[0]._pyrProximo();
    }
  }, true);

  function iniciar() {
    document.querySelectorAll(".arquivo").forEach(montarArquivo);
    document.querySelectorAll("pre.shell").forEach((pre) => montarConsole(pre));
    document.querySelectorAll("div.shell").forEach((div) => {
      const pre = div.querySelector("pre");
      if (pre && !pre.closest(".pyr")) montarConsole(pre);
    });
    document
      .querySelectorAll("pre.executar, pre.py-exec")
      .forEach((pre) => montarExecutavel(pre));
    // blocos marcados na div ao redor:  ::: {.executar} ```python ... ``` :::
    document.querySelectorAll("div.executar").forEach((div) => {
      const pre = div.querySelector("pre");
      if (pre && !pre.closest(".pyr")) montarExecutavel(pre);
    });
  }

  window.PyRunner = { realcar, obterPyodide, iniciar };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
