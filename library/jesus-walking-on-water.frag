// Jesús Caminando sobre el Agua — Tormenta en el Mar de Galilea (Pixel-Art Diorama)
// Fourth-watch stormy night seascape over the Sea of Galilee:
// - Heavy layered cumulonimbus storm clouds with forked lightning illuminating far hills
// - Serene golden-blue cloud break above Jesus with moon, peeking stars & gentle rays
// - 16-bit Bayer-dithered rolling stormy sea swells with 1px seafoam crests & mist
// - Detailed Galilean fishing boat pitching in the waves with rigging, straining oars,
//   wind-whipped sail, flickering bow lantern, cargo net & frightened disciples
// - Peter stepping onto the waves with splash ripples & Jesus walking calmly on the
//   illuminated glassy patch of water with flowing robes, halo glow & extended hand

const float PI = 3.14159265359;

// ============================================================================
// 1. Noise, Dithering, Tone Mapping & SDF Primitives
// ============================================================================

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

float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; ++i) {
        val += amp * vnoise(p);
        p = rot * p * 2.03 + vec2(13.1, 29.7);
        amp *= 0.5;
    }
    return val;
}

float bayer4(vec2 p) {
    int m[16] = int[16](
        0,  8,  2, 10,
        12, 4, 14,  6,
        3, 11,  1,  9,
        15, 7, 13,  5
    );
    int ix = int(mod(p.x, 4.0));
    int iy = int(mod(p.y, 4.0));
    return (float(m[iy * 4 + ix]) + 0.5) / 16.0;
}

float stipple2(vec2 p) {
    int m[4] = int[4](0, 2, 3, 1);
    return (float(m[int(mod(p.y, 2.0)) * 2 + int(mod(p.x, 2.0))]) + 0.5) / 4.0;
}

vec3 acesSoft(vec3 x) {
    return (x * (2.20 * x + 0.04)) / (x * (2.10 * x + 0.62) + 0.14);
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
    return length(pa - ba * h);
}

float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdEllipse(vec2 p, vec2 r) {
    return length(p / max(r, vec2(0.001))) - 1.0;
}

// ============================================================================
// 2. Storm Cloud, Forked Lightning & Distant Galilee Shoreline
// ============================================================================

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
    if (k > 0.52 && k < 0.88) {
        float bk2 = (k - 0.52) / 0.36;
        float brX2 = baseX + sin(0.52 * 15.0 + seed * 11.0) * 5.5 + bk2 * 8.0 - sin(bk2 * 12.0) * 1.4;
        d = min(d, abs(pix.x - brX2) * 1.3);
    }
    return smoothstep(1.35, 0.2, d);
}

