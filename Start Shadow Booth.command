#!/bin/zsh
# Double-click to open Shadow Booth in your browser. Keep this window open while you practise.
cd "$(dirname "$0")"
exec /usr/bin/python3 serve.py
