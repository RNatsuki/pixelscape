// La Resurrección — La Tumba Vacía (Vista desde el Interior de la Cueva)
// Interior-to-exterior pixel-art framing: richly carved limestone tomb chamber with
// the carved stone burial bench, the neatly folded linen shroud and separate headcloth
// ("sudario doblado"), two wingless radiant angels in white robes at the head and foot
// of the bench, alabaster spice jars, flickering oil lamp, rolled millstone, and the
// blazing Easter sunrise garden outside with cypresses, olive tree, Easter lilies & doves.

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
        p = rot * p * 2.03 + vec2(17.1, 31.7);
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
// 2. Scene Element Helpers (Sky, Garden, Millstone, Cave, Bench, Shroud, Angels)
// ============================================================================

vec3 renderDawnSky(vec2 pix, vec2 doorC, float doorHW, float doorRectH, vec2 mouse) {
    vec2 dp = pix - doorC;
    float gy = clamp((dp.y + 32.0) / (doorRectH + doorHW + 32.0), 0.0, 1.0);

    vec3 skyLow  = vec3(1.24, 0.94, 0.54);
    vec3 skyMid  = vec3(1.08, 0.68, 0.58);
    vec3 skyHigh = vec3(0.42, 0.50, 0.84);
    vec3 sky = mix(skyLow, skyMid, smoothstep(0.0, 0.34, gy));
    sky = mix(sky, skyHigh, smoothstep(0.30, 0.82, gy));

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(sky + sb, 0.0, 1.35) * 22.0 + 0.5) / 22.0;

    // Rising Easter Sun & Rotating Crepuscular Rays
    vec2 sunP = doorC + vec2(-18.0 - mouse.x * 2.0, 16.0);
    float sd = length(pix - sunP);
    float sa = atan(pix.y - sunP.y, pix.x - sunP.x);
    float raysA = pow(max(0.0, sin(sa * 10.0 + iTime * 0.10) * 0.5 + 0.5), 3.0);
    float raysB = pow(max(0.0, sin(sa * 6.0 - iTime * 0.07 + 1.2) * 0.5 + 0.5), 4.0);
    col += vec3(1.24, 1.02, 0.62) * (raysA * 0.22 + raysB * 0.14) * exp(-sd / 108.0);
    col += vec3(1.28, 0.98, 0.52) * exp(-sd / 34.0) * 0.50;

    if (sd < 14.5) {
        float pulse = 0.95 + 0.05 * sin(iTime * 1.4);
        col = mix(vec3(1.32, 1.08, 0.64), vec3(1.42, 1.36, 1.08) * pulse, smoothstep(14.5, 2.0, sd));
    }

    // Soft pixel-art dawn clouds drifting gently across the upper archway sky
    for (int c = 0; c < 4; ++c) {
        float fc = float(c);
        float cx = doorC.x - 58.0 + mod(iTime * (1.2 + fc * 0.35) + fc * 34.0, 130.0);
        float cy = doorC.y + 48.0 + fc * 11.0 + sin(fc * 2.3) * 4.0;
        vec2 cp = pix - floor(vec2(cx, cy));
        float dCloud = min(
            sdEllipse(cp, vec2(15.0 + fc * 2.0, 4.2)),
            min(
                sdEllipse(cp - vec2(-8.0, 1.5), vec2(8.0, 3.4)),
                sdEllipse(cp - vec2(9.0, 1.0), vec2(9.0, 3.2))
            )
        );
        if (dCloud < 0.0) {
            float topLit = smoothstep(-3.0, 4.0, cp.y);
            vec3 cCol = mix(vec3(0.84, 0.66, 0.72), vec3(1.26, 1.06, 0.78), topLit);
            col = mix(col, cCol, 0.58);
        }
    }

    // Subtle morning stars fading high in the upper blue-violet sky
    if (gy > 0.62) {
        vec2 starCell = floor(pix * 0.25);
        float sr = hash12(starCell + vec2(11.3, 5.7));
        if (sr > 0.985 && length(fract(pix * 0.25) - 0.5) < 0.25) {
            float tw = 0.4 + 0.6 * sin(iTime * 2.2 + sr * 40.0);
            col += vec3(0.65, 0.70, 0.95) * tw * smoothstep(0.62, 0.92, gy) * 0.55;
        }
    }

    return col;
}