vec3 renderStormSkyAndShore(
    vec2 pix,
    vec2 grid,
    vec2 uv,
    float seaY,
    vec2 skyBreak,
    float mx,
    float flashL,
    float flashR
) {
    float gy = clamp((pix.y - seaY) / max(1.0, grid.y - seaY), 0.0, 1.0);
    vec3 skyRaw = mix(vec3(0.11, 0.16, 0.28), vec3(0.06, 0.09, 0.20), smoothstep(0.0, 0.45, gy));
    skyRaw = mix(skyRaw, vec3(0.03, 0.045, 0.11), smoothstep(0.42, 1.00, gy));
    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Subtle serene golden-blue break in the storm clouds above Jesus + peeking moon & stars
    float bDist = length((pix - skyBreak) * vec2(0.72, 1.05));
    col += vec3(0.68, 0.62, 0.46) * exp(-bDist / 48.0) * 0.34;
    float md = length(pix - (skyBreak + vec2(-6.0, 2.0)));
    if (md < 9.5) {
        col = mix(col, vec3(0.94, 0.90, 0.78), smoothstep(9.5, 7.5, md) * 0.58);
    }
    if (md >= 12.0 && md <= 13.8) {
        col += vec3(0.32, 0.36, 0.48) * 0.25;
    }

    // Gentle heavenly light rays fanning down through the cloud break toward Jesus
    if (pix.y < skyBreak.y + 4.0) {
        vec2 rayD = pix - skyBreak;
        float rAng = atan(rayD.x, max(1.0, -rayD.y));
        float rFan = pow(max(0.0, cos(rAng * 6.0 + sin(iTime * 0.25) * 0.2)), 6.0);
        float rMask = exp(-abs(rAng) * 2.1) * exp(-length(rayD) / 110.0);
        col += vec3(0.92, 0.84, 0.56) * rFan * rMask * 0.14;
    }

    // Faint stars peeking inside the small serene break around the moon
    if (bDist < 42.0) {
        vec2 stCell = floor(pix * 0.28);
        float sr = hash12(stCell + vec2(4.1, 13.7));
        if (sr > 0.985 && length(fract(pix * 0.28) - 0.5) < 0.25) {
            float tw = 0.55 + 0.45 * sin(iTime * 2.4 + sr * 38.0);
            col += vec3(0.96, 0.94, 0.82) * tw * (1.0 - bDist / 42.0) * 0.55;
        }
    }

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
    float deckEdge = grid.y * 0.74 - 8.0 * sin(uv.x * 7.5 + iTime * 0.12)
                   + (vnoise(vec2(pix.x * 0.04 - iTime * 0.06, 2.1)) - 0.5) * 18.0;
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

    // Storm-petrels fighting the wind high beneath the thunderheads
    for (int b = 0; b < 4; ++b) {
        float fb = float(b);
        float bx = mod(iTime * (8.5 + fb * 1.4) + fb * 68.0, grid.x + 40.0) - 20.0;
        float by = seaY + 32.0 + fb * 11.0 + sin(iTime * 3.1 + fb * 1.9) * 3.5;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 7.5 + fb * 2.3) > 0.0 ? 0.65 : -0.35;
        if (abs(bp.x) <= 2.2 && abs(bp.y - abs(bp.x) * fl) < 0.68) {
            col = vec3(0.16, 0.20, 0.32);
        }
    }

    // Faint distant Galilee shoreline ridges silhouetted against lightning + town lights
    float farH = seaY + 7.5 + 6.0 * sin((pix.x + mx * 4.0) * 0.025 + 0.5) + 3.0 * sin(pix.x * 0.07);
    if (pix.y < farH) {
        col = vec3(0.03, 0.045, 0.09) + vec3(0.06, 0.08, 0.16) * (flashL + flashR) * 0.5;
        if (pix.y < seaY + 3.5 && mod(floor(pix.x), 14.0) == 2.0 && hash12(floor(pix)) > 0.70) {
            col = vec3(1.12, 0.74, 0.28);
        }
    }

    // Distant harbor beacon tower on the far-left headland glowing faintly through the storm
    vec2 bcnPos = floor(vec2(grid.x * 0.055, seaY + 2.0));
    vec2 bcp = pix - bcnPos;
    if (abs(bcp.x) <= 1.6 && bcp.y >= 0.0 && bcp.y <= 7.0) {
        col = vec3(0.06, 0.07, 0.12);
    }
    float bcnFlk = 0.80 + 0.20 * sin(iTime * 6.5);
    col += vec3(1.18, 0.68, 0.24) * exp(-length(bcp - vec2(0.0, 7.5)) / 7.0) * 0.24 * bcnFlk;
    if (length(bcp - vec2(0.0, 7.5)) < 1.1) col = vec3(1.30, 0.94, 0.40) * bcnFlk;

    // Distant Capernaum / Tiberias stone quay & tiny harbor boats on the far-left shore
    if (pix.x < grid.x * 0.14 && abs(pix.y - (seaY + 1.0)) < 0.9) {
        col = vec3(0.08, 0.10, 0.16);
    }
    for (int hb = 0; hb < 2; ++hb) {
        vec2 hbp = pix - floor(vec2(grid.x * (0.09 + float(hb) * 0.03), seaY + 1.5));
        if (abs(hbp.x) <= 2.2 && hbp.y >= 0.0 && hbp.y <= 1.2) col = vec3(0.05, 0.06, 0.10);
        if (abs(hbp.x) < 0.5 && hbp.y > 1.2 && hbp.y <= 4.2) col = vec3(0.05, 0.06, 0.10);
    }

    // Small distant Galilean fishing village cluster on the left-mid hills
    for (int vh = 0; vh < 4; ++vh) {
        float fvh = float(vh);
        vec2 vhp = pix - floor(vec2(grid.x * (0.20 + fvh * 0.022), seaY + 2.0));
        if (abs(vhp.x) <= 2.2 && vhp.y >= 0.0 && vhp.y <= 3.0) {
            col = vec3(0.05, 0.06, 0.11);
            if (abs(vhp.x) < 0.7 && abs(vhp.y - 1.5) < 0.7) col = vec3(1.06, 0.70, 0.24);
        }
    }

    // High altitude wind-sheared storm cirrus streaks in the upper-right sky
    for (int cs = 0; cs < 3; ++cs) {
        float fcs = float(cs);
        float cx = mod(fcs * 105.0 + iTime * 3.2, grid.x + 80.0) - 40.0;
        float cy = grid.y * (0.85 + fcs * 0.04);
        vec2 cp = pix - floor(vec2(cx, cy));
        if (sdEllipse(cp, vec2(26.0, 1.6)) < 0.0) {
            col = mix(col, vec3(0.10, 0.14, 0.26), 0.42);
        }
    }

    // Lower scudding storm-cloud wisps racing beneath the main thunderhead deck
    for (int w = 0; w < 4; ++w) {
        float fw = float(w);
        float wx = mod(fw * 95.0 + iTime * (4.8 + fw * 0.7), grid.x + 80.0) - 40.0;
        float wy = seaY + 28.0 + fw * 14.0;
        vec2 wp = pix - floor(vec2(wx, wy));
        if (sdEllipse(wp, vec2(24.0, 3.2)) < 0.0 && stipple2(pix) > 0.35) {
            col = mix(col, vec3(0.07, 0.10, 0.18), 0.55);
        }
    }

    // Distant wind-bent shoreline palms/cypresses on the far-right ridge
    for (int t = 0; t < 3; ++t) {
        float ft = float(t);
        vec2 tp = pix - floor(vec2(grid.x * (0.86 + ft * 0.04), seaY + 2.0));
        if (abs(tp.x - tp.y * 0.18) < 0.7 && tp.y >= 0.0 && tp.y <= 6.5) {
            col = vec3(0.04, 0.06, 0.10);
        }
    }

    // Distant storm-cloud anvil bank & faint sheet-lightning glow on the far right
    vec2 anvilC = floor(vec2(grid.x * 0.88, grid.y * 0.64));
    if (sdEllipse(pix - anvilC, vec2(38.0, 9.0)) < 0.0) {
        vec3 anvC = vec3(0.05, 0.07, 0.14) + vec3(0.22, 0.28, 0.52) * flashR * 0.45;
        col = mix(col, anvC, 0.65);
    }

    // Distant flickering shoreline campfire on the eastern Galilee hills
    vec2 shoreFire = floor(vec2(grid.x * 0.72, seaY + 2.5));
    if (length(pix - shoreFire) < 1.1) {
        col = vec3(1.18, 0.64, 0.20) * (0.80 + 0.20 * sin(iTime * 7.2));
    }

    // Subtle sheet-lightning glow rippling inside the upper-left thunderhead
    float shGlowL = exp(-length((pix - vec2(grid.x * 0.16, grid.y * 0.76)) * vec2(0.5, 1.0)) / 36.0);
    col += vec3(0.32, 0.40, 0.76) * shGlowL * flashL * 0.35;

    // Distant cypress silhouettes along the eastern Galilean shore
    for (int cy = 0; cy < 3; ++cy) {
        float fcy = float(cy);
        vec2 cyp = pix - floor(vec2(grid.x * (0.64 + fcy * 0.03), seaY + 2.5));
        if (cyp.y >= 0.0 && cyp.y <= 5.5 && abs(cyp.x) <= 1.2 * (1.0 - cyp.y / 6.0)) {
            col = vec3(0.04, 0.06, 0.10);
        }
    }

    // Far Golan mountain silhouette dimly visible behind the eastern shore during lightning
    float farGolan = seaY + 12.0 + 5.0 * sin(pix.x * 0.018 + 1.1);
    if (pix.x > grid.x * 0.45 && pix.y >= seaY + 4.0 && pix.y < farGolan) {
        col = mix(col, vec3(0.04, 0.055, 0.105) + vec3(0.05, 0.07, 0.14) * flashR, 0.72);
    }

    return col;
}

// ============================================================================
// 3. 16-Bit Pixel-Art Stormy Sea, Calm Glassy Patch & Foreground Basalt Rocks
// ============================================================================

