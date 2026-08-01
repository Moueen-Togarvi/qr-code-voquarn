#!/usr/bin/env python3
"""Apply drizzle/ migrations to Neon over SQL-over-HTTP, using curl.

Fallback for networks where the usual paths cannot reach Neon:
  * `drizzle-kit migrate` connects over WebSockets, which some networks block.
  * `scripts/migrate.js` uses Node's fetch, whose keep-alive can break against
    Neon's HTTP endpoint (only the first request in a process succeeds).

Applies the same statements and writes the same `drizzle.__drizzle_migrations`
bookkeeping, so `drizzle-kit migrate` stays usable afterwards.

    python3 scripts/migrate-http.py
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DRIZZLE = ROOT / "drizzle"


def load_env() -> dict[str, str]:
    """Read .env without adding a dependency; real env vars win."""
    values: dict[str, str] = {}
    env_file = ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            values[key.strip()] = value.strip().strip('"').strip("'")
    values.update({k: v for k, v in os.environ.items() if k in values or k == "DATABASE_URL"})
    return values


def query(host: str, conn: str, sql: str, params: list | None = None) -> dict:
    body = json.dumps({"query": sql, "params": params or []})
    result = subprocess.run(
        [
            "curl", "-s", "--max-time", "120",
            "-X", "POST", f"https://{host}/sql",
            "-H", f"Neon-Connection-String: {conn}",
            "-H", "Content-Type: application/json",
            "--data-binary", "@-",
        ],
        input=body, capture_output=True, text=True, check=True,
    )
    if not result.stdout.strip():
        raise RuntimeError("empty response from Neon (network problem?)")

    payload = json.loads(result.stdout)
    if "command" not in payload and "message" in payload:
        raise RuntimeError(payload["message"])
    return payload


def main() -> int:
    env = load_env()
    conn = env.get("DATABASE_URL")
    if not conn:
        print("DATABASE_URL is not set — see .env.example", file=sys.stderr)
        return 1

    match = re.match(r"^postgresql://[^@]+@([^/]+)/", conn)
    if not match:
        print(f"Could not parse a host out of DATABASE_URL", file=sys.stderr)
        return 1
    host = match.group(1)
    print(f"→ {host}")

    query(host, conn, 'CREATE SCHEMA IF NOT EXISTS "drizzle"')
    query(
        host, conn,
        'CREATE TABLE IF NOT EXISTS "drizzle"."__drizzle_migrations" '
        "(id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)",
    )

    journal = json.loads((DRIZZLE / "meta" / "_journal.json").read_text(encoding="utf-8"))
    applied = skipped = 0

    for entry in journal["entries"]:
        tag, when = entry["tag"], entry["when"]
        sql_path = DRIZZLE / f"{tag}.sql"
        source = sql_path.read_text(encoding="utf-8")
        digest = hashlib.sha256(source.encode("utf-8")).hexdigest()

        existing = query(
            host, conn,
            "select 1 from drizzle.__drizzle_migrations where hash = $1",
            [digest],
        )
        if existing.get("rowCount"):
            print(f"  = {tag} (already applied)")
            skipped += 1
            continue

        print(f"  + {tag}")
        # Neon's HTTP endpoint takes one statement per request.
        for statement in source.split("--> statement-breakpoint"):
            statement = statement.strip()
            if statement:
                query(host, conn, statement)

        query(
            host, conn,
            "insert into drizzle.__drizzle_migrations (hash, created_at) values ($1, $2)",
            [digest, when],
        )
        applied += 1

    print(f"✔ applied={applied} skipped={skipped}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001 - top-level reporting
        print(f"✖ migration failed: {exc}", file=sys.stderr)
        sys.exit(1)
