// La Transfiguración (Monte Tabor)
// High-altitude twilight vista on the rocky summit of Mount Tabor overlooking the misty
// Jezreel Valley: Jesus in dazzling radiant white robes at the center, Moses holding the
// Tablets of the Law on the left, Elijah in prophet's mantle on the right, a luminous
// descending cloud overhead, and Peter, James & John kneeling in awe in the foreground.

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
        p = rot * p * 2.03 + vec2(13.7, 29.3);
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
// 2. Twilight Sky, Stars, Crescent Moon & Luminous Cloud
// ============================================================================

vec3 renderTwilightSky(vec2 pix, vec2 grid, vec2 gloryC, vec2 mouse) {
    float yNorm = clamp(pix.y / grid.y, 0.0, 1.0);

    vec3 skyHoriz = vec3(0.46, 0.30, 0.44);
    vec3 skyMid   = vec3(0.18, 0.16, 0.36);
    vec3 skyTop   = vec3(0.06, 0.07, 0.18);

    vec3 sky = mix(skyHoriz, skyMid, smoothstep(0.18, 0.52, yNorm));
    sky = mix(sky, skyTop, smoothstep(0.48, 0.96, yNorm));

    // Subtle warm sunset afterglow low on the far-left western horizon
    float westGlow = exp(-length((pix - vec2(grid.x * 0.15, grid.y * 0.24)) * vec2(0.45, 1.25)) / 55.0);
    sky += vec3(0.42, 0.22, 0.18) * westGlow;

    // Faint Milky Way / twilight nebula band arching diagonally across the upper sky
    float mwBand = exp(-pow((pix.y / grid.y - (0.58 + (pix.x / grid.x - 0.5) * 0.38)) * 4.5, 2.0));
    float mwNoise = fbm(pix * 0.035 + vec2(4.2, 8.7));
    sky += vec3(0.11, 0.10, 0.22) * mwBand * smoothstep(0.32, 0.78, mwNoise);

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(sky + sb, 0.0, 1.2) * 22.0 + 0.5) / 22.0;

    // Twinkling twilight stars in the upper sky
    if (yNorm > 0.38) {
        vec2 starCell = floor(pix * 0.25);
        float sr = hash12(starCell + vec2(17.3, 9.1));
        if (sr > 0.982 && length(fract(pix * 0.25) - 0.5) < 0.26) {
            float tw = 0.50 + 0.50 * sin(iTime * 2.1 + sr * 45.0);
            float starFade = smoothstep(0.38, 0.72, yNorm);
            vec3 sCol = sr > 0.993 ? vec3(1.05, 0.96, 0.78) : vec3(0.78, 0.86, 1.05);
            col += sCol * tw * starFade * 0.65;
        }
    }

    // Occasional gentle shooting star high in the upper-right twilight sky
    float shootCycle = mod(iTime * 0.14, 1.0);
    if (shootCycle < 0.18) {
        float st = shootCycle / 0.18;
        vec2 shHead = floor(vec2(grid.x * (0.86 - st * 0.16), grid.y * (0.90 - st * 0.09)));
        vec2 shTail = shHead + vec2(12.0, 6.5);
        float dSh = sdSegment(pix, shHead, shTail);
        if (dSh < 0.75) {
            float along = 1.0 - clamp(length(pix - shHead) / 14.0, 0.0, 1.0);
            col += vec3(1.18, 1.14, 0.96) * along * sin(st * PI) * 0.85;
        }
    }

    // Thin silver crescent moon high on the upper-left sky
    vec2 moonC = floor(vec2(grid.x * 0.16 - mouse.x * 1.5, grid.y * 0.83));
    float dMoon = length(pix - moonC);
    float dShadow = length(pix - (moonC + vec2(2.6, 1.2)));
    col += vec3(0.42, 0.48, 0.72) * exp(-dMoon / 18.0) * 0.24;
    if (dMoon < 6.2 && dShadow > 5.4) {
        col = vec3(1.12, 1.14, 1.02);
    }

    // High distant wispy night clouds
    for (int c = 0; c < 4; ++c) {
        float fc = float(c);
        float cx = mod(fc * 95.0 + iTime * (0.9 + fc * 0.22), grid.x + 80.0) - 40.0;
        float cy = grid.y * (0.58 + fc * 0.08);
        vec2 cp = pix - floor(vec2(cx, cy));
        float dC = min(
            sdEllipse(cp, vec2(22.0, 4.2)),
            sdEllipse(cp - vec2(12.0, 1.0), vec2(14.0, 3.2))
        );
        if (dC < 0.0) {
            col = mix(col, vec3(0.24, 0.22, 0.40), 0.45);
        }
    }

    return col;
}

