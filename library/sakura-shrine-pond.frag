// Santuario Japonés bajo Cerezos en Flor (Sakura) — Cozy 16-bit Night Pond Diorama
// Illuminated crimson 3-tier pagoda, curved arched drum bridge & torii gate mirrored in a koi pond,
// swaying cherry blossom canopies shedding drifting pink petals, glowing hanging paper lanterns,
// rising stone garden path, Mount Fuji silhouette under a full moon, and a tiny fox kitsune easter egg!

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(13.1, 7.7); a *= 0.48; }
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

float sakuraCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 30.0 || p.y < -6.0 || p.y > 14.0) return 0.0;
    float baseCut = smoothstep(-4.5, -1.8, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-14.0, -0.8)) * vec2(0.84, 1.25)) - 5.8);
    d = min(d, length((p - vec2( -5.0,  2.8)) * vec2(0.88, 1.12)) - 8.2);
    d = min(d, length((p - vec2(  6.0,  3.2)) * vec2(0.86, 1.10)) - 8.6);
    d = min(d, length((p - vec2( 15.0, -0.5)) * vec2(0.82, 1.22)) - 5.8);
    d += (vnoise(p * 0.35 + center * 0.05) - 0.5) * 1.4;
    return clamp(-d / 5.0, 0.0, 1.0) * baseCut;
}

