"""Persistência local em SQLite (catálogo de notas e colunas favoritas)."""

from __future__ import annotations

import json
import os
import sqlite3
import threading
from typing import Any

_LOCK = threading.Lock()
_DB_PATH: str | None = None


def configure(data_dir: str) -> str:
    global _DB_PATH
    os.makedirs(data_dir, exist_ok=True)
    _DB_PATH = os.path.join(data_dir, "notas.db")
    init_db()
    return _DB_PATH


def _conn() -> sqlite3.Connection:
    if _DB_PATH is None:
        raise RuntimeError("Banco de dados não configurado. Chame configure() primeiro.")
    conn = sqlite3.connect(_DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _LOCK, _conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS notes (
                chave TEXT PRIMARY KEY,
                numero TEXT,
                emitente TEXT,
                destinatario TEXT,
                valor_total REAL,
                data_emissao TEXT,
                arquivo TEXT,
                imported_at TEXT DEFAULT CURRENT_TIMESTAMP,
                payload TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS favorites (
                chave TEXT PRIMARY KEY,
                sheet TEXT NOT NULL,
                field TEXT NOT NULL,
                ordem INTEGER NOT NULL DEFAULT 0
            )
        """)
        conn.commit()


def upsert_note(payload: dict) -> str:
    note = payload["note"]
    chave = note["chave"]
    with _LOCK, _conn() as conn:
        exists = conn.execute("SELECT 1 FROM notes WHERE chave=?", (chave,)).fetchone() is not None
        conn.execute("""
            INSERT INTO notes (chave, numero, emitente, destinatario, valor_total,
                               data_emissao, arquivo, imported_at, payload)
            VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
            ON CONFLICT(chave) DO UPDATE SET
                numero=excluded.numero, emitente=excluded.emitente,
                destinatario=excluded.destinatario, valor_total=excluded.valor_total,
                data_emissao=excluded.data_emissao, arquivo=excluded.arquivo,
                imported_at=CURRENT_TIMESTAMP, payload=excluded.payload
        """, (chave, note.get("numero"), note.get("emitente"), note.get("destinatario"),
              note.get("valor_total"), note.get("data_emissao"), note.get("arquivo"),
              json.dumps(payload, ensure_ascii=False)))
        conn.commit()
    return "atualizada" if exists else "inserida"


def list_notes() -> list[dict]:
    with _LOCK, _conn() as conn:
        rows = conn.execute("""
            SELECT chave, numero, emitente, destinatario, valor_total, data_emissao,
                   arquivo, imported_at
            FROM notes ORDER BY data_emissao DESC, numero DESC
        """).fetchall()
    return [dict(r) for r in rows]


def get_note(chave: str) -> dict | None:
    with _LOCK, _conn() as conn:
        row = conn.execute("SELECT payload FROM notes WHERE chave=?", (chave,)).fetchone()
    if row is None:
        return None
    return json.loads(row["payload"])


def get_notes(chaves: list[str]) -> list[dict]:
    return [p for c in chaves if (p := get_note(c)) is not None]


def delete_note(chave: str) -> bool:
    with _LOCK, _conn() as conn:
        cur = conn.execute("DELETE FROM notes WHERE chave=?", (chave,))
        conn.commit()
        return cur.rowcount > 0


def list_favorites() -> list[dict]:
    with _LOCK, _conn() as conn:
        rows = conn.execute("SELECT chave, sheet, field, ordem FROM favorites ORDER BY ordem, chave").fetchall()
    return [dict(r) for r in rows]


def toggle_favorite(sheet: str, field: str) -> list[dict]:
    key = f"{sheet}|{field}"
    with _LOCK, _conn() as conn:
        existing = conn.execute("SELECT chave FROM favorites WHERE chave=?", (key,)).fetchone()
        if existing:
            conn.execute("DELETE FROM favorites WHERE chave=?", (key,))
        else:
            ordem = conn.execute("SELECT COALESCE(MAX(ordem), 0) + 1 FROM favorites").fetchone()[0]
            conn.execute("INSERT INTO favorites (chave, sheet, field, ordem) VALUES (?, ?, ?, ?)",
                         (key, sheet, field, ordem))
        conn.commit()
    return list_favorites()


def has_favorite(sheet: str, field: str) -> bool:
    key = f"{sheet}|{field}"
    with _LOCK, _conn() as conn:
        return conn.execute("SELECT 1 FROM favorites WHERE chave=?", (key,)).fetchone() is not None
