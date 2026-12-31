// La Ascensión — Paisaje del Monte de los Olivos (Rediseño desde 0 / Pixel-Art Diorama)
// Lush golden-hour panoramic hillside overlooking the misty Kidron Valley:
// - Layered cerulean-to-peach-to-champagne sky with crisp Bayer4 dithering & parting golden rays
// - Two parallax layers of puffy 16-bit cumulus clouds (rounded domes, lavender shadows, gold rims)
// - Distant hazy Judean ridges, terraced valley slopes & morning mist ribbon curving below
// - Richly textured mossy limestone hillside with dry-stone wall, winding stone path & wildflowers
// - Detailed gnarled olive trees with 3-tone leafy crowns & swaying Mediterranean cypresses
// - Reverent Ascension focal point: Jesus rising in a sunlit cloud break with halo, gentle sparkles & doves
// - Small varied group of disciples & 2 white-robed angels on the terraced crest looking upward

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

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
float fbm3(vec2 p) {
    float v = 0.0, a = 0.54;
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(9.7, 15.3); a *= 0.48; }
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
float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}

// Puffy 16-bit cumulus cloud built from overlapping rounded domes
float puffyCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 38.0 || p.y < -8.0 || p.y > 18.0) return 0.0;
    float baseCut = smoothstep(-5.5, -2.0, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-20.0, -0.8)) * vec2(0.84, 1.18)) - 7.0);
    d = min(d, length((p - vec2( -8.0,  3.2)) * vec2(0.86, 1.06)) - 9.8);
    d = min(d, length((p - vec2(  5.5,  4.2)) * vec2(0.84, 1.04)) - 10.8);
    d = min(d, length((p - vec2( 18.0,  0.4)) * vec2(0.84, 1.16)) - 7.8);
    d = min(d, length((p - vec2( 26.5, -1.8)) * vec2(0.88, 1.24)) - 5.2);
    d += (vnoise(p * 0.32 + center * 0.04) - 0.5) * 1.7;
    return clamp(-d / 6.0, 0.0, 1.0) * baseCut;
}

// Panoramic asymmetric rolling terrain curves
float farRidgeH(float x, float gy) {
    float nx = x / 420.0;
    return gy * 0.39 + 14.0 * sin(nx * 2.5 + 0.3) + 8.0 * sin(nx * 6.2 - 1.1) + 4.0 * vnoise(vec2(nx * 12.0, 1.4));
}
float midValleyH(float x, float gy) {
    float nx = x / 420.0;
    return gy * 0.31 + 11.0 * sin(nx * 3.1 + 1.8) + 6.0 * cos(nx * 7.4 + 0.4) + 3.0 * vnoise(vec2(nx * 15.0, 4.2));
}
float mountOlivesH(vec2 grid, float px) {
    float u = px / grid.x;
    // Asymmetric sweeping hill rising toward a broad grassy terrace on the right-center (0.58)
    float slope = smoothstep(-0.08, 0.62, u) * grid.y * 0.22;
    float terrace = exp(-pow((u - 0.58) / 0.24, 2.0)) * grid.y * 0.085;
    float rightShoulder = exp(-pow((u - 0.94) / 0.16, 2.0)) * grid.y * 0.065;
    float gentle = sin(u * 14.0 + 0.5) * 1.8 + (vnoise(vec2(u * 26.0, 2.8)) - 0.5) * 2.6;
    return floor(grid.y * 0.095 + slope + terrace + rightShoulder + gentle);
}

// Slender swaying Mediterranean cypress silhouette
float drawCypress(vec2 pix, vec2 foot, float h, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 6.5 || p.y < -1.0 || p.y > h + 2.0) return 0.0;
    float sway = sin(t * 1.3 + foot.x * 0.14) * (p.y / h) * 0.9;
    float px = p.x - sway;
    if (p.y < 3.0) return abs(px) <= 0.8 ? 1.0 : 0.0;
    float k = (p.y - 3.0) / max(1.0, h - 3.0);
    float w = 3.2 * sin(pow(clamp(k, 0.0, 1.0), 0.72) * PI) + 0.35 * sin(p.y * 1.8);
    return abs(px) <= w ? 1.0 : 0.0;
}

// Detailed gnarled olive tree: returns vec2(hit, mat) where 1=bark, 2=shadow leaf, 3=mid leaf, 4=sunlit leaf
vec2 drawOliveTree(vec2 pix, vec2 foot, float sc, float flip, float t) {
    vec2 p = (pix - foot) / sc;
    p.x *= flip;
    if (abs(p.x) > 26.0 || p.y < -2.0 || p.y > 42.0) return vec2(0.0);

    float sway = sin(t * 1.15 + foot.x * 0.09) * 0.65;
    // Twisted trunk + roots
    float trunkX = sin(p.y * 0.22) * 1.8;
    float trunkW = mix(3.4, 1.8, clamp(p.y / 18.0, 0.0, 1.0));
    bool onTrunk = (p.y >= 0.0 && p.y <= 18.5 && abs(p.x - trunkX) <= trunkW);
    bool onRootL = sdSegment(p, vec2(-0.5, 4.0), vec2(-5.5, -0.5)) <= 1.6;
    bool onRootR = sdSegment(p, vec2( 0.8, 3.8), vec2( 5.8, -0.5)) <= 1.5;
    // Forking limbs tucked under leafy canopy
    bool onB1 = sdSegment(p, vec2(trunkX, 14.0), vec2(-9.0 + sway * 0.4, 22.0)) <= 1.35;
    bool onB2 = sdSegment(p, vec2(trunkX, 15.0), vec2( 8.5 + sway * 0.4, 23.0)) <= 1.3;
    bool onB3 = sdSegment(p, vec2(trunkX, 16.0), vec2( 0.5 + sway * 0.4, 25.0)) <= 1.25;

    // Multi-cluster organic pixel-art olive canopy
    vec2 cp = p - vec2(sway, 0.0);
    float dC = 1e5;
    dC = min(dC, length((cp - vec2(-12.5, 22.0)) * vec2(0.84, 1.12)) - 7.8);
    dC = min(dC, length((cp - vec2( -5.0, 27.5)) * vec2(0.80, 1.08)) - 9.4);
    dC = min(dC, length((cp - vec2(  4.5, 28.5)) * vec2(0.78, 1.06)) - 9.8);
    dC = min(dC, length((cp - vec2( 12.8, 22.5)) * vec2(0.84, 1.12)) - 7.6);
    dC = min(dC, length((cp - vec2(  0.0, 21.5)) * vec2(0.72, 1.18)) - 7.2);
    dC += (vnoise(cp * 0.45 + foot * 0.05) - 0.5) * 3.0;

    if (dC < 0.0) {
        // Directional warm sunlight from upper-center-left sky break
        float leafTex = vnoise(cp * 0.72 + vec2(3.1, 7.4));
        float lit = smoothstep(18.0, 34.0, cp.y + leafTex * 7.0 - cp.x * 0.14);
        if (lit > 0.72) return vec2(1.0, 4.0);
        if (lit > 0.34) return vec2(1.0, 3.0);
        return vec2(1.0, 2.0);
    }
    if (onTrunk || onRootL || onRootR || onB1 || onB2 || onB3) {
        return vec2(1.0, 1.0);
    }
    return vec2(0.0);
}

// Small dignified standing/looking-up disciple silhouette
float drawDisciple(vec2 pix, vec2 foot, float h, float lean, float raiseArm, float phase, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 7.0 || p.y < -1.0 || p.y > h + 6.0) return 0.0;
    float breath = sin(t * 1.4 + phase) * 0.25;
    float headY = h * 0.84 + breath;
    if (length((p - vec2(lean * 0.9, headY)) * vec2(1.0, 0.92)) <= 1.85) return 1.0;
    float topY = headY - 1.3;
    if (p.y >= 0.0 && p.y <= topY) {
        float k = clamp(p.y / max(1.0, topY), 0.0, 1.0);
        float hw = mix(2.7, 1.7, k * 0.6) * (0.78 + 0.22 * smoothstep(1.0, 0.5, k));
        if (abs(p.x - lean * 0.6 * k) <= hw) return 1.0;
    }
    if (raiseArm > 0.5) {
        vec2 sh = vec2(lean > 0.0 ? 1.4 : -1.4, h * 0.62);
        vec2 hand = sh + vec2(lean > 0.0 ? 2.6 : -2.6, 3.2 + sin(t * 1.8 + phase) * 0.4);
        if (sdSegment(p, sh, hand) <= 0.78) return 1.0;
    }
    return 0.0;
}