float blossomCanopy(vec2 p, vec2 c, vec2 r, float seed) {
    vec2 d = (p - c) / r;
    float dist = length(d) + (vnoise(p * 0.28 + seed) - 0.5) * 0.42;
    return clamp((1.0 - dist) * 2.4, 0.0, 1.0);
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

    float waterY = floor(grid.y * 0.28);
    vec2 moonPos = floor(vec2(grid.x * 0.34 - mx * 3.0, grid.y * 0.79 - mouse.y * 2.0));
    float moonR = 19.0;

    vec2 pagodaBase = floor(vec2(grid.x * 0.66 + mx * 4.0, waterY + 24.0));
    vec2 toriiBase  = floor(vec2(grid.x * 0.36 + mx * 4.0, waterY + 2.0));
    vec2 lantern1   = floor(vec2(grid.x * 0.50 + mx * 4.0, waterY + 13.0));
    vec2 lantern2   = floor(vec2(grid.x * 0.22 + mx * 4.0, waterY + 9.0));
    float lampFlick = 0.90 + 0.10 * sin(iTime * 4.2 + sin(iTime * 1.9));

    vec3 col = vec3(0.0);

    // =========================================================================
    // 1) INDIGO-PLUM SAKURA NIGHT SKY, FULL MOON, MOUNT FUJI & CLOUDS
    // =========================================================================
    if (pix.y >= waterY) {
        float gy = clamp((pix.y - waterY) / max(1.0, grid.y - waterY), 0.0, 1.0);
        vec3 skyRaw = mix(vec3(0.145, 0.105, 0.235), vec3(0.024, 0.028, 0.095), smoothstep(0.0, 0.85, gy));
        skyRaw += vec3(0.08, 0.04, 0.09) * exp(-gy * 6.0);
        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        float md = length(pix - moonPos);
        // Drifting pink-tinted clouds behind the moon
        float wrapW = grid.x + 130.0;
        vec2 c1 = vec2(mod(grid.x * 0.18 + iTime * 2.0, wrapW) - 65.0, grid.y * 0.76);
        vec2 c2 = vec2(mod(grid.x * 0.55 + iTime * 1.4, wrapW) - 65.0, grid.y * 0.84);
        float cl = max(sakuraCloud(pix, c1, 1.25), sakuraCloud(pix, c2, 1.05));

        // Twinkling stars
        float hs = hash12(pix + vec2(17.1, 41.3));
        if (hs > 0.988 && cl < 0.08 && md > moonR + 4.0) {
            float n = (hs - 0.988) / 0.012;
            float tw = 0.65 + 0.35 * sin(iTime * (0.6 + n) + hs * 80.0);
            col = max(col, vec3(1.00, 0.93, 0.95) * (0.45 + 0.55 * n) * tw);
        }

        // Luminous full moon with soft blush-silver corona
        col += vec3(0.45, 0.40, 0.62) * exp(-md / 34.0) * 0.40;
        if (md <= moonR) {
            vec2 mr = (pix - moonPos) / moonR;
            float cr = fbm3(mr * 3.4 + vec2(2.7, 1.4));
            col = cr > 0.56 ? vec3(0.86, 0.84, 0.90) : vec3(1.08, 1.02, 0.96);
            if (md > moonR - 2.2) col *= 0.86;
        }
        if (cl > 0.08) {
            vec3 clC = cl > 0.52 ? vec3(0.08, 0.06, 0.16) : vec3(0.20, 0.15, 0.28);
            if (md < 85.0) clC = mix(clC, vec3(0.76, 0.68, 0.84), exp(-md / 60.0) * (1.0 - cl * 0.6) * 0.72);
            if (cl > 0.16 || stipple2(pix) < (cl - 0.08) * 10.0) {
                col = mix(col, clC, (md < moonR + 1.0) ? clamp(0.45 + cl * 0.48, 0.0, 0.90) : 0.95);
            }
        }

        // Iconic snow-capped Mount Fuji silhouette in the misty far background!
        float fujX = pix.x - (grid.x * 0.46 + mx * 1.5);
        float fujH = 56.0 * exp(-pow(abs(fujX) / 56.0, 1.45));
        if (pix.y < waterY + fujH && abs(fujX) < 115.0) {
            float topY = waterY + fujH;
            bool snowCap = (pix.y > topY - 14.0 + sin(fujX * 0.45) * 2.5) && fujH > 26.0;
            if (snowCap) {
                col = fujX < 0.0 ? vec3(0.84, 0.82, 0.92) : vec3(0.46, 0.42, 0.62);
            } else {
                col = mix(vec3(0.11, 0.09, 0.22), vec3(0.055, 0.052, 0.145), smoothstep(waterY, topY, pix.y));
            }
        }

        // Distant softly layered temple hillside
        float hillH = 18.0 + sin(uv.x * 6.5 + 1.1) * 7.5 + sin(uv.x * 13.0) * 3.0;
        if (pix.y < waterY + hillH) {
            float hAO = smoothstep(waterY, waterY + hillH, pix.y);
            col = mix(vec3(0.032, 0.036, 0.088), vec3(0.068, 0.062, 0.145), hAO);
            // Warm distant pagoda garden bounce
            col += vec3(0.75, 0.36, 0.14) * exp(-length(pix - pagodaBase) / 42.0) * 0.36;
        }
    } else {
        // =====================================================================
        // 2) MIRRORED KOI POND REFLECTING MOON, TORII, PAGODA & LANTERNS!
        // =====================================================================
        float depth = (waterY - pix.y) / max(1.0, waterY);
        col = mix(vec3(0.048, 0.048, 0.125), vec3(0.014, 0.016, 0.052), depth);

        float rowShift = (vnoise(vec2(pix.y * 0.55, iTime * 0.6)) - 0.5) * (4.0 + depth * 12.0);
        float rip = sin(pix.y * 1.5 - iTime * 1.1 + vnoise(vec2(pix.x * 0.08, pix.y * 0.5)) * 3.0);
        float glint = smoothstep(0.28, 0.85, rip);
        col += vec3(0.035, 0.042, 0.095) * glint * 0.45;

        // Silver moon shimmer column
        float mDist = abs(pix.x - moonPos.x + rowShift * 0.5);
        col += vec3(0.88, 0.84, 0.94) * exp(-pow(mDist / (8.0 + depth * 15.0), 2.0)) * (0.20 + 0.72 * glint) * 0.58;

        // Crimson torii gate reflection
        float tRefl = exp(-pow((pix.x - toriiBase.x + rowShift * 0.4) / (11.0 + depth * 6.0), 2.0)) * exp(-depth * 1.9);
        col += vec3(0.86, 0.18, 0.22) * tRefl * (0.25 + 0.68 * glint) * 0.42;

        // Warm golden pagoda & lantern reflections
        float pRefl = exp(-pow((pix.x - pagodaBase.x + rowShift * 0.4) / (16.0 + depth * 10.0), 2.0)) * exp(-depth * 1.5);
        col += vec3(1.08, 0.62, 0.20) * pRefl * (0.28 + 0.75 * glint) * 0.58 * lampFlick;
        col += vec3(1.05, 0.64, 0.20) * exp(-pow((pix.x - lantern1.x + rowShift * 0.35) / 5.5, 2.0)) * exp(-depth * 3.2) * 0.55;
        col += vec3(1.05, 0.64, 0.20) * exp(-pow((pix.x - lantern2.x + rowShift * 0.35) / 5.5, 2.0)) * exp(-depth * 3.6) * 0.48;

        // Soft blush reflection of cherry blossoms
        col += vec3(0.78, 0.42, 0.58) * exp(-pow((pix.x - grid.x * 0.14) / 30.0, 2.0)) * exp(-depth * 2.8) * 0.22;
        col += vec3(0.78, 0.42, 0.58) * exp(-pow((pix.x - grid.x * 0.86) / 32.0, 2.0)) * exp(-depth * 2.8) * 0.22;

        // Two colorful gliding pixel Koi fish swimming gracefully in the pond!
        for (int k = 0; k < 2; ++k) {
            float fk = float(k);
            vec2 kp = floor(vec2(
                grid.x * (0.42 + fk * 0.22) + sin(iTime * (0.42 + fk * 0.15) + fk * 2.4) * 24.0,
                waterY * (0.42 + fk * 0.26) + cos(iTime * 0.55 + fk * 1.9) * 5.0
            ));
            vec2 kd = pix - kp;
            if (length(vec2(kd.x * 0.55, kd.y)) < 1.8) {
                col = (k == 0) ? vec3(1.05, 0.44, 0.22) : vec3(0.96, 0.88, 0.84);
            } else if (abs(kd.x - 3.0) < 1.2 && abs(kd.y) < 0.7) {
                col = mix(col, vec3(0.92, 0.45, 0.28), 0.65);
            }
        }
        // Subtle water lilies floating on the surface
        for (int l = 0; l < 4; ++l) {
            float fl = float(l);
            vec2 lp = floor(vec2(grid.x * (0.14 + fl * 0.24), waterY - 12.0 - mod(fl * 13.0, 26.0)));
            vec2 ld = pix - lp;
            if (length(vec2(ld.x * 0.7, ld.y * 1.8)) < 2.8) {
                col = (ld.x < 0.5) ? vec3(0.14, 0.36, 0.26) : vec3(0.08, 0.22, 0.18);
                if (l == 1 && length(ld - vec2(0.0, 0.6)) < 1.1) col = vec3(1.02, 0.68, 0.82); // lotus bloom
            }
        }
    }

    // =========================================================================
    // 3) RIGHT SHORE MOUND, 3-TIER CRIMSON PAGODA & STONE TORII GATE!
    // =========================================================================
    // Raised garden promontory on the right for the pagoda
    float rShore = waterY + 25.0 * smoothstep(grid.x * 0.44, grid.x * 0.60, pix.x);
    if (pix.x > grid.x * 0.42 && pix.y >= waterY && pix.y < rShore) {
        col = (pix.y > rShore - 2.5) ? vec3(0.095, 0.165, 0.135) : vec3(0.036, 0.038, 0.072);
        col += vec3(0.85, 0.46, 0.14) * exp(-length(pix - pagodaBase) / 30.0) * 0.42;
    }
    // Left mossy garden bank for the left sakura tree & kitsune fox!
    float lShore = waterY + 14.0 * smoothstep(grid.x * 0.34, grid.x * 0.16, pix.x);
    if (pix.x < grid.x * 0.35 && pix.y >= waterY && pix.y < lShore) {
        col = (pix.y > lShore - 2.2) ? vec3(0.095, 0.155, 0.135) : vec3(0.032, 0.035, 0.068);
        col += vec3(0.88, 0.48, 0.14) * exp(-length(pix - lantern2) / 16.0) * 0.45;
    }

    // --- 3-TIER ILLUMINATED JAPANESE PAGODA ---
    vec2 pd = pix - pagodaBase;
    if (abs(pd.x) <= 26.0 && pd.y >= 0.0 && pd.y <= 78.0) {
        // Stone foundation base
        if (pd.y < 5.0 && abs(pd.x) <= 17.0) col = vec3(0.14, 0.14, 0.22);
        for (int t = 0; t < 3; ++t) {
            float ft = float(t);
            float baseY = 5.0 + ft * 18.5;
            float w = 13.0 - ft * 2.4;
            float rw = w + 7.5;
            // Warm glowing paper shoji screen wall + dark timber pillars
            if (pd.y >= baseY && pd.y < baseY + 11.5 && abs(pd.x) <= w) {
                bool pillar = (abs(abs(pd.x) - w) < 1.2 || abs(pd.x) < 0.8);
                bool window = (pd.y >= baseY + 2.5 && pd.y <= baseY + 8.5 && abs(pd.x) < w - 2.0);
                if (pillar) col = vec3(0.48, 0.11, 0.14);
                else if (window) col = vec3(1.22, 0.84, 0.38) * lampFlick;
                else col = vec3(0.18, 0.10, 0.14);
            }
            // Swept upturned pagoda eaves roof!
            float roofY = pd.y - (baseY + 11.0);
            if (roofY >= 0.0 && roofY <= 7.8) {
                float eaveW = mix(rw, w - 1.2, roofY / 7.8);
                float upturn = pow(max(0.0, (abs(pd.x) - w) / 7.5), 2.0) * 2.2;
                if (abs(pd.x) <= eaveW && roofY >= upturn * 0.35) {
                    col = (pd.x < 0.0) ? vec3(0.16, 0.18, 0.30) : vec3(0.065, 0.075, 0.145);
                    if (roofY > 6.5) col = vec3(0.32, 0.34, 0.50);
                }
            }
        }
        // Golden rooftop spire (sōrin)
        if (abs(pd.x) < 0.8 && pd.y >= 60.0 && pd.y <= 76.0) col = vec3(0.96, 0.78, 0.34);
        if (length(pd - vec2(0.0, 76.0)) < 1.2) col = vec3(1.22, 1.02, 0.52);
    }

    // --- ICONIC VERMILION TORII GATE STANDING IN THE SHALLOW POND ---
    vec2 td = pix - toriiBase;
    if (abs(td.x) <= 22.0 && td.y >= -2.0 && td.y <= 34.0) {
        bool postL = (abs(td.x + 10.5) <= 1.8 && td.y <= 26.0);
        bool postR = (abs(td.x - 10.5) <= 1.8 && td.y <= 26.0);
        bool nuki  = (abs(td.x) <= 15.5 && td.y >= 20.5 && td.y <= 23.0);
        float kasagiCurve = pow(abs(td.x) / 18.0, 2.0) * 2.6;
        bool kasagi = (abs(td.x) <= 19.0 && td.y >= 26.0 + kasagiCurve && td.y <= 29.2 + kasagiCurve);
        bool plaque = (abs(td.x) <= 2.2 && td.y >= 23.0 && td.y <= 26.5);
        if (postL || postR || nuki) {
            col = (td.x < 0.0 || (postR && td.x < 10.5)) ? vec3(0.84, 0.16, 0.20) : vec3(0.52, 0.09, 0.13);
            if (td.y < 3.0) col *= 0.45; // waterline contact AO
        }
        if (kasagi) col = (td.y > 27.8 + kasagiCurve) ? vec3(0.10, 0.09, 0.16) : vec3(0.76, 0.14, 0.18);
        if (plaque) col = vec3(0.12, 0.10, 0.16);
    }

    // --- STONE GARDEN LANTERNS (TŌRŌ) WITH WARM FLICKERING GLOW ---
    for (int li = 0; li < 2; ++li) {
        vec2 lp = (li == 0) ? lantern1 : lantern2;
        vec2 ld = pix - lp;
        if (abs(ld.x) <= 1.2 && ld.y >= -6.0 && ld.y <= -1.0) col = vec3(0.24, 0.24, 0.34);
        if (abs(ld.x) <= 2.2 && abs(ld.y + 1.0) < 0.7) col = vec3(0.32, 0.32, 0.44);
        if (abs(ld.x) <= 1.4 && ld.y >= -0.4 && ld.y <= 1.8) col = vec3(1.38, 1.02, 0.42) * lampFlick;
        if (ld.y > 1.8 && ld.y <= 3.6 && abs(ld.x) <= (3.2 - (ld.y - 1.8) * 1.4)) col = vec3(0.28, 0.28, 0.40);
    }

    // --- EASTER EGG: TINY WHITE-AND-RED KITSUNE FOX SITTING ON THE LEFT BANK! ---
    vec2 foxBase = floor(vec2(grid.x * 0.27 + mx * 4.0, waterY + 9.0));
    vec2 fd = pix - foxBase;
    if (abs(fd.x) <= 4.5 && fd.y >= 0.0 && fd.y <= 6.5) {
        bool fBody = (abs(fd.x) <= 1.4 && fd.y >= 0.0 && fd.y <= 3.0);
        bool fHead = (abs(fd.x - 0.3) <= 1.2 && fd.y >= 2.8 && fd.y <= 4.6);
        bool fEars = (abs(fd.y - 5.2) < 0.7 && (abs(fd.x + 0.5) < 0.55 || abs(fd.x - 1.0) < 0.55));
        float tSway = sin(iTime * 2.5) * 0.6;
        bool fTail = (fd.x >= -3.6 && fd.x <= -1.2 && fd.y >= 0.5 && fd.y <= 3.5 && abs(fd.y - (2.0 + tSway)) < 1.1);
        if (fBody || fHead || fEars || fTail) {
            col = (fTail && fd.x < -2.6) ? vec3(0.95, 0.42, 0.28) : vec3(0.98, 0.94, 0.90);
            if (abs(fd.x - 1.0) < 0.5 && abs(fd.y - 3.8) < 0.5) col = vec3(0.92, 0.22, 0.24);
        }
    }

    // =========================================================================
    // 4) FRAMING CHERRY BLOSSOM (SAKURA) TREES & DRIFTING PINK PETALS!
    // =========================================================================
    // Framing gnarled sakura trunks with reaching branches supporting lush connected canopies!
    float trL = grid.x * 0.08 + sin(pix.y * 0.05) * 5.0;
    if (pix.y >= waterY + 6.0 && pix.y < grid.y * 0.64 && abs(pix.x - trL) < mix(5.5, 2.5, (pix.y - waterY) / 90.0)) {
        col = (pix.x < trL) ? vec3(0.24, 0.14, 0.18) : vec3(0.11, 0.07, 0.11);
    }
    // Left arching branch reaching upward-right toward upper canopy
    if (pix.x > grid.x * 0.08 && pix.x < grid.x * 0.18) {
        float bt = (pix.x - grid.x * 0.08) / (grid.x * 0.10);
        float by = grid.y * (0.58 + bt * 0.16);
        if (abs(pix.y - by) < mix(2.6, 1.0, bt)) col = vec3(0.18, 0.11, 0.15);
    }
    float trR = grid.x * 0.92 - sin(pix.y * 0.045 + 1.0) * 6.0;
    if (pix.y >= waterY + 12.0 && pix.y < grid.y * 0.68 && abs(pix.x - trR) < mix(6.0, 2.8, (pix.y - waterY) / 95.0)) {
        col = (pix.x < trR) ? vec3(0.24, 0.14, 0.18) : vec3(0.11, 0.07, 0.11);
    }
    // Right arching branch reaching upward-left toward upper canopy
    if (pix.x > grid.x * 0.77 && pix.x < grid.x * 0.92) {
        float bt = (grid.x * 0.92 - pix.x) / (grid.x * 0.15);
        float by = grid.y * (0.60 + bt * 0.19);
        if (abs(pix.y - by) < mix(2.8, 1.1, bt)) col = vec3(0.18, 0.11, 0.15);
    }
    // Swaying lush connected pink sakura canopies framing left and right (moon stays clear!)
    float sw = sin(iTime * 0.9) * 1.4;
    float sL = max(blossomCanopy(pix, vec2(grid.x * 0.09 + sw, grid.y * 0.64), vec2(44.0, 26.0), 1.3),
                   blossomCanopy(pix, vec2(grid.x * 0.16 + sw, grid.y * 0.73), vec2(32.0, 20.0), 4.7));
    float sR = max(blossomCanopy(pix, vec2(grid.x * 0.88 - sw, grid.y * 0.68), vec2(48.0, 28.0), 7.2),
                   blossomCanopy(pix, vec2(grid.x * 0.78 - sw, grid.y * 0.78), vec2(34.0, 20.0), 9.4));
    float sakura = max(sL, sR);
    if (sakura > 0.12) {
        float leaf = vnoise(pix * 0.34);
        vec3 pCol = (leaf > 0.62 && pix.y > grid.y * 0.68) ? vec3(1.00, 0.78, 0.88)
                  : (sakura > 0.52 ? vec3(0.68, 0.26, 0.44) : vec3(0.92, 0.54, 0.70));
        // Subtle moonlight highlight near top-left & warm lantern bounce below
        pCol += vec3(0.22, 0.20, 0.32) * exp(-length(pix - moonPos) / 85.0) * 0.55;
        if (sakura > 0.20 || stipple2(pix) < (sakura - 0.12) * 12.0) col = pCol;
    }

    // --- 26 Gently drifting pink sakura blossom petals falling diagonally in the night breeze! ---
    // Plus a delicate curved crimson arched drum bridge on the right leading up to the pagoda bank!
    vec2 brC = floor(vec2(grid.x * 0.46 + mx * 4.0, waterY + 2.0));
    vec2 bdr = pix - brC;
    if (abs(bdr.x) <= 20.0 && bdr.y >= -1.0 && bdr.y <= 14.0) {
        float arch = 7.5 - (bdr.x * bdr.x) / 56.0;
        if (bdr.y >= arch - 1.4 && bdr.y <= arch + 0.8) col = vec3(0.78, 0.18, 0.22); // arched deck
        if (bdr.y >= arch + 0.8 && bdr.y <= arch + 3.6 && (mod(bdr.x + 20.0, 6.0) < 1.2 || abs(bdr.y - (arch + 3.4)) < 0.6)) {
            col = vec3(0.92, 0.22, 0.24); // vermilion railing
        }
    }

    // Two cozy floating paper sky-lanterns rising softly above Mount Fuji!
    for (int sl = 0; sl < 2; ++sl) {
        float fsl = float(sl);
        float lp = fract(iTime * (0.015 + fsl * 0.004) + fsl * 0.48 + 0.25);
        vec2 lanP = floor(vec2(grid.x * (0.48 + fsl * 0.09) + sin(iTime * 0.6 + fsl * 2.0) * 4.0, waterY + 36.0 + lp * 78.0));
        float ld = length(pix - lanP);
        if (ld < 1.2) col = vec3(1.28, 0.84, 0.38);
        else if (ld < 6.5) col += vec3(1.00, 0.54, 0.18) * exp(-ld / 2.6) * 0.26 * sin(lp * PI);
    }

    for (int pt = 0; pt < 26; ++pt) {
        float fpt = float(pt);
        vec2 sd = hash22(vec2(fpt * 9.1, fpt * 17.7));
        float py = mod(sd.y * grid.y - iTime * (8.0 + sd.x * 5.0), grid.y);
        float px = mod(sd.x * grid.x + iTime * (6.0 + sd.y * 4.0) + sin(iTime * 1.8 + fpt * 2.1) * 8.0, grid.x);
        if (length(pix - floor(vec2(px, py))) < 0.75) {
            col = sd.x > 0.5 ? vec3(1.02, 0.76, 0.88) : vec3(0.94, 0.56, 0.74);
        }
    }

    // Balanced warm lantern & pagoda halos
    col += vec3(1.08, 0.62, 0.18) * exp(-length(pix - lantern1) / 8.5) * 0.38 * lampFlick;
    col += vec3(1.08, 0.62, 0.18) * exp(-length(pix - lantern2) / 8.5) * 0.34 * lampFlick;
    col += vec3(1.00, 0.56, 0.18) * exp(-length(pix - (pagodaBase + vec2(0.0, 26.0))) / 28.0) * 0.22 * lampFlick;

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
