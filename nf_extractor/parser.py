"""Leitura e normalização de XMLs de NF-e / NFC-e.

O parser é namespace-agnóstico (remove os namespaces antes de navegar), aceita
nfeProc, NFe solto, procEventoNFe e arquivos com estruturas parciais. Todos os
valores são extraídos: campos normalizados, detalhamento de impostos e um
achatamento completo de todas as tags para a aba "Completo".
"""

from __future__ import annotations

import os
import re
from collections import Counter
from typing import Any

from lxml import etree

NUM_RE = re.compile(r"^[+-]?\d+(?:\.\d+)?$")


def _strip_namespaces(root: etree._Element) -> etree._Element:
    for el in root.iter():
        if isinstance(el.tag, str):
            el.tag = etree.QName(el).localname
    etree.cleanup_namespaces(root)
    return root


def dec(value: Any) -> float | None:
    """Converte texto numérico para float; retorna None quando vazio/inválido."""
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    raw = str(value).strip()
    if not raw:
        return None
    if "," in raw and "." not in raw:
        raw = raw.replace(",", ".")
    if not NUM_RE.match(raw):
        return None
    try:
        return float(raw)
    except ValueError:
        return None


def auto(value: str | None) -> Any:
    """Mantém números como float e textos como string."""
    if value is None:
        return ""
    n = dec(value)
    return n if n is not None else value


def txt(element: etree._Element | None, path: str, default: str = "") -> str:
    if element is None:
        return default
    found = element.find(path)
    if found is None or found.text is None:
        return default
    return found.text.strip()


def num(element: etree._Element | None, path: str) -> float | None:
    return dec(txt(element, path))


def flatten_leaves(element: etree._Element | None, prefix: str = "", numeric: bool = False) -> dict:
    """Achata um elemento em {caminho.ate.a.folha: valor}."""
    out: dict[str, Any] = {}
    if element is None:
        return out

    def walk(node: etree._Element, base: str) -> None:
        counts = Counter(child.tag for child in node if isinstance(child.tag, str))
        seen: Counter = Counter()
        for child in node:
            if not isinstance(child.tag, str):
                continue
            tag = child.tag
            seen[tag] += 1
            name = f"{tag}[{seen[tag]}]" if counts[tag] > 1 else tag
            path = f"{base}.{name}" if base else name
            children = [c for c in child if isinstance(c.tag, str)]
            if children:
                walk(child, path)
            else:
                out[path] = auto((child.text or "").strip()) if numeric else (child.text or "").strip()
            for key, val in child.attrib.items():
                out[f"{path}.@{key}"] = val

    walk(element, prefix)
    return out


def flatten_complete(element: etree._Element | None, base: str = "infNFe") -> list[dict]:
    """Lista todas as folhas com xpath, valor e atributos (inclusive não mapeadas)."""
    out: list[dict] = []
    if element is None:
        return out

    def walk(node: etree._Element, path: str) -> None:
        counts = Counter(child.tag for child in node if isinstance(child.tag, str))
        seen: Counter = Counter()
        for child in node:
            if not isinstance(child.tag, str):
                continue
            seen[child.tag] += 1
            name = f"{child.tag}[{seen[child.tag]}]" if counts[child.tag] > 1 else child.tag
            child_path = f"{path}/{name}"
            children = [c for c in child if isinstance(c.tag, str)]
            if children:
                walk(child, child_path)
            else:
                attrs = " ".join(f"{k}={v}" for k, v in child.attrib.items())
                out.append({"xpath": child_path, "valor": (child.text or "").strip(), "atributos": attrs})
            for key, val in child.attrib.items():
                out.append({"xpath": f"{child_path}/@{key}", "valor": val, "atributos": ""})

    walk(element, base)
    return out


def _tax_group(imposto: etree._Element | None, group: str) -> etree._Element | None:
    if imposto is None:
        return None
    return imposto.find(group)


def _first_tax_detail(group: etree._Element | None, prefixes: tuple[str, ...]) -> etree._Element | None:
    if group is None:
        return None
    for child in group:
        if isinstance(child.tag, str) and child.tag.startswith(prefixes):
            return child
    return None


