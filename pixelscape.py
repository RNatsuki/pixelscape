#!/usr/bin/env python3
"""Pixelscape — Pixel-Art Shader Wallpaper Gallery & Manager (Linux & Windows)."""

from __future__ import annotations

import json
import os
import random
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
import unicodedata
from pathlib import Path

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
from gi.repository import Adw, Gdk, Gio, GLib, Gtk

APP_DIR = Path(__file__).resolve().parent
SYSTEM_DATA_DIR = (
    (APP_DIR.parent.parent / "share" / "pixelscape")
    if (APP_DIR.parent.parent / "share" / "pixelscape" / "vault.json").is_file()
    else Path("/usr/share/pixelscape")
)
USER_DATA_DIR = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local/share")) / "pixelscape"

if (APP_DIR / "vault.json").is_file() and os.access(APP_DIR, os.W_OK):
    VAULT_DIR = APP_DIR
    RENDER_BIN = APP_DIR / "render_shader"
    X11_BIN = APP_DIR / "pixelscape-x11"
else:
    VAULT_DIR = USER_DATA_DIR
    RENDER_BIN = APP_DIR / "render_shader"
    if not RENDER_BIN.is_file():
        RENDER_BIN = Path("/usr/lib/pixelscape/render_shader")
    X11_BIN = APP_DIR / "pixelscape-x11"
    if not X11_BIN.is_file():
        X11_BIN = Path("/usr/lib/pixelscape/pixelscape-x11")

X11_PID_FILE = USER_DATA_DIR / "pixelscape_x11.pid"
ACTIVE_WALLPAPER_PNG = USER_DATA_DIR / "active_wallpaper.png"

VAULT_JSON = VAULT_DIR / "vault.json"
LIB_DIR = VAULT_DIR / "library"
THUMB_DIR = VAULT_DIR / "thumbnails"


def bootstrap_user_vault() -> None:
    """Copy built-in shaders into ~/.local/share/pixelscape when installed system-wide."""
    seed_dir = APP_DIR if (APP_DIR / "vault.json").is_file() else SYSTEM_DATA_DIR
    if VAULT_DIR == seed_dir or not (seed_dir / "vault.json").is_file():
        return
    LIB_DIR.mkdir(parents=True, exist_ok=True)
    THUMB_DIR.mkdir(parents=True, exist_ok=True)
    seed_data = json.loads((seed_dir / "vault.json").read_text(encoding="utf-8"))
    if not VAULT_JSON.is_file():
        for s in seed_data.get("shaders", []):
            sf, st = seed_dir / s["file"], seed_dir / s["thumbnail"]
            if sf.is_file():
                shutil.copy2(sf, VAULT_DIR / s["file"])
            if st.is_file():
                shutil.copy2(st, VAULT_DIR / s["thumbnail"])
        VAULT_JSON.write_text(json.dumps(seed_data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    else:
        user_data = json.loads(VAULT_JSON.read_text(encoding="utf-8"))
        user_ids = {s["id"] for s in user_data.get("shaders", [])}
        added = []
        for s in seed_data.get("shaders", []):
            if s["id"] not in user_ids:
                sf, st = seed_dir / s["file"], seed_dir / s["thumbnail"]
                if sf.is_file():
                    shutil.copy2(sf, VAULT_DIR / s["file"])
                if st.is_file():
                    shutil.copy2(st, VAULT_DIR / s["thumbnail"])
                added.append(s)
        if added:
            user_data["shaders"] = added + user_data.get("shaders", [])
            VAULT_JSON.write_text(json.dumps(user_data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

SHADER_WP_UI = Path.home() / ".local/share/plasma/wallpapers/online.knowmad.shaderwallpaper/contents/ui"
SHADER_WP_SHADERS = SHADER_WP_UI / "Shaders"
SHADER_WP_THUMBS = SHADER_WP_UI / "thumbnails"
PLASMA_APPLETSRC = Path.home() / ".config/plasma-org.kde.plasma.desktop-appletsrc"


def strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text or "")
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch)).lower()


def slugify(name: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", name.strip().lower()).strip("-")
    return s or "shader"


def load_vault() -> dict:
    bootstrap_user_vault()
    if VAULT_JSON.is_file():
        return json.loads(VAULT_JSON.read_text(encoding="utf-8"))
    return {"activeId": "", "shaders": []}


def save_vault(data: dict, deleted_id: str | None = None) -> None:
    # Preserve any shaders added externally to vault.json while the window was open
    if VAULT_JSON.is_file():
        try:
            disk = json.loads(VAULT_JSON.read_text(encoding="utf-8"))
            mem_ids = {s["id"] for s in data.get("shaders", [])}
            extras = [
                s for s in disk.get("shaders", [])
                if s.get("id") not in mem_ids and s.get("id") != deleted_id
            ]
            if extras:
                data["shaders"] = extras + data.get("shaders", [])
        except Exception:
            pass
    VAULT_JSON.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def render_thumbnail(frag_path: Path, png_path: Path) -> tuple[bool, str]:
    if not RENDER_BIN.is_file():
        return False, "No se encontró el renderizador offline (render_shader)."
    ppm = Path("/tmp/shader_vault_preview.ppm")
    env = os.environ.copy()
    env.setdefault("EGL_PLATFORM", "surfaceless")
    env.setdefault("LIBGL_ALWAYS_SOFTWARE", "1")
    res = subprocess.run(
        [str(RENDER_BIN), str(frag_path), str(ppm), "640", "360"],
        capture_output=True, text=True, env=env, timeout=20,
    )
    if res.returncode != 0:
        err = (res.stderr or res.stdout or "Error de compilación GLSL").strip()
        return False, err
    ff = subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(ppm), str(png_path)],
        capture_output=True, text=True, timeout=15,
    )
    if ff.returncode != 0:
        return False, (ff.stderr or "Error convirtiendo miniatura con ffmpeg").strip()
    return True, ""


