# DRAQENOR Cyber Labs — Production Docker Runner Microservice

Render Web Services and managed PaaS containers cannot run privileged Docker-in-Docker daemons securely. Because of that, DRAQENOR Cyber Labs uses an honest **dual-mode execution architecture**:

1. **Built-in Isolated Local Sandbox (`local_sandbox`)** — Active automatically when no external Docker runner is attached. Executes real Linux `bash` and `python3` commands via a zero-native-dependency Python PTY bridge inside strictly isolated per-student directories under `/tmp/draqenor-cyberlabs/<sessionId>/home/analyst` with stripped environment variables (`env -i` style — zero host secrets exposed), file size caps, idle TTL cleanup, and path-traversal confinement.
2. **External Hardened Docker Runner (`docker_runner`)** — Deploy this `/lab-runner/` microservice on a dedicated Linux host (e.g., AWS EC2/ECS, Google Compute Engine, DigitalOcean Droplet, or Hetzner VM) behind HTTPS/TLS.

## Build the hardened student image
```bash
docker build -f Dockerfile.student-ubuntu -t draqenor/cyberlab-ubuntu:24.04 .
```

## Launch the runner microservice
```bash
export CYBERLAB_RUNNER_TOKEN="$(openssl rand -hex 32)"
docker compose up -d --build
```

## Security Hardening Applied Per Student Container
- `--network none` (no outbound internet or internal VPC pivoting)
- `--read-only` root filesystem with bounded writable `tmpfs` mounts
- `--cap-drop ALL` + `--security-opt no-new-privileges:true`
- `--cpus 0.5`, `--memory 256m`, `--pids-limit 64`
- Dedicated non-root `analyst` user (`UID 1000`, setuid binaries stripped)
- Automatic idle TTL reaper (`LAB_SESSION_TTL_MINUTES`)
- Constant-time Bearer token auth (`CYBERLAB_RUNNER_TOKEN`)

## Connect to the DRAQENOR Web Backend
Set these server-side environment variables in Render / hosting provider:
```env
CYBERLAB_RUNNER_URL=https://labs-runner.your-domain.example
CYBERLAB_RUNNER_TOKEN=<same strong random bearer token>
MAX_LAB_SESSIONS=12
LAB_SESSION_TTL_MINUTES=30
```
Put a TLS reverse proxy (Caddy / Nginx / Cloud Load Balancer) in front of port `8090` and restrict firewall ingress to your web backend only.
