"""Opens the app window and gives the web interface access to files and saved styles."""

import argparse
import base64
import binascii
import functools
import json
import logging
import os
import sys
import tempfile
import threading
import time
import webbrowser
from pathlib import Path

import webview

from quotical import app_log
from quotical._version import __version__
from quotical.feedback import report_url, system_name
from quotical.storage import Storage, data_dir, new_folder, safe_filename, safe_folder_name
from quotical.update_check import RELEASES_URL, UpdateCheckError, check_for_updates

WEB_DIR = Path(__file__).parent / "web"
# macOS ignores this and takes the window icon from the app bundle.
WINDOW_ICON = WEB_DIR / ("icon.ico" if sys.platform == "win32" else "icon.png")
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
JPEG_SIGNATURE = b"\xff\xd8\xff"
# The image types the canvas can send: data URL prefix, file signature and save dialog filter.
IMAGE_TYPES = {
    "png": ("data:image/png;base64,", PNG_SIGNATURE, "PNG image (*.png)"),
    "jpg": ("data:image/jpeg;base64,", JPEG_SIGNATURE, "JPEG image (*.jpg;*.jpeg)"),
}
# Larger text files are refused, because an article is never this long.
MAX_TEXT_FILE_BYTES = 2_000_000
# Larger pictures are refused. The window shrinks a post picture to 256 x 256 px.
MAX_PICTURE_BYTES = 20_000_000
# Picture types a post can use: media type and a test on the first bytes of the file.
PICTURE_TYPES = {
    "image/png": lambda head: head.startswith(PNG_SIGNATURE),
    "image/jpeg": lambda head: head.startswith(JPEG_SIGNATURE),
    "image/gif": lambda head: head[:6] in (b"GIF87a", b"GIF89a"),
    "image/webp": lambda head: head[:4] == b"RIFF" and head[8:12] == b"WEBP",
}
# Files the self-test needs to find in a build, and the least number of bundled fonts.
SELF_TEST_FILES = ["index.html", "styles.css", "fonts.css", "js/app.js", "js/bridge.js", "js/render.js"]
MIN_FONT_FILES = 24
# The longest the end-to-end check may run before the window closes itself.
E2E_TIMEOUT_SECONDS = 180

log = logging.getLogger(__name__)


def decode_image(data_url: str) -> tuple[bytes, str]:
    """Convert a data URL from the canvas to image bytes and their type, "png" or "jpg".

    Anything that is not a PNG or JPEG image is rejected.
    """
    for kind, (prefix, signature, _) in IMAGE_TYPES.items():
        if isinstance(data_url, str) and data_url.startswith(prefix):
            try:
                data = base64.b64decode(data_url[len(prefix) :], validate=True)
            except binascii.Error as error:
                raise ValueError("The image data is damaged.") from error
            if not data.startswith(signature):
                raise ValueError("The image data does not match its type.")
            return data, kind
    raise ValueError("The image is not a PNG or JPEG data URL.")


def write_new_image(folder: Path, filename: str, data_url: str) -> Path:
    """Write one image into folder. An existing file is never replaced."""
    data, kind = decode_image(data_url)
    path = folder / safe_filename(filename, kind)
    with path.open("xb") as file:
        file.write(data)
    return path


def read_text_file(path: Path) -> dict:
    """Read a text file for the carousel. The file itself is never changed."""
    if path.stat().st_size > MAX_TEXT_FILE_BYTES:
        raise ValueError("The file is larger than 2 MB.")
    data = path.read_bytes()
    if data.startswith(b"\xef\xbb\xbf"):
        data = data[3:]
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        text = data.decode("cp1252", errors="replace")
    return {"name": path.stem, "text": text}


def read_picture_file(path: Path) -> dict:
    """Read a picture for a post as a data URL. The file itself is never changed."""
    if path.stat().st_size > MAX_PICTURE_BYTES:
        raise ValueError("The picture is larger than 20 MB.")
    data = path.read_bytes()
    for mime, matches in PICTURE_TYPES.items():
        if matches(data[:16]):
            encoded = base64.b64encode(data).decode("ascii")
            return {"name": path.stem, "dataUrl": f"data:{mime};base64,{encoded}"}
    raise ValueError("The file is not a PNG, JPEG, GIF or WebP picture.")


