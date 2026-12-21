"""End-to-end check of Quotical: quote, post and carousel images through the real window and canvas.

It starts the app with --e2e-check, which opens the normal window but keeps all data, the log
and every saved file inside a new work folder, and answers file dialogs with files in that folder.
In the window it types made-up text, picks styles, sizes and formats, saves a quote image as PNG
and JPG, saves a custom style, sets a post picture from a file, saves, uses and deletes post
profiles, opens a text file for the carousel
and saves all its slides (the steps are in quotical/web/js/check.js). Then it checks each file on disk: type, pixel size, that something was
drawn, that the inputs were not changed, and what the data folder and log file hold.
Standard library only, so it runs on any test machine.

Usage:
  python scripts/check_e2e.py --app <Quotical executable or .app> [--work <new empty folder>]
  python scripts/check_e2e.py --app "python -m quotical"       (run from source)
  python scripts/check_e2e.py --prepare --work <folder>          (only write the inputs, then start
      <app> --e2e-check <folder> yourself, for example on a Windows desktop session)
  python scripts/check_e2e.py --verify --work <folder>           (check a folder the app has run in)
Leave out --work to use a new temporary folder.
"""

import argparse
import hashlib
import json
import shlex
import shutil
import struct
import subprocess
import sys
import tempfile
import time
import zlib
from pathlib import Path

# --- Fill in for this app ----------------------------------------------------------------------------
APP_NAME = "Quotical"
# Made-up sample content only. The words are checked for in the log, which must never hold them.
QUOTE = "A made-up line for the end-to-end check."
AUTHOR = "Test Author"
POST_NAME = "Sample Person"
OTHER_NAME = "Second Sample"
POST_TEXT = "A made-up post for the end-to-end check."
STYLE_NAME = "E2E check style"
ARTICLE_TITLE = "check-article"
ARTICLE = (
    "The first part of a made-up article. It has *some emphasis* and **some bold text**.\n\n"
    "[slide]\n\nThe second part of the article. It is short on purpose.\n\n"
    "[slide]\n\nThe third and last part of the article."
)
TIMEOUT_SECONDS = 240
# -----------------------------------------------------------------------------------------------------

failures = []


def check(name, ok, detail=""):
    """Print PASS or FAIL for one step and remember failures."""
    print(("PASS " if ok else "FAIL ") + name + (f" -- {detail}" if detail and not ok else ""))
    if not ok:
        failures.append(name)


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def make_work_folder(path):
    """Use a new temporary folder, or the given one only if it's new or empty, so real files are never touched."""
    if path is None:
        return Path(tempfile.mkdtemp(prefix="check_e2e_"))
    work = Path(path)
    if work.exists() and any(work.iterdir()):
        sys.exit(f"Work folder must be new or empty: {work}")
    work.mkdir(parents=True, exist_ok=True)
    return work


def png_bytes(width, height, pixel):
    """A small PNG made here, so no sample file is needed. pixel(x, y) returns (r, g, b)."""
    rows = b"".join(b"\x00" + b"".join(bytes(pixel(x, y)) for x in range(width)) for y in range(height))

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b"")


