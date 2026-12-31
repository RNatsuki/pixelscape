// Jesús Caminando sobre el Agua — Tormenta en el Mar de Galilea (Pixel-Art Diorama)
// Fourth-watch stormy night seascape over the Sea of Galilee:
// - Heavy layered cumulonimbus storm clouds with rare forked lightning illuminating far hills
// - Subtle serene golden break in the clouds above Jesus + slanted wind-driven rain (per-column phase)
// - Rolling perspective stormy sea swells with white/cyan crest foam & raindrop splashes
// - Detailed wooden Galilean boat pitching in the waves with warm flickering bow lantern,
//   wind-whipped sail, disciples leaning out & Peter stepping onto the water
// - Jesus walking calmly on the illuminated glassy patch of water with halo, wind-blown robe & extended hand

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

// Heavy puffy storm cumulonimbus cloud
float stormCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 42.0 || p.y < -8.0 || p.y > 20.0) return 0.0;
    float baseCut = smoothstep(-6.0, -2.0, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-22.0, -1.0)) * vec2(0.82, 1.18)) - 8.0);
    d = min(d, length((p - vec2( -9.0,  4.0)) * vec2(0.85, 1.05)) - 11.2);
    d = min(d, length((p - vec2(  6.0,  5.0)) * vec2(0.84, 1.04)) - 12.0);
    d = min(d, length((p - vec2( 20.0,  0.5)) * vec2(0.82, 1.16)) - 8.6);
    d = min(d, length((p - vec2( 29.0, -2.2)) * vec2(0.88, 1.24)) - 5.6);
    d += (vnoise(p * 0.28 + center * 0.04) - 0.5) * 1.9;
    return clamp(-d / 6.4, 0.0, 1.0) * baseCut;
}

