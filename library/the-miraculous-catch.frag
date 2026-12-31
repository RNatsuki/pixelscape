// La Pesca Milagrosa (Amanecer en el Mar de Galilea)
// Golden-rose dawn over the calm Sea of Galilee: the wooden fishing boat listing
// under the weight of a bulging net overflowing with shimmering silver fish, disciples
// hauling the net, Peter wading eagerly toward the shore, Jesus waiting beside a
// warm charcoal campfire with roasting fish & bread, woven baskets, reeds & gulls.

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

vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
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
        p = rot * p * 2.03 + vec2(11.3, 27.9);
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
// 2. Rose-Gold Dawn Sky, Sun, Clouds & Distant Golan / Capernaum
// ============================================================================

vec3 renderDawnSky(vec2 pix, vec2 grid, float horizonY, vec2 sunP) {
    float yNorm = clamp((pix.y - horizonY) / max(1.0, grid.y - horizonY), 0.0, 1.0);

    vec3 skyLow  = vec3(1.18, 0.80, 0.52);
    vec3 skyMid  = vec3(0.94, 0.56, 0.60);
    vec3 skyHigh = vec3(0.32, 0.42, 0.72);

    vec3 sky = mix(skyLow, skyMid, smoothstep(0.0, 0.36, yNorm));
    sky = mix(sky, skyHigh, smoothstep(0.32, 0.92, yNorm));

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(sky + sb, 0.0, 1.28) * 22.0 + 0.5) / 22.0;

    // Rising morning sun low over the eastern Golan ridge
    float sd = length(pix - sunP);
    float sa = atan(pix.y - sunP.y, pix.x - sunP.x);
    float rays = pow(max(0.0, sin(sa * 8.0 + iTime * 0.08) * 0.5 + 0.5), 4.0);
    col += vec3(1.22, 0.96, 0.58) * rays * exp(-sd / 115.0) * 0.18;
    col += vec3(1.26, 0.92, 0.50) * exp(-sd / 42.0) * 0.46;
    if (sd < 12.0) {
        float pulse = 0.96 + 0.04 * sin(iTime * 1.2);
        col = mix(vec3(1.30, 1.04, 0.60), vec3(1.40, 1.32, 1.02) * pulse, smoothstep(12.0, 2.0, sd));
    }

    // Fading morning stars high in the upper lavender-blue sky
    if (yNorm > 0.58) {
        vec2 starCell = floor(pix * 0.25);
        float sr = hash12(starCell + vec2(7.3, 19.1));
        if (sr > 0.986 && length(fract(pix * 0.25) - 0.5) < 0.25) {
            float tw = 0.45 + 0.55 * sin(iTime * 2.0 + sr * 38.0);
            col += vec3(0.88, 0.92, 1.08) * tw * smoothstep(0.58, 0.92, yNorm) * 0.48;
        }
    }

    // Soft pixel-art dawn clouds tinted warm apricot underneath
    for (int c = 0; c < 6; ++c) {
        float fc = float(c);
        float cx = mod(fc * 74.0 + iTime * (1.1 + fc * 0.25), grid.x + 90.0) - 45.0;
        float cy = horizonY + 34.0 + fc * 11.0 + sin(fc * 1.9) * 5.0;
        vec2 cp = pix - floor(vec2(cx, cy));
        float dCloud = min(
            sdEllipse(cp, vec2(20.0 + fc * 2.0, 4.5)),
            min(
                sdEllipse(cp - vec2(-11.0, 1.2), vec2(11.0, 3.6)),
                sdEllipse(cp - vec2(12.0, 0.8), vec2(12.0, 3.4))
            )
        );
        if (dCloud < 0.0) {
            float underLit = smoothstep(4.0, -4.0, cp.y);
            vec3 cCol = mix(vec3(0.62, 0.56, 0.78), vec3(1.22, 0.94, 0.66), underLit);
            col = mix(col, cCol, 0.62);
        }
    }

    // High V-formation of morning birds migrating across the upper dawn sky
    vec2 vLead = floor(vec2(mod(iTime * 5.2 + 40.0, grid.x + 40.0) - 20.0, horizonY + 72.0));
    for (int vb = 0; vb < 5; ++vb) {
        float fvb = float(vb);
        float row = ceil(fvb * 0.5);
        float side = mod(fvb, 2.0) < 0.5 ? 1.0 : -1.0;
        vec2 bp = pix - (vLead + vec2(-row * 5.0, side * row * 3.0));
        float fl = sin(iTime * 5.5 + fvb) > 0.0 ? 0.5 : -0.3;
        if (abs(bp.x) <= 2.0 && abs(bp.y - abs(bp.x) * fl) < 0.65) {
            col = vec3(0.32, 0.28, 0.42);
        }
    }

    return col;
}

vec3 renderDistantShoreAndHills(vec2 pix, vec2 grid, float horizonY, vec2 sunP, vec3 col) {
    // Far Golan Heights ridge across the eastern lake
    float farH = horizonY + 11.0 + 7.0 * sin(pix.x * 0.019 + 0.5) + 3.0 * cos(pix.x * 0.045);
    if (pix.y >= horizonY && pix.y <= farH) {
        float haze = smoothstep(horizonY, farH, pix.y);
        vec3 mCol = mix(vec3(0.42, 0.38, 0.52), vec3(0.64, 0.50, 0.52), 1.0 - haze * 0.4);
        // Warm golden rim near the rising sun
        mCol += vec3(0.42, 0.28, 0.14) * exp(-abs(pix.x - sunP.x) / 48.0) * smoothstep(farH - 3.0, farH, pix.y);
        col = mCol;
    }

    // Closer Galilean western foothills on the far-left horizon (Capernaum silhouette)
    float leftH = horizonY + 6.5 + 4.5 * sin(pix.x * 0.032 + 1.4);
    if (pix.x < grid.x * 0.38 && pix.y >= horizonY && pix.y <= leftH) {
        col = mix(vec3(0.26, 0.28, 0.36), vec3(0.38, 0.36, 0.42), smoothstep(horizonY, leftH, pix.y));
        // Tiny whitewashed Capernaum fishing village houses & synagogue roof
        for (int h = 0; h < 5; ++h) {
            float fh = float(h);
            vec2 hp = pix - floor(vec2(grid.x * (0.04 + fh * 0.045), horizonY + 1.0));
            float hw = h == 2 ? 4.2 : 2.6;
            float hh = h == 2 ? 4.8 : 3.0;
            if (abs(hp.x) <= hw && hp.y >= 0.0 && hp.y <= hh) {
                col = vec3(0.68, 0.62, 0.58);
                if (abs(hp.x) < 0.7 && abs(hp.y - 1.5) < 0.7) {
                    col = vec3(1.12, 0.80, 0.36);
                }
            }
        }
        // Distant palm silhouettes by Capernaum
        for (int p = 0; p < 2; ++p) {
            vec2 pt = pix - floor(vec2(grid.x * (0.075 + float(p) * 0.09), horizonY + 1.0));
            if (abs(pt.x) < 0.6 && pt.y >= 0.0 && pt.y <= 7.0) col = vec3(0.24, 0.24, 0.30);
            if (length((pt - vec2(0.0, 7.5)) * vec2(0.7, 1.4)) < 2.4) col = vec3(0.20, 0.24, 0.24);
        }
        // Small stone breakwater wall jutting from Capernaum into the lake
        if (pix.x < grid.x * 0.14 && abs(pix.y - (horizonY + 0.5)) < 1.0) {
            col = vec3(0.46, 0.42, 0.42);
        }
    }

    // Distant tiny silhouette fishing boat far out on the horizon
    vec2 distBoat = floor(vec2(grid.x * 0.26 + sin(iTime * 0.25) * 4.0, horizonY + 1.0));
    vec2 dbp = pix - distBoat;
    if (abs(dbp.x) <= 4.5 && dbp.y >= 0.0 && dbp.y <= 1.8) col = vec3(0.22, 0.20, 0.26);
    if (abs(dbp.x) < 0.6 && dbp.y >= 1.8 && dbp.y <= 7.0) col = vec3(0.22, 0.20, 0.26);
    if (dbp.x > 0.0 && dbp.x <= 3.5 && dbp.y >= 2.5 && dbp.y <= 6.5 - dbp.x * 0.8) {
        col = vec3(0.84, 0.74, 0.64);
    }

    // Second distant fishing skiff gliding slowly across the eastern sunrise path
    vec2 distBoat2 = floor(vec2(grid.x * 0.73 - mod(iTime * 1.2, 24.0), horizonY + 1.0));
    vec2 dbp2 = pix - distBoat2;
    if (abs(dbp2.x) <= 3.6 && dbp2.y >= 0.0 && dbp2.y <= 1.5) col = vec3(0.20, 0.18, 0.24);
    if (abs(dbp2.x) < 0.5 && dbp2.y >= 1.5 && dbp2.y <= 5.5) col = vec3(0.20, 0.18, 0.24);
    if (dbp2.x < 0.0 && dbp2.x >= -2.8 && dbp2.y >= 2.0 && dbp2.y <= 5.2 + dbp2.x * 0.8) {
        col = vec3(0.92, 0.78, 0.62);
    }

    return col;
}

