"""Geração de XLSX multi-abas com formatação de moeda e alíquotas."""

from __future__ import annotations

import os
import re
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

CURRENCY = '"R$" #,##0.00'
PERCENT = "0.00%"
QUANTITY = "#,##0.0000"
INTEGER = "0"

HEADER_FILL = PatternFill("solid", fgColor="1F4E78")
HEADER_FONT = Font(bold=True, color="FFFFFF", size=10)
TITLE_FONT = Font(bold=True, size=12, color="1F4E78")
THIN = Side(style="thin", color="D9D9D9")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

# Colunas da planilha de referência (mesma ordem e formatação)
NFE_FIELDS: list[tuple[str, str, str | None]] = [
    ("codigo", "Código Produto", None),
    ("descricao", "Descrição", None),
    ("valor_unitario", "Valor Unitário", CURRENCY),
    ("base_icms", "Base ICMS", CURRENCY),
    ("aliq_icms", "Alíquota ICMS", PERCENT),
    ("valor_icms", "Valor ICMS", CURRENCY),
    ("aliq_ipi", "Alíquota IPI", PERCENT),
    ("valor_ipi", "Valor IPI", CURRENCY),
    ("valor_pis", "PIS", CURRENCY),
    ("valor_cofins", "COFINS", CURRENCY),
]

ITEM_FIELDS: dict[str, tuple[str, str | None]] = {
    "numero_item": ("Item", INTEGER),
    "codigo": ("Código Produto", None),
    "descricao": ("Descrição", None),
    "ncm": ("NCM", None),
    "cest": ("CEST", None),
    "cfop": ("CFOP", None),
    "cst_icms": ("CST/CSOSN ICMS", None),
    "unidade": ("Unidade", None),
    "quantidade": ("Quantidade", QUANTITY),
    "valor_unitario": ("Valor Unitário", CURRENCY),
    "valor_total": ("Valor Total", CURRENCY),
    "valor_desconto": ("Desconto", CURRENCY),
    "valor_outro": ("Outras Despesas", CURRENCY),
    "valor_frete": ("Frete", CURRENCY),
    "valor_seguro": ("Seguro", CURRENCY),
    "base_icms": ("Base ICMS", CURRENCY),
    "aliq_icms": ("Alíquota ICMS", PERCENT),
    "valor_icms": ("Valor ICMS", CURRENCY),
    "base_ipi": ("Base IPI", CURRENCY),
    "cst_ipi": ("CST IPI", None),
    "aliq_ipi": ("Alíquota IPI", PERCENT),
    "valor_ipi": ("Valor IPI", CURRENCY),
    "base_ii": ("Base II", CURRENCY),
    "valor_ii": ("Valor II", CURRENCY),
    "despesas_aduaneiras": ("Despesas Aduaneiras", CURRENCY),
    "base_pis": ("Base PIS", CURRENCY),
    "cst_pis": ("CST PIS", None),
    "aliq_pis": ("Alíquota PIS", PERCENT),
    "valor_pis": ("PIS", CURRENCY),
    "base_cofins": ("Base COFINS", CURRENCY),
    "cst_cofins": ("CST COFINS", None),
    "aliq_cofins": ("Alíquota COFINS", PERCENT),
    "valor_cofins": ("COFINS", CURRENCY),
    "unidade_tributaria": ("Unidade Tributária", None),
    "quantidade_tributaria": ("Quantidade Tributária", QUANTITY),
    "valor_unitario_tributario": ("Valor Unit. Tributário", CURRENCY),
    "ean": ("EAN", None),
    "pedido": ("Pedido", None),
    "item_pedido": ("Item Pedido", None),
}

