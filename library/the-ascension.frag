// La Ascensión — Monte de los Olivos (Pixel-Art Diorama)
// Radiant azure-and-gold sky parting open in swirling luminous clouds, celestial rays,
// Jesus ascending peacefully in white robes with golden halo & rising light motes,
// 11 apostles & 2 white-robed angels looking upward on the Mount of Olives,
// gnarled olive trees, cypresses, distant walled Jerusalem, soaring doves & swaying meadow.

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

float oliveHillH(vec2 grid, float px) {
    float u = px / grid.x;
    float mound = exp(-pow((u - 0.50) / 0.30, 2.0)) * grid.y * 0.22;
    float sideL = exp(-pow((u - 0.10) / 0.18, 2.0)) * grid.y * 0.08;
    float sideR = exp(-pow((u - 0.90) / 0.18, 2.0)) * grid.y * 0.10;
    float rough = (vnoise(vec2(u * 24.0, 1.7)) - 0.5) * 3.0;
    return floor(grid.y * 0.10 + mound + sideL + sideR + rough);
}

float drawCypress(vec2 pix, vec2 foot, float h, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 6.0 || p.y < -1.0 || p.y > h + 2.0) return 0.0;
    float sway = sin(t * 1.3 + foot.x * 0.15) * (p.y / h) * 0.85;
    if (p.y < 3.0) return abs(p.x - sway) <= 0.8 ? 1.0 : 0.0;
    float k = (p.y - 3.0) / max(1.0, h - 3.0);
    return abs(p.x - sway) <= 3.0 * sin(pow(clamp(k, 0.0, 1.0), 0.72) * PI) ? 1.0 : 0.0;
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

    vec2 portalC = floor(vec2(grid.x * 0.50 - mouse.x * 2.0, grid.y * 0.78 - mouse.y * 1.5));

    // 1) Radiant Heavenly Sky & Opening Swirling Clouds
    float gy = clamp(uv.y, 0.0, 1.0);
    vec3 skyRaw = mix(vec3(1.06, 0.86, 0.56), vec3(0.56, 0.74, 0.96), smoothstep(0.18, 0.58, gy));
    skyRaw = mix(skyRaw, vec3(0.22, 0.42, 0.80), smoothstep(0.54, 1.00, gy));
    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Radial celestial crepuscular rays fanning downward from the portal of heaven
    vec2 toP = pix - portalC;
    float pDist = length(toP);
    float pAng = atan(toP.y, toP.x);
    float rays = pow(max(0.0, sin(pAng * 12.0 + iTime * 0.12) * 0.5 + 0.5), 2.8);
    col += vec3(1.20, 1.02, 0.62) * rays * exp(-pDist / 160.0) * 0.28;
    col += vec3(1.28, 1.12, 0.72) * exp(-pDist / 44.0) * 0.55;

    // Soft parting horizontal cumulus cloud banks framing the opening light from heaven
    float sideOpen = smoothstep(22.0, 95.0, abs(pix.x - portalC.x));
    float cn = vnoise(vec2(pix.x * 0.032 - iTime * 0.04, pix.y * 0.065));
    float cloudMask = sideOpen * smoothstep(0.42, 0.74, cn) * smoothstep(grid.y * 0.44, grid.y * 0.66, pix.y);
    if (cloudMask > 0.05) {
        float rimLit = smoothstep(90.0, 24.0, abs(pix.x - portalC.x));
        vec3 cCol = mix(vec3(0.84, 0.88, 0.96), vec3(1.22, 1.10, 0.78), rimLit);
        col = mix(col, cCol, cloudMask * 0.88);
    }

    // Soft distant Judean hills & grounded silhouette of Jerusalem on far-left ridge
    float farH = grid.y * 0.30 + 9.0 * sin(pix.x * 0.03) + 4.0 * sin(pix.x * 0.08);
    if (pix.y < farH) col = mix(vec3(0.32, 0.40, 0.56), vec3(0.48, 0.50, 0.60), smoothstep(grid.y * 0.2, farH, pix.y));
    float jL = floor(grid.x * 0.05), jR = floor(grid.x * 0.24);
    float jTop = floor(grid.y * 0.30 + 9.0 * sin(floor((jL + jR) * 0.5) * 0.03)) + 5.0;
    if (pix.x >= jL && pix.x <= jR && pix.y >= farH - 22.0 && pix.y <= jTop + 14.0) {
        float lx = pix.x - jL;
        if (pix.y <= jTop + (mod(floor(lx), 4.0) < 2.0 ? 1.5 : 0.0)) col = vec3(0.28, 0.32, 0.46);
        if (length((vec2(lx, pix.y - jTop) - vec2(28.0, 2.0)) * vec2(0.85, 1.0)) < 6.5) col = vec3(0.36, 0.38, 0.50);
    }

    // Soaring white doves circling the opening light
    for (int i = 0; i < 6; ++i) {
        float fi = float(i);
        float bx = mod(grid.x * (0.14 + fi * 0.14) + iTime * (3.8 + fi * 0.5), grid.x + 60.0) - 30.0;
        float by = grid.y * (0.50 + 0.18 * sin(fi * 2.1)) + sin(iTime * 2.0 + fi) * 3.5;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 6.5 + fi * 2.2) > 0.0 ? 0.65 : -0.3;
        if (abs(bp.x) <= 2.2 && abs(bp.y - abs(bp.x) * fl) < 0.65) col = vec3(1.18, 1.12, 0.96);
    }

    // 2) Ascending Figure of Jesus Above the Mount of Olives
    vec2 jPos = floor(vec2(grid.x * 0.50, grid.y * 0.59 + sin(iTime * 1.1) * 2.2));
    vec2 jp = pix - jPos;
    float jHd = length(jp - vec2(0.0, 12.0));
    col += vec3(1.30, 1.14, 0.68) * exp(-jHd / 22.0) * 0.42;
    if (jHd >= 4.2 && jHd <= 5.4) col += vec3(1.34, 1.18, 0.68) * 0.60;
    // Outstretched blessing arms & billowing white-gold robe
    float robeW = mix(4.8, 2.8, clamp(jp.y / 12.0, 0.0, 1.0));
    if (jp.y >= -6.0 && jp.y <= 10.0 && abs(jp.x) <= robeW + sin(jp.y * 0.6 - iTime * 2.8) * 0.6) {
        col = vec3(1.06, 1.02, 0.92);
        if (abs(jp.x) < 1.2 && jp.y > -2.0 && jp.y < 9.0) col = vec3(0.96, 0.78, 0.36);
    }
    if (length(jp - vec2(0.0, 12.0)) <= 2.2) col = vec3(0.92, 0.76, 0.62);
    if (sdSegment(pix, jPos + vec2(-2.2, 8.2), jPos + vec2(-8.2, 11.4)) <= 1.1 ||
        sdSegment(pix, jPos + vec2( 2.2, 8.2), jPos + vec2( 8.2, 11.4)) <= 1.1) {
        col = vec3(1.08, 1.04, 0.94);
    }

    // Rising golden sparkles trailing below the ascending figure
    for (int i = 0; i < 16; ++i) {
        float fi = float(i);
        float sLife = mod(iTime * (0.28 + hash11(fi * 3.1) * 0.22) + fi * 0.13, 1.0);
        float sx = grid.x * (0.38 + hash11(fi * 7.3) * 0.24) + sin(iTime * 1.4 + fi) * 4.0;
        float sy = grid.y * 0.32 + sLife * grid.y * 0.48;
        if (length(pix - floor(vec2(sx, sy))) < 0.72) {
            col += vec3(1.30, 1.10, 0.56) * sin(sLife * PI) * 0.85;
        }
    }

    // 3) Lush Foreground Mount of Olives + Cypresses + Ancient Olive Trees
    float mh = oliveHillH(grid, pix.x);
    if (pix.y <= mh) {
        float depth = clamp((mh - pix.y) / 52.0, 0.0, 1.0);
        float tex = vnoise(vec2(pix.x * 0.09, pix.y * 0.16));
        vec3 gCol = mix(vec3(0.38, 0.52, 0.24), vec3(0.14, 0.26, 0.15), smoothstep(0.0, 0.65, depth));
        if (tex > 0.60) gCol *= 1.14;
        gCol += vec3(0.62, 0.50, 0.20) * smoothstep(mh - 3.0, mh, pix.y) * 0.60;
        col = gCol;
    }

    // Flanking Mediterranean cypresses & gnarled olive trees
    for (int i = 0; i < 4; ++i) {
        float cx = grid.x * (i < 2 ? (0.08 + float(i) * 0.07) : (0.85 + float(i - 2) * 0.07));
        float cy = oliveHillH(grid, cx) - 1.0;
        if (drawCypress(pix, floor(vec2(cx, cy)), 18.0 + hash11(float(i)) * 8.0, iTime) > 0.5) {
            col = vec3(0.10, 0.20, 0.12);
        }
    }

    // 4) 11 Apostles & 2 White-Robed Angels Looking Upward Along the Crest
    for (int i = 0; i < 13; ++i) {
        float off = float(i - 6);
        bool isAngel = (i == 0 || i == 12);
        float sx = grid.x * 0.50 + off * (isAngel ? 14.5 : 10.5);
        float sy = oliveHillH(grid, sx) - 1.0;
        vec2 ap = pix - floor(vec2(sx, sy));
        float sway = sin(iTime * 1.4 + float(i) * 1.3) * 0.25;
        if (abs(ap.x - sway) <= 2.6 && ap.y >= 0.0 && ap.y <= 9.0) {
            if (isAngel) col = vec3(1.06, 1.02, 0.92);
            else col = mod(float(i), 3.0) == 0.0 ? vec3(0.28, 0.36, 0.54) :
                      (mod(float(i), 3.0) == 1.0 ? vec3(0.56, 0.24, 0.22) : vec3(0.62, 0.44, 0.26));
        }
        if (length(ap - vec2(sway, 10.6)) <= 1.7) col = isAngel ? vec3(1.10, 1.04, 0.90) : vec3(0.76, 0.56, 0.42);
        // Subtle soft angel wing silhouettes
        if (isAngel && abs(ap.x) > 1.8 && abs(ap.x) <= 5.2 && ap.y >= 4.0 && ap.y <= 11.0 &&
            abs(ap.y - (6.0 + abs(ap.x) * 0.7)) < 1.6) {
            col = vec3(1.12, 1.08, 0.96);
        }
    }

    // Swaying meadow poppies & golden wildflowers in foreground
    for (int f = 0; f < 18; ++f) {
        float ff = float(f);
        float fx = floor(grid.x * (0.04 + hash11(ff * 3.7) * 0.92));
        float fy = floor(hash11(ff * 6.9) * max(4.0, oliveHillH(grid, fx) - 18.0) + 3.0);
        if (length(pix - vec2(fx, fy)) < 1.05) {
            col = mod(ff, 2.0) < 0.5 ? vec3(0.92, 0.24, 0.22) : vec3(0.98, 0.84, 0.28);
        }
    }

    float vig = 1.0 - smoothstep(0.50, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.88 + 0.12 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
