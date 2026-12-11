#!/usr/bin/env bash
# Build, test and deploy the Fantail Anchor program inside WSL/Linux.
# Usage: bash scripts/program.sh [build|test|deploy|keygen]
#   deploy uses $WALLET (default ~/.config/solana/fantail-authority.json) and $RPC (default devnet).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/app/anchor"
WORK="$HOME/fantail-build"
mkdir -p "$WORK"
rsync -a --delete --exclude /target --exclude /keys --exclude /node_modules --exclude /src --exclude /tests --exclude /build "$SRC/" "$WORK/"
mkdir -p "$WORK/target/deploy"
if [ -f "$SRC/keys/fantail-program-keypair.json" ]; then
  cp "$SRC/keys/fantail-program-keypair.json" "$WORK/target/deploy/fantail-keypair.json"
fi
cd "$WORK"

build() {
  # SBPF v0 for the LiteSVM tests. Devnet rejects new v0-v2 deployments (SIMD-0500), so deploy builds v3.
  # v3 needs platform-tools v1.54 or newer; the default v1.52 has no sbpfv3 target.
  if [ "${ARCH:-v0}" = v0 ]; then TV=(); else TV=(--tools-version "${TOOLS:-v1.57}"); fi
  cargo build-sbf --manifest-path programs/fantail/Cargo.toml --arch "${ARCH:-v0}" "${TV[@]}"
  mkdir -p target/idl target/types && anchor idl build -p fantail -o target/idl/fantail.json -t target/types/fantail.ts || echo "(idl build failed)"
}

case "${1:-test}" in
  keygen)
    mkdir -p "$SRC/keys"
    [ -f "$SRC/keys/fantail-program-keypair.json" ] || solana-keygen new --no-bip39-passphrase -s -o "$SRC/keys/fantail-program-keypair.json"
    solana-keygen pubkey "$SRC/keys/fantail-program-keypair.json"
    exit 0 ;;
  build) build ;;
  test) build && cargo test -p fantail -- --test-threads=4 ;;
  deploy)
    ARCH=v3 build
    # Solana CLI 3.x cannot parse SBPF v3 files; use a 4.x CLI ($SOLANA, default: the installed 4.1.2 release).
    "${SOLANA:-$HOME/.local/share/solana/install/releases/4.1.2/solana-release/bin/solana}" program deploy target/deploy/fantail.so \
      --program-id target/deploy/fantail-keypair.json \
      --url "${RPC:-devnet}" \
      --keypair "${WALLET:-$HOME/.config/solana/fantail-authority.json}"
    ;;
esac

mkdir -p "$SRC/target/idl" "$SRC/target/types" "$SRC/build"
cp target/types/fantail*.ts "$SRC/target/types/" 2>/dev/null || true
cp target/idl/fantail.json "$SRC/target/idl/" 2>/dev/null || true
cp target/deploy/fantail.so "$SRC/build/" 2>/dev/null || true
