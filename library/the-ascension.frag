// La Ascensión — Mirando al Cielo (Contrapicado Dramático / Pixel-Art)
// Completely unique worm's-eye upward perspective!
// Vast cathedral of towering royal-blue & golden clouds rising to the top of the screen,
// radiant golden ascending beam, swirling luminous doves & sparkles,
// Jesus rising majestically high above, framed ONLY at the very bottom corners by
// dark silhouetted ancient olive branches & the heads/backs of the apostles staring upward!

const float PI = 3.14159265359;

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x),
               mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}
float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}

vec3 acesSoft(vec3 x) {
    return (x * (2.20 * x + 0.04)) / (x * (2.10 * x + 0.62) + 0.14);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 232.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 zenithC = floor(vec2(grid.x * 0.50, grid.y * 0.72));

    // 1) Vast Royal-Cobalt Sky Looking Straight Upward Into Radiant Golden Glory
    vec3 skyRaw = mix(vec3(0.28, 0.44, 0.78), vec3(0.10, 0.22, 0.56), smoothstep(0.05, 0.92, uv.y));
    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Subtle faint high-altitude stars gleaming in the deep cobalt upper corners
    float st = hash12(floor(pix / 2.0) + 17.3);
    if (st > 0.992 && uv.y > 0.55) {
        col += vec3(0.95, 0.92, 1.0) * (0.45 + 0.55 * sin(iTime * 2.0 + st * 40.0)) * 0.7;
    }

    // Towering golden heavenly rays radiating outward from the high zenith
    vec2 toZ = pix - zenithC;
    float zDist = length(toZ);
    float zAng = atan(toZ.y, toZ.x);
    float rays = pow(max(0.0, sin(zAng * 14.0 + iTime * 0.10) * 0.5 + 0.5), 2.5);
    col += vec3(1.26, 1.06, 0.62) * rays * exp(-zDist / 195.0) * 0.34;
    col += vec3(1.36, 1.18, 0.74) * exp(-zDist / 48.0) * 0.62;

    // 2) Cathedral Banks of Towering Cumulus Clouds Parting Left & Right
    float bankDist = abs(pix.x - zenithC.x) / (grid.x * 0.50);
    float cNoise = vnoise(vec2(pix.x * 0.028, pix.y * 0.042 - iTime * 0.05));
    float cNoise2 = vnoise(vec2(pix.x * 0.065 + 4.0, pix.y * 0.09 - iTime * 0.08));
    float tower = (bankDist * 1.15 - 0.18 + (cNoise - 0.5) * 0.55 + (cNoise2 - 0.5) * 0.25);
    if (tower > 0.30) {
        float rim = smoothstep(0.65, 0.30, tower);
        vec3 cDark = vec3(0.62, 0.68, 0.86);
        vec3 cGold = vec3(1.24, 1.08, 0.76);
        col = mix(cDark, cGold, rim * smoothstep(0.15, 0.88, uv.y));
    }

    // 3) Ascending Figure of Jesus High in the Radiant Center
    vec2 jPos = floor(vec2(grid.x * 0.50, grid.y * 0.56 + sin(iTime * 1.1) * 2.5));
    vec2 jp = pix - jPos;
    float jHd = length(jp - vec2(0.0, 14.0));
    col += vec3(1.32, 1.18, 0.72) * exp(-jHd / 26.0) * 0.44;
    if (jHd >= 4.8 && jHd <= 6.2) col += vec3(1.38, 1.24, 0.76) * 0.65;
    float robeW = mix(6.2, 3.2, clamp((jp.y + 8.0) / 20.0, 0.0, 1.0));
    if (jp.y >= -8.0 && jp.y <= 12.0 && abs(jp.x) <= robeW + sin(jp.y * 0.5 - iTime * 2.8) * 0.8) {
        col = vec3(1.12, 1.08, 0.96);
        if (abs(jp.x) < 1.3 && jp.y > -4.0 && jp.y < 10.0) col = vec3(1.02, 0.84, 0.38);
    }
    if (length(jp - vec2(0.0, 14.0)) <= 2.6) col = vec3(0.94, 0.78, 0.64);
    if (sdSegment(pix, jPos + vec2(-2.6, 9.8), jPos + vec2(-10.2, 13.8)) <= 1.25 ||
        sdSegment(pix, jPos + vec2( 2.6, 9.8), jPos + vec2( 10.2, 13.8)) <= 1.25) {
        col = vec3(1.14, 1.10, 0.98);
    }

    // Ring of soaring white doves circling upward around the glorious light
    for (int i = 0; i < 8; ++i) {
        float fi = float(i);
        float ang = iTime * 0.55 + fi * (PI * 0.25);
        float rad = 42.0 + sin(iTime * 0.9 + fi) * 6.0;
        vec2 dp = pix - floor(zenithC + vec2(cos(ang) * rad * 1.4, sin(ang) * rad * 0.65));
        float fl = sin(iTime * 6.5 + fi * 1.9) > 0.0 ? 0.65 : -0.3;
        if (abs(dp.x) <= 2.5 && abs(dp.y - abs(dp.x) * fl) < 0.75) col = vec3(1.24, 1.18, 1.02);
    }

    // Rising streams of golden sparkles ascending past Jesus into the clouds
    for (int i = 0; i < 24; ++i) {
        float fi = float(i);
        float sLife = mod(iTime * (0.26 + hash11(fi * 3.1) * 0.24) + fi * 0.09, 1.0);
        float sx = grid.x * (0.34 + hash11(fi * 7.3) * 0.32) + sin(iTime * 1.4 + fi) * 5.0;
        float sy = sLife * grid.y;
        if (length(pix - floor(vec2(sx, sy))) < 0.8) {
            col += vec3(1.34, 1.14, 0.60) * sin(sLife * PI) * 0.88;
        }
    }

    // Organic billowing dark olive canopies framing bottom-left & bottom-right corners
    float brSway = sin(iTime * 1.3) * 1.0;
    float leafN = (vnoise(pix * 0.14) - 0.5) * 12.0;
    float dCanL = length((pix - vec2(grid.x * 0.06 + brSway, grid.y * 0.08)) * vec2(0.75, 1.0)) + leafN;
    float dCanR = length((pix - vec2(grid.x * 0.94 + brSway, grid.y * 0.08)) * vec2(0.75, 1.0)) + leafN;
    if (dCanL < 46.0 || dCanR < 46.0) {
        col = vec3(0.05, 0.075, 0.10);
    }

    // Rounded foreground silhouetted shoulders & upturned heads of the apostles along bottom edge
    for (int i = 0; i < 9; ++i) {
        float fi = float(i);
        float ax = grid.x * (0.18 + fi * 0.08);
        float ah = 14.0 + hash11(fi * 5.3) * 7.0;
        vec2 ap = pix - floor(vec2(ax, 0.0));
        if (length((ap - vec2(0.0, ah * 0.35)) * vec2(0.72, 0.85)) <= 7.8 && ap.y >= 0.0) {
            col = vec3(0.055, 0.055, 0.105);
            if (ap.y > ah - 2.0) col += vec3(0.45, 0.34, 0.18);
        }
        if (length(ap - vec2(0.0, ah + 3.2)) <= 4.3) {
            col = vec3(0.055, 0.055, 0.105);
            if (ap.y > ah + 5.2) col += vec3(0.56, 0.42, 0.20);
        }
    }

    float vig = 1.0 - smoothstep(0.48, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.88 + 0.12 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
