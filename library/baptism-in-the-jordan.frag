// El Bautismo en el Río Jordán (Pixel-Art Diorama)
// Soft heavenly dawn sky parting open in a golden beam straight above the river,
// shimmering perspective Jordan River reflecting sky & light shaft,
// Jesus & John the Baptist standing in the calm water with concentric animated ripples,
// glowing white dove descending gracefully in the beam, lush reeds, curved date palms,
// dusty lavender desert hills & drifting golden pollen.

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

// Graceful curved date palm framing the Jordan riverbanks
float drawPalm(vec2 pix, vec2 base, float h, float bend, float t) {
    vec2 p = pix - base;
    if (abs(p.x) > 36.0 || p.y < -2.0 || p.y > h + 22.0) return 0.0;
    float sway = sin(t * 1.1 + base.x * 0.1) * 1.5;
    float tx = bend * pow(clamp(p.y / h, 0.0, 1.0), 1.6) + sway * clamp(p.y / h, 0.0, 1.0);
    if (p.y >= 0.0 && p.y <= h && abs(p.x - tx) <= mix(2.8, 1.4, p.y / h)) return 1.0;
    vec2 top = vec2(bend + sway, h);
    for (int i = 0; i < 6; ++i) {
        float ang = mix(-2.7, 0.5, float(i) / 5.0) + (bend < 0.0 ? 0.4 : -0.4);
        vec2 tip = top + vec2(cos(ang), sin(ang) * 0.65 - 0.15) * 18.0;
        if (sdSegment(p, top, tip) <= 2.2) return 2.0;
    }
    return 0.0;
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
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);

    float cx = floor(grid.x * 0.50);
    float riverY = floor(grid.y * 0.42);
    vec2 beamTop = vec2(cx - mouse.x * 2.0, grid.y * 1.02);
    vec2 beamBot = vec2(cx, riverY - 18.0);

    vec3 col = vec3(0.0);

    // 1) Heavenly Dawn Sky Parting Open Above the Jordan
    if (pix.y >= riverY) {
        float gy = clamp((pix.y - riverY) / max(1.0, grid.y - riverY), 0.0, 1.0);
        vec3 skyRaw = mix(vec3(1.08, 0.80, 0.58), vec3(0.86, 0.66, 0.68), smoothstep(0.0, 0.30, gy));
        skyRaw = mix(skyRaw, vec3(0.36, 0.58, 0.88), smoothstep(0.28, 0.72, gy));
        skyRaw = mix(skyRaw, vec3(0.18, 0.38, 0.74), smoothstep(0.70, 1.00, gy));
        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        // Flanking parting soft morning clouds fading smoothly toward horizon
        float cNoise = vnoise(vec2(pix.x * 0.035 + iTime * 0.04, pix.y * 0.065));
        float sideMask = smoothstep(26.0, 92.0, abs(pix.x - cx)) * smoothstep(0.56, 0.72, uv.y);
        if (cNoise > 0.48 && sideMask > 0.05) {
            col = mix(col, vec3(1.06, 0.96, 0.86), sideMask * smoothstep(0.48, 0.78, cNoise) * 0.80);
        }

        // Radiant vertical beam of golden-white light descending straight onto Jesus
        float dBeam = abs(pix.x - cx);
        float beamW = mix(18.0, 34.0, gy);
        float pulse = 0.88 + 0.12 * sin(iTime * 1.1);
        col += vec3(1.24, 1.08, 0.70) * exp(-pow(dBeam / beamW, 2.0)) * 0.40 * pulse;

        // Soft distant lavender desert hills across the horizon
        float hillH = riverY + 14.0 + 10.0 * sin(pix.x * 0.022 + 0.8) + 5.0 * sin(pix.x * 0.06);
        if (pix.y < hillH) {
            vec3 hCol = mix(vec3(0.48, 0.38, 0.48), vec3(0.76, 0.56, 0.52), smoothstep(riverY, hillH, pix.y));
            if (pix.y > hillH - 1.5) hCol = mix(hCol, vec3(1.08, 0.84, 0.58), 0.55);
            col = hCol;
        }
    } else {
        // 2) Shimmering Jordan River (Perspective Horizontal Ripples)
        float wy = (riverY - pix.y) / max(1.0, riverY);
        vec3 rCol = mix(vec3(0.28, 0.58, 0.72), vec3(0.12, 0.34, 0.50), wy);
        float row = floor(pix.y);
        float rip = sin(row * 1.8 + iTime * 2.4 + hash11(row) * 9.0) * 0.5 + 0.5;
        float lightPath = exp(-abs(pix.x - cx) / (18.0 + wy * 28.0));
        if (rip > 0.48) rCol = mix(rCol, vec3(1.18, 1.00, 0.64), lightPath * 0.72);
        col = rCol;
    }

    // Smooth curved organic winding riverbanks narrowing toward the horizon with sandy shoreline
    if (pix.y < riverY) {
        float wy = (riverY - pix.y) / max(1.0, riverY);
        float riverHalfW = mix(0.08, 0.34, pow(wy, 0.85)) + sin(wy * 4.2) * 0.025;
        float distFromCenter = abs(uv.x - 0.5) - riverHalfW;
        if (distFromCenter > 0.0) {
            float sand = smoothstep(0.028, 0.0, distFromCenter);
            vec3 grassCol = mix(vec3(0.32, 0.46, 0.22), vec3(0.14, 0.26, 0.14), clamp(wy * 0.85, 0.0, 1.0));
            col = mix(grassCol, vec3(0.76, 0.64, 0.46), sand * 0.75);
        }
    }

    // 3) Concentric Animated Water Ripples Around Jesus & John Standing in the Jordan
    vec2 jBase = floor(vec2(cx - 5.0, riverY - 26.0));
    vec2 johnBase = floor(vec2(cx + 12.0, riverY - 25.0));
    if (pix.y < riverY) {
        float rD = length((pix - (jBase + vec2(3.0, 0.0))) * vec2(0.55, 1.65));
        float wave = sin(rD * 1.15 - iTime * 3.2) * exp(-rD / 18.0);
        if (wave > 0.35) col += vec3(0.45, 0.48, 0.38);
    }

    // 4) Jesus & John the Baptist Standing Calmly in the Water
    // Jesus (left-center, white robe & subtle golden halo)
    vec2 jp = pix - jBase;
    vec2 jHaloC = jBase + vec2(0.0, 21.0);
    float jHd = length(pix - jHaloC);
    col += vec3(1.26, 1.08, 0.62) * exp(-jHd / 14.0) * 0.36;
    if (jHd >= 4.2 && jHd <= 5.4) col += vec3(1.30, 1.12, 0.62) * 0.52;
    if (jp.y >= 0.0 && jp.y <= 18.0 && abs(jp.x) <= mix(4.2, 3.0, jp.y / 18.0)) col = vec3(0.96, 0.92, 0.84);
    if (length(jp - vec2(0.0, 20.5)) <= 2.6) col = vec3(0.80, 0.60, 0.46);
    if (jp.y >= 19.0 && jp.y <= 23.0 && abs(jp.x) <= 2.8 && length(jp - vec2(0.0, 20.5)) > 1.7) col = vec3(0.24, 0.14, 0.09);

    // John the Baptist (right-center, camel-hair brown tunic & wooden staff)
    vec2 bp = pix - johnBase;
    if (bp.y >= 0.0 && bp.y <= 19.0 && abs(bp.x) <= mix(4.4, 3.2, bp.y / 19.0)) col = vec3(0.38, 0.24, 0.16);
    if (length(bp - vec2(0.0, 21.5)) <= 2.6) col = vec3(0.76, 0.56, 0.42);
    if (abs(bp.x - 5.5) < 0.7 && bp.y >= 0.0 && bp.y <= 27.0) col = vec3(0.26, 0.16, 0.10);
    if (sdSegment(pix, johnBase + vec2(-2.2, 16.0), jBase + vec2(3.5, 22.0 + sin(iTime * 1.6) * 0.5)) <= 1.0) {
        col = vec3(0.38, 0.24, 0.16);
    }

    // 5) Glowing White Dove Descending Clearly Inside the Golden Beam Overhead
    vec2 dovePos = floor(vec2(cx - 1.0, grid.y * 0.68 + sin(iTime * 1.8) * 3.2));
    vec2 dp = pix - dovePos;
    float dFlap = sin(iTime * 6.2);
    col += vec3(1.32, 1.18, 0.76) * exp(-length(dp) / 14.0) * 0.38;
    // Soft crisp golden outline so dove silhouette reads unmistakably inside the bright beam
    if ((abs(dp.x) <= 2.4 && abs(dp.y) <= 1.7) ||
        (abs(dp.x) > 1.0 && abs(dp.x) <= 6.2 && abs(dp.y - abs(dp.x - 0.8) * (0.35 + 0.52 * dFlap)) < 1.5)) {
        col = vec3(0.78, 0.66, 0.48);
    }
    if ((abs(dp.x) <= 1.8 && abs(dp.y) <= 1.1) ||
        (abs(dp.x) > 1.0 && abs(dp.x) <= 5.5 && abs(dp.y - abs(dp.x - 0.8) * (0.35 + 0.52 * dFlap)) < 1.0)) {
        col = vec3(1.32, 1.28, 1.12);
    }

    // 6) Framing Date Palms & Swaying Tall River Reeds
    float pL = drawPalm(pix, vec2(grid.x * 0.07, riverY - 24.0), 86.0, 18.0, iTime);
    if (pL > 0.5) col = pL > 1.5 ? vec3(0.18, 0.34, 0.18) : vec3(0.24, 0.16, 0.10);
    float pR = drawPalm(pix, vec2(grid.x * 0.93, riverY - 24.0), 92.0, -20.0, iTime);
    if (pR > 0.5) col = pR > 1.5 ? vec3(0.18, 0.34, 0.18) : vec3(0.24, 0.16, 0.10);

    for (int i = 0; i < 16; ++i) {
        float rx = grid.x * (i < 8 ? (0.02 + float(i) * 0.028) : (0.76 + float(i - 8) * 0.028));
        float rh = 14.0 + hash11(float(i) * 5.1) * 14.0;
        float sway = sin(iTime * 1.9 + rx * 0.25) * 1.6;
        vec2 rp = pix - vec2(rx, 0.0);
        if (rp.y >= 0.0 && rp.y <= rh && abs(rp.x - sway * (rp.y / rh)) < 0.75) col = vec3(0.14, 0.28, 0.14);
        if (length(rp - vec2(sway, rh)) < 1.2) col = vec3(0.32, 0.20, 0.12);
    }

    // 7) Drifting Golden Pollen Motes
    for (int i = 0; i < 18; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.3) * grid.x + iTime * (2.5 + hash11(fi * 2.1) * 2.5), grid.x);
        float py = mod(hash11(fi * 4.7) * grid.y * 0.85 + sin(iTime * 1.0 + fi) * 3.5, grid.y * 0.85);
        if (length(pix - floor(vec2(px, py))) < 0.7) col += vec3(1.24, 1.06, 0.62) * 0.65;
    }

    float vig = 1.0 - smoothstep(0.50, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.88 + 0.12 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
