"""Keeps one log file, Quotical.log, in the data folder, and shows it for View Logs.

The file is always on and trims itself. It stays on the computer. It never holds the text of a
quote, post or article, the contents of a file, or the home folder path (shown as ~).
"""

import atexit
import faulthandler
import locale
import logging
import os
import platform
import re
import subprocess
import sys
import threading
import time
from pathlib import Path

from quotical._version import __version__

LOG_NAME = "Quotical.log"
MAX_BYTES = 1_000_000
KEEP_BYTES = 500_000
TRIM_MARKER = "--- older entries removed ---"
SEPARATOR = "=" * 72
SESSION_ENDED = "Session ended"

log = logging.getLogger("quotical")
_state = {"path": None, "handler": None, "fault_file": None, "ended": False}


class TrimmedFileHandler(logging.FileHandler):
    """One log file that drops its oldest lines when it grows past max_bytes."""

    def __init__(self, path, max_bytes=MAX_BYTES, keep_bytes=KEEP_BYTES):
        super().__init__(path, encoding="utf-8")
        self.max_bytes, self.keep_bytes = max_bytes, keep_bytes
        self._trim()

    def emit(self, record):
        super().emit(record)
        try:
            if self.stream and os.fstat(self.stream.fileno()).st_size > self.max_bytes:
                self._trim()
        except OSError:
            pass  # Logging never breaks the app.

    def _trim(self):
        self.acquire()
        try:
            if self.stream:
                self.stream.close()
            path = Path(self.baseFilename)
            if path.exists() and path.stat().st_size > self.max_bytes:
                tail = path.read_bytes()[-self.keep_bytes :]
                tail = tail[tail.find(b"\n") + 1 :]
                path.write_bytes(TRIM_MARKER.encode() + b"\n" + tail)
            self.stream = self._open()
        finally:
            self.release()


def hide_home(text: str, home: str | None = None) -> str:
    """Replace the home folder with ~, in both slash directions and any case on Windows."""
    home = home if home is not None else str(Path.home())
    if not home or home in ("/", "\\"):
        return text
    variants = {home, home.replace("\\", "/"), home.replace("/", "\\")}
    flags = re.IGNORECASE if sys.platform == "win32" or "\\" in home else 0
    for variant in sorted(variants, key=len, reverse=True):
        text = re.sub(re.escape(variant), "~", text, flags=flags)
    return text


class PrivateFormatter(logging.Formatter):
    """Local time with milliseconds and UTC offset, and the home folder shown as ~."""

    def __init__(self):
        super().__init__("%(asctime)s %(levelname)-7s [%(area)s] %(message)s")

    def formatTime(self, record, datefmt=None):
        local = time.localtime(record.created)
        offset = time.strftime("%z", local)
        offset = f"{offset[:3]}:{offset[3:]}" if len(offset) == 5 else offset
        return f"{time.strftime('%Y-%m-%d %H:%M:%S', local)}.{int(record.msecs):03d} {offset}"

    def format(self, record):
        record.area = record.name.removeprefix("quotical.").removeprefix("quotical") or "app"
        return hide_home(super().format(record))


def build_kind(version: str = __version__) -> str:
    if version.startswith("0.0.0"):
        return "development"
    if "-" in version:
        return "branch build"
    return "release"


def header_lines(data_folder: Path, version: str = __version__) -> list[str]:
    frozen = getattr(sys, "frozen", False)
    try:
        from importlib.metadata import version as package_version

        webview_version = package_version("pywebview")
    except Exception:  # noqa: BLE001 - the header must never stop the app starting.
        webview_version = "unknown"
    try:
        language = locale.getlocale()[0] or locale.setlocale(locale.LC_CTYPE, None)
    except (ValueError, locale.Error):
        language = "unknown"
    return [
        f"Quotical {version} ({build_kind(version)}, {'built app' if frozen else 'from source'})",
        f"System: {platform.platform()}, {platform.machine()}",
        f"Python {platform.python_version()}, pywebview {webview_version}",
        f"Language: {language}",
        f"Data folder: {data_folder}",
    ]


