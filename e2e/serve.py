"""Static server for the phone gate: the worktree root on 127.0.0.1:<port>.

`python3 -m http.server` keeps the socketserver listen backlog of 5: with several browsers loading final.html's ~25
modules at once, connections were reset (net::ERR_CONNECTION_RESET on brain.js / scale.js, 2026-12-04) and the page
never started. Same server, larger backlog. A port that is taken fails loudly (no reuse of another session's server).
"""
import functools
import http.server
import os
import sys


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):  # the request log drowned the test output
        pass


def main():
    port = int(sys.argv[1])
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    handler = functools.partial(Quiet, directory=root)
    with Server(('127.0.0.1', port), handler) as httpd:
        httpd.serve_forever()


if __name__ == '__main__':
    main()