vec3 renderLuminousCloud(vec2 pix, vec2 grid, vec2 gloryC, vec3 col) {
    // The bright overshadowing cloud of the Transfiguration above Jesus, Moses & Elijah
    vec2 cloudC = gloryC + vec2(0.0, 56.0);
    vec2 cp = pix - cloudC;
    float breathe = sin(iTime * 0.9) * 1.2;

    // Soft crepuscular rays fanning gently downward from the cloud toward the summit
    if (pix.y < cloudC.y + 10.0) {
        vec2 rayD = pix - (cloudC + vec2(0.0, 8.0));
        float ang = atan(rayD.x, max(1.0, -rayD.y));
        float fan = pow(max(0.0, cos(ang * 7.0 + sin(iTime * 0.22) * 0.25)), 5.0);
        float mask = exp(-abs(ang) * 1.7) * exp(-length(rayD) / 115.0);
        float pulse = 0.88 + 0.12 * sin(iTime * 0.75);
        col += vec3(1.18, 1.06, 0.76) * fan * mask * 0.18 * pulse;

        // Subtle descending light arcs echoing the Voice from the Cloud
        float arcR = length(rayD * vec2(0.68, 1.05));
        float arcMask = exp(-abs(ang) * 1.85);
        for (int va = 0; va < 2; ++va) {
            float vPhase = mod(iTime * 0.15 + float(va) * 0.5, 1.0);
            float targetR = mix(12.0, 72.0, vPhase);
            float ring = exp(-pow((arcR - targetR) / 2.2, 2.0));
            col += vec3(1.22, 1.14, 0.84) * ring * arcMask * sin(vPhase * PI) * 0.12;
        }
    }

    // Layered pixel-art luminous cloud puffs with organic fbm edge sculpting
    float dCloud = min(
        sdEllipse(cp, vec2(48.0 + breathe, 13.5)),
        min(
            sdEllipse(cp - vec2(-32.0, -2.5), vec2(24.0, 10.5)),
            min(
                sdEllipse(cp - vec2(32.0, -2.5), vec2(24.0, 10.5)),
                min(
                    sdEllipse(cp - vec2(-15.0, 7.5), vec2(22.0, 9.5)),
                    sdEllipse(cp - vec2(16.0, 7.5), vec2(22.0, 9.5))
                )
            )
        )
    );
    dCloud += (fbm(pix * 0.09 + vec2(iTime * 0.04, 0.0)) - 0.5) * 0.42;

    // Outer celestial glow around the cloud
    float cloudGlow = exp(-max(0.0, dCloud) * 8.0);
    col += vec3(1.14, 1.04, 0.78) * cloudGlow * 0.24;

    if (dCloud < 0.0) {
        float cl = clamp(-dCloud * 1.4, 0.0, 1.0);
        float bottomLit = smoothstep(14.0, -10.0, cp.y);
        vec3 cTop  = vec3(0.72, 0.74, 0.92);
        vec3 cMid  = vec3(1.04, 1.00, 0.92);
        vec3 cGold = vec3(1.28, 1.20, 0.94);
        vec3 cloudBase = cl > 0.55 ? mix(cTop, cGold, bottomLit)
                       : (cl > 0.25 ? mix(cMid, cGold, bottomLit * 0.85) : cGold);
        float dither = (bayer4(pix) - 0.5) * 0.14;
        if (cl > 0.16 || cl + dither > 0.10) {
            col = mix(col, cloudBase, smoothstep(0.0, 0.28, cl) * 0.88);
        }
    }

    return col;
}

// ============================================================================
// 3. Jezreel Valley Panorama & Distant Village Lights
// ============================================================================

vec3 renderJezreelValley(vec2 pix, vec2 grid, vec2 gloryC, vec3 col) {
    // Far mountain range across the Jezreel Valley
    float farH = grid.y * 0.36 + 14.0 * sin(pix.x * 0.020 + 0.6) + 6.0 * cos(pix.x * 0.048);
    if (pix.y < farH) {
        float haze = smoothstep(farH, farH - 22.0, pix.y);
        vec3 mCol = mix(vec3(0.20, 0.18, 0.32), vec3(0.12, 0.12, 0.24), haze);
        // Subtle snow-capped distant Mount Hermon peak on the far upper-right horizon
        if (pix.x > grid.x * 0.72 && pix.y > farH - 3.5) {
            mCol = mix(mCol, vec3(0.58, 0.62, 0.78), 0.45);
        }
        col = mCol;
    }

    // Mid-distance Galilean hills flanking the valley below Mount Tabor
    float midH = grid.y * 0.29 + 11.0 * sin(pix.x * 0.032 + 2.1) + 4.5 * sin(pix.x * 0.08);
    if (pix.y < midH) {
        float tex = (vnoise(pix * 0.16) - 0.5) * 0.04;
        vec3 hCol = mix(vec3(0.13, 0.14, 0.24), vec3(0.08, 0.09, 0.17), smoothstep(midH, midH - 25.0, pix.y));
        col = hCol + vec3(tex);

        // Faint winding Kishon stream glinting in the dark valley below
        float streamX = grid.x * 0.22 + sin(pix.y * 0.12) * 14.0;
        if (pix.y < midH - 6.0 && abs(pix.x - streamX) < 1.8) {
            float glint = 0.85 + 0.15 * sin(pix.y * 0.5 + iTime * 2.2);
            col = mix(col, vec3(0.32, 0.36, 0.52) * glint, 0.55);
        }

        // Tiny silhouette of two mountain sheep / ibex grazing on the far-left ridge
        for (int sh = 0; sh < 2; ++sh) {
            float fsh = float(sh);
            vec2 shPos = floor(vec2(grid.x * (0.045 + fsh * 0.025), midH + 0.5));
            if (sdEllipse(pix - shPos, vec2(2.2, 1.3)) < 0.0) {
                col = vec3(0.10, 0.10, 0.16);
            }
        }

        // Tiny warm twinkling village/shepherd lights down in the valley
        for (int v = 0; v < 7; ++v) {
            float fv = float(v);
            vec2 vPos = floor(vec2(grid.x * (0.08 + fv * 0.13), midH - 8.0 - hash11(fv * 4.7) * 12.0));
            if (abs(vPos.x - gloryC.x) > 54.0 && length(pix - vPos) < 0.75) {
                float flk = 0.72 + 0.28 * sin(iTime * 3.8 + fv * 2.5);
                col += vec3(1.12, 0.74, 0.30) * flk * 0.80;
            }
        }

        // Faint valley road winding along the foot of the far hills
        float roadY = midH - 15.0 + sin(pix.x * 0.04) * 3.0;
        if (abs(pix.y - roadY) < 0.9 && pix.x > grid.x * 0.24 && pix.x < grid.x * 0.76) {
            col = mix(col, vec3(0.24, 0.22, 0.32), 0.45);
        }
    }

    // Soft valley mist bank drifting slowly below the summit cliff
    float mistBand = exp(-abs(pix.y - grid.y * 0.24) / 8.5);
    float mistN = fbm(vec2(pix.x * 0.025 + iTime * 0.05, pix.y * 0.06));
    col = mix(col, vec3(0.28, 0.28, 0.44), mistBand * smoothstep(0.42, 0.78, mistN) * 0.38);

    // Distant Galilean hillside village cluster on the left valley slope
    float vilBaseX = grid.x * 0.16;
    float vilBaseY = grid.y * 0.29 + 5.0;
    for (int h = 0; h < 4; ++h) {
        float fh = float(h);
        vec2 hp = pix - floor(vec2(vilBaseX + fh * 8.5, vilBaseY - mod(fh, 2.0) * 2.0));
        if (abs(hp.x) <= 3.2 && hp.y >= 0.0 && hp.y <= 4.5) {
            col = vec3(0.14, 0.13, 0.20);
            if (abs(hp.x) < 0.8 && abs(hp.y - 2.0) < 0.8) {
                float wFlick = 0.75 + 0.25 * sin(iTime * 3.1 + fh * 2.2);
                col = vec3(1.14, 0.76, 0.32) * wFlick;
            }
        }
    }

    // Distant ancient stone watchtower ruin on the right valley spur
    vec2 twBase = floor(vec2(grid.x * 0.81, grid.y * 0.29 + 3.0));
    vec2 tp = pix - twBase;
    if (abs(tp.x) <= 3.5 && tp.y >= 0.0 && tp.y <= 9.0) {
        vec3 twC = vec3(0.13, 0.12, 0.20);
        if (tp.y > 7.5 && mod(floor(tp.x + 4.0), 2.0) < 0.5) twC = col;
        col = twC;
    }

    // Silent nighthawk / owl gliding slowly across the distant valley
    float birdX = mod(iTime * 4.5 + 30.0, grid.x);
    float birdY = grid.y * 0.37 + sin(iTime * 1.4) * 3.0;
    vec2 bp = pix - floor(vec2(birdX, birdY));
    float wing = sin(iTime * 4.8) > 0.0 ? 0.55 : -0.35;
    if (abs(bp.x) <= 2.8 && abs(bp.y - abs(bp.x) * wing) < 0.65) {
        col = vec3(0.10, 0.10, 0.18);
    }

    return col;
}

