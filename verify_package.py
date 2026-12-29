"""Verify a release, ignoring only repository metadata and local Python bytecode."""
from pathlib import Path, PurePosixPath
import csv
import hashlib
import json

BASE = Path(__file__).resolve().parent


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    lines = (BASE / "SHA256SUMS").read_text(encoding="utf-8").splitlines()
    entries = [line.split("  ", 1) for line in lines]
    files = {rel: value for value, rel in entries}
    require(len(files)==len(lines), "duplicate manifest path")
    for rel, value in files.items():
        path = BASE / rel
        require(BASE in path.resolve().parents and not path.is_symlink() and not PurePosixPath(rel).is_absolute(), "unsafe path")
        require(path.is_file() and digest(path)==value, "missing or changed: "+rel)
    print(f"PASS hashes: {len(files)} files (manifest excludes itself)")
    with (BASE / "SOURCES.csv").open(encoding="utf-8-sig",newline="") as src:
        sources = list(csv.DictReader(src))
    require(len(sources)==len(files)-1, "source list size")
    require({s["path"] for s in sources} == set(files)-{"SOURCES.csv"}, "source list mismatch")
    for row in sources:
        require(row["sha256"]==files[row["path"]] and all(row.values()), "incomplete source record")
    print(f"PASS provenance: {len(sources)} content files")
    with (BASE / "rubric/checklist.csv").open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    require(len(rows)>=30 and len(set(r["ID"] for r in rows))==len(rows), "rubric length or IDs")
    for row in rows:
        require(row["通过"] in {"是","否"} and all(row.values()), "rubric completeness")
        for path in row["证据路径"].split(" | "):
            require(path in files, "missing evidence: "+path)
    yes = sum(r["通过"]=="是" for r in rows)
    print(f"PASS rubric structure and paths: {len(rows)} rows, yes={yes}, no={len(rows)-yes}")
    for obj in json.loads((BASE/"uniqueness/fingerprints.json").read_text(encoding="utf-8")):
        require(obj["text"] in (BASE/"task/01-brief.md").read_text(encoding="utf-8"), "fingerprint text")
        require(hashlib.sha256(obj["text"].encode("utf-8")).hexdigest()==obj["sha256_utf8"], "text digest")
    print("PASS title and copy fingerprints")
    extras = [f.relative_to(BASE).as_posix() for f in BASE.rglob("*") if f.is_file()
              and f.relative_to(BASE).parts[0]!=".git" and "__pycache__" not in f.parts
              and f.relative_to(BASE).as_posix() not in set(files)|{"SHA256SUMS"}]
    if extras:
        print("NOTE: local extra files ignored:",len(extras))


if __name__ == "__main__":
    main()
