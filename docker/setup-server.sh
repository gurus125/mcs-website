#!/bin/bash
# Prepares a fresh Ubuntu server to run the website. Run once, from the mcs-website folder:
#   sudo bash docker/setup-server.sh
# Safe to run again: it skips anything already done.
set -euo pipefail
if [ "$(id -u)" -ne 0 ]; then echo "Please run it with sudo:  sudo bash docker/setup-server.sh"; exit 1; fi

# 1. Open the web ports (80 and 443) in the server's own firewall.
#    Oracle Cloud's Ubuntu images block them by default. (Its Security List must allow them too; see docs/DEPLOY.md.)
if command -v iptables >/dev/null 2>&1 && [ -f /etc/iptables/rules.v4 ]; then
  added=0
  for port in 443 80; do
    if ! iptables -C INPUT -p tcp -m state --state NEW --dport "$port" -j ACCEPT 2>/dev/null; then
      iptables -I INPUT 1 -p tcp -m state --state NEW --dport "$port" -j ACCEPT
      added=1
    fi
  done
  # Saved only when something was added, so Docker's own rules are never written into the file.
  if [ "$added" = 1 ] && command -v netfilter-persistent >/dev/null 2>&1; then netfilter-persistent save; fi
  echo "✓ Web ports 80 and 443 are open in the server firewall."
fi

# 2. Swap space on small servers (under 2 GB of memory), so building the site does not run out of memory.
mem_mb=$(awk '/MemTotal/ {print int($2 / 1024)}' /proc/meminfo)
if [ "$mem_mb" -lt 2000 ] && ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "✓ Added 2 GB of swap space."
fi

# 3. Docker, which runs the website, the scheduler and the HTTPS certificate.
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker >/dev/null 2>&1 || true
docker compose version >/dev/null && echo "✓ Docker is installed."

echo
echo "Server is ready. Next:  bash docker/make-env.sh yourdomain.in"
