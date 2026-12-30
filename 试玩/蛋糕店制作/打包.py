"""从同一份源文件生成可直开的单页和可安装的离线 Web App。"""
from pathlib import Path
import argparse
import base64
import hashlib
import json
import re

HERE = Path(__file__).resolve().parent
VERSION = '1.1.0'
CODE = {
    'FAIR': '市集计划.js', 'STORE11': '市集进度.js', 'PLAY11': '市集柜台.js',
    'CASH11': '新收银.js', 'FAIRSTYLE': '市集.css', 'MAP11': '市集纪念册.js',
    'BOOK': '订单簿.js', 'BOOKSTYLE': '小票.css', 'IPAD': '平板.css', 'RULES': '订单规则.js',
    'FLOWSTYLE': '柜台流程.css', 'MOVES':'拖放.js', 'PACK': '装盒.js', 'GIFTS':'封盒.js', 'BAKESTYLE':'点心柜台.css',
    'PASS':'柜台动作.js','PASSSTYLE':'柜台动作.css',
    'GALA':'星光庆典.js','GALASTYLE':'星光庆典.css','GALAART':'星光舞台.html',
    'SCENE':'客人点单.js', 'SCENESTYLE':'客人点单.css',
    'PAIRING':'搭配.js', 'PAIRSTYLE':'搭配.css',
    'HANDSON':'动手摆.js', 'HANDSTYLE':'小店长.css',
    'PLAY': '柜台交互.js', 'COACH': '粥粥提示.js', 'PLAN': '开店计划.js', 'CAREER': '营业.js',
    'MOBILE': '手机.css', 'SHOPSTYLE': '开店.css', 'VALID': '存档检查.js', 'LOCAL': '进度.js', 'INSTALL': '离线安装.js'
}
ASSETS = {
    'VISITORS': 'visitors.webp', 'PLACES': 'places.webp', 'BG': 'counter.webp', 'SPR': 'kitten.webp', 'CUSTOMERS': 'cakes.webp',
    'EXTRA': 'flavors.webp', 'GUESTS': 'friends.webp', 'WINDOW': 'window.webp'
}
ICONS = [180, 192, 512]
PAPER = HERE.parents[1] / 'output' / 'pdf' / '猫咪蛋糕店-通关试卷.pdf'
META = """<meta name="theme-color" content="#fff3d4">
<meta name="apple-mobile-web-app-title" content="猫咪蛋糕店">
<meta name="mobile-web-app-capable" content="yes">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="./icon-180.png">
<link rel="icon" sizes="192x192" href="./icon-192.png">"""


def read(name):
    return (HERE / name).read_text(encoding='utf-8')


def hash_file(data):
    return hashlib.sha256(data).hexdigest()


def publish(path, data):
    path.parent.mkdir(exist_ok=True, parents=True)
    temp = path.with_name('.' + path.name + '.tmp')
    temp.write_bytes(data)
    temp.replace(path)


def website(version=VERSION, standalone=False, lab=False):
    html = read('柜台.html').replace('@@LAB@@', 'true' if lab else 'false')
    for tag, name in CODE.items():
        html = html.replace('@@' + tag + '@@', read(name))
    # 学生卷可以在断网时领取，答案只保留在单独的家长页。
    paper = PAPER.read_bytes()
    if not paper.startswith(b'%PDF-') or not paper.rstrip().endswith(b'%%EOF'):
        raise ValueError('通关试卷不是有效的 PDF 文件')
    html = html.replace('@@PAPER@@', base64.b64encode(paper).decode('ascii'))
    html = html.replace('@@PWAHEAD@@', '' if standalone else META)
    html = html.replace('@@VERSION@@', version)
    files = {}
    for tag, name in ASSETS.items():
        data = (HERE / 'webp' / name).read_bytes()
        target = './' + name
        if standalone:
            kind = 'image/webp'
            target = 'data:' + kind + ';base64,' + base64.b64encode(data).decode('ascii')
        else:
            files[name] = data
        html = html.replace('@@' + tag + '@@', target)
    html = html.replace('@@WEBAPP@@', 'false' if standalone else 'true')
    if '@@' in html:
        raise ValueError('模板中还有未打包的资源')
    files['index.html'] = html.encode()
    if standalone:
        return files

    for size in ICONS:
        name = f'icon-{size}.png'
        files[name] = (HERE / 'icons' / name).read_bytes()
    manifest = {
        'id': './', 'start_url': './', 'scope': './', 'display': 'standalone', 'lang': 'zh-CN',
        'name': '猫咪蛋糕店 · 数学拾光', 'short_name': '猫咪蛋糕店',
        'background_color': '#fff3d4', 'theme_color': '#fff3d4',
        'icons': [{'src': f'./icon-{s}.png', 'sizes': f'{s}x{s}', 'type': 'image/png'} for s in ICONS]
    }
    files['manifest.webmanifest'] = json.dumps(manifest, ensure_ascii=False, indent=2).encode()
    if not lab:
        # 选关只用内存，不接触完整小店的进度。
        files['try.html'] = files['index.html'].replace(b'const LAB=false;', b'const LAB=true;')
    sums = json.dumps({name: hash_file(data) for name, data in sorted(files.items())}, sort_keys=True)
    template = read('离线缓存.js')
    revision = hash_file((sums + template).encode())[:16]
    worker = template.replace('@@FILES@@', sums).replace('@@REVISION@@', revision).replace('@@VERSION@@', version)
    files['sw.js'] = worker.encode()
    return files


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=HERE.parent / '猫咪蛋糕店' / 'index.html')
    parser.add_argument('--pwa', type=Path, help='同时打包离线应用到指定目录')
    parser.add_argument('--pwa-only', action='store_true')
    parser.add_argument('--version', default=VERSION)
    args = parser.parse_args()
    if not re.fullmatch(r'[A-Za-z0-9._-]{1,32}', args.version):
        parser.error('版本号格式不正确')
    if not args.pwa_only:
        publish(args.output, website(args.version, True)['index.html'])
        publish(args.output.parent / '市集选关试玩.html', website(args.version, True, True)['index.html'])
        print('已生成完整小店和选关试玩', args.output)
    if args.pwa or args.pwa_only:
        dest = args.pwa or HERE.parent / '家庭应用'
        files = website(args.version)
        for name, data in files.items():
            publish(dest / name, data)
        print('已生成离线应用', dest, args.version, len(files), '个文件')


if __name__ == '__main__':
    main()