// ============================================================================
// 3. Calm Sea of Galilee, Sunrise Shimmer & Morning Mist
// ============================================================================

float getShorelineX(float y, vec2 grid, float horizonY) {
    float t = clamp(1.0 - y / max(1.0, horizonY), 0.0, 1.0);
    return grid.x * (0.86 - t * 0.34) + sin(y * 0.11) * 4.5;
}

vec3 renderSeaOfGalilee(vec2 pix, vec2 grid, float horizonY, vec2 sunP, vec2 boatC, vec2 netC, vec3 col) {
    if (pix.y >= horizonY) return col;

    float depth = clamp((horizonY - pix.y) / max(1.0, horizonY), 0.0, 1.0);
    vec3 waterFar  = vec3(0.36, 0.46, 0.64);
    vec3 waterNear = vec3(0.08, 0.19, 0.32);
    vec3 wCol = mix(waterFar, waterNear, pow(depth, 0.82));

    // Perspective-foreshortened horizontal swells (lighthouse sea style)
    float pz = 1.0 / (depth + 0.11);
    float swell = fbm(vec2(pix.x * (0.018 + (1.0 - depth) * 0.018) - iTime * 0.035, pz * 1.15 + iTime * 0.14));
    wCol *= (1.0 - smoothstep(0.46, 0.16, swell) * 0.22);

    // Crisp 1-pixel horizontal broken wave dashes (16-bit pixel-art sea texture)
    float rowScaleX = mix(0.24, 0.075, depth);
    float rowDrift = (mod(pix.y, 2.0) < 0.5 ? 1.0 : -0.7) * iTime * (0.28 + depth * 0.35);
    float dashNoise = vnoise(vec2(pix.x * rowScaleX + rowDrift, pix.y * 0.92 + sin(pix.x * 0.04 + iTime * 0.3) * 0.6));
    float rowBeat = sin(pix.y * mix(2.2, 0.78, depth) + iTime * 1.05 + swell * 4.5);
    float dashMask = smoothstep(0.62, 0.78, dashNoise) * smoothstep(0.32, 0.82, rowBeat);
    float waveCrest = clamp(dashMask * 0.85 + smoothstep(0.68, 0.90, swell) * 0.22, 0.0, 1.0);
    wCol += vec3(0.06, 0.12, 0.20) * waveCrest * (0.45 + 0.55 * (1.0 - depth * 0.28));

    // Organic per-scanline horizontal shimmer offset (zero straight vertical lines)
    float rowShift = (vnoise(vec2(pix.y * 0.48, iTime * 0.55)) - 0.5) * (6.0 + depth * 22.0)
                   + (swell - 0.5) * (5.0 + depth * 14.0);
    float rowWidthVar = 0.62 + 0.76 * vnoise(vec2(pix.y * 0.55 + 7.1, iTime * 0.65));

    // Delicate aqua-gold dawn glints riding foreground wave dashes
    if (depth > 0.24 && dashMask > 0.45) {
        float bioH = hash12(vec2(floor(pix.x * 0.5 + iTime * 0.3), pix.y));
        if (bioH > 0.978) {
            float bTw = 0.5 + 0.5 * sin(iTime * 2.5 + bioH * 90.0);
            wCol += vec3(0.42, 0.84, 0.94) * bTw * 0.48 * depth;
        }
    }

    // Crisp sparkling horizontal pixel-art sunrise reflection path (jagged scanline ribbons!)
    float sunXDist = abs(pix.x - sunP.x + rowShift * 0.55);
    float colWidth = (8.5 + depth * 22.0) * rowWidthVar;
    float sunEnv = exp(-pow(sunXDist / max(3.5, colWidth), 2.0));
    float goldStroke = smoothstep(0.35, 0.72, dashNoise * 0.65 + (0.5 + 0.5 * rowBeat) * 0.55);
    float goldCore = smoothstep(0.38, 0.78, sunEnv * (0.55 + 0.75 * goldStroke));
    wCol += vec3(0.72, 0.42, 0.24) * exp(-pow(sunXDist / (18.0 + depth * 34.0), 2.0)) * 0.22;
    wCol += vec3(1.06, 0.76, 0.42) * sunEnv * goldStroke * 0.54;
    wCol += vec3(1.22, 1.06, 0.68) * goldCore * 0.58;

    // Concentric gentle ripples around the heavy bulging fish net
    float netD = length((pix - netC) * vec2(0.55, 1.55));
    float netRip = sin(netD * 1.3 - iTime * 2.8) * exp(-netD / 18.0);
    if (netRip > 0.30) {
        wCol = mix(wCol, vec3(0.74, 0.86, 0.92), 0.38);
    }

    // Subtle soft ripples around the boat hull
    float boatD = length((pix - (boatC + vec2(0.0, -4.0))) * vec2(0.28, 1.6));
    float boatRip = sin(boatD * 1.4 - iTime * 2.0) * exp(-boatD / 16.0);
    if (boatRip > 0.36) {
        wCol = mix(wCol, vec3(0.62, 0.76, 0.84), 0.28);
    }

    // Warm stern-lantern reflection dancing on horizontal ripples below the boat
    float lanReflX = abs(pix.x - (boatC.x - 28.0) + rowShift * 0.25);
    float lanRefl = exp(-pow(lanReflX / (3.8 * rowWidthVar), 2.0)) * exp(-abs(pix.y - (boatC.y - 12.0)) / 14.0);
    wCol += vec3(1.12, 0.70, 0.24) * lanRefl * (0.28 + 0.72 * goldStroke) * 0.55;

    // Soft morning mist hovering just above the far water near the horizon
    float mistBand = exp(-abs(pix.y - (horizonY - 4.0)) / 7.5);
    float mistN = fbm(vec2(pix.x * 0.03 - iTime * 0.06, pix.y * 0.08));
    wCol = mix(wCol, vec3(0.92, 0.78, 0.70), mistBand * smoothstep(0.42, 0.80, mistN) * 0.42);

    // Subtle dark-warm reflection of the wooden boat hull shimmering on the water below it
    vec2 refP = pix - (boatC + vec2(0.0, -11.0));
    if (abs(refP.x + sin(pix.y * 0.8 + iTime * 2.2) * 2.2) < 24.0 && refP.y >= -6.0 && refP.y <= 3.0) {
        if (mod(floor(pix.y), 2.0) < 1.0) {
            wCol = mix(wCol, vec3(0.18, 0.14, 0.14), 0.35);
        }
    }

    // Swimming school of silver fish visible just below the clear surface near the net
    for (int f = 0; f < 7; ++f) {
        float ff = float(f);
        vec2 fp = pix - floor(netC + vec2(sin(iTime * 1.6 + ff * 2.1) * 18.0, -10.0 - mod(ff * 3.0, 8.0)));
        if (sdEllipse(fp, vec2(2.2, 0.8)) < 0.0) {
            wCol = mix(wCol, vec3(0.56, 0.72, 0.84), 0.65);
        }
    }

    // Floating seabird resting calmly on a foreground-left wave crest
    vec2 duckP = pix - floor(vec2(grid.x * 0.14, 34.0 + sin(iTime * 1.8) * 0.8));
    if (sdEllipse(duckP, vec2(2.2, 1.0)) < 0.0) wCol = vec3(0.86, 0.82, 0.76);
    if (length(duckP - vec2(1.8, 1.1)) < 0.8) wCol = vec3(0.86, 0.82, 0.76);

    // Crisp morning sun sparkles glinting across the lake ripples
    vec2 spCell = floor(pix * vec2(0.35, 0.65));
    float spR = hash12(spCell + vec2(floor(iTime * 2.5), 3.7));
    if (spR > 0.992 && sunXDist < colWidth * 1.5 && length(fract(pix * vec2(0.35, 0.65)) - 0.5) < 0.25) {
        wCol += vec3(1.18, 1.02, 0.68) * 0.75;
    }

    return wCol;
}