vec3 acesSoft(vec3 x) {
    return (x * (2.20 * x + 0.04)) / (x * (2.10 * x + 0.62) + 0.14);
}

vec3 renderForegroundOlivetDetails(vec2 pix, vec2 grid, vec3 col) {
    // Stone olive-press millstone & woven harvest baskets nestled under the right olive tree
    vec2 prC = floor(vec2(grid.x * 0.94, mountOlivesH(grid, grid.x * 0.94) - 18.0));
    vec2 prp = pix - prC;
    if (length(prp * vec2(0.85, 1.25)) < 4.5) {
        col = mix(vec3(0.24, 0.20, 0.20), vec3(0.56, 0.48, 0.40), smoothstep(-3.0, 3.0, prp.y));
        if (length(prp) < 1.3) col = vec3(0.14, 0.12, 0.13);
    }
    for (int bk = 0; bk < 2; ++bk) {
        vec2 bp = pix - (prC + vec2(-9.0 - float(bk) * 5.0, -2.0));
        if (bp.y >= 0.0 && bp.y <= 3.8 && abs(bp.x) <= 2.2 + bp.y * 0.2) {
            col = vec3(0.58, 0.42, 0.22);
        }
        if (bp.y > 3.2 && bp.y <= 4.4 && abs(bp.x) < 2.2) col = vec3(0.22, 0.34, 0.16);
    }

    // Wayside limestone spring & water trough beside the footpath bend (left-center)
    vec2 trC = floor(vec2(grid.x * 0.36, mountOlivesH(grid, grid.x * 0.36) - 18.0));
    vec2 tp = pix - trC;
    if (abs(tp.x) <= 6.0 && tp.y >= 0.0 && tp.y <= 4.2) {
        col = tp.y > 2.8 ? vec3(0.54, 0.46, 0.38) : vec3(0.26, 0.22, 0.20);
    }
    if (abs(tp.x) <= 4.2 && abs(tp.y - 3.6) < 0.8) {
        col = vec3(0.32, 0.48, 0.62) * (0.85 + 0.15 * sin(pix.x * 0.5 + iTime * 2.4));
    }
    // Clay water pitcher resting beside the trough
    vec2 jp = tp - vec2(7.5, 0.0);
    if (jp.y >= 0.0 && jp.y <= 3.8 && abs(jp.x) <= 1.4) col = vec3(0.64, 0.36, 0.22);

    // Rustic stone-and-timber shepherd's arbor / rest shelter on the lower-right slope
    vec2 arbC = floor(vec2(grid.x * 0.76, 20.0));
    vec2 ap = pix - arbC;
    if ((abs(ap.x + 6.5) < 0.9 || abs(ap.x - 6.5) < 0.9) && ap.y >= 0.0 && ap.y <= 9.0) {
        col = vec3(0.24, 0.15, 0.10);
    }
    if (ap.y >= 8.5 && ap.y <= 12.0 && abs(ap.x) <= 8.5 - (ap.y - 8.5) * 0.6) {
        col = vec3(0.42, 0.32, 0.18);
    }
    // Small low stone wall & warm resting oil lamp under the arbor
    if (abs(ap.x) <= 5.5 && ap.y >= 0.0 && ap.y <= 2.5) col = vec3(0.28, 0.24, 0.22);
    float flk = 0.86 + 0.14 * sin(iTime * 7.2);
    col += vec3(1.18, 0.74, 0.24) * exp(-length(ap - vec2(0.0, 3.2)) / 10.0) * 0.20 * flk;
    if (length(ap - vec2(0.0, 3.2)) < 1.1) col = vec3(1.32, 1.06, 0.46) * flk;

    // Pair of grazing white sheep on the lower-left grassy slope
    for (int sh = 0; sh < 2; ++sh) {
        float fsh = float(sh);
        vec2 shp = pix - floor(vec2(grid.x * (0.09 + fsh * 0.045), 18.0 - fsh * 4.0));
        if (length(shp * vec2(0.65, 1.15)) < 2.2) col = vec3(0.92, 0.88, 0.78);
        if (length(shp - vec2(2.2, 0.4)) < 0.8) col = vec3(0.22, 0.18, 0.16);
    }

    // Lush foreground rosemary, lavender & wild olive shrubs breaking up the bottom dark grass
    for (int sb = 0; sb < 7; ++sb) {
        float fsb = float(sb);
        vec2 sPos = floor(vec2(grid.x * (0.06 + fsb * 0.14), 6.0 + mod(fsb * 5.0, 12.0)));
        vec2 sp = pix - sPos;
        if (length(sp * vec2(0.55, 1.15)) < 4.5) {
            float tex = vnoise(pix * 0.45);
            vec3 shC = mix(vec3(0.08, 0.18, 0.11), vec3(0.20, 0.32, 0.16), tex);
            if (sp.y > 0.5 && hash12(floor(pix * 0.5)) > 0.82) shC = vec3(0.66, 0.54, 0.86);
            col = shC;
        }
    }

    // Scattered foreground limestone rocks & mossy stone steps along the lower path
    for (int r = 0; r < 5; ++r) {
        float fr = float(r);
        vec2 rp = pix - floor(vec2(grid.x * (0.44 + fr * 0.11), 8.0 + mod(fr * 7.0, 14.0)));
        if (length(rp * vec2(0.65, 1.25)) < 3.2) {
            col = mix(vec3(0.16, 0.15, 0.17), vec3(0.38, 0.34, 0.30), smoothstep(-2.0, 2.5, rp.y));
        }
    }

    // Subtle warm golden-hour tree shadow cast across the right grass beneath the olive tree
    vec2 shP = pix - floor(vec2(grid.x * 0.87, mountOlivesH(grid, grid.x * 0.87) - 9.0));
    if (length(shP * vec2(0.45, 1.45)) < 9.5) col *= 0.82;

    return col;
}

vec3 renderExtraBirdsAndSkyGlow(vec2 pix, vec2 grid, vec2 gloryPos, vec3 col) {
    // Distant swallows gliding gracefully across the golden Kidron Valley mist
    for (int sw = 0; sw < 4; ++sw) {
        float fsw = float(sw);
        float bx = mod(grid.x * (0.10 + fsw * 0.18) + iTime * (5.2 + fsw * 0.8), grid.x + 40.0) - 20.0;
        float by = grid.y * (0.35 + 0.04 * sin(fsw * 2.1)) + sin(iTime * 2.4 + fsw) * 2.5;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 7.2 + fsw * 1.7) > 0.0 ? 0.6 : -0.3;
        if (abs(bp.x) <= 1.8 && abs(bp.y - abs(bp.x) * fl) < 0.62) col = vec3(0.34, 0.34, 0.42);
    }

    // Soft golden sparkles around the two white-robed angels on the Mount of Olives terrace
    for (int sp = 0; sp < 6; ++sp) {
        float fsp = float(sp);
        float sx = grid.x * (sp < 3 ? 0.46 : 0.66) + sin(iTime * 1.6 + fsp * 2.1) * 4.0;
        float sy = mountOlivesH(grid, sx) + 5.0 + mod(iTime * 5.0 + fsp * 4.0, 12.0);
        if (length(pix - floor(vec2(sx, sy))) < 0.68) {
            col += vec3(1.24, 1.12, 0.68) * 0.68;
        }
    }

    // Subtle warm sunlit rim-glow on the tops of the distant Bethany cypresses
    for (int c = 0; c < 6; ++c) {
        float cx = grid.x * (0.07 + float(c) * 0.068);
        float cy = midValleyH(cx, grid.y) + 12.0;
        if (length(pix - floor(vec2(cx, cy))) < 1.5) col += vec3(0.18, 0.16, 0.08);
    }

    return col;
}