vec3 renderGardenOutside(vec2 pix, vec2 doorC, vec3 col) {
    // Low weathered limestone garden wall along the right slope outside
    float wallY = doorC.y - 16.0;
    if (pix.x >= doorC.x + 12.0 && pix.x <= doorC.x + 48.0 && pix.y >= wallY && pix.y <= wallY + 6.0) {
        float brick = abs(fract(pix.x * 0.14 + floor(pix.y * 0.35) * 0.5) - 0.5);
        vec3 wCol = mix(vec3(0.46, 0.40, 0.34), vec3(0.68, 0.58, 0.46), smoothstep(wallY, wallY + 6.0, pix.y));
        if (brick < 0.06 || abs(fract(pix.y * 0.35) - 0.5) < 0.07) wCol *= 0.78;
        col = wCol;
    }

    // Distant Judean ridge silhouette far behind the garden
    float ridgeH = doorC.y + 4.0 + 6.0 * sin((pix.x - doorC.x) * 0.032 + 0.8) + 2.5 * cos(pix.x * 0.09);
    if (pix.y < ridgeH) {
        col = mix(vec3(0.46, 0.42, 0.54), vec3(0.62, 0.50, 0.48), smoothstep(ridgeH - 10.0, ridgeH, pix.y));
        // Tiny distant Jerusalem wall / tower silhouette on the far left ridge
        float wallX = doorC.x - 30.0;
        if (pix.x >= wallX - 10.0 && pix.x <= wallX + 10.0 && pix.y >= ridgeH - 4.0 && pix.y <= ridgeH + 3.5) {
            col = vec3(0.38, 0.34, 0.44);
            if (pix.x >= wallX - 3.0 && pix.x <= wallX + 2.0 && pix.y <= ridgeH + 6.5) {
                col = vec3(0.34, 0.30, 0.40);
            }
        }
    }

    // Mid-ground rolling green garden hill
    float hillMid = doorC.y - 2.0 + 7.5 * sin((pix.x - doorC.x) * 0.045) + 2.8 * cos(pix.x * 0.11);
    if (pix.y < hillMid) {
        float gN = vnoise(pix * 0.18);
        vec3 hillCol = mix(vec3(0.24, 0.42, 0.21), vec3(0.14, 0.28, 0.16), smoothstep(hillMid, doorC.y - 34.0, pix.y));
        hillCol += vec3(0.05, 0.08, 0.02) * (gN - 0.5);
        // Warm sunrise rim on the hill crest
        if (pix.y > hillMid - 2.2) {
            hillCol += vec3(0.28, 0.22, 0.08);
        }
        col = hillCol;

        // Winding sunlit stone path leading away from the tomb
        float pathCenter = doorC.x + sin(pix.y * 0.085) * 6.0 - 2.0;
        float pathW = mix(10.5, 3.8, clamp((pix.y - (doorC.y - 32.0)) / 30.0, 0.0, 1.0));
        float dPath = abs(pix.x - pathCenter);
        if (dPath < pathW) {
            float cobble = vnoise(pix * 0.45);
            vec3 pCol = mix(vec3(0.86, 0.74, 0.54), vec3(0.68, 0.56, 0.40), smoothstep(0.0, pathW, dPath));
            pCol *= 0.90 + 0.20 * cobble;
            col = mix(col, pCol, 0.80);
        }

        // Tiny spring wildflowers dotted across the garden slope
        vec2 flCell = floor(pix * vec2(0.35, 0.45));
        float flR = hash12(flCell + vec2(3.1, 9.4));
        if (flR > 0.94 && dPath > pathW + 1.5 && length(fract(pix * vec2(0.35, 0.45)) - 0.5) < 0.28) {
            vec3 flCol = flR > 0.975 ? vec3(1.05, 0.98, 0.86) : (flR > 0.958 ? vec3(0.95, 0.78, 0.34) : vec3(0.82, 0.54, 0.74));
            col = flCol;
        }
    }

    // Tall dark cypress silhouette on the left side of the garden
    vec2 cyF = doorC + vec2(-42.0, -11.0);
    float cyY = pix.y - cyF.y;
    if (cyY >= 0.0 && cyY <= 58.0) {
        float sway = sin(iTime * 1.4 + cyY * 0.08) * 0.8 * (cyY / 58.0);
        float cyW = 7.5 * sin(pow(clamp(cyY / 58.0, 0.0, 1.0), 0.72) * PI);
        float dx = pix.x - (cyF.x + sway);
        if (abs(dx) <= cyW) {
            float sunEdge = smoothstep(0.0, cyW, dx);
            col = mix(vec3(0.09, 0.19, 0.12), vec3(0.22, 0.36, 0.18), sunEdge * 0.65);
        }
    }

    // Smaller second cypress behind the first for depth
    vec2 cy2F = doorC + vec2(-29.0, -6.0);
    float cy2Y = pix.y - cy2F.y;
    if (cy2Y >= 0.0 && cy2Y <= 38.0) {
        float sway2 = sin(iTime * 1.2 + cy2Y * 0.09 + 1.1) * 0.5 * (cy2Y / 38.0);
        float cy2W = 5.2 * sin(pow(clamp(cy2Y / 38.0, 0.0, 1.0), 0.72) * PI);
        if (abs(pix.x - (cy2F.x + sway2)) <= cy2W) {
            col = vec3(0.13, 0.25, 0.16);
        }
    }

    // Gnarled Olive Tree on the right-mid garden hill
    vec2 olBase = doorC + vec2(24.0, -10.0);
    if (pix.y >= olBase.y && pix.y <= olBase.y + 20.0) {
        float trunkX = olBase.x + sin((pix.y - olBase.y) * 0.25) * 1.4;
        if (abs(pix.x - trunkX) < mix(2.2, 1.2, (pix.y - olBase.y) / 20.0)) {
            col = vec3(0.24, 0.18, 0.14);
        }
    }
    vec2 olCrown = olBase + vec2(0.0, 23.0);
    float olSway = sin(iTime * 1.1 + pix.y * 0.12) * 0.6;
    float dCrown = min(
        sdEllipse(pix - (olCrown + vec2(olSway, 0.0)), vec2(12.0, 7.5)),
        min(
            sdEllipse(pix - (olCrown + vec2(-7.0 + olSway, -2.0)), vec2(7.0, 5.2)),
            sdEllipse(pix - (olCrown + vec2(7.0 + olSway, -1.5)), vec2(7.5, 5.5))
        )
    );
    if (dCrown < 0.0) {
        float leafTex = vnoise(pix * 0.45);
        vec3 olCol = mix(vec3(0.18, 0.30, 0.20), vec3(0.42, 0.54, 0.36), leafTex);
        if (pix.x < olCrown.x) olCol += vec3(0.14, 0.12, 0.05);
        col = olCol;
    }

    // White Easter Lilies blooming near the tomb threshold outside
    for (int l = 0; l < 6; ++l) {
        float fl = float(l);
        float lx = doorC.x - 48.0 + fl * 16.5 + hash11(fl * 3.7) * 5.0;
        float ly = doorC.y - 31.0;
        float lSway = sin(iTime * 1.8 + fl * 1.3) * 0.9;
        // Stem
        if (pix.y >= ly && pix.y <= ly + 10.0 && abs(pix.x - (lx + lSway * ((pix.y - ly) / 10.0))) < 0.8) {
            col = vec3(0.16, 0.36, 0.16);
        }
        // White trumpet blossom
        vec2 blPos = vec2(lx + lSway, ly + 11.0);
        if (length((pix - blPos) * vec2(1.0, 1.35)) < 2.4) {
            col = vec3(1.12, 1.08, 0.96);
            if (length(pix - (blPos + vec2(0.0, 0.5))) < 0.8) col = vec3(1.16, 0.92, 0.32);
        }
    }

    // Tiny glistening morning dew drops on the garden grass & Easter lilies
    for (int d = 0; d < 8; ++d) {
        float fd = float(d);
        vec2 dewP = floor(vec2(doorC.x - 46.0 + fd * 12.5, doorC.y - 28.0 + hash11(fd * 6.3) * 8.0));
        if (length(pix - dewP) < 0.72) {
            float glint = 0.65 + 0.35 * sin(iTime * 2.8 + fd * 2.1);
            col += vec3(1.16, 1.12, 0.94) * glint * 0.55;
        }
    }

    // Soaring white doves outside against the golden dawn
    for (int i = 0; i < 4; ++i) {
        float fi = float(i);
        float bx = doorC.x - 55.0 + mod(iTime * (6.5 + fi * 1.4) + fi * 31.0, 118.0);
        float by = doorC.y + 38.0 + fi * 10.0 + sin(iTime * 2.1 + fi * 1.7) * 3.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 6.5 + fi * 2.0) > 0.0 ? 0.62 : -0.28;
        if (abs(bp.x) <= 2.6 && abs(bp.y - abs(bp.x) * fl) < 0.72) {
            col = vec3(1.24, 1.18, 1.02);
        }
    }

    return col;
}

