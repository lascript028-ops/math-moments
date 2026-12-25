"""仅签发家庭网站所需的 TLS 证书。不修改钥匙串或设备信任。"""
from pathlib import Path
from subprocess import run, PIPE
import hashlib
import ipaddress
import os
import re
import secrets
import ssl
import tempfile
import time


def openssl(*args, data=b''):
    call = run(['/usr/bin/openssl', *map(str, args)], input=data, stdout=PIPE, stderr=PIPE)
    if call.returncode:
        raise RuntimeError('本机 OpenSSL 未能完成证书操作。' + call.stderr.decode(errors='replace')[-350:])
    return call.stdout


def new_pair(dest, name, address):
    """专用根签名密钥仅在内存中使用一次，保留端点私钥用于提供 HTTPS。"""
    if not re.fullmatch(r'[a-zA-Z0-9-]{1,63}\.local', name):
        raise ValueError('无法识别本地网络名称')
    ip = ipaddress.IPv4Address(address)
    if not ip.is_private or ip.is_loopback:
        raise ValueError('需要家庭局域网地址')
    context = 'Math Moments Home ' + secrets.token_hex(4).upper()
    with tempfile.TemporaryDirectory(dir=dest, prefix='issue-') as tmp:
        tmp = Path(tmp)
        root = tmp / 'home.pem'
        cert = tmp / 'server.pem'
        config = tmp / 'options.cnf'
        config.write_text(f"""[req]
distinguished_name = dn
prompt = no
[dn]
CN = {context}
[issuer]
basicConstraints = critical,CA:true,pathlen:0
keyUsage = critical,keyCertSign,cRLSign
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid:always
[site]
basicConstraints = critical,CA:false
keyUsage = critical,digitalSignature,keyEncipherment
extendedKeyUsage = serverAuth
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid,issuer
subjectAltName = DNS:{name},IP:{ip}
""", encoding='ascii')
        issuer = openssl('genrsa', '3072')
        openssl('req', '-new', '-x509', '-key', '/dev/stdin', '-sha256', '-days', '730',
                '-config', config, '-extensions', 'issuer', '-out', root, data=issuer)
        key = tmp / 'server.key'
        openssl('genrsa', '-out', key, '2048')
        req = tmp / 'server.csr'
        openssl('req', '-new', '-config', config, '-key', key, '-subj', '/CN='+name, '-out', req)
        serial = '0x01' + secrets.token_hex(15)
        openssl('x509', '-req', '-sha256', '-in', req, '-CA', root, '-CAkey', '/dev/stdin',
                '-days', '397', '-set_serial', serial, '-extfile', config, '-extensions', 'site',
                '-out', cert, data=issuer)
        del issuer
        openssl('verify', '-CAfile', root, '-purpose', 'sslserver', cert)
        openssl('x509', '-in', root, '-outform', 'DER', '-out', tmp / 'MathMoments.cer')
        for n in ['home.pem', 'MathMoments.cer', 'server.pem', 'server.key']:
            (tmp / n).replace(dest / n)


def ensure(dest, name, address):
    dest.mkdir(mode=0o700, parents=True, exist_ok=True)
    if dest.is_symlink() or dest.stat().st_mode & 0o077:
        raise PermissionError('请使用仅当前用户可读取的专用证书目录。')
    paths = [dest / f for f in ('home.pem', 'MathMoments.cer', 'server.pem', 'server.key')]
    if not any(f.exists() for f in paths):
        new_pair(dest, name, address)
    if any(not f.is_file() or f.is_symlink() for f in paths) or paths[-1].stat().st_mode & 0o077:
        raise PermissionError('证书文件不完整或私钥权限不合适。请重新签发。')
    root, public, cert, key = paths
    if public.read_bytes() != openssl('x509', '-in', root, '-outform', 'DER'):
        raise ValueError('安装证书与服务证书不配套。')
    openssl('verify', '-purpose', 'sslserver', '-CAfile', root, cert)
    details = openssl('x509', '-in', cert, '-noout', '-text').decode()
    if not re.search(r'DNS:'+re.escape(name)+r'(?:,|\s)', details, flags=re.I):
        raise ValueError('本机局域网名称有变化。请先恢复原名称，或重新签发后在 iPad 上重新安装。')
    expires = openssl('x509', '-in', cert, '-noout', '-enddate').decode().strip().split('=', 1)[1]
    subject = openssl('x509', '-in', root, '-noout', '-subject').decode()
    label = re.search(r'Math Moments Home [0-9A-F]{8}', subject).group()
    return {
        'name': name.lower(), 'title': label, 'expires': expires,
        'expires_soon': ssl.cert_time_to_seconds(expires) - time.time() < 31*86400,
        'ip_valid': bool(re.search(r'IP Address:'+re.escape(address)+r'(?:,|\s)', details)),
        'fingerprint': hashlib.sha256(public.read_bytes()).hexdigest().upper()
    }


def context(dest):
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    ctx.load_cert_chain(dest / 'server.pem', dest / 'server.key')
    return ctx
