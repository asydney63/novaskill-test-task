from iloyou_bot.handler import process_message
from iloyou_bot.storage import CsvStorage


def make(tmp_path):
    return CsvStorage(tmp_path / "db.csv")


def call(storage, text, **kw):
    return process_message(text, user_id=kw.get("uid", 42), username=kw.get("username", "alex"),
                           storage=storage, tz_name="Asia/Makassar", dedupe=kw.get("dedupe", True))


def test_saved(tmp_path):
    s = make(tmp_path)
    out = call(s, "мой email ivan@example.com")
    assert out.saved == ["ivan@example.com"]
    assert "сохранён" in out.reply
    row = s.read_all()[1]
    assert row[1:] == ["ivan@example.com", "42", "@alex"]
    import re
    assert re.fullmatch(r"\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}:\d{2}", row[0]), row[0]


def test_not_email(tmp_path):
    s = make(tmp_path)
    out = call(s, "привет")
    assert "Не нашёл email" in out.reply
    assert s.list_emails() == []


def test_duplicate(tmp_path):
    s = make(tmp_path)
    call(s, "ivan@example.com")
    out = call(s, "IVAN@example.com")
    assert out.duplicates == ["IVAN@example.com"]
    assert "уже был сохранён" in out.reply
    assert len(s.list_emails()) == 1


def test_dedupe_off(tmp_path):
    s = make(tmp_path)
    call(s, "ivan@example.com")
    call(s, "ivan@example.com", dedupe=False)
    assert len(s.list_emails()) == 2


def test_multiple_mixed(tmp_path):
    s = make(tmp_path)
    call(s, "a@b.com")
    out = call(s, "a@b.com и c@d.org, e@f.net", username=None)
    assert out.saved == ["c@d.org", "e@f.net"]
    assert out.duplicates == ["a@b.com"]
    assert s.read_all()[-1][3] == ""


def test_commands(tmp_path):
    s = make(tmp_path)
    assert "Привет" in call(s, "/start").reply
    call(s, "a@b.com")
    assert "1" in call(s, "/list").reply


def test_storage_error_is_reported(tmp_path):
    class Broken(CsvStorage):
        def append(self, records):
            raise RuntimeError("boom")

    out = call(Broken(tmp_path / "db.csv"), "a@b.com")
    assert "Не удалось сохранить" in out.reply