vec3 renderRolledMillstone(vec2 pix, vec2 doorC, float doorHW, vec3 col) {
    vec2 stC = doorC + vec2(doorHW + 11.0, 9.0);
    float stD = length(pix - stC);
    if (stD <= 46.5) {
        float ang = atan(pix.y - stC.y, pix.x - stC.x);
        float tex = (vnoise(pix * 0.28) - 0.5) * 0.09;
        float chisel = (vnoise(vec2(stD * 0.35, ang * 6.0)) - 0.5) * 0.06;
        float ringGroove = smoothstep(0.6, 1.0, sin(stD * 0.42)) * 0.03;
        float rim = smoothstep(37.5, 45.8, stD);

        vec3 sCol = mix(vec3(0.14, 0.10, 0.13), vec3(0.32, 0.24, 0.21), rim) + vec3(tex + chisel - ringGroove);

        // Moss patches near the bottom edge of the millstone
        if (pix.y < stC.y - 16.0 && vnoise(pix * 0.22) > 0.56) {
            sCol = mix(sCol, vec3(0.14, 0.22, 0.12), 0.55);
        }

        // Blazing golden sunrise rim kissing the edge facing the open archway
        float sunRim = smoothstep(30.0, 45.5, stD) * smoothstep(2.0, -38.0, pix.x - stC.x);
        sCol += vec3(1.02, 0.76, 0.38) * sunRim * 0.68;

        // Subtle inner shadow ring where the stone rests in its carved rock track
        if (stD > 44.5) sCol *= 0.65;
        col = sCol;
    }
    return col;
}

vec3 renderCaveInterior(vec2 pix, vec2 doorC, float doorHW, float doorRectH) {
    vec2 dp = pix - doorC;
    float strata = vnoise(vec2(pix.x * 0.055, pix.y * 0.18 + sin(pix.x * 0.04) * 1.4));
    float crack = abs(vnoise(vec2(pix.x * 0.12, pix.y * 0.06)) - 0.5);
    float rough = vnoise(pix * 0.32) * 0.08;
    float bounce = exp(-length((pix - doorC) * vec2(0.68, 0.84)) / 82.0);

    vec3 cave = mix(vec3(0.052, 0.040, 0.068), vec3(0.28, 0.19, 0.15), bounce * 0.90);
    cave *= 0.80 + 0.36 * strata;
    cave += vec3(rough * 0.65);
    if (crack < 0.035) cave *= 0.76;

    // Carved chisel marks on the limestone wall around the chamber
    float chiselPat = sin(pix.x * 0.45 + pix.y * 0.32) * vnoise(pix * 0.15);
    cave += vec3(0.025, 0.020, 0.018) * chiselPat;

    // Organic warm golden bounce-light following the arched stone opening
    vec2 archRef = dp - vec2(0.0, clamp(dp.y, -28.0, doorRectH));
    float archDist = max(0.0, length(archRef) - doorHW);
    float rimGlow = exp(-archDist / 20.0);
    cave += vec3(0.78, 0.52, 0.24) * rimGlow * 0.56;

    // Carved limestone ceiling vaulting ribs & warm dawn bounce across the upper cave
    if (dp.y > doorRectH + 12.0) {
        float vaultRib = abs(sin((dp.x * 0.045) + dp.y * 0.02));
        if (vaultRib < 0.14) cave *= 0.84;
        float ceilBounce = exp(-abs(dp.x) / 145.0) * smoothstep(doorRectH + 12.0, doorRectH + 85.0, dp.y);
        cave += vec3(0.18, 0.11, 0.06) * ceilBounce;
    }

    // Subtle carved stone voussoirs (arch stones) framing the doorway
    if (archDist > 0.0 && archDist < 12.0 && dp.y > -20.0) {
        float angArch = atan(dp.y - doorRectH, dp.x);
        float blockLine = abs(fract(angArch * 4.5) - 0.5);
        if (blockLine < 0.04 && dp.y > doorRectH - 2.0) cave *= 0.78;
        if (archDist > 10.5) cave *= 0.82;
    }

    vec3 col = cave;

    // Sun-lit stone floor inside the cave pouring straight from the doorway
    if (pix.y < doorC.y - 30.0) {
        float fk = clamp((doorC.y - 30.0 - pix.y) / 68.0, 0.0, 1.0);
        vec3 fCol = mix(vec3(0.32, 0.23, 0.19), vec3(0.07, 0.05, 0.08), fk);

        // Floor stone slab joints and gritty texture
        float slabX = abs(fract((pix.x - doorC.x) * 0.028 + floor(pix.y * 0.06) * 0.4) - 0.5);
        float slabY = abs(fract(pix.y * 0.06) - 0.5);
        if (slabX < 0.035 || slabY < 0.045) fCol *= 0.78;
        fCol += vec3((vnoise(pix * 0.35) - 0.5) * 0.04);

        // Blazing golden trapezoid of sunrise light across the cave floor
        float lightHalfW = doorHW * (0.94 + fk * 0.58);
        if (abs(dp.x) < lightHalfW) {
            float kIn = smoothstep(lightHalfW, lightHalfW * 0.22, abs(dp.x));
            float shimmer = 0.96 + 0.04 * sin(iTime * 1.1 + pix.x * 0.12);
            fCol = mix(fCol, vec3(1.18, 0.90, 0.48) * shimmer, kIn * (1.0 - fk * 0.54) * 0.74);
        }

        // Small scattered pebbles near the threshold
        vec2 pebCell = floor(pix * 0.5);
        if (hash12(pebCell) > 0.978 && fk < 0.65 && length(fract(pix * 0.5) - 0.5) < 0.30) {
            fCol *= 0.72;
        }
        col = fCol;
    }

    return col;
}

