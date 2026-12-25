import hashlib
import json
from dataclasses import dataclass, asdict, field
from datetime import datetime, timezone
from pathlib import Path


@dataclass
class Finding:
    agent: str
    severity: str          # P0 critical .. P3 minor
    title: str
    evidence: str
    action: str
    benefit: str
    change_type: str = "report"   # what acting on it would involve
    urls: list = field(default_factory=list)

    @property
    def id(self):
        return hashlib.sha1(f"{self.agent}|{self.title}".encode()).hexdigest()[:8]

    def to_dict(self):
        return {**asdict(self), "id": self.id}


@dataclass
class Result:
    findings: list = field(default_factory=list)
    metrics: dict = field(default_factory=dict)
    status: str = "ok"
    note: str = ""


def now():
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def read_json(path, default):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def write_json(path, value):
    path = Path(path)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp.replace(path)


def log(data_dir, event, **details):
    with open(Path(data_dir) / "activity.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps({"time": now(), "event": event, **details}, ensure_ascii=False) + "\n")
