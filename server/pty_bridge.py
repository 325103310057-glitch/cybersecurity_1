#!/usr/bin/env python3
"""
DRAQENOR Cyber Labs — Real Linux PTY Bridge.
Spawns an isolated interactive bash shell inside the student's workspace directory
using Python's stdlib pty/termios modules (zero native C++ addon compilation).

Wire protocol (newline-delimited JSON over stdin/stdout):
  Parent -> Child: {"t": "i", "d": "<base64 stdin bytes>"}
                   {"t": "r", "c": <cols>, "l": <rows>}
  Child -> Parent: {"t": "o", "d": "<base64 stdout bytes>"}
                   {"t": "e", "c": <exit_code>}
"""
import base64
import fcntl
import json
import os
import pty
import select
import signal
import struct
import sys
import termios


def send_frame(obj):
    line = json.dumps(obj, separators=(",", ":")) + "\n"
    sys.stdout.write(line)
    sys.stdout.flush()


def set_winsize(fd, rows, cols):
    try:
        rows = max(10, min(200, int(rows)))
        cols = max(20, min(400, int(cols)))
        winsize = struct.pack("HHHH", rows, cols, 0, 0)
        fcntl.ioctl(fd, termios.TIOCSWINSZ, winsize)
    except Exception:
        pass


def apply_child_limits():
    try:
        import resource
        # Limit max file size to 32 MB
        resource.setrlimit(resource.RLIMIT_FSIZE, (32 * 1024 * 1024, 32 * 1024 * 1024))
    except Exception:
        pass
    try:
        import resource
        # Cap open file descriptors per student shell
        resource.setrlimit(resource.RLIMIT_NOFILE, (128, 128))
    except Exception:
        pass


def build_sanitized_env(workspace_dir):
    return {
        "HOME": workspace_dir,
        "PWD": workspace_dir,
        "USER": "analyst",
        "LOGNAME": "analyst",
        "SHELL": "/bin/bash",
        "TERM": "xterm-256color",
        "COLORTERM": "truecolor",
        "LANG": "C.UTF-8",
        "PATH": "/usr/local/bin:/usr/bin:/bin",
        "HISTFILE": "/dev/null",
        "HISTSIZE": "100",
        "TMOUT": "1800",
        "DRAQENOR_SANDBOX": "1",
        "PS1": r"\[\033[38;2;139;199;216m\]analyst@draqenor\[\033[0m\]:\[\033[38;2;197;209;218m\]\w\[\033[0m\]\$ ",
    }


def main():
    if len(sys.argv) < 2:
        send_frame({"t": "e", "c": 2})
        sys.exit(2)

    workspace_dir = os.path.realpath(sys.argv[1])
    init_cols = int(sys.argv[2]) if len(sys.argv) > 2 else 100
    init_rows = int(sys.argv[3]) if len(sys.argv) > 3 else 28

    if not os.path.isdir(workspace_dir):
        send_frame({"t": "e", "c": 3})
        sys.exit(3)

    master_fd, slave_fd = pty.openpty()
    set_winsize(slave_fd, init_rows, init_cols)

    pid = os.fork()
    if pid == 0:
        # Child process
        try:
            os.close(master_fd)
            os.setsid()
            fcntl.ioctl(slave_fd, termios.TIOCSCTTY, 0)
            os.dup2(slave_fd, 0)
            os.dup2(slave_fd, 1)
            os.dup2(slave_fd, 2)
            if slave_fd > 2:
                os.close(slave_fd)
            os.chdir(workspace_dir)
            os.umask(0o027)
            apply_child_limits()
            env = build_sanitized_env(workspace_dir)
            os.execve("/bin/bash", ["/bin/bash", "--noprofile", "--norc", "-i"], env)
        except Exception:
            os._exit(127)

    # Parent process
    os.close(slave_fd)

    # Make stdin non-blocking for framed reads
    stdin_fd = sys.stdin.fileno()
    flags = fcntl.fcntl(stdin_fd, fcntl.F_GETFL)
    fcntl.fcntl(stdin_fd, fcntl.F_SETFL, flags | os.O_NONBLOCK)

    def terminate_child(_signum=None, _frame=None):
        try:
            os.killpg(pid, signal.SIGKILL)
        except Exception:
            try:
                os.kill(pid, signal.SIGKILL)
            except Exception:
                pass

    signal.signal(signal.SIGTERM, terminate_child)
    signal.signal(signal.SIGINT, terminate_child)

    stdin_buf = b""
    exit_code = 0

    try:
        while True:
            rlist, _, _ = select.select([master_fd, stdin_fd], [], [], 0.25)

            if master_fd in rlist:
                try:
                    data = os.read(master_fd, 8192)
                    if not data:
                        break
                    send_frame({"t": "o", "d": base64.b64encode(data).decode("ascii")})
                except OSError:
                    break

            if stdin_fd in rlist:
                try:
                    chunk = os.read(stdin_fd, 16384)
                    if not chunk:
                        break
                    stdin_buf += chunk
                    while b"\n" in stdin_buf:
                        line, stdin_buf = stdin_buf.split(b"\n", 1)
                        line = line.strip()
                        if not line:
                            continue
                        try:
                            msg = json.loads(line.decode("utf-8", errors="ignore"))
                            t = msg.get("t")
                            if t == "i" and isinstance(msg.get("d"), str):
                                raw = base64.b64decode(msg["d"])
                                os.write(master_fd, raw)
                            elif t == "r":
                                set_winsize(master_fd, msg.get("l", 28), msg.get("c", 100))
                        except Exception:
                            pass
                except BlockingIOError:
                    pass
                except OSError:
                    break

            # Poll child status
            wpid, status = os.waitpid(pid, os.WNOHANG)
            if wpid == pid:
                if os.WIFEXITED(status):
                    exit_code = os.WEXITSTATUS(status)
                else:
                    exit_code = 130
                break
    finally:
        terminate_child()
        try:
            os.close(master_fd)
        except Exception:
            pass
        try:
            os.waitpid(pid, os.WNOHANG)
        except Exception:
            pass
        send_frame({"t": "e", "c": exit_code})


if __name__ == "__main__":
    main()
