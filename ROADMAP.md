# Roadmap — Pixelscape

Hoja de ruta con las mejoras planificadas para **Pixelscape**. Las contribuciones y propuestas en *Issues* / *Discussions* son bienvenidas.

---

## Herramienta visual: Pixelscape Studio (Scene Builder)

Objetivo: permitir que cualquier persona cree y personalice fondos pixel-art de forma intuitiva **sin necesidad de escribir GLSL a mano**, manteniendo la filosofía de Pixelscape: **shaders 2D analíticos, ligeros y compatibles con Shadertoy / iGPU** (sin raymarching 3D pesado).

### Arquitectura propuesta (por capas)
Cada escena se edita como una pila de capas ordenadas que el generador compila a un único archivo `.frag` limpio:

1. **Cielo y atmósfera**
   - Selector de paleta / gradiente (día, atardecer, crepúsculo, noche, personalizada).
   - Sol o luna (posición, tamaño, fase, halo sutil).
   - Estrellas, aurora boreal y nubes pixeladas en 2 capas *parallax* (densidad, altura y velocidad).
2. **Terreno y agua**
   - Capas de horizonte configurables (montañas, islas, acantilados, dunas).
   - Nivel de mar o lago con reflejos, ondas horizontales en perspectiva y espuma orgánica en la orilla.
3. **Objetos y arquitectura (*stamps* / presets)**
   - Catálogo de elementos modulares (faro, pagoda, cabañas, pinos, palmeras, barcas, velero, tren, puente, ruinas).
   - Posición, escala, dirección y pequeños detalles animados (humo, luces parpadeantes, velas).
4. **Iluminación y clima**
   - Focos y ventanas cálidas, farolillos, haces de luz sutiles, neblina y viñeta con controles deslizantes.
   - Clima y partículas: lluvia, nieve en capas, luciérnagas, pétalos, burbujas, chispas o rayos.
5. **Exportación en 1 clic**
   - Genera el archivo `.frag` optimizado.
   - Renderiza la miniatura `640×360` automáticamente usando `render_shader`.
   - Crea la entrada lista para `vault.json` (y opcionalmente prepara la estructura para un *Pull Request*).

### Fases de desarrollo
- [ ] **Fase 1 — MVP (Editor de parámetros en vivo):** interfaz que carga una plantilla base (`templates/starter-landscape.frag`) y permite ajustar paletas, cielo, nubes, clima y partículas en tiempo real con exportación a `.frag`.
- [ ] **Fase 2 — Editor visual por capas:** vista previa pixelada interactiva para mover y escalar capas de terreno y *props* (drag & drop / sliders) con previsualización instantánea.
- [ ] **Fase 3 — Animaciones, *easter eggs* y compartición:** bloques de animación sencillos, librería de *easter eggs* opcionales, guardado de proyectos editables (`.pixelscape.json`) y exportación directa para compartir con la comunidad.

---

## Otras mejoras futuras

- [ ] **Micro-framework GLSL reutilizable (`lib/` + `src/` + `tools/build_shaders.py`):** librería compartida de funciones pixel-art (`core.glsl`, `sky.glsl`, `nature.glsl`, `people.glsl`) con preprocesador ligero (`// @include`) integrado al `Makefile` para generar los `.frag` finales en `library/` compatibles con KDE, Windows y Shadertoy sin repetir código.
- [ ] **Soporte para más escritorios Linux:** integración nativa fuera de KDE Plasma (Hyprland, Sway, GNOME, XFCE).
- [ ] **Validación automática de PRs:** comprobación de compilación GLSL ES 3.0 y generación de vista previa en GitHub Actions para cada nuevo shader enviado por la comunidad.
- [ ] **Colección comunitaria:** paquete/galería descargable con nuevos paisajes hechos por colaboradores.