vec3 renderCaveRightAlcove(vec2 pix, vec2 grid, vec2 doorC, vec3 col) {
    // Carved stone ledge on the right cave wall holding alabaster/clay spice jars & oil lamp
    vec2 ledgePos = floor(vec2(grid.x * 0.80, doorC.y - 16.0));
    vec2 lp = pix - ledgePos;

    // Recessed niche shadow behind the jars
    if (abs(lp.x) < 22.0 && lp.y >= 0.0 && lp.y <= 26.0) {
        if (sdEllipse(lp - vec2(0.0, 12.0), vec2(20.0, 14.0)) < 0.0) {
            col *= 0.62;
        }
    }

    // Carved stone shelf
    if (abs(lp.x) <= 22.0 && lp.y >= -4.0 && lp.y <= 0.0) {
        col = lp.y > -1.2 ? vec3(0.28, 0.20, 0.17) : vec3(0.14, 0.10, 0.12);
    }

    // Tall terracotta myrrh jar (left on shelf)
    vec2 j1 = lp - vec2(-11.0, 0.0);
    if (j1.y >= 0.0 && j1.y <= 13.0) {
        float jW = j1.y < 9.0 ? 4.2 * sin(clamp(j1.y / 9.0, 0.15, 0.95) * PI) : (j1.y < 11.5 ? 1.6 : 2.3);
        if (abs(j1.x) <= jW) {
            float rimL = smoothstep(jW, -jW, j1.x);
            col = mix(vec3(0.32, 0.18, 0.14), vec3(0.62, 0.36, 0.24), rimL);
        }
    }

    // Small white alabaster ointment jar (center on shelf)
    vec2 j2 = lp - vec2(-1.0, 0.0);
    if (j2.y >= 0.0 && j2.y <= 9.0) {
        float j2W = j2.y < 6.5 ? 3.2 * sin(clamp(j2.y / 6.5, 0.2, 0.92) * PI) : 1.4;
        if (abs(j2.x) <= j2W) {
            float rimL2 = smoothstep(j2W, -j2W, j2.x);
            col = mix(vec3(0.56, 0.50, 0.44), vec3(0.92, 0.86, 0.76), rimL2);
        }
    }

    // Ancient clay oil lamp on the right side of the shelf with gentle flickering flame
    vec2 lampP = lp - vec2(10.0, 0.0);
    if (lampP.y >= 0.0 && lampP.y <= 3.5 && abs(lampP.x) <= 4.2 - lampP.y * 0.4) {
        col = vec3(0.46, 0.28, 0.18);
    }
    vec2 flameP = lampP - vec2(3.5, 4.5);
    float flFlicker = 0.88 + 0.12 * sin(iTime * 7.5 + sin(iTime * 3.1));
    float flD = length((flameP - vec2(sin(iTime * 5.2) * 0.3, 0.0)) * vec2(1.4, 0.85));
    col += vec3(1.22, 0.76, 0.24) * exp(-length(flameP) / 14.0) * 0.24 * flFlicker;
    if (flD < 1.8) {
        col = mix(vec3(1.24, 0.72, 0.18), vec3(1.38, 1.24, 0.72), smoothstep(1.8, 0.2, flD)) * flFlicker;
    }

    // Broken Roman wax seal & cord resting on the stone floor near the right wall
    vec2 sealP = pix - floor(vec2(grid.x * 0.76, doorC.y - 44.0));
    if (length(sealP) < 2.2) {
        col = vec3(0.58, 0.18, 0.16);
    }
    if (abs(sealP.y - sin(sealP.x * 0.4) * 1.1) < 0.55 && sealP.x > 1.5 && sealP.x < 10.0) {
        col = vec3(0.42, 0.32, 0.22);
    }

    return col;
}

vec3 renderBenchAndFoldedShroud(vec2 pix, vec2 grid, vec3 col) {
    // Foreground Carved Stone Burial Bench (Left Side Inside Cave)
    float bx0 = floor(grid.x * 0.06);
    float bx1 = floor(grid.x * 0.38);
    float by0 = 10.0;
    float by1 = 54.0;

    if (pix.x >= bx0 && pix.x <= bx1 && pix.y >= by0 && pix.y <= by1) {
        float topEdge = pix.y > 46.0 ? 1.0 : 0.0;
        float stoneN = (vnoise(pix * 0.28) - 0.5) * 0.06;
        vec3 bCol = topEdge > 0.5 ? vec3(0.35, 0.27, 0.23) : vec3(0.14, 0.10, 0.12);

        // Chiseled front molding groove below the top slab
        if (pix.y >= 43.0 && pix.y <= 46.0) bCol *= 0.72;
        // Vertical carved stone block seams on the bench face
        if (pix.y < 43.0 && abs(fract((pix.x - bx0) * 0.025) - 0.5) < 0.03) bCol *= 0.78;

        // Warm golden sunlight kissing the right corner facing the open doorway
        float sunKiss = smoothstep(grid.x * 0.14, bx1, pix.x);
        bCol += vec3(0.72, 0.48, 0.22) * sunKiss * (0.24 + 0.58 * topEdge);
        bCol += vec3(stoneN);
        col = bCol;
    }

    // Neatly Folded White Linen Shroud ("Sudario Doblado") resting on the stone bench
    float shX0 = floor(grid.x * 0.155);
    float shX1 = floor(grid.x * 0.295);
    float shY0 = 47.0;
    float shY1 = 59.0;
    if (pix.x >= shX0 && pix.x <= shX1 && pix.y >= shY0 && pix.y <= shY1) {
        // Tapered folded stack edges
        float rowIn = clamp((pix.y - shY0) / (shY1 - shY0), 0.0, 1.0);
        float inset = rowIn * 3.0;
        if (pix.x >= shX0 + inset && pix.x <= shX1 - inset) {
            float layerBand = mod(pix.y - shY0, 3.0) < 0.9 ? 0.76 : 1.0;
            float weave = (vnoise(pix * 0.65) - 0.5) * 0.05;
            vec3 linen = vec3(0.96, 0.91, 0.80) * layerBand + vec3(weave);
            // Soft woven blue-gold prayer stripe near the right fold
            if (abs(pix.x - (shX1 - inset - 4.0)) < 1.1) {
                linen = mix(linen, vec3(0.62, 0.68, 0.84), 0.55);
            }
            // Subtle warm golden rim on the right edge facing the doorway
            linen += vec3(0.24, 0.18, 0.08) * smoothstep(shX0, shX1, pix.x);
            col = linen;
        }
    }

    // Separate Neatly Rolled Face Cloth ("el sudario que había estado sobre su cabeza,
    // no puesto con los lienzos, sino envuelto en un lugar aparte")
    vec2 headClothC = floor(vec2(grid.x * 0.335, 50.5));
    vec2 hcP = pix - headClothC;
    if (sdEllipse(hcP, vec2(8.5, 4.2)) < 0.0) {
        float spiral = mod(length(hcP * vec2(0.8, 1.6)), 2.2) < 0.8 ? 0.82 : 1.02;
        vec3 hcCol = vec3(1.04, 0.97, 0.85) * spiral;
        hcCol += vec3(0.18, 0.14, 0.06) * smoothstep(-6.0, 8.0, hcP.x);
        col = hcCol;
    }

    // Soft peaceful golden-white shimmer over the folded shroud & face cloth
    float shroudGlow = exp(-length((pix - vec2(grid.x * 0.25, 53.0)) * vec2(0.55, 1.15)) / 24.0);
    col += vec3(0.98, 0.92, 0.74) * shroudGlow * (0.09 + 0.03 * sin(iTime * 1.2));

    // Woven linen fringe tassels along the left folded edge of the shroud
    if (pix.x >= shX0 - 2.5 && pix.x < shX0 + 1.0 && pix.y >= shY0 + 1.0 && pix.y <= shY1 - 2.0) {
        if (mod(pix.y, 2.0) < 1.0) {
            col = vec3(0.88, 0.82, 0.70);
        }
    }

    // Fine embroidered hem & gentle fold-crease shadows across the folded shroud
    if (pix.x >= shX0 + 2.0 && pix.x <= shX1 - 2.0 && pix.y >= shY0 + 1.0 && pix.y <= shY1 - 1.0) {
        float crease = sin((pix.x - shX0) * 0.45 + pix.y * 0.25);
        if (crease > 0.85) col *= 0.92;
    }

    // Small bundle of myrrh & aloes wrapped in a cloth beside the headcloth on the bench
    vec2 spiceP = pix - floor(vec2(grid.x * 0.365, 49.5));
    if (sdEllipse(spiceP, vec2(4.2, 2.6)) < 0.0) {
        col = mix(vec3(0.46, 0.34, 0.22), vec3(0.68, 0.52, 0.34), smoothstep(-3.0, 3.0, spiceP.y));
    }

    return col;
}

