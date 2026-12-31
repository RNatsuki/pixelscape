// El Sermón de la Montaña — Galilea al Amanecer (Pixel-Art Diorama)
// Luminous sunrise over the Sea of Galilee, puffy golden-rimmed clouds in 2 parallax layers,
// crepuscular sun rays, wooden fishing boats with white sails, distant whitewashed villages,
// Jesus standing on a limestone outcrop with halo & blessing arm, colorful seated multitude,
// gnarled ancient olive tree, scarlet poppies & golden lilies swaying in the meadow breeze,
// drifting golden pollen & soaring white doves.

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
float stipple2(vec2 p) {
    int m[4] = int[4](0, 2, 3, 1);
    return (float(m[int(mod(p.y, 2.0)) * 2 + int(mod(p.x, 2.0))]) + 0.5) / 4.0;
}
float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}

// Rounded puffy golden cumulus cloud
float morningCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 36.0 || p.y < -8.0 || p.y > 17.0) return 0.0;
    float baseCut = smoothstep(-5.5, -2.0, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-18.0, -1.0)) * vec2(0.84, 1.18)) - 7.0);
    d = min(d, length((p - vec2( -6.0,  3.5)) * vec2(0.86, 1.06)) - 9.8);
    d = min(d, length((p - vec2(  6.5,  4.2)) * vec2(0.84, 1.05)) - 10.6);
    d = min(d, length((p - vec2( 18.0,  0.2)) * vec2(0.84, 1.16)) - 7.6);
    d += (vnoise(p * 0.30 + center * 0.04) - 0.5) * 1.6;
    return clamp(-d / 5.8, 0.0, 1.0) * baseCut;
}

