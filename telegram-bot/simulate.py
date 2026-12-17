#!/usr/bin/env python3
"""Локальная симуляция: прогоняет примерные сообщения через ту же логику, что и бот,
без Telegram и без Google. Результат пишется в data/simulation.csv."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from iloyou_bot.handler import process_message  # noqa: E402
from iloyou_bot.storage import CsvStorage  # noqa: E402

SAMPLES = [
    (111, "alexandr", "/start"),
    (111, "alexandr", "ivan.petrov@example.com"),
    (222, "maria", "Мой имейл: Maria@Gmail.COM, пишите!"),
    (222, "maria", "просто текст без почты"),
    (333, None, "IVAN.PETROV@example.com"),
    (444, "multi", "Два адреса: a@test.org и b@test.org; a@test.org"),
    (555, "idn", "почта иван@почта.рф"),
    (666, "bad", "user@@mail.com"),
    (111, "alexandr", "/list"),
]


def main() -> int:
    out = Path(__file__).resolve().parent / "data" / "simulation.csv"
    if out.exists():
        out.unlink()
    storage = CsvStorage(out)
    print(f"Хранилище: {storage.describe()}\n")
    for uid, username, text in SAMPLES:
        res = process_message(text, user_id=uid, username=username, storage=storage,
                              tz_name="Asia/Makassar", dedupe=True)
        print(f"[{uid} @{username}] → {text!r}")
        for line in res.reply.splitlines():
            print(f"    бот: {line}")
    print("\nСодержимое «базы данных»:")
    for row in storage.read_all():
        print("  " + " | ".join(row))
    emails = storage.list_emails()
    expected = ["ivan.petrov@example.com", "Maria@gmail.com", "a@test.org", "b@test.org", "иван@почта.рф"]
    ok = emails == expected
    print("\nПроверка:", "OK ✅" if ok else f"FAIL ❌ ожидалось {expected}, получено {emails}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