def logged(method):
    """Log any error an interface call raises, with its traceback, then pass it on to the window."""

    @functools.wraps(method)
    def wrapper(self, *args, **kwargs):
        try:
            return method(self, *args, **kwargs)
        except Exception:
            log.exception("%s failed", method.__name__)
            raise

    return wrapper


def _chosen_path(chosen) -> Path:
    return Path(chosen if isinstance(chosen, str) else chosen[0])


class Api:
    """Methods the web interface calls through window.pywebview.api."""

    def __init__(self, storage: Storage):
        # A leading underscore stops pywebview from exposing these objects to the page.
        self._storage = storage
        self._window = None
        # The folder the user chose for the current set of slides. Slides are written only here.
        self._export_folder = None
        # The release page from the last update check. It is kept in memory only.
        self._release_url = RELEASES_URL

    def attach(self, window) -> None:
        self._window = window

    def _ask(self, dialog, **options):
        """Show a native file dialog. The end-to-end check replaces this with fixed answers."""
        return self._window.create_file_dialog(dialog, **options)

    def get_version(self):
        return __version__

    def check_for_updates(self):
        """Ask GitHub for the latest release. Runs only when the user selects the version number.

        Returns the result, or {"error": message} when the check fails.
        """
        log.info("Check for updates selected")
        started = time.monotonic()
        try:
            result = check_for_updates(__version__)
        except UpdateCheckError as error:
            log.warning(
                "Update check failed after %.1f s: %s (cause: %s)",
                time.monotonic() - started, error, error.__cause__,
            )
            return {"error": str(error)}
        log.info(
            "Update check finished in %.1f s: latest %s, result %s",
            time.monotonic() - started, result.get("latest"), result.get("kind"),
        )
        self._release_url = result["url"]
        return result

    def open_release_page(self):
        """Open the release page from the last check in the browser. The user downloads it there."""
        log.info("Open release page selected")
        webbrowser.open(self._release_url)

    def report_problem(self):
        """Open the GitHub bug form in the browser, with the version and system filled in.

        Nothing is sent from the app. The user reads the form and submits it on GitHub.
        """
        log.info("Report a Problem selected")
        webbrowser.open(report_url(__version__, system_name()))

    def file_manager_name(self):
        return app_log.file_manager_name()

    def view_logs(self):
        """Show the log file in the file manager. Returns {"ok": False, "path"} if that fails."""
        return app_log.view_logs()

    def check_texts(self):
        """The end-to-end check's made-up texts, or None in normal use."""
        return

    def log_event(self, level, message):
        """Write a line from the window: a finished task or an error. Never the user's text."""
        level = logging.ERROR if level == "error" else logging.INFO
        logging.getLogger("quotical.window").log(level, "%s", str(message)[:4000])

    @logged
    def list_styles(self, kind="single"):
        return self._storage.list_styles(kind)

    @logged
    def save_style(self, style, kind="single"):
        saved = self._storage.save_style(style, kind)
        log.info("Saved %s style %s to %s", kind, saved["id"], self._storage.folder)
        return saved

    @logged
    def delete_style(self, style_id, kind="single"):
        deleted = self._storage.delete_style(style_id, kind)
        log.info("Delete %s style %s: %s", kind, style_id, "done" if deleted else "not found")
        return deleted

    @logged
    def list_profiles(self):
        return self._storage.list_profiles()

    @logged
    def save_profile(self, profile):
        saved = self._storage.save_profile(profile)
        log.info("Saved profile %s", saved["id"])
        return saved

    @logged
    def delete_profile(self, profile_id):
        deleted = self._storage.delete_profile(profile_id)
        log.info("Delete profile %s: %s", profile_id, "done" if deleted else "not found")
        return deleted

    @logged
    def open_text_file(self):
        """Ask the user for a text file and return {name, text}, or None if cancelled."""
        chosen = self._ask(
            webview.FileDialog.OPEN,
            file_types=("Text files (*.txt;*.md)", "All files (*.*)"),
        )
        if not chosen:
            log.info("Open text file cancelled")
            return None
        path = _chosen_path(chosen)
        result = read_text_file(path)
        log.info("Opened text file %s (%d bytes)", path, path.stat().st_size)
        return result

    @logged
    def open_image_file(self):
        """Ask the user for a picture and return {name, dataUrl}, or None if cancelled."""
        chosen = self._ask(
            webview.FileDialog.OPEN,
            file_types=("Pictures (*.png;*.jpg;*.jpeg;*.gif;*.webp)", "All files (*.*)"),
        )
        if not chosen:
            log.info("Choose picture cancelled")
            return None
        path = _chosen_path(chosen)
        result = read_picture_file(path)
        log.info("Opened picture %s (%d bytes)", path, path.stat().st_size)
        return result

    @logged
    def load_state(self):
        return self._storage.load_state()

    @logged
    def save_state(self, state):
        self._storage.save_state(state)

    @logged
    def save_image(self, data_url, filename):
        """Ask the user where to save, then write the image. Return the path, or None if cancelled.

        The save dialog asks the user before it replaces a file of the same name.
        """
        data, kind = decode_image(data_url)
        chosen = self._ask(
            webview.FileDialog.SAVE,
            save_filename=safe_filename(filename, kind),
            file_types=(IMAGE_TYPES[kind][2],),
        )
        if not chosen:
            log.info("Save image cancelled")
            return None
        path = _chosen_path(chosen)
        allowed = (".png",) if kind == "png" else (".jpg", ".jpeg")
        if path.suffix.lower() not in allowed:
            path = path.with_name(f"{path.name}.{kind}")
        path.write_bytes(data)
        log.info("Saved %s image %s (%d bytes)", kind.upper(), path, len(data))
        return str(path)

    @logged
    def choose_export_folder(self, name):
        """Ask where to save a set of slides, and make a new folder there named after the set.

        Returns the new folder's path, or None if cancelled.
        """
        chosen = self._ask(webview.FileDialog.FOLDER)
        if not chosen:
            log.info("Save all slides cancelled")
            return None
        parent = _chosen_path(chosen)
        self._export_folder = new_folder(parent, safe_folder_name(name))
        log.info("Made slide folder %s", self._export_folder)
        return str(self._export_folder)

    @logged
    def save_export_image(self, data_url, filename):
        """Write one slide into the folder from choose_export_folder. Returns the file's path."""
        if self._export_folder is None:
            raise ValueError("Choose a folder first.")
        return str(write_new_image(self._export_folder, filename, data_url))


