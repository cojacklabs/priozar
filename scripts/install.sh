#!/bin/sh
# Installs the standalone Priozar executable on macOS or Linux, without npm.
#   curl -fsSL https://github.com/cojacklabs/priozar/releases/latest/download/install.sh | sh
# PRIOZAR_VERSION=0.4.0 picks a version. PRIOZAR_INSTALL_DIR picks the folder
# (default ~/.local/bin). The download is checked against SHA256SUMS first.
set -eu

fail() {
  echo "Priozar install: $*" >&2
  exit 1
}

fetch() {
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL --proto "$protocols" -o "$2" "$1"
  elif command -v wget >/dev/null 2>&1; then
    wget -q -O "$2" "$1"
  else
    fail "curl or wget is needed"
  fi
}

# Everything runs from main, so a partly downloaded script does nothing.
main() {
  case "$(uname -s)" in
    Linux) os=linux ;;
    Darwin) os=darwin ;;
    *) fail "unsupported system $(uname -s). On Windows use install.ps1" ;;
  esac
  case "$(uname -m)" in
    x86_64 | amd64) arch=x64 ;;
    arm64 | aarch64) arch=arm64 ;;
    *) fail "unsupported processor $(uname -m)" ;;
  esac
  if [ "$os" = linux ] && ldd --version 2>&1 | grep -qi musl; then
    fail "musl systems such as Alpine are not supported. Install with npm"
  fi

  releases=https://github.com/cojacklabs/priozar/releases
  protocols='=https'
  if [ -n "${PRIOZAR_DOWNLOAD_BASE:-}" ]; then
    base=$PRIOZAR_DOWNLOAD_BASE
    protocols='=https,http,file'
  elif [ -n "${PRIOZAR_VERSION:-}" ]; then
    base="$releases/download/v${PRIOZAR_VERSION#v}"
  else
    base="$releases/latest/download"
  fi

  name="priozar-$os-$arch"
  dir=${PRIOZAR_INSTALL_DIR:-$HOME/.local/bin}
  mkdir -p "$dir"
  # Downloaded next to the destination, so the final rename replaces it whole.
  tmp=$(mktemp -d "$dir/.priozar-install.XXXXXX")
  trap 'rm -rf "$tmp"' EXIT
  trap 'exit 1' HUP INT TERM

  fetch "$base/SHA256SUMS" "$tmp/SHA256SUMS" ||
    fail "no downloads found at $base. Downloads start with 0.4.0"
  want=$(awk -v name="$name" '$2 == name { print $1 }' "$tmp/SHA256SUMS")
  [ -n "$want" ] || fail "SHA256SUMS does not list $name"
  fetch "$base/$name" "$tmp/priozar" || fail "could not download $name"
  if command -v sha256sum >/dev/null 2>&1; then
    got=$(sha256sum "$tmp/priozar" | awk '{ print $1 }')
  elif command -v shasum >/dev/null 2>&1; then
    got=$(shasum -a 256 "$tmp/priozar" | awk '{ print $1 }')
  else
    fail "sha256sum or shasum is needed to check the download"
  fi
  [ "$got" = "$want" ] || fail "checksum mismatch for $name. Nothing was installed"

  chmod 755 "$tmp/priozar"
  mv -f "$tmp/priozar" "$dir/priozar"
  echo "Installed $dir/priozar"
  "$dir/priozar" version
  case ":$PATH:" in
    *":$dir:"*) ;;
    *) echo "Add $dir to your PATH to run it as 'priozar'." ;;
  esac
}

main
