"""Aplicação web local para extrair dados de XMLs de NF-e para XLSX.

Execução:
    python -m uvicorn nf_extractor.app:app --host 127.0.0.1 --port 8000
"""

from __future__ import annotations

import glob
import os
import tempfile
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from . import db, exporter, parser

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATIC_DIR = os.path.join(PROJECT_ROOT, "static")
DATA_DIR = os.environ.get("NF_DATA_DIR", os.path.join(PROJECT_ROOT, "data"))
TEMP_DIR = os.environ.get("NF_TEMP_DIR", tempfile.gettempdir())

db.configure(DATA_DIR)
os.makedirs(TEMP_DIR, exist_ok=True)

app = FastAPI(title="Extrator de XML de NF-e", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


def _import_paths(paths: list[str]) -> dict[str, Any]:
    result: dict[str, Any] = {"inseridas": 0, "atualizadas": 0, "ignoradas": 0,
                              "erros": [], "notas": []}
    for path in paths:
        name = os.path.basename(path)
        if not name.lower().endswith(".xml"):
            result["ignoradas"] += 1
            continue
        try:
            payload = parser.parse_xml(path)
        except Exception as exc:  # noqa: BLE001 - relatório de arquivo inválido
            result["erros"].append({"arquivo": name, "erro": str(exc)})
            continue
        action = db.upsert_note(payload)
        result["inseridas" if action == "inserida" else "atualizadas"] += 1
        result["notas"].append(payload["note"]["chave"])
    return result


def _export_path(chaves: list[str]) -> str:
    payloads = db.get_notes(chaves)
    if not payloads:
        raise HTTPException(status_code=404, detail="Nenhuma nota encontrada para exportação.")
    filename = (exporter.safe_filename(payloads[0]["note"]["chave"]) if len(payloads) == 1
                else "Todas-Notas-NFe.xlsx")
    path = os.path.join(TEMP_DIR, filename)
    exporter.export_xlsx(payloads, db.list_favorites(), path)
    return path


@app.get("/")
def index() -> FileResponse:
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "data_dir": DATA_DIR}


@app.post("/api/import-files")
async def import_files(files: list[UploadFile] = File(...)) -> dict[str, Any]:
    paths: list[str] = []
    for upload in files:
        name = os.path.basename(upload.filename or "arquivo.xml")
        if not name.lower().endswith(".xml"):
            continue
        target = os.path.join(TEMP_DIR, name)
        with open(target, "wb") as out:
            out.write(await upload.read())
        paths.append(target)
    return _import_paths(paths)


@app.post("/api/import-folder")
def import_folder(body: dict[str, Any]) -> dict[str, Any]:
    folder = str(body.get("path", "")).strip().strip('"')
    if not folder or not os.path.isdir(folder):
        raise HTTPException(status_code=400, detail="Pasta inválida ou inexistente.")
    paths = sorted(set(glob.glob(os.path.join(folder, "**", "*.xml"), recursive=True))
                   | set(glob.glob(os.path.join(folder, "**", "*.XML"), recursive=True)))
    if not paths:
        raise HTTPException(status_code=404, detail="Nenhum arquivo .xml encontrado na pasta.")
    return _import_paths(paths)


@app.get("/api/notes")
def notes() -> list[dict]:
    return db.list_notes()


@app.get("/api/notes/{chave}")
def note_detail(chave: str) -> dict:
    payload = db.get_note(chave)
    if payload is None:
        raise HTTPException(status_code=404, detail="Nota não encontrada.")
    return payload


@app.delete("/api/notes/{chave}")
def note_delete(chave: str) -> dict[str, bool]:
    if not db.delete_note(chave):
        raise HTTPException(status_code=404, detail="Nota não encontrada.")
    return {"removida": True}


@app.get("/api/favorites")
def favorites() -> list[dict]:
    return db.list_favorites()


@app.post("/api/favorites")
def favorite_toggle(body: dict[str, Any]) -> list[dict]:
    sheet = str(body.get("sheet", ""))
    field = str(body.get("field", ""))
    if not sheet or not field:
        raise HTTPException(status_code=400, detail="sheet e field são obrigatórios.")
    return db.toggle_favorite(sheet, field)


@app.get("/api/export/{chave}")
def export_note(chave: str) -> FileResponse:
    payload = db.get_note(chave)
    if payload is None:
        raise HTTPException(status_code=404, detail="Nota não encontrada.")
    path = _export_path([chave])
    return FileResponse(path, filename=os.path.basename(path),
                        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


@app.get("/api/export-all")
def export_all() -> FileResponse:
    chaves = [n["chave"] for n in db.list_notes()]
    path = _export_path(chaves)
    return FileResponse(path, filename=os.path.basename(path),
                        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


@app.post("/api/open/{chave}")
def open_in_excel(chave: str) -> JSONResponse:
    path = _export_path([chave])
    if os.name == "nt":
        os.startfile(path)  # noqa: S606 - uso local, Windows
        return JSONResponse({"ok": True, "mensagem": "Planilha aberta no Excel.", "arquivo": path})
    return JSONResponse({"ok": False, "mensagem": "Abra o XLSX baixado.", "arquivo": path})