vec3 renderStormySea(
    vec2 pix,
    vec2 grid,
    float seaY,
    vec2 jesusPos,
    vec2 boatPos,
    float flashL,
    float flashR
) {
    float wy = (seaY - pix.y) / max(1.0, seaY);
    float perspY = 1.0 / (wy + 0.14);
    float jWaterDist = length((pix - jesusPos) * vec2(0.55, 1.55));
    float calm = exp(-pow(jWaterDist / 28.0, 2.0));

    // Discrete pixel-art rolling ocean wave height
    float wavePhase = perspY * 2.4 + sin(pix.x * 0.032 + iTime * 0.45) * 1.3
                    + (vnoise(vec2(pix.x * 0.05, perspY * 0.30)) - 0.5) * 1.4 - iTime * 2.8;
    float swell = (sin(wavePhase) * 0.65 + sin(wavePhase * 2.0 + pix.x * 0.045) * 0.35) * (1.0 - calm * 0.92);

    // Quantize swell + depth using Bayer4 pixel dithering into 4 crisp 16-bit palette bands
    float hVal = clamp(swell * 0.5 + 0.42 - wy * 0.22 + (bayer4(pix) - 0.5) * 0.24, 0.0, 1.0);
    int band = int(floor(hVal * 4.0));
    vec3 seaCol = band == 0 ? vec3(0.018, 0.038, 0.088) :
                 (band == 1 ? vec3(0.038, 0.078, 0.155) :
                 (band == 2 ? vec3(0.068, 0.135, 0.240) : vec3(0.115, 0.215, 0.340)));

    // Crisp 1px pixel-art seafoam lip along the top edge of high wave crests
    float crestNext = (sin(wavePhase + 0.28) * 0.65 + sin((wavePhase + 0.28) * 2.0 + pix.x * 0.045) * 0.35)
                    * (1.0 - calm * 0.92);
    if (swell > 0.68 && crestNext <= 0.68 && stipple2(pix) > 0.30) {
        seaCol = vec3(0.32, 0.48, 0.62);
    }

    // Subtle lightning sheen quantized onto wave crests
    if ((flashL + flashR) > 0.05 && band >= 2) {
        seaCol += vec3(0.18, 0.24, 0.46) * (flashL + flashR) * 0.42;
    }

    // Calm glassy pixel-art mirror reflection beneath Jesus
    float jRef = exp(-abs(pix.x - jesusPos.x) / (10.0 + wy * 10.0)) * smoothstep(26.0, 0.0, abs(pix.y - jesusPos.y));
    if (jRef + (bayer4(pix) - 0.5) * 0.22 > 0.36) {
        seaCol = mix(seaCol, vec3(0.84, 0.74, 0.48), 0.52);
    }

    // Concentric calm golden pixel ripples radiating around Jesus' feet (16-bit dithered)
    if (jWaterDist < 24.0) {
        float jWave = sin(jWaterDist * 1.15 - iTime * 2.2) * exp(-jWaterDist / 15.0);
        if (jWave > 0.46 && stipple2(pix) > 0.35) seaCol += vec3(0.42, 0.36, 0.22);
    }

    // Warm amber oil-lantern reflection dancing in pixel steps below the fishing boat
    float bRef = exp(-length((pix - (boatPos + vec2(-6.0, -4.0))) * vec2(0.7, 1.4)) / 16.0);
    if (bRef + (bayer4(pix) - 0.5) * 0.25 > 0.35) {
        seaCol += vec3(0.82, 0.46, 0.16) * 0.45;
    }

    // Subtle drifting sea-spray mist near the distant horizon
    float mistBand = exp(-abs(pix.y - (seaY - 3.0)) / 5.5);
    float mistN = fbm(vec2(pix.x * 0.04 - iTime * 0.09, pix.y * 0.08));
    seaCol = mix(seaCol, vec3(0.20, 0.28, 0.42), mistBand * smoothstep(0.45, 0.85, mistN) * 0.30);

    // Bobbing wooden flotsam / broken oar spar in a foreground-left wave trough
    vec2 flPos = floor(vec2(grid.x * 0.18 + sin(iTime * 0.9) * 3.0, 22.0 + sin(iTime * 2.2) * 1.5));
    if (sdSegment(pix, flPos + vec2(-4.0, -0.8), flPos + vec2(4.0, 0.8)) < 0.8) {
        seaCol = vec3(0.22, 0.14, 0.10);
    }

    // Wet dark basalt shoreline boulders peeking in the far bottom-right foreground corner
    vec2 rockC = floor(vec2(grid.x * 0.96, 4.0));
    vec2 rp = pix - rockC;
    if (sdEllipse(rp, vec2(18.0, 8.5)) < 0.0 || sdEllipse(rp - vec2(-14.0, -2.0), vec2(9.0, 5.0)) < 0.0) {
        float rn = (vnoise(pix * 0.35) - 0.5) * 0.05;
        vec3 rCol = mix(vec3(0.04, 0.05, 0.08), vec3(0.11, 0.13, 0.18), smoothstep(-6.0, 8.0, rp.y)) + vec3(rn);
        // Crashing white seafoam rim on the left edge of the rock
        if (rp.y > 2.0 && rp.x < -6.0 && sin(iTime * 3.2 + pix.y) > -0.2) {
            rCol = mix(rCol, vec3(0.46, 0.58, 0.72), 0.65);
        }
        seaCol = rCol;
    }

    // Subtle trailing golden calm-water path behind Jesus's footsteps from the left
    if (pix.x < jesusPos.x && pix.x > jesusPos.x - 46.0 && abs(pix.y - jesusPos.y) < 3.5) {
        float trailFade = smoothstep(jesusPos.x - 46.0, jesusPos.x, pix.x);
        if (stipple2(pix) > 0.45) {
            seaCol = mix(seaCol, vec3(0.56, 0.50, 0.34), trailFade * 0.42);
        }
    }

    // Foreground left basalt reef / rocky shoal with crashing spray
    vec2 reefC = floor(vec2(grid.x * 0.04, 10.0));
    vec2 rfp = pix - reefC;
    if (sdEllipse(rfp, vec2(14.0, 6.0)) < 0.0) {
        vec3 rfCol = mix(vec3(0.04, 0.05, 0.09), vec3(0.12, 0.14, 0.20), smoothstep(-4.0, 6.0, rfp.y));
        if (rfp.y > 1.5 && rfp.x > 4.0 && sin(iTime * 3.6 + pix.x) > -0.1) {
            rfCol = mix(rfCol, vec3(0.48, 0.60, 0.74), 0.62);
        }
        seaCol = rfCol;
    }

    // Wind-driven foam streaks skimming across the foreground wave crests
    if (swell > 0.58 && pix.y < seaY * 0.55 && hash12(floor(pix * vec2(0.25, 0.5))) > 0.94) {
        seaCol = mix(seaCol, vec3(0.38, 0.54, 0.68), 0.50);
    }

    // Subtle quantized moonlight shimmer column on the upper calm sea below the cloud break
    float mRef = exp(-abs(pix.x - (jesusPos.x - 6.0)) / (6.0 + wy * 8.0)) * smoothstep(seaY * 0.5, seaY, pix.y);
    if (mRef + (bayer4(pix) - 0.5) * 0.22 > 0.42) {
        seaCol = mix(seaCol, vec3(0.46, 0.52, 0.64), 0.36);
    }

    // Tiny school of silver fish sheltering in the calm glassy water beside Jesus
    for (int sf = 0; sf < 4; ++sf) {
        float fsf = float(sf);
        vec2 sfp = pix - floor(jesusPos + vec2(-12.0 + sin(iTime * 1.6 + fsf * 1.8) * 5.0, -5.0 - fsf * 2.2));
        if (sdEllipse(sfp, vec2(1.8, 0.65)) < 0.0) {
            seaCol = mix(seaCol, vec3(0.58, 0.68, 0.78), 0.58);
        }
    }

    // Secondary submerged basalt shelf near the bottom-right foreground rocks
    vec2 shelfC = floor(vec2(grid.x * 0.85, 3.0));
    if (sdEllipse(pix - shelfC, vec2(11.0, 4.0)) < 0.0) {
        seaCol = mix(vec3(0.03, 0.04, 0.07), vec3(0.09, 0.11, 0.16), smoothstep(-3.0, 4.0, pix.y - shelfC.y));
    }

    // Small dark kelp / seaweed drift streaks floating in the calm left trough
    for (int kw = 0; kw < 3; ++kw) {
        float fkw = float(kw);
        vec2 kPos = floor(vec2(grid.x * (0.24 + fkw * 0.05), 14.0 + fkw * 5.0));
        if (sdSegment(pix, kPos, kPos + vec2(4.0, sin(iTime * 2.0 + fkw) * 1.0)) < 0.6) {
            seaCol = vec3(0.03, 0.08, 0.09);
        }
    }

    return seaCol;
}