vec3 renderOlivetTerraceAndCaravan(vec2 pix, vec2 grid, float mx, vec3 col) {
    // Low terraced dry-stone retaining wall on the right-foreground slope below the arbor
    float rWallY = 14.0 + sin(pix.x * 0.05) * 2.0;
    if (pix.x >= grid.x * 0.62 && pix.x <= grid.x * 0.96 && abs(pix.y - rWallY) <= 2.2) {
        float bX = mod(pix.x + floor(pix.y / 2.0) * 3.5, 6.5);
        float mortar = (bX < 0.9 || mod(pix.y, 2.0) < 0.6) ? 0.78 : 1.0;
        col = (pix.y > rWallY + 0.8 ? vec3(0.46, 0.40, 0.32) : vec3(0.24, 0.20, 0.19)) * mortar;
    }

    // Small wooden pilgrim bench & resting travel pack on the lower-left path verge
    vec2 pkC = floor(vec2(grid.x * 0.20, 12.0));
    vec2 pkp = pix - pkC;
    if (abs(pkp.x) <= 3.2 && pkp.y >= 0.0 && pkp.y <= 3.5) {
        col = vec3(0.42, 0.28, 0.18);
    }
    if (length(pkp - vec2(5.0, 1.5)) < 1.6) {
        col = vec3(0.56, 0.40, 0.22);
    }

    // Distant tiny pilgrim silhouettes walking up the Kidron Valley road toward Bethany
    for (int p = 0; p < 3; ++p) {
        float fp = float(p);
        float px = grid.x * (0.28 + fp * 0.025) + sin(iTime * 0.4 + fp) * 0.8;
        float py = midValleyH(px + mx * 6.0, grid.y) - 10.5;
        vec2 pp = pix - floor(vec2(px, py));
        if (abs(pp.x) <= 0.8 && pp.y >= 0.0 && pp.y <= 3.0) {
            col = p == 1 ? vec3(0.58, 0.28, 0.24) : vec3(0.32, 0.36, 0.48);
        }
    }

    // Extra young olive saplings along the mid-right terraced slope
    for (int s = 0; s < 3; ++s) {
        float fs = float(s);
        float sx = grid.x * (0.71 + fs * 0.055);
        float sy = mountOlivesH(grid, sx) - 4.0;
        vec2 sp = pix - floor(vec2(sx, sy));
        if (abs(sp.x) < 0.7 && sp.y >= 0.0 && sp.y <= 5.0) col = vec3(0.22, 0.14, 0.10);
        if (length(sp - vec2(0.0, 6.2)) < 3.2) {
            col = mix(vec3(0.16, 0.28, 0.15), vec3(0.36, 0.48, 0.24), vnoise(pix * 0.5));
        }
    }

    // Subtle morning dew glints across the foreground grassy hillside
    for (int d = 0; d < 12; ++d) {
        float fd = float(d);
        float dx = grid.x * (0.08 + fd * 0.075);
        float dy = 5.0 + mod(fd * 11.0, 24.0);
        if (length(pix - floor(vec2(dx, dy))) < 0.72) {
            float glint = 0.55 + 0.45 * sin(iTime * 2.4 + fd * 2.1);
            col += vec3(1.12, 1.06, 0.78) * glint * 0.48;
        }
    }

    return col;
}

vec3 renderExtraCypressAndSkyDetails(vec2 pix, vec2 grid, float mx, vec2 gloryPos, vec3 col) {
    // Tall slender cypress standing quietly near the far-right horizon behind the olive tree
    float cyX = floor(grid.x * 0.96);
    float cyY = mountOlivesH(grid, cyX) - 2.0;
    if (drawCypress(pix, vec2(cyX, cyY), 26.0, iTime) > 0.5) {
        col = vec3(0.11, 0.21, 0.14);
    }

    // Small flock of distant white doves circling high above the Bethany cottages
    for (int d = 0; d < 3; ++d) {
        float fd = float(d);
        float bx = mod(grid.x * 0.22 + iTime * (3.2 + fd * 0.5) + fd * 12.0, 48.0) + grid.x * 0.12;
        float by = grid.y * 0.46 + fd * 5.0 + sin(iTime * 2.0 + fd) * 2.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 6.4 + fd * 1.8) > 0.0 ? 0.6 : -0.3;
        if (abs(bp.x) <= 1.6 && abs(bp.y - abs(bp.x) * fl) < 0.6) col = vec3(1.14, 1.08, 0.94);
    }

    // Soft golden light pool beneath Jesus's ascending shadow / on the terrace grass
    float tGlow = exp(-length((pix - vec2(grid.x * 0.56, mountOlivesH(grid, grid.x * 0.56))) * vec2(0.35, 1.45)) / 18.0);
    col += vec3(1.06, 0.92, 0.48) * tGlow * 0.12;

    // Subtle stepping-stone slabs along the lower-left dusty footpath
    for (int st = 0; st < 5; ++st) {
        float fst = float(st);
        float sy = 6.0 + fst * 8.0;
        float sx = grid.x * (0.14 + 0.40 * pow(sy / max(1.0, mountOlivesH(grid, grid.x * 0.25)), 0.88)) + sin(sy * 0.11) * 7.0;
        if (length((pix - floor(vec2(sx, sy))) * vec2(0.55, 1.35)) < 1.8) {
            col = mix(col, vec3(0.62, 0.54, 0.44), 0.65);
        }
    }

    return col;
}

vec3 renderOlivetCairnAndHerbs(vec2 pix, vec2 grid, float mx, vec3 col) {
    // Stacked limestone pilgrim cairn & wooden trail-cross marker near the right path bend
    vec2 crBase = floor(vec2(grid.x * 0.48, 28.0));
    for (int c = 0; c < 4; ++c) {
        float fc = float(c);
        vec2 cp = pix - (crBase + vec2(0.0, fc * 1.8));
        if (length(cp * vec2(0.45, 1.35)) < 1.6 - fc * 0.25) {
            col = mix(vec3(0.24, 0.20, 0.20), vec3(0.52, 0.44, 0.36), smoothstep(-2.0, 2.0, cp.y));
        }
    }

    // Small resting shepherd's water gourd & woven mat under the left olive tree
    vec2 matC = floor(vec2(grid.x * 0.12, 22.0));
    vec2 mp = pix - matC;
    if (abs(mp.x) <= 4.5 && abs(mp.y) <= 1.5) {
        col = mod(floor(mp.x), 2.0) < 0.8 ? vec3(0.64, 0.48, 0.28) : vec3(0.48, 0.34, 0.20);
    }
    if (length(mp - vec2(5.5, 0.5)) < 1.4) col = vec3(0.52, 0.36, 0.20);

    // Rich crimson poppy & golden marigold patches in the bottom-right foreground grass
    for (int f = 0; f < 16; ++f) {
        float ff = float(f);
        float fx = grid.x * (0.48 + ff * 0.031);
        float fy = 3.0 + mod(ff * 7.0, 18.0);
        float sw = sin(iTime * 2.0 + ff * 1.4) * 0.6;
        if (pix.y >= fy && pix.y <= fy + 3.2 && abs(pix.x - (fx + sw)) < 0.55) {
            col = vec3(0.14, 0.26, 0.13);
        }
        if (length(pix - floor(vec2(fx + sw, fy + 3.5))) < 1.05) {
            col = mod(ff, 3.0) < 1.0 ? vec3(0.94, 0.26, 0.24)
                : (mod(ff, 3.0) < 2.0 ? vec3(1.02, 0.86, 0.30) : vec3(1.06, 1.00, 0.88));
        }
    }

    // Subtle mossy crevices & dark limestone outcrops along the bottom-center slope
    for (int m = 0; m < 4; ++m) {
        float fm = float(m);
        vec2 mPos = floor(vec2(grid.x * (0.28 + fm * 0.16), 3.0 + mod(fm * 3.0, 5.0)));
        if (length((pix - mPos) * vec2(0.45, 1.35)) < 2.8) {
            col = mix(vec3(0.14, 0.13, 0.15), vec3(0.32, 0.28, 0.26), smoothstep(-2.0, 2.0, pix.y - mPos.y));
        }
    }

    // Distant stone aqueduct arches faintly visible in the Kidron Valley below Jerusalem
    float aqX0 = floor(grid.x * 0.04);
    float aqX1 = floor(grid.x * 0.14);
    float aqY  = midValleyH(grid.x * 0.09 + mx * 6.0, grid.y) - 4.0;
    if (pix.x >= aqX0 && pix.x <= aqX1 && pix.y >= aqY && pix.y <= aqY + 4.5) {
        if (!(pix.y < aqY + 2.8 && abs(fract((pix.x - aqX0) * 0.2) - 0.5) < 0.25)) {
            col = vec3(0.48, 0.44, 0.46);
        }
    }

    // Soft golden-hour mist wisps drifting gently through the far-right olive grove
    float rMist = exp(-length((pix - vec2(grid.x * 0.90, mountOlivesH(grid, grid.x * 0.90) + 6.0)) * vec2(0.45, 1.3)) / 20.0);
    float rmN = fbm3(vec2(pix.x * 0.04 - iTime * 0.06, pix.y * 0.08));
    col = mix(col, vec3(1.08, 0.92, 0.64), rMist * smoothstep(0.42, 0.82, rmN) * 0.18);

    // Extra twinkling golden motes rising slowly around the ascending Christ
    for (int gm = 0; gm < 8; ++gm) {
        float fgm = float(gm);
        float life = mod(iTime * 0.20 + fgm * 0.13, 1.0);
        vec2 gp = floor(vec2(grid.x * (0.52 + fgm * 0.011) + sin(iTime * 1.5 + fgm) * 3.0, grid.y * 0.54 + life * 32.0));
        if (length(pix - gp) < 0.72) {
            col += vec3(1.30, 1.14, 0.62) * sin(life * PI) * 0.75;
        }
    }

    return col;
}

