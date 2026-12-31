// Isla Volcánica en Erupción Nocturna — Dramatic Pixel-Art Volcanic Ocean Diorama
// Active stratovolcano erupting under a starry tropical night sky: sculpted billowing ash plume
// backlit from below in molten crimson & volcanic lightning, parabolic glowing lava bombs,
// 3 incandescent magma rivers pouring into the sea with illuminated steam clouds, drifting embers,
// crisp 16-bit perspective ocean reflecting fire & pale crescent moon, left palm islet, brave
// tall-sail explorer ship lit orange by the eruption & a soaring fire-phoenix easter egg!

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(13.1, 7.9); a *= 0.48; }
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

// Sculpted billowing volcanic ash plume rising & drifting leftward from crater!
float ashPlumeDensity(vec2 pix, vec2 craterPos, float time) {
    vec2 p = pix - craterPos;
    if (p.y < -4.0 || p.y > 140.0 || p.x < -190.0 || p.x > 85.0) return 0.0;
    float d = 1e5;
    // Rising central eruption column expanding into a towering anvil plume drifting left!
    for (int i = 0; i < 7; ++i) {
        float fi = float(i);
        float rise = fract(time * 0.055 + fi / 7.0);
        vec2 c = vec2(-rise * rise * 78.0 + sin(fi * 2.3 + time * 0.4) * 5.0,
                      rise * 82.0 + 4.0);
        float r = 10.0 + rise * 22.0;
        d = min(d, length((p - c) * vec2(0.85, 1.05)) - r);
    }
    // Persistent broad anvil ash canopy drifting across upper sky
    d = min(d, length((p - vec2(-35.0, 56.0)) * vec2(0.55, 1.15)) - 26.0);
    d = min(d, length((p - vec2(-88.0, 68.0)) * vec2(0.52, 1.20)) - 24.0);
    d = min(d, length((p - vec2( 22.0, 50.0)) * vec2(0.68, 1.12)) - 20.0);
    d += (fbm3(p * 0.09 + vec2(time * 0.12, -time * 0.25)) - 0.5) * 14.0;
    return clamp(-d / 11.0, 0.0, 1.0);
}

// Jagged stratovolcano silhouette height (with sunken glowing caldera notch at peak!)
float volcanoHeight(float dx) {
    float adx = abs(dx);
    float cone = 96.0 * exp(-pow(adx / 68.0, 1.55)) + 26.0 * exp(-pow((dx + 52.0) / 34.0, 2.0));
    // Sculpted jagged volcanic caldera depression right at summit!
    float caldera = 13.0 * exp(-pow(adx / 11.5, 2.0));
    float crags = (vnoise(vec2(dx * 0.14, 4.3)) - 0.5) * 7.5 + (vnoise(vec2(dx * 0.38, 1.7)) - 0.5) * 2.6;
    return max(0.0, cone - caldera + crags * smoothstep(10.0, 24.0, adx));
}

