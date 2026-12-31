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

float sdEllipse(vec2 p, vec2 r) {
    return length(p / max(r, vec2(0.001))) - 1.0;
}

vec3 renderExtraSkyAndShoreVillages(vec2 pix, vec2 grid, float seaY, vec2 sunPos, vec3 col) {
    if (pix.y < seaY) return col;

    // Distant whitewashed eastern Galilean fishing village on the far-right shore
    for (int h = 0; h < 4; ++h) {
        float fh = float(h);
        vec2 hp = pix - floor(vec2(grid.x * (0.83 + fh * 0.032), seaY + 1.0));
        float hw = h == 1 ? 3.8 : 2.5;
        float hh = h == 1 ? 5.2 : 3.2;
        if (abs(hp.x) <= hw && hp.y >= 0.0 && hp.y <= hh) {
            col = vec3(0.84, 0.78, 0.70);
            if (hp.y > hh - 1.0) col = vec3(0.68, 0.36, 0.24);
            if (abs(hp.x) < 0.7 && abs(hp.y - 1.6) < 0.7) col = vec3(0.28, 0.22, 0.24);
        }
    }

    // Distant palm silhouettes by the eastern village
    for (int p = 0; p < 2; ++p) {
        vec2 tp = pix - floor(vec2(grid.x * (0.81 + float(p) * 0.14), seaY + 1.0));
        if (abs(tp.x) < 0.6 && tp.y >= 0.0 && tp.y <= 7.0) col = vec3(0.26, 0.20, 0.16);
        if (sdEllipse(tp - vec2(0.0, 7.2), vec2(2.6, 1.4)) < 0.0) col = vec3(0.18, 0.28, 0.16);
    }

    // High-altitude wispy cirrus streaks in the upper cerulean sky
    for (int c = 0; c < 3; ++c) {
        float fc = float(c);
        float cx = mod(fc * 112.0 + iTime * 0.8, grid.x + 80.0) - 40.0;
        float cy = grid.y * (0.86 + fc * 0.04);
        vec2 cp = pix - floor(vec2(cx, cy));
        if (sdEllipse(cp, vec2(24.0, 1.8)) < 0.0) {
            col = mix(col, vec3(0.88, 0.86, 0.92), 0.32);
        }
    }

    // Soft morning mist curling along the base of the distant Golan ridges
    float mistBand = exp(-abs(pix.y - (seaY + 2.5)) / 4.5);
    float mistN = vnoise(vec2(pix.x * 0.04 - iTime * 0.08, pix.y * 0.1));
    col = mix(col, vec3(1.06, 0.92, 0.70), mistBand * smoothstep(0.45, 0.85, mistN) * 0.32);

    // Distant terraced olive groves on the far Golan hillside above the eastern shore
    if (pix.x > grid.x * 0.62 && pix.x < grid.x * 0.88 && pix.y > seaY + 2.0 && pix.y < seaY + 7.5) {
        if (mod(floor(pix.y), 2.5) < 0.8) col = mix(col, vec3(0.44, 0.46, 0.38), 0.35);
    }

    return col;
}

vec3 renderExtraLakeDetails(vec2 pix, vec2 grid, float seaY, vec2 sunPos, vec3 col) {
    if (pix.y >= seaY) return col;

    // 4th small wooden fishing skiff anchored near the eastern village
    vec2 skPos = floor(vec2(grid.x * 0.86, seaY - 6.0 + sin(iTime * 1.4) * 0.5));
    vec2 sp = pix - skPos;
    if (abs(sp.x) <= 4.2 && sp.y >= 0.0 && sp.y <= 1.6) col = vec3(0.28, 0.18, 0.12);
    if (abs(sp.x) < 0.5 && sp.y > 1.6 && sp.y <= 6.0) col = vec3(0.28, 0.18, 0.12);

    // Occasional leaping silver fish splashing near the left net-casting boat
    float jCycle = mod(iTime * 0.42, 1.0);
    if (jCycle < 0.42) {
        float jt = jCycle / 0.42;
        vec2 jp = floor(vec2(grid.x * 0.27 + jt * 6.0, seaY - 12.0 + sin(jt * PI) * 5.0));
        if (sdEllipse(pix - jp, vec2(1.6, 0.65)) < 0.0) col = vec3(0.96, 1.02, 1.08);
    }

    // Subtle warm golden sun-sparkles dancing along the morning lake surface
    vec2 spCell = floor(pix * vec2(0.35, 0.65));
    if (hash12(spCell + vec2(floor(iTime * 2.5), 4.1)) > 0.992 && abs(pix.x - sunPos.x) < 42.0) {
        col += vec3(1.18, 1.02, 0.64) * 0.65;
    }

    return col;
}