// ============================================================================
// 4. Sandy Galilean Shore, Campfire, Roasting Fish/Bread, Jesus & Baskets
// ============================================================================

vec3 renderGalileanShore(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    if (pix.y >= horizonY) return col;

    float shoreX = getShorelineX(pix.y, grid, horizonY);
    float dShore = pix.x - shoreX;

    // Shallow lapping shore foam & wet sand
    if (dShore > -4.5 && dShore <= 2.5) {
        float lap = sin(iTime * 2.1 + pix.y * 0.25) * 1.2;
        if (dShore + lap > -2.2 && dShore + lap < 1.2) {
            col = mix(col, vec3(0.84, 0.88, 0.86), 0.62);
        }
    }

    if (dShore > 0.0) {
        float sandN = (vnoise(pix * 0.35) - 0.5) * 0.06;
        vec3 wetSand = vec3(0.46, 0.38, 0.28);
        vec3 drySand = vec3(0.68, 0.56, 0.40);
        vec3 sandCol = mix(wetSand, drySand, smoothstep(0.0, 14.0, dShore)) + vec3(sandN);

        // Smooth lake pebbles scattered along the beach
        vec2 pebCell = floor(pix * 0.45);
        float pr = hash12(pebCell + vec2(5.2, 11.7));
        if (pr > 0.945 && length(fract(pix * 0.45) - 0.5) < 0.30) {
            sandCol = mix(sandCol, vec3(0.34, 0.30, 0.28), 0.65);
        }

        // Low grassy shoreline bank on the far right
        if (dShore > 38.0) {
            float gN = vnoise(pix * 0.25);
            sandCol = mix(sandCol, mix(vec3(0.20, 0.32, 0.16), vec3(0.30, 0.42, 0.20), gN), smoothstep(38.0, 56.0, dShore));
        }

        // Subtle footprints in the wet sand leading from the water toward the campfire
        if (dShore > 4.0 && dShore < 28.0 && pix.y > 28.0 && pix.y < 44.0) {
            vec2 ftCell = floor(pix * 0.45);
            if (hash12(ftCell) > 0.92 && abs(pix.y - (32.0 + dShore * 0.35)) < 2.2) {
                sandCol *= 0.86;
            }
        }

        // Small wildflowers (chamomile & yellow mustard) on the grassy bank
        if (dShore > 48.0) {
            vec2 flCell = floor(pix * 0.32);
            float flR = hash12(flCell + vec2(9.1, 4.4));
            if (flR > 0.955 && length(fract(pix * 0.32) - 0.5) < 0.28) {
                sandCol = flR > 0.978 ? vec3(1.04, 0.98, 0.86) : vec3(0.96, 0.82, 0.32);
            }
        }

        // Tiny scattered lake seashells & driftwood flecks along the mid-beach
        if (dShore > 8.0 && dShore < 34.0) {
            vec2 shCell = floor(pix * 0.38);
            float shr = hash12(shCell + vec2(17.1, 2.3));
            if (shr > 0.984 && length(fract(pix * 0.38) - 0.5) < 0.24) {
                sandCol = vec3(0.92, 0.84, 0.72);
            }
        }

        col = sandCol;
    }

    return col;
}