NOTE_FIELDS: list[tuple[str, str, str | None]] = [
    ("chave", "Chave NF-e", None),
    ("numero", "Número", None),
    ("serie", "Série", None),
    ("modelo", "Modelo", None),
    ("natureza_operacao", "Natureza da Operação", None),
    ("data_emissao", "Data de Emissão", None),
    ("tipo_operacao", "Tipo de Operação", None),
    ("emitente", "Emitente", None),
    ("cnpj_emitente", "CNPJ Emitente", None),
    ("destinatario", "Destinatário", None),
    ("cnpj_destinatario", "CNPJ/ID Destinatário", None),
    ("valor_produtos", "Valor dos Produtos", CURRENCY),
    ("valor_total", "Valor Total da Nota", CURRENCY),
    ("protocolo", "Protocolo", None),
    ("situacao", "Situação", None),
    ("arquivo", "Arquivo", None),
]


def _guess_format(key: str) -> str | None:
    low = key.lower()
    if any(term in low for term in ("aliq", "p_icms", "p_ipi", "p_pis", "p_cofins", "pib", "pcbs", "aliquota")):
        return PERCENT
    if any(term in low for term in ("valor", "vbc", "vicms", "vipi", "vpis", "vcofins", "vii",
                                   "vprod", "vnf", "voutro", "vdesc", "vfrete", "vseg", "vst", "vfcp")):
        return CURRENCY
    if "quantidade" in low or re.fullmatch(r"q\w*", low):
        return QUANTITY
    return None


def _pretty(key: str) -> str:
    if key in ITEM_FIELDS:
        return ITEM_FIELDS[key][0]
    return key.replace("_", " ").replace(".", " / ").strip().title()


def _write_table(ws, headers: list[str], rows: list[list[Any]], formats: list[str | None] | None = None,
                 widths: list[int] | None = None) -> None:
    ws.append(headers)
    for col, cell in enumerate(ws[1], 1):
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = BORDER
    ws.row_dimensions[1].height = 30

    for row in rows:
        ws.append(["" if v is None else v for v in row])

    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.border = BORDER
            cell.alignment = Alignment(vertical="top")

    if formats:
        for idx, fmt in enumerate(formats, 1):
            if not fmt:
                continue
            for row in ws.iter_rows(min_row=2, min_col=idx, max_col=idx):
                for cell in row:
                    if isinstance(cell.value, (int, float)):
                        cell.number_format = fmt
                        cell.alignment = Alignment(horizontal="right", vertical="top")

    for idx, header in enumerate(headers, 1):
        longest = max([len(str(header))] + [len(str(r[idx - 1])) for r in rows[:200]] or [10])
        width = min(max(longest + 2, 12), 60)
        ws.column_dimensions[get_column_letter(idx)].width = width

    ws.freeze_panes = "A2"
    if rows:
        ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{len(rows) + 1}"


def _generic_sheet(wb: Workbook, title: str, rows: list[dict], chave: str | None = None) -> None:
    ws = wb.create_sheet(title)
    keys: list[str] = []
    for row in rows:
        for k in row:
            if k not in keys:
                keys.append(k)
    if chave is not None:
        keys = ["chave_nfe"] + [k for k in keys if k != "chave_nfe"]
    headers = [_pretty(k) for k in keys]
    formats = [_guess_format(k) for k in keys]
    data = []
    for row in rows:
        values = []
        for k in keys:
            if k == "chave_nfe":
                values.append(chave)
            else:
                values.append(row.get(k))
        data.append(values)
    _write_table(ws, headers, data, formats)