def parse_xml(path: str) -> dict:
    """Converte um arquivo XML em dicionário de entidades normalizadas."""
    tree = etree.parse(path)
    root = _strip_namespaces(tree.getroot())
    kind = root.tag

    inf = root.find("NFe/infNFe")
    prot = root.find("protNFe/infProt")
    if inf is None:
        inf = root.find("infNFe")
    if inf is None:
        inf = root.find(".//infNFe")
    if inf is None:
        inf = root  # procEventoNFe e outros: ainda assim achatamos tudo

    filename = os.path.basename(path)
    chave = (inf.get("Id") or "").removeprefix("NFe")
    if not chave:
        chave = txt(prot, "chNFe") or os.path.splitext(filename)[0].split("-")[0]

    ide = inf.find("ide")
    emit = inf.find("emit")
    dest = inf.find("dest")
    total = inf.find("total")
    totals = flatten_leaves(total, "", numeric=True)
    totals.update(flatten_leaves(total.find("ISSQNTot") if total is not None else None, "", numeric=True))
    totals.update(flatten_leaves(total.find("IBSCBSTot") if total is not None else None, "", numeric=True))
    totals.update(flatten_leaves(total.find("retTrib") if total is not None else None, "", numeric=True))

    note = {
        "chave": chave,
        "arquivo": filename,
        "tipo": kind,
        "versao": root.get("versao") or inf.get("versao") or "",
        "numero": txt(ide, "nNF"),
        "serie": txt(ide, "serie"),
        "modelo": txt(ide, "mod"),
        "natureza_operacao": txt(ide, "natOp"),
        "data_emissao": txt(ide, "dhEmi") or txt(ide, "dEmi"),
        "data_saida": txt(ide, "dhSaiEnt") or txt(ide, "dSaiEnt"),
        "tipo_operacao": txt(ide, "tpNF"),
        "ambiente": txt(ide, "tpAmb"),
        "emitente": txt(emit, "xNome"),
        "cnpj_emitente": txt(emit, "CNPJ") or txt(emit, "CPF"),
        "destinatario": txt(dest, "xNome"),
        "cnpj_destinatario": txt(dest, "CNPJ") or txt(dest, "CPF") or txt(dest, "idEstrangeiro"),
        "valor_total": dec(totals.get("ICMSTot.vNF")),
        "valor_produtos": dec(totals.get("ICMSTot.vProd")),
        "protocolo": txt(prot, "nProt"),
        "status_protocolo": txt(prot, "cStat"),
        "motivo_protocolo": txt(prot, "xMotivo"),
        "data_protocolo": txt(prot, "dhRecbto"),
    }

    items: list[dict] = []
    taxes: list[dict] = []
    for det in inf.findall("det"):
        prod = det.find("prod")
        imposto = det.find("imposto")
        item_no = det.get("nItem") or str(len(items) + 1)

        item = {
            "numero_item": dec(item_no),
            "codigo": txt(prod, "cProd"),
            "descricao": txt(prod, "xProd"),
            "ncm": txt(prod, "NCM"),
            "cest": txt(prod, "CEST"),
            "cfop": txt(prod, "CFOP"),
            "unidade": txt(prod, "uCom"),
            "quantidade": num(prod, "qCom"),
            "valor_unitario": num(prod, "vUnCom"),
            "valor_total": num(prod, "vProd"),
            "valor_desconto": num(prod, "vDesc"),
            "valor_outro": num(prod, "vOutro"),
            "valor_frete": num(prod, "vFrete"),
            "valor_seguro": num(prod, "vSeg"),
            "unidade_tributaria": txt(prod, "uTrib"),
            "quantidade_tributaria": num(prod, "qTrib"),
            "valor_unitario_tributario": num(prod, "vUnTrib"),
            "indicador_total": txt(prod, "indTot"),
            "ean": txt(prod, "cEAN"),
            "pedido": txt(prod, "xPed"),
            "item_pedido": txt(prod, "nItemPed"),
        }

        icms_group = _tax_group(imposto, "ICMS")
        icms = _first_tax_detail(icms_group, ("ICMS",))
        ipi_group = _tax_group(imposto, "IPI")
        ipi = _first_tax_detail(ipi_group, ("IPI",))
        ii = _tax_group(imposto, "II")
        pis_group = _tax_group(imposto, "PIS")
        pis = _first_tax_detail(pis_group, ("PIS",))
        cofins_group = _tax_group(imposto, "COFINS")
        cofins = _first_tax_detail(cofins_group, ("COFINS",))

        item.update({
            "cst_icms": txt(icms, "CST") or txt(icms, "CSOSN"),
            "mod_bc_icms": txt(icms, "modBC"),
            "base_icms": num(icms, "vBC"),
            "aliq_icms": (num(icms, "pICMS") / 100) if num(icms, "pICMS") is not None else None,
            "valor_icms": num(icms, "vICMS"),
            "base_ipi": num(ipi, "vBC"),
            "cst_ipi": txt(ipi, "CST"),
            "aliq_ipi": (num(ipi, "pIPI") / 100) if num(ipi, "pIPI") is not None else None,
            "valor_ipi": num(ipi, "vIPI"),
            "base_ii": num(ii, "vBC"),
            "valor_ii": num(ii, "vII"),
            "despesas_aduaneiras": num(ii, "vDespAdu"),
            "base_pis": num(pis, "vBC"),
            "cst_pis": txt(pis, "CST"),
            "aliq_pis": (num(pis, "pPIS") / 100) if num(pis, "pPIS") is not None else None,
            "valor_pis": num(pis, "vPIS"),
            "base_cofins": num(cofins, "vBC"),
            "cst_cofins": txt(cofins, "CST"),
            "aliq_cofins": (num(cofins, "pCOFINS") / 100) if num(cofins, "pCOFINS") is not None else None,
            "valor_cofins": num(cofins, "vCOFINS"),
        })
        items.append(item)

        tax_row: dict[str, Any] = {"numero_item": dec(item_no), "codigo": item["codigo"]}
        for child in imposto if imposto is not None else []:
            if isinstance(child.tag, str):
                tax_row.update(flatten_leaves(child, child.tag, numeric=True))
        taxes.append(tax_row)

    parties: list[dict] = []
    for tag, label in (("emit", "Emitente"), ("dest", "Destinatário"),
                       ("retirada", "Retirada"), ("entrega", "Entrega")):
        el = inf.find(tag)
        if el is not None:
            parties.append({"tipo": label, **flatten_leaves(el, "")})

    transp = inf.find("transp")
    transporta = transp.find("transporta") if transp is not None else None
    if transporta is not None:
        parties.append({"tipo": "Transportadora", **flatten_leaves(transporta, "")})

    invoices: list[dict] = []
    cobr = inf.find("cobr")
    if cobr is not None:
        fat = flatten_leaves(cobr.find("fat"), "", numeric=True)
        if fat:
            fat["tipo"] = "Fatura"
            invoices.append(fat)
        for dup in cobr.findall("dup"):
            invoices.append({"tipo": "Duplicata", **flatten_leaves(dup, "", numeric=True)})

    payments = [flatten_leaves(p, "", numeric=True) for p in inf.findall("pag")]

    volumes = []
    if transp is not None:
        for vol in transp.findall("vol"):
            volumes.append(flatten_leaves(vol, "", numeric=True))

    observations: list[dict] = []
    inf_adic = inf.find("infAdic")
    if inf_adic is not None:
        observations.append({"tipo": "Observações", **flatten_leaves(inf_adic, "")})
    for proc_ref in inf.findall("procRef"):
        observations.append({"tipo": "Processo referenciado", **flatten_leaves(proc_ref, "")})
    if prot is not None:
        observations.append({"tipo": "Protocolo", **flatten_leaves(prot, "")})

    complete = flatten_complete(inf)
    for extra_tag in ("protNFe", "procEventoNFe"):
        extra = root.find(extra_tag)
        if extra is not None:
            complete.extend(flatten_complete(extra, extra_tag))

    validation = _validate(items, totals)

    return {
        "note": note,
        "items": items,
        "taxes": taxes,
        "parties": parties,
        "invoices": invoices,
        "payments": payments,
        "volumes": volumes,
        "observations": observations,
        "totals": totals,
        "complete": complete,
        "validation": validation,
    }


