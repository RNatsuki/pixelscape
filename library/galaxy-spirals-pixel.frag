// Galaxy Spirals Retro Pixel — Calm high-detail Bayer 4x4 pixel-art spiral galaxy
// Magenta-violet heart, cobalt-sapphire arms, dark cosmic dust veins, and crisp pixel stars.

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
        mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

float fbm4(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; ++i) {
        v += a * vnoise(p);
        p = M2 * p * 2.03 + vec2(13.7, 29.1);
        a *= 0.50;
    }
    return v;
}

float ridged3(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 3; ++i) {
        float n = 1.0 - abs(vnoise(p) * 2.0 - 1.0);
        v += a * n * n;
        p = M2 * p * 2.1 + vec2(7.3, 19.4);
        a *= 0.48;
    }
    return v;
}

mat2 rot2(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    int m[16] = int[16](
         0,  8,  2, 10,
        12,  4, 14,  6,
         3, 11,  1,  9,
        15,  7, 13,  5
    );
    return (float(m[y * 4 + x]) + 0.5) / 16.0;
}

vec3 galaxyPalette(float t) {
    vec3 pal[12] = vec3[12](
        vec3(0.012, 0.016, 0.070),
        vec3(0.024, 0.039, 0.145),
        vec3(0.047, 0.086, 0.278),
        vec3(0.086, 0.165, 0.470),
        vec3(0.145, 0.282, 0.700),
        vec3(0.245, 0.440, 0.920),
        vec3(0.390, 0.310, 0.880),
        vec3(0.560, 0.250, 0.900),
        vec3(0.765, 0.240, 0.925),
        vec3(0.925, 0.350, 0.965),
        vec3(0.990, 0.680, 1.000),
        vec3(1.000, 0.955, 1.000)
    );
    float s = clamp(t, 0.0, 1.0) * 11.0;
    int i0 = int(floor(s));
    int i1 = min(11, i0 + 1);
    return mix(pal[i0], pal[i1], fract(s));
}

vec3 ditheredGalaxyColor(float intensity, float cyanBoost, vec2 pixCoord) {
    float b = bayer4(pixCoord);
    float scaled = clamp(intensity, 0.0, 1.0) * 11.0;
    float idxF = floor(scaled + (b - 0.5) * 0.92);
    float t = clamp(idxF / 11.0, 0.0, 1.0);
    vec3 c = galaxyPalette(t);
    if (cyanBoost > 0.45 && idxF >= 4.0 && idxF <= 6.0) {
        c = mix(c, vec3(0.45, 0.82, 1.00), (cyanBoost - 0.45) * 0.85);
    }
    return c;
}

