# Extrator de XML de NF-e — versão web

## Link para usar

**https://urielvoid.github.io/extrator-nfe-xlsx/**

Tudo acontece no navegador: nenhum XML é enviado para servidor, não há login e não é preciso
instalar nada. As notas e as preferências ficam salvas no próprio navegador (IndexedDB e
`localStorage`).

## Como usar

1. Abra o link e clique em **Importar XML** ou arraste arquivos XML para qualquer lugar da página.
2. Clique na nota na barra lateral — a visualização inicial é a aba **Favoritos**.
3. Navegue pelas abas: **Favoritos**, Dados da NF-e, Produtos, ICMS, IPI, PIS e COFINS,
   Imposto de Importação, Emitente e Destinatário, Financeiro, Transporte, Totais,
   Informações adicionais, Validação e XML completo.
4. Clique no **nome da coluna** para copiar seus valores; clique e arraste nas células (ou
   use **Shift+clique**) e pressione **Ctrl+C** para copiar um intervalo. **Esc** limpa a seleção.
5. Clique na **★** de qualquer coluna para favoritá-la. Na aba Favoritos é possível remover
   colunas, reordenar com as setas **‹ ›** no cabeçalho (ou arrastando o cabeçalho) e
   restaurar o padrão. Ao arrastar, uma linha dourada mostra exatamente onde a coluna será
   encaixada (antes ou depois do cabeçalho apontado) — a tela de importação de XML não aparece.
6. Para esconder colunas, clique no **👁** de um cabeçalho ou em **Ocultar colunas** na barra
   de ferramentas. A escolha vale para **todas as abas**, favoritos e exportações, e fica salva
   no navegador. Use **Mostrar todas** no painel para restaurar.

## Favoritos

Para usuários novos, a ordem padrão é: Código Produto, Descrição, Valor Unitário, Base ICMS,
Alíquota ICMS, Valor ICMS, Alíquota IPI, Valor IPI, PIS e COFINS. Cada usuário pode alterar
livremente a seleção e a ordem; tudo é salvo localmente. Se todos os favoritos forem removidos,
essa escolha é respeitada.

Campos de produtos e impostos aparecem por item, mantendo o relacionamento correto. Campos
gerais da nota podem ser repetidos nas linhas dos produtos. Parcelas, pagamentos e volumes
aparecem em grupos separados, sem associação arbitrária aos produtos.

## Formatação

- Na interface: moedas como `R$ 1.234,56`, alíquotas como `18,00%`.
- Ao copiar para o Excel: moedas sem `R$` (`3.289,48`) e alíquotas em percentual (`18,00%`).
- No XLSX: valores monetários e percentuais são números reais com formatação adequada;
  identificadores (GTIN, NCM, CNPJ, etc.) permanecem como texto, preservando zeros à esquerda.
- Campos ausentes no XML ficam em branco — não são preenchidos com zero automaticamente.

## Exportação

- **Baixar XLSX**: todos os dados, com abas reorganizadas conforme o aplicativo.
- **Baixar XLSX (todas as notas)**: todas as notas importadas.
- **Exportar favoritos**: somente as colunas favoritas, na ordem configurada.

## Gerenciamento das notas

Notas duplicadas (mesma chave de acesso) são informadas e a nota existente é preservada.
É possível excluir cada nota individualmente ou todas de uma vez, com confirmação. A exclusão
não apaga favoritos nem preferências.

## Publicação

Hospedado no **GitHub Pages**, servindo a pasta `docs/` do branch `main`.
Para atualizar, edite `docs/index.html`, `docs/style.css` ou `docs/app.js` e faça push.

## Licença

MIT — veja `LICENSE`.
