#!/usr/bin/env python3
"""Render still frames of a game's boot intro so you can check the layout without watching it.

    python3 IntroKit/preview.py AlienSlopes/Alien-Slopes.html
    python3 IntroKit/preview.py AlienSlopes/Alien-Slopes.html --times 1 2.3 3.4 4.5 5.6 --sizes 390x844 1440x900

Uses headless Google Chrome. Frames are drawn by calling the intro's own draw() at each time, so they are
exact. Prints the folder holding the PNGs and a contact sheet (sheet.png, needs Pillow). Any script error
shows up in red on the frame. Temporary files are cleaned up afterwards.
"""
import argparse
import pathlib
import shutil
import subprocess
import tempfile

TEST = """<script>addEventListener("load",()=>{const T=parseFloat(location.hash.slice(1));
const cv=document.querySelector("#arcadeIntro canvas"),W=innerWidth,H=innerHeight;cv.width=W;cv.height=H;const c=cv.getContext("2d");
try{for(let t=0;t<T;t+=0.1)__arcadeIntro.draw(c,W,H,t);__arcadeIntro.draw(c,W,H,T);}
catch(e){document.body.insertAdjacentHTML("beforeend","<pre style='position:fixed;top:60px;left:0;z-index:99999;color:red;background:#fff'>"+e.stack+"</pre>");}});</script>"""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("game")
    ap.add_argument("--times", nargs="+", type=float, default=[0.9, 2.0, 3.4, 4.5, 5.6])
    ap.add_argument("--sizes", nargs="+", default=["390x844", "1440x900", "844x390"])
    a = ap.parse_args()
    game = pathlib.Path(a.game).resolve()
    html = game.read_text(encoding="utf-8")
    if "intro.start();" not in html:
        raise SystemExit("No intro found (expected 'intro.start();' in the game file).")
    i = html.rindex("  intro.start();")
    html = html[:i] + html[i:].replace("  intro.start();\n", "", 1)  # draw stills instead of playing live
    ends = [html.rfind(tag) for tag in ("</body>", "</html>")]
    j = min(x for x in ends if x != -1)
    test = game.with_name("__introtest.html")  # next to the game so its relative paths still work
    test.write_text(html[:j] + TEST + html[j:], encoding="utf-8")
    out = pathlib.Path(tempfile.mkdtemp(prefix="intro-preview-"))
    profile = pathlib.Path(tempfile.mkdtemp(prefix="intro-chrome-"))
    shots = []
    try:
        for size in a.sizes:
            for t in a.times:
                png = out / f"{size}_{t:.1f}.png"
                subprocess.run(["google-chrome", "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={profile}",
                                f"--window-size={size.replace('x', ',')}", "--virtual-time-budget=400", f"--screenshot={png}",
                                f"{test.as_uri()}#{t}"], capture_output=True, timeout=60)
                shots.append(png)
    finally:
        test.unlink(missing_ok=True)
        shutil.rmtree(profile, ignore_errors=True)
    try:
        from PIL import Image
        rows = []
        for size in a.sizes:
            ims = [Image.open(out / f"{size}_{t:.1f}.png") for t in a.times]
            k = 360 / max(ims[0].size)
            rows.append([im.resize((int(im.size[0] * k), int(im.size[1] * k))) for im in ims])
        w = max(sum(im.size[0] + 6 for im in r) for r in rows)
        h = sum(r[0].size[1] + 6 for r in rows)
        sheet = Image.new("RGB", (w, h), "white")
        y = 0
        for r in rows:
            x = 0
            for im in r:
                sheet.paste(im, (x, y))
                x += im.size[0] + 6
            y += r[0].size[1] + 6
        sheet.save(out / "sheet.png")
    except ImportError:
        pass
    print(out)


if __name__ == "__main__":
    main()
