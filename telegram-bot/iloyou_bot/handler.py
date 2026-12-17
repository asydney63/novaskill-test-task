"""Бизнес-логика обработки сообщения — не зависит от Telegram, поэтому её легко тестировать."""
from __future__ import annotations

import logging
from dataclasses import dataclass, field

from .emails import extract_emails
from .storage import Record, Storage, now_iso

log = logging.getLogger(__name__)

WELCOME = (
    "Привет! 👋\n"
    "Пришлите мне email — и я сохраню его в Google Таблицу, на лист «Задача 2».\n"
    "Например: ivan@example.com\n\n"
    "/list — сколько email уже сохранено"
)


@dataclass
class Outcome:
    reply: str
    saved: list[str] = field(default_factory=list)
    duplicates: list[str] = field(default_factory=list)
    found: list[str] = field(default_factory=list)


def _fmt(emails: list[str]) -> str:
    return ", ".join(emails)


def process_message(
    text: str | None,
    *,
    user_id: int | str | None,
    username: str | None,
    storage: Storage,
    tz_name: str = "UTC",
    dedupe: bool = True,
) -> Outcome:
    """Разобрать текст, сохранить новые email и сформировать ответ на русском."""
    stripped = (text or "").strip()
    if stripped.startswith("/start") or stripped.startswith("/help"):
        return Outcome(reply=WELCOME)

    if stripped.startswith("/list"):
        try:
            count = len(storage.list_emails())
        except Exception:
            log.exception("Не удалось прочитать хранилище")
            return Outcome(reply="⚠️ Не удалось прочитать таблицу. Попробуйте позже.")
        return Outcome(reply=f"В листе «Задача 2» сохранено email: {count}.")

    emails = extract_emails(stripped)
    if not emails:
        return Outcome(
            reply="🤔 Не нашёл email в сообщении. Пришлите адрес в формате name@example.com."
        )

    try:
        existing = {e.strip().lower() for e in storage.list_emails()} if dedupe else set()
        new = [e for e in emails if e.lower() not in existing]
        dups = [e for e in emails if e.lower() in existing]
        if new:
            ts = now_iso(tz_name)
            storage.append([
                Record(
                    timestamp=ts,
                    email=e,
                    user_id="" if user_id is None else str(user_id),
                    username=f"@{username}" if username else "",
                )
                for e in new
            ])
    except Exception:
        log.exception("Ошибка записи в хранилище")
        return Outcome(
            reply="⚠️ Не удалось сохранить email в таблицу. Попробуйте ещё раз чуть позже.",
            found=emails,
        )

    lines: list[str] = []
    if new:
        if len(new) == 1:
            lines.append(f"✅ Email {_fmt(new)} сохранён в лист «Задача 2».")
        else:
            lines.append(f"✅ Сохранено email: {len(new)} ({_fmt(new)}) — лист «Задача 2».")
    if dups:
        if len(dups) == 1:
            lines.append(f"ℹ️ Email {_fmt(dups)} уже был сохранён ранее.")
        else:
            lines.append(f"ℹ️ Уже были сохранены ранее: {_fmt(dups)}.")
    return Outcome(reply="\n".join(lines), saved=new, duplicates=dups, found=emails)
