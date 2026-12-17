"""Конфигурация из переменных окружения / файла .env."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent


def _bool(value: str | None, default: bool) -> bool:
    if value is None or value.strip() == "":
        return default
    return value.strip().lower() in ("1", "true", "yes", "y", "on", "да")


@dataclass
class Config:
    bot_token: str
    storage: str
    csv_path: Path
    sheet_id: str
    service_account_json: str
    timezone: str
    dedupe: bool

    @classmethod
    def load(cls, env_file: str | os.PathLike[str] | None = None) -> "Config":
        load_dotenv(env_file or BASE_DIR / ".env")
        csv_path = Path(os.getenv("CSV_PATH", "data/zadacha2.csv"))
        if not csv_path.is_absolute():
            csv_path = BASE_DIR / csv_path
        sa = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON", "credentials/service_account.json").strip()
        if sa and not Path(sa).is_absolute():
            sa = str(BASE_DIR / sa)
        tz = os.getenv("TIMEZONE", "Asia/Makassar").strip() or "UTC"
        ZoneInfo(tz)  # проверка, что часовой пояс существует
        return cls(
            bot_token=os.getenv("TELEGRAM_BOT_TOKEN", "").strip(),
            storage=os.getenv("STORAGE", "csv").strip().lower() or "csv",
            csv_path=csv_path,
            sheet_id=os.getenv("GOOGLE_SHEET_ID", "").strip(),
            service_account_json=sa,
            timezone=tz,
            dedupe=_bool(os.getenv("DEDUPE"), True),
        )
