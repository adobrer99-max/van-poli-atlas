"""The Dobrer Kit pieces the atlas can use, read from a copy of the kit beside this one:

    python3 build.py --kit ../dobrer-kit ...

The kit is a private toolkit and this repository is public under the GPL, so none
of its code is kept here. A build without --kit still has the atlas's whole look
and every figure; it leaves out the seat chart, the phone ranking, the word help
and the display choices, which src/gd-app-kit.js adds only when they are there.

Each file becomes a function with its own names, and the pieces go on
window.DobrerKit. Anything this doesn't understand stops the build."""
import os
import re
import subprocess

PIECES = (("viz", "packages/viz/index.js"), ("play", "packages/motion/play.js"),
          ("lists", "packages/lists/index.js"), ("reader", "packages/reader/index.js"),
          ("comfort", "packages/comfort/index.js"), ("dayNight", "packages/dom-ui/day-night.js"))
STYLES = ("packages/viz/viz.css", "packages/motion/stage.css", "packages/lists/lists.css",
          "packages/reader/reader.css", "packages/comfort/comfort.css")
IMPORT = re.compile(r"^import \{([^}]*)\} from '(\./[\w./-]+\.js)';[ \t]*$", re.M)
EXPORT = re.compile(r"^export (const|function) (\w+)", re.M)


def _read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def _add(path, done, out):
    """Write path's imports first, then path itself. done maps a file to its number."""
    path = os.path.normpath(path)
    if path in done:
        return done[path]
    source, uses = _read(path), []
    for names, other in IMPORT.findall(source):
        uses.append(f"const {{{names}}} = m{_add(os.path.join(os.path.dirname(path), other), done, out)};")
    body = IMPORT.sub("", source)
    names = [m.group(2) for m in EXPORT.finditer(body)]
    body = EXPORT.sub(r"\1 \2", body)
    if not names or re.search(r"^\s*(import|export)\b", body, re.M):
        raise SystemExit(f"{path} is written in a way tools/kit_bundle.py doesn't know; update it.")
    if "</script" in body.lower():
        raise SystemExit(f"{path} contains a closing script tag and cannot be inlined.")
    done[path] = len(done)
    out.append(f"const m{done[path]} = (() => {{\n" + "\n".join(uses) + body.strip()
               + f"\nreturn {{{', '.join(names)}}};\n}})();")
    return done[path]


def bundle(kit):
    """(script, stylesheet, commit) from the kit in this folder."""
    if not os.path.isfile(os.path.join(kit, "packages/viz/index.js")):
        raise SystemExit(f"--kit {kit} is not a copy of the Dobrer Kit.")
    done, out, given = {}, [], []
    for name, file in PIECES:
        given.append(f"{name}: m{_add(os.path.join(kit, file), done, out)}.{name}")
    script = ("(() => {\n'use strict';\n" + "\n".join(out)
              + f"\nwindow.DobrerKit = Object.freeze({{{', '.join(given)}}});\n}})();")
    styles = "\n".join(_read(os.path.join(kit, f)) for f in STYLES)
    commit = subprocess.run(("git", "-C", kit, "rev-parse", "--short", "HEAD"), capture_output=True, text=True).stdout.strip()
    return script, styles, commit