// ============================================================================
// 4. Mount Tabor Summit Terrain, Rocks, Trees & Wildflowers
// ============================================================================

float getSummitHeight(float x, vec2 grid) {
    float centerFlat = exp(-pow((x - grid.x * 0.50) / (grid.x * 0.28), 2.0));
    float baseH = grid.y * 0.27 + centerFlat * 16.0;
    float crags = 4.5 * sin(x * 0.045) + 2.2 * cos(x * 0.13);
    return floor(baseH + crags * (1.0 - centerFlat * 0.65));
}

vec3 renderMountTaborSummit(vec2 pix, vec2 grid, vec2 gloryC, vec3 col) {
    float sumH = getSummitHeight(pix.x, grid);
    if (pix.y > sumH) return col;

    float depth = sumH - pix.y;
    float strata = vnoise(vec2(pix.x * 0.06, pix.y * 0.22));
    float rough = (vnoise(pix * 0.34) - 0.5) * 0.06;

    // Dark limestone summit rock & highland turf with chiseled horizontal rock ledges
    vec3 turfCol = mix(vec3(0.14, 0.20, 0.14), vec3(0.08, 0.12, 0.10), smoothstep(0.0, 10.0, depth));
    vec3 rockCol = mix(vec3(0.18, 0.16, 0.20), vec3(0.08, 0.07, 0.11), smoothstep(6.0, 48.0, depth));
    rockCol *= 0.85 + 0.30 * strata;
    if (depth > 8.0 && mod(floor(pix.y + sin(pix.x * 0.05) * 2.5), 11.0) < 1.2) {
        rockCol *= 1.22;
    }

    vec3 ground = depth < 6.5 ? mix(turfCol, rockCol, smoothstep(2.0, 6.5, depth)) : rockCol;
    ground += vec3(rough);

    // Winding stone summit trail climbing from the bottom-right foreground
    float trailX = grid.x * 0.66 - (sumH - pix.y) * 0.35 + sin(pix.y * 0.12) * 4.0;
    float trailW = mix(10.0, 4.5, clamp(pix.y / sumH, 0.0, 1.0));
    if (abs(pix.x - trailX) < trailW && depth > 3.0) {
        vec3 tCol = vec3(0.22, 0.19, 0.20) + vec3((vnoise(pix * 0.45) - 0.5) * 0.05);
        // Carved flat stone steps along the steep climb
        if (mod(pix.y, 6.0) < 1.2) tCol *= 0.74;
        if (abs(pix.x - trailX) > trailW - 1.4) tCol *= 0.80;
        ground = mix(ground, tCol, 0.72);
    }

    // Low ruined dry-stone shepherd wall on the far-left mountain slope
    if (pix.x >= grid.x * 0.13 && pix.x <= grid.x * 0.24 && depth >= 3.0 && depth <= 9.0) {
        float brick = abs(fract(pix.x * 0.16 + floor(pix.y * 0.4) * 0.5) - 0.5);
        vec3 wallC = vec3(0.20, 0.18, 0.22);
        if (brick < 0.07 || abs(fract(pix.y * 0.4) - 0.5) < 0.08) wallC *= 0.72;
        ground = wallC;
    }

    // Subtle shadowed limestone cliff ledge & crevice near the bottom-left foreground
    vec2 ledgeP = pix - vec2(grid.x * 0.18, 12.0);
    if (sdEllipse(ledgeP, vec2(24.0, 6.0)) < 0.0) {
        ground *= 0.62;
    }

    // Raised limestone plateau rock under Jesus's feet
    vec2 daisP = pix - vec2(gloryC.x, sumH - 1.0);
    if (sdEllipse(daisP, vec2(26.0, 6.5)) < 0.0) {
        vec3 dCol = mix(vec3(0.24, 0.22, 0.26), vec3(0.38, 0.36, 0.40), smoothstep(-6.0, 4.0, daisP.y));
        ground = dCol + vec3(rough);
    }

    // Brilliant white-gold light pool cast by the Transfiguration onto the summit rocks
    float gloryPool = exp(-length((pix - vec2(gloryC.x, sumH - 4.0)) * vec2(0.42, 1.15)) / 36.0);
    float gPulse = 0.90 + 0.10 * sin(iTime * 1.1);
    ground += vec3(1.12, 1.04, 0.80) * gloryPool * 0.42 * gPulse;

    // Subtle rock crevices & cliff strata cracks
    if (depth > 10.0 && abs(vnoise(vec2(pix.x * 0.11, pix.y * 0.05)) - 0.5) < 0.03) {
        ground *= 0.72;
    }

    // Damp moss patches clinging to shaded lower cliff shelves
    if (depth > 14.0 && vnoise(pix * 0.18 + vec2(7.1, 3.3)) > 0.68) {
        ground = mix(ground, vec3(0.08, 0.15, 0.10), 0.42);
    }

    // Subtle starry-twilight ambient bounce on the upper cliff rim
    if (depth < 4.0) {
        ground += vec3(0.04, 0.04, 0.08) * (1.0 - depth / 4.0);
    }

    return ground;
}