vec3 renderHillsideCampAndSpring(vec2 pix, vec2 grid, vec3 col) {
    // Second smaller gnarled olive/fig tree on the far-left slope
    vec2 flBase = floor(vec2(grid.x * 0.075, mountH(grid, grid.x * 0.075) - 2.0));
    vec2 flp = pix - flBase;
    if (flp.y >= 0.0 && flp.y <= 14.0 && abs(flp.x - sin(flp.y * 0.2) * 1.4) < mix(2.2, 1.1, flp.y / 14.0)) {
        col = vec3(0.26, 0.17, 0.11);
    }
    float sway = sin(iTime * 1.3 + 1.0) * 0.6;
    if (sdEllipse(flp - vec2(sway, 17.5), vec2(10.5, 6.2)) < 0.0) {
        float leafN = vnoise(flp * 0.42);
        vec3 c = mix(vec3(0.14, 0.26, 0.14), vec3(0.38, 0.50, 0.24), leafN);
        if (flp.x > 0.0) c += vec3(0.10, 0.10, 0.04);
        col = c;
    }

    // Grazing white sheep flock on the far-left grassy slope
    for (int sh = 0; sh < 4; ++sh) {
        float fsh = float(sh);
        vec2 shp = pix - floor(vec2(grid.x * (0.04 + fsh * 0.028), 26.0 - mod(fsh * 3.0, 7.0)));
        if (sdEllipse(shp, vec2(2.3, 1.3)) < 0.0) col = vec3(0.92, 0.88, 0.80);
        if (length(shp - vec2(2.2, 0.4)) < 0.8) col = vec3(0.22, 0.18, 0.16);
    }

    // Small bubbling hillside spring & limestone catch-basin on the lower-right meadow
    vec2 sprC = floor(vec2(grid.x * 0.72, 18.0));
    vec2 spp = pix - sprC;
    if (sdEllipse(spp, vec2(8.5, 3.6)) < 0.0) {
        float rip = 0.84 + 0.16 * sin(length(spp) * 1.5 - iTime * 2.6);
        col = vec3(0.24, 0.42, 0.58) * rip;
    }
    if (sdEllipse(spp - vec2(0.0, 2.2), vec2(7.0, 1.8)) < 0.0 && spp.y > 1.8) {
        col = vec3(0.46, 0.42, 0.36);
    }
    // Reeds & cattails beside the hillside spring
    for (int r = 0; r < 4; ++r) {
        float fr = float(r);
        vec2 rp = pix - (sprC + vec2(6.5 + fr * 2.0, -1.0));
        float sw = sin(iTime * 1.8 + fr) * 0.7;
        if (rp.y >= 0.0 && rp.y <= 7.0 && abs(rp.x - sw * (rp.y / 7.0)) < 0.6) {
            col = vec3(0.14, 0.28, 0.14);
        }
        if (length(rp - vec2(sw, 6.5)) < 0.9) col = vec3(0.36, 0.22, 0.14);
    }

    // Rustic shepherd's sun-canopy & resting water amphora on the lower-left slope
    vec2 canC = floor(vec2(grid.x * 0.19, 14.0));
    vec2 cp = pix - canC;
    if ((abs(cp.x + 5.5) < 0.7 || abs(cp.x - 5.5) < 0.7) && cp.y >= 0.0 && cp.y <= 7.5) {
        col = vec3(0.28, 0.18, 0.12);
    }
    if (cp.y >= 6.8 && cp.y <= 9.0 && abs(cp.x) <= 6.5) {
        col = vec3(0.68, 0.52, 0.32);
    }
    if (length(cp - vec2(7.5, 1.5)) < 1.5) col = vec3(0.62, 0.34, 0.20);

    // Woven provision baskets & clay jars resting beside the seated multitude
    for (int b = 0; b < 4; ++b) {
        float fb = float(b);
        float bx = grid.x * (0.28 + fb * 0.14);
        float by = mountH(grid, bx) - 18.0 - mod(fb, 2.0) * 6.0;
        vec2 bp = pix - floor(vec2(bx, by));
        if (bp.y >= 0.0 && bp.y <= 2.8 && abs(bp.x) <= 1.8) col = vec3(0.64, 0.46, 0.24);
    }

    // Lush foreground rosemary, lavender & thyme shrubs across the bottom hillside
    for (int sh = 0; sh < 8; ++sh) {
        float fsh = float(sh);
        vec2 sPos = floor(vec2(grid.x * (0.08 + fsh * 0.12), 5.0 + mod(fsh * 7.0, 14.0)));
        vec2 sp = pix - sPos;
        if (sdEllipse(sp, vec2(4.2, 2.2)) < 0.0) {
            vec3 sCol = mix(vec3(0.08, 0.18, 0.10), vec3(0.20, 0.34, 0.16), vnoise(pix * 0.45));
            if (sp.y > 0.4 && hash12(floor(pix * 0.5)) > 0.80) sCol = vec3(0.68, 0.54, 0.86);
            col = sCol;
        }
    }

    // Stepping-stone slabs & wooden trail marker along the winding left footpath
    for (int st = 0; st < 5; ++st) {
        float fst = float(st);
        float sy = 6.0 + fst * 8.5;
        float sx = grid.x * (0.14 + 0.26 * pow(sy / max(1.0, mountH(grid, grid.x * 0.25)), 0.92)) + sin(sy * 0.10) * 6.0;
        if (sdEllipse(pix - floor(vec2(sx, sy)), vec2(2.6, 1.0)) < 0.0) {
            col = mix(col, vec3(0.60, 0.52, 0.42), 0.72);
        }
    }

    return col;
}

vec3 renderDisciplesAndMeadowPolish(vec2 pix, vec2 grid, vec3 col) {
    // Inner circle of closest disciples seated on the limestone terrace near Jesus
    for (int d = 0; d < 6; ++d) {
        float fd = float(d);
        float dx = grid.x * (0.43 + fd * 0.028);
        if (abs(dx - grid.x * 0.50) > 5.0) {
            float dy = mountH(grid, dx) - 3.5;
            vec2 dp = pix - floor(vec2(dx, dy));
            if (abs(dp.x) <= 2.0 && dp.y >= 0.0 && dp.y <= 4.5) {
                col = mod(fd, 2.0) < 0.5 ? vec3(0.32, 0.42, 0.62) : vec3(0.62, 0.36, 0.22);
            }
            if (length(dp - vec2(0.0, 5.5)) <= 1.3) col = vec3(0.76, 0.56, 0.42);
        }
    }

    // Subtle morning dew glints across the foreground meadow grass
    for (int dw = 0; dw < 12; ++dw) {
        float fdw = float(dw);
        float dx = grid.x * (0.06 + fdw * 0.08);
        float dy = 4.0 + mod(fdw * 9.0, 22.0);
        if (length(pix - floor(vec2(dx, dy))) < 0.72) {
            col += vec3(1.12, 1.06, 0.80) * (0.5 + 0.5 * sin(iTime * 2.5 + fdw * 2.1)) * 0.48;
        }
    }

    // Floating white dandelion seeds drifting on the morning breeze
    for (int ds = 0; ds < 8; ++ds) {
        float fds = float(ds);
        float dx = mod(hash11(fds * 5.7) * grid.x + iTime * (2.8 + hash11(fds * 2.3) * 1.5), grid.x);
        float dy = 10.0 + mod(hash11(fds * 8.1) * 52.0 + sin(iTime * 1.4 + fds) * 4.0, 52.0);
        if (length(pix - floor(vec2(dx, dy))) < 0.68) col += vec3(1.12, 1.08, 0.92) * 0.58;
    }

    // Subtle golden-hour tree shadow beneath the right gnarled olive tree
    vec2 shC = floor(vec2(grid.x * 0.86, mountH(grid, grid.x * 0.87) - 9.0));
    if (sdEllipse(pix - shC, vec2(12.0, 3.8)) < 0.0) col *= 0.82;

    return col;
}