vec3 renderShoreCampfireAndFood(vec2 pix, vec2 fireC, vec3 col) {
    vec2 fp = pix - fireC;

    // Warm orange-amber firelight pool on the surrounding sand
    float fireFlicker = 0.88 + 0.12 * sin(iTime * 7.8 + sin(iTime * 3.4));
    col += vec3(1.20, 0.64, 0.20) * exp(-length(fp * vec2(0.75, 1.25)) / 18.0) * 0.28 * fireFlicker;

    // Ring of dark hearth stones & glowing charcoal embers ("brasas de carbón")
    if (sdEllipse(fp, vec2(8.5, 3.6)) < 0.0) {
        vec3 ember = mix(vec3(0.28, 0.12, 0.08), vec3(1.24, 0.52, 0.14), vnoise(pix * 0.7 + iTime * 0.5));
        col = ember * fireFlicker;
    }
    for (int s = 0; s < 6; ++s) {
        float ang = float(s) * PI / 3.0;
        vec2 sp = vec2(cos(ang) * 8.0, sin(ang) * 3.2);
        if (length(fp - sp) < 1.8) col = vec3(0.22, 0.18, 0.18);
    }

    // Small flat roasting stone / grill holding fish & two loaves of bread
    if (sdBox(fp - vec2(0.0, 1.8), vec2(5.5, 1.2)) < 0.0) {
        col = vec3(0.30, 0.24, 0.22);
    }
    // Roasting fish on the coals
    if (sdEllipse(fp - vec2(-2.0, 3.2), vec2(2.6, 1.0)) < 0.0) {
        col = vec3(0.68, 0.54, 0.42);
    }
    // Warm golden loaves of bread beside the fish
    if (sdEllipse(fp - vec2(3.2, 3.2), vec2(2.0, 1.2)) < 0.0) {
        col = vec3(0.84, 0.62, 0.34);
    }

    // Small terracotta water jar & wooden platter resting beside the hearth stones
    vec2 jarP = fp - vec2(12.5, -1.0);
    if (jarP.y >= 0.0 && jarP.y <= 5.5 && abs(jarP.x) <= mix(1.4, 2.2, sin(clamp(jarP.y / 5.5, 0.0, 1.0) * PI))) {
        col = mix(vec3(0.46, 0.26, 0.18), vec3(0.68, 0.42, 0.26), smoothstep(2.2, -2.2, jarP.x));
    }

    // Flickering flames & rising sparks
    for (int f = 0; f < 3; ++f) {
        float ff = float(f) - 1.0;
        vec2 flP = fp - vec2(ff * 2.2 + sin(iTime * 5.2 + ff) * 0.6, 3.5);
        float dFl = length(flP * vec2(1.4, 0.7));
        if (dFl < 2.2) {
            col = mix(vec3(1.24, 0.56, 0.14), vec3(1.36, 1.18, 0.54), smoothstep(2.2, 0.2, dFl)) * fireFlicker;
        }
    }

    // Thin silver-blue morning smoke plume curling upward
    for (int sm = 0; sm < 6; ++sm) {
        float fsm = float(sm);
        float life = mod(iTime * 0.24 + fsm * 0.16, 1.0);
        vec2 smP = fp - vec2(sin(iTime * 1.4 + life * 5.0) * 3.5 - life * 4.0, 6.0 + life * 26.0);
        if (length(smP) < 2.4 + life * 2.0) {
            col = mix(col, vec3(0.76, 0.78, 0.84), sin(life * PI) * 0.28);
        }
    }

    return col;
}

vec3 renderJesusOnShore(vec2 pix, vec2 basePos, vec3 col) {
    float breath = sin(iTime * 1.25) * 0.35;
    vec2 p = pix - basePos;
    p.y -= breath * 0.3;

    // Subtle serene dawn warmth & soft halo around Jesus
    float auraD = length((p - vec2(0.0, 22.0)) * vec2(0.95, 0.72));
    col += vec3(1.16, 1.02, 0.72) * exp(-auraD / 18.0) * 0.16;

    if (p.y < -2.0 || p.y > 48.0 || abs(p.x) > 16.0) return col;

    // Cream-white tunic & warm crimson mantle facing left toward the boat
    if (p.y >= 0.0 && p.y <= 34.0) {
        float t = clamp(p.y / 34.0, 0.0, 1.0);
        float w = mix(7.5, 4.6, t);
        if (abs(p.x) <= w) {
            vec3 tunic = vec3(0.96, 0.90, 0.78);
            if (p.x > -1.0 && p.y > 8.0) {
                tunic = vec3(0.68, 0.24, 0.22);
            }
            // Golden dawn rim on the right/back and firelight warmth on the lower front
            tunic += vec3(0.18, 0.14, 0.06) * smoothstep(-w, w, p.x);
            col = tunic;
        }
    }

    // Shoulders
    if (sdEllipse(p - vec2(0.0, 32.5), vec2(5.6, 3.8)) < 0.0) {
        col = vec3(0.72, 0.26, 0.24);
    }

    // Welcoming hand extended slightly toward the boat
    vec2 a0 = vec2(-3.5, 31.0);
    vec2 a1 = vec2(-9.2, 26.5 + sin(iTime * 1.1) * 0.4);
    if (sdSegment(p, a0, a1) < 1.4) col = vec3(0.94, 0.88, 0.76);
    if (length(p - a1) < 1.3) col = vec3(0.88, 0.72, 0.58);

    // Head & hair
    vec2 headC = vec2(0.0, 39.0);
    vec2 hp = p - headC;
    if (length(hp * vec2(1.08, 0.95)) < 3.4) {
        col = vec3(0.88, 0.72, 0.58);
    }
    if (length((hp - vec2(0.8, 0.7)) * vec2(0.95, 0.95)) < 3.7 && (hp.y > 1.2 || hp.x > 0.4)) {
        col = vec3(0.32, 0.22, 0.16);
    }

    return col;
}

vec3 renderShorePropsAndReeds(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Weathered wooden mooring post & coiled rope on the lower-right beach
    vec2 postBase = floor(vec2(grid.x * 0.67, 26.0));
    vec2 pp = pix - postBase;
    if (abs(pp.x) <= 1.8 && pp.y >= 0.0 && pp.y <= 11.0) {
        col = mix(vec3(0.28, 0.20, 0.14), vec3(0.42, 0.30, 0.20), smoothstep(2.0, -2.0, pp.x));
    }
    if (abs(pp.x) <= 2.4 && pp.y >= 5.0 && pp.y <= 7.5) {
        col = vec3(0.68, 0.56, 0.38);
    }

    // Two woven wicker fish baskets resting near the shore
    for (int b = 0; b < 2; ++b) {
        float fb = float(b);
        vec2 bp = pix - floor(vec2(grid.x * (0.86 + fb * 0.05), 34.0 - fb * 5.0));
        if (bp.y >= 0.0 && bp.y <= 6.0 && abs(bp.x) <= 3.2 + bp.y * 0.25) {
            float weave = mod(floor(bp.x) + floor(bp.y), 2.0) < 0.5 ? 0.84 : 1.04;
            col = vec3(0.62, 0.46, 0.28) * weave;
        }
    }

    // Swaying Galilean reed beds / papyrus cattails on the bottom-right shoreline
    for (int r = 0; r < 11; ++r) {
        float fr = float(r);
        float rx = grid.x * (0.88 + fr * 0.011);
        float ry = 4.0 + mod(fr * 5.0, 16.0);
        float rH = 14.0 + hash11(fr * 3.7) * 10.0;
        float sway = sin(iTime * 1.6 + fr * 0.9) * 1.4;
        float prog = clamp((pix.y - ry) / rH, 0.0, 1.0);
        if (pix.y >= ry && pix.y <= ry + rH && abs(pix.x - (rx + sway * prog)) < 0.75) {
            col = vec3(0.16, 0.30, 0.14);
        }
        if (mod(fr, 2.0) < 0.5 && length((pix - vec2(rx + sway, ry + rH - 2.0)) * vec2(1.2, 0.6)) < 1.2) {
            col = vec3(0.36, 0.22, 0.14);
        }
    }

    return col;
}

