"""Refresh the rubric's About/Projects entry files from the editable main page."""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
source = (root/'index.html').read_text(encoding='utf-8')
assert 'data-entry="home"' in source
for page in ('about','projects'):
    output = source.replace('data-entry="home"',f'data-entry="{page}"',1)
    output = re.sub(r'(<title>)(.*?)(</title>)',lambda m:m[1]+m[2]+' | '+page.title()+m[3],output,count=1)
    (root/f'{page}.html').write_text(output,encoding='utf-8')
    print(f'Refreshed {page}.html.')