// ============================================================================
// 4. Detailed Wooden Galilean Fishing Boat, Rigging, Oars & Disciples
// ============================================================================

vec3 renderFishingBoat(vec2 pix, vec2 boatPos, vec3 col) {
    float bBob = sin(iTime * 2.4) * 1.6;
    float bPitch = sin(iTime * 2.4 + 0.6) * 0.11;
    vec2 bCenter = floor(boatPos + vec2(0.0, bBob));
    vec2 bp = (pix - bCenter) * 0.80;
    vec2 rbp = vec2(bp.x - bp.y * bPitch, bp.y + bp.x * bPitch);

    // Spray/foam splashing against the boat's bow and stern
    if (length((bp - vec2(-19.0, 0.5)) * vec2(0.65, 1.5)) < 5.5 && sin(iTime * 7.0 + pix.x) > 0.05) {
        col = mix(col, vec3(0.84, 0.92, 0.98), 0.70);
    }

    // Rigging stays connecting masthead to bow & stern
    if (sdSegment(rbp, vec2(1.0, 23.0), vec2(-17.0, 4.0)) < 0.55 ||
        sdSegment(rbp, vec2(1.0, 23.0), vec2(17.5, 4.0)) < 0.55) {
        col = vec3(0.28, 0.22, 0.18);
    }

    // Straining wooden oars dipping into the stormy waves with foam splashes
    for (int r = 0; r < 2; ++r) {
        float ox = -7.0 + float(r) * 8.0;
        float rowAng = sin(iTime * 3.4 + float(r) * 0.8) * 1.5;
        vec2 oarTop = vec2(ox, 2.5);
        vec2 oarTip = vec2(ox - 5.5 + rowAng, -6.5);
        if (sdSegment(rbp, oarTop, oarTip) < 0.75) {
            col = vec3(0.36, 0.22, 0.14);
        }
        if (length(rbp - oarTip) < 2.0 && sin(iTime * 6.0 + float(r)) > 0.0) {
            col = mix(col, vec3(0.72, 0.84, 0.94), 0.55);
        }
    }

    // Silhouettes of frightened disciples leaning over the gunwale toward Jesus
    for (int d = 0; d < 6; ++d) {
        float fd = float(d);
        vec2 dp = rbp - vec2(-12.5 + fd * 4.4, 3.2);
        if (abs(dp.x) <= 1.35 && dp.y >= 0.0 && dp.y <= 5.5) {
            vec3 robe = mod(fd, 2.0) < 0.5 ? vec3(0.14, 0.12, 0.20) : vec3(0.22, 0.16, 0.14);
            col = robe;
        }
        if (length(dp - vec2(-0.3, 6.8)) <= 1.35) {
            col = vec3(0.50, 0.36, 0.28);
        }
        // Occasional raised arm pointing or clutching the mast/rail
        if ((d == 0 || d == 3) && sdSegment(dp, vec2(-0.8, 4.5), vec2(-3.2, 6.8)) < 0.65) {
            col = vec3(0.46, 0.34, 0.26);
        }
    }

    // Curved cedar hull (prow, stern, dark keel, sunlit rail & vertical ribs)
    if (abs(rbp.x) <= 19.0 && rbp.y >= -4.0 && rbp.y <= 4.5) {
        float keel = (rbp.x * rbp.x) * 0.012;
        float topEdge = 3.0 + pow(abs(rbp.x) / 19.0, 2.2) * 2.0;
        if (rbp.y >= -4.0 + keel && rbp.y <= topEdge) {
            vec3 wCol = rbp.y > topEdge - 1.2 ? vec3(0.44, 0.26, 0.15) : vec3(0.19, 0.11, 0.08);
            if (mod(floor(rbp.y), 2.0) == 0.0 && rbp.y < topEdge - 1.4) wCol *= 0.82;
            if (mod(floor(rbp.x), 5.0) == 0.0) wCol *= 0.86;
            col = wCol;
        }
    }

    // Trailing steering rudder at the stern
    if (sdSegment(rbp, vec2(17.5, 2.0), vec2(22.5, -5.5)) < 0.85) {
        col = vec3(0.28, 0.16, 0.10);
    }

    // Mast + yardarm + wind-whipped billowing sail
    if (abs(rbp.x - 1.0) <= 0.85 && rbp.y >= 2.0 && rbp.y <= 24.0) {
        col = vec3(0.26, 0.15, 0.09);
    }
    // Wind-whipped red pennant streaming at the masthead
    if (rbp.y >= 22.5 && rbp.y <= 24.5 && rbp.x >= 1.5 && rbp.x <= 7.5) {
        float pWave = sin(rbp.x * 1.1 - iTime * 9.0) * 0.6;
        if (abs(rbp.y - (23.5 + pWave)) < 0.8) col = vec3(0.76, 0.22, 0.20);
    }
    if (rbp.y >= 7.5 && rbp.y <= 23.0) {
        float sBillow = sin((rbp.y - 7.5) / 15.5 * PI) * (3.6 + sin(iTime * 5.2) * 0.7);
        float maxSX = 1.6 + (23.5 - rbp.y) * 0.65 + sBillow;
        if (rbp.x >= 1.4 && rbp.x <= maxSX) {
            vec3 sCol = rbp.x > maxSX - 1.8 ? vec3(0.70, 0.66, 0.62) : vec3(0.40, 0.38, 0.44);
            // Warm bow lantern glow catching the lower-left edge of the sail
            sCol += vec3(0.32, 0.18, 0.06) * exp(-length(rbp - vec2(-8.0, 6.0)) / 14.0);
            col = sCol;
        }
    }

    // Small wooden anchor hanging at the bow + trailing drag-rope at the stern
    vec2 ancP = rbp - vec2(-18.0, 1.5);
    if (sdSegment(ancP, vec2(0.0, 1.5), vec2(0.0, -2.0)) < 0.6 ||
        sdSegment(ancP, vec2(-1.5, -1.2), vec2(1.5, -1.2)) < 0.6) {
        col = vec3(0.24, 0.24, 0.28);
    }
    if (sdSegment(rbp, vec2(18.5, 1.0), vec2(27.0, -2.0 + sin(iTime * 3.5) * 1.2)) < 0.55) {
        col = vec3(0.48, 0.38, 0.24);
    }

    // Short bowsprit spar jutting forward from the prow
    if (sdSegment(rbp, vec2(-17.5, 4.0), vec2(-22.5, 5.5)) < 0.65) {
        col = vec3(0.32, 0.19, 0.11);
    }

    // Small wooden bailer bucket resting by the mast base
    if (abs(rbp.x - 4.0) < 1.3 && rbp.y >= 3.0 && rbp.y <= 5.2) {
        col = vec3(0.34, 0.22, 0.14);
    }

    // Subtle white foam line hugging the boat's wet waterline
    if (abs(rbp.x) <= 17.5 && abs(rbp.y + 3.2 - (rbp.x * rbp.x) * 0.012) < 0.7 && stipple2(pix) > 0.35) {
        col = mix(col, vec3(0.68, 0.80, 0.92), 0.58);
    }

    // Coiled spare net bundle near the bow behind the lantern
    if (sdEllipse(rbp - vec2(-13.5, 4.2), vec2(2.4, 1.4)) < 0.0) {
        col = vec3(0.38, 0.32, 0.22);
    }

    // Coiled rope & cargo basket on the stern deck
    if (length(rbp - vec2(13.0, 4.0)) < 1.8) {
        col = vec3(0.56, 0.44, 0.28);
    }

    // Warm flickering bow oil lantern illuminating the disciples & boat prow
    vec2 lanP = bCenter + vec2(-20.5, 6.2);
    float lFlk = 0.85 + 0.15 * sin(iTime * 8.1);
    float lD = length(pix - lanP);
    if (lD < 1.35) col = vec3(1.36, 0.96, 0.36) * lFlk;
    col += vec3(1.18, 0.64, 0.20) * exp(-lD / 15.0) * 0.48 * lFlk;

    return col;
}

