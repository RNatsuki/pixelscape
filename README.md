# Pixelscape

**Galería y gestor pixel-art de fondos de pantalla GLSL animados y ultraligeros para KDE Plasma 6.**

![Pixelscape — Faro en el Mar](thumbnails/moonlit-lighthouse-sea.png)

## Características

- **27 paisajes y escenas pixel-art incluidos**, compilados y verificados en OpenGL ES 3.0 sin raymarching 3D pesado (ideales para laptops e iGPUs).
- **Interfaz retro pixel-art en GTK4 + Libadwaita** con tipografía **GohuFont**, estética de monitor CRT, buscador en vivo (`Ctrl+F`) sin distinción de acentos, filtros por categoría (`TODOS`, `★ FAV`, `PAISAJES`, `ESPACIO`, `CUSTOM`) y botón de fondo aleatorio (`🎲 AZAR`).
- **Editor GLSL integrado** con compilación y generación de miniaturas offline en 1 clic (`render_shader`).
- **Aplicación directa en KDE Plasma 6** sobre el plugin *Shader Wallpaper* (`online.knowmad.shaderwallpaper`).
- **Snapshots, favoritos, etiquetas editables y recarga en vivo (`F5`)**.

---

## Galería incluida (27 shaders)

| Paisaje | Vista previa |
|---|---|
| **Jesús Caminando sobre el Agua** — Tormenta en Galilea, relámpagos, lluvia, barca con farol, Pedro y Jesús sobre el agua en calma | ![](thumbnails/jesus-walking-on-water.png) |
| **La Resurrección (La Tumba Vacía)** — Amanecer de Pascua, tumba radiante abierta, lienzos doblados, piedra rodada, ángel y lirios | ![](thumbnails/the-empty-tomb.png) |
| **La Ascensión (Monte de los Olivos)** — Cielo abriéndose en rayos y nubes, Jesús ascendiendo, 11 apóstoles, 2 ángeles y Jerusalén | ![](thumbnails/the-ascension.png) |
| **El Bautismo en el Río Jordán** — Haz de luz sobre el río curvo, Jesús y Juan con ondas, paloma blanca, palmeras y juncos | ![](thumbnails/baptism-in-the-jordan.png) |
| **La Última Cena (El Cenáculo)** — 3 ventanales arqueados, candelabros, tapices, cáliz, panes, Jesús y los 12 apóstoles | ![](thumbnails/the-last-supper.png) |
| **El Sermón de la Montaña** — Amanecer sobre el Mar de Galilea, barcas, olivo, multitud, lirios, amapolas y palomas | ![](thumbnails/sermon-on-the-mount.png) |
| **Monte Gólgota (La Crucifixión)** — Eclipse crepuscular, tres cruces, rayos de luz, Jerusalén amurallada, brasero, María y Juan y paloma blanca | ![](thumbnails/golgotha-crucifixion.png) |
| **Faro en el Mar bajo Luna Llena** — Nubes en 2 capas, pescador, gato, velero, ferry, ballena y *easter egg* | ![](thumbnails/moonlit-lighthouse-sea.png) |
| **Tormenta Eléctrica sobre Montañas** — Cumulonimbus, rayos ramificados, tren en viaducto, cascada y chalet | ![](thumbnails/mountain-lightning-storm.png) |
| **Isla Flotante en las Nubes (Ghibli)** — Mar de nubes doradas, árbol gigante, cristal cian, dirigibles y biplano rojo | ![](thumbnails/floating-sky-island-ghibli.png) |
| **Isla Volcánica en Erupción Nocturna** — Ríos de lava, columna de ceniza, relámpagos volcánicos, barco y fénix | ![](thumbnails/volcanic-island-eruption.png) |
| **Oasis en el Desierto (Noche Estrellada)** — Pirámides 3D, caravana de camellos, laguna, fogata y alfombra mágica | ![](thumbnails/starlit-desert-oasis.png) |
| **Santuario Japonés (Sakura)** — Pagoda, puerta torii, Monte Fuji, estanque koi, pétalos y zorro kitsune | ![](thumbnails/sakura-shrine-pond.png) |
| **Estación de Tren en la Nieve** — Tren expreso con foco cálido, reloj iluminado, faroles, nieve en 3 capas | ![](thumbnails/snowy-train-station.png) |
| **Bosque Encantado Bioluminiscente** — Hongos luminosos GI, cascada, puente antiguo y ciervo espiritual | ![](thumbnails/bioluminescent-forest.png) |
| **Puerto Medieval al Atardecer** — Castillo, casitas escalonadas, carabela, gaviotas y dragón lejano | ![](thumbnails/medieval-sunset-harbor.png) |
| **Arrecife Submarino (Atlántida)** — Rayos solares, columnas con runas, corales, peces y mantarraya | ![](thumbnails/atlantis-coral-reef.png) |