float mountH(vec2 grid, float px) {
    float u = px / grid.x;
    float centerMound = exp(-pow((u - 0.50) / 0.32, 2.0)) * grid.y * 0.22;
    float leftRise = exp(-pow((u - 0.14) / 0.22, 2.0)) * grid.y * 0.11;
    float rightRise = exp(-pow((u - 0.88) / 0.22, 2.0)) * grid.y * 0.15;
    float rough = (vnoise(vec2(u * 22.0, 2.1)) - 0.5) * 3.2;
    return floor(grid.y * 0.16 + centerMound + leftRise + rightRise + rough);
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
    float mx = mouse.x;

    float seaY = floor(grid.y * 0.43);
    vec2 sunPos = floor(vec2(grid.x * 0.32 - mx * 3.0, seaY + 26.0));
    float sunR = 17.5;

    vec3 col = vec3(0.0);

    // 1) Radiant Golden-Morning Sky, Sun Rays & Puffy Clouds
    if (pix.y >= seaY) {
        float gy = clamp((pix.y - seaY) / max(1.0, grid.y - seaY), 0.0, 1.0);
        vec3 skyRaw = mix(vec3(1.06, 0.84, 0.48), vec3(0.96, 0.66, 0.52), smoothstep(0.0, 0.28, gy));
        skyRaw = mix(skyRaw, vec3(0.42, 0.58, 0.86), smoothstep(0.24, 0.66, gy));
        skyRaw = mix(skyRaw, vec3(0.20, 0.34, 0.68), smoothstep(0.62, 1.00, gy));
        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        vec2 toSun = pix - sunPos;
        float sd = length(toSun);
        float sa = atan(toSun.y, toSun.x);
        float rays = pow(max(0.0, sin(sa * 10.0 + sin(iTime * 0.14) * 0.08) * 0.5 + 0.5), 3.0);
        col += vec3(1.12, 0.90, 0.48) * rays * smoothstep(sunR, sunR + 18.0, sd) * exp(-sd / 150.0) * 0.22;
        col += vec3(1.18, 0.88, 0.42) * exp(-sd / 46.0) * 0.46;
        if (sd <= sunR) {
            col = mix(vec3(1.24, 0.98, 0.52), vec3(1.36, 1.28, 0.96), smoothstep(sunR, 2.0, sd));
        }

        // Two parallax layers of golden morning clouds
        float wrapW = grid.x + 170.0;
        vec2 c1 = vec2(mod(grid.x * 0.18 + iTime * 1.4, wrapW) - 85.0, grid.y * 0.78);
        vec2 c2 = vec2(mod(grid.x * 0.66 + iTime * 1.1, wrapW) - 85.0, grid.y * 0.84);
        vec2 c3 = vec2(mod(grid.x * 0.88 + iTime * 1.8, wrapW) - 85.0, grid.y * 0.68);
        float cl = max(morningCloud(pix, c1, 1.45), max(morningCloud(pix, c2, 1.35), morningCloud(pix, c3, 1.15)));
        if (cl > 0.08) {
            vec3 cCol = cl > 0.52 ? vec3(0.96, 0.86, 0.78) : (cl > 0.24 ? vec3(1.06, 0.82, 0.62) : vec3(1.18, 0.96, 0.64));
            if (cl > 0.16 || stipple2(pix) < (cl - 0.08) * 12.0) col = cCol;
        }

        // Distant Golan Heights ridges across the Sea of Galilee
        float farH = seaY + 12.0 + 9.0 * sin(pix.x * 0.025 + 0.6) + 4.5 * sin(pix.x * 0.07);
        if (pix.y < farH) {
            vec3 hCol = mix(vec3(0.32, 0.36, 0.54), vec3(0.56, 0.44, 0.52), smoothstep(seaY, farH, pix.y));
            if (pix.y > farH - 1.5) hCol = mix(hCol, vec3(0.98, 0.76, 0.50), 0.55);
            col = hCol;
        }

        // Soaring white doves ("birds of the air")
        for (int i = 0; i < 6; ++i) {
            float fi = float(i);
            float bx = mod(grid.x * (0.12 + fi * 0.16) + iTime * (4.0 + fi * 0.6), grid.x + 60.0) - 30.0;
            float by = grid.y * (0.64 + 0.12 * sin(fi * 2.1)) + sin(iTime * 2.2 + fi) * 3.0;
            vec2 bp = pix - floor(vec2(bx, by));
            float flap = sin(iTime * 6.8 + fi * 1.9) > 0.0 ? 0.65 : -0.3;
            if (abs(bp.x) <= 2.2 && abs(bp.y - abs(bp.x) * flap) < 0.65) col = vec3(1.14, 1.08, 0.96);
        }
    } else {
        // 2) Shimmering Sea of Galilee (Perspective Horizontal Scanline Ripples)
        float wy = (seaY - pix.y) / max(1.0, seaY);
        vec3 seaCol = mix(vec3(0.34, 0.52, 0.74), vec3(0.14, 0.28, 0.50), wy);
        float row = floor(pix.y);
        float ripple = sin(row * 1.7 + iTime * 2.4 + hash11(row) * 10.0) * 0.5 + 0.5;
        float sunTrack = exp(-abs(pix.x - sunPos.x) / (10.0 + wy * 26.0));
        if (ripple > 0.52) seaCol = mix(seaCol, vec3(1.12, 0.90, 0.52), sunTrack * 0.78);
        col = seaCol;
    }

    // Tiny wooden fishing boats with white sails drifting on the Sea of Galilee
    for (int i = 0; i < 2; ++i) {
        float bx = mod(grid.x * (i == 0 ? 0.18 : 0.76) + iTime * (i == 0 ? 2.4 : -1.8), grid.x + 30.0) - 15.0;
        float by = seaY - (i == 0 ? 5.0 : 9.0);
        vec2 bp = pix - floor(vec2(bx, by));
        if (abs(bp.x) <= 4.0 && bp.y >= -1.0 && bp.y <= 1.0) col = vec3(0.28, 0.16, 0.10);
        if (bp.x >= 0.0 && bp.x <= 3.5 && bp.y >= 1.5 && bp.y <= 7.5 && bp.x <= (8.0 - bp.y) * 0.7) {
            col = vec3(0.98, 0.92, 0.80);
        }
    }

    // Distant whitewashed Galilee hillside village with terracotta roofs on left slope
    float vL = floor(grid.x * 0.04);
    float vBase = seaY - 2.0;
    if (pix.x >= vL && pix.x <= vL + 28.0 && pix.y >= vBase && pix.y <= vBase + 12.0) {
        float lx = mod(pix.x - vL, 9.0);
        float rh = vBase + 5.5 + hash11(floor((pix.x - vL) / 9.0)) * 3.0;
        if (lx < 7.0 && pix.y <= rh) col = vec3(0.84, 0.76, 0.64);
        else if (lx < 7.5 && pix.y > rh && pix.y <= rh + 1.8) col = vec3(0.68, 0.30, 0.22);
    }

    // 3) Lush Foreground Mount of Beatitudes Hillside
    float mh = mountH(grid, pix.x);
    if (pix.y <= mh) {
        float depth = clamp((mh - pix.y) / 56.0, 0.0, 1.0);
        float tex = vnoise(vec2(pix.x * 0.08, pix.y * 0.16));
        // Drifting soft cloud shadows across the meadow
        float cShadow = 0.88 + 0.12 * sin(pix.x * 0.028 - iTime * 0.35);
        vec3 gTop = vec3(0.42, 0.56, 0.24);
        vec3 gMid = vec3(0.20, 0.34, 0.17);
        vec3 gBot = vec3(0.09, 0.18, 0.12);
        vec3 gCol = mix(gTop, gMid, smoothstep(0.0, 0.45, depth));
        gCol = mix(gCol, gBot, smoothstep(0.42, 1.0, depth)) * cShadow;
        if (tex > 0.60) gCol *= 1.14;
        // Golden sunrise rim along upper crest
        gCol += vec3(0.56, 0.44, 0.16) * smoothstep(mh - 3.0, mh, pix.y) * 0.62;
        col = gCol;
    }

    // Raised pale limestone rock outcrop where Jesus stands preaching
    vec2 jBase = floor(vec2(grid.x * 0.50, mountH(grid, grid.x * 0.50) + 1.0));
    vec2 rp = pix - (jBase + vec2(0.0, -3.5));
    if (length(rp * vec2(0.48, 1.05)) < 6.0 && rp.y <= 3.0) {
        col = rp.y > 1.2 ? vec3(0.76, 0.68, 0.56) : vec3(0.42, 0.36, 0.32);
    }

    // 4) Jesus Standing Peacefully with Soft Golden Halo & Raised Blessing Arm
    vec2 jp = pix - jBase;
    float jSway = sin(iTime * 1.4) * 0.35;
    vec2 jHaloC = jBase + vec2(0.0, 21.0);
    float jHd = length(pix - jHaloC);
    col += vec3(1.24, 0.96, 0.44) * exp(-jHd / 16.0) * 0.32;
    if (jHd >= 4.4 && jHd <= 5.6) col += vec3(1.28, 1.06, 0.52) * 0.48;
    // White tunic + crimson outer mantle + blessing arm
    if (length((jp - vec2(0.0, 19.5)) * vec2(1.0, 0.92)) <= 2.6) col = vec3(0.78, 0.58, 0.44);
    if (jp.y >= 18.0 && jp.y <= 22.0 && abs(jp.x) <= 2.8 && length(jp - vec2(0.0, 19.5)) > 1.6) col = vec3(0.24, 0.14, 0.08);
    if (jp.y >= 0.0 && jp.y <= 17.0 && abs(jp.x - jSway * (jp.y / 17.0)) <= mix(3.8, 2.8, jp.y / 17.0)) {
        col = (jp.x > 0.6 && jp.y > 5.0 && jp.y < 16.0) ? vec3(0.62, 0.16, 0.18) : vec3(0.96, 0.92, 0.84);
    }
    if (sdSegment(pix, jBase + vec2(-2.2, 14.5), jBase + vec2(-6.5, 18.5 + sin(iTime * 1.8) * 0.8)) <= 1.05) {
        col = vec3(0.96, 0.92, 0.84);
    }

    // 5) Colorful Seated Multitude Listening Along the Rolling Hillside
    for (int row = 0; row < 3; ++row) {
        float rf = float(row);
        int cnt = 12 + row * 4;
        for (int i = 0; i < 20; ++i) {
            if (i >= cnt) break;
            float fi = float(i);
            float u = 0.18 + (fi / float(max(1, cnt - 1))) * 0.64 + (hash11(fi * 3.1 + rf * 11.7) - 0.5) * 0.03;
            float sx = grid.x * u;
            float sy = mountH(grid, sx) - 8.0 - rf * 10.5 - hash11(fi * 7.3 + rf) * 3.5;
            vec2 sp = pix - floor(vec2(sx, sy));
            float nod = sin(iTime * 1.3 + fi * 1.7 + rf) * 0.25;
            if (abs(sp.x) <= 2.6 && sp.y >= 0.0 && sp.y <= 5.5) {
                float chash = hash11(fi * 5.9 + rf * 17.3);
                vec3 pCol = chash < 0.25 ? vec3(0.68, 0.42, 0.24) :
                           (chash < 0.50 ? vec3(0.28, 0.38, 0.58) :
                           (chash < 0.75 ? vec3(0.62, 0.22, 0.22) : vec3(0.84, 0.76, 0.62)));
                col = pCol;
            }
            if (length(sp - vec2(0.0, 6.8 + nod)) <= 1.6) col = vec3(0.72, 0.52, 0.38);
        }
    }

    // 6) Gnarled Ancient Olive Tree Framing the Right Side + Drifting Leaves
    vec2 olBase = floor(vec2(grid.x * 0.87, mountH(grid, grid.x * 0.87) - 2.0));
    vec2 op = pix - olBase;
    float oSway = sin(iTime * 1.2) * 1.1;
    if (op.y >= 0.0 && op.y <= 28.0 && abs(op.x - sin(op.y * 0.16) * 2.5) <= mix(4.2, 2.2, op.y / 28.0)) {
        col = vec3(0.20, 0.13, 0.09);
    }
    float canopy = min(length((op - vec2(-12.0 + oSway, 30.0)) * vec2(0.72, 1.05)) - 11.0,
                   min(length((op - vec2(  2.0 + oSway, 36.0)) * vec2(0.68, 1.02)) - 14.0,
                       length((op - vec2( 14.0 + oSway, 28.0)) * vec2(0.75, 1.08)) - 10.0));
    canopy += (vnoise(op * 0.35) - 0.5) * 3.2;
    if (canopy < 0.0) {
        float lit = smoothstep(22.0, 42.0, op.y + (vnoise(op * 0.28) - 0.5) * 8.0);
        col = mix(vec3(0.16, 0.26, 0.15), vec3(0.46, 0.56, 0.30), lit);
    }

    // Swaying scarlet poppies & golden lilies of the field in foreground meadow
    for (int f = 0; f < 22; ++f) {
        float ff = float(f);
        float fx = floor(grid.x * (0.04 + hash11(ff * 4.13) * 0.92));
        float fy = floor(hash11(ff * 7.21) * (mountH(grid, fx) - 24.0) + 4.0);
        float sw = sin(iTime * 2.2 + fx * 0.2) * 0.6;
        vec2 fp = pix - vec2(fx, fy);
        if (abs(fp.x - sw) < 0.6 && fp.y >= 0.0 && fp.y <= 2.5) col = vec3(0.16, 0.30, 0.14);
        if (length(fp - vec2(sw, 3.0)) < 1.1) {
            col = mod(ff, 2.0) < 0.5 ? vec3(0.92, 0.24, 0.22) : vec3(0.98, 0.84, 0.28);
        }
    }

    // 7) Drifting Golden Pollen / Sun Motes
    for (int i = 0; i < 20; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 8.1) * grid.x + iTime * (3.2 + hash11(fi * 2.4) * 3.0), grid.x);
        float py = mod(hash11(fi * 5.3) * grid.y * 0.82 + sin(iTime * 1.1 + fi) * 4.0, grid.y * 0.82);
        if (length(pix - floor(vec2(px, py))) < 0.7) {
            col += vec3(1.22, 1.02, 0.56) * 0.68;
        }
    }

    float vig = 1.0 - smoothstep(0.50, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.88 + 0.12 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