// ============================================================================
// 5. Peter Stepping Onto the Waves & Jesus Walking Peacefully on the Sea
// ============================================================================

vec3 renderPeterAndJesus(vec2 pix, vec2 grid, float seaY, vec2 jesusPos, vec3 col) {
    // 1) Peter Stepping Onto the Water Halfway Between the Boat and Jesus
    vec2 peterBase = floor(vec2(grid.x * 0.51, seaY - 16.0));
    vec2 pp = (pix - peterBase) * 0.80;
    float pBob = sin(iTime * 2.0) * 0.45;

    // Splash / sinking ripple ring around Peter's ankles
    float pRipD = length((pix - peterBase) * vec2(0.55, 1.65));
    if (pRipD < 8.0 && abs(pRipD - (3.6 + sin(iTime * 3.5) * 0.6)) < 0.7 && stipple2(pix) > 0.30) {
        col = mix(col, vec3(0.66, 0.80, 0.90), 0.55);
    }

    // Peter's wind-blown tunic & cloak
    float pWind = sin(iTime * 4.8 + pp.y * 0.4) * (1.0 - clamp(pp.y / 12.0, 0.0, 1.0)) * 0.8;
    if (pp.y >= 0.0 && pp.y <= 12.5 + pBob && abs(pp.x - pWind) <= mix(2.8, 1.9, pp.y / 13.0)) {
        vec3 pCol = pp.x < 0.0 ? vec3(0.42, 0.28, 0.22) : vec3(0.28, 0.20, 0.18);
        // Soft golden light from Jesus illuminating Peter's left side
        pCol += vec3(0.24, 0.18, 0.08) * smoothstep(2.0, -2.0, pp.x);
        col = pCol;
    }
    if (length(pp - vec2(-0.2, 14.0 + pBob)) <= 1.9) {
        col = vec3(0.74, 0.54, 0.40);
    }
    if (length(pp - vec2(0.4, 14.6 + pBob)) <= 1.9 && pp.x > 0.0) {
        col = vec3(0.32, 0.26, 0.24);
    }
    // Outstretched hand reaching toward Jesus
    if (sdSegment(pp, vec2(-1.6, 10.5), vec2(-6.2, 12.5)) <= 0.85) {
        col = vec3(0.72, 0.54, 0.40);
    }

    // 2) Jesus Walking Peacefully on the Storm Water (Left-Center Focal Point)
    vec2 jp = (pix - jesusPos) * 0.80;
    float jHover = sin(iTime * 1.5) * 0.35;
    vec2 jHaloC = jesusPos + vec2(0.0, 26.5 + jHover);

    // Soft radiant golden-white aura illuminating the storm mist & robes
    float jAura = exp(-length((pix - (jesusPos + vec2(0.0, 15.0))) * vec2(0.85, 0.65)) / 30.0);
    col += vec3(1.26, 1.10, 0.68) * jAura * 0.36;
    // Diffuse golden-white head halo glow
    col += vec3(1.32, 1.18, 0.72) * exp(-length(pix - jHaloC) / 7.5) * 0.38;

    // Wind-blown white tunic & flowing crimson mantle
    float windHem = sin(iTime * 4.5 + jp.y * 0.35) * (1.0 - clamp(jp.y / 19.0, 0.0, 1.0)) * 1.4;
    if (jp.y >= 0.0 && jp.y <= 18.5 && abs(jp.x - windHem * 0.6) <= mix(4.8, 2.9, jp.y / 18.5)) {
        vec3 rCol = (jp.x < -0.4 && jp.y > 4.0 && jp.y < 17.0)
            ? vec3(0.66, 0.18, 0.20)
            : vec3(1.08, 1.04, 0.94);
        col = rCol;
    }

    // Head, beard & flowing hair
    if (length(jp - vec2(0.0, 21.0 + jHover)) <= 2.5) {
        col = vec3(0.86, 0.66, 0.50);
    }
    if (jp.y >= 19.5 && jp.y <= 23.5 && abs(jp.x) <= 2.9 && length(jp - vec2(0.0, 21.0 + jHover)) > 1.7) {
        col = vec3(0.24, 0.14, 0.09);
    }

    // Extended hand reaching calmly toward Peter
    if (sdSegment(jp, vec2(2.0, 15.0), vec2(8.0, 17.2)) <= 1.0) {
        col = vec3(1.08, 1.04, 0.94);
    }
    if (length(jp - vec2(8.2, 17.3)) < 1.1) {
        col = vec3(0.86, 0.66, 0.50);
    }

    return col;
}

