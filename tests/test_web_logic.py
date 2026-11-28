"""Runs the JavaScript logic tests with Node, so one pytest command covers the whole project."""

import shutil
import subprocess
from pathlib import Path

import pytest


@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js is not installed")
def test_javascript_logic():
    folder = Path(__file__).parent
    files = [str(path) for path in sorted(folder.glob("*.test.mjs"))]
    assert files, "No JavaScript test files found."
    result = subprocess.run(
        ["node", "--test", *files], check=False, capture_output=True, text=True, encoding="utf-8"
    )
    assert result.returncode == 0, result.stdout + result.stderr


def test_window_policy_lets_the_pywebview_bridge_load():
    """pywebview makes window.pywebview.api with new Function(). A policy without 'unsafe-eval'
    silently stops the window reaching Python, so nothing is saved to the data folder."""
    import re
    from pathlib import Path

    html = (Path(__file__).parent.parent / "quotical" / "web" / "index.html").read_text(encoding="utf-8")
    policy = re.search(r'http-equiv="Content-Security-Policy"\s+content="([^"]+)"', html).group(1)
    directives = dict(part.strip().split(" ", 1) for part in policy.split(";") if part.strip())
    assert "'unsafe-eval'" in directives["script-src"]
    assert directives["default-src"] == "'none'"
    assert directives["connect-src"] == "'self'"