vec3 renderCoastalPierAndSkiff(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Weathered wooden fishing pier jutting from the upper-right beach into shallow water
    vec2 pierStart = floor(vec2(grid.x * 0.84, horizonY - 12.0));
    vec2 pierEnd   = floor(vec2(grid.x * 0.71, horizonY - 18.0));

    // Support pilings in the shallow water
    for (int p = 0; p < 4; ++p) {
        float t = float(p) / 3.0;
        vec2 pilBase = floor(mix(pierStart, pierEnd, t));
        vec2 pp = pix - pilBase;
        if (abs(pp.x) <= 1.2 && pp.y >= -6.0 && pp.y <= 1.5) {
            col = vec3(0.24, 0.17, 0.13);
        }
        // Subtle water ripple ring at the piling base
        float rD = length((pp - vec2(0.0, -5.5)) * vec2(0.5, 1.6));
        if (abs(rD - 2.4) < 0.55) {
            col = mix(col, vec3(0.72, 0.82, 0.86), 0.45);
        }
    }

    // Pier deck planks
    if (sdSegment(pix, pierStart, pierEnd) < 2.2) {
        float plank = mod(floor(pix.x), 3.0) < 0.8 ? 0.82 : 1.0;
        col = vec3(0.42, 0.30, 0.20) * plank;
    }
    // Mooring rope & small tied skiff bobbing gently beside the pier end
    vec2 tiedSkiff = pierEnd + vec2(-10.0, -4.0 + sin(iTime * 1.4) * 0.6);
    if (sdSegment(pix, pierEnd, tiedSkiff + vec2(6.0, 1.0)) < 0.65) {
        col = vec3(0.62, 0.50, 0.34);
    }
    vec2 tsp = pix - tiedSkiff;
    if (tsp.y >= -2.0 && tsp.y <= 2.5 && abs(tsp.x) <= mix(7.0, 10.0, (tsp.y + 2.0) / 4.5)) {
        col = mix(vec3(0.24, 0.16, 0.12), vec3(0.44, 0.30, 0.20), smoothstep(-2.0, 2.5, tsp.y));
    }

    // Upturned wooden rowboat / skiff resting on the lower-right sand
    vec2 skiffC = floor(vec2(grid.x * 0.78, 16.0));
    vec2 sp = pix - skiffC;
    if (sp.y >= 0.0 && sp.y <= 8.5 && abs(sp.x) <= 16.0 * sqrt(max(0.0, 1.0 - sp.y / 9.5))) {
        float plank = mod(floor(sp.y), 2.5) < 0.8 ? 0.84 : 1.0;
        vec3 skCol = mix(vec3(0.26, 0.18, 0.13), vec3(0.48, 0.34, 0.22), smoothstep(0.0, 8.5, sp.y)) * plank;
        col = skCol;
    }
    // Pair of wooden oars leaning beside the skiff
    if (sdSegment(pix, skiffC + vec2(-12.0, -1.0), skiffC + vec2(4.0, 11.0)) < 0.8) {
        col = vec3(0.52, 0.38, 0.24);
    }
    if (sdSegment(pix, skiffC + vec2(-9.0, -1.0), skiffC + vec2(7.0, 10.0)) < 0.8) {
        col = vec3(0.46, 0.34, 0.22);
    }

    // Coiled mooring rope & small iron-stone anchor on the sand near the skiff
    vec2 ancPos = skiffC + vec2(-18.0, 3.0);
    if (abs(length(pix - ancPos) - 2.2) < 0.75) {
        col = vec3(0.64, 0.52, 0.34);
    }
    if (sdSegment(pix, ancPos + vec2(-4.0, -2.0), ancPos + vec2(-4.0, 2.0)) < 0.7) {
        col = vec3(0.26, 0.26, 0.30);
    }

    // Drying fishing net draped between two wooden stakes on the grassy bank
    vec2 stA = floor(vec2(grid.x * 0.90, 62.0));
    vec2 stB = floor(vec2(grid.x * 0.96, 60.0));
    if ((abs(pix.x - stA.x) < 0.9 && pix.y >= stA.y && pix.y <= stA.y + 12.0) ||
        (abs(pix.x - stB.x) < 0.9 && pix.y >= stB.y && pix.y <= stB.y + 12.0)) {
        col = vec3(0.30, 0.20, 0.14);
    }
    if (pix.x >= stA.x && pix.x <= stB.x) {
        float sag = sin(((pix.x - stA.x) / max(1.0, stB.x - stA.x)) * PI) * 4.5;
        float topY = mix(stA.y + 11.0, stB.y + 11.0, (pix.x - stA.x) / max(1.0, stB.x - stA.x)) - sag;
        if (pix.y <= topY && pix.y >= topY - 6.0) {
            float mesh = abs(fract((pix.x + pix.y) * 0.32) - 0.5);
            if (mesh < 0.14) col = vec3(0.56, 0.48, 0.36);
        }
    }

    return col;
}