// ============================================================================
// 6. Slanted Wind-Driven Rain, Sprays & Main Entry
// ============================================================================

vec3 renderRainAndAtmosphere(vec2 pix, vec2 grid, float seaY, vec2 jesusPos, vec3 col) {
    // Slanted wind-driven storm rain falling from beneath the cloud deck
    float colHash = hash11(pix.x * 1.37 + 9.1);
    float rainT = pix.y + iTime * (42.0 + colHash * 14.0) + pix.x * 0.42 + colHash * 90.0;
    if (pix.y < grid.y * 0.78 && mod(floor(rainT), 24.0) < 3.0 && hash12(vec2(pix.x, floor(rainT / 24.0))) > 0.74) {
        col = mix(col, vec3(0.58, 0.68, 0.86), 0.34);
    }

    // Subtle soft raindrop ripples on water
    if (pix.y < seaY - 4.0) {
        float spH = hash12(floor(vec2(pix.x * 0.5, pix.y * 0.5)) + floor(iTime * 7.0));
        if (spH > 0.997) {
            col = mix(col, vec3(0.32, 0.46, 0.62), 0.45);
        }
    }

    // Gentle golden-white mist motes hovering around Jesus in the calm eye of the storm
    for (int m = 0; m < 10; ++m) {
        float fm = float(m);
        float life = mod(iTime * 0.25 + fm * 0.17, 1.0);
        vec2 mp = jesusPos + vec2((hash11(fm * 6.3) - 0.5) * 34.0, 2.0 + life * 26.0);
        if (length(pix - floor(mp)) < 0.72) {
            col += vec3(1.22, 1.10, 0.68) * sin(life * PI) * 0.62;
        }
    }

    return col;
}

