import csv

from iloyou_bot.storage import HEADER, CsvStorage, Record, build_storage, now_iso


def rec(email, uid="1", username="@u"):
    return Record(timestamp="17.12.2026 13:30:00", email=email, user_id=uid, username=username)


def test_creates_file_with_header(tmp_path):
    p = tmp_path / "sub" / "zadacha2.csv"
    CsvStorage(p)
    assert p.exists()
    with p.open(encoding="utf-8-sig") as f:
        assert next(csv.reader(f)) == HEADER


def test_append_and_list(tmp_path):
    s = CsvStorage(tmp_path / "db.csv")
    assert s.list_emails() == []
    s.append([rec("a@b.com"), rec("c@d.org", "2", "")])
    assert s.list_emails() == ["a@b.com", "c@d.org"]
    rows = s.read_all()
    assert rows[1] == ["17.12.2026 13:30:00", "a@b.com", "1", "@u"]
    assert rows[2][3] == ""


def test_append_empty_noop(tmp_path):
    s = CsvStorage(tmp_path / "db.csv")
    s.append([])
    assert s.read_all() == [HEADER]


def test_contains_case_insensitive(tmp_path):
    s = CsvStorage(tmp_path / "db.csv")
    s.append([rec("Ivan@Example.com")])
    assert s.contains("ivan@example.com")
    assert s.contains("IVAN@EXAMPLE.COM")
    assert not s.contains("other@example.com")


def test_persists_between_instances(tmp_path):
    p = tmp_path / "db.csv"
    CsvStorage(p).append([rec("a@b.com")])
    assert CsvStorage(p).list_emails() == ["a@b.com"]


def test_unicode_roundtrip(tmp_path):
    s = CsvStorage(tmp_path / "db.csv")
    s.append([rec("иван@почта.рф")])
    assert s.read_all()[0] == HEADER
    assert s.list_emails() == ["иван@почта.рф"]


def test_build_storage_csv(tmp_path):
    s = build_storage("csv", csv_path=str(tmp_path / "x.csv"))
    assert isinstance(s, CsvStorage)


def test_build_storage_unknown():
    import pytest
    with pytest.raises(ValueError):
        build_storage("mysql")


def test_now_iso_human_readable():
    import re
    ts = now_iso("Asia/Makassar")
    assert re.fullmatch(r"\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}:\d{2}", ts), ts


def test_now_iso_uses_timezone():
    from datetime import datetime
    from zoneinfo import ZoneInfo
    ts = datetime.strptime(now_iso("Asia/Makassar"), "%d.%m.%Y %H:%M:%S")
    ref = datetime.now(ZoneInfo("Asia/Makassar")).replace(tzinfo=None)
    assert abs((ref - ts).total_seconds()) < 5