vec3 renderOlivetExtraLandmarks(vec2 pix, vec2 grid, float mx, vec3 col) {
    // Pair of tiny perched sparrows resting on the left dry-stone wall
    for (int sp = 0; sp < 2; ++sp) {
        float sx = grid.x * (0.23 + float(sp) * 0.035);
        float sy = mountOlivesH(grid, sx) - 0.5;
        vec2 spp = pix - floor(vec2(sx, sy));
        if (length(spp * vec2(0.8, 1.2)) < 1.1) col = vec3(0.42, 0.34, 0.26);
    }

    // Small stone boundary pillar / sundial beside the right stone bench
    vec2 sdPos = floor(vec2(grid.x * 0.80, mountOlivesH(grid, grid.x * 0.80) - 6.0));
    vec2 sdp = pix - sdPos;
    if (abs(sdp.x) <= 1.2 && sdp.y >= 0.0 && sdp.y <= 5.5) {
        col = mix(vec3(0.32, 0.28, 0.26), vec3(0.60, 0.52, 0.44), smoothstep(1.2, -1.2, sdp.x));
    }

    // Distant stone watchtower (Migdal Eder) on the far-right Judean hillside
    vec2 twPos = floor(vec2(grid.x * 0.76, farRidgeH(grid.x * 0.76 + mx * 4.0, grid.y) - 2.0));
    vec2 twp = pix - twPos;
    if (abs(twp.x) <= 2.4 && twp.y >= 0.0 && twp.y <= 7.5) {
        col = mix(vec3(0.44, 0.42, 0.50), vec3(0.72, 0.62, 0.52), smoothstep(2.4, -2.4, twp.x));
    }

    // Small terraced vineyard trellis rows on the mid-left valley slope below Bethany
    for (int r = 0; r < 3; ++r) {
        float fr = float(r);
        float vy = midValleyH(grid.x * 0.14 + mx * 6.0, grid.y) - 14.0 - fr * 4.5;
        for (int p = 0; p < 4; ++p) {
            vec2 vp = pix - floor(vec2(grid.x * (0.10 + float(p) * 0.025), vy));
            if (abs(vp.x) < 0.5 && vp.y >= 0.0 && vp.y <= 3.0) col = vec3(0.24, 0.16, 0.10);
            if (length(vp - vec2(0.0, 2.5)) < 2.2) col = vec3(0.22, 0.36, 0.16);
        }
    }

    // Lush foreground white Easter lilies & wild clover in the bottom-left corner
    for (int l = 0; l < 6; ++l) {
        float fl = float(l);
        float lx = grid.x * (0.03 + fl * 0.026);
        float ly = 3.0 + mod(fl * 3.0, 7.0);
        float sw = sin(iTime * 1.9 + fl * 1.3) * 0.6;
        if (pix.y >= ly && pix.y <= ly + 5.0 && abs(pix.x - (lx + sw)) < 0.55) {
            col = vec3(0.14, 0.28, 0.14);
        }
        if (length(pix - floor(vec2(lx + sw, ly + 5.5))) < 1.3) {
            col = vec3(1.08, 1.04, 0.92);
        }
    }

    // Subtle sunlit leaf glints shimmering on both gnarled olive trees
    vec2 olCell = floor(pix * 0.35);
    if (hash12(olCell + vec2(floor(iTime * 1.6), 7.2)) > 0.985) {
        if (pix.y > 24.0 && (pix.x < grid.x * 0.22 || pix.x > grid.x * 0.80) && pix.y < grid.y * 0.50) {
            col += vec3(0.24, 0.28, 0.12);
        }
    }

    return col;
}

