"""生成单文件试玩版。只内联本目录的游戏代码和指定插画。"""
from pathlib import Path
import argparse
import base64

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=here.parent / '猫咪蛋糕店' / 'index.html')
out = parser.parse_args().output
html = (here / '柜台.html').read_text(encoding='utf-8')
for tag, name in [('BOOK', '订单簿.js'), ('BOOKSTYLE', '小票.css'), ('IPAD', '平板.css'), ('RULES', '订单规则.js'), ('PLAY', '柜台交互.js'), ('COACH', '粥粥提示.js')]:
    html = html.replace('@@' + tag + '@@', (here / name).read_text(encoding='utf-8'))
for tag, name in [('BG', '店面'), ('SPR', '../制作/粥粥和蛋糕'),
                  ('CUSTOMERS', '客人和巧克力'), ('EXTRA', '六种新口味'), ('GUESTS', '四位新客人')]:
    data = base64.b64encode((here / (name + '.png')).read_bytes()).decode('ascii')
    html = html.replace('@@' + tag + '@@', 'data:image/png;base64,' + data)
assert '@@' not in html, '模板中还有未打包的资源'
out.parent.mkdir(exist_ok=True, parents=True)
temp = out.with_suffix('.html.tmp')
temp.write_text(html, encoding='utf-8')
temp.replace(out)
print('已生成', out)
