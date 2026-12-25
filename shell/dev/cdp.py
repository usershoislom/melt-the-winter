"""A tiny client for the browser debugging protocol, so that checks need nothing beyond Python."""
import base64, json, os, socket, struct, urllib.request


class Page:
    def __init__(self, port, match=''):
        pages = json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json'))
        page = next(p for p in pages if p['type'] == 'page' and match in p['url'])
        path = '/' + page['webSocketDebuggerUrl'].split('/', 3)[3]
        self.s = socket.create_connection(('127.0.0.1', port), 60)
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall(f'GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
        head = b''
        while b'\r\n\r\n' not in head:
            head += self.s.recv(1)
        self.n, self.events = 0, []

    def _read(self, n):
        b = b''
        while len(b) < n:
            c = self.s.recv(n - len(b))
            if not c:
                raise EOFError
            b += c
        return b

    def _message(self):
        out = b''
        while True:
            a, b = self._read(2)
            n = b & 127
            if n == 126: n = struct.unpack('>H', self._read(2))[0]
            elif n == 127: n = struct.unpack('>Q', self._read(8))[0]
            data = self._read(n)
            if a & 15 in (0, 1): out += data
            if a & 128 and a & 15 in (0, 1): return json.loads(out)

    def call(self, method, **params):
        self.n += 1
        body, mask = json.dumps({'id': self.n, 'method': method, 'params': params}).encode(), os.urandom(4)
        n = len(body)
        size = bytes([128 | n]) if n < 126 else bytes([254]) + struct.pack('>H', n) if n < 65536 else bytes([255]) + struct.pack('>Q', n)
        self.s.sendall(b'\x81' + size + mask + bytes(c ^ mask[i % 4] for i, c in enumerate(body)))
        while True:
            m = self._message()
            if m.get('id') == self.n:
                if 'error' in m: raise RuntimeError(m['error'])
                return m['result']
            self.events.append(m)

    def js(self, code):
        r = self.call('Runtime.evaluate', expression=code, awaitPromise=True, returnByValue=True, userGesture=True)
        if 'exceptionDetails' in r: raise RuntimeError(r['exceptionDetails'])
        return r['result'].get('value')

    def shot(self, path):
        open(path, 'wb').write(base64.b64decode(self.call('Page.captureScreenshot')['data']))