vec3 renderForegroundShoalAndSpray(vec2 pix, vec2 grid, float seaY, vec2 jesusPos, vec2 boatPos, vec2 skyBreak, vec3 col) {
    // Weathered broken wooden pier piling jutting from the far-left rocky shoal
    vec2 pilBase = floor(vec2(grid.x * 0.075, 13.0));
    vec2 pp = pix - pilBase;
    if (abs(pp.x) <= 1.4 && pp.y >= 0.0 && pp.y <= 11.0) {
        col = mix(vec3(0.10, 0.07, 0.06), vec3(0.22, 0.15, 0.12), smoothstep(1.4, -1.4, pp.x));
    }
    // Frayed mooring rope whipping in the storm gale from the piling
    vec2 ropeTip = pilBase + vec2(8.0, 7.5 + sin(iTime * 7.5) * 1.4);
    if (sdSegment(pix, pilBase + vec2(1.0, 8.5), ropeTip) < 0.55) {
        col = vec3(0.42, 0.34, 0.24);
    }

    // Bobbing storm-tossed wooden barrel in the left-foreground wave trough
    vec2 barPos = floor(vec2(grid.x * 0.14 + sin(iTime * 1.1) * 2.0, 28.0 + sin(iTime * 2.5 + 1.0) * 1.6));
    vec2 bp = pix - barPos;
    if (abs(bp.x) <= 2.4 && abs(bp.y) <= 2.0) {
        col = abs(bp.x) > 1.4 ? vec3(0.16, 0.16, 0.20) : vec3(0.28, 0.18, 0.12);
    }

    // Wind-blown sea-spray droplets kicking off the boat's pitching bow
    float bBob = sin(iTime * 2.4) * 1.6;
    vec2 bowP = floor(boatPos + vec2(-18.0, bBob + 2.0));
    for (int s = 0; s < 6; ++s) {
        float fs = float(s);
        float life = mod(iTime * 0.85 + fs * 0.18, 1.0);
        vec2 sp = bowP + vec2(-life * 10.0 - fs * 0.8, sin(life * PI) * 5.0 + hash11(fs * 3.1) * 2.0);
        if (length(pix - floor(sp)) < 0.72) {
            col = mix(col, vec3(0.68, 0.80, 0.92), sin(life * PI) * 0.65);
        }
    }

    // Crashing spray droplets off the bottom-left and bottom-right basalt rocks
    for (int r = 0; r < 8; ++r) {
        float fr = float(r);
        float life = mod(iTime * 0.65 + fr * 0.21, 1.0);
        vec2 rOrigin = r < 4 ? vec2(grid.x * 0.06, 14.0) : vec2(grid.x * 0.92, 10.0);
        float dir = r < 4 ? 1.0 : -1.0;
        vec2 rp = rOrigin + vec2(dir * life * 8.0, sin(life * PI) * 6.5);
        if (length(pix - floor(rp)) < 0.72) {
            col = mix(col, vec3(0.58, 0.72, 0.86), sin(life * PI) * 0.58);
        }
    }

    // Subtle serene golden light rings breathing gently around the cloud break moon
    if (pix.y >= seaY) {
        float brD = length((pix - skyBreak) * vec2(0.8, 1.05));
        for (int a = 0; a < 2; ++a) {
            float ph = mod(iTime * 0.14 + float(a) * 0.5, 1.0);
            float ring = exp(-pow((brD - mix(12.0, 44.0, ph)) / 2.0, 2.0));
            col += vec3(0.84, 0.78, 0.56) * ring * sin(ph * PI) * 0.08;
        }
    }

    // Subtle distant shoreline watchtower silhouette on the far-right Galilee hills
    vec2 wtPos = floor(vec2(grid.x * 0.81, seaY + 2.5));
    vec2 wp = pix - wtPos;
    if (abs(wp.x) <= 2.2 && wp.y >= 0.0 && wp.y <= 6.5) {
        col = vec3(0.05, 0.06, 0.11);
        if (abs(wp.x) < 0.8 && abs(wp.y - 3.5) < 0.8) col = vec3(1.04, 0.68, 0.24);
    }

    // Storm-bent coastal reeds clinging to the far-left rocky shoal
    for (int rd = 0; rd < 5; ++rd) {
        float frd = float(rd);
        vec2 rBase = floor(vec2(grid.x * (0.015 + frd * 0.008), 11.0 + mod(frd * 2.0, 4.0)));
        float bend = 3.2 + sin(iTime * 6.5 + frd) * 0.8;
        if (sdSegment(pix, rBase, rBase + vec2(bend, 6.5)) < 0.65) {
            col = vec3(0.08, 0.14, 0.12);
        }
    }

    // Floating wooden net-buoy / cork marker bobbing in the foreground-right wave trough
    vec2 buoyP = floor(vec2(grid.x * 0.58 + sin(iTime * 1.2) * 2.0, 18.0 + sin(iTime * 2.6) * 1.4));
    if (length(pix - buoyP) < 1.8) {
        col = pix.y > buoyP.y ? vec3(0.56, 0.34, 0.18) : vec3(0.28, 0.18, 0.12);
    }

    // Subtle low wind-spray mist skimming across the foreground stormy troughs
    if (pix.y < seaY * 0.45) {
        float spMist = fbm(vec2(pix.x * 0.03 - iTime * 0.22, pix.y * 0.08));
        if (spMist > 0.72) {
            col = mix(col, vec3(0.26, 0.36, 0.50), (spMist - 0.72) * 0.75);
        }
    }

    // Small storm-tossed wooden fishing crate bobbing near the boat's stern
    vec2 crPos = floor(boatPos + vec2(26.0, -5.0 + sin(iTime * 2.6 + 1.5) * 1.2));
    if (sdBox(pix - crPos, vec2(2.2, 1.5)) < 0.0) {
        col = vec3(0.26, 0.16, 0.10);
    }

    // Warm golden reflection of Jesus's halo on the lower storm mist
    float jMist = exp(-length((pix - (jesusPos + vec2(0.0, 20.0))) * vec2(0.5, 1.2)) / 24.0);
    col += vec3(0.92, 0.82, 0.48) * jMist * 0.08;

    // Subtle raindrop splash rings on the glassy calm patch around Jesus
    for (int jr = 0; jr < 4; ++jr) {
        float fjr = float(jr);
        float life = mod(iTime * 0.55 + fjr * 0.27, 1.0);
        vec2 rp = floor(jesusPos + vec2((hash11(fjr * 7.3) - 0.5) * 26.0, -4.0 + hash11(fjr * 4.1) * 6.0));
        float rD = length((pix - rp) * vec2(0.6, 1.5));
        if (abs(rD - life * 3.5) < 0.55) {
            col += vec3(0.64, 0.60, 0.44) * sin(life * PI) * 0.35;
        }
    }

    // Distant storm-lit coastal cliff silhouette on the far-left edge above the horizon
    if (pix.x < 14.0 && pix.y >= seaY && pix.y <= seaY + 12.0 - pix.x * 0.5) {
        col = vec3(0.035, 0.045, 0.085);
    }

    // Subtle rain-streak highlights catching the warm bow lantern glow
    vec2 lanGlowC = boatPos + vec2(-16.5, 6.0);
    if (length(pix - lanGlowC) < 20.0 && mod(floor(pix.y + iTime * 42.0 + pix.x * 0.42), 24.0) < 3.0) {
        col += vec3(0.42, 0.28, 0.12) * 0.25;
    }

    // Gentle dark vignette framing on the lower-left and lower-right sea corners
    if (pix.y < 3.0) {
        col *= 0.85 + 0.15 * (pix.y / 3.0);
    }

    return col;
}