vec3 renderCaveLeftAlcoveAndPillars(vec2 pix, vec2 grid, vec2 doorC, vec3 col) {
    // Carved limestone pilasters flanking the left and right sides of the tomb chamber
    for (int pIdx = 0; pIdx < 2; ++pIdx) {
        float sideX = pIdx == 0 ? floor(grid.x * 0.035) : floor(grid.x * 0.965);
        float pW = 11.0;
        if (abs(pix.x - sideX) <= pW && pix.y >= 10.0 && pix.y <= grid.y * 0.88) {
            float edgeShade = smoothstep(pW, 0.0, abs(pix.x - sideX));
            float blockJoint = abs(fract(pix.y * 0.045) - 0.5);
            float stoneN = (vnoise(pix * 0.26) - 0.5) * 0.06;
            vec3 pilCol = mix(vec3(0.065, 0.048, 0.078), vec3(0.18, 0.13, 0.13), edgeShade * 0.72);
            if (blockJoint < 0.035) pilCol *= 0.74;
            // Warm sunrise bounce on the inner edge facing the doorway
            float innerDir = pIdx == 0 ? 1.0 : -1.0;
            float innerKiss = smoothstep(-pW, pW, (pix.x - sideX) * innerDir);
            pilCol += vec3(0.24, 0.16, 0.09) * innerKiss * exp(-abs(pix.y - doorC.y) / 72.0);
            // Chiseled capital band near the top of the pilaster
            if (pix.y > grid.y * 0.78 && pix.y < grid.y * 0.84) {
                pilCol *= 1.18;
            }
            col = pilCol + vec3(stoneN);
        }
    }

    // Secondary carved wall niche on the left cave wall with a bronze wall-lamp & linen towel
    vec2 leftNiche = floor(vec2(grid.x * 0.16, doorC.y + 8.0));
    vec2 np = pix - leftNiche;
    if (abs(np.x) < 17.0 && np.y >= 0.0 && np.y <= 22.0) {
        if (sdEllipse(np - vec2(0.0, 10.0), vec2(15.0, 11.5)) < 0.0) {
            col *= 0.60;
        }
    }
    if (abs(np.x) <= 17.0 && np.y >= -3.0 && np.y <= 0.0) {
        col = np.y > -1.0 ? vec3(0.24, 0.18, 0.16) : vec3(0.12, 0.09, 0.11);
    }

    // Stone purification basin on the left shelf
    vec2 basinP = np - vec2(-5.0, 0.0);
    if (basinP.y >= 0.0 && basinP.y <= 6.0 && abs(basinP.x) <= 4.5 + basinP.y * 0.35) {
        col = mix(vec3(0.28, 0.24, 0.22), vec3(0.46, 0.40, 0.36), smoothstep(6.0, -6.0, basinP.x));
    }

    // Small glowing bronze oil lamp on the right side of the left shelf
    vec2 lLamp = np - vec2(7.0, 0.0);
    if (lLamp.y >= 0.0 && lLamp.y <= 3.0 && abs(lLamp.x) <= 3.6 - lLamp.y * 0.4) {
        col = vec3(0.48, 0.34, 0.18);
    }
    vec2 lFlame = lLamp - vec2(2.6, 4.0);
    float lfFlicker = 0.88 + 0.12 * sin(iTime * 6.8 + 1.4 + sin(iTime * 2.9));
    float lfD = length((lFlame - vec2(sin(iTime * 4.8) * 0.25, 0.0)) * vec2(1.4, 0.85));
    col += vec3(1.18, 0.74, 0.24) * exp(-length(lFlame) / 14.0) * 0.22 * lfFlicker;
    if (lfD < 1.6) {
        col = mix(vec3(1.22, 0.72, 0.20), vec3(1.36, 1.22, 0.72), smoothstep(1.6, 0.2, lfD)) * lfFlicker;
    }

    // Subtle carved mason's mark / geometric cross-rosette chiseled in the upper right stone
    vec2 markC = floor(vec2(grid.x * 0.79, doorC.y + 38.0));
    vec2 mp = pix - markC;
    if (abs(length(mp) - 6.5) < 0.8 || (abs(mp.x) < 0.7 && abs(mp.y) < 5.5) || (abs(mp.y) < 0.7 && abs(mp.x) < 5.5)) {
        col *= 0.78;
    }

    return col;
}