vec3 renderCoastalTreesAndWildlife(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Gnarled Galilean Olive Tree on the right coastal bank behind Jesus
    vec2 olBase = floor(vec2(grid.x * 0.93, 72.0));
    if (pix.y >= olBase.y && pix.y <= olBase.y + 22.0) {
        float tx = olBase.x + sin((pix.y - olBase.y) * 0.22) * 1.8;
        if (abs(pix.x - tx) < mix(2.5, 1.3, (pix.y - olBase.y) / 22.0)) {
            col = vec3(0.24, 0.18, 0.14);
        }
    }
    vec2 olCrown = olBase + vec2(0.0, 25.0);
    float sway = sin(iTime * 1.1 + pix.y * 0.1) * 0.7;
    float dCrown = min(
        sdEllipse(pix - (olCrown + vec2(sway, 0.0)), vec2(15.0, 8.5)),
        min(
            sdEllipse(pix - (olCrown + vec2(-9.0 + sway, -2.0)), vec2(9.0, 6.0)),
            sdEllipse(pix - (olCrown + vec2(9.0 + sway, -1.5)), vec2(9.5, 6.2))
        )
    );
    if (dCrown < 0.0) {
        float leafN = vnoise(pix * 0.44);
        vec3 oCol = mix(vec3(0.18, 0.30, 0.18), vec3(0.42, 0.54, 0.34), leafN);
        if (pix.x < olCrown.x) oCol += vec3(0.18, 0.14, 0.05);
        col = oCol;
    }

    // Smooth coastal boulders along the right bank
    for (int b = 0; b < 3; ++b) {
        float fb = float(b);
        vec2 bPos = floor(vec2(grid.x * (0.64 + fb * 0.15), 20.0 + fb * 18.0));
        vec2 bRad = b == 1 ? vec2(6.5, 3.8) : vec2(5.0, 3.0);
        vec2 bp = pix - bPos;
        if (sdEllipse(bp, bRad) < 0.0) {
            vec3 bCol = mix(vec3(0.22, 0.20, 0.20), vec3(0.44, 0.40, 0.36), smoothstep(-bRad.y, bRad.y, bp.y));
            col = bCol + vec3((vnoise(pix * 0.35) - 0.5) * 0.05);
        }
    }

    // Pair of white egrets wading in the calm shallows near the bottom-right reeds
    for (int e = 0; e < 2; ++e) {
        float fe = float(e);
        vec2 ep = pix - floor(vec2(grid.x * (0.61 + fe * 0.045), 14.0 + fe * 4.0));
        if (abs(ep.x) < 0.5 && ep.y >= 0.0 && ep.y <= 3.5) col = vec3(0.42, 0.34, 0.24);
        if (sdEllipse(ep - vec2(0.0, 4.2), vec2(2.2, 1.2)) < 0.0) col = vec3(0.98, 0.96, 0.90);
        if (sdSegment(ep, vec2(-1.2, 4.8), vec2(-2.2, 7.2)) < 0.65) col = vec3(0.98, 0.96, 0.90);
        if (sdSegment(ep, vec2(-2.2, 7.2), vec2(-3.8, 7.0)) < 0.45) col = vec3(0.84, 0.62, 0.24);
    }

    // Tall Galilean Date Palm on the upper-right grassy ridge with swaying fronds
    vec2 palmBase = floor(vec2(grid.x * 0.96, horizonY - 2.0));
    float palmH = 38.0;
    if (pix.y >= palmBase.y && pix.y <= palmBase.y + palmH) {
        float curve = sin((pix.y - palmBase.y) / palmH * 1.4) * 4.0;
        float tx = palmBase.x - curve;
        if (abs(pix.x - tx) <= mix(2.2, 1.1, (pix.y - palmBase.y) / palmH)) {
            float bark = mod(floor(pix.y), 3.0) < 0.9 ? 0.78 : 1.0;
            col = vec3(0.32, 0.22, 0.14) * bark;
        }
    }
    vec2 palmTop = palmBase + vec2(-4.0, palmH);
    for (int f = 0; f < 6; ++f) {
        float ff = float(f);
        float ang = -0.3 + ff * 0.55 + sin(iTime * 1.3 + ff) * 0.08;
        vec2 tip = palmTop + vec2(cos(ang) * 14.0 - 5.0, sin(ang) * 7.5 + 2.0);
        if (sdSegment(pix, palmTop, tip) < 1.35) {
            col = vec3(0.16, 0.34, 0.16);
        }
    }
    // Small clusters of golden-brown dates beneath the palm crown
    if (length(pix - (palmTop + vec2(-1.5, -2.5))) < 1.6 || length(pix - (palmTop + vec2(1.5, -2.5))) < 1.6) {
        col = vec3(0.58, 0.36, 0.16);
    }

    // Wooden barrel & clay salt jar resting on the beach near the pier
    vec2 barP = pix - floor(vec2(grid.x * 0.87, horizonY - 11.0));
    if (abs(barP.x) <= 2.8 && barP.y >= 0.0 && barP.y <= 5.5) {
        vec3 bCol = abs(barP.y - 1.5) < 0.5 || abs(barP.y - 4.0) < 0.5
            ? vec3(0.22, 0.20, 0.22)
            : vec3(0.42, 0.28, 0.18);
        col = bCol;
    }

    // Swaying coastal grass tufts along the entire grassy shoreline bank
    for (int g = 0; g < 22; ++g) {
        float fg = float(g);
        float gy = 6.0 + fg * 4.5;
        if (gy < horizonY - 4.0) {
            float gx = getShorelineX(gy, grid, horizonY) + 40.0 + hash11(fg * 6.1) * 14.0;
            float sw = sin(iTime * 1.8 + fg * 1.3) * 0.8;
            if (pix.y >= gy && pix.y <= gy + 4.5 && abs(pix.x - (gx + sw * ((pix.y - gy) / 4.5))) < 0.7) {
                col = vec3(0.20, 0.36, 0.18);
            }
        }
    }

    // Calm water lily pads floating in the quiet shallows near the bottom-right reeds
    for (int lp = 0; lp < 4; ++lp) {
        float flp = float(lp);
        vec2 lPos = floor(vec2(grid.x * (0.54 + flp * 0.032), 10.0 + mod(flp * 3.0, 7.0)));
        vec2 pL = pix - lPos;
        if (sdEllipse(pL, vec2(2.6, 1.3)) < 0.0 && !(pL.x > 0.0 && abs(pL.y) < 0.5)) {
            col = vec3(0.18, 0.36, 0.20);
        }
    }

    // Floating wooden corks / drift-twig in the calm foreground water (bottom-left)
    vec2 twPos = floor(vec2(grid.x * 0.14 + sin(iTime * 0.7) * 2.5, 22.0 + cos(iTime * 0.9) * 0.8));
    if (sdSegment(pix, twPos + vec2(-3.0, -0.5), twPos + vec2(3.0, 0.5)) < 0.72) {
        col = vec3(0.32, 0.22, 0.14);
    }

    // Small leaping silver fish arching briefly above the water near the left boat
    float jumpCycle = mod(iTime * 0.45, 1.0);
    if (jumpCycle < 0.45) {
        float jt = jumpCycle / 0.45;
        vec2 jPos = floor(vec2(grid.x * 0.42 + jt * 8.0, horizonY - 29.0 + sin(jt * PI) * 7.0));
        if (sdEllipse(pix - jPos, vec2(1.8, 0.75)) < 0.0) {
            col = vec3(0.92, 0.98, 1.06);
        }
    }

    // Soft morning mist wisp drifting low over the coastal reeds
    float reedMist = exp(-abs(pix.y - 18.0) / 8.0) * exp(-abs(pix.x - grid.x * 0.90) / 28.0);
    float rmNoise = fbm(vec2(pix.x * 0.04 - iTime * 0.05, pix.y * 0.08));
    col = mix(col, vec3(0.92, 0.84, 0.74), reedMist * smoothstep(0.40, 0.80, rmNoise) * 0.26);

    // Small stone fisherman's shelter / boathouse tucked on the upper-right coastal bank
    vec2 bhPos = floor(vec2(grid.x * 0.91, horizonY - 26.0));
    vec2 bhp = pix - bhPos;
    if (abs(bhp.x) <= 7.0 && bhp.y >= 0.0 && bhp.y <= 9.0) {
        vec3 bhCol = mix(vec3(0.44, 0.38, 0.34), vec3(0.64, 0.56, 0.48), smoothstep(7.0, -7.0, bhp.x));
        if (abs(bhp.x + 1.5) <= 1.8 && bhp.y <= 4.5) bhCol = vec3(0.18, 0.14, 0.12);
        if (bhp.y > 7.8) bhCol = vec3(0.52, 0.32, 0.22);
        col = bhCol;
    }

    // Coastal cypress standing beside the fisherman's shelter
    vec2 cyP = floor(vec2(grid.x * 0.86, horizonY - 25.0));
    float cyY = pix.y - cyP.y;
    if (cyY >= 0.0 && cyY <= 24.0) {
        float cySway = sin(iTime * 1.4 + cyY * 0.1) * 0.5 * (cyY / 24.0);
        float cyW = 3.6 * sin(pow(clamp(cyY / 24.0, 0.0, 1.0), 0.72) * PI);
        if (abs(pix.x - (cyP.x + cySway)) <= cyW) {
            col = vec3(0.12, 0.24, 0.14);
        }
    }

    // Small wooden fish-drying rack beside the boathouse
    vec2 rkPos = floor(vec2(grid.x * 0.96, horizonY - 27.0));
    vec2 rkp = pix - rkPos;
    if ((abs(rkp.x + 3.5) < 0.6 || abs(rkp.x - 3.5) < 0.6) && rkp.y >= 0.0 && rkp.y <= 5.0) {
        col = vec3(0.32, 0.22, 0.14);
    }
    if (abs(rkp.y - 4.5) < 0.6 && abs(rkp.x) <= 4.0) {
        col = vec3(0.36, 0.24, 0.16);
    }
    for (int df = 0; df < 3; ++df) {
        vec2 dfp = rkp - vec2(-2.0 + float(df) * 2.0, 3.0);
        if (abs(dfp.x) < 0.5 && abs(dfp.y) < 1.2) col = vec3(0.74, 0.82, 0.88);
    }

    // Subtle morning shore-grass wildflowers near the cypress & shelter
    for (int f = 0; f < 6; ++f) {
        float ff = float(f);
        vec2 fp = floor(vec2(grid.x * (0.85 + ff * 0.022), horizonY - 26.0 - mod(ff * 3.0, 5.0)));
        if (length(pix - fp) < 0.85) col = vec3(0.96, 0.90, 0.72);
    }

    return col;
}

