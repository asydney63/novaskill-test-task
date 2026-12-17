import pytest

from iloyou_bot.emails import extract_emails, is_valid_email, normalize_email


@pytest.mark.parametrize("text,expected", [
    ("ivan@example.com", ["ivan@example.com"]),
    ("  ivan@example.com  ", ["ivan@example.com"]),
    ("Мой email: Ivan.Petrov+tag@Mail.RU.", ["Ivan.Petrov+tag@mail.ru"]),
    ("<x@y.org>", ["x@y.org"]),
    ("(a@b.com)", ["a@b.com"]),
    ("пишите на a@b или test@site.co.uk!", ["test@site.co.uk"]),
    ("Имя <first.last@sub.domain.com>, second@x.io; second@X.IO",
     ["first.last@sub.domain.com", "second@x.io"]),
    ("mailto:abc@def.com", ["abc@def.com"]),
    ("почта: иван@почта.рф", ["иван@почта.рф"]),
    ("x@y.museum", ["x@y.museum"]),
    ("привет,a@b.com", ["a@b.com"]),
    ("a@b.com\nc@d.org", ["a@b.com", "c@d.org"]),
    ("user_name-1@sub-domain.example.com", ["user_name-1@sub-domain.example.com"]),
])
def test_extract_valid(text, expected):
    assert extract_emails(text) == expected


@pytest.mark.parametrize("text", [
    "", None, "no email here", "@username", "user@@mail.com", "a..b@c.com", ".a@c.com",
    "a@b.c", "user@domain.123", "https://site.com/page", "ivan@", "@example.com",
    "ivan@example", "ivan @example.com", "ivan@ example.com",
])
def test_extract_invalid(text):
    assert extract_emails(text) == []


def test_length_limits():
    assert not is_valid_email("a" * 65 + "@example.com")
    assert is_valid_email("a" * 64 + "@example.com")
    assert not is_valid_email("a" * 250 + "@example.com")


def test_normalize():
    assert normalize_email(" <Ivan@Example.COM>, ") == "Ivan@example.com"
    assert normalize_email("no-at-sign") == "no-at-sign"
