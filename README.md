# Extrator de XML de NF-e — versão web

## Link para usar

**https://urielvoid.github.io/extrator-nfe-xlsx/**

Arraste um XML de NF-e/NFC-e, confira os dados organizados em abas, marque com ★ as colunas
que mais usa e baixe o XLSX. **Não precisa instalar nada** e nenhum dado é enviado para um
servidor — tudo acontece no navegador.

## Como usar

1. Abra o link acima.
2. Arraste o(s) XML(s) para a área tracejada (ou clique para selecionar).
3. Clique na nota na lista à esquerda.
4. Navegue pelas abas: **NF-e**, Itens, Impostos, Notas, Partes, Faturas, Pagamentos,
   Volumes, Observações, Totais, Validação, **Completo** (todas as tags) e **Favoritos**.
5. Clique no **nome de uma coluna** para copiar todos os valores dela e colar direto no Excel.
   As alíquotas vão como `18,00%` e os valores monetários como `3.289,48` (sem `R$`).
6. Clique na **★** de uma coluna para favoritá-la (salvo no seu navegador).
7. Para copiar um intervalo como no Excel: clique numa célula, arraste ou use **Shift+clique**
   para ampliar a seleção e pressione **Ctrl+C**. As células vão separadas por tabulação
   (mantêm alíquotas em `%` e valores sem `R$`). **Esc** limpa a seleção.
8. Clique em **Baixar XLSX**.

## Formato da planilha

A aba `NF-e` mantém o layout de referência, com valores monetários em `"R$" #,##0.00`
e alíquotas em `0.00%`:

`Código Produto | Descrição | Valor Unitário | Base ICMS | Alíquota ICMS | Valor ICMS | Alíquota IPI | Valor IPI | PIS | COFINS`

## Publicação

O site é hospedado pelo **GitHub Pages**, servindo a pasta `docs/` do branch `main`.
Para atualizar, edite `docs/index.html` e faça push.

## Licença

MIT — veja `LICENSE`.