Además incluye: **Vía Láctea en las Montañas**, **Aurora Boreal en Bosque de Pinos**, **Lluvia Cyberpunk / Tokio Nocturno**, **Agujero Negro Gargantúa**, **Atardecer Synthwave**, **Pradera Nocturna Stardew (Luciérnagas)**, **Pilares de la Creación**, **Stardew Galaxy**, **Galaxy Spirals Retro Pixel** y **Galaxy Spirals HD**.

---

## Instalación

### Desde AUR (`yay`) — Arch / CachyOS / EndeavourOS
```bash
yay -S pixelscape-git
```
*(Consulta [packaging/AUR_GUIDE.md](packaging/AUR_GUIDE.md) para publicar el paquete en AUR).*

### Desde el código fuente
Dependencias: `python`, `python-gobject`, `gtk4`, `libadwaita`, `mesa`, `gcc`, `ffmpeg` (y opcionalmente `ttf-gohufont-nerd` y `qt6-tools` para `qdbus6`).

```bash
git clone https://github.com/TU_USUARIO/pixelscape.git
cd pixelscape
make
python3 pixelscape.py
```

Para instalarlo en el sistema:
```bash
sudo make install
```

### Windows 10 / 11 *(nativo, sin Lively ni Wallpaper Engine)*
Pixelscape incluye su propio motor nativo en **C++ / Win32 + OpenGL 3.3** ([native/pixelscape_win.cpp](native/pixelscape_win.cpp)) que se acopla directamente detrás de los iconos del escritorio (`WorkerW`) e integra un menú en la **bandeja del sistema** para cambiar entre los 20 paisajes en vivo, pausar o elegir al azar — **cero herramientas externas**.

- **Compilación automática en GitHub Actions**: cada push a `main` o tag `v*` genera `Pixelscape-Windows-x64.zip` listo para descomprimir y ejecutar `pixelscape-wallpaper.exe`.
- **Compilar manualmente en Windows (MSVC / CMake)**:
  ```powershell
  cmake -S native -B build-win
  cmake --build build-win --config Release
  ```

### Requisitos en Linux / KDE Plasma
Instala el plugin **Shader Wallpaper** (`online.knowmad.shaderwallpaper`):
*Clic derecho en el escritorio → Configurar escritorio y fondo de pantalla → Obtener nuevos complementos → Shader Wallpaper*.

---

## Atajos de teclado
- **`Ctrl+F`** — Enfocar el buscador en vivo.
- **`F5`** — Recargar la galería y archivos `.frag` desde disco.

## Contribuir con nuevos paisajes
¿Quieres crear tu propio paisaje pixel-art y añadirlo a la colección? Revisa **[CONTRIBUTING.md](CONTRIBUTING.md)** y usa la plantilla **[templates/starter-landscape.frag](templates/starter-landscape.frag)**.

## Roadmap
Consulta **[ROADMAP.md](ROADMAP.md)** para conocer los planes futuros, incluyendo el desarrollo de **Pixelscape Studio** (editor visual por capas para crear fondos sin escribir GLSL).

## Licencia
MIT — Consulta [LICENSE](LICENSE).