def _validate(items: list[dict], totals: dict) -> list[dict]:
    """Compara somas dos itens com os totais declarados no XML."""
    def total_sum(key: str) -> float:
        return round(sum(it.get(key) or 0 for it in items), 2)

    checks = [
        ("Valor dos produtos", "vProd", "ICMSTot.vProd", total_sum("valor_total")),
        ("Valor ICMS", "vICMS", "ICMSTot.vICMS", total_sum("valor_icms")),
        ("Valor IPI", "vIPI", "ICMSTot.vIPI", total_sum("valor_ipi")),
        ("Valor PIS", "vPIS", "ICMSTot.vPIS", total_sum("valor_pis")),
        ("Valor COFINS", "vCOFINS", "ICMSTot.vCOFINS", total_sum("valor_cofins")),
        ("Valor II", "vII", "ICMSTot.vII", total_sum("valor_ii")),
    ]
    results = []
    for label, _, total_key, computed in checks:
        declared = totals.get(total_key)
        if not isinstance(declared, (int, float)):
            continue
        diff = round(computed - float(declared), 2)
        results.append({"conceito": label, "calculado": computed,
                        "declarado": float(declared), "diferenca": diff,
                        "situacao": "OK" if abs(diff) <= 0.02 else "DIVERGE"})

    v_nf = totals.get("ICMSTot.vNF")
    if isinstance(v_nf, (int, float)):
        base = total_sum("valor_total") - total_sum("valor_desconto") + total_sum("valor_frete")
        base += total_sum("valor_seguro") + total_sum("valor_outro") + total_sum("valor_ii")
        base += total_sum("valor_ipi") + total_sum("valor_icms") + total_sum("valor_pis")
        base += total_sum("valor_cofins")
        base = round(base, 2)
        diff = round(base - float(v_nf), 2)
        results.append({"conceito": "Total da nota", "calculado": base,
                        "declarado": float(v_nf), "diferenca": diff,
                        "situacao": "OK" if abs(diff) <= 0.02 else "DIVERGE"})
    return results
