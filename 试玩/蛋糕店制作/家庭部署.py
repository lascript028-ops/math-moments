"""按需启动家庭局域网 HTTPS，只提供内存中已打包的游戏，另可临时分发家庭公钥证书。"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from subprocess import run
from contextlib import ExitStack
from datetime import datetime, timedelta
from threading import Thread
from ipaddress import ip_address, ip_network, IPv4Address
import argparse
import hashlib
import html
import os
import re
import secrets
import socket
import ssl
import sys
import time
import tempfile

from 打包 import website, HERE, VERSION
from 家庭证书 import ensure, context

BASE = Path.home() / 'Library' / 'Application Support' / 'MathMoments'
PRIVATE = [ip_network(n) for n in ['192.168.0.0/16', '10.0.0.0/8', '172.16.0.0/12']]
MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
        '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp',
        '.cer': 'application/x-x509-ca-cert'}
POLICY = ("default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; "
          "style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src 'self'; "
          "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")


def output(*args):
    return run(args, capture_output=True, text=True).stdout.strip()


def network():
    name = output('/usr/sbin/scutil', '--get', 'LocalHostName').lower()
    if not re.fullmatch('[a-z0-9-]{1,63}', name):
        raise RuntimeError('请先检查 Mac 的本地网络名称。')
    route = output('/sbin/route', '-n', 'get', 'default')
    primary = re.search(r'interface:\s+(en\d+)', route)
    interfaces = ([primary[1]] if primary else []) + [f'en{i}' for i in range(12)]
    for iface in dict.fromkeys(interfaces):
        raw = output('/sbin/ifconfig', iface)
        if 'status: inactive' in raw:
            continue
        for addr, mask in re.findall(r'inet (\d+\.\d+\.\d+\.\d+) netmask 0x([0-9A-Fa-f]+)', raw):
            subnet = ip_network(addr+'/'+str(IPv4Address(int(mask, 16))), strict=False)
            if any(subnet.subnet_of(home) for home in PRIVATE):
                return name+'.local', addr, subnet
    raise RuntimeError('未发现家庭局域网。请先让 Mac 连上可信任的家庭网络。')


class HomeServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, address, subnet, hosts, files, tls=None, deadline=None):
        self.subnet = subnet
        self.hosts = hosts
        self.files = files
        self.tls = tls
        self.deadline = deadline
        super().__init__(address, Handler)

    def verify_request(self, request, client_address):
        return ip_address(client_address[0]) in self.subnet

    def finish_request(self, request, client_address):
        request.settimeout(12)
        try:
            if self.tls:
                with self.tls.wrap_socket(request, server_side=True) as conn:
                    super().finish_request(conn, client_address)
            else:
                super().finish_request(request, client_address)
        except (ssl.SSLError, TimeoutError, ConnectionError):
            pass


class Handler(BaseHTTPRequestHandler):
    server_version = 'CakeShop'
    sys_version = ''

    def log_message(self, *args):
        pass

    def do_GET(self):
        self.serve(True)

    def do_HEAD(self):
        self.serve(False)

    def serve(self, body):
        srv = self.server
        target = urlsplit(self.path)
        name = target.path[1:] if target.path.startswith('/') else None
        if name == '':
            name = 'index.html'
        if (self.headers.get('Host', '').lower() not in srv.hosts or target.scheme or target.netloc or
                name not in srv.files or (srv.deadline and time.monotonic() >= srv.deadline)):
            self.send_error(404)
            return
        data = srv.files[name]
        self.send_response(200)
        self.send_header('Content-Type', MIME[Path(name).suffix])
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Permissions-Policy', 'microphone=(), camera=(), geolocation=()')
        self.send_header('Content-Security-Policy', POLICY)
        if name.endswith('.cer'):
            self.send_header('Content-Disposition', 'attachment; filename="MathMoments.cer"')
        self.end_headers()
        if body:
            self.wfile.write(data)
        if name in ('index.html', 'sw.js') or name.endswith('.cer'):
            print(datetime.now().strftime('%H:%M:%S'), '送出', '家庭公钥证书' if name.endswith('.cer') else name, flush=True)


def make_codes(dest, info, site, enrollment, end):
    dest.mkdir(parents=True, exist_ok=True)
    code = HERE / '安装码.swift'
    compiler = Path('/usr/bin/swiftc')
    app = dest / ('qr-' + hashlib.sha256(code.read_bytes()).hexdigest()[:12])
    jobs = [(site, '打开小店.png')]
    if enrollment:
        jobs.insert(0, (enrollment, '安装证书.png'))
    try:
        if not app.exists():
            with tempfile.TemporaryDirectory(dir=dest) as temp:
                copy = Path(temp) / 'QRCode.swift'
                copy.write_bytes(code.read_bytes())
                run([compiler, copy, '-o', Path(temp) / 'qr'], check=True, timeout=120)
                (Path(temp) / 'qr').replace(app)
        run([app, *(arg for pair in jobs for arg in (pair[0], dest / pair[1]))], check=True, timeout=15)
    except Exception as exc:
        print('二维码没有生成。仍可使用上方的文字地址。', type(exc).__name__, flush=True)
        return
    sha = ' '.join(re.findall('.{4}', info['fingerprint']))
    cards = ''
    if enrollment:
        cards += f"""<article><h2>① 仅首次 · 家庭证书</h2><img src="安装证书.png" alt="家庭公钥证书入口">
