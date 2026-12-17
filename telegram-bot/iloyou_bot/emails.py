"""Извлечение и проверка email-адресов из текста сообщения."""
from __future__ import annotations

import re

# Локальная часть: буквы (в т.ч. кириллица — IDN), цифры и допустимые спецсимволы
# (точки не по краям и не подряд).
_LC = r"(?:[^\W_]|[_!#$%&'*+/=?^\`{|}~-])"  # буква/цифра Unicode или допустимый символ
_LOCAL = _LC + r"+(?:\." + _LC + r"+)*"
# Домен: метки из букв/цифр/дефисов, минимум одна точка, TLD из 2+ букв (или punycode).
_LABEL = r"[^\W_](?:[\w-]{0,61}[^\W_])?"
_DOMAIN = _LABEL + r"(?:\." + _LABEL + r")*\.(?:[^\W\d_]{2,63}|xn--[A-Za-z0-9-]{2,59})"

EMAIL_RE = re.compile(r"(?<![\w._%+\-])(" + _LOCAL + ")@(" + _DOMAIN + r")(?![\w\-]|\.[^\W_])")
FULL_EMAIL_RE = re.compile(r"^" + _LOCAL + "@" + _DOMAIN + r"$")

MAX_EMAIL_LEN = 254
MAX_LOCAL_LEN = 64


def is_valid_email(email: str) -> bool:
    """Строгая проверка одного адреса целиком."""
    if not email or len(email) > MAX_EMAIL_LEN:
        return False
    if not FULL_EMAIL_RE.match(email):
        return False
    local, _, domain = email.rpartition("@")
    if len(local) > MAX_LOCAL_LEN or len(domain) > 253:
        return False
    return True


def normalize_email(email: str) -> str:
    """Нормализация: обрезать пробелы/пунктуацию по краям, домен в нижний регистр."""
    email = email.strip().strip("<>\"'()[]{}«»,;:!?")
    local, sep, domain = email.rpartition("@")
    if not sep:
        return email
    return f"{local}@{domain.lower()}"


def extract_emails(text: str | None) -> list[str]:
    """Вернуть все валидные email из текста, без повторов (без учёта регистра), в порядке появления."""
    if not text:
        return []
    # Неразрывные и нулевой ширины пробелы.
    text = text.replace("\u00a0", " ").replace("\u200b", "")
    found: list[str] = []
    seen: set[str] = set()
    for m in EMAIL_RE.finditer(text):
        email = normalize_email(m.group(0))
        if not is_valid_email(email):
            continue
        key = email.lower()
        if key in seen:
            continue
        seen.add(key)
        found.append(email)
    return found