def png_info(data):
    """Return (width, height, distinct colours in a sample of pixels) for an 8-bit RGB or RGBA PNG."""
    width, height, depth, colour = struct.unpack(">IIBB", data[16:26])
    channels = {2: 3, 6: 4}.get(colour)
    if depth != 8 or channels is None:
        return width, height, None
    raw, pos = b"", 8
    while pos < len(data):
        length, kind = struct.unpack(">I4s", data[pos : pos + 8])
        if kind == b"IDAT":
            raw += data[pos + 8 : pos + 8 + length]
        pos += 12 + length
    raw = zlib.decompress(raw)
    stride = width * channels
    previous = bytearray(stride)
    colours = set()
    for y in range(height):
        start = y * (stride + 1)
        kind, line = raw[start], bytearray(raw[start + 1 : start + 1 + stride])
        for i in range(stride):
            left = line[i - channels] if i >= channels else 0
            up, corner = previous[i], previous[i - channels] if i >= channels else 0
            if kind == 1:
                line[i] = (line[i] + left) & 255
            elif kind == 2:
                line[i] = (line[i] + up) & 255
            elif kind == 3:
                line[i] = (line[i] + (left + up) // 2) & 255
            elif kind == 4:
                p = left + up - corner
                pa, pb, pc = abs(p - left), abs(p - up), abs(p - corner)
                line[i] = (line[i] + (left if pa <= pb and pa <= pc else up if pb <= pc else corner)) & 255
        if y % 7 == 0:
            colours.update(bytes(line[i : i + 3]) for i in range(0, stride, channels * 3))
        previous = line
    return width, height, len(colours)


def jpeg_size(data):
    """Return (width, height) from a JPEG's frame header, or None."""
    pos = 2
    while pos < len(data) - 9:
        if data[pos] != 0xFF:
            return None
        marker, length = data[pos + 1], struct.unpack(">H", data[pos + 2 : pos + 4])[0]
        if marker in (0xC0, 0xC1, 0xC2):
            height, width = struct.unpack(">HH", data[pos + 5 : pos + 9])
            return width, height
        pos += 2 + length
    return None


def check_png(name, path, size):
    data = path.read_bytes()
    check(f"{name} is a PNG", data.startswith(b"\x89PNG\r\n\x1a\n"))
    width, height, colours = png_info(data)
    check(f"{name} is {size[0]} x {size[1]} px", (width, height) == tuple(size), f"{width} x {height}")
    check(f"{name} has a drawing, not one flat colour", colours is not None and colours > 20, f"{colours} colours")


def prepare(work):
    (work / "in").mkdir()
    (work / "out").mkdir()
    (work / "in" / f"{ARTICLE_TITLE}.txt").write_text(ARTICLE, encoding="utf-8")
    (work / "in" / "picture.png").write_bytes(png_bytes(64, 64, lambda x, y: (x * 4, y * 4, 160)))
    texts = {"quote": QUOTE, "author": AUTHOR, "style": STYLE_NAME, "postName": POST_NAME, "postText": POST_TEXT,
             "otherName": OTHER_NAME}
    (work / "texts.json").write_text(json.dumps(texts), encoding="utf-8")
    hashes = {p.name: sha(p) for p in (work / "in").iterdir()}
    (work / "inputs.json").write_text(json.dumps(hashes), encoding="utf-8")


def app_command(app, work):
    path = Path(app)
    if path.suffix == ".app":
        return [str(path / "Contents" / "MacOS" / APP_NAME), "--e2e-check", str(work)]
    if path.exists():
        return [str(path), "--e2e-check", str(work)]
    return [*shlex.split(app), "--e2e-check", str(work)]


def verify(work):
    result_path = work / "result.json"
    if not result_path.exists():
        check("The app wrote result.json", False, "no result; the app did not finish")
        return
    result = json.loads(result_path.read_text(encoding="utf-8"))
    check("Steps in the window ran without an error", result.get("ok"), result.get("error", ""))
    value = result.get("value") or {}
    if isinstance(value, str):
        value = json.loads(value)
    for line in value.get("status", []):
        print(f"     status: {line}")
    check("No script errors in the window", not value.get("errors"), value.get("errors"))
    check("Version label shows", str(value.get("version", "")).startswith("v"), value.get("version"))
    check("View Logs button shows in the desktop window", value.get("viewLogsShown") is True)
    check("Style gallery has styles", (value.get("styleCount") or 0) >= 10, value.get("styleCount"))

    out = work / "out"
    pngs = sorted(p for p in out.glob("*.png"))
    jpgs = sorted(out.glob("*.jpg"))
    folders = [p for p in out.iterdir() if p.is_dir()]
    check("Two PNG images (quote, post) and one JPG saved", len(pngs) == 2 and len(jpgs) == 1,
          [p.name for p in out.iterdir()])
    # The quote is Square and the post Portrait, so the pixel size tells them apart.
    quote_png = next((p for p in pngs if png_info(p.read_bytes())[:2] == tuple(value.get("quoteSize") or ())), None)
    post_png = next((p for p in pngs if p != quote_png), None)
    if quote_png and value.get("quoteSize"):
        check_png("Quote PNG", quote_png, value["quoteSize"])
    else:
        check("Quote PNG found", False, [p.name for p in pngs])
    if post_png and value.get("postSize"):
        check_png("Post PNG", post_png, value["postSize"])
    if jpgs and value.get("quoteSize"):
        data = jpgs[0].read_bytes()
        check("Quote JPG is a JPEG", data.startswith(b"\xff\xd8\xff"))
        size = jpeg_size(data)
        check("Quote JPG is the same size as the PNG", size == tuple(value["quoteSize"]), size)
        check("Quote JPG is not empty", len(data) > 10_000, f"{len(data)} bytes")

    check("Slides went into one new folder named after the file", len(folders) == 1
          and folders[0].name == ARTICLE_TITLE, [p.name for p in folders])
    if folders:
        slides = sorted(folders[0].glob("*.png"))
        expected = value.get("slides") or 0
        check("Every slide was saved", expected >= 3 and len(slides) == expected,
              f"{len(slides)} files, {expected} slides")
        check("Slides are numbered from 01", bool(slides) and slides[0].stem.endswith("-01"),
              slides[0].name if slides else "")
        for slide in slides[:1]:
            check_png("First slide", slide, value.get("slideSize") or (0, 0))
        check("Slides differ from each other", len({sha(s) for s in slides}) == len(slides))

    hashes = json.loads((work / "inputs.json").read_text(encoding="utf-8"))
    check("Input files are unchanged", all(sha(work / "in" / n) == h for n, h in hashes.items()))

    data = work / "data"
    styles = json.loads((data / "styles.json").read_text(encoding="utf-8")) if (data / "styles.json").exists() else []
    check("Custom style saved to styles.json", any(s.get("name") == STYLE_NAME for s in styles),
          [s.get("name") for s in styles])
    check("A profile fills in the picture and name", value.get("profileFilled") is True)
    check("Deleting a profile removes it from the list", value.get("profilesLeft") == 1, value.get("profilesLeft"))
    profiles_file = data / "profiles.json"
    profiles = json.loads(profiles_file.read_text(encoding="utf-8")) if profiles_file.exists() else []
    check("Only the kept profile is in profiles.json", [p.get("name") for p in profiles] == [POST_NAME]
          and profiles[0].get("avatar", "").startswith("data:image/png"), [p.get("name") for p in profiles])
    state = json.loads((data / "state.json").read_text(encoding="utf-8")) if (data / "state.json").exists() else {}
    check("Saved work written to state.json", state.get("mode") == "carousel", state.get("mode"))
    check("Saved work holds the quote", QUOTE in json.dumps(state))

    log_file = data / f"{APP_NAME}.log"
    text = log_file.read_text(encoding="utf-8") if log_file.exists() else ""
    check("Log file written in the data folder", bool(text))
    check("Log has the session header", f"{APP_NAME} " in text and "System: " in text)
    check("Log records the saves", text.count("Saved PNG image") == 2 and "Saved JPG image" in text
          and "Saved " in text and "slides (PNG" in text)
    check("Log records the files opened", "Opened text file" in text and "Opened picture" in text)
    check("Log has no errors", " ERROR " not in text, [ln for ln in text.splitlines() if " ERROR " in ln][:3])
    check("Log holds none of the typed text", all(s not in text for s in (QUOTE, POST_TEXT, POST_NAME, OTHER_NAME, ARTICLE[:30])))
    check("Log hides the home folder", str(Path.home()) not in text)
    check("Log ends the session", text.rstrip().endswith("Session ended"), text.splitlines()[-1:] if text else "")


parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
parser.add_argument("--app", help="The app: an executable, a .app, or a command such as 'python -m quotical'")
parser.add_argument("--work", help="New or empty work folder; default is a new temporary folder")
parser.add_argument("--prepare", action="store_true", help="Only write the inputs into the work folder")
parser.add_argument("--verify", action="store_true", help="Only check a work folder the app has run in")
args = parser.parse_args()

if args.verify:
    if not args.work:
        sys.exit("--verify needs --work")
    work = Path(args.work)
else:
    work = make_work_folder(args.work)
    prepare(work)
    print(f"Work folder: {work}")
    if args.prepare:
        print(f"Now start: {APP_NAME} --e2e-check {work}")
        sys.exit(0)
    if not args.app:
        sys.exit("Give --app, or use --prepare")
    started = time.monotonic()
    try:
        subprocess.run(app_command(args.app, work), timeout=TIMEOUT_SECONDS, check=False)
    except subprocess.TimeoutExpired:
        check("App finished in time", False, f"{TIMEOUT_SECONDS} s")
    print(f"App ran for {time.monotonic() - started:.1f} s")

verify(work)
print(f'RESULT: {"FAIL" if failures else "PASS"} ({len(failures)} failed)')
if not failures and not args.work and not args.verify:
    shutil.rmtree(work, ignore_errors=True)
sys.exit(1 if failures else 0)