vec3 renderSummitFloraAndBoulders(vec2 pix, vec2 grid, vec2 gloryC, vec3 col) {
    // Gnarled Tabor Oak on the far-left cliff edge
    float leftSumH = getSummitHeight(grid.x * 0.10, grid);
    vec2 oakBase = floor(vec2(grid.x * 0.10, leftSumH - 2.0));
    if (pix.y >= oakBase.y && pix.y <= oakBase.y + 22.0) {
        float tX = oakBase.x + sin((pix.y - oakBase.y) * 0.22) * 2.0;
        if (abs(pix.x - tX) < mix(2.6, 1.3, (pix.y - oakBase.y) / 22.0)) {
            col = vec3(0.16, 0.12, 0.11);
        }
    }
    vec2 oakCrown = oakBase + vec2(0.0, 25.0);
    float oakSway = sin(iTime * 1.2 + pix.y * 0.1) * 0.7;
    float dOak = min(
        sdEllipse(pix - (oakCrown + vec2(oakSway, 0.0)), vec2(15.0, 8.5)),
        min(
            sdEllipse(pix - (oakCrown + vec2(-9.0 + oakSway, -2.5)), vec2(8.5, 6.0)),
            sdEllipse(pix - (oakCrown + vec2(9.0 + oakSway, -2.0)), vec2(9.0, 6.2))
        )
    );
    if (dOak < 0.0) {
        float leafN = vnoise(pix * 0.42);
        vec3 oCol = mix(vec3(0.09, 0.16, 0.11), vec3(0.18, 0.28, 0.17), leafN);
        // Radiance rim light facing Jesus on the right side of the oak canopy
        float rim = smoothstep(0.0, 14.0, pix.x - oakCrown.x);
        oCol += vec3(0.45, 0.42, 0.30) * rim * 0.45;
        col = oCol;
    }

    // Mountain Cypress on the far-right ridge
    float rightSumH = getSummitHeight(grid.x * 0.89, grid);
    vec2 cyBase = floor(vec2(grid.x * 0.89, rightSumH - 2.0));
    float cyY = pix.y - cyBase.y;
    if (cyY >= 0.0 && cyY <= 44.0) {
        float cySway = sin(iTime * 1.3 + cyY * 0.08) * 0.8 * (cyY / 44.0);
        float cyW = 6.2 * sin(pow(clamp(cyY / 44.0, 0.0, 1.0), 0.72) * PI);
        float dx = pix.x - (cyBase.x + cySway);
        if (abs(dx) <= cyW) {
            float rimLeft = smoothstep(cyW, -cyW, dx);
            col = mix(vec3(0.07, 0.13, 0.10), vec3(0.24, 0.30, 0.22), rimLeft * 0.65);
        }
    }

    // Foreground & midground sculpted limestone boulders with glory rim-lighting
    for (int b = 0; b < 5; ++b) {
        float fb = float(b);
        float bx = grid.x * (b == 0 ? 0.19 : (b == 1 ? 0.26 : (b == 2 ? 0.75 : (b == 3 ? 0.83 : 0.64))));
        float by = getSummitHeight(bx, grid) - (b == 4 ? 14.0 : 4.0);
        vec2 bPos = floor(vec2(bx, by));
        vec2 bRad = b == 1 || b == 2 ? vec2(10.5, 6.2) : vec2(7.5, 4.8);
        vec2 bp = pix - bPos;
        if (sdEllipse(bp, bRad) < 0.0) {
            float bn = (vnoise(pix * 0.32) - 0.5) * 0.06;
            vec3 bCol = mix(vec3(0.09, 0.08, 0.12), vec3(0.22, 0.20, 0.24), smoothstep(-bRad.y, bRad.y, bp.y));
            float toCenter = sign(gloryC.x - bx);
            float rim = smoothstep(0.0, bRad.x, bp.x * toCenter) * smoothstep(-2.0, bRad.y, bp.y);
            bCol += vec3(0.75, 0.68, 0.48) * rim * 0.55;
            col = bCol + vec3(bn);
        }
    }

    // Swaying mountain grass tufts & purple/white/gold wildflowers across the summit
    for (int g = 0; g < 18; ++g) {
        float fg = float(g);
        float gx = grid.x * (0.06 + fg * 0.052) + hash11(fg * 3.1) * 4.0;
        float gy = getSummitHeight(gx, grid) - 1.0 - mod(fg, 3.0) * 3.0;
        float sway = sin(iTime * 1.9 + fg * 1.4) * 0.9;
        if (pix.y >= gy && pix.y <= gy + 5.0 && abs(pix.x - (gx + sway * ((pix.y - gy) / 5.0))) < 0.75) {
            col = vec3(0.14, 0.24, 0.14);
        }
        if (mod(fg, 2.0) < 0.5 && length(pix - vec2(gx + sway, gy + 5.2)) < 1.15) {
            col = mod(fg, 4.0) < 1.0 ? vec3(0.95, 0.92, 0.80) : vec3(0.68, 0.52, 0.86);
        }
    }

    return col;
}

// ============================================================================
// 5. Transfigured Jesus, Moses, Elijah & the Three Apostles
// ============================================================================