vec3 renderCaveCeilingAndDrippingWater(vec2 pix, vec2 grid, vec2 doorC, float doorHW, float doorRectH, vec3 col) {
    // Subtle carved keystone at the crown of the limestone archway
    vec2 keyPos = doorC + vec2(0.0, doorRectH + doorHW + 4.0);
    vec2 kp = pix - keyPos;
    if (abs(kp.x) <= 5.5 - kp.y * 0.12 && kp.y >= -4.5 && kp.y <= 5.5) {
        col *= 1.15;
        if (abs(kp.x) > 4.6 - kp.y * 0.12 || abs(kp.y) > 4.5) col *= 0.78;
    }

    // Hanging roots & damp mineral veins near the top cave ceiling
    for (int r = 0; r < 6; ++r) {
        float fr = float(r);
        float rx = grid.x * (0.12 + fr * 0.15) + hash11(fr * 9.1) * 12.0;
        if (abs(rx - doorC.x) > 68.0) {
            float rLen = 12.0 + hash11(fr * 5.3) * 16.0;
            float rTop = grid.y;
            float sway = sin(iTime * 0.8 + fr) * 0.6;
            if (pix.y >= rTop - rLen) {
                float prog = (rTop - pix.y) / rLen;
                float cx = rx + sin(prog * 4.5 + fr) * 1.8 + sway * prog;
                if (abs(pix.x - cx) < mix(1.3, 0.4, prog)) {
                    col = vec3(0.10, 0.08, 0.07);
                }
            }
        }
    }

    // Slow water droplet falling from a ceiling stalactite on the right side into a floor puddle
    float dripX = floor(grid.x * 0.88);
    float dripCycle = mod(iTime * 0.38, 1.0);
    float dripTopY = grid.y - 16.0;
    float puddleY = doorC.y - 52.0;

    // Small limestone stalactite tip
    if (pix.y >= dripTopY && pix.y <= grid.y && abs(pix.x - dripX) <= mix(0.6, 3.2, (pix.y - dripTopY) / 16.0)) {
        col = vec3(0.14, 0.11, 0.13);
    }

    // Falling droplet
    if (dripCycle < 0.72) {
        float fallT = dripCycle / 0.72;
        float dropY = mix(dripTopY, puddleY, fallT * fallT);
        if (length((pix - vec2(dripX, dropY)) * vec2(1.2, 0.75)) < 1.1) {
            col = vec3(0.76, 0.84, 0.92);
        }
    }

    // Small stone puddle on the floor with gentle expanding pixel ripple
    vec2 pudP = pix - vec2(dripX, puddleY);
    float pudD = length(pudP * vec2(0.50, 1.45));
    if (pudD < 5.5) {
        vec3 pCol = mix(vec3(0.12, 0.13, 0.16), vec3(0.22, 0.24, 0.28), 0.5);
        if (dripCycle >= 0.72) {
            float ripT = (dripCycle - 0.72) / 0.28;
            float ringD = abs(pudD - ripT * 5.2);
            if (ringD < 0.75) {
                pCol += vec3(0.32, 0.36, 0.42) * (1.0 - ripT);
            }
        }
        col = mix(col, pCol, smoothstep(5.5, 1.8, pudD) * 0.78);
    }

    // Discarded wooden Roman spear shaft leaning quietly in the far-right corner shadow
    vec2 spA = floor(vec2(grid.x * 0.91, doorC.y - 58.0));
    vec2 spB = floor(vec2(grid.x * 0.945, doorC.y - 12.0));
    float dSpear = sdSegment(pix, spA, spB);
    if (dSpear < 0.95) {
        col = vec3(0.18, 0.12, 0.09);
    }
    if (length(pix - spB) < 1.6) {
        col = vec3(0.28, 0.28, 0.32);
    }

    return col;
}

vec3 renderVolumetricSunriseShaft(vec2 pix, vec2 doorC, float doorHW, vec3 col) {
    // Soft diagonal golden sunrise shafts pouring from the doorway into the cave interior
    vec2 sunOrigin = doorC + vec2(-16.0, 26.0);
    vec2 toPix = pix - sunOrigin;
    float distS = length(toPix);
    float angS = atan(toPix.y, toPix.x);

    // Only illuminate downward/inward toward the cave floor and bench
    if (pix.y < doorC.y + 42.0) {
        float beamA = pow(max(0.0, cos((angS + 1.85) * 4.5)), 5.0);
        float beamB = pow(max(0.0, cos((angS + 1.32) * 6.0)), 6.0);
        float beamMask = exp(-distS / 155.0) * smoothstep(doorC.y + 42.0, doorC.y - 60.0, pix.y);
        float pulse = 0.92 + 0.08 * sin(iTime * 0.85);
        col += vec3(1.18, 0.94, 0.50) * (beamA * 0.07 + beamB * 0.05) * beamMask * pulse;
    }

    // Tiny fluttering warm cave moths near the right oil lamp
    for (int m = 0; m < 2; ++m) {
        float fm = float(m);
        vec2 mOrigin = floor(vec2(doorC.x + 88.0, doorC.y - 8.0));
        vec2 mPos = mOrigin + vec2(sin(iTime * 2.6 + fm * 3.1) * 5.0, cos(iTime * 3.2 + fm * 2.4) * 3.5);
        if (length(pix - floor(mPos)) < 0.72) {
            col += vec3(1.10, 0.88, 0.52) * 0.75;
        }
    }

    return col;
}

vec3 renderThresholdAndGardenDetails(vec2 pix, vec2 grid, vec2 doorC, float doorHW, vec3 col) {
    vec2 dp = pix - doorC;

    // Carved limestone threshold sill at the bottom of the archway
    if (abs(dp.x) <= doorHW + 4.0 && pix.y >= doorC.y - 34.0 && pix.y <= doorC.y - 29.5) {
        float sillN = (vnoise(pix * 0.32) - 0.5) * 0.06;
        vec3 sillCol = pix.y > doorC.y - 31.2 ? vec3(0.46, 0.36, 0.28) : vec3(0.24, 0.18, 0.16);
        sillCol += vec3(0.32, 0.24, 0.12) * exp(-abs(dp.x) / (doorHW * 0.75));
        col = sillCol + vec3(sillN);
    }

    // Small olive/hyssop sprigs growing from stone cracks on both sides of the doorway base
    for (int s = 0; s < 2; ++s) {
        float side = s == 0 ? -1.0 : 1.0;
        vec2 sprBase = doorC + vec2(side * (doorHW - 5.0), -29.0);
        float sway = sin(iTime * 1.6 + float(s) * 2.1) * 0.9;
        for (int b = 0; b < 3; ++b) {
            float fb = float(b);
            vec2 tip = sprBase + vec2(-side * (3.0 + fb * 2.5) + sway, 5.0 + fb * 2.5);
            if (sdSegment(pix, sprBase, tip) < 0.75) {
                col = vec3(0.16, 0.30, 0.16);
            }
            if (length(pix - tip) < 1.2) {
                col = vec3(0.28, 0.44, 0.24);
            }
        }
    }

    // Drifting golden dawn petals / pollen gliding gently through the doorway air
    for (int p = 0; p < 10; ++p) {
        float fp = float(p);
        float px = doorC.x - 44.0 + mod(iTime * (3.2 + hash11(fp * 5.7) * 1.8) + fp * 19.0, 92.0);
        float py = doorC.y - 24.0 + mod(fp * 11.3 + iTime * 1.4 + sin(iTime * 1.5 + fp) * 4.0, 62.0);
        if (length(pix - floor(vec2(px, py))) < 0.72) {
            col = mix(col, vec3(1.18, 0.98, 0.64), 0.78);
        }
    }

    return col;
}