// Tropical palm silhouette helper for the left foreground islet!
bool hitPalm(vec2 pix, vec2 base, float height, float bend, float time) {
    vec2 d = pix - base;
    if (d.y < -2.0 || d.y > height + 16.0 || abs(d.x) > 26.0) return false;
    float sway = sin(time * 1.1 + base.x * 0.1) * 1.4;
    if (d.y >= 0.0 && d.y <= height) {
        float t = d.y / height;
        float tx = bend * t * t + sway * t * t;
        if (abs(d.x - tx) <= mix(2.0, 1.0, t)) return true;
    }
    vec2 crown = vec2(bend + sway, height);
    vec2 cd = d - crown;
    if (length(cd) < 2.2) return true;
    float angles[6] = float[6](-2.7, -2.0, -1.2, -0.3, 0.45, 1.25);
    float lens[6]   = float[6](14.0, 16.0, 15.0, 17.0, 15.0, 13.0);
    for (int i = 0; i < 6; ++i) {
        float a = angles[i] + sin(time * 1.4 + float(i)) * 0.05;
        vec2 dir = normalize(vec2(cos(a), sin(a) * 0.72 + 0.3));
        float al = dot(cd, dir);
        if (al > 0.0 && al < lens[i]) {
            float ft = al / lens[i];
            vec2 pt = dir * al + vec2(0.0, -ft * ft * 8.0);
            vec2 pv = cd - pt;
            if (length(pv) < mix(1.4, 0.5, ft) + (pv.y < 0.0 ? 1.5 * (1.0 - ft * 0.5) : 0.0)) return true;
        }
    }
    return false;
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
    float seaY = floor(grid.y * 0.33);

    // Volcano & Crater coordinates (right-center)
    vec2 volcBase = floor(vec2(grid.x * 0.67 + mouse.x * 4.0, seaY));
    vec2 craterPos = vec2(volcBase.x, seaY + 83.0);
    float lavaPulse = 0.86 + 0.14 * sin(iTime * 2.8 + sin(iTime * 1.3));

    // Waxing crescent moon high on the far upper-left (tinted faintly warm amber by volcanic haze!)
    vec2 moonPos = floor(vec2(grid.x * 0.14 - mouse.x * 2.0, grid.y * 0.84 - mouse.y * 1.5));

    // Periodic Volcanic Lightning ("Dirty Thunderstorm") flashing inside the ash plume every ~8s!
    float vPer = 8.0;
    float vT = fract((iTime + 3.9) / vPer);
    float vId = floor((iTime + 3.9) / vPer);
    float vFlash = exp(-pow((vT - 0.04) / 0.025, 2.0)) * 1.0
                 + exp(-pow((vT - 0.10) / 0.040, 2.0)) * 0.55;
    vec2 vBoltCenter = craterPos + vec2(-22.0 + (hash11(vId * 13.7) - 0.5) * 44.0, 46.0);

    // Brave Explorer Brigantine Ship sailing cautiously in the left-center bay!
    vec2 shipPos = floor(vec2(grid.x * 0.25 + sin(iTime * 0.22) * 14.0, seaY - 9.0 + sin(iTime * 1.3) * 0.8));

    // Lava-meets-sea entry points along the volcano shore!
    vec2 steamShore1 = vec2(volcBase.x - 42.0, seaY + 2.0);
    vec2 steamShore2 = vec2(volcBase.x + 28.0, seaY + 2.0);

    vec3 col = vec3(0.0);

    // =========================================================================
    // 1) VOLCANIC NIGHT SKY, CRESCENT MOON, ASH PLUME, VOLCANIC LIGHTNING & BOMBS
    // =========================================================================
    if (pix.y >= seaY) {
        float gy = clamp((pix.y - seaY) / max(1.0, grid.y - seaY), 0.0, 1.0);
        // Deep volcanic indigo-charcoal night sky warming into fiery smoky crimson near the volcano!
        vec3 skyRaw = mix(vec3(0.052, 0.045, 0.115), vec3(0.012, 0.014, 0.045), smoothstep(0.0, 0.85, gy));
        float craterGlowDist = length((pix - craterPos) * vec2(0.85, 1.05));
        skyRaw += vec3(0.62, 0.16, 0.06) * exp(-craterGlowDist / 85.0) * 0.52 * lavaPulse;
        skyRaw += vec3(0.95, 0.36, 0.08) * exp(-craterGlowDist / 34.0) * 0.45 * lavaPulse;

        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        float ashHere = ashPlumeDensity(pix, craterPos, iTime);

        // Crisp twinkling stars in clear sky away from the volcanic ash plume
        float hs = hash12(pix + vec2(31.7, 17.3));
        if (hs > 0.987 && ashHere < 0.10 && length(pix - moonPos) > 12.0) {
            float n = (hs - 0.987) / 0.013;
            float tw = 0.65 + 0.35 * sin(iTime * (0.6 + n) + hs * 90.0);
            col = max(col, vec3(0.94, 0.92, 0.98) * (0.45 + 0.55 * n) * tw);
        }

        // Amber-tinted Crescent Moon (upper-left)
        vec2 md = pix - moonPos;
        float mr = length(md);
        col += vec3(0.28, 0.24, 0.34) * exp(-mr / 24.0) * 0.28;
        if (mr <= 10.5 && length(md - vec2(4.0, 2.2)) >= 8.5 && ashHere < 0.25) {
            col = (md.y < -4.0) ? vec3(0.92, 0.72, 0.52) : vec3(1.06, 0.94, 0.74);
        }

        // --- TOWERING SCULPTED PIXEL-ART VOLCANIC ASH PLUME (BACKLIT IN MOLTEN ORANGE!) ---
        if (ashHere > 0.06) {
            vec2 toCrater = normalize(craterPos - pix);
            float ashToward = ashPlumeDensity(pix + toCrater * 4.5, craterPos, iTime);
            float fireEdge = clamp((ashHere - ashToward) * 2.8, 0.0, 1.0);
            float cProx = exp(-length((pix - craterPos) * vec2(0.75, 0.95)) / 78.0) * lavaPulse;

            // Deep 3-tone charcoal volcanic ash with strong AO core!
            vec3 ashDark = vec3(0.025, 0.022, 0.036);
            vec3 ashMid  = vec3(0.062, 0.050, 0.072);
            vec3 ashRim  = vec3(0.145, 0.095, 0.110);
            vec3 aCol = ashHere > 0.60 ? ashDark : (ashHere > 0.26 ? ashMid : ashRim);

            // Blazing molten orange-crimson underlighting reflecting up from the open magma caldera!
            aCol += mix(vec3(0.85, 0.22, 0.06), vec3(1.22, 0.64, 0.16), fireEdge) * cProx * (0.42 + 0.95 * fireEdge);

            // Periodic volcanic lightning ("Dirty Thunderstorm") lighting the ash plume in electric violet-gold!
            float vDist = length(pix - vBoltCenter);
            aCol += vec3(0.72, 0.52, 1.08) * vFlash * exp(-vDist / 48.0) * (0.45 + 0.65 * (1.0 - ashHere));

            if (ashHere > 0.14 || stipple2(pix) < (ashHere - 0.06) * 12.0) {
                col = aCol;
            }
        }

        // Crisp Jagged Volcanic Lightning Bolt crackling inside the upper ash cloud!
        if (vFlash > 0.12 && abs(pix.x - vBoltCenter.x) < 28.0 && pix.y > craterPos.y + 12.0 && pix.y < craterPos.y + 72.0) {
            float vy = (pix.y - craterPos.y) / 60.0;
            float vzig = mix(hash11(floor(vy * 14.0) + vId * 9.3), hash11(floor(vy * 14.0) + 1.0 + vId * 9.3), fract(vy * 14.0));
            float vbx = vBoltCenter.x + (vzig - 0.5) * 18.0;
            float vbd = abs(pix.x - vbx);
            if (vbd < 1.1) col = vec3(1.30, 1.18, 1.38);
            else col += vec3(0.68, 0.48, 1.05) * exp(-vbd / 3.8) * vFlash * 0.65;
        }

        // Arcing Parabolic Glowing Lava Bombs ejected continuously from the volcanic caldera!
        for (int lb = 0; lb < 6; ++lb) {
            float flb = float(lb);
            float lp = fract(iTime * (0.28 + hash11(flb * 5.3) * 0.14) + flb * 0.17);
            float dirX = (mod(flb, 2.0) < 0.5 ? -1.0 : 1.0) * (12.0 + hash11(flb * 9.1) * 32.0);
            float peakH = 18.0 + hash11(flb * 3.7) * 26.0;
            vec2 bPos = floor(craterPos + vec2(dirX * lp, 4.0 + peakH * 4.0 * lp * (1.0 - lp) - lp * lp * 28.0));
            // Glowing magma bomb head + tiny ember trail
            float bd = length(pix - bPos);
            if (bd < 1.2) col = vec3(1.45, 1.12, 0.48);
            else if (bd < 4.5) col += vec3(1.10, 0.42, 0.08) * exp(-bd / 2.2) * 0.48;
            vec2 bTrail = floor(craterPos + vec2(dirX * max(0.0, lp - 0.04), 4.0 + peakH * 4.0 * max(0.0, lp - 0.04) * (1.0 - max(0.0, lp - 0.04)) - max(0.0, lp - 0.04) * max(0.0, lp - 0.04) * 28.0));
            if (length(pix - bTrail) < 0.85) col = max(col, vec3(1.05, 0.48, 0.14));
        }

        // EASTER EGG: Silhouetted Fire-Phoenix / Pterodactyl soaring past the volcanic plume (every ~26s)!
        float phCyc = fract((iTime + 11.0) / 26.0);
        if (phCyc < 0.36) {
            float php = phCyc / 0.36;
            vec2 phPos = floor(vec2(grid.x * (0.94 - php * 0.72), grid.y * (0.76 + sin(php * PI * 2.0) * 0.04)));
            vec2 phd = pix - phPos;
            bool wingUp = mod(floor(iTime * 3.2), 2.0) < 0.5;
            float wy = wingUp ? abs(phd.x) * 0.55 : -abs(phd.x) * 0.38;
            bool body = (abs(phd.x) <= 2.2 && abs(phd.y) <= 0.8);
            bool wings = (abs(phd.x) > 1.5 && abs(phd.x) <= 6.2 && abs(phd.y - floor(wy + 0.5)) < 0.85);
            if (body || wings) col = vec3(0.08, 0.03, 0.04) + vec3(0.95, 0.42, 0.10) * (phd.y < 0.2 ? 0.75 : 0.25);
            // Trailing golden ember sparks off the phoenix tail!
            if (phd.x > 2.0 && phd.x < 12.0 && abs(phd.y - sin(phd.x * 0.5) * 0.8) < 0.7 && hash12(pix + floor(iTime * 6.0)) > 0.55) {
                col = max(col, vec3(1.20, 0.65, 0.18) * (1.0 - phd.x / 12.0));
            }
        }
    } else {
        // =====================================================================
        // 2) CRISP 16-BIT PERSPECTIVE OCEAN REFLECTING BLAZING LAVA & MOONLIGHT!
        // =====================================================================
        float depth = (seaY - pix.y) / max(1.0, seaY);
        col = mix(vec3(0.045, 0.038, 0.095), vec3(0.010, 0.012, 0.036), pow(depth, 0.85));

        float pz = 1.0 / (depth + 0.11);
        float swell = fbm3(vec2(pix.x * (0.018 + (1.0 - depth) * 0.018) - iTime * 0.04, pz * 1.15 + iTime * 0.16));
        col *= (1.0 - smoothstep(0.46, 0.16, swell) * 0.26);

        float rowScaleX = mix(0.24, 0.075, depth);
        float rowDrift = (mod(pix.y, 2.0) < 0.5 ? 1.0 : -0.7) * iTime * (0.30 + depth * 0.35);
        float dashNoise = vnoise(vec2(pix.x * rowScaleX + rowDrift, pix.y * 0.92 + sin(pix.x * 0.04 + iTime * 0.3) * 0.6));
        float rowBeat = sin(pix.y * mix(2.2, 0.78, depth) + iTime * 1.1 + swell * 4.5);
        float dashMask = smoothstep(0.60, 0.78, dashNoise) * smoothstep(0.30, 0.82, rowBeat);
        float waveCrest = clamp(dashMask * 0.85 + smoothstep(0.68, 0.90, swell) * 0.22, 0.0, 1.0);
        col += vec3(0.045, 0.052, 0.105) * waveCrest * (0.45 + 0.55 * (1.0 - depth * 0.30));

        float rowShift = (vnoise(vec2(pix.y * 0.48, iTime * 0.58)) - 0.5) * (6.0 + depth * 22.0)
                       + (swell - 0.5) * (5.0 + depth * 14.0);
        float rowWidthVar = 0.65 + 0.70 * vnoise(vec2(pix.y * 0.55 + 7.1, iTime * 0.65));
        float horizSpark = smoothstep(0.28, 0.74, dashNoise * 0.62 + (0.5 + 0.5 * rowBeat) * 0.55);

        // Pale amber-silver moonlight column on the far left ocean
        float mXDist = abs(pix.x - moonPos.x + rowShift * 0.5);
        float mColW = (6.5 + depth * 16.0) * rowWidthVar;
        float mEnv = exp(-pow(mXDist / max(3.0, mColW), 2.0));
        col += vec3(0.75, 0.68, 0.62) * mEnv * (0.18 + 0.68 * horizSpark) * 0.42;

        // BLAZING FIERY VOLCANIC LAVA REFLECTIONS dancing across the dark ocean waves!
        float vXDist = abs(pix.x - volcBase.x + rowShift * 0.85);
        float vSpread = (36.0 + depth * 64.0) * (0.82 + 0.36 * rowWidthVar);
        float lavaRefl = exp(-pow(vXDist / vSpread, 2.0)) * lavaPulse;
        col += vec3(0.68, 0.14, 0.04) * lavaRefl * 0.36;
        col += vec3(1.08, 0.44, 0.10) * lavaRefl * horizSpark * 0.68;

        // Intense hot orange-gold water reflection directly below both lava-meets-sea entry points!
        float s1Refl = exp(-pow((pix.x - steamShore1.x + rowShift * 0.35) / (10.0 + depth * 14.0), 2.0)) * exp(-depth * 2.2);
        float s2Refl = exp(-pow((pix.x - steamShore2.x + rowShift * 0.35) / (9.0 + depth * 12.0), 2.0)) * exp(-depth * 2.4);
        col += vec3(1.22, 0.64, 0.16) * (s1Refl + s2Refl) * (0.30 + 0.82 * horizSpark) * 0.82 * lavaPulse;

        // Occasional electric-violet reflection flash when volcanic lightning strikes inside the plume!
        col += vec3(0.45, 0.34, 0.82) * vFlash * exp(-vXDist / 90.0) * horizSpark * 0.35;
    }

    // =========================================================================
    // 3) BRAVE EXPLORER BRIGANTINE SHIP (DRAWN ACROSS HORIZON — ZERO CLIPPING!)
    // =========================================================================
    vec2 sd = pix - shipPos;
    if (abs(sd.x) < 20.0 && sd.y > -6.0 && sd.y < 22.0) {
        if (sd.y >= -3.5 && sd.y < -1.0 && abs(sd.x) <= 9.5) col *= 0.46; // hull water-contact shadow
        // Dark timber galleon hull with glowing volcano-facing right rim & warm cabin portholes!
        if (sd.y >= -1.0 && sd.y <= 2.2 && abs(sd.x) <= (8.5 + sd.y * 0.8)) {
            col = vec3(0.03, 0.025, 0.05) + vec3(0.65, 0.24, 0.06) * smoothstep(-4.0, 8.0, sd.x) * 0.65;
            if (sd.y >= 0.4 && sd.y <= 1.4 && (abs(sd.x + 3.5) < 0.8 || abs(sd.x + 0.5) < 0.8 || abs(sd.x - 2.5) < 0.8)) {
                col = vec3(1.25, 0.88, 0.34); // warm cabin portholes!
            }
        }
        // Twin tall masts + red crow's nest pennant
        bool m1 = (abs(sd.x + 2.5) < 0.6 && sd.y >= 2.0 && sd.y <= 16.5);
        bool m2 = (abs(sd.x - 3.0) < 0.6 && sd.y >= 2.0 && sd.y <= 13.5);
        if (m1 || m2) col = vec3(0.08, 0.06, 0.09);
        float fwav = sin(iTime * 4.2 + sd.x * 0.7) * 0.5;
        if (sd.x >= -2.5 && sd.x <= 1.2 && abs(sd.y - (16.0 + fwav)) < 0.65) col = vec3(0.95, 0.28, 0.20);
        // Billowing square sails catching BLAZING fiery orange firelight on the volcano-facing right side!
        bool sail1 = (sd.y >= 4.0 && sd.y <= 14.5 && sd.x >= -6.2 && sd.x <= 0.8 && abs(sd.x + 2.5) <= (3.8 - abs(sd.y - 9.2) * 0.14));
        bool sail2 = (sd.y >= 3.8 && sd.y <= 11.8 && sd.x >= 0.2 && sd.x <= 6.2 && abs(sd.x - 3.0) <= (3.2 - abs(sd.y - 7.8) * 0.12));
        if (sail1 || sail2) {
            float rightFire = smoothstep(-5.5, 5.5, sd.x);
            col = mix(vec3(0.28, 0.28, 0.42), vec3(0.98, 0.48, 0.20), rightFire * 0.85 * lavaPulse);
            if ((sail1 && sd.x > -0.2) || (sail2 && sd.x > 5.0)) col += vec3(0.45, 0.22, 0.06) * lavaPulse;
        }
    }

    // =========================================================================
    // 4) STRATOVOLCANO ISLAND, 3 INCANDESCENT LAVA RIVERS & SHORE STEAM CLOUDS!
    // =========================================================================
    float vdx = pix.x - volcBase.x;
    float vh = volcanoHeight(vdx);
    float vTopY = seaY + vh;
    // Soft dark wet-rock reflection grounding the volcano smoothly in the sea!
    if (vh > 2.0 && pix.y < seaY && pix.y >= seaY - 5.5) {
        col *= mix(1.0, 0.42, smoothstep(seaY - 5.5, seaY, pix.y));
    }
    if (vh > 1.0 && pix.y >= seaY && pix.y < vTopY) {
        float cAO = smoothstep(seaY, seaY + 14.0, pix.y);
        float slopeTex = vnoise(pix * 0.26);
        // Dark volcanic basalt ridges with glowing fiery bounce from the summit caldera!
        vec3 basalt = mix(vec3(0.014, 0.012, 0.026), vec3(0.048, 0.036, 0.058), cAO * (0.5 + 0.5 * slopeTex));
        // Fiery crimson rim along the upper crater lip
        if (pix.y > vTopY - 2.4 && abs(vdx) < 28.0) {
            basalt += vec3(0.95, 0.30, 0.08) * exp(-abs(vdx) / 18.0) * lavaPulse;
        }
        // Subtle cool moonlight edge on the far-left volcano flank
        if (vdx < -22.0 && pix.y > vTopY - 2.2) basalt += vec3(0.14, 0.16, 0.28);

        // --- 3 GLOWING WINDING LAVA RIVERS SNAKING DOWN THE VOLCANO SLOPES! ---
        float yFromCrater = max(0.0, (craterPos.y + 4.0) - pix.y);
        // River 1: Main fiery stream flowing down the left slope all the way to the sea!
        float r1X = -4.0 - yFromCrater * 0.46 + sin(yFromCrater * 0.16) * 4.5 + (vnoise(vec2(yFromCrater * 0.12, 1.3)) - 0.5) * 4.0;
        float dR1 = abs(vdx - r1X);
        // River 2: Central branching magma fissure cooling smoothly into dark crust partway down!
        float r2X = 3.0 + sin(yFromCrater * 0.22 + 1.5) * 4.0 - yFromCrater * 0.08;
        float r2Fade = smoothstep(58.0, 38.0, yFromCrater);
        float dR2 = mix(99.0, abs(vdx - r2X), step(0.01, r2Fade));
        // River 3: Right fiery cascade reaching the right shoreline!
        float r3X = 6.0 + yFromCrater * 0.28 + cos(yFromCrater * 0.15) * 3.8;
        float dR3 = abs(vdx - r3X);

        float dR2Eff = (r2Fade > 0.01) ? (dR2 + (1.0 - r2Fade) * 4.5) : 99.0;
        float minLavaD = min(dR1, min(dR2Eff, dR3));
        float flowShift = vnoise(vec2(pix.x * 0.35, pix.y * 0.35 + iTime * 1.4));
        // Warm molten GI spill illuminating dark basalt rock immediately beside the lava channels!
        basalt += vec3(0.95, 0.26, 0.05) * exp(-minLavaD / 7.5) * 0.65 * lavaPulse;

        if (minLavaD < 1.35 + flowShift * 0.8) {
            basalt = mix(vec3(1.18, 0.42, 0.08), vec3(1.55, 1.24, 0.42), smoothstep(1.8, 0.2, minLavaD) * (0.65 + 0.35 * flowShift)) * lavaPulse;
        } else if (minLavaD < 2.8) {
            basalt = mix(basalt, vec3(0.88, 0.18, 0.05), 0.72 * lavaPulse);
        }
        col = basalt;
    }

    // Delicate 1-pixel glowing shoreline surf along the volcano coast (zero boxy squares!)
    if (vh > 2.0 && abs(pix.y - seaY) < 0.75) {
        float vLap = smoothstep(0.45, 0.90, 0.5 + 0.5 * sin(pix.x * 0.20 - iTime * 1.2 + vnoise(vec2(pix.x * 0.15, 2.1)) * 4.0));
        vec3 sCol = vec3(0.28, 0.32, 0.46) + vec3(0.85, 0.34, 0.08) * (exp(-abs(pix.x - steamShore1.x) / 14.0) + exp(-abs(pix.x - steamShore2.x) / 12.0));
        col = mix(col, sCol, vLap * 0.62);
    }

    // Billowing Orange-Lit Steam Clouds rising where both Lava Rivers plunge into the Ocean!
    for (int st = 0; st < 2; ++st) {
        vec2 sBase = (st == 0) ? steamShore1 : steamShore2;
        for (int p = 0; p < 3; ++p) {
            float fp = float(p);
            float sp = fract(iTime * 0.22 + fp * 0.33 + float(st) * 0.5);
            vec2 spC = sBase + vec2(-sp * 10.0 + sin(fp * 2.5 + iTime) * 2.5, 2.0 + sp * 18.0);
            float sr = 3.2 + sp * 5.2;
            float sd2 = length(pix - spC);
            if (sd2 < sr && stipple2(pix) < (1.0 - sp) * 0.95) {
                vec3 stC = mix(vec3(0.32, 0.24, 0.34), vec3(1.10, 0.54, 0.18), smoothstep(sr, 0.0, sd2) * (1.0 - sp * 0.5));
                col = mix(col, stC, (1.0 - sp) * 0.72);
            }
        }
    }

    // =========================================================================
    // 5) LEFT TROPICAL ISLET WITH FIRE-LIT PALM SILHOUETTES & DRIFTING EMBERS!
    // =========================================================================
    if (uv.x < 0.18) {
        float islH = 14.0 * smoothstep(0.17, 0.02, uv.x) + vnoise(vec2(pix.x * 0.22, 6.1)) * 3.0;
        if (pix.y >= seaY && pix.y < seaY + islH) {
            bool rightEdge = (pix.y > seaY + islH - 2.0);
            col = rightEdge ? vec3(0.32, 0.12, 0.08) * lavaPulse : vec3(0.015, 0.014, 0.032);
        }
    }
    vec2 p1Base = floor(vec2(grid.x * 0.06, seaY + 10.0));
    vec2 p2Base = floor(vec2(grid.x * 0.115, seaY + 7.0));
    if (hitPalm(pix, p1Base, 24.0, 5.5, iTime) || hitPalm(pix, p2Base, 19.0, 7.0, iTime + 1.4)) {
        // Dramatic molten orange rim-light on right volcano-facing edges of the palm silhouettes!
        bool pRightRim = !(hitPalm(pix + vec2(1.4, 0.0), p1Base, 24.0, 5.5, iTime)
                        || hitPalm(pix + vec2(1.4, 0.0), p2Base, 19.0, 7.0, iTime + 1.4));
        col = pRightRim ? vec3(0.68, 0.26, 0.09) * lavaPulse : vec3(0.018, 0.014, 0.034);
    }

    // 22 Glowing Volcanic Embers & Sparks drifting lazily across the dark tropical night sky!
    for (int em = 0; em < 22; ++em) {
        float fem = float(em);
        vec2 sd = hash22(vec2(fem * 11.3, fem * 23.7));
        float ep = fract(iTime * (0.045 + sd.x * 0.035) + sd.y);
        vec2 ePos = floor(vec2(
            mod(craterPos.x - ep * (80.0 + sd.x * 160.0) + (sd.y - 0.5) * 90.0 + sin(iTime * 1.4 + fem * 2.1) * 6.0, grid.x),
            craterPos.y - 12.0 + ep * (grid.y * 0.65) + cos(iTime * 1.1 + fem * 1.7) * 5.0
        ));
        if (length(pix - ePos) < 0.72) {
            float eTw = 0.55 + 0.45 * sin(iTime * 4.5 + fem * 5.1);
            col = max(col, mix(vec3(1.18, 0.36, 0.08), vec3(1.38, 0.94, 0.34), sd.x) * eTw * (1.0 - ep * 0.7));
        }
    }

    // Blazing crater caldera radiant bloom (balanced & rich!)
    float cDist = length(pix - (craterPos + vec2(0.0, 3.0)));
    col += vec3(1.25, 0.56, 0.14) * exp(-cDist / 16.0) * 0.55 * lavaPulse;
    col += vec3(0.85, 0.22, 0.06) * exp(-cDist / 44.0) * 0.28 * lavaPulse;

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
