"""Build the Pages version of README.md after node tools/pages.mjs.

This version can contain an iframe. The GitHub repository uses a linked still.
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
text, embeds = re.subn(
    r'^\[!\[Open the interactive development journal.*$',
    '<iframe id="journey" loading="lazy" title="Interactive development journey" src="./DEVELOPMENT-JOURNEY.html"></iframe>',
    text, flags=re.M)
assert videos == embeds == 1
text = text.replace('The preview above links to the interactive version on GitHub Pages.',
                    'Scroll inside the journal to explore the full story, or open it in a separate tab.')
body = markdown.markdown(text, extensions=['tables', 'fenced_code', 'sane_lists'])
body = re.sub(r'href="((?:docs/|public/|tools/)[^"]+)"', r'href="' + repo + r'blob/main/\1"', body)
body = body.replace('<table>', '<div class="table"><table>').replace('</table>', '</table></div>')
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
details{padding:15px;border:1px solid #3a494b}nav{font:14px monospace}
@media(max-width:640px){:root{font-size:16px}td,th{font-size:14px;padding:6px}}
</style>
<nav><a href="./">Play</a> &nbsp; / &nbsp; <a href="#journey">Interactive journal</a> &nbsp; / &nbsp; <a href="__REPO__#readme">GitHub</a></nav>
<main>""".replace('__REPO__', repo) + body + '</main></html>\n'
(root/'README.html').write_bytes(page.encode('utf-8'))
