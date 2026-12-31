# Guía para Publicar Pixelscape en GitHub y AUR (`yay`)

## Parte 1: Subir el repositorio a GitHub

1. Crea un repositorio nuevo y vacío en GitHub llamado `pixelscape` (sin README ni `.gitignore`).
2. Dentro de esta carpeta (`pixelscape/`), vincula tu remoto y sube la rama principal:

```bash
git remote add origin https://github.com/TU_USUARIO/pixelscape.git
git branch -M main
git push -u origin main
git tag -a v1.0.0 -m "Pixelscape v1.0.0 — 20 pixel-art shader landscapes"
git push origin v1.0.0
```

3. Reemplaza `TU_USUARIO` y tu correo en `packaging/PKGBUILD`.

---

## Parte 2: Publicar en AUR para instalar con `yay -S pixelscape-git`

### 1. Crear cuenta y llave SSH en AUR
1. Crea una cuenta en https://aur.archlinux.org/register
2. Agrega tu llave SSH pública (`~/.ssh/id_ed25519.pub`) en el perfil de AUR.
3. Prueba la conexión:
   ```bash
   ssh aur@aur.archlinux.org help
   ```

### 2. Clonar el paquete vacío de AUR
```bash
git clone ssh://aur@aur.archlinux.org/pixelscape-git.git /tmp/aur-pixelscape-git
cp packaging/PKGBUILD /tmp/aur-pixelscape-git/
cd /tmp/aur-pixelscape-git
```

### 3. Probar la compilación local con `makepkg`
```bash
makepkg -si
```
Verifica que la app se instale correctamente, abra con `pixelscape` y aparezca en tu menú de aplicaciones.

### 4. Generar `.SRCINFO` y subir a AUR
```bash
makepkg --printsrcinfo > .SRCINFO
git add PKGBUILD .SRCINFO
git commit -m "Initial release: pixelscape-git 1.0.0"
git push origin master
```

¡Listo! A partir de ese momento cualquier usuario de Arch / CachyOS / EndeavourOS podrá instalarla con:

```bash
yay -S pixelscape-git
```

---

## Notas importantes de empaquetado
- La app ya separa datos de sistema y de usuario:
  - Assets de solo lectura: `/usr/share/pixelscape/`
  - Binario compilado: `/usr/lib/pixelscape/render_shader`
  - Galería editable del usuario: `~/.local/share/pixelscape/`
- Cuando publiques una actualización con nuevos shaders, la app los **fusionará automáticamente** en la galería de cada usuario sin borrar sus favoritos ni sus shaders personalizados.
- Si quieres ofrecer la fuente pixelada automáticamente, `ttf-gohufont-nerd` ya está listado en `optdepends` (y la app usa `monospace` como respaldo si no está instalada).
