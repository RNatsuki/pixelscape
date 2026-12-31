// Isla Flotante en las Nubes (Estilo Ghibli) — Golden-Hour Pixel-Art Sky Diorama
// Bobbing floating island above a 3-layer sea of golden sunset cumulus clouds, giant ancient
// wind-swaying tree, mossy stone ruins with levitating cyan crystal, cozy cottage with curling smoke,
// sky-waterfall dissolving into golden mist, dangling vines, satellite islets, vintage pixel dirigibles,
// 10-step 2D raytraced crepuscular sunbeams, gliding sky-birds & a tiny red Ghibli biplane easter egg!

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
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
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x),
               mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm3(vec2 p) {
    float v = 0.0, a = 0.54;
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(11.3, 17.7); a *= 0.48; }
    return v;
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}
float stipple2(vec2 p) {
    int m[4] = int[4](0, 2, 3, 1);
    return (float(m[int(mod(p.y, 2.0)) * 2 + int(mod(p.x, 2.0))]) + 0.5) / 4.0;
}

// Sculpted puffy 16-bit Ghibli cumulus cloud cluster!
float puffyCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 36.0 || p.y < -10.0 || p.y > 22.0) return 0.0;
    float baseCut = smoothstep(-7.5, -2.5, p.y);
    if (baseCut <= 0.01) return 0.0;
    float d = 1e5;
    d = min(d, length((p - vec2(-20.0, -1.5)) * vec2(0.84, 1.15)) - 8.2);
    d = min(d, length((p - vec2( -9.0,  4.2)) * vec2(0.90, 1.04)) - 11.4);
    d = min(d, length((p - vec2(  2.5,  6.5)) * vec2(0.86, 1.00)) - 13.0);
    d = min(d, length((p - vec2( 13.5,  3.0)) * vec2(0.88, 1.08)) - 10.2);
    d = min(d, length((p - vec2( 22.5, -1.5)) * vec2(0.84, 1.18)) - 7.5);
    d = min(d, length((p - vec2(  0.0, -2.0)) * vec2(0.40, 1.32)) - 9.0);
    d += (vnoise(p * 0.30 + center * 0.04) - 0.5) * 2.0;
    return clamp(-d / 6.5, 0.0, 1.0) * baseCut;
}

// Lush round-domed billowing Ghibli cumulus cloud sea (overlapping circular puffs, zero sharp V-notches!)
float cloudSeaHeight(float x, float baseY, float amp, float freq, float speed, float seed, float time) {
    float u = x * freq - time * speed + seed;
    float p1 = fract(u) * 2.0 - 1.0;
    float dome1 = sqrt(max(0.0, 1.0 - p1 * p1)) * (0.70 + 0.30 * hash11(floor(u) + seed * 3.1));
    float u2 = u * 1.65 + 0.43;
    float p2 = fract(u2) * 2.0 - 1.0;
    float dome2 = sqrt(max(0.0, 1.0 - p2 * p2)) * (0.58 + 0.25 * hash11(floor(u2) + seed * 7.3));
    float u3 = u * 0.72 + 1.17;
    float p3 = fract(u3) * 2.0 - 1.0;
    float dome3 = sqrt(max(0.0, 1.0 - p3 * p3)) * 0.75;
    float micro = (vnoise(vec2(u * 6.0, seed)) - 0.5) * 0.14;
    return baseY + (max(max(dome1, dome2), dome3) + micro) * amp;
}

// Larger, grander main floating island rock & grass silhouette SDF!
float islandSurfaceTop(float lx) {
    if (abs(lx) > 68.0) return -999.0;
    float env = smoothstep(68.0, 46.0, abs(lx));
    return (5.5 + sin(lx * 0.065 + 0.6) * 3.2 + cos(lx * 0.14) * 1.6) * env;
}
float islandRockBottom(float lx) {
    if (abs(lx) > 67.0) return 999.0;
    float t = clamp(abs(lx) / 67.0, 0.0, 1.0);
    float cone = -52.0 * pow(1.0 - t * t, 1.32);
    float subSpire = -16.0 * exp(-pow((lx + 24.0) / 13.0, 2.0)) - 12.0 * exp(-pow((lx - 27.0) / 11.0, 2.0));
    float crags = (vnoise(vec2(lx * 0.18, 3.7)) - 0.5) * 10.0;
    return cone + subSpire + crags;
}
bool insideMainIsland(vec2 lp) {
    return (abs(lp.x) <= 67.0 && lp.y <= islandSurfaceTop(lp.x) && lp.y >= islandRockBottom(lp.x));
}