vec3 renderAscensionCloudAndRayPolish(vec2 pix, vec2 grid, vec2 gloryPos, vec3 col) {
    // Soft golden-white shimmer along the edges of the parting cloud break
    float dGlory = length((pix - gloryPos) * vec2(0.75, 1.05));
    if (dGlory > 18.0 && dGlory < 46.0 && hash12(floor(pix * 0.5) + floor(iTime * 1.5)) > 0.986) {
        col += vec3(1.20, 1.08, 0.72) * 0.45;
    }

    // Subtle descending golden light dust around the apostles' uplifted faces
    for (int i = 0; i < 6; ++i) {
        float fi = float(i);
        float life = mod(iTime * 0.18 + fi * 0.21, 1.0);
        float sx = grid.x * (0.48 + fi * 0.032) + sin(iTime * 1.2 + fi) * 2.5;
        float sy = mountOlivesH(grid, sx) + 18.0 - life * 14.0;
        if (length(pix - floor(vec2(sx, sy))) < 0.68) {
            col += vec3(1.22, 1.08, 0.64) * sin(life * PI) * 0.62;
        }
    }

    // Soft foreground grass-blade silhouettes along the very bottom frame edge
    if (pix.y < 3.5) {
        float blade = hash11(pix.x * 1.7 + 3.1);
        if (blade > 0.65 && pix.y < 1.5 + blade * 1.8) {
            col *= 0.82;
        }
    }

    // Floating white dandelion seeds drifting gently on the golden-hour breeze
    for (int ds = 0; ds < 10; ++ds) {
        float fds = float(ds);
        float dx = mod(hash11(fds * 4.3) * grid.x + iTime * (2.6 + hash11(fds * 2.1) * 1.6), grid.x);
        float dy = 14.0 + mod(hash11(fds * 8.9) * 58.0 + sin(iTime * 1.3 + fds) * 4.0, 58.0);
        if (length(pix - floor(vec2(dx, dy))) < 0.68) {
            col += vec3(1.12, 1.08, 0.92) * 0.58;
        }
    }

    // Small wooden shepherd's flute & water flask resting on the right stone bench
    vec2 bnTop = floor(vec2(grid.x * 0.835, mountOlivesH(grid, grid.x * 0.835) - 2.5));
    if (sdSegment(pix, bnTop + vec2(-2.5, 0.0), bnTop + vec2(1.5, 0.5)) < 0.55) {
        col = vec3(0.46, 0.30, 0.16);
    }
    if (length(pix - (bnTop + vec2(3.5, 0.8))) < 1.1) {
        col = vec3(0.58, 0.36, 0.20);
    }

    // Subtle warm golden rim on the upper roof edge of the right shepherd's arbor
    vec2 arbRoof = floor(vec2(grid.x * 0.76, 31.0));
    if (abs(pix.x - arbRoof.x) <= 4.0 && abs(pix.y - arbRoof.y) < 0.8) {
        col += vec3(0.32, 0.24, 0.10);
    }

    // Distant cypress pair flanking the Bethany village well
    for (int bc = 0; bc < 2; ++bc) {
        float bx = grid.x * (0.255 + float(bc) * 0.025);
        float by = midValleyH(bx, grid.y) - 9.0;
        if (drawCypress(pix, floor(vec2(bx, by)), 10.0, iTime) > 0.5) {
            col = vec3(0.14, 0.24, 0.17);
        }
    }

    // Subtle mossy stone steps cut into the steepest bend of the left footpath
    for (int st = 0; st < 4; ++st) {
        float sy = 26.0 + float(st) * 5.0;
        float sx = grid.x * (0.14 + 0.40 * pow(sy / max(1.0, mountOlivesH(grid, grid.x * 0.35)), 0.88)) + sin(sy * 0.11) * 7.0;
        if (abs(pix.x - sx) < 3.5 && abs(pix.y - sy) < 0.7) {
            col = vec3(0.48, 0.42, 0.34);
        }
    }

    // Tiny golden-hour sun-glint on the water inside the left limestone spring trough
    vec2 trWater = floor(vec2(grid.x * 0.36, mountOlivesH(grid, grid.x * 0.36) - 14.5));
    if (length(pix - trWater) < 3.5 && hash12(floor(pix * 0.5) + floor(iTime * 2.5)) > 0.94) {
        col += vec3(1.16, 1.04, 0.68) * 0.55;
    }

    // Soft warm glow around the small resting oil lamp inside the shepherd's arbor
    vec2 arbLan = floor(vec2(grid.x * 0.76, 23.2));
    if (length(pix - arbLan) < 8.0) {
        col += vec3(0.42, 0.28, 0.10) * (1.0 - length(pix - arbLan) / 8.0) * 0.25;
    }

    // Subtle distant horizon haze softening the far-right mountain shoulder
    if (pix.x > grid.x * 0.70 && pix.y > grid.y * 0.35 && pix.y < grid.y * 0.44) {
        col = mix(col, vec3(0.92, 0.82, 0.66), 0.12);
    }

    // Tiny dark resting swallow perched on the pilgrim trail sign
    vec2 sgTop = floor(vec2(grid.x * 0.385 + 2.0, mountOlivesH(grid, grid.x * 0.385) + 6.2));
    if (length(pix - sgTop) < 0.95) {
        col = vec3(0.18, 0.16, 0.20);
    }

    // Subtle warm sunlit rim-glow on the tops of the distant Jerusalem city towers
    float jTopY = farRidgeH(grid.x * 0.10, grid.y) + 8.5;
    if (abs(pix.x - grid.x * 0.10) <= 5.5 && abs(pix.y - jTopY) < 0.7) {
        col += vec3(0.32, 0.26, 0.14);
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
    float my = mouse.y;

    float horizonY = floor(grid.y * 0.36);
    vec2 gloryPos = floor(vec2(grid.x * 0.56 - mx * 3.0, grid.y * 0.74 - my * 2.0));

    // 1) Serene Golden-Hour Sky (Deep Cerulean -> Soft Sky Blue -> Warm Peach -> Champagne Gold)
    float gy = clamp((pix.y - horizonY) / max(1.0, grid.y - horizonY), 0.0, 1.0);
    vec3 skyRaw = mix(vec3(1.10, 0.88, 0.56), vec3(0.96, 0.72, 0.56), smoothstep(0.0, 0.24, gy));
    skyRaw = mix(skyRaw, vec3(0.48, 0.70, 0.92), smoothstep(0.22, 0.58, gy));
    skyRaw = mix(skyRaw, vec3(0.22, 0.44, 0.78), smoothstep(0.56, 1.00, gy));

    // Warm sunlit sky break right where the clouds part above the hill terrace
    float gDist = length((pix - gloryPos) * vec2(0.68, 1.05));
    float gPulse = 0.94 + 0.06 * sin(iTime * 0.8);
    skyRaw += vec3(1.18, 0.98, 0.58) * exp(-gDist / 56.0) * 0.42 * gPulse;
    skyRaw += vec3(1.30, 1.18, 0.82) * exp(-gDist / 24.0) * 0.36 * gPulse;

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Gentle crepuscular god rays slanting softly from the golden cloud opening
    vec2 toG = pix - gloryPos;
    float rDist = length(toG);
    float rAng = atan(toG.y, toG.x);
    float rays = pow(max(0.0, sin(rAng * 10.0 + 0.35 + sin(iTime * 0.14) * 0.08) * 0.5 + 0.5), 3.0);
    float rayMask = smoothstep(8.0, 26.0, rDist) * exp(-rDist / 165.0) * smoothstep(0.4, -0.3, sin(rAng));
    col += vec3(1.18, 0.98, 0.58) * rays * rayMask * 0.24;

    // Subtle breathing concentric golden light halos inside the cloud break
    for (int a = 0; a < 2; ++a) {
        float ph = mod(iTime * 0.14 + float(a) * 0.5, 1.0);
        float ring = exp(-pow((rDist - mix(14.0, 52.0, ph)) / 2.2, 2.0));
        col += vec3(1.24, 1.12, 0.72) * ring * sin(ph * PI) * 0.10;
    }

    // Faint high-altitude wispy cirrus streaks in the upper cerulean zenith
    for (int cs = 0; cs < 3; ++cs) {
        float fcs = float(cs);
        float cx = mod(fcs * 115.0 + iTime * 0.7, grid.x + 80.0) - 40.0;
        float cy = grid.y * (0.86 + fcs * 0.04);
        vec2 cp = pix - floor(vec2(cx, cy));
        if (length(cp * vec2(0.06, 0.65)) < 1.2) {
            col = mix(col, vec3(0.68, 0.80, 0.98), 0.28);
        }
    }

    // Soft distant high-altitude cloud bank behind the parting break
    float wrapW = grid.x + 180.0;
    vec2 fc1 = vec2(mod(grid.x * 0.10 + iTime * 1.1, wrapW) - 90.0, grid.y * 0.78);
    vec2 fc2 = vec2(mod(grid.x * 0.33 + iTime * 0.9, wrapW) - 90.0, grid.y * 0.70);
    vec2 fc3 = vec2(mod(grid.x * 0.82 + iTime * 1.0, wrapW) - 90.0, grid.y * 0.79);
    vec2 fc4 = vec2(mod(grid.x * 0.92 + iTime * 1.3, wrapW) - 90.0, grid.y * 0.65);
    float clFar = max(max(puffyCloud(pix, fc1, 1.65), puffyCloud(pix, fc2, 1.35)),
                      max(puffyCloud(pix, fc3, 1.55), puffyCloud(pix, fc4, 1.25)));
    if (clFar > 0.08) {
        float lit = smoothstep(130.0, 18.0, length(pix - gloryPos));
        vec3 cDark = vec3(0.68, 0.72, 0.86);
        vec3 cMid  = vec3(0.96, 0.90, 0.84);
        vec3 cGold = vec3(1.24, 1.10, 0.76);
        vec3 cCol = clFar > 0.56 ? cDark : (clFar > 0.26 ? mix(cMid, cGold, lit * 0.55) : mix(cMid, cGold, 0.55 + 0.45 * lit));
        if (clFar > 0.16 || stipple2(pix) < (clFar - 0.08) * 12.0) col = cCol;
    }

    // Second closer parallax layer of smaller puffy sunlit clouds framing the lower sky
    vec2 nc1 = vec2(mod(grid.x * 0.20 + iTime * 1.9, wrapW) - 90.0, grid.y * 0.58);
    vec2 nc2 = vec2(mod(grid.x * 0.80 + iTime * 1.6, wrapW) - 90.0, grid.y * 0.55);
    float clNear = max(puffyCloud(pix, nc1, 1.18), puffyCloud(pix, nc2, 1.08));
    if (clNear > 0.10) {
        float lit = smoothstep(140.0, 22.0, length(pix - gloryPos));
        vec3 nc = clNear > 0.54 ? vec3(0.76, 0.76, 0.86) : (clNear > 0.26 ? vec3(1.02, 0.92, 0.80) : mix(vec3(1.10, 0.94, 0.72), vec3(1.26, 1.12, 0.78), lit));
        if (clNear > 0.18 || stipple2(pix) < (clNear - 0.10) * 12.0) col = nc;
    }

    // 2) Far Hazy Judean Hills & Soft Valley Terraces
    float fh = farRidgeH(pix.x + mx * 4.0, grid.y);
    if (pix.y < fh) {
        float fDepth = clamp((fh - pix.y) / 36.0, 0.0, 1.0);
        vec3 fCol = mix(vec3(0.56, 0.56, 0.68), vec3(0.38, 0.42, 0.54), fDepth);
        if (pix.y > fh - 1.5) fCol = mix(fCol, vec3(1.10, 0.88, 0.58), 0.58);
        col = fCol;
    }

    // Distant hazy Jerusalem city walls, Temple Mount & towers across the Kidron Valley (far-left ridge)
    float jerBaseY = farRidgeH(grid.x * 0.10 + mx * 4.0, grid.y) - 1.0;
    if (pix.x >= grid.x * 0.03 && pix.x <= grid.x * 0.17 && pix.y >= jerBaseY && pix.y <= jerBaseY + 12.0) {
        // Outer limestone city wall
        if (pix.y <= jerBaseY + 4.5) {
            col = mix(vec3(0.62, 0.56, 0.60), vec3(0.78, 0.68, 0.62), smoothstep(jerBaseY, jerBaseY + 4.5, pix.y));
        }
        // Temple sanctuary & flanking stone towers
        if (abs(pix.x - grid.x * 0.10) <= 5.5 && pix.y <= jerBaseY + 9.5) {
            col = vec3(0.86, 0.78, 0.68);
        }
        if ((abs(pix.x - grid.x * 0.06) <= 2.2 || abs(pix.x - grid.x * 0.14) <= 2.2) && pix.y <= jerBaseY + 7.5) {
            col = vec3(0.68, 0.60, 0.62);
        }
        // Golden Gate arch on the eastern Jerusalem wall facing Mount of Olives
        if (abs(pix.x - grid.x * 0.10) <= 1.6 && pix.y <= jerBaseY + 3.2) {
            col = vec3(0.42, 0.34, 0.36);
        }
    }

    // Soft glowing morning mist ribbon resting inside the Kidron Valley
    float mistY = grid.y * 0.31 + sin(pix.x * 0.025 + iTime * 0.18) * 3.5;
    float mist = exp(-abs(pix.y - mistY) / 10.0) * vnoise(vec2(pix.x * 0.028 - iTime * 0.12, 3.1));
    col = mix(col, vec3(1.02, 0.88, 0.72), mist * 0.38);

    // 3) Midground Rolling Valley Slope with Distant Cypresses & Limestone Terraces
    float mv = midValleyH(pix.x + mx * 6.0, grid.y);
    if (pix.y < mv) {
        float mDepth = clamp((mv - pix.y) / 34.0, 0.0, 1.0);
        vec3 mCol = mix(vec3(0.36, 0.48, 0.30), vec3(0.20, 0.32, 0.24), mDepth);
        // Subtle sunlit agricultural terrace stripes on the valley slope
        if (pix.y < mv - 3.0 && mod(floor(pix.y + sin(pix.x * 0.03) * 1.4), 6.0) == 0.0) {
            mCol = mix(mCol, vec3(0.54, 0.50, 0.38), 0.35);
        }
        if (pix.y > mv - 1.5) mCol = mix(mCol, vec3(0.92, 0.78, 0.44), 0.52);
        col = mCol;
    }
    // Distant village of Bethany (two pale limestone cottages & watchtower) on the left terraced slope
    float vX = floor(grid.x * 0.21);
    float vY = floor(midValleyH(vX + mx * 6.0, grid.y) - 10.0);
    if (pix.x >= vX - 18.0 && pix.x <= vX + 22.0 && pix.y >= vY - 4.0 && pix.y <= vY + 12.0) {
        for (int h = 0; h < 3; ++h) {
            float hx = vX + float(h - 1) * 12.0;
            float hw = h == 1 ? 4.5 : 3.5;
            float hh = h == 1 ? 7.5 : 4.5;
            if (abs(pix.x - hx) <= hw && pix.y >= vY && pix.y <= vY + hh) {
                col = vec3(0.76, 0.68, 0.58);
                if (pix.y > vY + hh - 1.4) col = vec3(0.68, 0.36, 0.26); // terracotta roof
                if (abs(pix.x - hx) < 1.0 && abs(pix.y - (vY + 2.2)) < 1.0) col = vec3(0.28, 0.22, 0.24);
            }
        }
    }
    // Gentle curling chimney smoke drifting up from the village cottage
    for (int s = 0; s < 5; ++s) {
        float sf = float(s);
        float sLife = mod(iTime * 0.20 + sf * 0.2, 1.0);
        vec2 smP = floor(vec2(vX + sLife * 10.0 + sin(iTime * 1.4 + sf) * 1.6, vY + 9.0 + sLife * 14.0));
        if (length(pix - smP) < 1.2 + sLife * 1.8) col = mix(col, vec3(0.92, 0.86, 0.80), (1.0 - sLife) * 0.35);
    }

    // Tiny grazing sheep flock along the lower distant left ridge
    for (int sh = 0; sh < 4; ++sh) {
        float sf = float(sh);
        float shx = grid.x * 0.08 + sf * 5.2 + sin(iTime * 0.3 + sf * 2.1) * 1.0;
        float shy = midValleyH(shx + mx * 6.0, grid.y) - 6.0;
        if (length((pix - floor(vec2(shx, shy))) * vec2(0.75, 1.25)) < 1.15) col = vec3(0.92, 0.88, 0.80);
    }

    // Small stone Bethany village well & cistern beside the cottages
    vec2 bWell = floor(vec2(vX + 24.0, vY + 1.0));
    if (abs(pix.x - bWell.x) <= 2.4 && pix.y >= bWell.y && pix.y <= bWell.y + 2.8) {
        col = vec3(0.66, 0.58, 0.50);
    }

    // Distant winding Kidron valley road disappearing toward Bethany
    float kidRoadY = midValleyH(pix.x + mx * 6.0, grid.y) - 11.0 + sin(pix.x * 0.04) * 2.0;
    if (pix.x < grid.x * 0.38 && abs(pix.y - kidRoadY) < 0.9) {
        col = mix(col, vec3(0.64, 0.54, 0.42), 0.55);
    }

    for (int i = 0; i < 6; ++i) {
        float fx = grid.x * (0.07 + float(i) * 0.068);
        float fy = midValleyH(fx + mx * 6.0, grid.y) - 1.0;
        if (drawCypress(pix, floor(vec2(fx, fy)), 13.0 + hash11(float(i) * 2.7) * 6.0, iTime) > 0.5) {
            col = vec3(0.14, 0.24, 0.17);
        }
    }

    // 4) Soaring White Doves Gliding Around the Sunlit Opening
    for (int i = 0; i < 6; ++i) {
        float fi = float(i);
        float bx = mod(grid.x * (0.15 + fi * 0.15) + iTime * (3.6 + fi * 0.55), grid.x + 60.0) - 30.0;
        float by = grid.y * (0.58 + 0.14 * sin(fi * 2.3)) + sin(iTime * 2.1 + fi) * 3.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 6.6 + fi * 1.9) > 0.0 ? 0.65 : -0.3;
        if (abs(bp.x) <= 2.2 && abs(bp.y - abs(bp.x) * fl) < 0.68) col = vec3(1.22, 1.16, 1.00);
    }

    // 5) Reverent Ascension Focal Point: Jesus Rising Peacefully in the Golden Cloud Break
    vec2 jPos = floor(vec2(grid.x * 0.56 - mx * 1.5, grid.y * 0.61 + sin(iTime * 1.1) * 1.8));
    vec2 jp = pix - jPos;
    float jHd = length(jp - vec2(0.0, 11.5));
    col += vec3(1.30, 1.14, 0.68) * exp(-jHd / 22.0) * 0.36;
    if (jHd >= 4.0 && jHd <= 5.2) col += vec3(1.34, 1.20, 0.72) * 0.58;
    float robeW = mix(4.6, 2.7, clamp((jp.y + 6.0) / 16.0, 0.0, 1.0));
    if (jp.y >= -6.0 && jp.y <= 9.5 && abs(jp.x) <= robeW + sin(jp.y * 0.55 - iTime * 2.6) * 0.55) {
        col = vec3(1.08, 1.04, 0.94);
        if (abs(jp.x) < 1.1 && jp.y > -2.0 && jp.y < 8.5) col = vec3(0.96, 0.78, 0.38);
    }
    if (length(jp - vec2(0.0, 11.5)) <= 2.1) col = vec3(0.92, 0.76, 0.62);
    if (sdSegment(pix, jPos + vec2(-2.1, 7.8), jPos + vec2(-7.8, 11.2)) <= 1.05 ||
        sdSegment(pix, jPos + vec2( 2.1, 7.8), jPos + vec2( 7.8, 11.2)) <= 1.05) {
        col = vec3(1.10, 1.06, 0.96);
    }

    // Gentle streams of rising golden light motes ascending toward the cloud break
    for (int i = 0; i < 18; ++i) {
        float fi = float(i);
        float sLife = mod(iTime * (0.24 + hash11(fi * 3.1) * 0.22) + fi * 0.11, 1.0);
        float sx = grid.x * (0.44 + hash11(fi * 7.3) * 0.24) + sin(iTime * 1.4 + fi) * 4.0;
        float sy = grid.y * 0.36 + sLife * grid.y * 0.44;
        if (length(pix - floor(vec2(sx, sy))) < 0.72) {
            col += vec3(1.32, 1.12, 0.58) * sin(sLife * PI) * 0.80;
        }
    }

    // 6) Foreground Mount of Olives — Lush Textured Hillside, Path, Dry-Stone Wall & Boulders
    float mh = mountOlivesH(grid, pix.x);
    if (pix.y <= mh) {
        float depth = clamp((mh - pix.y) / 62.0, 0.0, 1.0);
        float patchN = fbm3(vec2(pix.x * 0.055, pix.y * 0.12));
        float blade = hash12(pix * 0.9);
        float cShadow = 0.90 + 0.10 * sin(pix.x * 0.025 - iTime * 0.28);

        vec3 gSun  = vec3(0.46, 0.58, 0.24);
        vec3 gMid  = vec3(0.22, 0.38, 0.18);
        vec3 gDeep = vec3(0.09, 0.20, 0.13);
        vec3 gCol = mix(gSun, gMid, smoothstep(0.0, 0.42, depth));
        gCol = mix(gCol, gDeep, smoothstep(0.38, 1.0, depth)) * cShadow;
        if (patchN > 0.62) gCol *= 1.14;
        if (patchN < 0.38) gCol *= 0.84;
        if (blade > 0.92 && depth < 0.65) gCol += vec3(0.06, 0.08, 0.03);

        // Winding dusty limestone footpath climbing from lower-left to the grassy terrace crest
        float pathU = clamp(pix.y / max(1.0, mh), 0.0, 1.0);
        float pathX = grid.x * (0.14 + 0.40 * pow(pathU, 0.88)) + sin(pix.y * 0.11) * 7.0;
        float pd = abs(pix.x - pathX);
        float pHW = mix(9.0, 4.2, pathU);
        if (pd < pHW && pix.y < grid.y * 0.38) {
            vec3 pCol = mix(vec3(0.56, 0.44, 0.32), vec3(0.34, 0.26, 0.20), depth * 0.6);
            float stepN = hash12(floor(vec2((pix.x - pathX) / 4.0, pix.y / 3.0)));
            if (pd < pHW * 0.72 && mod(pix.y, 3.0) < 1.8 && stepN > 0.50) pCol += vec3(0.07, 0.05, 0.03);
            gCol = mix(gCol, pCol, smoothstep(pHW, pHW * 0.35, pd) * 0.88);
        }

        // Low mossy limestone dry-stone wall hugging the exact contour of the left slope
        float wallY = mountOlivesH(grid, pix.x) - 4.0;
        if (uv.x > 0.17 && uv.x < 0.34 && abs(pix.y - wallY) <= 3.0) {
            float bX = mod(pix.x + floor(pix.y / 2.2) * 4.0, 7.0);
            float mortar = (bX < 1.0 || mod(pix.y, 2.2) < 0.7) ? 0.78 : 1.0;
            gCol = (pix.y > wallY + 1.2 ? vec3(0.54, 0.46, 0.36) : vec3(0.32, 0.26, 0.24)) * mortar;
        }

        // Scattered organic limestone boulders with sunlit tops (kept clear of the footpath!)
        for (int b = 0; b < 4; ++b) {
            float bf = float(b);
            float bx = grid.x * (b == 0 ? 0.26 : (b == 1 ? 0.64 : (b == 2 ? 0.80 : 0.72)));
            float by = mountOlivesH(grid, bx) - (b == 2 ? 12.0 : 18.0);
            vec2 bp = pix - floor(vec2(bx, by));
            float bRad = 4.2 + hash11(bf * 9.1) * 2.4;
            float bd = length(bp * vec2(0.75, 1.15)) + (vnoise(bp * 0.65 + bf * 2.3) - 0.5) * 1.4;
            if (bd < bRad) {
                float topRim = smoothstep(bRad * 0.2, bRad * 0.9, bp.y);
                gCol = mix(vec3(0.18, 0.16, 0.18), vec3(0.52, 0.44, 0.36), topRim * 0.78);
            }
        }

        // Clay water amphora & folded travel cloak beside the terrace edge
        vec2 ampC = floor(vec2(grid.x * 0.675, mountOlivesH(grid, grid.x * 0.675) - 5.0));
        if (length((pix - ampC) * vec2(1.15, 0.82)) < 2.3) gCol = vec3(0.62, 0.34, 0.22);
        if (length((pix - (ampC + vec2(4.2, -0.5))) * vec2(0.65, 1.35)) < 2.4) gCol = vec3(0.32, 0.38, 0.54);

        // Ancient carved limestone stone bench nestled under the right olive tree
        vec2 benC = floor(vec2(grid.x * 0.835, mountOlivesH(grid, grid.x * 0.835) - 6.0));
        if (abs(pix.x - benC.x) <= 6.2 && pix.y >= benC.y && pix.y <= benC.y + 3.0) {
            gCol = pix.y > benC.y + 1.5 ? vec3(0.64, 0.56, 0.46) : vec3(0.36, 0.30, 0.28);
        }
        if ((abs(pix.x - (benC.x - 4.0)) <= 1.2 || abs(pix.x - (benC.x + 4.0)) <= 1.2) &&
            pix.y >= benC.y - 2.6 && pix.y < benC.y) {
            gCol = vec3(0.28, 0.23, 0.22);
        }

        // Woven wicker basket & wooden shepherd's staff beside the left stone wall
        vec2 bskC = floor(vec2(grid.x * 0.24, mountOlivesH(grid, grid.x * 0.24) - 8.5));
        if (length((pix - bskC) * vec2(0.82, 1.15)) < 2.4) gCol = vec3(0.62, 0.44, 0.24);

        // Golden hour rim-light crowning the upper grassy edge
        gCol += vec3(0.68, 0.54, 0.20) * smoothstep(mh - 3.5, mh, pix.y) * 0.65;
        col = gCol;
    }

    // Wooden shepherd's staff leaning gently by the left stone wall + pilgrim marker post along path
    vec2 staffA = floor(vec2(grid.x * 0.225, mountOlivesH(grid, grid.x * 0.225) - 9.0));
    vec2 staffB = staffA + vec2(3.5, 11.5);
    if (sdSegment(pix, staffA, staffB) <= 0.65) col = vec3(0.30, 0.19, 0.12);
    vec2 signP = floor(vec2(grid.x * 0.385, mountOlivesH(grid, grid.x * 0.385) - 2.0));
    if (abs(pix.x - signP.x) <= 0.65 && pix.y >= signP.y - 2.0 && pix.y <= signP.y + 8.0) col = vec3(0.28, 0.18, 0.11);
    if (pix.x >= signP.x - 1.0 && pix.x <= signP.x + 4.5 && abs(pix.y - (signP.y + 6.8)) <= 1.2) col = vec3(0.46, 0.32, 0.20);

    // Clustered swaying grass tufts along the terrace crest
    for (int i = 0; i < 16; ++i) {
        float gx = floor(grid.x * (0.04 + hash11(float(i) * 3.17) * 0.92));
        float gyBase = mountOlivesH(grid, gx);
        float sway = sin(iTime * 2.0 + gx * 0.25) * 0.55;
        vec2 gp = pix - vec2(gx, gyBase);
        if (gp.y >= 0.0 && gp.y <= 3.2 && abs(gp.x) <= 2.4 - gp.y * 0.5) {
            if (mod(gp.x + 4.0, 2.0) < 1.2 || gp.y < 1.2) col = vec3(0.24, 0.38, 0.17);
        }
        if (gp.y >= 2.0 && gp.y <= 3.5 && abs(gp.x - sway) <= 0.7) col = vec3(0.36, 0.48, 0.20);
    }

    // 7) Reverent Small Group of Disciples & Two Men in Radiant White Robes (Acts 1:10)
    for (int i = 0; i < 9; ++i) {
        float off = float(i - 4);
        bool isAngel = (i == 0 || i == 8);
        float sx = grid.x * 0.56 + off * (isAngel ? 13.5 : 9.8);
        float sy = mountOlivesH(grid, sx) - 1.0;
        vec2 footP = floor(vec2(sx, sy));
        float lean = off < 0.0 ? 0.5 : (off > 0.0 ? -0.5 : 0.0);
        float raise = (!isAngel && (i == 2 || i == 6)) ? 1.0 : 0.0;
        // Soft luminous glow radiating gently around the two men dressed in white (no wings)
        if (isAngel) {
            float glowD = length((pix - (footP + vec2(0.0, 6.8))) * vec2(0.95, 0.72));
            float glowPulse = 0.88 + 0.12 * sin(iTime * 1.5 + float(i));
            col += vec3(1.24, 1.14, 0.78) * exp(-glowD / 9.5) * 0.34 * glowPulse;
        }
        float figH = isAngel ? 13.2 : 12.0 + hash11(float(i)) * 1.8;
        float hit = drawDisciple(pix, footP, figH, lean, raise, float(i) * 1.5, iTime);
        if (hit > 0.5) {
            vec2 ap = pix - footP;
            if (ap.y > figH * 0.74) {
                col = isAngel ? vec3(0.88, 0.72, 0.56) : vec3(0.76, 0.56, 0.42);
            } else {
                col = isAngel ? vec3(1.16, 1.12, 1.00) :
                     (mod(float(i), 3.0) == 0.0 ? vec3(0.28, 0.36, 0.54) :
                     (mod(float(i), 3.0) == 1.0 ? vec3(0.58, 0.26, 0.22) : vec3(0.64, 0.46, 0.28)));
            }
        }
    }

    // 8) Richly Detailed Gnarled Ancient Olive Trees Framing Left Slope & Right Foreground
    vec2 olL = drawOliveTree(pix, floor(vec2(grid.x * 0.14, mountOlivesH(grid, grid.x * 0.14) - 2.0)), 1.55, 1.0, iTime);
    if (olL.x > 0.5) {
        col = olL.y == 1.0 ? vec3(0.22, 0.14, 0.10) :
             (olL.y == 2.0 ? vec3(0.14, 0.24, 0.14) :
             (olL.y == 3.0 ? vec3(0.28, 0.40, 0.21) : vec3(0.50, 0.60, 0.30)));
    }
    vec2 olR = drawOliveTree(pix, floor(vec2(grid.x * 0.90, mountOlivesH(grid, grid.x * 0.90) - 4.0)), 1.95, -1.0, iTime);
    if (olR.x > 0.5) {
        col = olR.y == 1.0 ? vec3(0.18, 0.12, 0.09) :
             (olR.y == 2.0 ? vec3(0.11, 0.21, 0.13) :
             (olR.y == 3.0 ? vec3(0.24, 0.36, 0.19) : vec3(0.46, 0.56, 0.28)));
    }

    // 9) Vibrant Swaying Wildflowers (Chamomile, Lavender, Golden Lilies & Scarlet Poppies)
    for (int f = 0; f < 34; ++f) {
        float ff = float(f);
        float fx = floor(grid.x * (0.03 + hash11(ff * 3.91) * 0.94));
        float maxY = max(6.0, mountOlivesH(grid, fx) - 6.0);
        float fy = floor(hash11(ff * 7.13) * (maxY - 3.0) + 2.0);
        float sw = sin(iTime * 2.1 + fx * 0.22) * 0.55;
        vec2 fp = pix - vec2(fx, fy);
        if (abs(fp.x - sw * 0.6) < 0.55 && fp.y >= 0.0 && fp.y <= 2.4) col = vec3(0.14, 0.28, 0.13);
        if (length(fp - vec2(sw, 2.8)) < 1.1) {
            float cPick = mod(ff, 4.0);
            col = cPick < 1.0 ? vec3(1.08, 1.04, 0.90) :
                 (cPick < 2.0 ? vec3(0.98, 0.84, 0.28) :
                 (cPick < 3.0 ? vec3(0.92, 0.26, 0.24) : vec3(0.76, 0.64, 0.92)));
        }
    }

    // Animated drifting olive leaves detaching gently from the right gnarled olive tree
    for (int lf = 0; lf < 7; ++lf) {
        float fl = float(lf);
        float lLife = mod(iTime * (0.20 + hash11(fl * 4.7) * 0.18) + fl * 0.15, 1.0);
        float lx = grid.x * (0.86 + hash11(fl * 2.1) * 0.08) - lLife * 34.0 + sin(iTime * 2.8 + fl * 2.0) * 3.5;
        float ly = mountOlivesH(grid, grid.x * 0.90) + 34.0 - lLife * 42.0;
        if (length(pix - floor(vec2(lx, ly))) < 0.85) col = vec3(0.42, 0.54, 0.26);
    }

    // 3 tiny colorful flapping butterflies hovering playfully over the foreground wildflowers
    for (int bf = 0; bf < 3; ++bf) {
        float f = float(bf);
        float bx = grid.x * (0.28 + f * 0.22) + sin(iTime * (0.8 + f * 0.2) + f * 3.1) * 14.0;
        float by = 18.0 + f * 6.0 + cos(iTime * (1.7 + f * 0.3) + f) * 5.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float wingW = abs(sin(iTime * 11.0 + f * 2.0)) > 0.35 ? 1.5 : 0.7;
        if (abs(bp.x) <= wingW && abs(bp.y) <= 0.85) {
            col = bf == 0 ? vec3(1.10, 0.88, 0.28) : (bf == 1 ? vec3(0.96, 0.58, 0.72) : vec3(0.68, 0.86, 1.12));
        }
    }

    // Subtle foreground warm pollen motes drifting slowly across the meadow
    col = renderForegroundOlivetDetails(pix, grid, col);
    col = renderOlivetTerraceAndCaravan(pix, grid, mx, col);
    col = renderExtraBirdsAndSkyGlow(pix, grid, gloryPos, col);
    col = renderExtraCypressAndSkyDetails(pix, grid, mx, gloryPos, col);
    col = renderOlivetCairnAndHerbs(pix, grid, mx, col);
    col = renderOlivetExtraLandmarks(pix, grid, mx, col);
    col = renderAscensionCloudAndRayPolish(pix, grid, gloryPos, col);
    for (int i = 0; i < 16; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 8.3) * grid.x + iTime * (2.8 + hash11(fi * 2.7) * 2.8), grid.x);
        float py = mod(hash11(fi * 5.1) * grid.y * 0.82 + sin(iTime * 1.0 + fi) * 4.0, grid.y * 0.82);
        if (length(pix - floor(vec2(px, py))) < 0.68) col += vec3(1.26, 1.08, 0.60) * 0.65;
    }

    float vig = 1.0 - smoothstep(0.48, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.86 + 0.14 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