vec3 renderSermonExtraMeadowAndGear(vec2 pix, vec2 grid, float seaY, vec3 col) {
    // Carved limestone pilgrim bench & resting satchel under the right olive tree
    vec2 bnC = floor(vec2(grid.x * 0.92, mountH(grid, grid.x * 0.92) - 14.0));
    vec2 bp = pix - bnC;
    if (abs(bp.x) <= 5.5 && bp.y >= 0.0 && bp.y <= 2.8) {
        col = bp.y > 1.4 ? vec3(0.62, 0.54, 0.44) : vec3(0.32, 0.26, 0.24);
    }
    if ((abs(bp.x + 3.5) < 1.0 || abs(bp.x - 3.5) < 1.0) && bp.y >= -2.2 && bp.y < 0.0) {
        col = vec3(0.28, 0.22, 0.20);
    }

    // Small wooden shepherd's staff & folded travel cloak beside the left canopy
    vec2 stA = floor(vec2(grid.x * 0.21, 14.0));
    if (sdSegment(pix, stA, stA + vec2(3.0, 10.0)) < 0.6) col = vec3(0.30, 0.19, 0.11);
    if (sdEllipse(pix - (stA + vec2(-2.0, 1.5)), vec2(2.6, 1.2)) < 0.0) col = vec3(0.34, 0.40, 0.56);

    // Extra colorful wildflower clusters (scarlet poppies, golden lilies, purple iris)
    for (int f = 0; f < 24; ++f) {
        float ff = float(f);
        float fx = grid.x * (0.04 + ff * 0.039);
        float fy = 3.0 + mod(ff * 13.0, 26.0);
        float sw = sin(iTime * 2.0 + ff * 1.3) * 0.6;
        if (pix.y >= fy && pix.y <= fy + 3.2 && abs(pix.x - (fx + sw)) < 0.55) {
            col = vec3(0.14, 0.28, 0.13);
        }
        if (length(pix - floor(vec2(fx + sw, fy + 3.5))) < 1.05) {
            col = mod(ff, 3.0) < 1.0 ? vec3(0.96, 0.26, 0.24)
                : (mod(ff, 3.0) < 2.0 ? vec3(1.02, 0.86, 0.30) : vec3(0.76, 0.56, 0.90));
        }
    }

    // Pair of small drinking sparrows hopping beside the lower-right hillside spring
    for (int sp = 0; sp < 2; ++sp) {
        float fsp = float(sp);
        vec2 spp = pix - floor(vec2(grid.x * 0.69 + fsp * 4.0, 20.5 + abs(sin(iTime * 3.5 + fsp)) * 0.8));
        if (sdEllipse(spp, vec2(1.2, 0.8)) < 0.0) col = vec3(0.46, 0.36, 0.28);
    }

    // Low mossy limestone boulders & wildflower tufts along the bottom-center slope
    for (int b = 0; b < 6; ++b) {
        float fb = float(b);
        vec2 bPos = floor(vec2(grid.x * (0.28 + fb * 0.095), 4.0 + mod(fb * 5.0, 10.0)));
        if (sdEllipse(pix - bPos, vec2(3.6, 1.8)) < 0.0) {
            col = mix(vec3(0.16, 0.15, 0.17), vec3(0.40, 0.35, 0.30), smoothstep(-1.8, 1.8, pix.y - bPos.y));
        }
    }

    // Subtle sunlit golden rim on the upper crest of the left-mid dry-stone wall
    float lWallY = mountH(grid, pix.x) - 10.0;
    if (pix.x > grid.x * 0.36 && pix.x < grid.x * 0.62 && abs(pix.y - lWallY) < 0.8) {
        col += vec3(0.16, 0.14, 0.06);
    }

    // Distant cypresses flanking the eastern Galilean fishing village
    for (int cy = 0; cy < 3; ++cy) {
        float cx = grid.x * (0.80 + float(cy) * 0.065);
        float cyY = seaY + 1.0;
        if (pix.y >= cyY && pix.y <= cyY + 9.0 && abs(pix.x - cx) <= 1.5 * (1.0 - (pix.y - cyY) / 9.5)) {
            col = vec3(0.14, 0.24, 0.16);
        }
    }

    // Soft golden aura motes ascending gently around Jesus on the limestone outcrop
    for (int gm = 0; gm < 8; ++gm) {
        float fgm = float(gm);
        float life = mod(iTime * 0.22 + fgm * 0.14, 1.0);
        vec2 gp = floor(vec2(grid.x * (0.48 + fgm * 0.006) + sin(iTime * 1.4 + fgm) * 2.5, mountH(grid, grid.x * 0.50) + 4.0 + life * 24.0));
        if (length(pix - gp) < 0.68) col += vec3(1.26, 1.12, 0.62) * sin(life * PI) * 0.68;
    }

    return col;
}

vec3 renderSermonForegroundPolish(vec2 pix, vec2 grid, float seaY, vec2 sunPos, vec3 col) {
    // Distant tiny flock of pelicans / gulls flying low over the eastern Sea of Galilee
    for (int gb = 0; gb < 4; ++gb) {
        float fgb = float(gb);
        float bx = mod(grid.x * 0.68 + iTime * (4.4 + fgb * 0.5) + fgb * 8.0, grid.x * 0.35) + grid.x * 0.62;
        float by = seaY + 8.0 + fgb * 3.0 + sin(iTime * 2.2 + fgb) * 1.5;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 6.5 + fgb * 1.8) > 0.0 ? 0.55 : -0.3;
        if (abs(bp.x) <= 1.6 && abs(bp.y - abs(bp.x) * fl) < 0.6) col = vec3(1.12, 1.06, 0.94);
    }

    // Wooden pilgrim signpost at the lower bend of the winding left footpath
    vec2 sgP = floor(vec2(grid.x * 0.22, 22.0));
    if (abs(pix.x - sgP.x) < 0.6 && pix.y >= sgP.y && pix.y <= sgP.y + 6.5) col = vec3(0.28, 0.18, 0.11);
    if (pix.x >= sgP.x - 0.5 && pix.x <= sgP.x + 3.5 && abs(pix.y - (sgP.y + 5.5)) < 0.9) col = vec3(0.46, 0.32, 0.20);

    // Subtle shimmering golden-white reflection of the sun on the distant eastern village roofs
    if (pix.y > seaY + 3.0 && pix.y < seaY + 8.0 && pix.x > grid.x * 0.80 && pix.x < grid.x * 0.95) {
        col += vec3(0.14, 0.10, 0.04);
    }

    // Gentle morning breeze grass-blades along the very bottom edge of the meadow
    if (pix.y < 3.0) {
        float bl = hash11(pix.x * 1.9 + 5.3);
        if (bl > 0.64 && pix.y < 1.2 + bl * 1.6) col *= 0.84;
    }

    return col;
}