// ============================================================================
// 5. The Fishing Boat, Disciples, Overflowing Net & Peter Wading
// ============================================================================

vec3 renderFishingBoatAndMiraculousCatch(vec2 pix, vec2 boatC, vec2 netC, vec3 col) {
    // Gentle listing & bobbing of the boat weighted down by the catch
    float tilt = -0.10 + sin(iTime * 1.1) * 0.025;
    float bob = sin(iTime * 1.3) * 0.8;
    vec2 p = pix - (boatC + vec2(0.0, bob));
    float ct = cos(tilt), st = sin(tilt);
    vec2 rp = vec2(p.x * ct - p.y * st, p.x * st + p.y * ct);

    // 1) Mast & Half-furled Cream Sail
    if (abs(rp.x + 6.0) < 1.1 && rp.y >= 4.0 && rp.y <= 38.0) {
        col = vec3(0.32, 0.22, 0.15);
    }
    if (sdSegment(rp, vec2(-22.0, 32.0), vec2(12.0, 33.0)) < 0.9) {
        col = vec3(0.36, 0.24, 0.16);
    }
    // Furled cream canvas bundle along the yardarm
    if (rp.x >= -20.0 && rp.x <= 10.0 && rp.y >= 28.5 && rp.y <= 33.0) {
        float fold = sin(rp.x * 0.45) * 0.8;
        if (rp.y >= 29.0 + fold) {
            col = mix(vec3(0.84, 0.78, 0.68), vec3(1.06, 0.96, 0.80), smoothstep(29.0, 33.0, rp.y));
        }
    }

    // 2) Disciples inside the boat hauling up the heavy fishing net (drawn before gunwale)
    for (int d = 0; d < 4; ++d) {
        float fd = float(d);
        vec2 dPos = vec2(-18.0 + fd * 10.5, 6.0);
        vec2 dp = rp - dPos;
        if (dp.y >= 0.0 && dp.y <= 14.0 && abs(dp.x) <= 4.0) {
            col = d == 0 ? vec3(0.46, 0.28, 0.20)
                : (d == 1 ? vec3(0.24, 0.34, 0.46)
                : (d == 2 ? vec3(0.48, 0.40, 0.24) : vec3(0.38, 0.26, 0.34)));
        }
        if (length(dp - vec2(0.5, 16.5)) < 2.5) {
            col = vec3(0.84, 0.68, 0.56);
        }
        // Arms straining toward the right side where the net is being hauled
        if (sdSegment(dp, vec2(2.0, 11.0), vec2(7.0, 6.0)) < 1.1) {
            col = vec3(0.82, 0.66, 0.54);
        }
    }

    // Wooden steering oar / rudder trailing off the stern
    if (sdSegment(rp, vec2(-24.0, 5.0), vec2(-36.0, -7.0)) < 1.05) {
        col = vec3(0.34, 0.22, 0.14);
    }

    // 3) Carved Wooden Boat Hull & Ribs
    if (rp.y >= -6.0 && rp.y <= 7.0) {
        float hullW = mix(24.0, 33.0, clamp((rp.y + 6.0) / 13.0, 0.0, 1.0));
        if (abs(rp.x) <= hullW) {
            float plank = mod(floor(rp.y + 6.0), 3.0) < 0.8 ? 0.82 : 1.0;
            vec3 wood = mix(vec3(0.24, 0.15, 0.11), vec3(0.44, 0.28, 0.18), smoothstep(-6.0, 7.0, rp.y)) * plank;
            // Warm sunrise rim on the gunwale
            if (rp.y > 5.2) wood = vec3(0.58, 0.40, 0.24);
            col = wood;
        }
    }

    // 4) Hanging Stern Lantern glowing softly from the night's work
    vec2 lanP = rp - vec2(-29.0, 9.5);
    float lFlk = 0.85 + 0.15 * sin(iTime * 6.5);
    col += vec3(1.18, 0.74, 0.26) * exp(-length(lanP) / 10.0) * 0.24 * lFlk;
    if (abs(lanP.x) <= 1.3 && abs(lanP.y) <= 1.8) {
        col = vec3(1.30, 1.02, 0.44) * lFlk;
    }

    // 5) The Overflowing Fishing Net Packed with Shimmering Silver Fish!
    vec2 np = pix - netC;
    float dNet = sdEllipse(np, vec2(17.0, 10.5));
    // Rope lines from the disciples' hands down to the bulging net
    if (sdSegment(pix, boatC + vec2(14.0, 10.0), netC + vec2(-10.0, 4.0)) < 0.75 ||
        sdSegment(pix, boatC + vec2(22.0, 8.0), netC + vec2(8.0, 5.0)) < 0.75) {
        col = vec3(0.68, 0.56, 0.38);
    }

    if (dNet < 0.0) {
        // Woven net lattice + packed shimmering silver-blue fish inside
        vec2 fishCell = floor(np * 0.36);
        float fr = hash12(fishCell + vec2(2.1, 8.4));
        float glint = 0.80 + 0.25 * sin(iTime * 3.8 + fr * 24.0);
        vec3 fishCol = fr > 0.42
            ? vec3(0.86, 0.94, 1.04) * glint
            : vec3(0.52, 0.68, 0.82) * glint;
        // Sunrise golden highlight on the upper-right fish scales
        fishCol += vec3(0.32, 0.24, 0.10) * smoothstep(-8.0, 12.0, np.y);
        // Dark criss-cross net mesh lines over the fish
        float meshA = abs(fract((np.x + np.y) * 0.24) - 0.5);
        float meshB = abs(fract((np.x - np.y) * 0.24) - 0.5);
        if (meshA < 0.08 || meshB < 0.08) {
            fishCol = mix(fishCol, vec3(0.32, 0.26, 0.18), 0.68);
        }
        col = fishCol;
    }

    // Splashing water droplets & leaping silver fish sparkles around the bulging net
    for (int sp = 0; sp < 8; ++sp) {
        float fsp = float(sp);
        float life = mod(iTime * 0.75 + fsp * 0.19, 1.0);
        vec2 spPos = netC + vec2((hash11(fsp * 5.3) - 0.5) * 26.0, 6.0 - life * 11.0 + sin(life * PI) * 4.0);
        if (length(pix - floor(spPos)) < 0.72) {
            col += vec3(1.06, 1.12, 1.18) * sin(life * PI) * 0.80;
        }
    }

    // Floating wooden cork buoys bobbing along the upper rim of the net
    for (int c = 0; c < 4; ++c) {
        float fc = float(c);
        vec2 cPos = netC + vec2(-12.0 + fc * 7.5, 8.0 + sin(iTime * 2.4 + fc * 1.3) * 0.8);
        if (length(pix - floor(cPos)) < 1.25) {
            col = vec3(0.54, 0.36, 0.20);
        }
    }

    return col;
}