def export_xlsx(payloads: list[dict], favorites: list[dict], path: str) -> str:
    """Gera XLSX. Com uma nota, a aba 'NF-e' replica exatamente a planilha de referência."""
    wb = Workbook()
    main = wb.active
    main.title = "NF-e"
    multi = len(payloads) > 1

    headers = (["Chave NF-e"] if multi else []) + [label for _, label, _ in NFE_FIELDS]
    formats = ([None] if multi else []) + [fmt for _, _, fmt in NFE_FIELDS]
    rows = []
    for payload in payloads:
        for item in payload["items"]:
            values = [item.get(key) for key, _, _ in NFE_FIELDS]
            rows.append(([payload["note"]["chave"]] if multi else []) + values)
    _write_table(main, headers, rows, formats)

    notes = []
    validations = []
    all_items: list[dict] = []
    all_taxes: list[dict] = []
    all_parties: list[dict] = []
    all_invoices: list[dict] = []
    all_payments: list[dict] = []
    all_volumes: list[dict] = []
    all_observations: list[dict] = []
    all_totals: list[dict] = []
    all_complete: list[dict] = []

    for payload in payloads:
        note = dict(payload["note"])
        note["situacao"] = "OK" if all(v["situacao"] == "OK" for v in payload["validation"]) else "DIVERGE"
        notes.append(note)
        sources = dict(payload)
        sources["totals"] = [{"campo": k, "valor": v} for k, v in payload["totals"].items()]
        for key, group in (
            ("items", all_items), ("taxes", all_taxes), ("parties", all_parties),
            ("invoices", all_invoices), ("payments", all_payments), ("volumes", all_volumes),
            ("observations", all_observations), ("totals", all_totals), ("complete", all_complete),
        ):
            for row in sources[key]:
                enriched = dict(row)
                enriched["chave_nfe"] = payload["note"]["chave"]
                group.append(enriched)
        for row in payload["validation"]:
            enriched = dict(row)
            enriched["chave_nfe"] = payload["note"]["chave"]
            validations.append(enriched)

    _write_table(wb.create_sheet("Notas"),
                 [label for _, label, _ in NOTE_FIELDS],
                 [[n.get(key) for key, _, _ in NOTE_FIELDS] for n in notes],
                 [fmt for _, _, fmt in NOTE_FIELDS])

    _write_table(wb.create_sheet("Itens"),
                 ["Chave NF-e"] + [label for label, _ in ITEM_FIELDS.values()],
                 [[r.get("chave_nfe")] + [r.get(key) for key in ITEM_FIELDS] for r in all_items],
                 [None] + [fmt for _, fmt in ITEM_FIELDS.values()])

    _generic_sheet(wb, "Impostos", all_taxes)
    _generic_sheet(wb, "Partes", all_parties)
    _generic_sheet(wb, "Faturas", all_invoices)
    _generic_sheet(wb, "Pagamentos", all_payments)
    _generic_sheet(wb, "Volumes", all_volumes)
    _generic_sheet(wb, "Observações", all_observations)
    _generic_sheet(wb, "Totais", all_totals)
    _generic_sheet(wb, "Completo", all_complete)

    ws_val = wb.create_sheet("Validação")
    headers_val = ["Chave NF-e", "Conceito", "Calculado", "Declarado", "Diferença", "Situação"]
    _write_table(ws_val, headers_val,
                 [[v.get("chave_nfe"), v.get("conceito"), v.get("calculado"),
                   v.get("declarado"), v.get("diferenca"), v.get("situacao")] for v in validations],
                 [None, None, CURRENCY, CURRENCY, CURRENCY, None])
    for row in ws_val.iter_rows(min_row=2, min_col=6, max_col=6):
        for cell in row:
            if cell.value == "DIVERGE":
                cell.fill = PatternFill("solid", fgColor="FFC7CE")
            elif cell.value == "OK":
                cell.fill = PatternFill("solid", fgColor="C6EFCE")

    # Aba de favoritos (colunas escolhidas pelo usuário)
    ws_fav = wb.create_sheet("Favoritos")
    selected = [f["field"] for f in favorites if f.get("sheet") in ("NF-e", "Itens")]
    selected = [f for f in dict.fromkeys(selected) if f in ITEM_FIELDS]
    if selected:
        fav_headers = ["Chave NF-e"] + [ITEM_FIELDS[f][0] for f in selected]
        fav_rows = [[r.get("chave_nfe")] + [r.get(f) for f in selected] for r in all_items]
        fav_formats = [None] + [ITEM_FIELDS[f][1] for f in selected]
    else:
        fav_headers = ["Favoritos"]
        fav_rows = [["Marque a estrela em uma coluna na prévia para incluí-la aqui."]]
        fav_formats = [None]
    _write_table(ws_fav, fav_headers, fav_rows, fav_formats)

    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    wb.save(path)
    return path


def safe_filename(chave: str) -> str:
    return re.sub(r"[^A-Za-z0-9_-]", "", chave)[:60] + "-NFe.xlsx"
