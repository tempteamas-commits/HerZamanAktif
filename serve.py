# Yerel ön izleme sunucusu. Tarayıcı eski sayfayı saklamasın diye önbelleği kapatır.
# Kullanım: python3 serve.py  ->  http://localhost:8080
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


ThreadingHTTPServer(('127.0.0.1', 8080), partial(Handler, directory=str(Path(__file__).parent))).serve_forever()
