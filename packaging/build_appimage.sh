#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APPDIR="$ROOT_DIR/Pixelscape.AppDir"
OUT_APPIMAGE="$ROOT_DIR/Pixelscape-x86_64.AppImage"

rm -rf "$APPDIR"
mkdir -p "$APPDIR"

make -C "$ROOT_DIR" all
make -C "$ROOT_DIR" install DESTDIR="$APPDIR" PREFIX=/usr

# Top-level AppImage metadata & pixel-art icon
cp "$ROOT_DIR/packaging/pixelscape.desktop" "$APPDIR/pixelscape.desktop"
cp "$ROOT_DIR/packaging/pixelscape.png" "$APPDIR/pixelscape.png"
mkdir -p "$APPDIR/usr/share/icons/hicolor/256x256/apps"
cp "$ROOT_DIR/packaging/pixelscape.png" "$APPDIR/usr/share/icons/hicolor/256x256/apps/pixelscape.png"

cat > "$APPDIR/AppRun" <<'EOF'
#!/usr/bin/env bash
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$HERE/usr/bin:$PATH"
export XDG_DATA_DIRS="$HERE/usr/share:${XDG_DATA_DIRS:-/usr/local/share:/usr/share}"
exec python3 "$HERE/usr/lib/pixelscape/pixelscape.py" "$@"
EOF
chmod +x "$APPDIR/AppRun"

if command -v desktop-file-validate >/dev/null 2>&1; then
    desktop-file-validate "$APPDIR/pixelscape.desktop"
fi

if command -v appimagetool >/dev/null 2>&1; then
    APPIMAGE_EXTRACT_AND_RUN=1 ARCH=x86_64 appimagetool "$APPDIR" "$OUT_APPIMAGE"
    echo "AppImage creado: $OUT_APPIMAGE"
else
    echo "AppDir listo en: $APPDIR"
    echo "Falta 'appimagetool' para empaquetar el .AppImage final."
    echo "Instálalo (ej. 'yay -S appimagetool-bin') y vuelve a ejecutar: $0"
    exit 0
fi
