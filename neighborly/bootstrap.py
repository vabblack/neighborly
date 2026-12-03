"""Ephemeral SQLite bootstrap helper for stateless Vercel deployments."""
import os
from pathlib import Path


def bootstrap_vercel_sqlite() -> None:
    """Create and seed `/tmp/db.sqlite3` once per Vercel container when missing."""
    if not os.environ.get("VERCEL"):
        return
    db_file = Path("/tmp/db.sqlite3")
    if db_file.exists():
        return
    try:
        from django.core.management import call_command

        call_command("migrate", interactive=False, verbosity=0)
        call_command("seed_demo", verbosity=0)
    except Exception:
        pass