vec3 renderCaveAtmosphereDetails(vec2 pix, vec2 grid, vec2 doorC, vec3 col) {
    // Anchored stone plinth / base step beneath the carved burial bench + contact shadow
    float bx0 = floor(grid.x * 0.055);
    float bx1 = floor(grid.x * 0.385);
    if (pix.x >= bx0 && pix.x <= bx1 && pix.y >= 6.0 && pix.y < 10.0) {
        float plinthShade = pix.y >= 8.0 ? 0.18 : 0.10;
        vec3 pCol = vec3(plinthShade, plinthShade * 0.78, plinthShade * 0.85);
        pCol += vec3(0.24, 0.16, 0.08) * smoothstep(grid.x * 0.18, bx1, pix.x);
        col = pCol;
    }
    if (pix.x >= bx0 - 4.0 && pix.x <= bx1 + 6.0 && pix.y >= 3.0 && pix.y < 6.0) {
        col *= 0.68;
    }

    // Subtle damp green-teal lichen clusters on upper limestone crevices
    vec2 lichCell = floor(pix * 0.16);
    float lr = hash12(lichCell + vec2(21.4, 7.2));
    if (lr > 0.93 && pix.y > doorC.y + 24.0 && abs(pix.x - doorC.x) > 74.0) {
        if (vnoise(pix * 0.42) > 0.55) {
            col = mix(col, vec3(0.11, 0.18, 0.13), 0.45);
        }
    }

    // Rough mossy boulders resting along the left & right lower cave walls
    for (int b = 0; b < 3; ++b) {
        float fb = float(b);
        vec2 bPos = b == 0
            ? floor(vec2(grid.x * 0.07, 16.0))
            : (b == 1 ? floor(vec2(grid.x * 0.86, 14.0)) : floor(vec2(grid.x * 0.91, 20.0)));
        vec2 bRad = b == 1 ? vec2(11.0, 7.0) : vec2(8.5, 5.5);
        vec2 bp = pix - bPos;
        if (sdEllipse(bp, bRad) < 0.0) {
            float bNoise = (vnoise(pix * 0.35) - 0.5) * 0.07;
            vec3 bCol = mix(vec3(0.08, 0.06, 0.09), vec3(0.22, 0.16, 0.14), smoothstep(-bRad.y, bRad.y, bp.y));
            if (bp.y > 0.0 && vnoise(pix * 0.25) > 0.58) {
                bCol = mix(bCol, vec3(0.11, 0.19, 0.12), 0.48);
            }
            col = bCol + vec3(bNoise);
        }
    }

    // Tiny warm ember sparks rising slowly from both oil lamps
    for (int e = 0; e < 4; ++e) {
        float fe = float(e);
        vec2 lampBase = e < 2
            ? floor(vec2(grid.x * 0.16 + 9.6, doorC.y + 12.0))
            : floor(vec2(grid.x * 0.80 + 13.5, doorC.y - 11.5));
        float life = mod(iTime * 0.35 + fe * 0.27, 1.0);
        vec2 ePos = lampBase + vec2(sin(iTime * 2.8 + fe * 3.0) * 1.8, life * 16.0);
        if (length(pix - floor(ePos)) < 0.70) {
            col += vec3(1.24, 0.78, 0.28) * sin(life * PI) * 0.72;
        }
    }

    return col;
}

vec3 renderWinglessAngel(
    vec2 pix,
    vec2 basePos,
    float facingDir,
    float timePhase,
    bool seated,
    vec3 col
) {
    // Wingless human-form angel dressed in radiant white robes ("vestidos de blanco
    // y que resplandezcan un poco") — serene, gentle breathing & soft aura.
    float breath = sin(iTime * 1.35 + timePhase) * 0.55;
    vec2 p = pix - basePos;
    p.y -= breath * 0.35;

    // Soft celestial white-gold radiance around the angel
    float auraD = length((p - vec2(0.0, seated ? 21.0 : 26.0)) * vec2(0.92, 0.68));
    float auraPulse = 0.90 + 0.10 * sin(iTime * 1.1 + timePhase);
    col += vec3(1.18, 1.14, 0.98) * exp(-auraD / 21.0) * 0.28 * auraPulse;

    float bodyH = seated ? 40.0 : 49.0;
    if (p.y < -2.0 || p.y > bodyH + 12.0 || abs(p.x) > 19.0) return col;

    // Gentle warm light pool on the stone floor/bench beneath the angel
    if (p.y >= -2.0 && p.y <= 3.0 && abs(p.x) < 12.0) {
        col += vec3(0.85, 0.80, 0.64) * exp(-abs(p.x) / 6.5) * 0.16 * auraPulse;
    }

    // Flowing white robe skirt & tunic
    if (p.y >= 0.0 && p.y <= bodyH - 9.0) {
        float t = clamp(p.y / (bodyH - 9.0), 0.0, 1.0);
        float robeW = mix(10.0, 5.4, t) + sin(iTime * 1.5 + p.y * 0.16 + timePhase) * 0.4 * (1.0 - t);
        if (seated && p.y < 14.0) robeW += 2.8 * facingDir;
        if (abs(p.x) <= robeW) {
            float fold = sin(p.x * 1.05 + p.y * 0.14) * 0.08;
            float sideShade = smoothstep(-robeW, robeW, p.x * facingDir);
            vec3 robeCol = mix(vec3(0.84, 0.87, 0.93), vec3(1.20, 1.16, 1.04), 0.55 + 0.45 * sideShade);
            robeCol += vec3(fold);
            // Subtle pale-gold waist sash & collar trim
            if (abs(p.y - (bodyH * 0.48)) < 1.5) {
                robeCol = mix(robeCol, vec3(1.08, 0.94, 0.58), 0.80);
            }
            if (p.y > bodyH - 12.0 && abs(p.x) < 3.6) {
                robeCol = mix(robeCol, vec3(1.06, 0.96, 0.68), 0.55);
            }
            col = robeCol;
        }
    }

    // Shoulders & white mantle drape
    vec2 shP = p - vec2(0.0, bodyH - 11.5);
    if (sdEllipse(shP, vec2(7.2, 4.8)) < 0.0) {
        col = vec3(1.16, 1.14, 1.06);
    }

    // Draped sleeve & gentle gesturing arm toward the folded shroud / empty bench
    vec2 armStart = vec2(facingDir * 4.2, bodyH - 12.0);
    vec2 armEnd   = vec2(facingDir * 11.2, bodyH - 16.0 + sin(iTime * 1.2 + timePhase) * 0.6);
    if (sdSegment(p, armStart, armEnd) < 1.75) {
        col = vec3(1.12, 1.08, 0.98);
    }
    if (length(p - armEnd) < 1.55) {
        col = vec3(0.96, 0.82, 0.70);
    }

    // Second resting hand near the waist/lap
    vec2 hand2 = vec2(facingDir * 3.8, bodyH * 0.46);
    if (length(p - hand2) < 1.4) {
        col = vec3(0.95, 0.81, 0.69);
    }

    // Head & gentle hair (warm human face, no wings)
    vec2 headC = vec2(0.0, bodyH - 2.5);
    vec2 hp = p - headC;
    if (length(hp * vec2(1.08, 0.95)) < 4.1) {
        col = vec3(0.96, 0.82, 0.70);
        if (abs(hp.y - 0.3) < 0.65 && abs(hp.x - facingDir * 1.35) < 0.65) {
            col = vec3(0.28, 0.22, 0.20);
        }
    }
    if (length((hp - vec2(-facingDir * 1.0, 0.7)) * vec2(0.95, 0.95)) < 4.4 &&
        (hp.y > 1.5 || hp.x * facingDir < -0.5)) {
        col = vec3(0.40, 0.28, 0.20);
    }

    // Soft diffuse golden-white radiance behind the head (no harsh outline)
    float headGlow = exp(-length(hp - vec2(0.0, 0.5)) / 7.5);
    col += vec3(1.22, 1.14, 0.82) * headGlow * 0.26 * auraPulse;

    return col;
}

