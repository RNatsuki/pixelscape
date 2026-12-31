// La Resurrección — La Tumba Vacía al Alba (Pixel-Art Diorama)
// Radiant Easter sunrise over a garden hillside, rock-cut tomb carved into organic limestone
// with blinding golden-white light pouring out of the open arched doorway across the path,
// rolled circular millstone resting in its stone groove, white-robed angel seated beside the stone,
// folded linen burial cloths visible at the threshold, white Easter lilies, ancient olive tree,
// distant walled Jerusalem, approaching women along the garden path, doves & golden motes.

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

float dawnCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 36.0 || p.y < -8.0 || p.y > 16.0) return 0.0;
    float baseCut = smoothstep(-5.5, -2.0, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-17.0, -1.0)) * vec2(0.84, 1.18)) - 7.0);
    d = min(d, length((p - vec2( -5.0,  3.4)) * vec2(0.86, 1.06)) - 9.8);
    d = min(d, length((p - vec2(  6.5,  4.0)) * vec2(0.84, 1.05)) - 10.2);
    d = min(d, length((p - vec2( 17.5,  0.0)) * vec2(0.84, 1.16)) - 7.4);
    d += (vnoise(p * 0.30 + center * 0.04) - 0.5) * 1.6;
    return clamp(-d / 5.8, 0.0, 1.0) * baseCut;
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

    float horizonY = floor(grid.y * 0.36);
    vec2 sunPos = floor(vec2(grid.x * 0.24 - mouse.x * 2.5, horizonY + 14.0));
    float sunR = 16.0;

    // 1) Radiant Easter Dawn Sky (Lavender -> Rose -> Golden Sunrise)
    float gy = clamp((pix.y - horizonY) / max(1.0, grid.y - horizonY), 0.0, 1.0);
    vec3 skyRaw = mix(vec3(1.12, 0.84, 0.48), vec3(0.98, 0.58, 0.56), smoothstep(0.0, 0.28, gy));
    skyRaw = mix(skyRaw, vec3(0.46, 0.44, 0.78), smoothstep(0.26, 0.64, gy));
    skyRaw = mix(skyRaw, vec3(0.18, 0.24, 0.56), smoothstep(0.62, 1.00, gy));
    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Fading morning star high in the dawn zenith
    vec2 mStar = floor(vec2(grid.x * 0.66, grid.y * 0.84));
    float msD = length(pix - mStar);
    if (msD < 1.2) col = vec3(1.30, 1.24, 0.98);
    if ((abs(pix.x - mStar.x) < 0.6 && abs(pix.y - mStar.y) <= 3.5) ||
        (abs(pix.y - mStar.y) < 0.6 && abs(pix.x - mStar.x) <= 3.5)) {
        col += vec3(1.10, 1.02, 0.78) * (1.0 - msD / 4.0) * 0.55;
    }

    // Sunrise disc & soft crepuscular rays
    vec2 toSun = pix - sunPos;
    float sd = length(toSun);
    float sa = atan(toSun.y, toSun.x);
    float rays = pow(max(0.0, sin(sa * 10.0 + sin(iTime * 0.14) * 0.08) * 0.5 + 0.5), 3.0);
    col += vec3(1.16, 0.88, 0.48) * rays * smoothstep(sunR, sunR + 18.0, sd) * exp(-sd / 155.0) * 0.22;
    col += vec3(1.22, 0.86, 0.44) * exp(-sd / 48.0) * 0.48;
    if (sd <= sunR) {
        col = mix(vec3(1.26, 0.96, 0.52), vec3(1.36, 1.28, 0.96), smoothstep(sunR, 2.0, sd));
    }

    // Two parallax layers of rose-gold dawn clouds
    float wrapW = grid.x + 170.0;
    vec2 c1 = vec2(mod(grid.x * 0.18 + iTime * 1.2, wrapW) - 85.0, grid.y * 0.78);
    vec2 c2 = vec2(mod(grid.x * 0.60 + iTime * 0.9, wrapW) - 85.0, grid.y * 0.84);
    float cl = max(dawnCloud(pix, c1, 1.4), dawnCloud(pix, c2, 1.3));
    if (cl > 0.08) {
        vec3 cCol = cl > 0.52 ? vec3(0.82, 0.70, 0.78) : (cl > 0.24 ? vec3(1.04, 0.74, 0.64) : vec3(1.22, 0.96, 0.68));
        if (cl > 0.16 || stipple2(pix) < (cl - 0.08) * 12.0) col = cCol;
    }

    // Distant Judean hills & grounded Jerusalem silhouette on far-left horizon
    float farH = horizonY + 8.0 + 7.0 * sin(pix.x * 0.025 + 0.6) + 3.5 * sin(pix.x * 0.08);
    if (pix.y < farH) {
        vec3 hCol = mix(vec3(0.32, 0.28, 0.44), vec3(0.58, 0.42, 0.50), smoothstep(horizonY - 12.0, farH, pix.y));
        if (pix.y > farH - 1.5) hCol = mix(hCol, vec3(1.08, 0.76, 0.50), 0.55);
        col = hCol;
    }
    float jL = floor(grid.x * 0.04), jR = floor(grid.x * 0.22);
    float jTop = floor(horizonY + 12.0);
    if (pix.x >= jL && pix.x <= jR && pix.y >= floor(grid.y * 0.24) && pix.y <= jTop + 14.0) {
        float lx = pix.x - jL;
        if (pix.y <= jTop + (mod(floor(lx), 4.0) < 2.0 ? 1.5 : 0.0)) col = vec3(0.28, 0.22, 0.36);
        if (length((vec2(lx, pix.y - jTop) - vec2(26.0, 2.0)) * vec2(0.85, 1.0)) < 6.0) col = vec3(0.36, 0.28, 0.40);
    }

    // Soaring white doves
    for (int i = 0; i < 5; ++i) {
        float fi = float(i);
        float bx = mod(grid.x * (0.12 + fi * 0.17) + iTime * (3.6 + fi * 0.55), grid.x + 60.0) - 30.0;
        float by = grid.y * (0.60 + 0.14 * sin(fi * 2.3)) + sin(iTime * 2.0 + fi) * 3.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 6.5 + fi * 1.9) > 0.0 ? 0.65 : -0.3;
        if (abs(bp.x) <= 2.2 && abs(bp.y - abs(bp.x) * fl) < 0.65) col = vec3(1.18, 1.12, 0.96);
    }

    // 2) Rolling Garden Meadow & Limestone Cliffside Housing the Empty Tomb
    float gardenY = floor(grid.y * 0.28 + 10.0 * smoothstep(0.18, 0.85, uv.x));
    if (pix.y <= gardenY) {
        float depth = clamp((gardenY - pix.y) / 48.0, 0.0, 1.0);
        float tex = vnoise(vec2(pix.x * 0.08, pix.y * 0.16));
        vec3 gCol = mix(vec3(0.34, 0.48, 0.22), vec3(0.11, 0.22, 0.13), smoothstep(0.0, 0.65, depth));
        if (tex > 0.60) gCol *= 1.14;
        gCol += vec3(0.62, 0.46, 0.18) * smoothstep(gardenY - 2.5, gardenY, pix.y) * 0.58;
        col = gCol;
    }

    // Winding stone garden path leading from lower-left up to the tomb doorway
    vec2 tombC = floor(vec2(grid.x * 0.58, gardenY + 12.0));
    if (pix.y <= tombC.y - 8.0) {
        float pk = clamp((tombC.y - 8.0 - pix.y) / max(1.0, tombC.y - 8.0), 0.0, 1.0);
        float pCenter = mix(tombC.x, grid.x * 0.18, pow(pk, 0.9)) + sin(pk * 5.0) * 10.0;
        float pd = abs(pix.x - pCenter);
        float hw = mix(8.5, 16.0, pk);
        if (pd < hw) {
            vec3 pCol = vec3(0.46, 0.36, 0.30);
            if (mod(pix.y, 6.0) < 1.2) pCol *= 0.86;
            col = mix(col, pCol, smoothstep(hw, hw * 0.4, pd) * 0.85);
        }
    }

    // 3) Organic Limestone Cliff & Open Empty Tomb Pouring Golden Light
    vec2 tp = pix - tombC;
    float cliffNoise = (vnoise(tp * 0.14 + vec2(2.3, 5.1)) - 0.5) * 9.0;
    float cliffD = length((tp - vec2(12.0, 10.0)) * vec2(0.55, 0.85)) + cliffNoise;
    if (cliffD < 36.0 && tp.y >= -14.0) {
        float strata = vnoise(vec2(tp.x * 0.16, tp.y * 0.38)) * 0.08;
        vec3 rock = tp.y > 26.0 ? vec3(0.46, 0.34, 0.28) : (tp.y > 10.0 ? vec3(0.28, 0.20, 0.19) : vec3(0.16, 0.12, 0.14));
        rock += vec3(strata, strata * 0.8, strata * 0.6);
        if (tp.y > 32.0) rock = mix(rock, vec3(0.24, 0.38, 0.18), 0.72); // mossy cliff top
        col = rock;
    }

    // Recessed horizontal stone rolling groove beneath the doorway & rolled stone
    if (tp.x >= -16.0 && tp.x <= 34.0 && tp.y >= -14.0 && tp.y <= -9.5) {
        col = vec3(0.11, 0.08, 0.10);
    }

    // Radiant golden-white light pouring OUT of the empty tomb doorway onto the path!
    float lightPulse = 0.90 + 0.10 * sin(iTime * 1.4);
    float beamD = length((pix - (tombC + vec2(-2.0, -2.0))) * vec2(0.65, 0.95));
    col += vec3(1.28, 1.06, 0.58) * exp(-beamD / 36.0) * 0.42 * lightPulse;
    if ((abs(tp.x) <= 10.0 && tp.y >= -11.0 && tp.y <= 9.0) || (length(tp - vec2(0.0, 9.0)) <= 10.0 && tp.y >= 8.0)) {
        float innerK = length((tp - vec2(0.0, 1.0)) * vec2(0.9, 0.65)) / 14.0;
        col = mix(vec3(1.36, 1.28, 0.98), vec3(1.06, 0.78, 0.38), clamp(innerK, 0.0, 1.0)) * lightPulse;
        // Folded white linen burial cloths resting inside the illuminated threshold
        if (tp.y >= -10.5 && tp.y <= -6.8 && tp.x >= -6.0 && tp.x <= 4.5) {
            col = vec3(0.86, 0.80, 0.72);
            if (abs(tp.y + 8.6) < 0.7) col = vec3(0.62, 0.54, 0.48);
        }
    }

    // Large circular millstone rolled aside into the groove (right side of doorway)
    vec2 stoneC = tombC + vec2(21.0, 0.5);
    float stD = length(pix - stoneC);
    if (stD <= 13.5) {
        float stRim = smoothstep(8.5, 13.2, stD);
        float stTex = (vnoise(pix * 0.42) - 0.5) * 0.06;
        col = mix(vec3(0.28, 0.21, 0.20), vec3(0.56, 0.44, 0.34), stRim * 0.75) + vec3(stTex);
        // Subtle glow on left limb facing the radiant doorway
        col += vec3(0.68, 0.50, 0.24) * smoothstep(2.0, -12.0, pix.x - stoneC.x) * 0.35 * lightPulse;
    }

    // White-robed angel seated gently beside the rolled stone with soft feathered wings & halo
    vec2 angC = stoneC + vec2(0.0, 15.0);
    vec2 ap = pix - angC;
    float aHd = length(ap - vec2(0.0, 11.5));
    col += vec3(1.26, 1.12, 0.68) * exp(-aHd / 10.0) * 0.32;
    if (aHd >= 3.2 && aHd <= 4.2) col += vec3(1.30, 1.16, 0.68) * 0.50;
    if (abs(ap.x) <= 3.6 && ap.y >= -1.5 && ap.y <= 9.0) col = vec3(1.06, 1.02, 0.94);
    if (length(ap - vec2(0.0, 11.5)) <= 2.0) col = vec3(0.90, 0.74, 0.60);
    if (abs(ap.x) > 2.2 && abs(ap.x) <= 7.8 && ap.y >= 3.0 && ap.y <= 12.0 &&
        abs(ap.y - (5.5 + abs(ap.x) * 0.65)) < 1.8) {
        col = vec3(1.14, 1.10, 0.98);
    }

    // Two approaching women silhouetted along the lower-left garden path
    for (int w = 0; w < 2; ++w) {
        vec2 wf = floor(vec2(grid.x * (w == 0 ? 0.24 : 0.285), grid.y * (w == 0 ? 0.14 : 0.155)));
        vec2 wp = pix - wf;
        if (abs(wp.x) <= 2.6 && wp.y >= 0.0 && wp.y <= 9.5) col = vec3(0.14, 0.10, 0.16);
        if (length(wp - vec2(0.0, 11.0)) <= 1.8) col = vec3(0.16, 0.11, 0.16);
    }

    // 4) Gnarled Ancient Olive Tree Framing the Right Side
    vec2 olBase = floor(vec2(grid.x * 0.90, gardenY - 12.0));
    vec2 op = pix - olBase;
    float oSway = sin(iTime * 1.2) * 1.1;
    if (op.y >= 0.0 && op.y <= 34.0 && abs(op.x - sin(op.y * 0.14) * 2.5) <= mix(4.6, 2.4, op.y / 34.0)) {
        col = vec3(0.18, 0.12, 0.09);
    }
    float canopy = min(length((op - vec2(-12.0 + oSway, 36.0)) * vec2(0.72, 1.05)) - 12.0,
                   min(length((op - vec2(  2.0 + oSway, 42.0)) * vec2(0.68, 1.02)) - 15.0,
                       length((op - vec2( 15.0 + oSway, 34.0)) * vec2(0.75, 1.08)) - 11.0));
    canopy += (vnoise(op * 0.32) - 0.5) * 3.2;
    if (canopy < 0.0) {
        float lit = smoothstep(26.0, 48.0, op.y + (vnoise(op * 0.28) - 0.5) * 8.0);
        col = mix(vec3(0.15, 0.25, 0.14), vec3(0.46, 0.56, 0.28), lit);
    }

    // White Easter lilies & scarlet poppies blooming along the foreground garden
    for (int f = 0; f < 22; ++f) {
        float ff = float(f);
        float fx = floor(grid.x * (0.04 + hash11(ff * 3.9) * 0.92));
        float fy = floor(hash11(ff * 7.1) * max(6.0, gardenY - 12.0) + 2.0);
        float sw = sin(iTime * 2.0 + fx * 0.2) * 0.6;
        vec2 fp = pix - vec2(fx, fy);
        if (abs(fp.x - sw) < 0.6 && fp.y >= 0.0 && fp.y <= 2.8) col = vec3(0.15, 0.29, 0.13);
        if (length(fp - vec2(sw, 3.2)) < 1.2) {
            col = mod(ff, 3.0) < 2.0 ? vec3(1.12, 1.08, 0.96) : vec3(0.94, 0.28, 0.26);
        }
    }

    // Drifting golden dawn pollen motes
    for (int i = 0; i < 20; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 8.3) * grid.x + iTime * (2.6 + hash11(fi * 2.7) * 2.6), grid.x);
        float py = mod(hash11(fi * 5.1) * grid.y * 0.85 + sin(iTime * 1.1 + fi) * 4.0, grid.y * 0.85);
        if (length(pix - floor(vec2(px, py))) < 0.72) col += vec3(1.26, 1.08, 0.62) * 0.68;
    }

    float vig = 1.0 - smoothstep(0.50, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.88 + 0.12 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
