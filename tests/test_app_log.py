"""Checks the log file: trimming, hidden home folder, session header, errors and View Logs."""

import importlib.util
import logging
import subprocess
import sys
import threading
from pathlib import Path

import pytest

from quotical import app_log
from quotical.app import self_test


@pytest.fixture
def log_file(tmp_path, monkeypatch):
    """Log into a temporary folder, and put back the global hooks afterwards."""
    monkeypatch.setattr(sys, "excepthook", sys.excepthook)
    monkeypatch.setattr(threading, "excepthook", threading.excepthook)
    monkeypatch.setattr(app_log, "_state", {"path": None, "handler": None, "fault_file": None, "ended": False})
    path = app_log.setup(tmp_path)
    yield path
    root = logging.getLogger()
    handler = app_log._state["handler"]
    root.removeHandler(handler)
    handler.close()
    if app_log._state["fault_file"]:
        import faulthandler

        faulthandler.disable()
        app_log._state["fault_file"].close()


def text(path: Path) -> str:
    app_log._state["handler"].flush()
    return path.read_text(encoding="utf-8")


def test_trim_keeps_the_newest_whole_lines(tmp_path):
    path = tmp_path / "test.log"
    path.write_text("".join(f"old line {i:05d}\n" for i in range(2000)), encoding="utf-8")
    handler = app_log.TrimmedFileHandler(path, max_bytes=10_000, keep_bytes=5_000)
    handler.setFormatter(logging.Formatter("%(message)s"))
    handler.emit(logging.makeLogRecord({"msg": "still writing"}))
    handler.close()
    lines = path.read_text(encoding="utf-8").splitlines()
    assert lines[0] == app_log.TRIM_MARKER
    assert lines[1].startswith("old line ") and len(lines[1]) == len("old line 00000")
    assert lines[-2] == "old line 01999"
    assert lines[-1] == "still writing"
    assert path.stat().st_size < 10_000


def test_trim_while_writing(tmp_path):
    path = tmp_path / "test.log"
    handler = app_log.TrimmedFileHandler(path, max_bytes=2_000, keep_bytes=1_000)
    handler.setFormatter(logging.Formatter("%(message)s"))
    for i in range(500):
        handler.emit(logging.makeLogRecord({"msg": f"line {i}"}))
    handler.close()
    content = path.read_text(encoding="utf-8")
    assert content.startswith(app_log.TRIM_MARKER)
    assert content.endswith("line 499\n")
    assert path.stat().st_size <= 2_100


@pytest.mark.parametrize(
    ("home", "line", "expected"),
    [
        ("/Users/sam", "Saved /Users/sam/Pictures/a.png", "Saved ~/Pictures/a.png"),
        (r"C:\Users\Sam", r"Saved c:\users\sam\Pictures\a.png", r"Saved ~\Pictures\a.png"),
        (r"C:\Users\Sam", "Saved C:/Users/Sam/Pictures/a.png", "Saved ~/Pictures/a.png"),
    ],
)
def test_home_folder_becomes_tilde(home, line, expected):
    assert app_log.hide_home(line, home) == expected


def test_header_has_version_build_kind_and_system(log_file, tmp_path):
    content = text(log_file)
    assert content.startswith(app_log.SEPARATOR)
    assert "Quotical 0.0.0.dev0 (development, from source)" in content
    assert "System: " in content and "Python " in content
    assert f"Data folder: {app_log.hide_home(str(tmp_path))}" in content


def test_build_kinds():
    assert app_log.build_kind("0.0.0.dev0") == "development"
    assert app_log.build_kind("1.7.0") == "release"
    assert app_log.build_kind("1.7.0-new-sync.1") == "branch build"


def test_traceback_has_no_home_folder(log_file):
    try:
        raise ValueError(f"bad file {Path.home() / 'secret.txt'}")
    except ValueError:
        logging.getLogger("quotical.test").exception("Failed")
    content = text(log_file)
    assert "Traceback" in content
    assert "~" in content and str(Path.home()) not in content


def test_unhandled_errors_on_main_and_background_threads_are_logged(log_file):
    try:
        raise RuntimeError("main thread problem")
    except RuntimeError:
        sys.excepthook(*sys.exc_info())

    def fail():
        raise RuntimeError("background problem")

    worker = threading.Thread(target=fail, name="worker")
    worker.start()
    worker.join()
    content = text(log_file)
    assert "Unhandled error on the main thread" in content and "main thread problem" in content
    assert "Unhandled error on the thread worker" in content and "background problem" in content


def test_session_ended_and_crash_warning(tmp_path, monkeypatch):
    monkeypatch.setattr(sys, "excepthook", sys.excepthook)
    monkeypatch.setattr(threading, "excepthook", threading.excepthook)
    path = tmp_path / app_log.LOG_NAME
    path.write_text(f"{app_log.SEPARATOR}\nstarted, then the power went\n", encoding="utf-8")
    assert not app_log.previous_session_ended(path)
    path.write_text(f"{app_log.SEPARATOR}\nstarted\n{app_log.SESSION_ENDED}\n", encoding="utf-8")
    assert app_log.previous_session_ended(path)
    assert app_log.previous_session_ended(tmp_path / "new.log")


def test_unclosed_session_gives_a_warning(log_file, tmp_path):
    content = text(log_file)
    assert "did not close normally" not in content
    app_log._state["handler"].close()
    path = app_log.setup(tmp_path)
    assert "did not close normally" in text(path)
    app_log.end_session()
    assert text(path).rstrip().endswith(app_log.SESSION_ENDED)


@pytest.mark.parametrize(
    ("platform_name", "command"),
    [
        ("darwin", ["open", "-R", "{file}"]),
        ("win32", ["explorer", "/select,{file}"]),
        ("linux", ["xdg-open", "{folder}"]),
    ],
)
def test_reveal_command_per_platform(platform_name, command, tmp_path):
    path = tmp_path / app_log.LOG_NAME
    expected = [part.format(file=path, folder=tmp_path) for part in command]
    assert app_log.reveal_command(path, platform_name) == expected


def test_view_logs_opens_the_file_manager_without_waiting(log_file):
    calls = []
    assert app_log.view_logs(popen=lambda command, **options: calls.append(command)) == {"ok": True}
    assert calls == [app_log.reveal_command(log_file)]
    assert "View Logs selected" in text(log_file)


def test_view_logs_falls_back_to_the_path_when_it_fails(log_file):
    def broken(command, **options):
        raise FileNotFoundError("no file manager")

    assert app_log.view_logs(popen=broken) == {"ok": False, "path": str(log_file)}


# The self-test loads the window toolkit. The CI test job on Linux does not install GTK.
needs_toolkit = pytest.mark.skipif(
    sys.platform.startswith("linux") and importlib.util.find_spec("gi") is None,
    reason="the Linux window toolkit (PyGObject) is not installed",
)


@needs_toolkit
def test_self_test_passes_from_source(capsys):
    assert self_test() == 0
    assert capsys.readouterr().out.splitlines()[-1] == "Quotical v0.0.0.dev0"


@needs_toolkit
def test_self_test_command_line():
    result = subprocess.run(
        [sys.executable, "-m", "quotical", "--self-test"],
        check=False, capture_output=True, text=True, timeout=120,
    )
    assert result.returncode == 0, result.stdout + result.stderr
    assert result.stdout.splitlines()[-1] == "Quotical v0.0.0.dev0"