def previous_session_ended(path: Path) -> bool:
    """True if the file is new, or its last session wrote Session ended."""
    try:
        with open(path, "rb") as file:
            file.seek(0, os.SEEK_END)
            size = file.tell()
            file.seek(max(0, size - 64_000))
            tail = file.read().decode("utf-8", "replace")
    except OSError:
        return True
    if SEPARATOR not in tail:
        return True
    last = tail.rsplit(SEPARATOR, 1)[1]
    return SESSION_ENDED in last


def setup(data_folder: Path) -> Path | None:
    """Start logging to the data folder. Returns the log path, or None if it can't be written."""
    path = Path(data_folder) / LOG_NAME
    _state["path"] = path
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        ended = previous_session_ended(path)
        handler = TrimmedFileHandler(path)
    except OSError:
        return None
    handler.setFormatter(PrivateFormatter())
    root = logging.getLogger()
    root.setLevel(logging.INFO)
    for old in [h for h in root.handlers if isinstance(h, TrimmedFileHandler)]:
        root.removeHandler(old)
        old.close()
    root.addHandler(handler)
    _state.update(handler=handler, ended=False)
    logging.captureWarnings(True)

    handler.stream.write(SEPARATOR + "\n")
    handler.flush()
    for line in header_lines(data_folder):
        log.info(line)
    if not ended:
        log.warning("The previous session did not close normally (crash or forced quit).")

    sys.excepthook = _log_unhandled
    threading.excepthook = lambda args: _log_unhandled(
        args.exc_type, args.exc_value, args.exc_traceback, f"thread {args.thread.name if args.thread else '?'}"
    )
    try:
        _state["fault_file"] = open(path, "a", encoding="utf-8")  # noqa: SIM115 - kept open for crashes.
        faulthandler.enable(file=_state["fault_file"])
    except (OSError, ValueError, RuntimeError):
        pass
    atexit.register(end_session)
    return path


def _log_unhandled(exc_type, exc_value, exc_traceback, where="main thread"):
    if issubclass(exc_type, KeyboardInterrupt):
        return
    log.error("Unhandled error on the %s", where, exc_info=(exc_type, exc_value, exc_traceback))


def end_session() -> None:
    """Write Session ended once, when the window closes or the app exits."""
    if _state["ended"] or not _state["handler"]:
        return
    _state["ended"] = True
    log.info(SESSION_ENDED)
    _state["handler"].flush()


def log_path() -> Path | None:
    return _state["path"]


def file_manager_name(platform_name: str = sys.platform) -> str:
    if platform_name == "darwin":
        return "Finder"
    if platform_name == "win32":
        return "File Explorer"
    return "the file manager"


def reveal_command(path: Path, platform_name: str = sys.platform) -> list[str]:
    """The command that shows the log file in the platform's file manager."""
    if platform_name == "darwin":
        return ["open", "-R", str(path)]
    if platform_name == "win32":
        return ["explorer", f"/select,{path}"]
    return ["xdg-open", str(path.parent)]


def view_logs(popen=subprocess.Popen) -> dict:
    """Show the log file. Returns {"ok": True}, or {"ok": False, "path": ...} for the fallback dialog."""
    path = _state["path"]
    if path is None:
        return {"ok": False, "path": ""}
    handler = _state["handler"]
    try:
        log.info("View Logs selected")
        if handler:
            handler.flush()
        if not path.exists():
            path.touch()
        # Explorer returns exit code 1 even when it works, so the result is not checked.
        popen(reveal_command(path), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
              stderr=subprocess.DEVNULL)
    except OSError as error:
        log.warning("View Logs could not open %s: %s", file_manager_name(), error)
        return {"ok": False, "path": str(path)}
    return {"ok": True}
