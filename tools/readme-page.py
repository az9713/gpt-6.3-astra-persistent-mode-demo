"""Build the Pages version of README.md after node tools/pages.mjs.

Both editions keep the linked previews. Pages also embeds the live journal.
Requires Python-Markdown 3.8.2.
"""
from pathlib import Path
import re
import markdown

root = Path('review/site')
base = 'https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/'
repo = 'https://github.com/az9713/gpt-6.3-astra-persistent-mode-demo/'
text = Path('README.md').read_text(encoding='utf-8')
text = text.replace(base, './')
text, videos = re.subn(
    r'^https://github.com/user-attachments/assets/[a-f0-9-]+$',
    '<video controls playsinline preload="none" poster="evidence/views/07-causeway-bay.jpg" src="media/island-westbound.mp4"></video>',
    text, flags=re.M)
assert videos == 1
text = text.replace('./README.html#journey', '#journey')
# GitHub renders Markdown inside details automatically. Python-Markdown needs
# the explicit attribute for tables, code blocks and links inside each panel.
text = text.replace('<details>', '<details markdown="1">')
body = markdown.markdown(text, extensions=['tables', 'fenced_code', 'sane_lists', 'md_in_html', 'toc'])
body = re.sub(r'href="((?:docs/|public/|tools/)[^"]+)"', r'href="' + repo + r'blob/main/\1"', body)
body = body.replace('<table>', '<div class="table"><table>').replace('</table>', '</table></div>')
body += """
<h2>Interactive development journal</h2>
<p>Scroll inside the journal or <a href="./DEVELOPMENT-JOURNEY.html">open the full article</a>.</p>
<iframe id="journey" loading="lazy" title="Interactive development journey" src="./DEVELOPMENT-JOURNEY.html"></iframe>
"""
page = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Island Westbound · README with the live development journey</title>
<style>
:root{color-scheme:dark;background:#101618;color:#e7ece9;font:17px/1.64 system-ui,sans-serif}
body{width:min(1080px,92%);margin:2em auto 6em;overflow-wrap:anywhere}
a,summary{color:#8ce2d3;text-underline-offset:.2em}summary{cursor:pointer}
h1,h2{font:clamp(34px,5vw,62px)/1.14 Georgia,serif;letter-spacing:-.025em}
h2{font-size:clamp(28px,3vw,38px);margin:1.5em 0 .7em;border-top:1px solid #3a494b;padding-top:1em}
h2 a{color:#f9d17a;text-decoration:none}
img,video,iframe{display:block;width:100%;border:0}
iframe{height:86vh;height:86dvh;outline:1px solid #495856;scroll-margin:6vh}
.table{overflow:auto}table{width:100%;font-size:15px}td,th{padding:12px;text-align:left;border-bottom:1px solid #3a494b;vertical-align:top}
th,code{color:#ffd15e}pre{white-space:pre-wrap;padding:20px;background:#1b2629}
details{padding:14px 16px;border:1px solid #3a494b;margin:.6em 0}nav{font:14px monospace}
summary{font-weight:600}h2,h3{scroll-margin-top:1em}
#development-journey + .table table{table-layout:fixed}
#development-journey + .table td:has(img){vertical-align:middle}
@media(max-width:640px){:root{font-size:16px}td,th{font-size:14px;padding:6px}}
</style>
<nav><a href="./">Play</a> &nbsp; / &nbsp; <a href="#journey">Interactive journal</a> &nbsp; / &nbsp; <a href="__REPO__#readme">GitHub</a></nav>
<main>""".replace('__REPO__', repo) + body + '</main></html>\n'
(root/'README.html').write_bytes(page.encode('utf-8'))