vec3 pixelStars(vec2 pix, vec2 gridSize, float time, float armPresence, float dust, float r) {
    vec3 col = vec3(0.0);
    float h1 = hash12(pix + vec2(11.3, 7.7));
    float armBoost = (dust < 0.32 && r < 1.25) ? clamp(armPresence, 0.0, 0.85) * 0.048 : 0.0;
    float thresh = 0.992 - armBoost;
    if (h1 > thresh) {
        float n = (h1 - thresh) / (1.0 - thresh);
        float tw = 0.72 + 0.28 * sin(time * (0.45 + n * 0.65) + h1 * 97.0);
        vec3 tint = (r < 0.30 && armPresence > 0.15) ? vec3(1.00, 0.86, 1.00)
                  : n > 0.72 ? vec3(0.68, 0.88, 1.0)
                  : n > 0.40 ? vec3(0.95, 0.96, 1.0)
                             : vec3(0.92, 0.68, 1.0);
        col = max(col, tint * (0.42 + 0.58 * n) * tw);
    }

    const float cell = 28.0;
    vec2 cid = floor(pix / cell);
    vec2 local = pix - cid * cell;
    float hc = hash12(cid + vec2(31.7, 53.1));
    if (hc > 0.83) {
        vec2 rnd = hash22(cid + vec2(19.1, 41.3));
        vec2 center = floor(vec2(5.0) + rnd * (cell - 10.0));
        vec2 d = abs(local - center);
        float norm = (hc - 0.83) / 0.17;
        float pulse = 0.78 + 0.22 * sin(time * (0.55 + rnd.x * 0.5) + rnd.y * 25.0);
        vec3 tint = rnd.y < 0.35 ? vec3(0.56, 0.84, 1.0)
                  : rnd.y < 0.72 ? vec3(0.98, 0.96, 1.0)
                                 : vec3(1.0, 0.66, 0.98);
        if (d.x < 0.5 && d.y < 0.5) col = max(col, vec3(1.0, 0.98, 1.0));
        else if ((d.x < 0.5 && d.y < 1.5) || (d.y < 0.5 && d.x < 1.5)) col = max(col, tint * 0.76 * pulse);
        else if (norm > 0.58 && ((d.x < 0.5 && d.y < 2.5) || (d.y < 0.5 && d.x < 2.5))) col = max(col, tint * 0.38 * pulse);
    }
    return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 240.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 gridSize = floor(iResolution.xy / pixelSize);
    vec2 uv = ((pix + 0.5) - 0.5 * gridSize) / gridSize.y;

    vec2 mouse = vec2(0.0);
    if (iMouse.x > 0.0 || iMouse.y > 0.0) mouse = (iMouse.xy / iResolution.xy - 0.5) * 2.0;

    vec2 gUv = rot2(-0.08 + mouse.x * 0.03) * (uv - mouse * 0.012);
    vec2 disk = vec2(gUv.x * 1.16, gUv.y * (1.94 - mouse.y * 0.08)) / (1.0 + gUv.y * 0.24);
    float r = length(disk);

    vec2 rp = rot2(-iTime * (0.0085 + 0.0035 / (r + 0.65))) * disk;
    float theta = atan(rp.y, rp.x);
    float logR = log(r + 0.055);

    float w1 = fbm4(rp * 3.1 + vec2(0.5, -0.8));
    float w2 = fbm4(rp * 6.8 + vec2(w1 * 1.4, -w1 * 1.1));
    float fil = ridged3(rp * 7.8 + vec2(w1 * 1.0));

    float twist = 7.2;
    float pMain = 2.0 * theta - twist * logR + (w1 - 0.5) * 0.92;
    float armMain = pow(0.5 + 0.5 * cos(pMain), 3.0);
    float pSec = 2.0 * theta - twist * logR + PI * 0.50 + (w2 - 0.5) * 1.25;
    float armSec = pow(0.5 + 0.5 * cos(pSec), 3.8) * 0.54;
    float pSpur = 4.0 * theta - (twist * 1.16) * logR + (w1 - 0.5) * 1.65;
    float armSpur = pow(0.5 + 0.5 * cos(pSpur), 4.5) * 0.34;
    float armMask = clamp(armMain + armSec + armSpur, 0.0, 1.35);

    float dustWave = pow(0.5 + 0.5 * cos(pMain - 0.62), 4.8);
    float dustTex = smoothstep(0.28, 0.80, ridged3(rp * 9.5 + vec2(w1)));
    float dust = dustWave * dustTex * smoothstep(0.05, 0.24, r) * exp(-r * 1.25);

    float diskEnv = exp(-r * 1.72) * smoothstep(1.48, 0.20, r);
    float outerHalo = exp(-r * 2.25) * (0.30 + 0.20 * w1);
    float bulge = exp(-r * 6.0) * (0.68 + 0.20 * w1);
    float core = exp(-r * r * 115.0) * 0.62;

    float armLight = armMask * (0.38 + 0.78 * fil * (0.55 + 0.55 * w2)) * diskEnv;
    float intensity = (outerHalo + armLight * 0.84 + bulge * 0.76 + core) * mix(0.20, 1.0, exp(-dust * 2.35));
    float bgMist = fbm4((uv + mouse * 0.01) * 3.0 + vec2(3.1, -1.9)) * 0.13;
    intensity = max(intensity, bgMist * (1.0 - smoothstep(0.25, 1.15, r)));

    float cyanBoost = clamp(armMain * fil * smoothstep(0.24, 0.75, r) * 1.45, 0.0, 1.0);
    vec3 col = ditheredGalaxyColor(intensity, cyanBoost, pix);

    vec2 sat = rot2(0.48) * (uv - vec2(0.56, 0.28));
    sat.y *= 2.2;
    if (length(sat) < 0.10) col = max(col, ditheredGalaxyColor(exp(-length(sat) * 30.0) * 0.58, 0.6, pix));

    col = max(col, pixelStars(pix, gridSize, iTime, armMask * diskEnv, dust, r));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
