"""Testes automáticos do extrator (usa apenas a biblioteca padrão + dependências do projeto).

Execução:
    python testar.py
"""

from __future__ import annotations

import glob
import os
import tempfile
import unittest

import openpyxl

from nf_extractor import exporter, parser

XML_TESTE = r"C:\Users\Administrador\Desktop\Xmls Teste"
REFERENCIA = r"C:\Users\Administrador\Desktop\PRÊ-VENDA\35261210465270000121550010000455771397637693-NFe.xlsx"
CHAVE_45577 = "35261210465270000121550010000455771397637693"

XML_SINTETICO = """<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe><infNFe Id="NFe35260000000000000001550010000000010000000001" versao="4.00">
    <ide><cUF>35</cUF><mod>55</mod><serie>1</serie><nNF>1</nNF><dhEmi>2026-01-01T10:00:00-03:00</dhEmi></ide>
    <emit><CNPJ>00000000000191</CNPJ><xNome>EMPRESA TESTE LTDA</xNome></emit>
    <dest><CPF>12345678909</CPF><xNome>CLIENTE TESTE</xNome></dest>
    <det nItem="1"><prod>
      <cProd>COD-1</cProd><xProd>PRODUTO TESTE</xProd><NCM>70109021</NCM><CFOP>3102</CFOP>
      <uCom>PC</uCom><qCom>10.0000</qCom><vUnCom>2.5000000000</vUnCom><vProd>25.00</vProd>
    </prod><imposto>
      <ICMS><ICMS00><orig>1</orig><CST>00</CST><modBC>3</modBC><vBC>30.00</vBC><pICMS>18.0000</pICMS><vICMS>5.40</vICMS></ICMS00></ICMS>
      <IPI><cEnq>999</cEnq><IPITrib><CST>00</CST><vBC>25.00</vBC><pIPI>9.7500</pIPI><vIPI>2.44</vIPI></IPITrib></IPI>
      <II><vBC>25.00</vBC><vII>1.50</vII></II>
      <PIS><PISAliq><CST>01</CST><vBC>25.00</vBC><pPIS>2.1000</pPIS><vPIS>0.53</vPIS></PISAliq></PIS>
      <COFINS><COFINSAliq><CST>01</CST><vBC>25.00</vBC><pCOFINS>9.6500</pCOFINS><vCOFINS>2.41</vCOFINS></COFINSAliq></COFINS>
    </imposto></det>
    <total><ICMSTot><vBC>30.00</vBC><vICMS>5.40</vICMS><vProd>25.00</vProd><vII>1.50</vII>
      <vIPI>2.44</vIPI><vPIS>0.53</vPIS><vCOFINS>2.41</vCOFINS><vNF>37.28</vNF></ICMSTot></total>
  </infNFe></NFe>
</nfeProc>"""

XML_SEM_TRIBUTOS = """<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe"><infNFe Id="NFe35260000000000000001550010000000020000000002" versao="4.00">
  <ide><nNF>2</nNF></ide>
  <det nItem="1"><prod><cProd>A</cProd><xProd>SEM IMPOSTO</xProd><qCom>1</qCom><vUnCom>10</vUnCom><vProd>10</vProd></prod>
    <imposto><ICMS><ICMSSN102><orig>2</orig><CSOSN>102</CSOSN></ICMSSN102></ICMS></imposto></det>
  <total><ICMSTot><vProd>10</vProd><vNF>10</vNF></ICMSTot></total>
</infNFe></NFe>"""


def _temp_xml(content: str) -> str:
    fd, path = tempfile.mkstemp(suffix=".xml")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(content)
    return path


class TestParser(unittest.TestCase):
    def test_campos_e_aliquotas(self):
        path = _temp_xml(XML_SINTETICO)
        try:
            d = parser.parse_xml(path)
        finally:
            os.remove(path)
        it = d["items"][0]
        self.assertEqual(d["note"]["numero"], "1")
        self.assertEqual(it["codigo"], "COD-1")
        self.assertEqual(it["valor_unitario"], 2.5)
        self.assertEqual(it["base_icms"], 30.0)
        self.assertAlmostEqual(it["aliq_icms"], 0.18)
        self.assertAlmostEqual(it["aliq_ipi"], 0.0975)
        self.assertEqual(it["valor_ipi"], 2.44)
        self.assertEqual(it["valor_pis"], 0.53)
        self.assertEqual(it["valor_cofins"], 2.41)
        self.assertTrue(all(v["situacao"] == "OK" for v in d["validation"]))

    def test_sem_tributos_fica_em_branco(self):
        path = _temp_xml(XML_SEM_TRIBUTOS)
        try:
            d = parser.parse_xml(path)
        finally:
            os.remove(path)
        it = d["items"][0]
        self.assertIsNone(it["valor_ipi"])
        self.assertIsNone(it["aliq_ipi"])
        self.assertIsNone(it["valor_icms"])
        self.assertEqual(it["cst_icms"], "102")

    def test_achatamento_completo(self):
        path = _temp_xml(XML_SINTETICO)
        try:
            d = parser.parse_xml(path)
        finally:
            os.remove(path)
        paths = [row["xpath"] for row in d["complete"]]
        self.assertTrue(any(p.endswith("/det/prod/cProd") for p in paths))
        self.assertTrue(any("pICMS" in p for p in paths))


class TestExportacao(unittest.TestCase):
    def test_formatos_e_valores_referencia(self):
        if not os.path.isfile(REFERENCIA) or not os.path.isdir(XML_TESTE):
            self.skipTest("Arquivos de referência não disponíveis")
        alvo = os.path.join(XML_TESTE, CHAVE_45577 + "-NFe.xml")
        if not os.path.isfile(alvo):
            self.skipTest("XML de referência não disponível")
        d = parser.parse_xml(alvo)
        fd, out = tempfile.mkstemp(suffix=".xlsx")
        os.close(fd)
        try:
            exporter.export_xlsx([d], [], out)
            ref = openpyxl.load_workbook(REFERENCIA, data_only=True)["NF-e"]
            gerado = openpyxl.load_workbook(out, data_only=True)["NF-e"]
            self.assertEqual((ref.max_row, ref.max_column), (gerado.max_row, gerado.max_column))
            for r in range(1, ref.max_row + 1):
                for c in range(1, 11):
                    self.assertEqual(ref.cell(r, c).value, gerado.cell(r, c).value,
                                     f"célula ({r},{c})")
            self.assertEqual(ref.cell(2, 3).number_format, gerado.cell(2, 3).number_format)
            self.assertEqual(ref.cell(2, 5).number_format, gerado.cell(2, 5).number_format)
            self.assertEqual(ref.cell(2, 7).number_format, gerado.cell(2, 7).number_format)
        finally:
            os.remove(out)


class TestXmlsReais(unittest.TestCase):
    def test_importa_todos(self):
        if not os.path.isdir(XML_TESTE):
            self.skipTest("Pasta de XMLs de teste não disponível")
        arquivos = sorted(glob.glob(os.path.join(XML_TESTE, "*.xml")))
        self.assertTrue(arquivos)
        erros = []
        for arquivo in arquivos:
            try:
                d = parser.parse_xml(arquivo)
                self.assertTrue(d["note"]["chave"])
                self.assertTrue(d["items"])
            except Exception as exc:  # noqa: BLE001
                erros.append(f"{os.path.basename(arquivo)}: {exc}")
        self.assertEqual(erros, [], "\n".join(erros))


if __name__ == "__main__":
    unittest.main(verbosity=2)