vec3 renderCoastalRocksAndNightDetails(vec2 pix, vec2 grid, float seaY, vec2 jesusPos, vec2 boatPos, float flashL, vec3 col) {
    // Second smaller basalt rock outcrop in the far bottom-left corner
    vec2 lRock = floor(vec2(grid.x * 0.018, 4.0));
    if (sdEllipse(pix - lRock, vec2(10.0, 5.5)) < 0.0) {
        col = mix(vec3(0.04, 0.05, 0.08), vec3(0.11, 0.13, 0.18), smoothstep(-4.0, 5.0, pix.y - lRock.y));
    }

    // Subtle rain-splashes glinting on the wet top of the right foreground basalt boulder
    vec2 rRock = floor(vec2(grid.x * 0.95, 11.5));
    if (length(pix - rRock) < 6.0 && hash12(floor(pix * 0.5) + floor(iTime * 6.0)) > 0.96) {
        col = mix(col, vec3(0.56, 0.68, 0.82), 0.55);
    }

    // Faint golden-amber reflection of Jesus's outstretched hand on the calm water below Peter
    vec2 pRef = floor(vec2(grid.x * 0.44, seaY - 17.5));
    col += vec3(0.76, 0.66, 0.40) * exp(-length((pix - pRef) * vec2(0.45, 1.5)) / 10.0) * 0.12;

    // Distant storm-tossed fishing skiff silhouette near the far-left harbor beacon
    vec2 skPos = floor(vec2(grid.x * 0.16, seaY - 4.0 + sin(iTime * 2.1) * 0.8));
    vec2 skp = pix - skPos;
    if (abs(skp.x) <= 4.0 && skp.y >= 0.0 && skp.y <= 1.6) col = vec3(0.06, 0.07, 0.12);
    if (abs(skp.x) < 0.5 && skp.y > 1.6 && skp.y <= 5.5) col = vec3(0.06, 0.07, 0.12);

    // Subtle wind-driven mist wisps curling past the far-right basalt rocks
    float rMist = exp(-length((pix - vec2(grid.x * 0.92, 16.0)) * vec2(0.45, 1.2)) / 18.0);
    float rmN = fbm(vec2(pix.x * 0.05 - iTime * 0.14, pix.y * 0.08));
    col = mix(col, vec3(0.24, 0.34, 0.48), rMist * smoothstep(0.45, 0.85, rmN) * 0.25);

    // Extra twinkling storm-break stars in the upper-left-center opening
    for (int s = 0; s < 6; ++s) {
        float fs = float(s);
        vec2 sp = floor(vec2(grid.x * (0.29 + fs * 0.022), grid.y * (0.76 + mod(fs * 0.03, 0.08))));
        if (length(pix - sp) < 0.72) {
            col += vec3(0.96, 0.92, 0.78) * (0.5 + 0.5 * sin(iTime * 2.2 + fs * 1.9)) * 0.52;
        }
    }

    // Subtle dark wet driftwood log wedged against the bottom-right basalt rocks
    vec2 dwPos = floor(vec2(grid.x * 0.90, 6.0));
    if (sdSegment(pix, dwPos + vec2(-5.0, -1.5), dwPos + vec2(3.0, 2.0)) < 0.85) {
        col = vec3(0.14, 0.10, 0.08);
    }

    // Softly glowing raindrop streaks passing in front of the golden cloud break
    if (pix.y > grid.y * 0.65 && abs(pix.x - grid.x * 0.35) < 35.0) {
        float rCol = mod(floor(pix.y + iTime * 42.0 + pix.x * 0.42), 28.0);
        if (rCol < 2.5 && hash12(vec2(pix.x, floor((pix.y + iTime * 42.0) / 28.0))) > 0.88) {
            col += vec3(0.22, 0.24, 0.26);
        }
    }

    // Distant second anchored fishing skiff sheltering near the eastern shore
    vec2 sk2Pos = floor(vec2(grid.x * 0.79, seaY - 3.0 + sin(iTime * 2.0 + 1.2) * 0.7));
    vec2 sk2p = pix - sk2Pos;
    if (abs(sk2p.x) <= 3.5 && sk2p.y >= 0.0 && sk2p.y <= 1.4) col = vec3(0.06, 0.07, 0.12);
    if (abs(sk2p.x) < 0.5 && sk2p.y > 1.4 && sk2p.y <= 4.8) col = vec3(0.06, 0.07, 0.12);

    // Subtle foaming tide-pool rim around the bottom-left basalt rock outcrop
    vec2 lRockRim = floor(vec2(grid.x * 0.025, 8.0));
    if (sdEllipse(pix - lRockRim, vec2(11.0, 4.5)) < 0.0 && sdEllipse(pix - lRockRim, vec2(9.5, 3.2)) > 0.0) {
        if (stipple2(pix) > 0.40) col = mix(col, vec3(0.42, 0.56, 0.70), 0.52);
    }

    // Warm golden rim-light from Jesus's aura kissing the closest edge of Peter's outstretched hand
    vec2 pHand = floor(vec2(grid.x * 0.51 - 6.2, seaY - 2.5));
    if (length(pix - pHand) < 2.2) {
        col += vec3(0.28, 0.24, 0.12) * 0.55;
    }

    // Fine 1px mist sparkles drifting near the far-left harbor beacon
    for (int bm = 0; bm < 4; ++bm) {
        float fbm = float(bm);
        vec2 bmp = floor(vec2(grid.x * 0.055 + sin(iTime * 2.2 + fbm) * 2.0, seaY + 10.0 + fbm * 2.0));
        if (length(pix - bmp) < 0.72) col += vec3(0.92, 0.64, 0.28) * 0.55;
    }

    // Gentle foam crest sparkles on the nearest bottom-center foreground wave
    if (pix.y < 18.0 && abs(pix.x - grid.x * 0.48) < 24.0) {
        if (hash12(floor(pix * 0.4) + floor(iTime * 4.0)) > 0.986) {
            col = mix(col, vec3(0.48, 0.64, 0.78), 0.55);
        }
    }

    // Distant storm-swept palm silhouettes on the far-left Capernaum headland
    for (int p = 0; p < 2; ++p) {
        vec2 pp = pix - floor(vec2(grid.x * (0.025 + float(p) * 0.018), seaY + 2.0));
        if (abs(pp.x - pp.y * 0.22) < 0.65 && pp.y >= 0.0 && pp.y <= 5.0) {
            col = vec3(0.04, 0.05, 0.09);
        }
    }

    // Subtle warm lantern reflection glinting on the wet wooden oars
    vec2 oarGlow = floor(boatPos + vec2(-7.0, -2.0));
    if (length(pix - oarGlow) < 5.5) {
        col += vec3(0.22, 0.14, 0.06) * 0.45;
    }

    // Faint golden-blue calm-water shimmer along the edges of Jesus's footprint patch
    float calmEdge = abs(length((pix - jesusPos) * vec2(0.55, 1.55)) - 22.0);
    if (calmEdge < 0.8 && stipple2(pix) > 0.45) {
        col += vec3(0.26, 0.28, 0.24) * 0.45;
    }

    // Small dark wet wooden plank floating in the bottom-right foreground trough
    vec2 plkP = floor(vec2(grid.x * 0.74 + sin(iTime * 0.8) * 2.0, 14.0 + cos(iTime * 1.9) * 1.0));
    if (sdSegment(pix, plkP + vec2(-3.0, -0.5), plkP + vec2(3.0, 0.6)) < 0.72) {
        col = vec3(0.18, 0.12, 0.09);
    }

    // Subtle lightning-lit mist glow above the far-left headland beacon
    if (flashL > 0.05 && pix.y > seaY && pix.x < grid.x * 0.15) {
        col += vec3(0.18, 0.24, 0.44) * flashL * 0.28;
    }

    return col;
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

    // 1) STORMY NIGHT SKY vs 16-BIT PIXEL-ART STORMY SEA
    if (pix.y >= seaY) {
        col = renderStormSkyAndShore(pix, grid, uv, seaY, skyBreak, mx, flashL, flashR);
    } else {
        col = renderStormySea(pix, grid, seaY, jesusPos, boatPos, flashL, flashR);
    }

    // 2) WOODEN GALILEAN FISHING BOAT, OARS, LANTERN & DISCIPLES
    col = renderFishingBoat(pix, boatPos, col);

    // 3) PETER STEPPING ONTO THE WATER & JESUS WALKING CALMLY ON THE SEA
    col = renderPeterAndJesus(pix, grid, seaY, jesusPos, col);

    // 4) SLANTED WIND-DRIVEN RAIN & CALM STORM-EYE MOTES
    col = renderForegroundShoalAndSpray(pix, grid, seaY, jesusPos, boatPos, skyBreak, col);
    col = renderCoastalRocksAndNightDetails(pix, grid, seaY, jesusPos, boatPos, flashL, col);
    col = renderRainAndAtmosphere(pix, grid, seaY, jesusPos, col);

    // Gentle vignette & ACES soft tone mapping
    float vig = 1.0 - smoothstep(0.46, 0.98, length((uv - 0.5) * vec2(1.04, 0.92)));
    col *= 0.84 + 0.16 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