vec3 renderArchwayVines(vec2 pix, vec2 doorC, float doorHW, float doorRectH, vec3 col) {
    for (int v = 0; v < 9; ++v) {
        float fv = float(v);
        float vx = doorC.x - 48.0 + fv * 12.0;
        float vLen = 9.0 + hash11(fv * 4.3) * 15.0;
        float vTop = doorC.y + doorRectH + sqrt(max(0.0, doorHW * doorHW - (vx - doorC.x) * (vx - doorC.x)));
        float sway = sin(iTime * 1.35 + fv * 0.9) * 1.3;
        float prog = clamp((vTop - pix.y) / vLen, 0.0, 1.0);
        float vineX = vx + sway * prog;

        if (pix.y <= vTop && pix.y >= vTop - vLen) {
            if (abs(pix.x - vineX) < 1.05) {
                col = vec3(0.09, 0.18, 0.11);
            }
            // Small alternating ivy leaves along the hanging vine
            float leafPhase = fract((vTop - pix.y) * 0.24);
            float side = mod(floor((vTop - pix.y) * 0.24), 2.0) > 0.5 ? 1.0 : -1.0;
            if (leafPhase > 0.25 && leafPhase < 0.75) {
                vec2 leafPos = vec2(vineX + side * 2.1, pix.y);
                if (abs(pix.x - leafPos.x) < 1.6) {
                    col = vec3(0.14, 0.27, 0.15);
                }
            }
            // Tiny white blossom at the tip of occasional vines
            if (mod(fv, 3.0) < 0.5 && length(pix - vec2(vx + sway, vTop - vLen)) < 1.2) {
                col = vec3(0.95, 0.92, 0.82);
            }
        }
    }
    return col;
}

// ============================================================================
// 3. Main Shader Entry
// ============================================================================

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 232.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);

    vec2 doorC = floor(vec2(grid.x * 0.52 - mouse.x * 3.0, grid.y * 0.44));
    float doorHW = 70.0;
    float doorRectH = 48.0;
    vec2 dp = pix - doorC;
    float edgeNoise = (vnoise(pix * 0.14) - 0.5) * 6.5;

    // Archway mask (looking OUT through the open stone tomb doorway)
    bool inDoor = (abs(dp.x) <= doorHW + edgeNoise && dp.y >= -32.0 && dp.y <= doorRectH) ||
                  (dp.y > doorRectH && length((dp - vec2(0.0, doorRectH)) * vec2(1.0, 1.05)) <= doorHW + edgeNoise);

    vec3 col = vec3(0.0);

    // 1) OUTSIDE WORLD vs INTERIOR CAVE
    if (inDoor) {
        col = renderDawnSky(pix, doorC, doorHW, doorRectH, mouse);
        col = renderGardenOutside(pix, doorC, col);
        col = renderRolledMillstone(pix, doorC, doorHW, col);
    } else {
        col = renderCaveInterior(pix, doorC, doorHW, doorRectH);
        col = renderCaveLeftAlcoveAndPillars(pix, grid, doorC, col);
        col = renderCaveRightAlcove(pix, grid, doorC, col);
        col = renderCaveCeilingAndDrippingWater(pix, grid, doorC, doorHW, doorRectH, col);
    }

    // 2) FOREGROUND CARVED BURIAL BENCH + FOLDED SHROUD & HEADCLOTH
    col = renderBenchAndFoldedShroud(pix, grid, col);
    col = renderCaveAtmosphereDetails(pix, grid, doorC, col);
    col = renderThresholdAndGardenDetails(pix, grid, doorC, doorHW, col);

    // 3) THE TWO WINGLESS RADIANT ANGELS IN WHITE ROBES (Head & Foot of the Bench)
    // Angel 1: Seated/resting gently at the head (left) end of the stone burial bench
    vec2 angelHeadPos = floor(vec2(grid.x * 0.105, 48.0));
    col = renderWinglessAngel(pix, angelHeadPos, 1.0, 0.0, true, col);

    // Angel 2: Standing gracefully at the foot (right) end of the bench, gesturing toward it
    vec2 angelFootPos = floor(vec2(grid.x * 0.420, 18.0));
    col = renderWinglessAngel(pix, angelFootPos, -1.0, 1.85, false, col);

    // 4) HANGING ARCHWAY IVY & BLOSSOMS
    col = renderArchwayVines(pix, doorC, doorHW, doorRectH, col);

    // 5) VOLUMETRIC SUNRISE SHAFTS & CAVE MOTHS
    col = renderVolumetricSunriseShaft(pix, doorC, doorHW, col);

    // 5) SOFT MORNING MIST DRIFTING ACROSS THE THRESHOLD
    float mistY = exp(-abs(pix.y - (doorC.y - 28.0)) / 9.0);
    float mistNoise = fbm(vec2(pix.x * 0.035 - iTime * 0.08, pix.y * 0.06));
    float mistMask = exp(-abs(dp.x) / (doorHW * 1.15)) * mistY * smoothstep(0.38, 0.78, mistNoise);
    col = mix(col, vec3(1.06, 0.94, 0.74), mistMask * 0.22);

    // 6) FLOATING GOLDEN SUNRISE DUST MOTES INSIDE THE LIGHT SHAFT
    for (int i = 0; i < 28; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.1) * grid.x + iTime * (2.2 + hash11(fi * 3.1) * 2.4), grid.x);
        float py = mod(hash11(fi * 4.9) * grid.y * 0.88 + sin(iTime * 0.85 + fi) * 3.5, grid.y * 0.88);
        if (length(pix - floor(vec2(px, py))) < 0.74) {
            float mLit = exp(-length(vec2(px, py) - doorC) / 98.0);
            float twinkle = 0.70 + 0.30 * sin(iTime * 2.4 + fi * 1.9);
            col += vec3(1.30, 1.06, 0.56) * mLit * twinkle * 0.84;
        }
    }

    // Gentle vignette & ACES soft tone mapping
    float vig = 1.0 - smoothstep(0.42, 0.98, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.80 + 0.20 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