vec3 renderTransfiguredJesus(vec2 pix, vec2 basePos, vec3 col) {
    float breath = sin(iTime * 1.4) * 0.45;
    vec2 p = pix - basePos;
    p.y -= breath * 0.35;

    // Blazing white-gold divine radiance around Jesus ("resplandeciente como la luz")
    float pulse = 0.92 + 0.08 * sin(iTime * 1.6);
    float dAura = length((p - vec2(0.0, 24.0)) * vec2(0.88, 0.68));
    col += vec3(1.26, 1.22, 1.08) * exp(-dAura / 26.0) * 0.58 * pulse;
    col += vec3(1.36, 1.32, 1.16) * exp(-dAura / 11.0) * 0.42 * pulse;

    // Subtle expanding glory ring behind Jesus
    float ringR = 19.0 + sin(iTime * 1.2) * 1.5;
    float ringD = abs(length(p - vec2(0.0, 25.0)) - ringR);
    if (ringD < 2.2) {
        col += vec3(1.24, 1.18, 0.92) * (1.0 - ringD / 2.2) * 0.22 * pulse;
    }

    if (p.y < -2.0 || p.y > 54.0 || abs(p.x) > 22.0) return col;

    // Dazzling snow-white robe & flowing mantle
    if (p.y >= 0.0 && p.y <= 38.0) {
        float t = clamp(p.y / 38.0, 0.0, 1.0);
        float w = mix(9.2, 5.2, t) + sin(iTime * 1.7 + p.y * 0.18) * 0.35 * (1.0 - t);
        if (abs(p.x) <= w) {
            float fold = sin(p.x * 1.15 + p.y * 0.14) * 0.06;
            vec3 whiteRobe = vec3(1.26, 1.24, 1.18) + vec3(fold);
            // Soft golden-white sash
            if (abs(p.y - 20.0) < 1.4) {
                whiteRobe = vec3(1.30, 1.20, 0.84);
            }
            col = whiteRobe;
        }
    }

    // Shoulders & radiant white mantle
    if (sdEllipse(p - vec2(0.0, 35.5), vec2(7.0, 4.5)) < 0.0) {
        col = vec3(1.28, 1.26, 1.20);
    }

    // Arms gently open in transfigured majesty
    for (int s = 0; s < 2; ++s) {
        float side = s == 0 ? -1.0 : 1.0;
        vec2 a0 = vec2(side * 4.5, 34.5);
        vec2 a1 = vec2(side * 12.5, 29.0 + sin(iTime * 1.3) * 0.5);
        if (sdSegment(p, a0, a1) < 1.7) {
            col = vec3(1.24, 1.22, 1.16);
        }
        if (length(p - a1) < 1.45) {
            col = vec3(1.16, 1.06, 0.94);
        }
    }

    // Radiant face & flowing hair
    vec2 headC = vec2(0.0, 43.0);
    vec2 hp = p - headC;
    if (length(hp * vec2(1.05, 0.95)) < 4.0) {
        col = vec3(1.20, 1.10, 0.96);
    }
    if (length((hp - vec2(0.0, 0.8)) * vec2(0.92, 0.95)) < 4.3 && (hp.y > 1.4 || abs(hp.x) > 2.4)) {
        col = vec3(0.46, 0.34, 0.24);
    }
    // Soft luminous halo behind Jesus's head
    col += vec3(1.30, 1.24, 0.96) * exp(-length(hp) / 6.5) * 0.35 * pulse;

    // Fine radiant light beams fanning softly from Jesus's shoulders & hands
    vec2 centerChest = vec2(0.0, 28.0);
    float dChest = length(p - centerChest);
    if (dChest > 3.0 && dChest < 48.0) {
        float ang = atan(p.y - centerChest.y, p.x - centerChest.x);
        float beam = pow(max(0.0, cos(ang * 8.0 + iTime * 0.25)), 8.0);
        col += vec3(1.24, 1.18, 0.88) * beam * exp(-dChest / 24.0) * 0.16 * pulse;
    }

    return col;
}

vec3 renderProphet(
    vec2 pix,
    vec2 basePos,
    float facingDir,
    vec3 robeCol,
    vec3 mantleCol,
    bool isMoses,
    vec2 gloryC,
    vec3 col
) {
    float breath = sin(iTime * 1.2 + (isMoses ? 0.5 : 2.1)) * 0.35;
    vec2 p = pix - basePos;
    p.y -= breath * 0.3;

    // Subtle soft aura around the prophet from standing in the cloud of glory
    float auraD = length((p - vec2(0.0, 20.0)) * vec2(0.95, 0.72));
    col += vec3(0.98, 0.92, 0.74) * exp(-auraD / 16.0) * 0.14;

    if (p.y < -1.0 || p.y > 46.0 || abs(p.x) > 16.0) return col;

    // Tunic & cloak
    if (p.y >= 0.0 && p.y <= 34.0) {
        float t = clamp(p.y / 34.0, 0.0, 1.0);
        float w = mix(7.6, 4.8, t);
        if (abs(p.x) <= w) {
            float rimLight = smoothstep(-w, w, p.x * facingDir);
            vec3 baseC = mix(robeCol, mantleCol, step(0.0, p.x * facingDir) * 0.65);
            baseC += vec3(0.45, 0.42, 0.30) * rimLight * 0.55;
            // Subtle woven hem stripe near the bottom of the robe
            if (p.y >= 1.5 && p.y <= 3.0) {
                baseC = mix(baseC, vec3(0.92, 0.82, 0.56), 0.45);
            }
            col = baseC;
        }
    }

    // Sandals peeking beneath the prophet's robe
    if (p.y >= -1.2 && p.y < 0.2 && (abs(p.x - 2.4) < 1.6 || abs(p.x + 2.4) < 1.6)) {
        col = vec3(0.24, 0.16, 0.12);
    }

    // Shoulders
    if (sdEllipse(p - vec2(0.0, 32.5), vec2(5.8, 3.8)) < 0.0) {
        col = mix(mantleCol, vec3(1.05, 0.98, 0.84), 0.25);
    }

    // Wooden prophet staff
    vec2 stBot = vec2(-facingDir * 7.5, 0.0);
    vec2 stTop = vec2(-facingDir * 6.5, 38.0);
    if (sdSegment(p, stBot, stTop) < 0.95) {
        col = vec3(0.36, 0.24, 0.16);
    }

    // Moses holds the two Stone Tablets of the Law; Elijah raises a hand in wonder
    if (isMoses) {
        vec2 tabP = p - vec2(facingDir * 5.2, 24.5);
        if (abs(tabP.x) <= 3.6 && tabP.y >= -4.2 && tabP.y <= 3.5) {
            if (abs(tabP.x) > 0.35) {
                col = vec3(0.68, 0.64, 0.58);
                if (mod(tabP.y, 2.0) < 0.7 && abs(tabP.x) < 3.0) col *= 0.80;
            }
        }
    } else {
        vec2 arm0 = vec2(facingDir * 3.5, 31.0);
        vec2 arm1 = vec2(facingDir * 8.5, 27.5);
        if (sdSegment(p, arm0, arm1) < 1.35) col = mantleCol;
        if (length(p - arm1) < 1.25) col = vec3(0.88, 0.72, 0.60);
    }

    // Head & white/grey beard
    vec2 headC = vec2(0.0, 39.0);
    vec2 hp = p - headC;
    if (length(hp * vec2(1.08, 0.95)) < 3.5) {
        col = vec3(0.88, 0.72, 0.60);
    }
    if (length(hp - vec2(facingDir * 1.1, -1.6)) < 2.2) {
        col = isMoses ? vec3(0.86, 0.84, 0.80) : vec3(0.58, 0.52, 0.48);
    }
    if (length((hp - vec2(-facingDir * 0.8, 0.7)) * vec2(0.95, 0.95)) < 3.8 &&
        (hp.y > 1.2 || hp.x * facingDir < -0.4)) {
        col = isMoses ? vec3(0.82, 0.80, 0.76) : vec3(0.42, 0.34, 0.28);
    }

    return col;
}