class CheckApi(Api):
    """The end-to-end check: file dialogs answer with fixed paths inside the work folder."""

    def __init__(self, storage: Storage, work: Path):
        super().__init__(storage)
        self._work = work

    def _ask(self, dialog, **options):
        if dialog == webview.FileDialog.FOLDER:
            return str(self._work / "out")
        if dialog == webview.FileDialog.SAVE:
            return str(self._work / "out" / options["save_filename"])
        wants_picture = any("Pictures" in kind for kind in options.get("file_types", ()))
        return str(next((self._work / "in").glob("*.png" if wants_picture else "*.txt")))

    def check_for_updates(self):
        return {"error": "The update check is off during the end-to-end check."}

    def open_release_page(self):
        return None

    def report_problem(self):
        return None

    def view_logs(self):
        return {"ok": True}

    def check_texts(self):
        return json.loads((self._work / "texts.json").read_text(encoding="utf-8"))

    def finish_check(self, result):
        """Write what the steps in the window found, then close the window."""
        failed = isinstance(result, dict) and "error" in result
        log.log(logging.ERROR if failed else logging.INFO, "End-to-end check finished: %s",
                result["error"] if failed else "ok")
        payload = {"ok": False, "error": result["error"]} if failed else {"ok": True, "value": result}
        (self._work / "result.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")
        # Closing from this call would wait on itself, so the window closes from another thread.
        threading.Thread(target=_close_check_window, args=(self._window,), daemon=True).start()


def _say(text: str) -> None:
    """Print if there is a console. A windowed Windows build has no sys.stdout."""
    if sys.stdout is not None:
        try:
            print(text, flush=True)
        except (OSError, ValueError):
            pass


def _load_toolkit() -> str:
    """Load the platform's web view toolkit, the part most likely to be missing from a build."""
    if sys.platform == "win32":
        from webview.platforms import winforms  # noqa: F401

        return "WinForms + WebView2"
    if sys.platform == "darwin":
        from webview.platforms import cocoa  # noqa: F401

        return "Cocoa + WKWebView"
    import gi

    gi.require_version("Gtk", "3.0")
    gi.require_version("WebKit2", "4.1")
    from gi.repository import GLib, Gtk, WebKit2  # noqa: F401

    # pywebview calls GLib.idle_add(function). That form comes from PyGObject's overrides, which a
    # build can leave out; without them the window never finishes loading.
    GLib.source_remove(GLib.idle_add(lambda: False))
    return "GTK + WebKitGTK"