def apply_shader_to_plasma(item: dict) -> tuple[bool, str]:
    if not SHADER_WP_UI.is_dir():
        return False, "No se encontró el plugin Shader Wallpaper (online.knowmad.shaderwallpaper)."

    SHADER_WP_SHADERS.mkdir(parents=True, exist_ok=True)
    SHADER_WP_THUMBS.mkdir(parents=True, exist_ok=True)

    frag_src = VAULT_DIR / item["file"]
    thumb_src = VAULT_DIR / item["thumbnail"]
    safe_name = f"Vault_{slugify(item['id']).replace('-', '_')}"
    frag_dst = SHADER_WP_SHADERS / f"{safe_name}.frag"
    thumb_dst = SHADER_WP_THUMBS / f"{safe_name}.png"

    shutil.copy2(frag_src, frag_dst)
    if thumb_src.is_file():
        shutil.copy2(thumb_src, thumb_dst)

    shader_rel = f"Shaders/{safe_name}.frag"
    thumb_rel = f"thumbnails/{safe_name}.png"

    # Register/update in Shader Wallpaper gallery index.
    idx_path = SHADER_WP_UI / "shader_index.json"
    if idx_path.is_file():
        backup = SHADER_WP_UI / "shader_index.json.bak"
        if not backup.exists():
            shutil.copy2(idx_path, backup)
        raw = json.loads(idx_path.read_text(encoding="utf-8"))
        entry_id = f"vault-{item['id']}"
        entry = {
            "author": "Pixelscape",
            "category": "Space",
            "description": item.get("description", ""),
            "favorite": True,
            "hasBuffers": False,
            "id": entry_id,
            "likes": 0,
            "name": item.get("name", item["id"]),
            "needsAudio": False,
            "needsTextures": False,
            "shaderPath": shader_rel,
            "source": "local",
            "sourceId": "",
            "tags": item.get("tags", ["vault"]),
            "thumbnailPath": thumb_rel,
            "views": 0,
        }
        if isinstance(raw, list):
            raw = [x for x in raw if x.get("id") != entry_id]
            raw.insert(0, entry)
        elif isinstance(raw, dict) and isinstance(raw.get("shaders"), list):
            raw["shaders"] = [x for x in raw["shaders"] if x.get("id") != entry_id]
            raw["shaders"].insert(0, entry)
        idx_path.write_text(json.dumps(raw, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    fps = int(item.get("fps", 24))
    speed = float(item.get("speed", 0.70))
    mouse = "true" if item.get("mouse", True) else "false"
    js = f"""
const list = desktops();
for (let i = 0; i < list.length; ++i) {{
    const d = list[i];
    d.wallpaperPlugin = "online.knowmad.shaderwallpaper";
    d.currentConfigGroup = ["Wallpaper", "online.knowmad.shaderwallpaper", "General"];
    d.writeConfig("selectedShaderPath", "");
    d.reloadConfig();
    d.writeConfig("selectedShaderPath", {json.dumps(shader_rel)});
    d.writeConfig("selectedShaderCode", "");
    d.writeConfig("configVersion", 2);
    d.writeConfig("useBufferA", false);
    d.writeConfig("useBufferB", false);
    d.writeConfig("useBufferC", false);
    d.writeConfig("useBufferD", false);
    d.writeConfig("mouseEnabled", {mouse});
    d.writeConfig("targetFps", {fps});
    d.writeConfig("shaderSpeed", {speed});
    d.writeConfig("resolutionScale", 1.0);
    d.reloadConfig();
}}
"""
    qdbus = shutil.which("qdbus6") or shutil.which("qdbus")
    if not qdbus:
        return False, "No se encontró qdbus6 para actualizar KDE Plasma."
    res = subprocess.run(
        [qdbus, "org.kde.plasmashell", "/PlasmaShell", "org.kde.PlasmaShell.evaluateScript", js],
        capture_output=True, text=True, timeout=15,
    )
    if res.returncode != 0:
        return False, (res.stderr or res.stdout or "Error al aplicar en Plasma").strip()
    return True, ""


def stop_x11_wallpaper() -> None:
    if not X11_PID_FILE.is_file():
        return
    try:
        pid = int(X11_PID_FILE.read_text(encoding="utf-8").strip())
        os.kill(pid, signal.SIGTERM)
        for _ in range(10):
            time.sleep(0.05)
            try:
                os.kill(pid, 0)
            except OSError:
                break
    except Exception:
        pass
    try:
        X11_PID_FILE.unlink(missing_ok=True)
    except Exception:
        pass


def apply_shader_to_x11(item: dict) -> tuple[bool, str]:
    if not X11_BIN.is_file():
        return False, "No se encontró el binario nativo pixelscape-x11 (ejecuta 'make')."
    if not os.environ.get("DISPLAY"):
        return False, "No hay sesión gráfica X11 (DISPLAY no definido)."

    frag_src = VAULT_DIR / item["file"]
    if not frag_src.is_file():
        return False, f"No se encontró el archivo {item['file']}."

    stop_x11_wallpaper()
    USER_DATA_DIR.mkdir(parents=True, exist_ok=True)

    fps = str(int(item.get("fps", 24)))
    speed = str(float(item.get("speed", 0.75)))
    mouse = "1" if item.get("mouse", True) else "0"

    proc = subprocess.Popen(
        [str(X11_BIN), str(frag_src), "--fps", fps, "--speed", speed, "--mouse", mouse],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        start_new_session=True,
    )
    time.sleep(0.18)
    if proc.poll() is not None:
        err = (proc.stderr.read().decode("utf-8", errors="ignore") if proc.stderr else "").strip()
        return False, err or "pixelscape-x11 terminó inesperadamente."
    X11_PID_FILE.write_text(str(proc.pid), encoding="utf-8")
    return True, ""


def apply_shader_static_fallback(item: dict, desktop: str) -> tuple[bool, str, str]:
    """Render a crisp 1920x1080 still and apply it via the active Linux desktop's native setter."""
    frag_src = VAULT_DIR / item["file"]
    if not frag_src.is_file():
        return False, "", f"No se encontró {item['file']}."
    if not RENDER_BIN.is_file():
        return False, "", "No se encontró render_shader."
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return False, "", "Se requiere ffmpeg para renderizar el fondo estático."

    USER_DATA_DIR.mkdir(parents=True, exist_ok=True)
    ppm_tmp = USER_DATA_DIR / "active_wallpaper.ppm"
    env = os.environ.copy()
    env.setdefault("EGL_PLATFORM", "surfaceless")
    res = subprocess.run(
        [str(RENDER_BIN), str(frag_src), str(ppm_tmp), "1920", "1080"],
        capture_output=True, text=True, timeout=30, env=env,
    )
    if res.returncode != 0:
        env["LIBGL_ALWAYS_SOFTWARE"] = "1"
        res = subprocess.run(
            [str(RENDER_BIN), str(frag_src), str(ppm_tmp), "1920", "1080"],
            capture_output=True, text=True, timeout=30, env=env,
        )
        if res.returncode != 0:
            return False, "", (res.stderr or "Error al renderizar shader.").strip()

    ff = subprocess.run(
        [ffmpeg, "-y", "-loglevel", "error", "-i", str(ppm_tmp), str(ACTIVE_WALLPAPER_PNG)],
        capture_output=True, text=True, timeout=20,
    )
    try:
        ppm_tmp.unlink(missing_ok=True)
    except Exception:
        pass
    if ff.returncode != 0:
        return False, "", (ff.stderr or "Error al convertir fondo con ffmpeg.").strip()

    uri = ACTIVE_WALLPAPER_PNG.as_uri()
    img = str(ACTIVE_WALLPAPER_PNG)

    if ("kde" in desktop or "plasma" in desktop) and shutil.which("plasma-apply-wallpaperimage"):
        r = subprocess.run(["plasma-apply-wallpaperimage", img], capture_output=True, text=True, timeout=10)
        if r.returncode == 0:
            return True, "KDE Plasma (Imagen)", ""

    if shutil.which("swww"):
        r = subprocess.run(["swww", "img", img], capture_output=True, text=True, timeout=10)
        if r.returncode == 0:
            return True, "Wayland (swww)", ""

    if shutil.which("swaybg"):
        subprocess.Popen(["swaybg", "-i", img, "-m", "fill"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        return True, "Wayland (swaybg)", ""

    if shutil.which("gsettings"):
        if "cinnamon" in desktop:
            subprocess.run(["gsettings", "set", "org.cinnamon.desktop.background", "picture-uri", uri], check=False)
            return True, "Cinnamon", ""
        if "mate" in desktop:
            subprocess.run(["gsettings", "set", "org.mate.background", "picture-filename", img], check=False)
            return True, "MATE", ""
        subprocess.run(["gsettings", "set", "org.gnome.desktop.background", "picture-uri", uri], check=False)
        subprocess.run(["gsettings", "set", "org.gnome.desktop.background", "picture-uri-dark", uri], check=False)
        return True, "GNOME", ""

    if shutil.which("xfconf-query"):
        q = subprocess.run(["xfconf-query", "-c", "xfce4-desktop", "-l"], capture_output=True, text=True)
        for line in q.stdout.splitlines():
            if line.endswith("/last-image"):
                subprocess.run(["xfconf-query", "-c", "xfce4-desktop", "-p", line.strip(), "-s", img], check=False)
        return True, "XFCE", ""

    if shutil.which("feh"):
        r = subprocess.run(["feh", "--bg-fill", img], capture_output=True, text=True, timeout=10)
        if r.returncode == 0:
            return True, "X11 (feh)", ""

    return False, "", f"No se encontró backend de fondo para '{desktop or 'desconocido'}'."


def apply_shader_to_desktop(item: dict) -> tuple[bool, str, str]:
    """Apply an animated shader (or static fallback on restricted Wayland) to any Linux/Windows desktop."""
    if sys.platform == "win32":
        for cand in [APP_DIR / "pixelscape-wallpaper.exe", APP_DIR / "native" / "pixelscape-wallpaper.exe"]:
            if cand.is_file():
                frag_src = VAULT_DIR / item["file"]
                subprocess.Popen([str(cand), str(frag_src)], start_new_session=True)
                return True, "Windows OpenGL", ""
        return False, "", "No se encontró pixelscape-wallpaper.exe."

    desktop = (os.environ.get("XDG_CURRENT_DESKTOP", "") + " " + os.environ.get("DESKTOP_SESSION", "")).lower()
    session_type = os.environ.get("XDG_SESSION_TYPE", "").lower()

    # 1) KDE Plasma native Shader Wallpaper plugin
    if ("kde" in desktop or "plasma" in desktop) and SHADER_WP_UI.is_dir() and (shutil.which("qdbus6") or shutil.which("qdbus")):
        ok, err = apply_shader_to_plasma(item)
        if ok:
            stop_x11_wallpaper()
            return True, "KDE Plasma", ""

    # 2) Native animated OpenGL live wallpaper for ANY X11 desktop (XFCE, Cinnamon, MATE, i3, Openbox, GNOME X11, KDE X11...)
    if (session_type == "x11" or (os.environ.get("DISPLAY") and not os.environ.get("WAYLAND_DISPLAY"))) and X11_BIN.is_file():
        ok, err = apply_shader_to_x11(item)
        if ok:
            return True, "X11 OpenGL en vivo", ""

    # 3) Wayland compositors without KDE Plasma plugin (GNOME Wayland, Sway, Hyprland, etc.)
    ok, label, err = apply_shader_static_fallback(item, desktop)
    if ok:
        return True, label, ""

    # Final fallback: try X11 host if DISPLAY is available (e.g. XWayland)
    if os.environ.get("DISPLAY") and X11_BIN.is_file():
        ok, err2 = apply_shader_to_x11(item)
        if ok:
            return True, "XWayland OpenGL", ""
        return False, "", err2

    return False, "", err


def capture_active_plasma_shader() -> tuple[str, str] | None:
    if not PLASMA_APPLETSRC.is_file():
        return None
    text = PLASMA_APPLETSRC.read_text(encoding="utf-8", errors="ignore")
    m_code = re.search(r"^selectedShaderCode=(.+)$", text, re.M)
    if m_code and m_code.group(1).strip():
        return "Capturado", m_code.group(1).replace("\\n", "\n")
    m_path = re.search(r"^selectedShaderPath=(.+)$", text, re.M)
    if not m_path:
        return None
    rel = m_path.group(1).strip()
    candidate = Path(rel) if rel.startswith("/") else (SHADER_WP_UI / rel)
    if candidate.is_file():
        return candidate.stem.replace("_", " "), candidate.read_text(encoding="utf-8", errors="ignore")
    return None


SPACE_TAGS = {"space", "galaxy", "nebula", "blackhole", "milkyway", "bayer", "hubble"}

CSS = b"""
* {
    font-family: "GohuFont uni14 Nerd Font", "GohuFont 14 Nerd Font Mono", "GohuFont 14 Nerd Font", monospace;
    font-size: 14px;
    border-radius: 0px;
}

window, .background {
    background-color: #090a10;
    color: #eef1fa;
}

headerbar {
    background-color: #0f121d;
    border-bottom: 2px solid #2b3350;
    padding: 4px 8px;
    min-height: 44px;
    box-shadow: none;
}

.app-title {
    font-family: "GohuFont uni14 Nerd Font", "GohuFont 14 Nerd Font Mono", monospace;
    font-size: 14px;
    font-weight: bold;
    color: #eef1fa;
    letter-spacing: 1px;
}

.app-subtitle {
    font-family: "GohuFont uni11 Nerd Font", "GohuFont 11 Nerd Font Mono", monospace;
    font-size: 11px;
    color: #7d88ad;
}

/* Crisp retro pixel buttons with hard 3px pixel drop shadows! */
button {
    background-color: #171c2c;
    color: #e6ebfa;
    border: 2px solid #354066;
    border-radius: 0px;
    padding: 5px 10px;
    box-shadow: 3px 3px 0px #030408;
    min-height: 28px;
}
button:hover {
    background-color: #212840;
    border-color: #5768a3;
    color: #ffffff;
}
button:active {
    background-color: #101422;
    box-shadow: 1px 1px 0px #030408;
}

button.suggested-action, .btn-apply {
    background-color: #d71921;
    color: #ffffff;
    border: 2px solid #ff6b70;
    box-shadow: 3px 3px 0px #030408;
}
button.suggested-action:hover, .btn-apply:hover {
    background-color: #f0242d;
    border-color: #ff9c9f;
}

button.destructive-action {
    background-color: #3a141c;
    color: #ff8e96;
    border: 2px solid #7c2432;
}
button.destructive-action:hover {
    background-color: #571b27;
    border-color: #d71921;
    color: #ffffff;
}

.btn-star {
    padding: 2px 7px;
    min-height: 24px;
    min-width: 28px;
    background-color: #141826;
    border: 2px solid #2e3756;
    color: #7c87ab;
    box-shadow: 2px 2px 0px #030408;
}
.btn-star.starred {
    background-color: #332610;
    border-color: #ffb84d;
    color: #ffd166;
}

/* Filter chips */
.filter-chip {
    font-family: "GohuFont uni11 Nerd Font", "GohuFont 11 Nerd Font Mono", monospace;
    font-size: 11px;
    padding: 3px 7px;
    min-height: 22px;
    background-color: #121624;
    color: #8c98be;
    border: 2px solid #262e49;
    box-shadow: 2px 2px 0px #030408;
}
.filter-chip:hover {
    color: #ffffff;
    border-color: #4f5e94;
}
.filter-chip.active-chip {
    background-color: #241522;
    color: #ffffff;
    border-color: #d71921;
}

/* Left Sidebar & Pixel Search Bar */
.vault-sidebar {
    background-color: #0d1019;
    border-right: 2px solid #2b3350;
}
.search-panel {
    background-color: #111522;
    border-bottom: 2px solid #262e49;
    padding: 10px;
}

entry, searchentry, spinbutton {
    background-color: #0a0d16;
    color: #eef1fa;
    border: 2px solid #2f3959;
    border-radius: 0px;
    padding: 4px 8px;
    box-shadow: inset 2px 2px 0px #04050a;
    min-height: 30px;
}
entry:focus-within, searchentry:focus-within, spinbutton:focus-within {
    border-color: #4deeea;
    outline: none;
}

/* Sidebar shader cards */
listbox {
    background-color: transparent;
}
listbox row {
    padding: 0px;
    background-color: transparent;
}
listbox row:selected {
    background-color: transparent;
}

.shader-card {
    background-color: #141928;
    border: 2px solid #28314d;
    padding: 7px;
    box-shadow: 3px 3px 0px #04050a;
}
listbox row:hover .shader-card {
    background-color: #1b2236;
    border-color: #4a598c;
}
listbox row:selected .shader-card {
    background-color: #1e2338;
    border: 2px solid #d71921;
    box-shadow: 3px 3px 0px #52090d;
}

.thumb-border {
    border: 2px solid #06070d;
    background-color: #040509;
}

.card-title {
    font-weight: bold;
    color: #f4f7ff;
}

.card-meta {
    font-family: "GohuFont uni11 Nerd Font", "GohuFont 11 Nerd Font Mono", monospace;
    font-size: 11px;
    color: #828eb5;
}

.active-badge {
    font-family: "GohuFont uni11 Nerd Font", "GohuFont 11 Nerd Font Mono", monospace;
    font-size: 11px;
    background-color: #d71921;
    color: #ffffff;
    border: 1px solid #ff8c90;
    padding: 1px 6px;
}

.tag-badge {
    font-family: "GohuFont uni11 Nerd Font", "GohuFont 11 Nerd Font Mono", monospace;
    font-size: 11px;
    background-color: #161d30;
    color: #6ce5e8;
    border: 1px solid #2d425c;
    padding: 1px 5px;
}

/* Right Inspector Panels */
.pixel-panel {
    background-color: #101421;
    border: 2px solid #29324f;
    padding: 12px;
    box-shadow: 4px 4px 0px #030408;
}

.monitor-bezel {
    background-color: #0c0f19;
    border: 3px solid #354166;
    padding: 6px;
    box-shadow: 4px 4px 0px #030408;
}
.monitor-bar {
    font-family: "GohuFont uni11 Nerd Font", "GohuFont 11 Nerd Font Mono", monospace;
    font-size: 11px;
    color: #6ce59c;
    padding-bottom: 4px;
}

.section-label {
    font-family: "GohuFont uni11 Nerd Font", "GohuFont 11 Nerd Font Mono", monospace;
    font-size: 11px;
    color: #8c98c2;
    letter-spacing: 1px;
}

.code-frame {
    border: 2px solid #2f3959;
    background-color: #090c14;
    box-shadow: inset 3px 3px 0px #040509;
}
.code-editor, .code-editor text {
    font-family: "GohuFont uni14 Nerd Font", "GohuFont 14 Nerd Font Mono", monospace;
    font-size: 14px;
    background-color: #090c14;
    color: #dce4fb;
}

.status-bar {
    background-color: #0b0e18;
    border: 2px solid #242d47;
    padding: 6px 10px;
}
.status-ok {
    color: #6ce59c;
}
.status-err {
    color: #ff6b72;
}

.counter-label {
    font-family: "GohuFont uni11 Nerd Font", "GohuFont 11 Nerd Font Mono", monospace;
    font-size: 11px;
    color: #6c779c;
}

checkbutton {
    color: #dbe2f8;
}
checkbutton check {
    border: 2px solid #3c4870;
    background-color: #0a0d16;
    border-radius: 0px;
}
checkbutton check:checked {
    background-color: #d71921;
    border-color: #ff7a80;
}

scrollbar slider {
    background-color: #2c3554;
    border-radius: 0px;
    min-width: 8px;
    min-height: 8px;
}
scrollbar slider:hover {
    background-color: #4d5d91;
}
"""


class ShaderVaultWindow(Adw.ApplicationWindow):
    def __init__(self, app: Adw.Application):
        super().__init__(application=app, title="PIXELSCAPE // 16-BIT")
        self.set_default_size(1200, 760)

        provider = Gtk.CssProvider()
        provider.load_from_data(CSS)
        Gtk.StyleContext.add_provider_for_display(
            Gdk.Display.get_default(), provider, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
        )

        self.vault = load_vault()
        self.current_id: str | None = None
        self._loading_ui = False
        self._editor_dirty = False
        self._loaded_mtime = 0.0
        self._search_text = ""
        self._active_filter = "all"

        # Keyboard shortcuts: Ctrl+F focuses search, F5 reloads from disk
        key_ctrl = Gtk.EventControllerKey()
        key_ctrl.connect("key-pressed", self._on_key_pressed)
        self.add_controller(key_ctrl)

        root_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        self.set_content(root_box)

        # HeaderBar
        header = Adw.HeaderBar()
        title_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        title_box.set_valign(Gtk.Align.CENTER)
        t_lbl = Gtk.Label(label="[ PIXELSCAPE // 16-BIT ]")
        t_lbl.add_css_class("app-title")
        s_lbl = Gtk.Label(label="MULTI-DESKTOP PIXEL-ART SHADER WALLPAPER MANAGER")
        s_lbl.add_css_class("app-subtitle")
        title_box.append(t_lbl)
        title_box.append(s_lbl)
        header.set_title_widget(title_box)
        root_box.append(header)

        btn_new = Gtk.Button(label="+ NUEVO")
        btn_new.connect("clicked", self.on_new_shader)
        header.pack_start(btn_new)

        btn_import = Gtk.Button(label="IMPORTAR")
        btn_import.set_tooltip_text("Importar archivo .frag o .glsl")
        btn_import.connect("clicked", self.on_import_frag)
        header.pack_start(btn_import)

        btn_capture = Gtk.Button(label="CAPTURAR")
        btn_capture.set_tooltip_text("Guarda una copia del shader actualmente activo en KDE Plasma")
        btn_capture.connect("clicked", self.on_capture_active)
        header.pack_start(btn_capture)

        btn_reload = Gtk.Button(label="↻ RECARGAR")
        btn_reload.set_tooltip_text("Recarga la galería y archivos .frag desde disco (F5)")
        btn_reload.connect("clicked", self.on_reload_disk)
        header.pack_start(btn_reload)

        self.btn_apply_top = Gtk.Button(label="▶ APLICAR")
        self.btn_apply_top.add_css_class("suggested-action")
        self.btn_apply_top.connect("clicked", self.on_apply_clicked)
        header.pack_end(self.btn_apply_top)

        btn_random = Gtk.Button(label="🎲 AZAR")
        btn_random.set_tooltip_text("Selecciona y aplica un shader al azar de la vista actual")
        btn_random.connect("clicked", self.on_random_clicked)
        header.pack_end(btn_random)

        # Split content
        paned = Gtk.Paned(orientation=Gtk.Orientation.HORIZONTAL)
        paned.set_vexpand(True)
        paned.set_position(356)
        root_box.append(paned)

        # =====================================================================
        # LEFT SIDEBAR: SEARCH + FILTER CHIPS + PIXEL GALLERY LIST
        # =====================================================================
        sidebar_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        sidebar_box.add_css_class("vault-sidebar")
        sidebar_box.set_size_request(320, -1)
        paned.set_start_child(sidebar_box)

        search_panel = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        search_panel.add_css_class("search-panel")
        sidebar_box.append(search_panel)

        self.search_entry = Gtk.SearchEntry()
        self.search_entry.set_placeholder_text("Buscar shader, tag... (Ctrl+F)")
        self.search_entry.connect("search-changed", self.on_search_changed)
        search_panel.append(self.search_entry)

        # Filter chips row
        chips_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=5)
        search_panel.append(chips_row)
        self.filter_buttons: dict[str, Gtk.Button] = {}
        for fid, flabel in [
            ("all", "TODOS"),
            ("fav", "★ FAV"),
            ("land", "PAISAJES"),
            ("space", "ESPACIO"),
            ("custom", "CUSTOM"),
        ]:
            b = Gtk.Button(label=flabel)
            b.add_css_class("filter-chip")
            if fid == "all":
                b.add_css_class("active-chip")
            b.connect("clicked", self.on_filter_clicked, fid)
            chips_row.append(b)
            self.filter_buttons[fid] = b

        self.counter_label = Gtk.Label(xalign=0)
        self.counter_label.add_css_class("counter-label")
        search_panel.append(self.counter_label)

        side_scroll = Gtk.ScrolledWindow()
        side_scroll.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)
        side_scroll.set_vexpand(True)
        sidebar_box.append(side_scroll)

        self.listbox = Gtk.ListBox()
        self.listbox.set_selection_mode(Gtk.SelectionMode.SINGLE)
        self.listbox.set_margin_top(10)
        self.listbox.set_margin_bottom(10)
        self.listbox.set_margin_start(10)
        self.listbox.set_margin_end(10)
        self.listbox.connect("row-selected", self.on_row_selected)
        side_scroll.set_child(self.listbox)

        # =====================================================================
        # RIGHT INSPECTOR: RETRO MONITOR PREVIEW + METADATA + CODE EDITOR
        # =====================================================================
        right_scroll = Gtk.ScrolledWindow()
        right_scroll.set_vexpand(True)
        right_scroll.set_hexpand(True)
        paned.set_end_child(right_scroll)

        right = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12)
        right.set_margin_top(14)
        right.set_margin_bottom(14)
        right.set_margin_start(16)
        right.set_margin_end(16)
        right_scroll.set_child(right)

        # Top Monitor + Metadata Card
        top_panel = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=16)
        top_panel.add_css_class("pixel-panel")
        right.append(top_panel)

        # Retro CRT-style Preview Monitor
        monitor_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=4)
        monitor_box.add_css_class("monitor-bezel")
        monitor_box.set_valign(Gtk.Align.START)
        top_panel.append(monitor_box)

        mon_hdr = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=6)
        self.monitor_status = Gtk.Label(label="● CRT PREVIEW // 640x360", xalign=0)
        self.monitor_status.add_css_class("monitor-bar")
        self.monitor_status.set_hexpand(True)
        mon_hdr.append(self.monitor_status)

        self.btn_fav = Gtk.Button(label="☆")
        self.btn_fav.add_css_class("btn-star")
        self.btn_fav.set_tooltip_text("Marcar o desmarcar como favorito")
        self.btn_fav.connect("clicked", self.on_toggle_favorite)
        mon_hdr.append(self.btn_fav)
        monitor_box.append(mon_hdr)

        self.preview_pic = Gtk.Picture()
        self.preview_pic.set_size_request(384, 216)
        self.preview_pic.set_content_fit(Gtk.ContentFit.COVER)
        self.preview_pic.add_css_class("thumb-border")
        monitor_box.append(self.preview_pic)

        # Tags strip right under preview
        self.tags_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=4)
        self.tags_box.set_margin_top(4)
        monitor_box.append(self.tags_box)

        # Right Metadata Form
        meta_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=7)
        meta_box.set_hexpand(True)
        top_panel.append(meta_box)

        meta_box.append(self._section_label("NOMBRE DEL SHADER"))
        self.name_entry = Gtk.Entry()
        meta_box.append(self.name_entry)

        meta_box.append(self._section_label("DESCRIPCIÓN"))
        self.desc_entry = Gtk.Entry()
        meta_box.append(self.desc_entry)

        meta_box.append(self._section_label("ETIQUETAS (SEPARADAS POR COMA)"))
        self.tags_entry = Gtk.Entry()
        self.tags_entry.set_placeholder_text("pixelart, ocean, ghibli...")
        meta_box.append(self.tags_entry)

        # FPS, Speed, Mouse controls
        ctrl_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        ctrl_row.set_margin_top(2)
        meta_box.append(ctrl_row)

        fps_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=3)
        fps_box.append(self._section_label("FPS"))
        self.fps_spin = Gtk.SpinButton.new_with_range(10, 60, 2)
        fps_box.append(self.fps_spin)
        ctrl_row.append(fps_box)

        spd_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=3)
        spd_box.append(self._section_label("VELOCIDAD"))
        self.speed_spin = Gtk.SpinButton.new_with_range(0.0, 3.0, 0.05)
        self.speed_spin.set_digits(2)
        spd_box.append(self.speed_spin)
        ctrl_row.append(spd_box)

        self.mouse_check = Gtk.CheckButton(label="PARALAJE MOUSE")
        self.mouse_check.set_valign(Gtk.Align.END)
        ctrl_row.append(self.mouse_check)

        # Action bar
        act_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        right.append(act_row)

        btn_apply_inline = Gtk.Button(label="▶ APLICAR AL ESCRITORIO")
        btn_apply_inline.add_css_class("btn-apply")
        btn_apply_inline.connect("clicked", self.on_apply_clicked)
        act_row.append(btn_apply_inline)

        self.btn_save = Gtk.Button(label="💾 GUARDAR Y RENDERIZAR")
        self.btn_save.connect("clicked", self.on_save_clicked)
        act_row.append(self.btn_save)

        btn_dup = Gtk.Button(label="❏ SNAPSHOT")
        btn_dup.set_tooltip_text("Guardar una copia de este shader")
        btn_dup.connect("clicked", self.on_duplicate_clicked)
        act_row.append(btn_dup)

        spacer = Gtk.Box()
        spacer.set_hexpand(True)
        act_row.append(spacer)

        btn_del = Gtk.Button(label="✕ ELIMINAR")
        btn_del.add_css_class("destructive-action")
        btn_del.connect("clicked", self.on_delete_clicked)
        act_row.append(btn_del)

        # Retro Terminal Status Bar
        status_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        status_box.add_css_class("status-bar")
        right.append(status_box)

        self.status_label = Gtk.Label(label="> LISTO. SELECCIONA UN SHADER PARA PREVISUALIZAR O APLICAR.", xalign=0)
        self.status_label.add_css_class("status-ok")
        self.status_label.set_wrap(True)
        status_box.append(self.status_label)

        # GLSL Code Editor
        code_panel = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
        code_panel.add_css_class("pixel-panel")
        code_panel.set_vexpand(True)
        right.append(code_panel)

        code_hdr = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        code_hdr.append(self._section_label("EDITOR GLSL // SHADERTOY (.FRAG)"))
        self.file_path_label = Gtk.Label(xalign=1)
        self.file_path_label.add_css_class("counter-label")
        self.file_path_label.set_hexpand(True)
        code_hdr.append(self.file_path_label)
        code_panel.append(code_hdr)

        code_scroll = Gtk.ScrolledWindow()
        code_scroll.add_css_class("code-frame")
        code_scroll.set_vexpand(True)
        code_scroll.set_min_content_height(240)
        code_panel.append(code_scroll)

        self.code_view = Gtk.TextView()
        self.code_view.set_monospace(True)
        self.code_view.add_css_class("code-editor")
        self.code_view.set_top_margin(8)
        self.code_view.set_bottom_margin(8)
        self.code_view.set_left_margin(10)
        self.code_view.set_right_margin(10)
        self.code_view.get_buffer().connect("changed", self._on_code_changed)
        code_scroll.set_child(self.code_view)

        self.refresh_list(select_id=self.vault.get("activeId"))

    def _section_label(self, text: str) -> Gtk.Label:
        lbl = Gtk.Label(label=text, xalign=0)
        lbl.add_css_class("section-label")
        return lbl

    def _on_key_pressed(self, _ctrl, keyval: int, _keycode: int, state: Gdk.ModifierType) -> bool:
        ctrl = bool(state & Gdk.ModifierType.CONTROL_MASK)
        if ctrl and keyval in (Gdk.KEY_f, Gdk.KEY_F):
            self.search_entry.grab_focus()
            self.search_entry.select_region(0, -1)
            return True
        if keyval == Gdk.KEY_F5:
            self.on_reload_disk(None)
            return True
        return False

    def set_status(self, text: str, ok: bool = True) -> None:
        self.status_label.remove_css_class("status-ok")
        self.status_label.remove_css_class("status-err")
        self.status_label.add_css_class("status-ok" if ok else "status-err")
        prefix = "> " if ok else "! "
        self.status_label.set_text(f"{prefix}{text}")

    def get_item(self, shader_id: str | None) -> dict | None:
        for s in self.vault.get("shaders", []):
            if s["id"] == shader_id:
                return s
        return None

    def _matches_filters(self, item: dict) -> bool:
        tags = {str(t).lower() for t in item.get("tags", [])}
        f = self._active_filter
        if f == "fav" and not item.get("favorite", False):
            return False
        if f == "space" and not (tags & SPACE_TAGS):
            return False
        if f == "custom" and "custom" not in tags:
            return False
        if f == "land" and ((tags & SPACE_TAGS) or "custom" in tags):
            return False

        q = strip_accents(self._search_text).strip()
        if not q:
            return True
        hay = strip_accents(
            " ".join([
                item.get("name", ""),
                item.get("description", ""),
                item.get("id", ""),
                " ".join(item.get("tags", [])),
            ])
        )
        return all(tok in hay for tok in q.split())

    def _filtered_shaders(self) -> list[dict]:
        return [s for s in self.vault.get("shaders", []) if self._matches_filters(s)]

    def on_search_changed(self, entry: Gtk.SearchEntry) -> None:
        self._search_text = entry.get_text()
        self.refresh_list(select_id=self.current_id)

    def on_filter_clicked(self, _btn: Gtk.Button, fid: str) -> None:
        self._active_filter = fid
        for k, b in self.filter_buttons.items():
            if k == fid:
                b.add_css_class("active-chip")
            else:
                b.remove_css_class("active-chip")
        self.refresh_list(select_id=self.current_id)

    def on_reload_disk(self, _btn: Gtk.Button | None) -> None:
        self.vault = load_vault()
        self._editor_dirty = False
        self.refresh_list(select_id=self.current_id or self.vault.get("activeId"))
        self.set_status("GALERÍA Y ARCHIVOS .FRAG RECARGADOS DESDE DISCO.", True)

    def on_random_clicked(self, _btn: Gtk.Button) -> None:
        items = self._filtered_shaders() or self.vault.get("shaders", [])
        if not items:
            return
        pool = [s for s in items if s["id"] != self.current_id] or items
        pick = random.choice(pool)
        self.refresh_list(select_id=pick["id"])
        self.on_apply_clicked(None)

    def on_toggle_favorite(self, _btn: Gtk.Button) -> None:
        item = self.get_item(self.current_id)
        if not item:
            return
        item["favorite"] = not bool(item.get("favorite", False))
        save_vault(self.vault)
        self._update_fav_button(item)
        self.refresh_list(select_id=item["id"])
        msg = "AÑADIDO A FAVORITOS ★" if item["favorite"] else "QUITADO DE FAVORITOS"
        self.set_status(f"«{item['name']}» {msg}.", True)

    def _update_fav_button(self, item: dict) -> None:
        fav = bool(item.get("favorite", False))
        self.btn_fav.set_label("★" if fav else "☆")
        if fav:
            self.btn_fav.add_css_class("starred")
        else:
            self.btn_fav.remove_css_class("starred")

    def _update_tags_strip(self, item: dict) -> None:
        while (ch := self.tags_box.get_first_child()) is not None:
            self.tags_box.remove(ch)
        for t in item.get("tags", [])[:6]:
            lbl = Gtk.Label(label=f"#{t}")
            lbl.add_css_class("tag-badge")
            self.tags_box.append(lbl)

    def refresh_list(self, select_id: str | None = None) -> None:
        while (child := self.listbox.get_first_child()) is not None:
            self.listbox.remove(child)

        all_items = self.vault.get("shaders", [])
        visible = self._filtered_shaders()
        self.counter_label.set_text(f"MOSTRANDO {len(visible)} / {len(all_items)} SHADERS")

        if not visible:
            empty_row = Gtk.ListBoxRow()
            empty_row.set_selectable(False)
            empty_row.shader_id = None
            box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
            box.add_css_class("shader-card")
            box.set_margin_top(6)
            lbl = Gtk.Label(label="SIN COINCIDENCIAS EN LA GALERÍA")
            lbl.add_css_class("card-meta")
            box.append(lbl)
            btn_clear = Gtk.Button(label="LIMPIAR FILTROS")
            btn_clear.connect("clicked", self._clear_filters)
            box.append(btn_clear)
            empty_row.set_child(box)
            self.listbox.append(empty_row)
            return

        active_id = self.vault.get("activeId", "")
        target_row = None
        for item in visible:
            row = Gtk.ListBoxRow()
            row.shader_id = item["id"]
            row.set_margin_bottom(9)

            card = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
            card.add_css_class("shader-card")
            row.set_child(card)

            thumb = VAULT_DIR / item["thumbnail"]
            pic = Gtk.Picture()
            pic.set_size_request(280, 157)
            pic.set_content_fit(Gtk.ContentFit.COVER)
            pic.add_css_class("thumb-border")
            if thumb.is_file():
                pic.set_filename(str(thumb))
            card.append(pic)

            title_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=6)
            card.append(title_row)

            prefix = "★ " if item.get("favorite", False) else ""
            name_lbl = Gtk.Label(label=f"{prefix}{item['name']}", xalign=0)
            name_lbl.add_css_class("card-title")
            name_lbl.set_hexpand(True)
            name_lbl.set_ellipsize(3)
            title_row.append(name_lbl)

            if item["id"] == active_id:
                badge = Gtk.Label(label="ACTIVO")
                badge.add_css_class("active-badge")
                title_row.append(badge)

            tag_str = " ".join(f"#{t}" for t in item.get("tags", [])[:3])
            sub = Gtk.Label(
                label=f"{item.get('fps', 24)}FPS · {item.get('speed', 0.7):.2f}x  {tag_str}",
                xalign=0,
            )
            sub.add_css_class("card-meta")
            sub.set_ellipsize(3)
            card.append(sub)

            self.listbox.append(row)
            if item["id"] == select_id or target_row is None:
                target_row = row

        if target_row is not None:
            self.listbox.select_row(target_row)

    def _clear_filters(self, _btn: Gtk.Button) -> None:
        self.search_entry.set_text("")
        self.on_filter_clicked(_btn, "all")

    def on_row_selected(self, _lb: Gtk.ListBox, row: Gtk.ListBoxRow | None) -> None:
        if row is None or getattr(row, "shader_id", None) is None:
            return
        item = self.get_item(row.shader_id)
        if not item:
            return
        self._loading_ui = True
        self.current_id = item["id"]
        self.name_entry.set_text(item.get("name", ""))
        self.desc_entry.set_text(item.get("description", ""))
        self.tags_entry.set_text(", ".join(item.get("tags", [])))
        self.fps_spin.set_value(int(item.get("fps", 24)))
        self.speed_spin.set_value(float(item.get("speed", 0.7)))
        self.mouse_check.set_active(bool(item.get("mouse", True)))
        self._update_fav_button(item)
        self._update_tags_strip(item)
        self.file_path_label.set_text(item.get("file", ""))

        is_act = item["id"] == self.vault.get("activeId", "")
        self.monitor_status.set_text(
            "● ACTIVO EN ESCRITORIO // 640x360" if is_act else "○ CRT PREVIEW // 640x360"
        )

        frag = VAULT_DIR / item["file"]
        code = frag.read_text(encoding="utf-8", errors="ignore") if frag.is_file() else ""
        self._loaded_mtime = frag.stat().st_mtime if frag.is_file() else 0.0
        self.code_view.get_buffer().set_text(code)
        self._editor_dirty = False

        thumb = VAULT_DIR / item["thumbnail"]
        if thumb.is_file():
            self.preview_pic.set_filename(str(thumb))
        else:
            self.preview_pic.set_filename(None)
        self._loading_ui = False

    def _on_code_changed(self, _buf) -> None:
        if not self._loading_ui:
            self._editor_dirty = True

    def _current_code(self) -> str:
        buf = self.code_view.get_buffer()
        return buf.get_text(buf.get_start_iter(), buf.get_end_iter(), True)

    def _persist_current(self) -> dict | None:
        item = self.get_item(self.current_id)
        if not item:
            return None
        item["name"] = self.name_entry.get_text().strip() or item["id"]
        item["description"] = self.desc_entry.get_text().strip()
        raw_tags = [t.strip().lower().lstrip("#") for t in self.tags_entry.get_text().split(",")]
        item["tags"] = [t for t in raw_tags if t] or ["pixelart"]
        item["fps"] = int(self.fps_spin.get_value())
        item["speed"] = round(float(self.speed_spin.get_value()), 2)
        item["mouse"] = self.mouse_check.get_active()
        frag = VAULT_DIR / item["file"]
        disk_mtime = frag.stat().st_mtime if frag.is_file() else 0.0
        if not self._editor_dirty and disk_mtime > self._loaded_mtime:
            fresh = frag.read_text(encoding="utf-8", errors="ignore")
            self._loading_ui = True
            self.code_view.get_buffer().set_text(fresh)
            self._loading_ui = False
            self._loaded_mtime = disk_mtime
        else:
            frag.write_text(self._current_code(), encoding="utf-8")
            self._loaded_mtime = frag.stat().st_mtime
            self._editor_dirty = False
        save_vault(self.vault)
        return item

    def on_save_clicked(self, _btn: Gtk.Button) -> None:
        item = self._persist_current()
        if not item:
            return
        self.set_status("COMPILANDO GLSL Y GENERANDO VISTA PREVIA...", True)
        self.btn_save.set_sensitive(False)

        def worker():
            ok, err = render_thumbnail(VAULT_DIR / item["file"], VAULT_DIR / item["thumbnail"])
            GLib.idle_add(self._after_save, item["id"], ok, err)

        threading.Thread(target=worker, daemon=True).start()

    def _after_save(self, shader_id: str, ok: bool, err: str) -> None:
        self.btn_save.set_sensitive(True)
        if ok:
            self.set_status("GUARDADO Y MINIATURA ACTUALIZADA CORRECTAMENTE.", True)
            self.refresh_list(select_id=shader_id)
        else:
            self.set_status(f"GUARDADO, PERO FALLÓ COMPILACIÓN GLSL: {err}", False)

    def on_apply_clicked(self, _btn: Gtk.Button | None) -> None:
        item = self._persist_current()
        if not item:
            return
        self.set_status(f"APLICANDO «{item['name']}» AL ESCRITORIO...", True)
        ok, backend, err = apply_shader_to_desktop(item)
        if ok:
            self.vault["activeId"] = item["id"]
            save_vault(self.vault)
            self.refresh_list(select_id=item["id"])
            self.set_status(f"¡«{item['name']}» APLICADO EN {backend.upper()}!", True)
        else:
            self.set_status(f"ERROR AL APLICAR: {err}", False)

    def _create_shader_entry(self, name: str, desc: str, code: str, fps: int = 24, speed: float = 0.7, mouse: bool = True) -> None:
        base_id = slugify(name)
        existing_ids = {s["id"] for s in self.vault.get("shaders", [])}
        uid = base_id
        n = 2
        while uid in existing_ids:
            uid = f"{base_id}-{n}"
            n += 1

        frag_rel = f"library/{uid}.frag"
        thumb_rel = f"thumbnails/{uid}.png"
        (VAULT_DIR / frag_rel).write_text(code, encoding="utf-8")

        item = {
            "id": uid,
            "name": name,
            "description": desc,
            "file": frag_rel,
            "thumbnail": thumb_rel,
            "fps": fps,
            "speed": speed,
            "mouse": mouse,
            "favorite": False,
            "tags": ["custom"],
        }
        self.vault.setdefault("shaders", []).insert(0, item)
        save_vault(self.vault)
        self.set_status(f"CREANDO VISTA PREVIA PARA «{name}»...", True)

        def worker():
            ok, err = render_thumbnail(VAULT_DIR / frag_rel, VAULT_DIR / thumb_rel)
            GLib.idle_add(self._after_create, uid, name, ok, err)

        threading.Thread(target=worker, daemon=True).start()

    def _after_create(self, uid: str, name: str, ok: bool, err: str) -> None:
        self.refresh_list(select_id=uid)
        if ok:
            self.set_status(f"GUARDADO «{name}» EN TU GALERÍA.", True)
        else:
            self.set_status(f"GUARDADO «{name}» (AVISO DE MINIATURA: {err})", False)

    def on_duplicate_clicked(self, _btn: Gtk.Button) -> None:
        item = self.get_item(self.current_id)
        if not item:
            return
        new_name = f"{self.name_entry.get_text().strip() or item['name']} (Copia)"
        self._create_shader_entry(
            name=new_name,
            desc=self.desc_entry.get_text().strip(),
            code=self._current_code(),
            fps=int(self.fps_spin.get_value()),
            speed=round(float(self.speed_spin.get_value()), 2),
            mouse=self.mouse_check.get_active(),
        )

    def on_new_shader(self, _btn: Gtk.Button) -> None:
        starter = (
            "// Nuevo shader personalizado\n"
            "void mainImage(out vec4 fragColor, in vec2 fragCoord) {\n"
            "    vec2 uv = fragCoord / iResolution.xy;\n"
            "    vec3 col = 0.5 + 0.5 * cos(iTime * 0.4 + uv.xyx + vec3(0.0, 2.0, 4.0));\n"
            "    fragColor = vec4(col * 0.6, 1.0);\n"
            "}\n"
        )
        self._create_shader_entry("Nuevo Shader", "Shader personalizado", starter)

    def on_capture_active(self, _btn: Gtk.Button) -> None:
        captured = capture_active_plasma_shader()
        if not captured:
            self.set_status("NO SE PUDO DETECTAR NINGÚN SHADER ACTIVO EN SHADER WALLPAPER.", False)
            return
        name, code = captured
        self._create_shader_entry(f"{name} (Snapshot)", "Capturado desde el fondo activo de KDE", code)

    def on_import_frag(self, _btn: Gtk.Button) -> None:
        dialog = Gtk.FileDialog(title="Importar shader (.frag / .glsl)")
        f_filter = Gtk.FileFilter()
        f_filter.set_name("Shaders GLSL (*.frag, *.glsl)")
        f_filter.add_pattern("*.frag")
        f_filter.add_pattern("*.glsl")
        filters = Gio.ListStore.new(Gtk.FileFilter)
        filters.append(f_filter)
        dialog.set_filters(filters)
        dialog.open(self, None, self._on_import_done)

    def _on_import_done(self, dialog: Gtk.FileDialog, result) -> None:
        try:
            gfile = dialog.open_finish(result)
        except Exception:
            return
        if not gfile:
            return
        path = Path(gfile.get_path())
        code = path.read_text(encoding="utf-8", errors="ignore")
        self._create_shader_entry(path.stem.replace("_", " "), f"Importado desde {path.name}", code)

    def on_delete_clicked(self, _btn: Gtk.Button) -> None:
        if len(self.vault.get("shaders", [])) <= 1:
            self.set_status("MANTÉN AL MENOS UN SHADER EN LA GALERÍA.", False)
            return
        item = self.get_item(self.current_id)
        if not item:
            return
        dlg = Adw.AlertDialog(
            heading=f"¿Eliminar «{item['name']}»?",
            body="Se borrará este archivo .frag y su miniatura de Shader Vault.",
        )
        dlg.add_response("cancel", "Cancelar")
        dlg.add_response("delete", "Eliminar")
        dlg.set_response_appearance("delete", Adw.ResponseAppearance.DESTRUCTIVE)
        dlg.connect("response", self._confirm_delete, item)
        dlg.present(self)

    def _confirm_delete(self, _dlg: Adw.AlertDialog, response: str, item: dict) -> None:
        if response != "delete":
            return
        (VAULT_DIR / item["file"]).unlink(missing_ok=True)
        (VAULT_DIR / item["thumbnail"]).unlink(missing_ok=True)
        self.vault["shaders"] = [s for s in self.vault["shaders"] if s["id"] != item["id"]]
        if self.vault.get("activeId") == item["id"]:
            self.vault["activeId"] = self.vault["shaders"][0]["id"] if self.vault["shaders"] else ""
        save_vault(self.vault, deleted_id=item["id"])
        self.refresh_list(select_id=self.vault.get("activeId"))
        self.set_status(f"ELIMINADO «{item['name']}».", True)


class ShaderVaultApp(Adw.Application):
    def __init__(self):
        super().__init__(application_id="io.github.pixelscape.app")

    def do_activate(self):
        Adw.StyleManager.get_default().set_color_scheme(Adw.ColorScheme.FORCE_DARK)
        win = self.props.active_window
        if not win:
            win = ShaderVaultWindow(self)
        win.present()


if __name__ == "__main__":
    raise SystemExit(ShaderVaultApp().run())