// Distant forked lightning bolt
float lightningBolt(vec2 pix, float baseX, float topY, float botY, float seed) {
    if (pix.y < botY || pix.y > topY) return 0.0;
    float k = (topY - pix.y) / max(1.0, topY - botY);
    float zig = sin(k * 15.0 + seed * 11.0) * 5.5 + sin(k * 33.0 + seed * 21.0) * 2.4;
    float bx = baseX + zig * smoothstep(0.0, 0.18, k);
    float d = abs(pix.x - bx);
    if (k > 0.30 && k < 0.76) {
        float bk = (k - 0.30) / 0.46;
        float brX = baseX + sin(0.30 * 15.0 + seed * 11.0) * 5.5 - bk * 10.5 + sin(bk * 14.0) * 1.8;
        d = min(d, abs(pix.x - brX) * 1.2);
    }
    return smoothstep(1.35, 0.2, d);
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

    float seaY = floor(grid.y * 0.40);
    vec2 jesusPos = floor(vec2(grid.x * 0.35, seaY - 16.0));
    vec2 boatPos  = floor(vec2(grid.x * 0.69, seaY - 14.0));
    vec2 skyBreak = floor(vec2(grid.x * 0.35 - mx * 2.0, grid.y * 0.78));

    // Rare alternating lightning flashes in far storm banks
    float lCycleL = mod(iTime, 9.5);
    float flashL = exp(-abs(lCycleL - 1.8) * 14.0) + 0.55 * exp(-abs(lCycleL - 2.02) * 18.0);
    float lCycleR = mod(iTime + 4.7, 11.2);
    float flashR = exp(-abs(lCycleR - 2.6) * 15.0);

    vec3 col = vec3(0.0);

    // 1) Stormy Night Sky Over Galilee + Lightning & Serene Golden Break Above Jesus
    if (pix.y >= seaY) {
        float gy = clamp((pix.y - seaY) / max(1.0, grid.y - seaY), 0.0, 1.0);
        vec3 skyRaw = mix(vec3(0.11, 0.16, 0.28), vec3(0.06, 0.09, 0.20), smoothstep(0.0, 0.45, gy));
        skyRaw = mix(skyRaw, vec3(0.03, 0.045, 0.11), smoothstep(0.42, 1.00, gy));
        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        // Subtle serene golden-blue break in the storm clouds above Jesus + faint peeking moon
        float bDist = length((pix - skyBreak) * vec2(0.72, 1.05));
        col += vec3(0.68, 0.62, 0.46) * exp(-bDist / 48.0) * 0.34;
        float md = length(pix - (skyBreak + vec2(-6.0, 2.0)));
        if (md < 9.5) col = mix(col, vec3(0.92, 0.88, 0.76), smoothstep(9.5, 7.5, md) * 0.55);

        // Forked distant lightning bolts
        if (flashL > 0.02) {
            float bolt = lightningBolt(pix, grid.x * 0.12, grid.y * 0.80, seaY + 4.0, floor(iTime / 9.5));
            col += vec3(0.84, 0.88, 1.30) * bolt * flashL * 0.92;
            col += vec3(0.36, 0.44, 0.84) * exp(-length(pix - vec2(grid.x * 0.12, grid.y * 0.72)) / 60.0) * flashL * 0.42;
        }
        if (flashR > 0.02) {
            float boltR = lightningBolt(pix, grid.x * 0.88, grid.y * 0.78, seaY + 6.0, floor((iTime + 4.7) / 11.2) + 3.0);
            col += vec3(0.82, 0.86, 1.26) * boltR * flashR * 0.78;
            col += vec3(0.34, 0.42, 0.80) * exp(-length(pix - vec2(grid.x * 0.88, grid.y * 0.72)) / 56.0) * flashR * 0.36;
        }

        // Continuous towering thunderhead deck along upper sky parting gently above Jesus
        float deckEdge = grid.y * 0.74 - 8.0 * sin(uv.x * 7.5 + iTime * 0.12) + (vnoise(vec2(pix.x * 0.04 - iTime * 0.06, 2.1)) - 0.5) * 18.0;
        float breakOpen = exp(-pow((uv.x - 0.35) / 0.11, 2.0)) * 22.0;
        if (pix.y > deckEdge + breakOpen) {
            float dk = smoothstep(deckEdge + breakOpen, deckEdge + breakOpen + 20.0, pix.y);
            vec3 dCol = mix(vec3(0.08, 0.11, 0.22), vec3(0.03, 0.04, 0.09), dk);
            if (pix.x < grid.x * 0.35) dCol += vec3(0.28, 0.34, 0.62) * flashL * 0.40;
            if (pix.x > grid.x * 0.65) dCol += vec3(0.26, 0.32, 0.58) * flashR * 0.34;
            col = dCol;
        }

        // Heavy parallax storm clouds lit underneath by lightning & Jesus' soft golden aura
        float wrapW = grid.x + 190.0;
        vec2 c1 = vec2(mod(grid.x * 0.12 + iTime * 2.2, wrapW) - 95.0, grid.y * 0.78);
        vec2 c2 = vec2(mod(grid.x * 0.64 + iTime * 1.9, wrapW) - 95.0, grid.y * 0.76);
        vec2 c3 = vec2(mod(grid.x * 0.88 + iTime * 2.5, wrapW) - 95.0, grid.y * 0.72);
        vec2 c4 = vec2(mod(grid.x * 0.42 + iTime * 1.7, wrapW) - 95.0, grid.y * 0.84);
        float cl = max(max(stormCloud(pix, c1, 1.75), stormCloud(pix, c2, 1.65)),
                       max(stormCloud(pix, c3, 1.50), stormCloud(pix, c4, 1.45)));
        if (cl > 0.08) {
            float litJ = smoothstep(130.0, 20.0, length(pix - skyBreak));
            vec3 cDark = vec3(0.035, 0.045, 0.095);
            vec3 cMid  = vec3(0.09, 0.12, 0.22);
            vec3 cRim  = mix(vec3(0.18, 0.24, 0.38), vec3(0.54, 0.48, 0.38), litJ * 0.65);
            vec3 cCol = cl > 0.56 ? cDark : (cl > 0.26 ? cMid : cRim);
            if (pix.x < grid.x * 0.35) cCol += vec3(0.32, 0.38, 0.68) * flashL * 0.42;
            if (pix.x > grid.x * 0.65) cCol += vec3(0.30, 0.36, 0.65) * flashR * 0.36;
            if (cl > 0.16 || stipple2(pix) < (cl - 0.08) * 12.0) col = cCol;
        }

        // Faint distant Galilee shoreline ridges silhouetted against lightning + tiny town lights
        float farH = seaY + 7.0 + 6.0 * sin((pix.x + mx * 4.0) * 0.025 + 0.5) + 3.0 * sin(pix.x * 0.07);
        if (pix.y < farH) {
            col = vec3(0.03, 0.045, 0.09) + vec3(0.06, 0.08, 0.16) * (flashL + flashR) * 0.5;
            if (pix.y < seaY + 3.0 && mod(floor(pix.x), 14.0) == 2.0 && hash12(floor(pix)) > 0.72) {
                col = vec3(1.12, 0.74, 0.28);
            }
        }
    } else {
        // 2) Professional Moody Storm-Tossed Sea of Galilee (Perspective Rolling Swells + Calm Zone)
        float wy = (seaY - pix.y) / max(1.0, seaY);
        float row = floor(pix.y);
        // Perspective depth mapping so foreground swells are broader & distant swells compress cleanly
        float perspY = 1.0 / (wy + 0.14);
        float jWaterDist = length((pix - jesusPos) * vec2(0.55, 1.55));
        float calm = exp(-pow(jWaterDist / 28.0, 2.0));

        // Layered horizontal rolling ocean swells advancing toward the viewer in perspective
        float wavePhase = perspY * 2.4 + sin(pix.x * 0.032 + iTime * 0.45) * 1.3 + (vnoise(vec2(pix.x * 0.04, perspY * 0.25)) - 0.5) * 1.6 - iTime * 3.0;
        float swell = (sin(wavePhase) * 0.68 + sin(wavePhase * 2.0 + pix.x * 0.045) * 0.32) * (1.0 - calm * 0.92);

        // Deep moody midnight-indigo & slate-teal ocean base
        vec3 seaDeep   = mix(vec3(0.045, 0.095, 0.18), vec3(0.022, 0.048, 0.105), wy);
        vec3 seaCrest  = mix(vec3(0.085, 0.165, 0.27), vec3(0.055, 0.115, 0.20), wy);
        vec3 seaTrough = vec3(0.016, 0.032, 0.075);

        vec3 seaCol = mix(seaDeep, seaCrest, smoothstep(-0.15, 0.55, swell));
        seaCol = mix(seaCol, seaTrough, smoothstep(0.0, -0.70, swell) * 0.75);

        // Subtle, sparse seafoam only along the highest horizontal wave-crest lips
        float foamMask = smoothstep(0.74, 0.96, swell) * (0.45 + 0.55 * vnoise(vec2(pix.x * 0.16, row * 0.5 + iTime)));
        seaCol = mix(seaCol, vec3(0.24, 0.38, 0.50), foamMask * 0.48);
        if (foamMask > 0.76) seaCol = mix(seaCol, vec3(0.46, 0.58, 0.70), 0.36);

        // Soft distant horizon storm mist blending sky into dark ocean
        seaCol = mix(seaCol, vec3(0.09, 0.13, 0.23), exp(-(seaY - pix.y) / 6.0) * 0.45);

        // Subtle lightning sheen across wave crests
        seaCol += vec3(0.18, 0.25, 0.48) * (flashL + flashR) * 0.35 * smoothstep(0.1, 0.8, swell);

        // Calm golden mirror reflection beneath Jesus
        float jRef = exp(-abs(pix.x - jesusPos.x) / (11.0 + wy * 12.0)) * smoothstep(26.0, 0.0, abs(pix.y - jesusPos.y));
        seaCol = mix(seaCol, vec3(0.84, 0.74, 0.48), jRef * 0.50);

        // Concentric calm golden ripples radiating softly around Jesus' feet
        if (jWaterDist < 24.0) {
            float jWave = sin(jWaterDist * 1.15 - iTime * 2.2) * exp(-jWaterDist / 16.0);
            if (jWave > 0.38) seaCol += vec3(0.52, 0.46, 0.30);
        }

        // Warm amber oil-lantern reflection dancing softly on the dark swell below the fishing boat
        float bRef = exp(-length((pix - (boatPos + vec2(-6.0, -4.0))) * vec2(0.7, 1.4)) / 18.0);
        seaCol += vec3(0.88, 0.48, 0.16) * bRef * (0.28 + 0.24 * smoothstep(-0.2, 0.6, swell));

        col = seaCol;
    }

    // 3) Detailed Wooden Galilean Fishing Boat Pitching in the Storm Waves
    float bBob = sin(iTime * 2.4) * 1.6;
    float bPitch = sin(iTime * 2.4 + 0.6) * 0.11;
    vec2 bCenter = floor(boatPos + vec2(0.0, bBob));
    vec2 bp = pix - bCenter;
    // Rotate boat coordinates slightly for pitching motion
    vec2 rbp = vec2(bp.x - bp.y * bPitch, bp.y + bp.x * bPitch);

    // Spray/foam splashing against the boat's bow
    if (length((bp - vec2(-16.0, 0.5)) * vec2(0.7, 1.5)) < 4.5 && sin(iTime * 7.0 + pix.x) > 0.1) {
        col = mix(col, vec3(0.88, 0.94, 0.98), 0.72);
    }

    // Curved cedar hull (prow, stern, dark keel, sunlit rail)
    if (abs(rbp.x) <= 16.5 && rbp.y >= -3.5 && rbp.y <= 3.5) {
        float keel = (rbp.x * rbp.x) * 0.015;
        float topEdge = 2.6 + pow(abs(rbp.x) / 16.5, 2.2) * 1.8;
        if (rbp.y >= -3.5 + keel && rbp.y <= topEdge) {
            col = rbp.y > topEdge - 1.2 ? vec3(0.42, 0.25, 0.15) : vec3(0.18, 0.10, 0.08);
            if (mod(floor(rbp.y), 2.0) == 0.0 && rbp.y < topEdge - 1.4) col *= 0.82;
        }
    }
    // Mast + wind-whipped billowing sail
    if (abs(rbp.x - 1.0) <= 0.8 && rbp.y >= 2.0 && rbp.y <= 22.0) col = vec3(0.24, 0.14, 0.09);
    if (rbp.y >= 7.0 && rbp.y <= 21.0) {
        float sBillow = sin((rbp.y - 7.0) / 14.0 * PI) * (3.2 + sin(iTime * 5.2) * 0.7);
        float maxSX = 1.5 + (21.5 - rbp.y) * 0.65 + sBillow;
        if (rbp.x >= 1.4 && rbp.x <= maxSX) {
            col = rbp.x > maxSX - 1.8 ? vec3(0.68, 0.64, 0.60) : vec3(0.38, 0.36, 0.42);
        }
    }

    // Silhouettes of frightened disciples leaning over the left gunwale toward Jesus
    for (int d = 0; d < 5; ++d) {
        float fd = float(d);
        vec2 dp = rbp - vec2(-11.0 + fd * 4.4, 3.0);
        if (abs(dp.x) <= 1.3 && dp.y >= 0.0 && dp.y <= 5.2) col = vec3(0.12, 0.10, 0.16);
        if (length(dp - vec2(-0.3, 6.4)) <= 1.3) col = vec3(0.46, 0.34, 0.28);
    }

    // Warm flickering bow oil lantern illuminating the disciples & boat prow
    vec2 lanP = bCenter + vec2(-14.5, 4.5);
    float lFlk = 0.85 + 0.15 * sin(iTime * 8.1);
    float lD = length(pix - lanP);
    if (lD < 1.3) col = vec3(1.36, 0.96, 0.36) * lFlk;
    col += vec3(1.18, 0.64, 0.20) * exp(-lD / 14.0) * 0.46 * lFlk;

    // 4) Peter Stepping Onto the Water Halfway Between the Boat and Jesus
    vec2 peterBase = floor(vec2(grid.x * 0.51, seaY - 15.0));
    vec2 pp = pix - peterBase;
    float pBob = sin(iTime * 2.0) * 0.4;
    if (abs(pp.x) <= 2.2 && pp.y >= 0.0 && pp.y <= 11.5 + pBob) col = vec3(0.28, 0.20, 0.18);
    if (length(pp - vec2(-0.2, 13.0 + pBob)) <= 1.8) col = vec3(0.68, 0.50, 0.38);
    // Outstretched hand reaching toward Jesus
    if (sdSegment(pix, peterBase + vec2(-1.6, 9.5), peterBase + vec2(-5.5, 11.5)) <= 0.85) {
        col = vec3(0.68, 0.50, 0.38);
    }

    // 5) Jesus Walking Peacefully on the Storm Water (Left-Center Focal Point!)
    vec2 jp = pix - jesusPos;
    float jHover = sin(iTime * 1.5) * 0.35;
    vec2 jHaloC = jesusPos + vec2(0.0, 20.5 + jHover);
    float jHd = length(pix - jHaloC);
    // Soft radiant golden-white aura illuminating the storm mist & robes
    col += vec3(1.26, 1.10, 0.68) * exp(-length((pix - (jesusPos + vec2(0.0, 11.0))) * vec2(0.85, 0.65)) / 24.0) * 0.34;
    if (jHd >= 4.2 && jHd <= 5.4) col += vec3(1.34, 1.18, 0.68) * 0.58;

    // Wind-blown white & crimson robes
    float windHem = sin(iTime * 4.5 + jp.y * 0.35) * (1.0 - clamp(jp.y / 18.0, 0.0, 1.0)) * 1.4;
    if (jp.y >= 0.0 && jp.y <= 17.5 && abs(jp.x - windHem * 0.6) <= mix(4.4, 2.8, jp.y / 17.5)) {
        col = (jp.x < -0.5 && jp.y > 4.0 && jp.y < 16.0) ? vec3(0.62, 0.16, 0.18) : vec3(1.06, 1.02, 0.92);
    }
    if (length(jp - vec2(0.0, 20.0 + jHover)) <= 2.4) col = vec3(0.84, 0.64, 0.48);
    if (jp.y >= 18.5 && jp.y <= 22.5 && abs(jp.x) <= 2.8 && length(jp - vec2(0.0, 20.0 + jHover)) > 1.6) {
        col = vec3(0.24, 0.14, 0.09);
    }
    // Extended hand reaching calmly toward Peter
    if (sdSegment(pix, jesusPos + vec2(2.0, 14.5), jesusPos + vec2(7.5, 16.5)) <= 1.0) {
        col = vec3(1.06, 1.02, 0.92);
    }

    // 6) Slanted Wind-Driven Storm Rain Falling From Beneath the Cloud Deck
    float colHash = hash11(pix.x * 1.37 + 9.1);
    float rainT = pix.y + iTime * (42.0 + colHash * 14.0) + pix.x * 0.42 + colHash * 90.0;
    if (pix.y < grid.y * 0.78 && mod(floor(rainT), 24.0) < 3.0 && hash12(vec2(pix.x, floor(rainT / 24.0))) > 0.74) {
        col = mix(col, vec3(0.58, 0.68, 0.86), 0.34);
    }

    // Subtle soft raindrop ripples on water (never bright white confetti!)
    if (pix.y < seaY - 4.0) {
        float spH = hash12(floor(vec2(pix.x * 0.5, pix.y * 0.5)) + floor(iTime * 7.0));
        if (spH > 0.997) col = mix(col, vec3(0.32, 0.46, 0.62), 0.45);
    }

    float vig = 1.0 - smoothstep(0.46, 0.98, length((uv - 0.5) * vec2(1.04, 0.92)));
    col *= 0.84 + 0.16 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
