"""Хранилища («база данных»): Google Sheets и локальный CSV-файл."""
from __future__ import annotations

import csv
import os
import threading
from abc import ABC, abstractmethod
from dataclasses import dataclass, asdict
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

SHEET_NAME = "Задача 2"
HEADER = ["Дата/время", "Email", "Telegram ID", "Username"]


@dataclass
class Record:
    timestamp: str
    email: str
    user_id: str
    username: str

    def as_row(self) -> list[str]:
        return [self.timestamp, self.email, self.user_id, self.username]


def now_iso(tz_name: str = "UTC") -> str:
    """Текущее время в ISO 8601 с указанием смещения, например 2026-12-17T13:30:00+08:00."""
    return datetime.now(ZoneInfo(tz_name)).replace(microsecond=0).isoformat()


class Storage(ABC):
    @abstractmethod
    def list_emails(self) -> list[str]: ...

    @abstractmethod
    def append(self, records: list[Record]) -> None: ...

    def contains(self, email: str) -> bool:
        key = email.lower()
        return any(e.strip().lower() == key for e in self.list_emails())

    def describe(self) -> str:
        return type(self).__name__


class CsvStorage(Storage):
    """Локальный CSV — чтобы бот работал без Google-доступа. Открывается в Excel/Google Таблицах."""

    def __init__(self, path: str | os.PathLike[str]):
        self.path = Path(path)
        self._lock = threading.Lock()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists() or self.path.stat().st_size == 0:
            self._write_header()

    def _write_header(self) -> None:
        # utf-8-sig — чтобы Excel корректно показывал кириллицу.
        with self.path.open("w", newline="", encoding="utf-8-sig") as f:
            csv.writer(f).writerow(HEADER)

    def list_emails(self) -> list[str]:
        with self._lock, self.path.open("r", newline="", encoding="utf-8-sig") as f:
            rows = list(csv.reader(f))
        return [r[1] for r in rows[1:] if len(r) > 1 and r[1].strip()]

    def append(self, records: list[Record]) -> None:
        if not records:
            return
        with self._lock, self.path.open("a", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            for rec in records:
                w.writerow(rec.as_row())

    def read_all(self) -> list[list[str]]:
        with self._lock, self.path.open("r", newline="", encoding="utf-8-sig") as f:
            return list(csv.reader(f))

    def describe(self) -> str:
        return f"CSV: {self.path}"


class SheetsStorage(Storage):
    """Google Sheets через gspread и сервисный аккаунт. Лист «Задача 2» создаётся, если его нет."""

    def __init__(self, sheet_id: str, credentials_path: str, sheet_name: str = SHEET_NAME):
        import gspread  # импорт здесь, чтобы CSV-режим работал без gspread

        if not sheet_id:
            raise ValueError("GOOGLE_SHEET_ID не задан")
        if not credentials_path or not Path(credentials_path).exists():
            raise FileNotFoundError(f"Файл ключа сервисного аккаунта не найден: {credentials_path!r}")
        self.sheet_id = sheet_id
        self.sheet_name = sheet_name
        self._lock = threading.Lock()
        self._gc = gspread.service_account(filename=credentials_path)
        self._spreadsheet = self._gc.open_by_key(sheet_id)
        self._ws = self._ensure_worksheet()

    def _ensure_worksheet(self):
        import gspread

        try:
            ws = self._spreadsheet.worksheet(self.sheet_name)
        except gspread.WorksheetNotFound:
            ws = self._spreadsheet.add_worksheet(title=self.sheet_name, rows=1000, cols=len(HEADER))
        first_row = ws.row_values(1)
        if not any(c.strip() for c in first_row):
            ws.update(range_name="A1", values=[HEADER])
            ws.format("A1:D1", {"textFormat": {"bold": True}})
        return ws

    def list_emails(self) -> list[str]:
        with self._lock:
            return [v for v in self._ws.col_values(2)[1:] if v.strip()]

    def append(self, records: list[Record]) -> None:
        if not records:
            return
        with self._lock:
            # RAW — чтобы значения не интерпретировались как формулы.
            self._ws.append_rows(
                [r.as_row() for r in records],
                value_input_option="RAW",
                insert_data_option="INSERT_ROWS",
                table_range="A1",
            )

    def describe(self) -> str:
        return f"Google Sheets {self.sheet_id} / «{self.sheet_name}»"


def build_storage(kind: str, *, csv_path: str = "data/zadacha2.csv",
                  sheet_id: str = "", credentials_path: str = "") -> Storage:
    kind = (kind or "csv").strip().lower()
    if kind == "csv":
        return CsvStorage(csv_path)
    if kind in ("sheets", "google", "gsheets"):
        return SheetsStorage(sheet_id, credentials_path)
    raise ValueError(f"Неизвестное хранилище STORAGE={kind!r}; допустимо: csv | sheets")


__all__ = [
    "SHEET_NAME", "HEADER", "Record", "Storage", "CsvStorage", "SheetsStorage",
    "build_storage", "now_iso",
]
