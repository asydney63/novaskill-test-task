import csv

from iloyou_bot.storage import HEADER, CsvStorage, Record, build_storage, now_iso


def rec(email, uid="1", username="@u"):
    return Record(timestamp="2026-12-17T13:30:00+08:00", email=email, user_id=uid, username=username)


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
    assert rows[1] == ["2026-12-17T13:30:00+08:00", "a@b.com", "1", "@u"]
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


def test_now_iso_has_offset():
    ts = now_iso("Asia/Makassar")
    assert ts.endswith("+08:00")
    assert now_iso("UTC").endswith("+00:00")