def self_test() -> int:
    """Check the build loads its files and toolkit. Prints "Quotical vX.Y.Z" last and returns 0."""
    problems = []
    missing = [name for name in SELF_TEST_FILES if not (WEB_DIR / name).is_file()]
    if missing:
        problems.append(f"Missing interface files: {', '.join(missing)}")
    if not WINDOW_ICON.is_file():
        problems.append(f"Missing window icon: {WINDOW_ICON.name}")
    fonts = list((WEB_DIR / "fonts").rglob("*.woff2"))
    if len(fonts) < MIN_FONT_FILES:
        problems.append(f"Only {len(fonts)} font files, expected at least {MIN_FONT_FILES}")
    try:
        toolkit = _load_toolkit()
        _say(f"Toolkit: {toolkit}")
    except Exception as error:  # noqa: BLE001 - any failure here means the build is broken.
        problems.append(f"Window toolkit did not load: {error!r}")
    with tempfile.TemporaryDirectory(prefix="quotical-self-test-") as folder:
        try:
            storage = Storage(Path(folder))
            saved = storage.save_style({"name": "Self-test"})
            storage.save_state({"mode": "single"})
            if storage.list_styles()[0]["id"] != saved["id"] or storage.load_state() != {"mode": "single"}:
                problems.append("Styles or state did not read back")
            handler = app_log.TrimmedFileHandler(Path(folder) / app_log.LOG_NAME)
            handler.close()
        except Exception as error:  # noqa: BLE001
            problems.append(f"Data folder check failed: {error!r}")
    for problem in problems:
        _say(f"FAIL {problem}")
    _say(f"Fonts: {len(fonts)}")
    _say(f"Quotical v{__version__}")
    return 1 if problems else 0


def _close_check_window(window) -> None:
    """Close the check's window, then end the process. On macOS the app can stay running after a
    window is closed from another thread, so the check never relies on that."""
    time.sleep(1)  # Let pywebview hand the last call's result back before the window goes.
    window.destroy()
    time.sleep(3)
    app_log.end_session()
    os._exit(0)


def _watchdog(window, work: Path) -> None:
    time.sleep(E2E_TIMEOUT_SECONDS)
    if not (work / "result.json").exists():
        log.error("End-to-end check timed out after %d s", E2E_TIMEOUT_SECONDS)
        (work / "result.json").write_text(json.dumps({"ok": False, "error": "timed out"}), encoding="utf-8")
        _close_check_window(window)


def main() -> None:
    parser = argparse.ArgumentParser(description="Quotical")
    parser.add_argument("--debug", action="store_true", help="open the developer tools")
    parser.add_argument("--self-test", action="store_true", help="check the build loads, then exit")
    parser.add_argument("--e2e-check", metavar="FOLDER", help=argparse.SUPPRESS)
    args = parser.parse_args()

    if args.self_test:
        sys.exit(self_test())

    started = time.monotonic()
    if args.e2e_check:
        # Everything the check writes, including the data folder and log, stays in its work folder.
        work = Path(args.e2e_check).resolve()
        storage = Storage(work / "data")
        app_log.setup(storage.folder)
        api = CheckApi(storage, work)
    else:
        folder = data_dir()
        app_log.setup(folder)
        storage = Storage(folder)
        api = Api(storage)

    window = webview.create_window(
        "Quotical",
        url=str(WEB_DIR / "index.html"),
        js_api=api,
        width=1400,
        height=880,
        min_size=(1080, 680),
        background_color="#18181a",
    )
    api.attach(window)
    window.events.loaded += lambda: log.info(
        "Window loaded in %.1f s; %d screen(s)", time.monotonic() - started, len(webview.screens)
    )
    window.events.closed += app_log.end_session

    def on_start():
        log.info("Window toolkit: %s", getattr(webview, "guilib", None) and webview.guilib.__name__)
        if args.e2e_check:
            log.info("End-to-end check started")
            threading.Thread(target=_watchdog, args=(window, work), daemon=True).start()

    log.info("Starting window")
    webview.start(on_start, debug=args.debug, private_mode=True, icon=str(WINDOW_ICON))


if __name__ == "__main__":
    main()