// Giant ancient Ghibli tree crown mask (lush round billowing foliage!)
float giantTreeCanopy(vec2 lp, float time) {
    vec2 tp = lp - vec2(-22.0, 29.0);
    float sway = sin(time * 1.05 + tp.y * 0.07) * 1.3;
    tp.x -= sway;
    if (abs(tp.x) > 42.0 || tp.y < -16.0 || tp.y > 30.0) return 0.0;
    float d = 1e5;
    d = min(d, length((tp - vec2(-19.0, -1.0)) * vec2(0.86, 1.10)) - 13.5);
    d = min(d, length((tp - vec2( -7.5,  9.0)) * vec2(0.88, 1.04)) - 17.0);
    d = min(d, length((tp - vec2(  8.5,  7.5)) * vec2(0.90, 1.05)) - 15.8);
    d = min(d, length((tp - vec2( 21.0, -1.5)) * vec2(0.86, 1.14)) - 12.5);
    d = min(d, length((tp - vec2(  0.0,  1.5)) * vec2(0.65, 1.12)) - 14.5);
    d += (vnoise(tp * 0.30 + vec2(4.2, -1.9)) - 0.5) * 2.6;
    return clamp(-d / 6.5, 0.0, 1.0);
}

vec3 acesSoft(vec3 x) {
    return (x * (2.15 * x + 0.04)) / (x * (2.05 * x + 0.62) + 0.14);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 232.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);

    // Golden-hour sun tucked gracefully on the left horizon
    vec2 sunPos = floor(vec2(grid.x * 0.21 - mouse.x * 3.0, grid.y * 0.48 - mouse.y * 2.0));
    float sunR = 16.0;

    // Gentle floating island harmonic bobbing!
    float islandBob = sin(iTime * 0.62) * 2.0;
    vec2 islandCenter = floor(vec2(grid.x * 0.54 + mouse.x * 5.0, grid.y * 0.53 + islandBob - mouse.y * 2.0));
    vec2 lp = pix - islandCenter;

    // Satellite floating islets bobbing out of phase!
    vec2 sat1Center = floor(vec2(grid.x * 0.16 + mouse.x * 3.0, grid.y * 0.38 + sin(iTime * 0.78 + 1.8) * 2.2));
    vec2 sat2Center = floor(vec2(grid.x * 0.86 + mouse.x * 3.5, grid.y * 0.66 + sin(iTime * 0.70 + 3.9) * 1.8));

    // Levitating cyan crystal position inside the ancient stone arch on the right of the island!
    float cryBob = sin(iTime * 1.65) * 1.5;
    vec2 crystalPos = islandCenter + vec2(26.0, 14.5 + cryBob);
    vec2 underCrystalPos = islandCenter + vec2(-1.0, -40.0);
    vec2 cottageWinPos = islandCenter + vec2(45.0, 6.5);

    // =========================================================================
    // 1) GOLDEN-HOUR STUDIO GHIBLI SUNSET SKY, EARLY STARS & CRESCENT MOON!
    // =========================================================================
    vec3 skyTop = vec3(0.115, 0.155, 0.365);
    vec3 skyMid = vec3(0.420, 0.300, 0.515);
    vec3 skyLow = vec3(0.920, 0.505, 0.385);
    vec3 skyHor = vec3(1.000, 0.780, 0.440);
    vec3 skyRaw = mix(skyHor, skyLow, smoothstep(0.24, 0.50, uv.y));
    skyRaw = mix(skyRaw, skyMid, smoothstep(0.44, 0.72, uv.y));
    skyRaw = mix(skyRaw, skyTop, smoothstep(0.68, 0.98, uv.y));
    float sb = (bayer4(pix) - 0.5) / 24.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 24.0 + 0.5) / 24.0;

    // Early evening pixel stars twinkling softly in the upper cobalt-indigo sky!
    if (uv.y > 0.64) {
        float hs = hash12(pix + vec2(19.3, 47.1));
        if (hs > 0.988) {
            float n = (hs - 0.988) / 0.012;
            float tw = 0.60 + 0.40 * sin(iTime * (0.6 + n) + hs * 80.0);
            col = max(col, vec3(1.00, 0.96, 0.86) * (0.45 + 0.55 * n) * tw * smoothstep(0.64, 0.88, uv.y));
        }
    }

    // Delicate early evening crescent moon perched high on the upper-right sky!
    vec2 moonPos = floor(vec2(grid.x * 0.84 - mouse.x * 2.0, grid.y * 0.86));
    vec2 md = pix - moonPos;
    if (length(md) <= 8.5 && length(md - vec2(-3.4, 1.8)) >= 7.0) {
        col = vec3(1.00, 0.96, 0.82);
    }

    // High drifting golden-rimmed cumulus clouds behind the island!
    float wrapW = grid.x + 150.0;
    vec2 hc1 = vec2(mod(grid.x * 0.12 + iTime * 1.4, wrapW) - 75.0, grid.y * 0.78);
    vec2 hc2 = vec2(mod(grid.x * 0.44 + iTime * 1.1, wrapW) - 75.0, grid.y * 0.84);
    vec2 hc3 = vec2(mod(grid.x * 0.78 + iTime * 1.6, wrapW) - 75.0, grid.y * 0.76);
    float hc = max(puffyCloud(pix, hc1, 1.10), max(puffyCloud(pix, hc2, 0.95), puffyCloud(pix, hc3, 1.20)));
    if (hc > 0.06) {
        vec2 toSun = normalize(sunPos - pix);
        float hcToward = max(puffyCloud(pix + toSun * 3.5, hc1, 1.10),
                         max(puffyCloud(pix + toSun * 3.5, hc2, 0.95), puffyCloud(pix + toSun * 3.5, hc3, 1.20)));
        float sunRim = clamp((hc - hcToward) * 2.8, 0.0, 1.0);
        vec3 cCol = hc > 0.56 ? vec3(0.46, 0.34, 0.54)
                  : hc > 0.24 ? vec3(0.76, 0.52, 0.56)
                              : vec3(0.98, 0.74, 0.56);
        if (sunRim > 0.20) cCol = mix(cCol, vec3(1.12, 0.94, 0.64), clamp(sunRim * 0.88, 0.0, 0.85));
        if (hc > 0.14 || stipple2(pix) < (hc - 0.06) * 12.0) col = cCol;
    }

    // Glowing Golden Sunset Sun & Warm Atmospheric Corona!
    float sunDist = length(pix - sunPos);
    col += vec3(1.00, 0.68, 0.34) * exp(-sunDist / 52.0) * 0.42;
    col += vec3(1.08, 0.86, 0.48) * exp(-sunDist / 20.0) * 0.48;
    if (sunDist <= sunR) {
        col = mix(vec3(1.18, 0.92, 0.52), vec3(1.28, 1.22, 0.95), smoothstep(sunR, 2.0, sunDist));
    }

    // --- 10-STEP 2D RAYTRACED GOLDEN CREPUSCULAR SUNBEAMS OCCLUDED BY THE FLOATING ISLAND & TREE! ---
    if (sunDist > sunR * 0.85) {
        float rayOcc = 0.0;
        vec2 rStep = (sunPos - pix) / 10.0;
        for (int k = 1; k <= 9; ++k) {
            vec2 sp = pix + rStep * float(k);
            vec2 slp = sp - islandCenter;
            if (insideMainIsland(slp) || giantTreeCanopy(slp, iTime) > 0.22) rayOcc += 0.36;
        }
        float rayVis = exp(-rayOcc * 1.45);
        float sDistUv = length((uv - sunPos / grid) * vec2(grid.x / grid.y, 1.0));
        float dither = 0.86 + 0.14 * bayer4(pix);
        col += vec3(1.00, 0.74, 0.38) * exp(-sDistUv * 2.15) * rayVis * dither * 0.34;
    }

    // =========================================================================
    // 2) DISTANT BILLOWING CLOUD SEA (BACK LAYER) & CRISP VINTAGE GHIBLI AIRSHIPS!
    // =========================================================================
    float csBack = cloudSeaHeight(pix.x, grid.y * 0.20, 26.0, 0.011, 0.035, 1.7, iTime);
    if (pix.y < csBack) {
        float dTop = csBack - pix.y;
        float puffShad = vnoise(vec2(pix.x * 0.055 - iTime * 0.04, pix.y * 0.08));
        float sunB = exp(-abs(pix.x - sunPos.x) / 145.0);
        vec3 rimC  = mix(vec3(0.98, 0.78, 0.62), vec3(1.15, 0.96, 0.64), sunB);
        vec3 midC  = mix(vec3(0.76, 0.50, 0.58), vec3(0.96, 0.66, 0.52), sunB * 0.75);
        vec3 deepC = vec3(0.42, 0.30, 0.52);
        col = dTop < 3.5 ? rimC : (dTop < 12.0 + puffShad * 8.0 ? midC : deepC);
    }

    // Distant Small Silhouette Airship cruising peacefully on the far right!
    vec2 air2Pos = floor(vec2(mod(grid.x * 0.88 - iTime * 2.2, grid.x + 40.0) - 20.0, grid.y * 0.44 + sin(iTime * 0.9) * 1.2));
    vec2 a2d = pix - air2Pos;
    if (length(vec2(a2d.x * 0.48, a2d.y)) < 3.2) col = vec3(0.32, 0.22, 0.40);
    if (abs(a2d.x) <= 2.0 && a2d.y <= -2.5 && a2d.y >= -4.2) col = vec3(0.20, 0.14, 0.28);

    // Hero Vintage Laputa-Style Pixel Dirigible with crisp silhouette, rigging & warm cabin!
    vec2 air1Pos = floor(vec2(mod(grid.x * 0.24 + iTime * 3.4, grid.x + 70.0) - 35.0, grid.y * 0.67 + sin(iTime * 0.85) * 1.6));
    vec2 a1d = pix - air1Pos;
    if (abs(a1d.x) < 20.0 && abs(a1d.y) < 12.0) {
        float hullR = length(vec2(a1d.x * 0.42, a1d.y));
        bool tailFin = (a1d.x < -10.0 && a1d.x > -16.5 && abs(a1d.y) < (5.0 - (a1d.x + 16.5) * 0.42));
        if (tailFin) col = vec3(0.46, 0.16, 0.24);
        // Subtle vertical rigging lines connecting hull to gondola
        if (a1d.y < -5.5 && a1d.y > -7.5 && (abs(a1d.x + 3.5) < 0.55 || abs(a1d.x - 3.5) < 0.55)) col = vec3(0.20, 0.14, 0.22);
        if (hullR < 6.8) {
            // Crisp dark-violet outline around balloon envelope so it pops unmistakably against golden sky!
            if (hullR > 5.9) {
                col = vec3(0.24, 0.16, 0.30);
            } else {
                bool stripe = (abs(a1d.y) < 1.1);
                bool panelRib = (mod(abs(a1d.x), 4.5) < 0.8);
                col = stripe ? vec3(0.76, 0.22, 0.24)
                    : (a1d.y > 0.5 ? vec3(0.98, 0.88, 0.72) : vec3(0.56, 0.44, 0.62));
                if (panelRib && !stripe) col *= 0.86;
            }
        }
        // Wooden gondola cabin beneath with 3 warm glowing porthole windows + spinning propeller!
        if (a1d.y <= -6.8 && a1d.y >= -10.2 && abs(a1d.x) <= 5.2) {
            col = vec3(0.18, 0.12, 0.18);
            if (abs(a1d.y + 8.5) < 0.75 && (abs(a1d.x + 2.6) < 0.8 || abs(a1d.x) < 0.8 || abs(a1d.x - 2.6) < 0.8)) {
                col = vec3(1.26, 0.96, 0.44);
            }
        }
        if (abs(a1d.x + 6.4) < 0.6 && abs(a1d.y + 8.5) < (1.8 + mod(floor(iTime * 10.0), 2.0) * 0.9)) {
            col = vec3(0.90, 0.84, 0.76);
        }
    }

    // EASTER EGG: Little Red Ghibli Biplane zooming serenely across the golden sky (every ~32s)!
    float bpCyc = fract((iTime + 10.0) / 32.0);
    if (bpCyc < 0.34) {
        float bpp = bpCyc / 0.34;
        vec2 bpPos = floor(vec2(grid.x * (1.06 - bpp * 1.14), grid.y * (0.78 - sin(bpp * PI) * 0.06)));
        vec2 bpd = pix - bpPos;
        // Faint white pixel contrail ribbon trailing behind the red biplane!
        if (bpd.x > 4.0 && bpd.x < 34.0 && abs(bpd.y - sin(bpd.x * 0.2) * 0.5) < 0.6) {
            col = mix(col, vec3(1.00, 0.95, 0.88), (1.0 - (bpd.x - 4.0) / 30.0) * 0.48);
        }
        if (abs(bpd.x) <= 3.5 && abs(bpd.y) <= 0.7) col = vec3(0.92, 0.20, 0.20); // crimson fuselage
        if (abs(bpd.x + 0.5) <= 2.2 && (abs(bpd.y - 1.4) < 0.55 || abs(bpd.y + 1.1) < 0.55)) col = vec3(1.00, 0.36, 0.30); // twin wings
        if (abs(bpd.x - 3.2) < 0.6 && bpd.y >= 0.0 && bpd.y <= 1.8) col = vec3(0.86, 0.18, 0.20); // tail fin
    }

    // =========================================================================
    // 3) SATELLITE FLOATING ISLETS & CASCADING SKY-WATERFALL INTO THE CLOUDS!
    // =========================================================================
    // Satellite Islet 1 (left-lower) with tiny tree & glowing cyan shard
    vec2 s1 = pix - sat1Center;
    if (abs(s1.x) <= 17.0 && s1.y >= -18.0 && s1.y <= 16.0) {
        float s1Top = (2.0 + sin(s1.x * 0.2) * 1.2) * smoothstep(16.0, 9.0, abs(s1.x));
        float s1Bot = -15.0 * pow(max(0.0, 1.0 - (s1.x / 16.0) * (s1.x / 16.0)), 1.3) + (vnoise(vec2(s1.x * 0.3, 1.2)) - 0.5) * 3.5;
        if (abs(s1.x) <= 15.5 && s1.y <= s1Top && s1.y >= s1Bot) {
            bool grass = (s1.y > s1Top - 2.4);
            bool sunSide = (s1.x < -2.0);
            col = grass ? (sunSide ? vec3(0.38, 0.72, 0.36) : vec3(0.16, 0.42, 0.30))
                        : (sunSide ? vec3(0.54, 0.40, 0.38) : vec3(0.20, 0.18, 0.32));
        }
        // Tiny satellite tree
        if (abs(s1.x + 3.0) < 0.8 && s1.y >= 1.0 && s1.y <= 6.0) col = vec3(0.24, 0.14, 0.16);
        if (length(s1 - vec2(-3.0, 8.5)) < 4.5) col = (s1.x < -3.0) ? vec3(0.42, 0.76, 0.38) : vec3(0.18, 0.44, 0.34);
        // Tiny glowing levitation crystal underneath
        if (length(s1 - vec2(0.0, -12.0)) < 1.8) col = vec3(0.55, 1.12, 1.18);
    }

    // Satellite Islet 2 (upper-right) with ruined mossy pillar
    vec2 s2 = pix - sat2Center;
    if (abs(s2.x) <= 14.0 && s2.y >= -14.0 && s2.y <= 14.0) {
        float s2Top = 1.8 * smoothstep(13.0, 7.0, abs(s2.x));
        float s2Bot = -12.0 * pow(max(0.0, 1.0 - (s2.x / 13.0) * (s2.x / 13.0)), 1.3);
        if (abs(s2.x) <= 12.5 && s2.y <= s2Top && s2.y >= s2Bot) {
            col = (s2.y > s2Top - 2.0) ? vec3(0.24, 0.54, 0.34)
                : (s2.x < -1.0 ? vec3(0.48, 0.36, 0.38) : vec3(0.18, 0.16, 0.30));
        }
        if (abs(s2.x - 1.0) <= 1.2 && s2.y >= 1.0 && s2.y <= 9.5) col = (s2.x < 1.0) ? vec3(0.84, 0.76, 0.66) : vec3(0.42, 0.38, 0.52);
    }

    // --- CASCADING SKY-WATERFALL POURING OFF THE RIGHT CLIFF EDGE INTO GOLDEN MIST! ---
    float wfX = islandCenter.x + 57.0;
    float wfTopY = islandCenter.y + 1.5;
    if (pix.y <= wfTopY && pix.y > grid.y * 0.16) {
        float fallD = wfTopY - pix.y;
        float windDrift = sin(fallD * 0.08 - iTime * 1.4) * (1.2 + fallD * 0.025) + fallD * 0.05;
        float wfWidth = 2.6 + fallD * 0.045;
        if (abs(pix.x - (wfX + windDrift)) < wfWidth) {
            float flow = vnoise(vec2(pix.x * 0.7, pix.y * 0.35 + iTime * 6.5));
            float mistFade = smoothstep(grid.y * 0.16, wfTopY - 18.0, pix.y);
            float edgeSoft = 1.0 - abs(pix.x - (wfX + windDrift)) / wfWidth;
            vec3 wfCol = mix(vec3(0.56, 0.86, 0.96), vec3(1.10, 1.04, 0.88), flow * 0.65 + edgeSoft * 0.35);
            if (mistFade * edgeSoft > bayer4(pix) * 0.35) {
                col = mix(col, wfCol, clamp(mistFade * (0.55 + 0.45 * edgeSoft), 0.0, 0.88));
            }
        }
    }

    // =========================================================================
    // 4) HERO FLOATING ISLAND: DANGLING VINES, ROCKS, GIANT TREE, RUINS & COTTAGE!
    // =========================================================================
    // Gently swaying dangling mossy vines hanging off the rocky underside!
    for (int v = 0; v < 6; ++v) {
        float fv = float(v);
        float vx = -36.0 + fv * 14.5;
        float vTop = islandRockBottom(vx) + 4.0;
        float vLen = 14.0 + hash11(fv * 7.3) * 16.0;
        if (lp.y <= vTop && lp.y >= vTop - vLen) {
            float vDrop = vTop - lp.y;
            float vSway = sin(iTime * 1.5 + fv * 1.9 + vDrop * 0.16) * (0.8 + vDrop * 0.08);
            if (abs(lp.x - (vx + vSway)) < 0.65) {
                col = (vx < 0.0) ? vec3(0.24, 0.48, 0.28) : vec3(0.11, 0.26, 0.24);
            }
        }
    }

    // Main Floating Island Rocky Spire & Lush Grassy Meadow Top!
    if (insideMainIsland(lp)) {
        float topY = islandSurfaceTop(lp.x);
        float botY = islandRockBottom(lp.x);
        float depthFromTop = topY - lp.y;
        float rockTex = vnoise(lp * 0.24);
        float strata = 0.84 + 0.32 * sin(lp.y * 0.48 + rockTex * 3.2);
        // Deep underside Ambient Occlusion + bright golden sun-facing left crag!
        float sunFace = smoothstep(22.0, -34.0, lp.x);
        float underAO = smoothstep(botY, botY + 14.0, lp.y);

        if (depthFromTop < 4.5 + rockTex * 2.5) {
            // Lush Ghibli meadow grass cap (golden sunlit emerald on left -> cool deep teal-green on right)
            vec3 gLit = vec3(0.46, 0.78, 0.34);
            vec3 gShd = vec3(0.15, 0.42, 0.30);
            col = mix(gShd, gLit, sunFace * 0.85 + (depthFromTop < 1.8 ? 0.25 : 0.0));
            // Tiny warm meadow wildflowers dotted across the turf!
            float fh = hash12(floor(lp) + vec2(3.1, 7.7));
            if (fh > 0.965 && depthFromTop < 3.0) {
                col = fh > 0.982 ? vec3(1.00, 0.86, 0.42) : vec3(1.00, 0.64, 0.76);
            }
        } else {
            // Stratified floating basalt/earth cliffs with crevice AO & cyan underside crystal glow!
            vec3 rSun = vec3(0.60, 0.42, 0.38);
            vec3 rShd = vec3(0.16, 0.14, 0.28);
            vec3 rCol = mix(rShd, rSun, sunFace * 0.78) * strata * mix(0.48, 1.0, underAO);
            // Overhanging grass-lip contact AO right under the meadow turf!
            if (depthFromTop < 8.5) rCol *= 0.68;
            // Glowing ancient cyan levitation crystal bounce on the lower spire!
            rCol += vec3(0.24, 0.88, 0.96) * exp(-length(pix - underCrystalPos) / 14.0) * 0.65;
            col = rCol;
        }
        // Glowing embedded cyan levitation crystal cluster at the bottom tip of the floating island!
        vec2 ucd = pix - underCrystalPos;
        if ((abs(ucd.x) <= 2.4 && abs(ucd.y) <= 4.2 && abs(ucd.x) + abs(ucd.y) * 0.5 < 3.2) ||
            (abs(ucd.x - 3.5) <= 1.4 && abs(ucd.y - 2.0) <= 2.8)) {
            float cPulse = 0.85 + 0.15 * sin(iTime * 2.2);
            col = (abs(ucd.x) < 1.0) ? vec3(0.88, 1.24, 1.28) * cPulse : vec3(0.28, 0.92, 1.02) * cPulse;
        }
    }

    // --- GIANT ANCIENT GHIBLI TREE (TWISTED TRUNK & SMOOTHLY LIT PAINTERLY FOLIAGE!) ---
    vec2 trp = lp - vec2(-22.0, 5.0);
    if (abs(trp.x) < 16.0 && trp.y >= -2.0 && trp.y <= 26.0) {
        float trunkCurve = sin(trp.y * 0.14) * 2.5;
        float trunkW = mix(7.8, 3.6, clamp(trp.y / 24.0, 0.0, 1.0));
        bool mainTrunk = (abs(trp.x - trunkCurve) <= trunkW && trp.y <= 24.0);
        bool branchR = (trp.y >= 13.0 && trp.y <= 21.0 && abs((trp.x - trunkCurve) - (trp.y - 13.0) * 1.1) < 2.0);
        if (mainTrunk || branchR) {
            float barkAO = smoothstep(24.0, 15.0, trp.y);
            bool leftSun = (trp.x - trunkCurve) < -trunkW * 0.22;
            col = (leftSun ? vec3(0.46, 0.28, 0.24) : vec3(0.18, 0.12, 0.18)) * mix(0.55, 1.0, barkAO);
        }
    }
    float canopy = giantTreeCanopy(lp, iTime);
    if (canopy > 0.06) {
        vec2 toSun = normalize(sunPos - pix);
        float cTowardSun = giantTreeCanopy(lp + toSun * 4.0, iTime);
        float sunRim = clamp((canopy - cTowardSun) * 2.6, 0.0, 1.0);
        float leafTex = vnoise(lp * 0.36);
        // Smooth organic directional sunlight across the entire billowing crown (zero vertical seam!)
        vec2 crownRel = (lp - vec2(-22.0, 29.0)) / vec2(32.0, 22.0);
        float sunDot = clamp(dot(normalize(crownRel + vec2(0.001)), normalize(vec2(-0.82, 0.55))) * 0.5 + 0.5, 0.0, 1.0);
        float litVal = clamp(sunDot * 0.72 + leafTex * 0.36 + (1.0 - canopy) * 0.22, 0.0, 1.0);
        vec3 fCol = litVal > 0.74 ? vec3(0.56, 0.84, 0.38)
                  : litVal > 0.50 ? vec3(0.28, 0.62, 0.34)
                  : litVal > 0.28 ? vec3(0.16, 0.44, 0.32)
                                  : vec3(0.10, 0.26, 0.26);
        if (sunRim > 0.24 && sunDot > 0.38) fCol = mix(fCol, vec3(0.98, 0.90, 0.44), clamp(sunRim * 0.85, 0.0, 0.85));
        if (canopy > 0.14 || stipple2(pix) < (canopy - 0.06) * 12.0) col = fCol;
    }

    // --- ANCIENT MOSSY STONE ARCHWAY & LEVITATING CYAN CRYSTAL SHRINE (RIGHT-CENTER) ---
    vec2 arp = lp - vec2(26.0, 4.5);
    if (abs(arp.x) <= 12.0 && arp.y >= 0.0 && arp.y <= 20.0) {
        bool colL = (arp.x >= -9.5 && arp.x <= -6.5 && arp.y <= 14.5);
        bool colR = (arp.x >=  6.5 && arp.x <=  9.5 && arp.y <= 14.5);
        float archDist = length(arp - vec2(0.0, 11.5));
        bool archTop = (arp.y >= 11.5 && archDist >= 6.4 && archDist <= 9.6);
        if (colL || colR || archTop) {
            bool sunEdge = (arp.x < -8.0 || (arp.x > 6.5 && arp.x < 7.8) || (archTop && arp.x < 0.0 && archDist > 8.2));
            float moss = vnoise(arp * 0.45);
            vec3 stCol = sunEdge ? vec3(0.90, 0.76, 0.60) : vec3(0.42, 0.38, 0.52);
            if (moss > 0.68 && arp.y > 6.0) stCol = mix(stCol, vec3(0.24, 0.56, 0.34), 0.75);
            stCol += vec3(0.28, 0.92, 1.00) * exp(-length(pix - crystalPos) / 11.5) * 0.52;
            col = stCol;
        }
    }
    vec2 cyd = pix - crystalPos;
    if (abs(cyd.x) <= 2.6 && abs(cyd.y) <= 4.8 && (abs(cyd.x) * 1.7 + abs(cyd.y)) <= 4.8) {
        float cPulse = 0.88 + 0.12 * sin(iTime * 2.6);
        col = (cyd.x < 0.0) ? vec3(0.88, 1.28, 1.32) * cPulse : vec3(0.24, 0.88, 1.02) * cPulse;
    }

    // --- COZY SKY-WATCHER COTTAGE WITH WARM WINDOW & CURLING SMOKE (FAR RIGHT OF ISLAND) ---
    vec2 ctd = lp - vec2(45.0, 3.0);
    if (abs(ctd.x) <= 8.0 && ctd.y >= 0.0 && ctd.y <= 22.0) {
        bool cWall = (ctd.y <= 5.5 && abs(ctd.x) <= 5.5);
        bool cRoof = (ctd.y > 5.0 && ctd.y <= 10.0 && abs(ctd.x) <= (7.2 - (ctd.y - 5.0) * 1.45));
        if (cWall) {
            col = (ctd.x < 0.0) ? vec3(0.82, 0.72, 0.62) : vec3(0.46, 0.40, 0.50);
            if (ctd.y >= 2.0 && ctd.y <= 4.0 && (abs(ctd.x + 2.2) <= 1.1 || abs(ctd.x - 2.2) <= 1.1)) {
                col = vec3(1.32, 0.96, 0.44);
            }
        }
        if (cRoof) col = (ctd.x < 0.0) ? vec3(0.84, 0.34, 0.30) : vec3(0.48, 0.18, 0.24);
        if (abs(ctd.x - 3.0) < 0.9 && ctd.y >= 7.5 && ctd.y <= 11.5) col = vec3(0.36, 0.28, 0.36);
        if (ctd.y > 11.5 && ctd.y < 22.0) {
            float sy = ctd.y - 11.5;
            float sx = 3.0 + sy * 0.35 + sin(sy * 0.5 - iTime * 1.2) * 1.2;
            if (abs(ctd.x - sx) < 1.1 && hash12(vec2(floor(sy - iTime * 2.4), 4.1)) > 0.42) {
                col = mix(col, vec3(1.00, 0.90, 0.80), (1.0 - sy / 11.0) * 0.52);
            }
        }
    }

    // =========================================================================
    // 5) MID & FOREGROUND GOLDEN-LIT CLOUD SEA, SKY-BIRDS & CRYSTAL HALOS!
    // =========================================================================
    // Soft luminous halos around both levitating cyan crystals & cottage windows
    col += vec3(0.24, 0.90, 1.04) * exp(-length(pix - crystalPos) / 9.5) * 0.38;
    col += vec3(0.22, 0.84, 0.98) * exp(-length(pix - underCrystalPos) / 8.5) * 0.32;
    col += vec3(1.00, 0.68, 0.22) * exp(-length(pix - cottageWinPos) / 8.0) * 0.22;

    // Mid Billowing Cumulus Cloud Sea (lush round golden domes sweeping below the island!)
    float csMid = cloudSeaHeight(pix.x, grid.y * 0.11, 24.0, 0.013, 0.075, 8.4, iTime);
    if (pix.y < csMid) {
        float dTop = csMid - pix.y;
        float puffShad = vnoise(vec2(pix.x * 0.065 - iTime * 0.08, pix.y * 0.09));
        float sunBoost = exp(-abs(pix.x - sunPos.x) / 145.0);
        vec3 topC = mix(vec3(0.96, 0.72, 0.58), vec3(1.12, 0.94, 0.62), sunBoost);
        vec3 midC = mix(vec3(0.64, 0.40, 0.54), vec3(0.90, 0.58, 0.50), sunBoost * 0.7);
        vec3 botC = vec3(0.30, 0.20, 0.42);
        col = dTop < 3.2 ? topC : (dTop < 11.0 + puffShad * 9.0 ? midC : botC);
    }

    // Foreground Cumulus Cloud Sea (closest deep twilight lavender billows framing the bottom!)
    float csFore = cloudSeaHeight(pix.x, grid.y * 0.02, 22.0, 0.016, 0.13, 15.2, iTime);
    if (pix.y < csFore) {
        float dTop = csFore - pix.y;
        float puffShad = vnoise(vec2(pix.x * 0.075 - iTime * 0.14, pix.y * 0.10));
        float sunBoost = exp(-abs(pix.x - sunPos.x) / 150.0);
        vec3 topC = mix(vec3(0.88, 0.62, 0.56), vec3(1.06, 0.86, 0.58), sunBoost);
        vec3 midC = vec3(0.48, 0.30, 0.48);
        vec3 botC = vec3(0.20, 0.14, 0.34);
        col = dTop < 2.8 ? topC : (dTop < 10.0 + puffShad * 8.0 ? midC : botC);
    }

    // Flock of 5 Graceful White Sky-Birds gliding through the golden sunset air!
    for (int b = 0; b < 5; ++b) {
        float fb = float(b);
        vec2 bPos = floor(vec2(mod(iTime * (6.2 + fb * 0.4) + fb * 18.0 + grid.x * 0.28, grid.x + 40.0) - 20.0,
                               grid.y * (0.56 + sin(fb * 1.9) * 0.04) + sin(iTime * 1.1 + fb * 1.7) * 2.5));
        vec2 bd = pix - bPos;
        bool flapUp = mod(floor(iTime * 3.0 + fb * 1.3), 2.0) < 0.5;
        float wy = flapUp ? abs(bd.x) * 0.5 : -abs(bd.x) * 0.35;
        if (abs(bd.x) <= 2.5 && abs(bd.y - floor(wy + 0.5)) < 0.6) {
            col = vec3(1.04, 0.96, 0.86);
        }
    }

    // Drifting golden sunlit sky-spores / dandelion motes floating across the breeze!
    for (int sp = 0; sp < 14; ++sp) {
        float fsp = float(sp);
        vec2 sd = hash22(vec2(fsp * 9.7, fsp * 17.3));
        vec2 mPos = floor(vec2(mod(sd.x * grid.x + iTime * (4.0 + sd.y * 3.0), grid.x),
                               grid.y * (0.28 + sd.y * 0.52) + sin(iTime * 1.2 + fsp * 2.4) * 5.0));
        if (length(pix - mPos) < 0.7) {
            col = max(col, vec3(1.12, 0.98, 0.62) * (0.6 + 0.4 * sin(iTime * 2.2 + fsp * 3.0)));
        }
    }

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
