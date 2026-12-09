# Extrator de XML de NF-e → XLSX

## ✅ Versão para compartilhar (sem instalar nada)

Abra **https://urielvoid.github.io/extrator-nfe-xlsx/**

Funciona direto no navegador: arraste o XML, confira as abas, favorite colunas com ★ e baixe o XLSX.
Não precisa Python, servidor nem instalação. Ideal para mandar o link para a equipe.

---

Aplicativo web local, genérico, para extrair **todos os dados** de XMLs de NF-e / NFC-e,
organizá-los em abas de planilha, favoritar colunas, baixar o XLSX ou abrir direto no Excel.

## Recursos

- Importação de **um XML por vez** (botão, clique na área tracejada ou **arrastar e soltar**) ou de uma **pasta inteira** (arrastando a pasta ou informando o caminho).
- Namespace-agnóstico: funciona com NF-e 3.10 / 4.00, NFC-e e `nfeProc`.
- Abas organizadas: **NF-e** (formato da planilha de referência), Notas, Itens, Impostos,
  Partes, Faturas, Pagamentos, Volumes, Observações, Totais, **Completo** (todas as tags),
  Validação e **Favoritos**.
- Colunas favoritas são marcadas com ★ na prévia e salvas em SQLite local.
- Alíquotas exportadas como decimais com formato `0.00%` e valores monetários como
  `"R$" #,##0.00`.
- Validação: soma dos itens × totais declarados no XML, com sinalização de divergência.

## Instalação (Windows — mais fácil)

1. Instale o Python em <https://www.python.org/downloads/> marcando **Add Python to PATH**.
2. Copie a pasta `nf_extractor` para onde quiser.
3. Dê **duplo clique em `instalar.bat`** e espere terminar.
4. Dê **duplo clique em `executar.bat`**.
5. Abra <http://127.0.0.1:8000> no navegador.

Para encerrar o programa, pressione **CTRL + C** na janela do `executar.bat`.

### Instalação manual (equivalente)

```bash
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
```

## Execução

```bash
python -m uvicorn nf_extractor.app:app --host 127.0.0.1 --port 8000
```

Abra <http://127.0.0.1:8000> no navegador.

## Testes

```bash
python testar.py
```

Verifica extração de campos/alíquotas, campos em branco quando o XML não informa tributos,
achatamento completo, importação dos 21 XMLs de exemplo e comparação célula a célula com a
planilha de referência (valores e formatos).

Variáveis de ambiente opcionais:

| Variável | Padrão | Descrição |
|---|---|---|
| `NF_DATA_DIR` | `./data` | Pasta do banco SQLite e do catálogo local |
| `NF_TEMP_DIR` | diretório temporário do SO | Onde os XLSX gerados ficam |

## Formato da aba "NF-e"

A aba principal replica o layout de referência, nesta ordem:

`Código Produto | Descrição | Valor Unitário | Base ICMS | Alíquota ICMS |
Valor ICMS | Alíquota IPI | Valor IPI | PIS | COFINS`

- `Valor Unitário`, `Base ICMS`, `Valor ICMS`, `Valor IPI`, `PIS` e `COFINS` vêm diretamente
  do XML (`vUnCom`, `vBC`, `vICMS`, `vIPI`, `vPIS`, `vCOFINS`).
- `Alíquota ICMS` e `Alíquota IPI` são `pICMS / 100` e `pIPI / 100`, exibidas como percentual.
- Quando o XML não informa um tributo, a célula fica **em branco** — nenhum valor é inventado.

## Estrutura

```
nf_extractor/
  nf_extractor/
    __init__.py
    parser.py     # XML -> entidades normalizadas
    db.py         # SQLite (notas e favoritos)
    exporter.py   # XLSX multi-abas
    app.py        # FastAPI
  static/         # interface web
  data/           # criado em execução (não versionar)
  requirements.txt
```

## Rodando na nuvem (abrir por um link)

O GitHub Pages **não serve** aplicações Python com backend. Para ter uma URL pública, use um dos abaixo:

### Render (mais simples — blueprint pronto)

1. Suba este repositório para o GitHub.
2. Entre em <https://render.com> com sua conta GitHub.
3. **New → Blueprint** → selecione o repositório. O arquivo `render.yaml` já configura tudo.
4. Deploy → copie a URL gerada (ex.: `https://extrator-nfe-xlsx.onrender.com`).

### Hugging Face Spaces

1. Crie um Space novo em <https://huggingface.co/spaces>, com **Docker**.
2. Envie os arquivos deste repositório para o Space.
3. A URL do Space é o link da aplicação.

### GitHub Codespaces

1. No repositório: **Code → Codespaces → Create codespace**.
2. No terminal do Codespace: `pip install -r requirements.txt` e
   `python -m uvicorn nf_extractor.app:app --host 0.0.0.0 --port 8000`.
3. O GitHub libera uma URL encaminhada para a porta 8000.

Em ambientes na nuvem, o botão **Abrir no Excel** vira download (não há Excel no servidor) e a
opção **Importar pasta** não se aplica — use **arrastar arquivos** ou **Selecionar XMLs**.

## Licença

MIT — veja `LICENSE`.
