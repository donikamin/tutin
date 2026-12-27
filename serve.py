# Просмотр на своём компьютере: python tutin/serve.py
import http.server as h, functools, os
class H(h.SimpleHTTPRequestHandler):
    extensions_map = {**h.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm', '.webp': 'image/webp', '.woff2': 'font/woff2'}
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
h.ThreadingHTTPServer.request_queue_size = 128
h.ThreadingHTTPServer(('127.0.0.1', 8771), functools.partial(H, directory=os.path.dirname(os.path.abspath(__file__)))).serve_forever()
