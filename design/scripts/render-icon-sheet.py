# Renders every icon in src/icons/sarryIcons.ts big + at 20/24 px into
# design/icons/sarry-icons-sheet.png (headless Edge), to check the icons look like ONE set.
# Run from the project folder: python design/scripts/render-icon-sheet.py
import os, re, subprocess

SRC = "src/icons/sarryIcons.ts"
DIR = os.path.abspath("design/icons") + "/"
src = open(SRC, encoding="utf-8").read()
body = src[src.index("SARRY_ICONS = {"):src.index("} as const")]
icons = []
for m in re.finditer(r"^\s*\"?([a-z-]+)\"?:\s*((?:\s*'[^']*'\s*\+?)+),", body, re.M):
    icons.append((m.group(1), "".join(re.findall(r"'([^']*)'", m.group(2)))))

OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
cells = ""
for name, inner in icons:
    cells += f'<div class="c"><div class="big">{OPEN}{inner}</svg></div><div class="row"><span style="width:24px;height:24px">{OPEN}{inner}</svg></span><span style="width:20px;height:20px">{OPEN}{inner}</svg></span></div><p>{name}</p></div>'
html = f'''<html><head><style>
body{{margin:0;background:#fff;font:13px sans-serif;color:#1b1e1d}}
.g{{display:grid;grid-template-columns:repeat(5,200px);gap:0}}
.c{{border:1px solid #eee;padding:10px;display:grid;justify-items:center;gap:6px}}
.big{{width:120px;height:120px;background:#f3f6f4;color:#1f8a50}}
.big svg{{width:100%;height:100%}}
.row{{display:flex;gap:10px;align-items:center}} .row span svg{{width:100%;height:100%}} .row span{{display:inline-block}}
p{{margin:0}}
</style></head><body><div class="g">{cells}</div></body></html>'''
open(DIR + "iconsheet.html", "w", encoding="utf-8").write(html)
rows = (len(icons) + 4) // 5
edge = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
subprocess.run([edge, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                f"--screenshot={DIR}sarry-icons-sheet.png", f"--window-size=1000,{rows * 200 + 10}",
                "file:///" + DIR + "iconsheet.html"], timeout=60)
os.remove(DIR + "iconsheet.html")  # only the picture is kept
print(len(icons), "icons")