vec3 renderKneelingApostle(
    vec2 pix,
    vec2 basePos,
    float facingDir,
    vec3 tunicCol,
    bool shieldingEyes,
    vec3 col
) {
    vec2 p = pix - basePos;
    if (p.y < -2.0 || p.y > 30.0 || abs(p.x) > 14.0) return col;

    // Kneeling / crouched tunic silhouette
    if (p.y >= 0.0 && p.y <= 18.0) {
        float t = clamp(p.y / 18.0, 0.0, 1.0);
        float w = mix(8.8, 5.0, t);
        if (abs(p.x) <= w) {
            float topRim = smoothstep(0.0, 18.0, p.y);
            vec3 c = tunicCol * (0.72 + 0.35 * topRim);
            c += vec3(0.36, 0.34, 0.24) * topRim * 0.45;
            col = c;
        }
    }

    // Shoulders leaning slightly forward or back in awe
    if (sdEllipse(p - vec2(facingDir * 1.2, 16.5), vec2(5.5, 3.6)) < 0.0) {
        col = tunicCol * 1.08 + vec3(0.16, 0.14, 0.10);
    }

    // Head looking upward toward Jesus
    vec2 headC = vec2(facingDir * 2.0, 22.0);
    vec2 hp = p - headC;
    if (length(hp) < 3.2) {
        col = vec3(0.84, 0.68, 0.56);
    }
    if (length(hp - vec2(-facingDir * 0.9, 0.8)) < 3.5 && (hp.y > 1.0 || hp.x * facingDir < -0.5)) {
        col = vec3(0.24, 0.18, 0.15);
    }

    // Raised hand shielding eyes from the dazzling light
    if (shieldingEyes) {
        vec2 handP = headC + vec2(facingDir * 2.5, 1.2);
        if (sdSegment(p, vec2(facingDir * 3.8, 16.0), handP) < 1.15) {
            col = tunicCol * 1.15;
        }
        if (length(p - handP) < 1.2) col = vec3(0.86, 0.70, 0.58);
    }

    return col;
}

vec3 renderTravelGearOnRock(vec2 pix, vec2 grid, vec3 col) {
    // Small resting travel satchel, water gourd & walking staff beside the apostles
    float gx = floor(grid.x * 0.62);
    float gy = getSummitHeight(gx, grid) - 6.0;
    vec2 gp = pix - vec2(gx, gy);

    // Flat resting stone slab under the travel gear
    if (sdEllipse(gp - vec2(1.0, -2.5), vec2(8.5, 2.2)) < 0.0) {
        col = vec3(0.20, 0.18, 0.22);
    }

    // Satchel
    if (sdBox(gp, vec2(4.2, 2.8)) < 0.0) {
        col = vec3(0.32, 0.22, 0.15);
        if (abs(gp.y - 0.8) < 0.7) col = vec3(0.44, 0.30, 0.20);
    }
    // Water gourd next to the satchel
    if (length(gp - vec2(6.5, -0.5)) < 2.2) {
        col = vec3(0.46, 0.34, 0.20);
    }
    // Resting walking staff
    if (sdSegment(gp, vec2(-9.0, -2.5), vec2(11.0, 2.5)) < 0.72) {
        col = vec3(0.28, 0.18, 0.12);
    }

    // Small warm clay oil lantern resting on a flat rock near the summit trail
    vec2 lanPos = floor(vec2(grid.x * 0.70, getSummitHeight(grid.x * 0.70, grid) - 10.0));
    vec2 lp = pix - lanPos;
    float lanFlicker = 0.88 + 0.12 * sin(iTime * 7.2 + sin(iTime * 3.1));
    col += vec3(1.18, 0.72, 0.24) * exp(-length(lp - vec2(0.0, 3.0)) / 14.0) * 0.22 * lanFlicker;
    if (abs(lp.x) <= 2.2 && lp.y >= 0.0 && lp.y <= 4.5) {
        col = lp.y > 1.2 && lp.y < 3.6 && abs(lp.x) < 1.2
            ? vec3(1.32, 1.06, 0.48) * lanFlicker
            : vec3(0.24, 0.18, 0.14);
    }

    // Small stacked stone cairn marking the summit trail edge
    vec2 cairnBase = floor(vec2(grid.x * 0.74, getSummitHeight(grid.x * 0.74, grid) - 14.0));
    for (int c = 0; c < 4; ++c) {
        float fc = float(c);
        vec2 cp = pix - (cairnBase + vec2(0.0, fc * 2.3));
        vec2 cRad = vec2(4.2 - fc * 0.85, 1.3);
        if (sdEllipse(cp, cRad) < 0.0) {
            col = mix(vec3(0.16, 0.14, 0.18), vec3(0.30, 0.28, 0.30), smoothstep(-cRad.x, cRad.x, -cp.x));
        }
    }

    return col;
}

vec3 renderForegroundBushesAndFireflies(vec2 pix, vec2 grid, vec2 gloryC, vec3 col) {
    // Low mountain juniper shrubs clinging to the lower foreground cliff
    for (int s = 0; s < 5; ++s) {
        float fs = float(s);
        float sx = grid.x * (0.07 + fs * 0.21);
        float sy = 6.0 + mod(fs * 3.0, 7.0);
        vec2 sp = pix - floor(vec2(sx, sy));
        float sway = sin(iTime * 1.4 + fs * 1.7) * 0.4;
        float dShrub = min(
            sdEllipse(sp - vec2(sway, 0.0), vec2(9.0, 4.2)),
            sdEllipse(sp - vec2(5.0 + sway, -1.0), vec2(6.0, 3.2))
        );
        if (dShrub < 0.0) {
            float tex = vnoise(pix * 0.45);
            vec3 shCol = mix(vec3(0.06, 0.11, 0.09), vec3(0.13, 0.22, 0.14), tex);
            shCol += vec3(0.18, 0.16, 0.10) * smoothstep(-4.0, 4.0, sp.y);
            col = shCol;
        }
    }

    // Gentle twilight fireflies drifting low around the shrubs & lower cliff
    for (int f = 0; f < 14; ++f) {
        float ff = float(f);
        float fx = mod(hash11(ff * 9.7) * grid.x + sin(iTime * 0.6 + ff * 2.1) * 12.0, grid.x);
        float fy = 6.0 + hash11(ff * 4.3) * 32.0 + cos(iTime * 1.1 + ff * 1.9) * 3.5;
        if (length(pix - floor(vec2(fx, fy))) < 0.72) {
            float pulse = 0.35 + 0.65 * max(0.0, sin(iTime * 2.4 + ff * 3.1));
            col += vec3(0.92, 1.12, 0.48) * pulse * 0.76;
        }
    }

    // Subtle foreground cliff pebbles & lichens
    vec2 pebCell = floor(pix * 0.5);
    if (pix.y < getSummitHeight(pix.x, grid) - 8.0 && hash12(pebCell + vec2(3.9, 14.2)) > 0.986) {
        if (length(fract(pix * 0.5) - 0.5) < 0.28) {
            col *= 0.76;
        }
    }

    return col;
}

