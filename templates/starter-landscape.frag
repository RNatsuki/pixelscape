// Mi Nuevo Paisaje Pixel-Art — Plantilla Base para Pixelscape
// Copia este archivo a library/<tu-id>.frag, personalízalo y pruébalo con:
//   EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 ./render_shader library/<tu-id>.frag /tmp/out.ppm 640 360
//   ffmpeg -y -i /tmp/out.ppm thumbnails/<tu-id>.png
//
// Reglas de oro:
//  - Shadertoy estándar: void mainImage(out vec4 fragColor, in vec2 fragCoord)
//  - Uniforms disponibles: iResolution (vec3), iTime (float), iMouse (vec4)
//  - Mantén el shader ligero (2D analítico, sin raymarching 3D pesado)

const float PI = 3.14159265359;

float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
}

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}

vec3 acesSoft(vec3 x) {
    return (x * (2.20 * x + 0.04)) / (x * (2.10 * x + 0.62) + 0.14);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    // 1) Rejilla pixel-art nítida (~232 filas lógicas)
    float pixelRows = 232.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    // 2) Paralaje suave con el mouse (opcional)
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0)
        ? (iMouse.xy / iResolution.xy - 0.5) * 2.0
        : vec2(0.0);

    // 3) Cielo degradado con dithering Bayer 4x4
    vec3 skyTop = vec3(0.02, 0.03, 0.10);
    vec3 skyHor = vec3(0.14, 0.18, 0.36);
    vec3 col = mix(skyHor, skyTop, smoothstep(0.25, 0.95, uv.y));
    float dither = (bayer4(pix) - 0.5) / 22.0;
    col = floor(clamp(col + dither, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // 4) Estrellas fijas en la rejilla (no hierven al animar)
    float hs = hash12(pix + vec2(17.3, 41.9));
    if (uv.y > 0.35 && hs > 0.989) {
        float tw = 0.65 + 0.35 * sin(iTime * 0.8 + hs * 80.0);
        col = max(col, vec3(0.95, 0.96, 1.00) * tw);
    }

    // 5) Montaña con AO de valle y borde iluminado por la luna
    float h = grid.y * (0.28 + sin(uv.x * 5.0 + mouse.x * 0.02) * 0.08);
    if (pix.y < h) {
        float ao = mix(0.45, 1.0, smoothstep(h - 24.0, h, pix.y));
        bool rim = pix.y > h - 1.5;
        col = rim ? vec3(0.28, 0.36, 0.58) : vec3(0.05, 0.06, 0.14) * ao;
    }

    // 6) Tone-mapping suave para luces balanceadas
    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
