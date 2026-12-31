from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


SITE_DIRECTORY = Path(__file__).resolve().parents[1] / "site"
GAME_ORIGIN = "http://127.0.0.1:5181"
GAME_ROUTES = {"/igra/": "/", "/igra/tv": "/tv"}


class PreviewHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        path, separator, query = self.path.partition("?")
        game_path = GAME_ROUTES.get(path)
        if game_path is None:
            return super().send_head()

        self.send_response(HTTPStatus.FOUND)
        self.send_header("Location", f"{GAME_ORIGIN}{game_path}{separator}{query}")
        self.send_header("Content-Length", "0")
        self.end_headers()
        return None


def main():
    handler = partial(PreviewHandler, directory=str(SITE_DIRECTORY))
    with ThreadingHTTPServer(("127.0.0.1", 8080), handler) as server:
        print("http://127.0.0.1:8080/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