<p>请用相机扫描，用 Safari 打开。核对名称和下方的 SHA-256 后再安装。</p>
<p>设置 → 已下载描述文件 → 安装。再到 通用 → 关于本机 → 证书信任设置，仅为这张证书开启完全信任。</p></article>"""
    cards += f"""<article><h2>{'② ' if enrollment else ''}打开猫咪蛋糕店</h2><img src="打开小店.png" alt="游戏安装入口">
<p class="url">{html.escape(site)}</p>
<p>Safari → 分享 → 添加到主屏幕 → 作为网页 App 打开。保持联网，从主屏幕图标再开一次，等到出现「可离线」。</p></article>"""
    page = f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>猫咪蛋糕店 · iPad 安装卡</title>
<style>body{{margin:2em auto;max-width:990px;padding:0 24px;font:18px/1.6 system-ui;color:#61371f;background:#fff4db}}
header,footer{{text-align:center}} h1,h2,p{{margin:.35em 0}} h2{{font-size:23px}} h1{{font-size:32px}}
main{{display:flex;gap:20px;flex-wrap:wrap;justify-content:center;margin:1em 0}}
article{{flex:1;max-width:450px;min-width:280px;padding:20px;text-align:center;background:white;border:2px solid #c78b50;border-radius:24px}}
img{{width:min(75%,260px);image-rendering:pixelated}}.url,b{{font-weight:bold;color:#166450}}
code{{display:block;font-size:17px;white-space:normal;word-break:break-word}}footer{{font-size:16px}}</style>
<header><h1>猫咪蛋糕店 · iPad 安装卡</h1><p>连上同一个家庭 Wi-Fi，保持 Mac 唤醒。服务开到 {end}。</p></header>
<main>{cards}</main><footer><b>{info['title']}</b> · 根证书 SHA-256<code>{sha}</code>
<p>只在自己家核对后安装。根证书信任作用于整台设备，如遇证书警告请停止操作。日常游玩直接点图标。</p></footer></html>"""
    (dest / 'iPad安装卡.html').write_text(page, encoding='utf-8')
    print('请在 Mac 上打开', dest / 'iPad安装卡.html', flush=True)


def launch():
    parser = argparse.ArgumentParser()
    parser.add_argument('--install', action='store_true', help='临时开放家庭证书下载并生成安装卡')
    parser.add_argument('--port', type=int, default=8443)
    parser.add_argument('--duration', type=float, default=4, help='本次服务的小时数')
    parser.add_argument('--show-card', action='store_true')
    parser.add_argument('--renew', action='store_true', help='归档原证书并重新签发，iPad 须改装新证书')
    args = parser.parse_args()
    if not (0 < args.duration <= 24 and 1024 <= args.port <= 65534):
        parser.error('请检查端口或时长。')
    if args.renew and not args.install:
        parser.error('重新签发时请同时使用 --install。')
    os.umask(0o077)
    name, addr, subnet = network()
    site = f'https://{name}:{args.port}/'
    certs = BASE / 'https'
    BASE.mkdir(exist_ok=True, parents=True)
    if args.renew and certs.exists():
        certs.rename(BASE / datetime.now().strftime('https-archive-%Y%m%d-%H%M%S'))
    info = ensure(certs, name, addr)
    hosts = {name+':'+str(args.port)}
    if info['ip_valid']:
        hosts.add(addr+':'+str(args.port))
    dest = BASE / ('install' if args.install else 'update')
    dest.mkdir(mode=0o700, exist_ok=True)
    expiry = args.duration * 3600
    deadline = time.monotonic() + expiry
    end = (datetime.now() + timedelta(seconds=expiry)).strftime('%m-%d %H:%M')
    app = website()
    enrollment = None
    with ExitStack() as resources:
        server = resources.enter_context(HomeServer((addr, args.port), subnet, hosts, app, context(certs)))
        services = [server]
        if args.install:
            token = secrets.token_urlsafe(14)
            path = token+'/MathMoments.cer'
            enrollment = f'http://{addr}:{args.port+1}/{path}'
            server2 = resources.enter_context(HomeServer((addr, args.port+1), subnet, {addr+':'+str(args.port+1)},
                                                        {path:(certs/'MathMoments.cer').read_bytes()}, deadline=deadline))
            services.append(server2)
        for service in services:
            Thread(target=service.serve_forever, daemon=True).start()
            resources.callback(service.shutdown)
        print(f'猫咪蛋糕店 v{VERSION} · {site}\n请保持 Mac 唤醒。本次服务至 {end}，按 Control + C 可提前停止。', flush=True)
        if enrollment:
            print('只在自家 Wi-Fi 中安装。初次安装证书', enrollment, flush=True)
            print('仅信任', info['title'], '  SHA-256', info['fingerprint'], flush=True)
        print('站点证书到期时间', info['expires'], flush=True)
        if info['expires_soon']:
            print('站点证书即将到期，请导出游戏进度并安排重新签发。', flush=True)
        make_codes(dest, info, site, enrollment, end)
        card = dest/'iPad安装卡.html'
        if args.show_card and card.exists():
            run(['/usr/bin/open', str(card)], check=False)
        try:
            while time.monotonic() < deadline:
                time.sleep(min(15, max(0.01, deadline-time.monotonic())))
        except KeyboardInterrupt:
            pass
    print('本次家庭服务已关闭。装好并缓存完成的 iPad 仍可游玩。')


if __name__ == '__main__':
    try:
        launch()
    except OSError as exc:
        if exc.errno in (48, 98):
            sys.exit('家庭服务已在运行或端口被占用。请沿用已打开的安装卡，或在原窗口按 Control + C 后再试。')
        raise
