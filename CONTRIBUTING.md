# Guía para Creadores — Cómo añadir un nuevo paisaje a Pixelscape

¡Gracias por contribuir! Pixelscape vive de paisajes pixel-art ligeros, detallados y con vida propia.

## 1. Requisitos técnicos

Cada shader debe ser **Shadertoy GLSL estándar** compatible con OpenGL ES 3.0 y `online.knowmad.shaderwallpaper`:

- Punto de entrada: `void mainImage(out vec4 fragColor, in vec2 fragCoord)`
- Uniforms disponibles: `iResolution` (`vec3`), `iTime` (`float`), `iMouse` (`vec4`)
- **Sin texturas externas** (`iChannel0..3`) ni buffers multi-pass.
- **Ultraligero para GPU integradas / laptops**: usa matemática 2D analítica. **Evita raymarching 3D pesado** y limita cualquier bucle de rayos 2D de nubes/sombras a ~6–12 pasos.

## 2. Estructura de archivos

Para añadir un shader llamado `mi-paisaje-epico`:

```
library/mi-paisaje-epico.frag        # Código GLSL del paisaje
thumbnails/mi-paisaje-epico.png      # Miniatura 640×360 generada con render_shader
vault.json                           # Entrada del manifiesto de la galería
```

## 3. Paso a paso rápido

### Paso 1: Parte de la plantilla
```bash
cp templates/starter-landscape.frag library/mi-paisaje-epico.frag
```

### Paso 2: Consejos para lograr calidad diorama 16-bit
- **Rejilla pixel-art nítida**: usa `pixelRows` entre `190.0` y `256.0`, cuantiza con `pix = floor(fragCoord / pixelSize)`.
- **Estrellas sin parpadeo brusco ("boiling")**: calcula las estrellas usando coordenadas `pix` de pantalla en lugar de coordenadas que roten rápido.
- **Dithering ordenado Bayer 4×4**: suaviza cielos y degradados manteniendo el look pixel-art auténtico.
- **Profundidad y contraste (AO)**: oscurece las bases de edificios, árboles, valles y panzas de nubes para que las luces cálidas (ventanas, faroles, fogatas, rayos) resalten de forma natural.
- **Agua realista en pixel-art**: usa ondulaciones **horizontales línea por línea** con perspectiva (`1.0 / (depth + 0.11)`) en lugar de ondas verticales en zigzag.
- **Nubes esponjosas en 2 capas**: cúmulos redondeados en paralaje con borde plateado o dorado orientado hacia la luna/sol.
- **Un detalle memorable (easter egg)**: un pequeño animal, tren, barco, constelación, linterna flotante o personaje sutil que aparezca periódicamente.
- **Tone-mapping suave**: termina con `acesSoft(max(col, 0.0))` para evitar halos quemados o recortes duros.

### Paso 3: Compilar y renderizar la miniatura (verifica errores GLSL)
```bash
make                                  # Compila ./render_shader (una sola vez)
EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 \
  ./render_shader library/mi-paisaje-epico.frag /tmp/preview.ppm 640 360
ffmpeg -y -loglevel error -i /tmp/preview.ppm thumbnails/mi-paisaje-epico.png
```

Abre `thumbnails/mi-paisaje-epico.png` para verificar que:
- No haya objetos flotando ni recortados por el horizonte.
- Los halos de luz se vean equilibrados y sin cortes circulares duros.
- La composición luzca genial incluso en un fotograma fijo (`iTime = 4.2`).

### Paso 4: Registrar en `vault.json`
Añade tu entrada al arreglo `"shaders"` de `vault.json`:

```json
{
  "id": "mi-paisaje-epico",
  "name": "Mi Paisaje Épico",
  "description": "Descripción breve en español o inglés de los elementos y animaciones.",
  "file": "library/mi-paisaje-epico.frag",
  "thumbnail": "thumbnails/mi-paisaje-epico.png",
  "fps": 24,
  "speed": 0.8,
  "mouse": true,
  "favorite": false,
  "tags": ["pixelart", "forest", "night"]
}
```

### Paso 5: Probar en vivo y abrir Pull Request
Ejecuta `python3 pixelscape.py`, pulsa **`↻ RECARGAR` (`F5`)** y prueba tu shader en el escritorio con **`▶ APLICAR`**.
Luego haz commit y abre un Pull Request con:
- `library/mi-paisaje-epico.frag`
- `thumbnails/mi-paisaje-epico.png`
- Tu entrada en `vault.json`
- (Opcional) Una captura o GIF corto en la descripción del PR.
