#!/bin/sh
set -eu

case "$(uname -s)" in
  Linux) os=linux ;;
  Darwin) os=osx ;;
  *) printf '%s\n' 'Use run.ps1 on Windows.' >&2; exit 1 ;;
esac
case "$(uname -m)" in
  x86_64|amd64) arch=x64 ;;
  aarch64|arm64) arch=arm64 ;;
  *) printf '%s\n' 'Supported architectures: x86-64 and arm64.' >&2; exit 1 ;;
esac

asset=plc-safety-$os-$arch.tar.gz
url=https://github.com/brunnojob/plc-modbus-safety-controller/releases/latest/download
tmp=$(mktemp -d "${TMPDIR:-/tmp}/plc-safety.XXXXXXXX")
trap 'rm -rf -- "$tmp"' 0
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

curl -fsSL "$url/$asset" -o "$tmp/$asset"
curl -fsSL "$url/$asset.sha256" -o "$tmp/$asset.sha256"
if command -v sha256sum >/dev/null 2>&1; then
  actual=$(sha256sum "$tmp/$asset")
else
  actual=$(shasum -a 256 "$tmp/$asset")
fi
read -r expected _ < "$tmp/$asset.sha256"
if [ "${actual%% *}" != "$expected" ]; then
  printf '%s\n' 'Release checksum verification failed.' >&2
  exit 1
fi

tar -xzf "$tmp/$asset" -C "$tmp"
if [ "$#" -eq 0 ]; then
  set -- --demo
elif [ "$#" -eq 1 ] && [ "$1" = --stdin ]; then
  set --
fi
"$tmp/plc-safety" "$@"