vec3 renderPeterSwimming(vec2 pix, vec2 peterPos, vec3 col) {
    // Peter swimming horizontally through the water toward Jesus on the beach!
    float bob = sin(iTime * 3.2) * 0.5;
    vec2 p = (pix - (peterPos + vec2(0.0, bob))) * 0.76;
    if (abs(p.x) > 22.0 || p.y < -6.0 || p.y > 10.0) return col;

    // V-shaped swimming wake & foam ripples trailing behind Peter to the left
    if (p.x < 4.0 && p.x > -20.0) {
        float wakeY = abs(p.y) - (-p.x * 0.22 + 1.2);
        if (abs(wakeY) < 0.75) {
            col = mix(col, vec3(0.76, 0.86, 0.92), 0.52 * smoothstep(-20.0, 2.0, p.x));
        }
    }

    // Kicking splash droplets behind Peter's feet (left side)
    for (int k = 0; k < 5; ++k) {
        float fk = float(k);
        float life = mod(iTime * 1.1 + fk * 0.23, 1.0);
        vec2 kp = vec2(-9.5 - life * 5.0, sin(life * PI) * 2.8 + (fk - 2.0) * 0.4);
        if (length(p - kp) < 0.72) {
            col = mix(col, vec3(0.90, 0.96, 1.00), sin(life * PI) * 0.75);
        }
    }

    // Horizontal swimming torso & wet tunic just at the waterline
    if (sdEllipse(p - vec2(-2.0, 0.8), vec2(6.5, 2.1)) < 0.0) {
        col = p.x < -4.0 ? vec3(0.28, 0.34, 0.42) : vec3(0.46, 0.30, 0.22);
    }

    // Animated forward-reaching swimming arm stroking through the water
    float stroke = sin(iTime * 4.2);
    vec2 handP = vec2(7.5 + stroke * 2.5, 1.5 + max(0.0, -stroke) * 2.0);
    if (sdSegment(p, vec2(2.5, 1.8), handP) < 1.0) {
        col = vec3(0.84, 0.68, 0.56);
    }

    // Head & wet beard raised forward facing the shore
    if (length(p - vec2(5.2, 3.2)) < 2.3) {
        col = vec3(0.84, 0.68, 0.56);
    }
    if (length(p - vec2(4.4, 3.8)) < 2.4 && p.x < 5.0) {
        col = vec3(0.32, 0.28, 0.26);
    }

    // Crisp white foam collar right where Peter's chest & arm break the surface
    if (abs(p.y) < 0.85 && p.x > -7.0 && p.x < 9.0 && vnoise(pix * 0.7 + iTime) > 0.45) {
        col = mix(col, vec3(0.86, 0.92, 0.94), 0.65);
    }

    return col;
}

// ============================================================================
// 6. Sea Gulls, Dawn Dust Motes & Atmospheric Polish
// ============================================================================

vec3 renderGullsAndDawnMotes(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Galilean sea gulls gliding over the morning lake
    for (int i = 0; i < 5; ++i) {
        float fi = float(i);
        float gx = mod(iTime * (7.0 + fi * 1.6) + fi * 48.0, grid.x + 40.0) - 20.0;
        float gy = horizonY + 18.0 + fi * 9.0 + sin(iTime * 1.9 + fi * 1.7) * 3.0;
        vec2 bp = pix - floor(vec2(gx, gy));
        float fl = sin(iTime * 6.2 + fi * 2.1) > 0.0 ? 0.62 : -0.30;
        if (abs(bp.x) <= 2.5 && abs(bp.y - abs(bp.x) * fl) < 0.72) {
            col = vec3(1.16, 1.10, 0.98);
        }
    }

    // Tiny golden dragonfly / kingfisher skimming over the reeds in the bottom-right
    vec2 kfPos = floor(vec2(grid.x * 0.88 + sin(iTime * 1.9) * 10.0, 24.0 + cos(iTime * 2.5) * 2.5));
    if (length(pix - kfPos) < 1.1) {
        col = vec3(0.32, 0.74, 0.86);
    }

    // Soft golden morning pollen / light motes drifting across the shore & air
    for (int m = 0; m < 22; ++m) {
        float fm = float(m);
        float mx = mod(hash11(fm * 8.1) * grid.x + iTime * (1.8 + hash11(fm * 3.7) * 1.6), grid.x);
        float my = mod(hash11(fm * 5.3) * grid.y * 0.85 + sin(iTime * 0.8 + fm) * 3.0, grid.y * 0.85);
        if (length(pix - floor(vec2(mx, my))) < 0.72) {
            float tw = 0.60 + 0.40 * sin(iTime * 2.2 + fm * 1.7);
            col += vec3(1.24, 1.02, 0.62) * tw * 0.62;
        }
    }

    return col;
}

// ============================================================================
// 7. Main Shader Entry
// ============================================================================

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 232.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);

    float horizonY = floor(grid.y * 0.52);
    vec2 sunP = floor(vec2(grid.x * 0.62 - mouse.x * 2.5, horizonY + 12.0));
    vec2 boatC = floor(vec2(grid.x * 0.25, horizonY - 26.0));
    vec2 netC  = floor(vec2(grid.x * 0.35, horizonY - 33.0));

    // 1) DAWN SKY, SUN, CLOUDS & DISTANT SHORE
    vec3 col = renderDawnSky(pix, grid, horizonY, sunP);
    col = renderDistantShoreAndHills(pix, grid, horizonY, sunP, col);

    // 2) SEA OF GALILEE & SANDY SHORELINE
    col = renderSeaOfGalilee(pix, grid, horizonY, sunP, boatC, netC, col);
    col = renderGalileanShore(pix, grid, horizonY, col);

    // 3) FISHING BOAT, DISCIPLES, OVERFLOWING NET & PETER SWIMMING
    col = renderFishingBoatAndMiraculousCatch(pix, boatC, netC, col);
    vec2 peterPos = floor(vec2(grid.x * 0.51, horizonY - 38.0));
    col = renderPeterSwimming(pix, peterPos, col);

    // 4) JESUS ON SHORE, CHARCOAL CAMPFIRE, ROASTING FISH & BREAD, BASKETS & REEDS
    col = renderCoastalPierAndSkiff(pix, grid, horizonY, col);
    vec2 fireC = floor(vec2(grid.x * 0.72, 42.0));
    col = renderShoreCampfireAndFood(pix, fireC, col);
    vec2 jesusPos = floor(vec2(grid.x * 0.79, 44.0));
    col = renderJesusOnShore(pix, jesusPos, col);
    col = renderShorePropsAndReeds(pix, grid, horizonY, col);
    col = renderCoastalTreesAndWildlife(pix, grid, horizonY, col);

    // 5) SEA GULLS & MORNING MOTES
    col = renderGullsAndDawnMotes(pix, grid, horizonY, col);

    // Gentle vignette & ACES soft tone mapping
    float vig = 1.0 - smoothstep(0.44, 0.98, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.82 + 0.18 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
