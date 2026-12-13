--[[
  Preenche a coluna "Data e horário" (3ª coluna) da tabela do cronograma
  (#tabela-cronograma) com as linhas do arquivo datas.txt, na raiz do projeto.
  A linha k do arquivo vai para a linha k da tabela. Linhas a mais no arquivo
  são ignoradas; linhas da tabela sem data correspondente ficam vazias.
]]

local function raiz()
  if quarto and quarto.project and quarto.project.directory then
    return quarto.project.directory
  end
  return pandoc.path.directory(PANDOC_STATE.input_files[1] or ".")
end

local function ler_datas()
  local datas = {}
  local arq = io.open(pandoc.path.join({ raiz(), "datas.txt" }), "r")
  if not arq then
    io.stderr:write("[datas.lua] datas.txt não encontrado: coluna de datas ficará vazia\n")
    return datas
  end
  for linha in arq:lines() do
    linha = linha:gsub("\r$", ""):gsub("^%s+", ""):gsub("%s+$", "")
    table.insert(datas, linha)
  end
  arq:close()
  return datas
end

local function preencher(tbl, datas)
  local k = 0
  for _, corpo in ipairs(tbl.bodies) do
    for _, row in ipairs(corpo.body) do
      k = k + 1
      local cel = row.cells[3]
      if cel then
        local texto = datas[k] or ""
        if texto == "" then
          cel.contents = pandoc.Blocks({})
        else
          cel.contents = pandoc.Blocks({ pandoc.Plain(pandoc.Inlines(texto)) })
        end
      end
    end
  end
  return tbl
end

function Div(div)
  if div.identifier ~= "tabela-cronograma" then return nil end
  local datas = ler_datas()
  div.content = div.content:walk({
    Table = function(tbl) return preencher(tbl, datas) end,
  })
  return div
end