vec3 renderCedarFramingAndValleyStream(vec2 pix, vec2 grid, vec2 gloryC, vec3 col) {
    // Small gnarled mountain cedar framing the far-right foreground cliff edge
    float cx = floor(grid.x * 0.94);
    float cy = getSummitHeight(cx, grid) - 18.0;
    vec2 cp = pix - vec2(cx, cy);
    if (cp.y >= 0.0 && cp.y <= 34.0 && abs(cp.x - sin(cp.y * 0.12) * 1.5) < mix(2.8, 1.1, cp.y / 34.0)) {
        col = vec3(0.14, 0.10, 0.09);
    }
    for (int tier = 0; tier < 3; ++tier) {
        float ft = float(tier);
        vec2 bPos = vec2(cx - 2.0 + ft * 1.5, cy + 16.0 + ft * 7.5);
        float sway = sin(iTime * 1.1 + ft * 1.3) * 0.6;
        if (sdEllipse(pix - (bPos + vec2(sway, 0.0)), vec2(15.0 - ft * 3.0, 3.6)) < 0.0) {
            float tex = vnoise(pix * 0.45);
            vec3 cCol = mix(vec3(0.06, 0.12, 0.09), vec3(0.13, 0.22, 0.15), tex);
            if (pix.x < bPos.x) cCol += vec3(0.12, 0.12, 0.08);
            col = cCol;
        }
    }

    // Thin silver mountain spring trickling down the far-left cliff face
    float streamX = grid.x * 0.065 + sin(pix.y * 0.16) * 2.2;
    float sumLeft = getSummitHeight(streamX, grid);
    if (pix.y < sumLeft - 2.0 && abs(pix.x - streamX) < 1.3) {
        float flow = 0.72 + 0.28 * sin(pix.y * 0.55 + iTime * 4.5);
        col = mix(col, vec3(0.36, 0.48, 0.66) * flow, 0.72);
    }

    // Soft summit mist wisps drifting past the left & right cliff edges
    for (int w = 0; w < 3; ++w) {
        float fw = float(w);
        float wx = mod(fw * 110.0 + iTime * (1.8 + fw * 0.4), grid.x + 60.0) - 30.0;
        float wy = getSummitHeight(wx, grid) + 2.0 + fw * 3.0;
        vec2 wp = pix - vec2(wx, wy);
        if (abs(wp.x - gloryC.x) > 38.0 && sdEllipse(wp, vec2(26.0, 3.5)) < 0.0) {
            float wn = fbm(pix * 0.08 + vec2(iTime * 0.1, 0.0));
            col = mix(col, vec3(0.36, 0.36, 0.52), smoothstep(0.35, 0.80, wn) * 0.28);
        }
    }

    return col;
}

vec3 renderSummitTorchAndPebbles(vec2 pix, vec2 grid, vec3 col) {
    // Small woven reed basket & scroll tube beside Moses's staff on the summit
    float mx = grid.x * 0.50 - 44.0;
    float my = getSummitHeight(mx, grid) - 3.0;
    vec2 mp = pix - floor(vec2(mx, my));
    if (sdBox(mp, vec2(3.5, 1.4)) < 0.0) {
        col = vec3(0.46, 0.34, 0.22);
    }

    // Fine highland grass blades & tiny daisies along the lower cliff rim
    for (int k = 0; k < 16; ++k) {
        float fk = float(k);
        float kx = grid.x * (0.04 + fk * 0.06);
        float ky = 4.0 + mod(fk * 7.0, 12.0);
        float sw = sin(iTime * 1.7 + fk * 1.3) * 0.7;
        if (pix.y >= ky && pix.y <= ky + 4.0 && abs(pix.x - (kx + sw * ((pix.y - ky) / 4.0))) < 0.65) {
            col = vec3(0.11, 0.19, 0.12);
        }
    }

    // Small resting water pool / spring catch-basin at the foot of the left cliff stream
    vec2 poolC = floor(vec2(grid.x * 0.065, 8.0));
    vec2 poolP = pix - poolC;
    if (sdEllipse(poolP, vec2(9.0, 3.2)) < 0.0) {
        float rip = 0.85 + 0.15 * sin(length(poolP) * 1.6 - iTime * 3.0);
        col = vec3(0.16, 0.24, 0.38) * rip;
    }

    // Faint rising smoke wisp from the distant Galilean village below
    vec2 smBase = floor(vec2(grid.x * 0.175, grid.y * 0.29 + 9.0));
    float smLife = mod(iTime * 0.22, 1.0);
    vec2 smPos = smBase + vec2(sin(iTime * 0.9 + smLife * 4.0) * 2.5, smLife * 14.0);
    if (length(pix - smPos) < 2.2) {
        col = mix(col, vec3(0.38, 0.36, 0.48), sin(smLife * PI) * 0.35);
    }

    // Subtle glowing embers / dust motes hovering near the clay oil lantern
    for (int e = 0; e < 3; ++e) {
        float fe = float(e);
        float el = mod(iTime * 0.32 + fe * 0.33, 1.0);
        vec2 ep = floor(vec2(grid.x * 0.70 + sin(iTime * 2.1 + fe) * 1.5, getSummitHeight(grid.x * 0.70, grid) - 6.0 + el * 10.0));
        if (length(pix - ep) < 0.72) {
            col += vec3(1.20, 0.82, 0.32) * sin(el * PI) * 0.75;
        }
    }

    // Faint evening dew glints along the grassy summit edge
    for (int d = 0; d < 10; ++d) {
        float fd = float(d);
        float dx = grid.x * (0.08 + fd * 0.085);
        float dy = getSummitHeight(dx, grid) - 1.5;
        if (length(pix - floor(vec2(dx, dy))) < 0.72) {
            float glint = 0.55 + 0.45 * sin(iTime * 2.6 + fd * 2.3);
            col += vec3(0.85, 0.92, 1.12) * glint * 0.45;
        }
    }

    // Subtle shadowed rock overhang on the far-right foreground base
    if (sdEllipse(pix - vec2(grid.x * 0.88, 6.0), vec2(20.0, 5.0)) < 0.0) {
        col *= 0.68;
    }

    // Small wild mountain thyme & lavender tufts near the apostles' knees
    for (int t = 0; t < 6; ++t) {
        float ft = float(t);
        float tx = grid.x * (0.31 + ft * 0.065);
        float ty = getSummitHeight(tx, grid) - 16.0;
        vec2 tp = pix - floor(vec2(tx, ty));
        if (abs(tp.x) <= 2.2 && tp.y >= 0.0 && tp.y <= 3.0) {
            col = tp.y > 1.8 ? vec3(0.54, 0.42, 0.72) : vec3(0.14, 0.22, 0.14);
        }
    }

    // Subtle twilight rim-light along the top-most crest of the foreground cliff
    float crestH = getSummitHeight(pix.x, grid);
    if (abs(pix.y - crestH) < 1.0 && abs(pix.x - grid.x * 0.50) > 48.0) {
        col += vec3(0.08, 0.09, 0.14);
    }

    // Distant constellation sparkle clusters in the high zenith
    vec2 conBase = floor(vec2(grid.x * 0.78, grid.y * 0.86));
    for (int c = 0; c < 4; ++c) {
        float fc = float(c);
        vec2 cp = conBase + vec2(fc * 7.0, sin(fc * 1.9) * 5.0);
        if (length(pix - cp) < 0.72) {
            col += vec3(0.95, 0.98, 1.15) * (0.65 + 0.35 * sin(iTime * 1.8 + fc));
        }
    }

    return col;
}

