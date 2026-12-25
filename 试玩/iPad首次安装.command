#!/bin/zsh
set -eu
cd "$(dirname "$0")"
exec /usr/bin/caffeinate -i python3 -B 蛋糕店制作/家庭部署.py --install --duration 6 --show-card