vec3 renderSermonDonkeyCartAndCairn(vec2 pix, vec2 grid, float seaY, vec3 col) {
    // Small wooden pilgrim cart parked quietly near the bottom-left footpath entrance
    vec2 ctC = floor(vec2(grid.x * 0.13, 8.0));
    vec2 cp = pix - ctC;
    if (abs(cp.x) <= 5.5 && cp.y >= 2.0 && cp.y <= 5.5) {
        col = mix(vec3(0.28, 0.18, 0.11), vec3(0.46, 0.30, 0.18), smoothstep(2.0, 5.5, cp.y));
    }
    if (sdEllipse(cp - vec2(-1.5, 6.2), vec2(3.0, 1.5)) < 0.0 ||
        sdEllipse(cp - vec2(2.2, 6.0), vec2(2.4, 1.4)) < 0.0) {
        col = vec3(0.76, 0.64, 0.44);
    }
    for (int w = 0; w < 2; ++w) {
        vec2 wc = ctC + vec2(w == 0 ? -3.2 : 3.2, 1.8);
        float wd = abs(length(pix - wc) - 2.2);
        if (wd < 0.7 || (length(pix - wc) < 2.2 && (abs(pix.x - wc.x) < 0.45 || abs(pix.y - wc.y) < 0.45))) {
            col = vec3(0.22, 0.14, 0.09);
        }
    }

    // Stacked limestone cairn beside the hillside spring
    vec2 crC = floor(vec2(grid.x * 0.65, 16.0));
    for (int c = 0; c < 4; ++c) {
        float fc = float(c);
        vec2 crp = pix - (crC + vec2(0.0, fc * 1.6));
        if (sdEllipse(crp, vec2(2.6 - fc * 0.4, 0.9)) < 0.0) {
            col = mix(vec3(0.28, 0.24, 0.22), vec3(0.56, 0.48, 0.40), smoothstep(-1.0, 1.0, crp.y));
        }
    }

    // Distant stone shepherd's hut & terraced olive grove on the eastern Golan slope
    vec2 hutP = pix - floor(vec2(grid.x * 0.73, seaY + 2.5));
    if (abs(hutP.x) <= 3.2 && hutP.y >= 0.0 && hutP.y <= 3.6) {
        col = vec3(0.58, 0.50, 0.46);
    }

    // Subtle sunlit leaf glints shimmering on the right gnarled olive tree
    vec2 olCell = floor(pix * 0.35);
    if (hash12(olCell + vec2(floor(iTime * 1.5), 9.4)) > 0.986) {
        if (pix.x > grid.x * 0.78 && pix.y > 40.0 && pix.y < grid.y * 0.56) {
            col += vec3(0.24, 0.28, 0.12);
        }
    }

    // Extra seated listeners along the outer-left & outer-right edges of the multitude
    for (int el = 0; el < 4; ++el) {
        float fel = float(el);
        float ex = grid.x * (el < 2 ? (0.12 + fel * 0.03) : (0.83 + (fel - 2.0) * 0.03));
        float ey = mountH(grid, ex) - 10.0 - mod(fel, 2.0) * 6.0;
        vec2 ep = pix - floor(vec2(ex, ey));
        if (abs(ep.x) <= 2.2 && ep.y >= 0.0 && ep.y <= 4.8) {
            col = mod(fel, 2.0) < 0.5 ? vec3(0.58, 0.28, 0.22) : vec3(0.32, 0.42, 0.58);
        }
        if (length(ep - vec2(0.0, 5.8)) <= 1.4) col = vec3(0.74, 0.54, 0.40);
    }

    // Subtle warm golden sun-rim on the tops of the distant whitewashed Capernaum roofs
    if (pix.x > grid.x * 0.03 && pix.x < grid.x * 0.12 && pix.y > seaY + 3.0 && pix.y < seaY + 7.5) {
        col += vec3(0.12, 0.09, 0.04);
    }

    // Extra white chamomile & wild clover tufts along the bottom-center meadow
    for (int ch = 0; ch < 12; ++ch) {
        float fch = float(ch);
        float cx = grid.x * (0.30 + fch * 0.035);
        float cy = 3.0 + mod(fch * 5.0, 9.0);
        if (length(pix - floor(vec2(cx, cy))) < 0.95) {
            col = mod(fch, 2.0) < 0.5 ? vec3(1.04, 0.98, 0.86) : vec3(0.96, 0.82, 0.30);
        }
    }

    // Soft morning mist wisp drifting low across the right-hand lake horizon
    float rMist = exp(-abs(pix.y - (seaY - 1.5)) / 3.5) * exp(-abs(pix.x - grid.x * 0.84) / 28.0);
    if (rMist > 0.15) col = mix(col, vec3(0.98, 0.88, 0.72), rMist * 0.22);

    // Small resting sheepdog & wooden water bucket beside the bottom-left pilgrim cart
    vec2 dogP = pix - floor(vec2(grid.x * 0.165, 8.0));
    if (sdEllipse(dogP, vec2(1.8, 0.9)) < 0.0) col = vec3(0.38, 0.26, 0.18);
    if (length(dogP - vec2(1.5, 0.7)) < 0.75) col = vec3(0.34, 0.22, 0.15);

    // Subtle warm sunrise glints on the hillside spring water
    vec2 sprW = floor(vec2(grid.x * 0.72, 18.0));
    if (length(pix - sprW) < 6.0 && hash12(floor(pix * 0.5) + floor(iTime * 2.5)) > 0.95) {
        col += vec3(1.16, 1.04, 0.68) * 0.55;
    }

    // Extra distant swallows circling gently above the eastern Galilean village
    for (int sw = 0; sw < 3; ++sw) {
        float fsw = float(sw);
        float bx = grid.x * 0.85 + cos(iTime * 0.8 + fsw * 2.1) * 14.0;
        float by = seaY + 18.0 + sin(iTime * 1.4 + fsw * 2.1) * 3.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 7.0 + fsw * 1.9) > 0.0 ? 0.55 : -0.3;
        if (abs(bp.x) <= 1.5 && abs(bp.y - abs(bp.x) * fl) < 0.55) col = vec3(1.12, 1.06, 0.94);
    }

    // Soft golden sun-rim on the top of the left olive/fig sapling
    vec2 sapTop = floor(vec2(grid.x * 0.075, mountH(grid, grid.x * 0.075) + 21.0));
    if (length(pix - sapTop) < 4.5) col += vec3(0.14, 0.14, 0.05);

    // Subtle foreground stone pebbles scattered along the lower-left footpath
    vec2 pbCell = floor(pix * 0.5);
    if (pix.y < 24.0 && pix.x < grid.x * 0.32 && hash12(pbCell + vec2(8.1, 3.4)) > 0.988) {
        col *= 0.82;
    }

    // Gentle warm light glow around the boy carrying the loaves & fish on the footpath
    vec2 boyGlow = floor(vec2(grid.x * 0.30, mountH(grid, grid.x * 0.30) * 0.62));
    col += vec3(0.92, 0.82, 0.48) * exp(-length(pix - boyGlow) / 10.0) * 0.08;

    // Small wooden water bucket & coiled rope beside the bottom-left pilgrim cart
    vec2 bkP = pix - floor(vec2(grid.x * 0.105, 8.0));
    if (abs(bkP.x) <= 1.2 && bkP.y >= 0.0 && bkP.y <= 2.4) {
        col = bkP.y > 1.8 ? vec3(0.32, 0.46, 0.60) : vec3(0.34, 0.22, 0.14);
    }

    // Swaying meadow grass tufts along the lower-right hillside
    for (int g = 0; g < 12; ++g) {
        float fg = float(g);
        float gx = grid.x * (0.58 + fg * 0.032);
        float gy = 4.0 + mod(fg * 7.0, 14.0);
        float sw = sin(iTime * 1.9 + fg * 1.2) * 0.6;
        if (pix.y >= gy && pix.y <= gy + 3.2 && abs(pix.x - (gx + sw)) < 0.55) {
            col = vec3(0.18, 0.34, 0.16);
        }
    }

    // Subtle golden sun-rim on the far-left distant hills
    float farL = seaY + 12.0 + 9.0 * sin(pix.x * 0.025 + 0.6) + 4.5 * sin(pix.x * 0.07);
    if (pix.x < grid.x * 0.42 && abs(pix.y - farL) < 0.8) {
        col += vec3(0.22, 0.16, 0.08);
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

        // Two parallax layers of golden morning clouds + closer slow drifting upper-left cloud
        float wrapW = grid.x + 170.0;
        vec2 c1 = vec2(mod(grid.x * 0.18 + iTime * 1.4, wrapW) - 85.0, grid.y * 0.78);
        vec2 c2 = vec2(mod(grid.x * 0.66 + iTime * 1.1, wrapW) - 85.0, grid.y * 0.84);
        vec2 c3 = vec2(mod(grid.x * 0.88 + iTime * 1.8, wrapW) - 85.0, grid.y * 0.68);
        vec2 c4 = vec2(mod(grid.x * 0.08 + iTime * 0.7, wrapW) - 85.0, grid.y * 0.90);
        float cl = max(max(morningCloud(pix, c1, 1.45), morningCloud(pix, c2, 1.35)),
                       max(morningCloud(pix, c3, 1.15), morningCloud(pix, c4, 1.65)));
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

        // Soaring white doves ("birds of the air") + 3 gulls circling above the net-casting boat
        for (int i = 0; i < 6; ++i) {
            float fi = float(i);
            float bx = mod(grid.x * (0.12 + fi * 0.16) + iTime * (4.0 + fi * 0.6), grid.x + 60.0) - 30.0;
            float by = grid.y * (0.64 + 0.12 * sin(fi * 2.1)) + sin(iTime * 2.2 + fi) * 3.0;
            vec2 bp = pix - floor(vec2(bx, by));
            float flap = sin(iTime * 6.8 + fi * 1.9) > 0.0 ? 0.65 : -0.3;
            if (abs(bp.x) <= 2.2 && abs(bp.y - abs(bp.x) * flap) < 0.65) col = vec3(1.14, 1.08, 0.96);
        }
        for (int g = 0; g < 3; ++g) {
            float fg = float(g);
            float gx = grid.x * 0.24 + cos(iTime * 0.95 + fg * 2.1) * (10.0 + fg * 3.0);
            float gy = seaY + 12.0 + sin(iTime * 1.3 + fg * 2.1) * 3.5;
            vec2 gp = pix - floor(vec2(gx, gy));
            float gf = sin(iTime * 7.6 + fg * 2.0) > 0.0 ? 0.6 : -0.3;
            if (abs(gp.x) <= 1.8 && abs(gp.y - abs(gp.x) * gf) < 0.55) col = vec3(1.16, 1.12, 1.00);
        }
    } else {
        // 2) Rich Shimmering Sea of Galilee (Reflections, Multi-Band Sun Path, Scanline Glints)
        float wy = (seaY - pix.y) / max(1.0, seaY);
        float row = floor(pix.y);
        float swayX = sin(row * 0.9 + iTime * 1.9) * 1.6;
        vec3 seaCol = mix(vec3(0.38, 0.56, 0.78), vec3(0.13, 0.27, 0.48), wy);

        // Soft mirrored reflection of the distant Golan Heights near the horizon line
        float refH = (12.0 + 9.0 * sin((pix.x + swayX) * 0.025 + 0.6) + 4.5 * sin((pix.x + swayX) * 0.07)) * 0.55;
        if (seaY - pix.y < refH) {
            seaCol = mix(seaCol, vec3(0.42, 0.40, 0.54), 0.36 * (1.0 - (seaY - pix.y) / max(1.0, refH)));
        }

        // Crisp distant shoreline mist/foam right along the lake horizon edge
        if (seaY - pix.y < 1.6) seaCol = mix(seaCol, vec3(0.88, 0.84, 0.74), 0.35);

        // Multi-band perspective horizontal ripple lines
        float ripple1 = sin(row * 1.7 + iTime * 2.4 + hash11(row) * 10.0) * 0.5 + 0.5;
        float ripple2 = sin(row * 2.9 - iTime * 1.8 + pix.x * 0.09) * 0.5 + 0.5;
        float sunTrack = exp(-abs(pix.x - sunPos.x) / (10.0 + wy * 30.0));
        float sunCore = exp(-abs(pix.x - sunPos.x) / (4.5 + wy * 12.0));

        // Soft cyan-white sparkling wave crests across the open lake
        if (ripple1 > 0.72 && ripple2 > 0.58) {
            seaCol = mix(seaCol, vec3(0.76, 0.88, 0.96), 0.30 * (1.0 - wy * 0.3));
        }
        // Subtle peach-gold dawn shimmer flanking the sun path
        if (ripple1 > 0.48) {
            seaCol = mix(seaCol, vec3(1.06, 0.80, 0.48), sunTrack * 0.62);
        }
        // Bright shimmering cream-gold reflection core directly under the rising sun
        if (ripple2 > 0.44 && sunCore > 0.25) {
            seaCol = mix(seaCol, vec3(1.24, 1.12, 0.72), sunCore * 0.78);
        }

        // Gentle fine pixel glints twinkling across calm patches
        float glint = hash12(floor(vec2(pix.x / 3.0, row)));
        if (glint > 0.986) {
            float tw = 0.5 + 0.5 * sin(iTime * 4.5 + glint * 50.0);
            seaCol += vec3(0.96, 0.92, 0.72) * tw * 0.36;
        }
        col = seaCol;
    }

    // Two tiny swimming water birds / grebes resting calmly with faint V-wake ripples
    for (int g = 0; g < 2; ++g) {
        float fg = float(g);
        float gx = mod(grid.x * (g == 0 ? 0.52 : 0.88) + iTime * (g == 0 ? 1.1 : -0.9), grid.x + 20.0) - 10.0;
        float gy = seaY - (g == 0 ? 16.0 : 12.0) + sin(iTime * 2.2 + fg) * 0.4;
        vec2 gp = pix - floor(vec2(gx, gy));
        if (abs(gp.x) <= 1.4 && abs(gp.y) < 0.7) col = vec3(0.24, 0.20, 0.22);
        if (abs(gp.x) > 1.4 && abs(gp.x) <= 4.2 && abs(gp.y + 0.6) < 0.5) col = mix(col, vec3(0.92, 0.90, 0.82), 0.45);
    }

    // Tiny glistening fish occasionally leaping in a quick arc + splash ripple ring
    float fishPhase = mod(iTime * 0.55, 1.0);
    vec2 fishBase = floor(vec2(grid.x * 0.41, seaY - 12.0));
    if (fishPhase < 0.24) {
        float fk = fishPhase / 0.24;
        vec2 fP = floor(fishBase + vec2(fk * 9.0, sin(fk * PI) * 5.0));
        if (length(pix - fP) < 0.85) col = vec3(1.18, 1.14, 0.96);
    } else if (fishPhase < 0.52) {
        float rk = (fishPhase - 0.24) / 0.28;
        float rD = length((pix - (fishBase + vec2(9.0, 0.0))) * vec2(0.55, 1.65));
        if (abs(rD - rk * 5.5) < 0.65) col = mix(col, vec3(1.06, 1.02, 0.88), (1.0 - rk) * 0.65);
    }

    // Three detailed Galilean wooden fishing boats (curved planked hulls, masts, lateen sails & wake)
    for (int i = 0; i < 3; ++i) {
        float fi = float(i);
        float bob = sin(iTime * (1.8 + fi * 0.35) + fi * 2.4) * 0.65;
        float bx = i == 0 ? grid.x * 0.23 + sin(iTime * 0.28) * 5.0 :
                  (i == 1 ? mod(grid.x * 0.78 - iTime * 1.9, grid.x + 40.0) - 20.0 :
                            grid.x * 0.67 + sin(iTime * 0.22 + 1.3) * 4.0);
        float by = seaY - (i == 0 ? 11.0 : (i == 1 ? 7.0 : 14.0)) + bob;
        vec2 bp = pix - floor(vec2(bx, by));
        float bScale = i == 1 ? 0.85 : 1.05;
        vec2 sp = bp / bScale;

        // Soft wake foam & dark hull reflection on water right beneath boat
        if (abs(sp.x) <= 8.5 && sp.y >= -3.5 && sp.y <= -1.2) {
            col = mix(col, vec3(0.24, 0.36, 0.50), 0.45);
        }
        if (i == 1 && sp.x > 6.5 && sp.x < 14.0 && abs(sp.y + 0.8) < 0.7 && sin(pix.x * 0.9 + iTime * 4.0) > 0.0) {
            col = mix(col, vec3(0.95, 0.92, 0.82), 0.55);
        }

        // Curved wooden planked Galilean hull (keel + sunlit cedar gunwale)
        if (abs(sp.x) <= 8.2 && sp.y >= -1.2 && sp.y <= 1.8) {
            float hullCurve = (sp.x * sp.x) * 0.025;
            if (sp.y >= -1.2 + hullCurve && sp.y <= 1.8) {
                col = sp.y > 0.6 ? vec3(0.46, 0.28, 0.16) : vec3(0.24, 0.13, 0.09);
            }
        }
        // Wooden mast & yardarm
        if (abs(sp.x) < 0.65 && sp.y >= 1.5 && sp.y <= 11.5) col = vec3(0.26, 0.15, 0.09);
        // Billowing cream-white triangular lateen sail catching sunrise light
        if (sp.y >= 3.2 && sp.y <= 11.0) {
            float sailCurve = sin((sp.y - 3.2) / 7.8 * PI) * 1.1;
            float maxX = (11.2 - sp.y) * 0.78 + sailCurve;
            if (sp.x >= 0.4 && sp.x <= maxX) {
                col = sp.x > maxX - 1.4 ? vec3(1.10, 0.98, 0.76) : vec3(0.94, 0.86, 0.72);
            }
        }

        // Tiny fishermen inside Boat 0 throwing & hauling an animated fishing net!
        if (i == 0) {
            // Two seated/standing fishermen silhouettes
            if (length(sp - vec2(-3.5, 4.4)) < 1.2 || abs(sp.x + 3.5) <= 1.1 && sp.y >= 1.8 && sp.y <= 3.6) col = vec3(0.32, 0.22, 0.18);
            if (length(sp - vec2(4.2, 4.8)) < 1.2 || abs(sp.x - 4.2) <= 1.1 && sp.y >= 1.8 && sp.y <= 4.0) col = vec3(0.24, 0.30, 0.44);

            // Animated cast-and-haul fishing net arcing off the right bow into the water
            float netPhase = mod(iTime * 0.32, 1.0);
            float castAmt = sin(netPhase * PI);
            vec2 netOrigin = floor(vec2(bx, by)) + vec2(4.8, 3.8);
            vec2 netDrop = netOrigin + vec2(5.0 + castAmt * 9.5, -5.5);
            float dNetTop = sdSegment(pix, netOrigin, netDrop);
            // Fan-shaped woven net mesh descending into the lake
            if (pix.x >= netOrigin.x + 1.0 && pix.x <= netDrop.x + 2.5 && pix.y <= netOrigin.y + 1.0 && pix.y >= netDrop.y - 2.0) {
                float uN = (pix.x - netOrigin.x) / max(1.0, netDrop.x - netOrigin.x);
                float arcY = mix(netOrigin.y, netDrop.y, uN) + sin(uN * PI) * (3.8 * castAmt);
                if (pix.y <= arcY + 0.6 && pix.y >= netDrop.y - 1.5) {
                    if (mod(floor(pix.x + pix.y), 2.0) < 0.8 || dNetTop < 0.65) {
                        col = mix(col, vec3(0.86, 0.78, 0.62), 0.78);
                    }
                }
            }
            // Soft splash ripples where the net enters the water
            float splD = length((pix - netDrop) * vec2(0.55, 1.6));
            if (castAmt > 0.25 && abs(splD - (2.0 + sin(iTime * 6.0) * 1.2)) < 0.8) {
                col = mix(col, vec3(1.12, 1.08, 0.94), 0.75 * castAmt);
            }
        }
        // Boat 2: peaceful fisherman with trailing line & floating bobber
        if (i == 2) {
            if (length(sp - vec2(-3.8, 4.4)) < 1.2 || abs(sp.x + 3.8) <= 1.1 && sp.y >= 1.8 && sp.y <= 3.6) col = vec3(0.46, 0.26, 0.20);
            vec2 rodTip = floor(vec2(bx, by)) + vec2(-9.5, 5.2);
            if (sdSegment(pix, floor(vec2(bx, by)) + vec2(-4.2, 3.6), rodTip) <= 0.55) col = vec3(0.28, 0.18, 0.10);
            vec2 bobP = rodTip + vec2(-1.0, -6.5 + sin(iTime * 3.6) * 0.6);
            if (abs(pix.x - rodTip.x) < 0.5 && pix.y <= rodTip.y && pix.y >= bobP.y) col = mix(col, vec3(0.95, 0.92, 0.84), 0.5);
            if (length(pix - bobP) < 0.9) col = vec3(0.96, 0.28, 0.22);
        }
    }

    // Distant whitewashed Galilee hillside village (Capernaum) with pier, moored boat & chimney smoke
    float vL = floor(grid.x * 0.04);
    float vBase = seaY - 2.0;
    // Wooden harbor pier stretching onto the lake + moored skiff & shoreline campfire
    if (pix.x >= vL + 26.0 && pix.x <= vL + 42.0 && abs(pix.y - (vBase - 1.5)) < 1.0) col = vec3(0.32, 0.20, 0.12);
    for (int p = 0; p < 3; ++p) {
        if (abs(pix.x - (vL + 29.0 + float(p) * 5.0)) < 0.7 && pix.y >= vBase - 4.5 && pix.y <= vBase - 1.5) col = vec3(0.22, 0.14, 0.09);
    }
    // Small moored wooden skiff bobbing beside the pier with tiny fisherman figure
    vec2 skiffP = floor(vec2(vL + 44.0, vBase - 4.5 + sin(iTime * 2.0) * 0.4));
    if (abs(pix.x - skiffP.x) <= 3.5 && abs(pix.y - skiffP.y) < 1.0) col = vec3(0.28, 0.16, 0.10);
    if (abs(pix.x - skiffP.x) < 0.8 && pix.y > skiffP.y && pix.y <= skiffP.y + 2.4) col = vec3(0.42, 0.28, 0.20);
    // Warm shoreline campfire right next to the pier
    vec2 shoreFire = floor(vec2(vL + 24.5, vBase - 3.5));
    float sfFlk = 0.82 + 0.18 * sin(iTime * 8.4);
    if (length(pix - shoreFire) < 1.2) col = vec3(1.30, 0.84, 0.30) * sfFlk;
    col += vec3(1.12, 0.56, 0.16) * exp(-length(pix - shoreFire) / 6.5) * 0.30 * sfFlk;
    if (pix.x >= vL && pix.x <= vL + 28.0 && pix.y >= vBase && pix.y <= vBase + 12.0) {
        float lx = mod(pix.x - vL, 9.0);
        float rh = vBase + 5.5 + hash11(floor((pix.x - vL) / 9.0)) * 3.0;
        if (lx < 7.0 && pix.y <= rh) {
            col = vec3(0.84, 0.76, 0.64);
            if (lx > 2.5 && lx < 4.5 && pix.y > vBase + 1.5 && pix.y < vBase + 3.5) {
                col = vec3(1.18, 0.82, 0.36) * (0.8 + 0.2 * sin(iTime * 4.2 + pix.x));
            }
        }
        else if (lx < 7.5 && pix.y > rh && pix.y <= rh + 1.8) col = vec3(0.68, 0.30, 0.22);
    }
    // Gentle curling hearth smoke above Capernaum
    for (int s = 0; s < 4; ++s) {
        float sf = float(s);
        float sLife = mod(iTime * 0.22 + sf * 0.25, 1.0);
        vec2 smP = floor(vec2(vL + 13.0 + sLife * 10.0 + sin(iTime * 1.4 + sf) * 1.6, vBase + 10.0 + sLife * 12.0));
        if (length(pix - smP) < 1.2 + sLife * 1.6) col = mix(col, vec3(0.95, 0.88, 0.82), (1.0 - sLife) * 0.35);
    }

    col = renderExtraSkyAndShoreVillages(pix, grid, seaY, sunPos, col);
    col = renderExtraLakeDetails(pix, grid, seaY, sunPos, col);

    // 3) Lush Foreground Mount of Beatitudes Hillside
    float mh = mountH(grid, pix.x);
    if (pix.y <= mh) {
        float depth = clamp((mh - pix.y) / 56.0, 0.0, 1.0);
        float tex = vnoise(vec2(pix.x * 0.08, pix.y * 0.16));
        float fineN = hash12(pix * 0.9);
        // Drifting soft cloud shadows across the meadow
        float cShadow = 0.88 + 0.12 * sin(pix.x * 0.028 - iTime * 0.35);
        vec3 gTop = vec3(0.42, 0.56, 0.24);
        vec3 gMid = vec3(0.20, 0.34, 0.17);
        vec3 gBot = vec3(0.09, 0.18, 0.12);
        vec3 gCol = mix(gTop, gMid, smoothstep(0.0, 0.45, depth));
        gCol = mix(gCol, gBot, smoothstep(0.42, 1.0, depth)) * cShadow;
        if (tex > 0.60) gCol *= 1.15;
        if (tex < 0.36) gCol *= 0.86;
        if (fineN > 0.92 && depth < 0.72) gCol += vec3(0.06, 0.08, 0.03);

        // Two subtle curved limestone terrace retaining walls across the lower slope
        float wallL = mh - 36.0 + sin(pix.x * 0.04) * 2.5;
        if (uv.x > 0.32 && uv.x < 0.68 && abs(pix.y - wallL) <= 2.4 && pix.y < mh - 20.0) {
            float bX = mod(pix.x + floor(pix.y / 2.0) * 4.0, 7.0);
            float mortar = (bX < 1.0 || mod(pix.y, 2.0) < 0.6) ? 0.76 : 1.0;
            gCol = (pix.y > wallL + 1.0 ? vec3(0.48, 0.42, 0.34) : vec3(0.26, 0.22, 0.20)) * mortar;
        }
        float wallR = mh - 26.0 + cos(pix.x * 0.05) * 2.0;
        if (uv.x > 0.68 && uv.x < 0.95 && abs(pix.y - wallR) <= 2.2 && pix.y < mh - 14.0) {
            float bX = mod(pix.x + floor(pix.y / 2.0) * 3.0, 7.0);
            float mortar = (bX < 1.0 || mod(pix.y, 2.0) < 0.6) ? 0.76 : 1.0;
            gCol = (pix.y > wallR + 0.9 ? vec3(0.48, 0.42, 0.34) : vec3(0.26, 0.22, 0.20)) * mortar;
        }

        // Winding dusty limestone footpath with individual stepping stones climbing toward the multitude
        float pathU = clamp(pix.y / max(1.0, mh), 0.0, 1.0);
        float pathX = grid.x * (0.14 + 0.26 * pow(pathU, 0.92)) + sin(pix.y * 0.10) * 6.0;
        float pd = abs(pix.x - pathX);
        float pHW = mix(8.0, 3.6, pathU);
        if (pd < pHW && pix.y < mh - 6.0) {
            vec3 pCol = mix(vec3(0.56, 0.44, 0.30), vec3(0.36, 0.28, 0.20), depth * 0.55);
            float stepN = hash12(floor(vec2((pix.x - pathX) / 4.0, pix.y / 3.0)));
            if (pd < pHW * 0.7 && mod(pix.y, 3.0) < 1.6 && stepN > 0.48) pCol += vec3(0.08, 0.06, 0.03);
            gCol = mix(gCol, pCol, smoothstep(pHW, pHW * 0.35, pd) * 0.85);
        }

        // Scattered organic limestone boulders & sunlit rocky outcrops across lower slopes
        for (int b = 0; b < 6; ++b) {
            float bf = float(b);
            float bx = grid.x * (b == 0 ? 0.08 : (b == 1 ? 0.22 : (b == 2 ? 0.48 : (b == 3 ? 0.63 : (b == 4 ? 0.76 : 0.92)))));
            float by = mountH(grid, bx) - (b == 2 || b == 3 ? 42.0 : (b == 1 ? 30.0 : 22.0));
            vec2 bp = pix - floor(vec2(bx, by));
            float bRad = 4.2 + hash11(bf * 7.3) * 2.8;
            float bd = length(bp * vec2(0.75, 1.18)) + (vnoise(bp * 0.65 + bf * 2.1) - 0.5) * 1.4;
            if (bd < bRad) {
                float topRim = smoothstep(bRad * 0.15, bRad * 0.9, bp.y);
                gCol = mix(vec3(0.16, 0.16, 0.17), vec3(0.54, 0.46, 0.36), topRim * 0.80);
            }
        }

        // Low rounded Mediterranean rosemary/olive shrubs clustered on the hillside
        for (int s = 0; s < 7; ++s) {
            float sf = float(s);
            float sx = grid.x * (0.06 + sf * 0.145);
            float sy = mountH(grid, sx) - (mod(sf, 2.0) < 0.5 ? 28.0 : 38.0);
            vec2 sp = pix - floor(vec2(sx, sy));
            float sD = length(sp * vec2(0.72, 1.25)) + (vnoise(sp * 0.7 + sf) - 0.5) * 1.4;
            if (sD < 4.5) {
                gCol = sp.y > 0.8 ? vec3(0.24, 0.40, 0.18) : vec3(0.09, 0.20, 0.12);
            }
        }

        // Woven wicker bread/fish baskets & clay amphora near the foreground of the multitude
        vec2 bsk1 = floor(vec2(grid.x * 0.42, mountH(grid, grid.x * 0.42) - 18.0));
        vec2 bsk2 = floor(vec2(grid.x * 0.455, mountH(grid, grid.x * 0.455) - 19.0));
        if (length((pix - bsk1) * vec2(0.8, 1.2)) < 2.6) gCol = vec3(0.64, 0.46, 0.24);
        if (length((pix - bsk2) * vec2(0.85, 1.15)) < 2.4) gCol = vec3(0.58, 0.40, 0.22);
        vec2 amp = floor(vec2(grid.x * 0.56, mountH(grid, grid.x * 0.56) - 17.5));
        if (length((pix - amp) * vec2(1.15, 0.85)) < 2.2) gCol = vec3(0.62, 0.32, 0.20);

        // Flat limestone bench tucked beneath the ancient right olive tree + soft dappled tree shadow
        vec2 olShC = floor(vec2(grid.x * 0.86, mountH(grid, grid.x * 0.87) - 6.0));
        if (length((pix - olShC) * vec2(0.45, 1.4)) < 12.0) gCol *= 0.76;
        vec2 benC = floor(vec2(grid.x * 0.825, mountH(grid, grid.x * 0.825) - 8.0));
        if (abs(pix.x - benC.x) <= 5.5 && pix.y >= benC.y && pix.y <= benC.y + 2.6) {
            gCol = pix.y > benC.y + 1.2 ? vec3(0.60, 0.52, 0.42) : vec3(0.32, 0.26, 0.24);
        }

        // Grazing sheep on the lower-left grassy slope near the stone terrace wall
        for (int sh = 0; sh < 4; ++sh) {
            float sf = float(sh);
            float sx = grid.x * (0.19 + sf * 0.032) + sin(iTime * 0.35 + sf * 1.9) * 1.2;
            float sy = mountH(grid, sx) - 24.0 - mod(sf, 2.0) * 4.0;
            if (length((pix - floor(vec2(sx, sy))) * vec2(0.75, 1.25)) < 1.5) gCol = vec3(0.92, 0.88, 0.78);
        }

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
            float groupJitter = sin(fi * 2.1 + rf * 3.7) * 0.018;
            float u = 0.18 + (fi / float(max(1, cnt - 1))) * 0.64 + groupJitter + (hash11(fi * 3.1 + rf * 11.7) - 0.5) * 0.035;
            float sx = grid.x * u;
            float sy = mountH(grid, sx) - 8.0 - rf * 10.5 - hash11(fi * 7.3 + rf) * 4.5;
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

    // Foreground family clusters seated/standing in the lower-center hillside looking up at Jesus
    for (int fg = 0; fg < 6; ++fg) {
        float ffg = float(fg);
        float fx = grid.x * (fg < 3 ? (0.37 + ffg * 0.038) : (0.56 + (ffg - 3.0) * 0.042));
        float fy = 18.0 + mod(ffg * 5.0, 12.0);
        vec2 fp = pix - floor(vec2(fx, fy));
        float nod = sin(iTime * 1.2 + ffg * 2.1) * 0.25;
        if (abs(fp.x) <= 3.6 && fp.y >= 0.0 && fp.y <= 8.5) {
            col = mod(ffg, 3.0) < 1.0 ? vec3(0.56, 0.26, 0.22)
                : (mod(ffg, 3.0) < 2.0 ? vec3(0.28, 0.38, 0.54) : vec3(0.66, 0.48, 0.28));
        }
        if (length(fp - vec2(0.0, 10.2 + nod)) <= 2.2) {
            col = vec3(0.32, 0.22, 0.16);
        }
    }

    // Young boy carrying the basket of 5 loaves & 2 fish walking up the footpath toward the crowd
    float boyU = 0.62;
    float boyY = floor(mountH(grid, grid.x * 0.30) * boyU);
    float boyX = floor(grid.x * (0.14 + 0.26 * pow(boyU, 0.92)) + sin(boyY * 0.10) * 6.0);
    vec2 boyP = pix - vec2(boyX, boyY);
    if (abs(boyP.x) <= 1.8 && boyP.y >= 0.0 && boyP.y <= 5.0) col = vec3(0.46, 0.54, 0.28);
    if (length(boyP - vec2(0.0, 6.2)) <= 1.35) col = vec3(0.76, 0.56, 0.42);
    if (length((boyP - vec2(2.2, 3.6)) * vec2(0.85, 1.15)) < 1.55) col = vec3(0.68, 0.48, 0.26);

    // 6) Detailed Gnarled Ancient Olive Tree Framing the Right Side (Roots, Forked Limbs, 3-Tone Crown)
    vec2 olBase = floor(vec2(grid.x * 0.87, mountH(grid, grid.x * 0.87) - 3.0));
    vec2 op = pix - olBase;
    float oSway = sin(iTime * 1.2) * 1.1;
    // Trunk, sunlit bark edge, roots & forked branches
    if ((op.y >= 0.0 && op.y <= 28.0 && abs(op.x - sin(op.y * 0.16) * 2.5) <= mix(4.6, 2.2, op.y / 28.0)) ||
        sdSegment(op, vec2(-1.0, 4.0), vec2(-7.5, -1.0)) <= 1.7 ||
        sdSegment(op, vec2( 1.2, 3.8), vec2( 7.5, -1.0)) <= 1.6 ||
        sdSegment(op, vec2( 0.0, 21.0), vec2(-11.0 + oSway * 0.4, 29.0)) <= 1.5 ||
        sdSegment(op, vec2( 0.5, 22.0), vec2( 10.5 + oSway * 0.4, 28.0)) <= 1.4) {
        col = op.x < 0.2 ? vec3(0.30, 0.20, 0.13) : vec3(0.18, 0.11, 0.08);
    }
    float canopy = min(length((op - vec2(-13.0 + oSway, 30.0)) * vec2(0.72, 1.05)) - 12.0,
                   min(length((op - vec2(  2.0 + oSway, 37.0)) * vec2(0.68, 1.02)) - 15.0,
                       length((op - vec2( 15.0 + oSway, 29.0)) * vec2(0.75, 1.08)) - 11.0));
    canopy += (vnoise(op * 0.35) - 0.5) * 3.4;
    if (canopy < 0.0) {
        float lit = smoothstep(22.0, 44.0, op.y + (vnoise(op * 0.28) - 0.5) * 8.0 - op.x * 0.15);
        col = lit > 0.72 ? vec3(0.48, 0.60, 0.30) : (lit > 0.34 ? vec3(0.28, 0.42, 0.21) : vec3(0.14, 0.24, 0.14));
    }

    // Framing foreground white Easter lilies & wild thistles in bottom-left & bottom-right corners
    for (int c = 0; c < 10; ++c) {
        float fc = float(c);
        float cx = grid.x * (c < 5 ? (0.02 + fc * 0.022) : (0.89 + (fc - 5.0) * 0.022));
        float ch = 7.0 + hash11(fc * 4.3) * 7.0;
        float sw = sin(iTime * 1.9 + cx * 0.2) * 1.1;
        vec2 cp = pix - vec2(cx, 0.0);
        if (cp.y >= 0.0 && cp.y <= ch && abs(cp.x - sw * (cp.y / ch)) < 0.7) col = vec3(0.12, 0.28, 0.13);
        if (length(cp - vec2(sw, ch + 0.8)) < 1.35) {
            col = mod(fc, 2.0) < 0.5 ? vec3(1.12, 1.08, 0.96) : vec3(0.74, 0.54, 0.88);
        }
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

    // Animated drifting olive leaves detaching softly from the right gnarled olive tree
    for (int lf = 0; lf < 6; ++lf) {
        float fl = float(lf);
        float lLife = mod(iTime * (0.22 + hash11(fl * 4.7) * 0.18) + fl * 0.17, 1.0);
        float lx = grid.x * (0.83 + hash11(fl * 2.1) * 0.08) - lLife * 30.0 + sin(iTime * 2.8 + fl * 2.0) * 3.0;
        float ly = mountH(grid, grid.x * 0.87) + 32.0 - lLife * 40.0;
        if (length(pix - floor(vec2(lx, ly))) < 0.85) col = vec3(0.42, 0.54, 0.26);
    }

    // 3 tiny colorful flapping butterflies hovering over the poppies & lilies
    for (int bf = 0; bf < 3; ++bf) {
        float f = float(bf);
        float bx = grid.x * (0.24 + f * 0.26) + sin(iTime * (0.8 + f * 0.2) + f * 3.1) * 14.0;
        float by = 16.0 + f * 7.0 + cos(iTime * (1.7 + f * 0.3) + f) * 5.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float wingW = abs(sin(iTime * 11.0 + f * 2.0)) > 0.35 ? 1.5 : 0.7;
        if (abs(bp.x) <= wingW && abs(bp.y) <= 0.85) {
            col = bf == 0 ? vec3(1.12, 0.88, 0.28) : (bf == 1 ? vec3(0.96, 0.58, 0.72) : vec3(0.68, 0.86, 1.12));
        }
    }

    // 7) Drifting Golden Pollen / Sun Motes
    col = renderHillsideCampAndSpring(pix, grid, col);
    col = renderDisciplesAndMeadowPolish(pix, grid, col);
    col = renderSermonExtraMeadowAndGear(pix, grid, seaY, col);
    col = renderSermonForegroundPolish(pix, grid, seaY, sunPos, col);
    col = renderSermonDonkeyCartAndCairn(pix, grid, seaY, col);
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
