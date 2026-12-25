"""从实际家庭地址检查允许提供的静态资源，使用专用证书链，无须修改系统信任。"""
from pathlib import Path
import sys
from http.client import HTTPConnection, HTTPSConnection
import socket
import ssl
import argparse
from urllib.parse import urlsplit
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from 家庭部署 import BASE, network
from 打包 import website

parser = argparse.ArgumentParser()
parser.add_argument('--port', type=int, default=8443)
parser.add_argument('--install-url', default='')
args = parser.parse_args()
name, ip, subnet = network()
files = website()
certs = BASE / 'https'
trust = ssl.create_default_context(cafile=str(certs / 'home.pem'))
trust.minimum_version = ssl.TLSVersion.TLSv1_2


class TestShop(HTTPSConnection):
    def connect(self):
        raw = socket.create_connection((ip, self.port), timeout=6)
        self.sock = trust.wrap_socket(raw, server_hostname=name)


def request(path, method='GET', host=None):
    with_context = TestShop(name, args.port, context=trust, timeout=12)
    try:
        with_context.request(method, path, headers={'Host':host} if host else {})
        res = with_context.getresponse()
        return res.status, res.read(), res.headers
    finally:
        with_context.close()


for path in ['', *files]:
    status, data, headers = request('/'+path)
    assert status == 200 and data == files[path or 'index.html'], path
    assert headers['Cache-Control'] == 'no-store'
    assert 'microphone=()' in headers['Permissions-Policy']
    assert headers['Content-Length'] == str(len(data))

for path in ['home.pem', 'server.pem', 'server.key', 'MathMoments.cer', '.git/config', 'README.md',
             'game.save.json', 'notes.pdf', 'private', 'sw.js.map']:
    assert request('/'+path)[0] == 404, path
assert request('/', 'HEAD')[:2] == (200, b'')
assert request('/', 'POST')[0] in (405, 501)
assert request('/', host='unknown.invalid')[0] == 404
print('家庭 HTTPS 链、域名、页面和全部资源逐字节通过。拒绝清单外路径、错误主机名和写入。')

if args.install_url:
    loc = urlsplit(args.install_url)
    assert loc.hostname == ip and loc.port == args.port + 1 and loc.scheme == 'http'
    for path in ['/', '/server.key', '/index.html', loc.path]:
        client = HTTPConnection(ip, loc.port, timeout=5)
        client.request('GET', path)
        res = client.getresponse()
        if path == loc.path:
            assert res.status == 200 and res.getheader('Content-Type') == 'application/x-x509-ca-cert'
            assert res.read() == (certs/'MathMoments.cer').read_bytes()
        else:
            assert res.status == 404
        client.close()
    print('临时安装口只返回本次安装卡指定的家庭公钥证书。')