// ============================================================================
// 6. Ascending Glory Motes & Atmospheric Polish
// ============================================================================

vec3 renderGloryMotes(vec2 pix, vec2 grid, vec2 gloryC, vec3 col) {
    for (int i = 0; i < 32; ++i) {
        float fi = float(i);
        float life = mod(iTime * (0.14 + hash11(fi * 3.7) * 0.12) + hash11(fi * 8.3), 1.0);
        float spread = (hash11(fi * 5.1) - 0.5) * 92.0;
        float px = gloryC.x + spread + sin(iTime * 1.4 + fi * 2.1) * 5.5;
        float py = gloryC.y - 12.0 + life * 78.0;
        if (length(pix - floor(vec2(px, py))) < 0.72) {
            float fade = sin(life * PI);
            col += vec3(1.28, 1.20, 0.82) * fade * 0.78;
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

    float sumCenterH = getSummitHeight(grid.x * 0.50, grid);
    vec2 gloryC = floor(vec2(grid.x * 0.50 - mouse.x * 2.5, sumCenterH + 2.0));

    // 1) TWILIGHT SKY, STARS, CRESCENT MOON & JEZREEL VALLEY PANORAMA
    vec3 col = renderTwilightSky(pix, grid, gloryC, mouse);
    col = renderJezreelValley(pix, grid, gloryC, col);

    // 2) LUMINOUS CLOUD OVERHEAD & CREPUSCULAR RAYS
    col = renderLuminousCloud(pix, grid, gloryC, col);

    // 3) MOUNT TABOR SUMMIT TERRAIN, BOULDERS & FLORA
    col = renderMountTaborSummit(pix, grid, gloryC, col);
    col = renderSummitFloraAndBoulders(pix, grid, gloryC, col);

    // 4) JESUS TRANSFIGURED (CENTER), MOSES (LEFT) & ELIJAH (RIGHT)
    col = renderTransfiguredJesus(pix, gloryC, col);

    vec2 mosesPos = floor(vec2(gloryC.x - 32.0, getSummitHeight(gloryC.x - 32.0, grid) - 1.0));
    col = renderProphet(
        pix, mosesPos, 1.0,
        vec3(0.22, 0.24, 0.44),
        vec3(0.66, 0.60, 0.54),
        true, gloryC, col
    );

    vec2 elijahPos = floor(vec2(gloryC.x + 32.0, getSummitHeight(gloryC.x + 32.0, grid) - 1.0));
    col = renderProphet(
        pix, elijahPos, -1.0,
        vec3(0.36, 0.24, 0.16),
        vec3(0.56, 0.42, 0.28),
        false, gloryC, col
    );

    // 5) PETER, JAMES & JOHN KNEELING IN AWE IN THE FOREGROUND
    col = renderTravelGearOnRock(pix, grid, col);

    vec2 peterPos = floor(vec2(grid.x * 0.36, getSummitHeight(grid.x * 0.36, grid) - 12.0));
    col = renderKneelingApostle(pix, peterPos, 1.0, vec3(0.46, 0.24, 0.20), true, col);

    vec2 jamesPos = floor(vec2(grid.x * 0.46, getSummitHeight(grid.x * 0.46, grid) - 16.0));
    col = renderKneelingApostle(pix, jamesPos, 1.0, vec3(0.24, 0.34, 0.44), false, col);

    vec2 johnPos = floor(vec2(grid.x * 0.57, getSummitHeight(grid.x * 0.57, grid) - 14.0));
    col = renderKneelingApostle(pix, johnPos, -1.0, vec3(0.48, 0.38, 0.22), true, col);

    // 6) FOREGROUND JUNIPER SHRUBS, CEDAR, STREAM, FIREFLIES & ASCENDING GLORY MOTES
    col = renderCedarFramingAndValleyStream(pix, grid, gloryC, col);
    col = renderForegroundBushesAndFireflies(pix, grid, gloryC, col);
    col = renderSummitTorchAndPebbles(pix, grid, col);
    col = renderGloryMotes(pix, grid, gloryC, col);

    // Gentle vignette & ACES soft tone mapping
    float vig = 1.0 - smoothstep(0.44, 0.98, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.80 + 0.20 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
