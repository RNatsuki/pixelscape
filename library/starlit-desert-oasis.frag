// Oasis en el Desierto bajo Noche Estrellada — Arabian Nights Pixel-Art Diorama
// Sculpted moonlit sand dunes with 3D-shaded distant pyramids, animated camel caravan trekking
// across a distant ridge, mirrored oasis lagoon reflecting stars, moon & firelight, swaying date palms,
// glowing Bedouin tents, crackling campfire with sparks & GI, traveler silhouette, desert reeds,
// drifting clouds & a tiny flying magic carpet trailing golden stardust as an easter egg!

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

// Graceful puffy high-altitude desert night clouds
float desertCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 32.0 || p.y < -7.0 || p.y > 14.0) return 0.0;
    float baseCut = smoothstep(-5.0, -2.0, p.y);
    if (baseCut <= 0.01) return 0.0;
    float d = 1e5;
    d = min(d, length((p - vec2(-16.0, -1.0)) * vec2(0.80, 1.25)) - 6.2);
    d = min(d, length((p - vec2( -6.0,  2.8)) * vec2(0.86, 1.12)) - 8.5);
    d = min(d, length((p - vec2(  5.0,  3.5)) * vec2(0.84, 1.10)) - 9.2);
    d = min(d, length((p - vec2( 16.0, -0.5)) * vec2(0.80, 1.25)) - 6.4);
    d = min(d, length((p - vec2(  0.0, -1.0)) * vec2(0.42, 1.40)) - 6.8);
    d += (vnoise(p * 0.34 + center * 0.05) - 0.5) * 1.5;
    return clamp(-d / 5.2, 0.0, 1.0) * baseCut;
}

// Sculpted wind-swept Sahara dune curve (smooth asymmetric windward/leeward ridges!)
float duneCurve(float x, float freq, float phase, float amp) {
    float s = sin(x * freq + phase);
    float s2 = sin(x * freq * 1.85 + phase * 1.7) * 0.35;
    // Slight triangular sharpening along dune crests
    return (0.5 + 0.5 * (s * 0.72 + s2) - 0.14 * abs(cos(x * freq + phase))) * amp;
}

// Date Palm tree hit test (returns 1 = trunk, 2 = fronds, 3 = date clusters, 0 = none)
int sampleDatePalm(vec2 pix, vec2 base, float height, float bend, float time, out float localX) {
    localX = 0.0;
    vec2 d = pix - base;
    if (d.y < -2.0 || d.y > height + 20.0 || abs(d.x) > 34.0) return 0;
    float sway = sin(time * 0.95 + base.x * 0.08) * 1.6;
    if (d.y >= 0.0 && d.y <= height) {
        float t = d.y / height;
        float tx = bend * t * t + sway * t * t;
        float tw = mix(2.4, 1.1, t);
        if (abs(d.x - tx) <= tw) {
            localX = (d.x - tx) / max(0.5, tw);
            return 1;
        }
    }
    vec2 crown = vec2(bend + sway, height);
    vec2 cd = d - crown;
    if (length(cd - vec2(-2.2, -2.6)) < 1.8 || length(cd - vec2(2.2, -2.4)) < 1.7) {
        localX = cd.x * 0.3;
        return 3; // hanging pixel date clusters!
    }
    if (length(cd) < 2.6) {
        localX = cd.x * 0.3;
        return 2;
    }
    float angles[8] = float[8](-2.95, -2.35, -1.75, -1.05, -0.35, 0.30, 0.95, 1.60);
    float lens[8]   = float[8](22.0,  25.0,  23.0,  24.0,  26.0, 24.0, 22.0, 19.0);
    for (int i = 0; i < 8; ++i) {
        float a = angles[i] + sin(time * 1.15 + float(i) * 1.2 + base.x * 0.05) * 0.045;
        vec2 dir = normalize(vec2(cos(a), sin(a) * 0.68 + 0.42));
        float al = dot(cd, dir);
        if (al > 0.0 && al < lens[i]) {
            float ft = al / lens[i];
            vec2 pt = dir * al + vec2(0.0, -ft * ft * 10.5);
            vec2 pv = cd - pt;
            float leafTooth = 2.3 + sin(al * 1.4) * 0.9;
            if (length(pv) < mix(1.9, 0.65, ft) + (pv.y < 0.0 ? leafTooth * (1.0 - ft * 0.45) : 0.0)) {
                localX = clamp(cd.x / 18.0, -1.0, 1.0);
                return 2;
            }
        }
    }
    return 0;
}

// Crisp tiny pixel silhouette of a walking desert camel (for the distant caravan!)
bool hitCamel(vec2 p, float phase) {
    if (abs(p.x) > 5.5 || p.y < 0.0 || p.y > 7.5) return false;
    float legStep = sin(phase) * 1.0;
    // Hump + torso
    bool body = (abs(p.x) <= 2.6 && p.y >= 2.6 && p.y <= 4.6);
    bool hump = (length(vec2((p.x - 0.3) * 0.8, (p.y - 4.8) * 1.1)) < 1.7);
    // Curved neck & head facing left
    bool neck = (p.x >= -4.6 && p.x <= -2.2 && p.y >= 3.2 && p.y <= 6.2 && abs((p.y - 3.6) + (p.x + 2.4) * 1.1) < 1.1);
    bool head = (p.x >= -5.2 && p.x <= -3.6 && p.y >= 5.2 && p.y <= 6.5);
    // 4 slender walking legs
    bool l1 = (p.y < 2.8 && abs(p.x + 1.8 - legStep * 0.5) < 0.55);
    bool l2 = (p.y < 2.8 && abs(p.x + 0.8 + legStep * 0.5) < 0.55);
    bool l3 = (p.y < 2.8 && abs(p.x - 1.2 + legStep * 0.5) < 0.55);
    bool l4 = (p.y < 2.8 && abs(p.x - 2.1 - legStep * 0.5) < 0.55);
    return body || hump || neck || head || l1 || l2 || l3 || l4;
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

    // Key Desert Light Sources
    vec2 moonPos = floor(vec2(grid.x * 0.22 - mx * 3.0, grid.y * 0.80 - mouse.y * 2.0));
    float moonR = 16.0;

    // Oasis Lagoon bounds (snuggled in the center-foreground sandy basin!)
    float waterTopY = floor(grid.y * 0.225);
    float waterBotY = floor(grid.y * 0.065);
    float waterMidY = (waterTopY + waterBotY) * 0.5;
    float waterCenterX = floor(grid.x * 0.45 + mx * 4.0);

    // Nomad Campfire & Lanterns!
    vec2 firePos = floor(vec2(grid.x * 0.64 + mx * 5.0, waterTopY - 3.0));
    float fireFlick = 0.86 + 0.14 * sin(iTime * 6.8 + sin(iTime * 2.9));
    vec2 tent1Door = floor(vec2(grid.x * 0.74 + mx * 5.0, waterTopY + 1.0));
    vec2 tent2Door = floor(vec2(grid.x * 0.86 + mx * 5.0, waterTopY + 5.0));
    vec2 leftLampPos = floor(vec2(grid.x * 0.25 + mx * 5.0, waterTopY + 8.0));

    // =========================================================================
    // 1) ENCHANTED DESERT STARLIT SKY, MILKY WAY, MOON, CLOUDS & MAGIC CARPET!
    // =========================================================================
    vec3 skyTop = vec3(0.015, 0.024, 0.082);
    vec3 skyMid = vec3(0.048, 0.068, 0.185);
    vec3 skyHor = vec3(0.155, 0.148, 0.315);
    vec3 skyRaw = mix(skyHor, skyMid, smoothstep(0.28, 0.62, uv.y));
    skyRaw = mix(skyRaw, skyTop, smoothstep(0.58, 0.96, uv.y));

    // Subtle diagonal Arabian-night Milky Way dust glow!
    float mwDiag = (uv.x - 0.56) * 0.75 + (uv.y - 0.72) * 0.66;
    float mwBand = exp(-mwDiag * mwDiag * 22.0) * smoothstep(0.35, 0.80, uv.y);
    float mwTex = fbm3(uv * vec2(5.2, 6.2) + vec2(3.1, -1.7));
    skyRaw += mix(vec3(0.055, 0.072, 0.175), vec3(0.145, 0.095, 0.205), mwTex) * mwBand * mwTex * 1.10;

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Drifting high-altitude desert clouds
    float wrapW = grid.x + 140.0;
    vec2 cl1 = vec2(mod(grid.x * 0.18 + iTime * 2.1, wrapW) - 70.0, grid.y * 0.75);
    vec2 cl2 = vec2(mod(grid.x * 0.56 + iTime * 1.6, wrapW) - 70.0, grid.y * 0.83);
    vec2 cl3 = vec2(mod(grid.x * 0.85 + iTime * 2.4, wrapW) - 70.0, grid.y * 0.69);
    float clHere = max(desertCloud(pix, cl1, 1.25), max(desertCloud(pix, cl2, 1.10), desertCloud(pix, cl3, 1.05)));

    // Dense twinkling desert stars + sparse 4-point "+" hero stars!
    float md = length(pix - moonPos);
    float hs = hash12(pix + vec2(29.3, 13.7));
    float sThresh = 0.986 - mwBand * 0.010;
    if (uv.y > 0.30 && hs > sThresh && clHere < 0.08 && md > moonR + 3.0) {
        float n = (hs - sThresh) / (1.0 - sThresh);
        float tw = 0.65 + 0.35 * sin(iTime * (0.55 + n) + hs * 90.0);
        vec3 sCol = n > 0.72 ? vec3(1.02, 0.96, 0.82) : vec3(0.84, 0.92, 1.04);
        col = max(col, sCol * (0.45 + 0.55 * n) * tw);
    }
    const float scell = 32.0;
    vec2 scid = floor(pix / scell);
    vec2 sloc = pix - scid * scell;
    float shc = hash12(scid + vec2(47.1, 23.3));
    if (uv.y > 0.42 && shc > 0.80 && clHere < 0.08 && md > moonR + 10.0) {
        vec2 srnd = hash22(scid + vec2(9.1, 31.7));
        vec2 scenter = floor(vec2(5.0) + srnd * (scell - 10.0));
        vec2 sd2 = abs(sloc - scenter);
        float spulse = 0.68 + 0.32 * sin(iTime * (0.65 + srnd.x * 0.6) + srnd.y * 28.0);
        vec3 sc = srnd.y < 0.5 ? vec3(1.00, 0.92, 0.68) : vec3(0.76, 0.90, 1.04);
        if (sd2.x < 0.5 && sd2.y < 0.5) col = max(col, vec3(1.08, 1.06, 0.98));
        else if ((sd2.x < 0.5 && sd2.y < 1.5) || (sd2.y < 0.5 && sd2.x < 1.5)) col = max(col, sc * 0.76 * spulse);
    }

    // Two staggered desert shooting stars!
    for (int sIdx = 0; sIdx < 2; ++sIdx) {
        float fsi = float(sIdx);
        float per = (sIdx == 0) ? 16.0 : 27.0;
        float scyc = floor((iTime + 5.0 + fsi * 11.0) / per);
        float st = fract((iTime + 5.0 + fsi * 11.0) / per);
        if (st < 0.08 && clHere < 0.08) {
            float sp = st / 0.08;
            vec2 ss = vec2(grid.x * (0.38 + hash11(scyc * 7.3 + fsi) * 0.45), grid.y * (0.86 + hash11(scyc * 3.1 + fsi) * 0.10));
            vec2 sdir = normalize(vec2(sIdx == 0 ? 1.0 : -1.0, -0.42));
            vec2 sh = floor(ss + sdir * sp * 60.0);
            vec2 sr = pix - sh;
            float sa = dot(sr, -sdir);
            if (sa >= 0.0 && sa < 12.0 && abs(dot(sr, vec2(sdir.y, -sdir.x))) < 0.65) {
                col = max(col, mix(vec3(1.00, 0.86, 0.48), vec3(1.08, 1.06, 0.96), 1.0 - sa / 12.0) * (1.0 - sa / 12.0) * sin(sp * PI));
            }
        }
    }

    // Luminous Arabian Crescent Moon with subtle craters & corona!
    col += vec3(0.32, 0.42, 0.72) * exp(-md / 28.0) * 0.42
         + vec3(0.16, 0.22, 0.45) * exp(-md / 68.0) * 0.22;
    if (md <= moonR && length((pix - moonPos) - vec2(6.5, 3.2)) >= moonR * 0.82) {
        vec2 mrel = (pix - moonPos) / moonR;
        float cr = fbm3(mrel * 3.5 + vec2(3.1, 2.2));
        col = cr > 0.54 ? vec3(0.92, 0.86, 0.66) : vec3(1.12, 1.06, 0.84);
        if (length((pix - moonPos) - vec2(6.5, 3.2)) < moonR * 0.90) col *= 0.86;
    }

    // Crisp pixelated clouds drifting across the sky (can pass softly over the crescent moon!)
    if (clHere > 0.06) {
        vec2 toMoon = normalize(moonPos - pix);
        float clToward = max(desertCloud(pix + toMoon * 3.5, cl1, 1.25),
                         max(desertCloud(pix + toMoon * 3.5, cl2, 1.10), desertCloud(pix + toMoon * 3.5, cl3, 1.05)));
        float mRim = clamp((clHere - clToward) * 2.8, 0.0, 1.0) * exp(-md / 95.0);
        vec3 cCol = clHere > 0.56 ? vec3(0.032, 0.042, 0.105)
                  : clHere > 0.24 ? vec3(0.068, 0.085, 0.188)
                                  : vec3(0.145, 0.165, 0.305);
        if (mRim > 0.18) cCol = mix(cCol, vec3(0.92, 0.88, 0.74), clamp(mRim * 0.88, 0.0, 0.85));
        if (clHere > 0.14) {
            float op = (md <= moonR + 1.0) ? clamp(0.40 + clHere * 0.52, 0.0, 0.88) : 0.96;
            col = mix(col, cCol, op);
        } else if (stipple2(pix) < (clHere - 0.06) * 12.0) col = mix(col, cCol, 0.75);
    }

    // EASTER EGG: Flying Arabian Magic Carpet gliding across the moonlit sky trailing golden stardust!
    float mcCyc = fract((iTime + 11.5) / 32.0);
    if (mcCyc < 0.42) {
        float mcp = mcCyc / 0.42;
        vec2 mcPos = floor(vec2(grid.x * (0.06 + mcp * 0.88), grid.y * (0.71 + sin(mcp * PI * 3.0) * 0.035)));
        vec2 mcd = pix - mcPos;
        // Sparkling golden stardust trail drifting behind the flying carpet!
        if (mcd.x < -4.0 && mcd.x > -34.0 && abs(mcd.y - sin(mcd.x * 0.35 + iTime * 2.0) * 1.4) < 2.2) {
            float sh = hash12(vec2(floor(pix.x - iTime * 6.0), pix.y));
            if (sh > 0.78) {
                col = max(col, vec3(1.18, 0.94, 0.44) * (1.0 - (-mcd.x - 4.0) / 30.0));
            }
        }
        // Wavy crimson-and-gold woven carpet with tiny fluttering corner tassels!
        float rugWave = sin(mcd.x * 0.65 - iTime * 5.0) * 0.75;
        if (abs(mcd.x) <= 5.2 && abs(mcd.y - rugWave) <= 0.95) {
            bool goldTrim = (abs(mcd.x) > 3.8 || abs(mcd.y - rugWave) > 0.55);
            col = goldTrim ? vec3(1.18, 0.88, 0.34) : vec3(0.76, 0.16, 0.24);
        }
        if (abs(abs(mcd.x) - 5.8) < 0.6 && abs(mcd.y - (rugWave - 0.8)) < 0.6) col = vec3(1.22, 0.96, 0.42);
    }

    // =========================================================================
    // 2) DISTANT 3D-SHADED PYRAMIDS, SCULPTED SAND DUNES & CAMEL CARAVAN!
    // =========================================================================
    // 3 Iconic Great Pyramids firmly grounded behind the far-right dune ridge!
    float pyrBaseY = grid.y * 0.355;
    float pCenters[3] = float[3](grid.x * 0.68, grid.x * 0.78, grid.x * 0.87);
    float pHeights[3] = float[3](24.0, 38.0, 20.0);
    for (int pi = 0; pi < 3; ++pi) {
        float px = pix.x - (pCenters[pi] + mx * 1.5);
        float py = pix.y - pyrBaseY;
        float ph = pHeights[pi];
        float pw = ph * 1.18;
        if (py >= -10.0 && py <= ph && abs(px) <= pw * (1.0 - max(0.0, py) / ph)) {
            float ridgeX = ph * 0.22 * (1.0 - max(0.0, py) / ph);
            bool litFace = (px < ridgeX);
            float stoneBand = 0.92 + 0.14 * sin(py * 1.2);
            vec3 pCol = litFace ? vec3(0.24, 0.24, 0.42) * stoneBand : vec3(0.068, 0.068, 0.165);
            if (abs(px - ridgeX) < 0.9) pCol = vec3(0.36, 0.36, 0.56);
            col = pCol;
        }
    }

    // Dune Layer 1 (far sweeping moonlit Sahara dunes with smooth curved slip-face shading!)
    float d1Y = grid.y * 0.36 + duneCurve(uv.x + mx * 0.005, 5.2, 0.7, grid.y * 0.095);
    if (pix.y < d1Y) {
        // Sample dune slope shifted diagonally with depth so slip-face shadows curve organically!
        float diagU1 = uv.x - (d1Y - pix.y) * 0.0018;
        float d1Slope = duneCurve(diagU1 + 0.010 + mx * 0.005, 5.2, 0.7, grid.y * 0.095)
                      - duneCurve(diagU1 - 0.010 + mx * 0.005, 5.2, 0.7, grid.y * 0.095);
        float shade1 = smoothstep(-0.9, 0.9, d1Slope);
        float ao1 = mix(0.55, 1.0, smoothstep(d1Y - 18.0, d1Y, pix.y));
        bool crest1 = (pix.y > d1Y - 1.3);
        col = mix(vec3(0.088, 0.088, 0.205), vec3(0.195, 0.195, 0.365), shade1) * ao1;
        if (crest1) col = vec3(0.34, 0.35, 0.56);
    }

    // --- ANIMATED NOMAD CAMEL CARAVAN TREKKING ALONG DUNE LAYER 2! ---
    float d2Y = grid.y * 0.295 + duneCurve(uv.x + mx * 0.010, 4.4, 2.5, grid.y * 0.085);
    float carLeadX = mod(grid.x * 0.58 - iTime * 2.8, grid.x + 90.0) - 45.0;
    for (int ci = 0; ci < 4; ++ci) {
        float cx = floor(carLeadX + float(ci) * 14.5);
        float cu = clamp(cx / grid.x, 0.0, 1.0);
        float cy = floor(grid.y * 0.295 + duneCurve(cu + mx * 0.010, 4.4, 2.5, grid.y * 0.085)) - 0.5;
        vec2 cRel = pix - vec2(cx, cy);
        if (hitCamel(cRel, iTime * 3.0 + float(ci) * 1.4)) {
            col = (cRel.x < -1.0 && cRel.y > 3.5) ? vec3(0.18, 0.18, 0.34) : vec3(0.032, 0.032, 0.082);
        }
    }
    // Caravan guide leading in front with a tiny warm golden hand-lantern!
    float guideX = floor(carLeadX - 9.0);
    float guideY = floor(grid.y * 0.295 + duneCurve(clamp(guideX / grid.x, 0.0, 1.0) + mx * 0.010, 4.4, 2.5, grid.y * 0.085)) - 0.5;
    vec2 gd = pix - vec2(guideX, guideY);
    if (abs(gd.x) <= 0.9 && gd.y >= 0.0 && gd.y <= 4.2) col = vec3(0.035, 0.032, 0.075);
    vec2 guideLamp = vec2(guideX - 1.5, guideY + 2.6);
    if (length(pix - guideLamp) < 0.9) col = vec3(1.32, 0.96, 0.42);
    col += vec3(1.00, 0.62, 0.18) * exp(-length(pix - guideLamp) / 5.5) * 0.26;

    // Dune Layer 2 (mid-distant moonlit dunes with smooth diagonal Sahara shading!)
    if (pix.y < d2Y) {
        float diagU2 = uv.x - (d2Y - pix.y) * 0.0020;
        float d2Slope = duneCurve(diagU2 + 0.010 + mx * 0.010, 4.4, 2.5, grid.y * 0.085)
                      - duneCurve(diagU2 - 0.010 + mx * 0.010, 4.4, 2.5, grid.y * 0.085);
        float shade2 = smoothstep(-0.85, 0.85, d2Slope);
        float ao2 = mix(0.48, 1.0, smoothstep(d2Y - 16.0, d2Y, pix.y));
        bool crest2 = (pix.y > d2Y - 1.3);
        col = mix(vec3(0.064, 0.062, 0.152), vec3(0.152, 0.146, 0.288), shade2) * ao2;
        if (crest2) col = vec3(0.28, 0.29, 0.48);
    }

    // =========================================================================
    // 3) OASIS BASIN SANDY SHORES & MIRRORED CRYSTAL LAGOON WITH REFLECTIONS!
    // =========================================================================
    float d3Y = grid.y * 0.215 + duneCurve(uv.x + mx * 0.016, 3.6, 4.9, grid.y * 0.052)
              - exp(-pow((uv.x - 0.45) * 3.8, 2.0)) * grid.y * 0.035; // dips gracefully around the oasis lagoon!
    // Elliptical oasis lagoon basin shape
    vec2 lagRel = vec2((pix.x - waterCenterX) / (grid.x * 0.27), (pix.y - waterMidY) / ((waterTopY - waterBotY) * 0.56));
    float lagR = length(lagRel);
    bool inLagoon = (lagR < 1.0 + sin(atan(lagRel.y, lagRel.x) * 5.0) * 0.06);

    if (pix.y < d3Y) {
        if (inLagoon) {
            // --- MIRRORED DESERT OASIS LAGOON WITH HORIZONTAL PIXEL RIPPLES! ---
            float depth = clamp((waterTopY - pix.y) / max(1.0, waterTopY - waterBotY), 0.0, 1.0);
            vec3 waterCol = mix(vec3(0.038, 0.062, 0.155), vec3(0.016, 0.028, 0.088), depth);

            // Crisp calm horizontal pixel ripples!
            float ripWave = sin(pix.y * 1.45 - iTime * 1.2 + vnoise(vec2(pix.x * 0.08, pix.y * 0.6)) * 3.5);
            float ripShift = (vnoise(vec2(pix.y * 0.5, iTime * 0.6)) - 0.5) * 6.0;
            float ripGlint = smoothstep(0.30, 0.85, ripWave);
            waterCol += vec3(0.035, 0.065, 0.125) * ripGlint * 0.45;

            // Starry reflections sparkling in the dark oasis water!
            float shR = hash12(vec2(floor(pix.x + ripShift * 0.2), floor(pix.y * 0.6)));
            if (shR > 0.990) waterCol += vec3(0.68, 0.78, 1.00) * (0.45 + 0.55 * sin(iTime * 1.6 + shR * 80.0)) * 0.42;

            // Silver crescent moon reflection shimmering across the left-center lagoon!
            float mReflX = abs(pix.x - (moonPos.x + grid.x * 0.10) + ripShift * 0.6);
            float mEnv = exp(-pow(mReflX / (8.5 + depth * 12.0), 2.0));
            waterCol += vec3(0.82, 0.88, 0.96) * mEnv * (0.20 + 0.75 * ripGlint) * 0.62;

            // Warm fiery reflection of the nomad campfire & tent doorway dancing on the right lagoon!
            float fReflX = abs(pix.x - (firePos.x - 16.0) + ripShift * 0.65);
            float fEnv = exp(-pow(fReflX / (14.0 + depth * 16.0), 2.0));
            waterCol += vec3(1.12, 0.58, 0.14) * fEnv * (0.28 + 0.78 * ripGlint) * 0.78 * fireFlick;

            // Warm golden reflection of the left hanging oasis lantern!
            float lReflX = abs(pix.x - (leftLampPos.x + 12.0) + ripShift * 0.45);
            waterCol += vec3(1.05, 0.66, 0.20) * exp(-pow(lReflX / 9.0, 2.0)) * (0.30 + 0.70 * ripGlint) * 0.52;

            // Wet-sand shoreline contact AO darkening the very rim of the lagoon!
            float shoreAO = smoothstep(1.06, 0.82, lagR);
            waterCol *= mix(0.42, 1.0, shoreAO);
            col = waterCol;
        } else {
            // Warm moonlit desert sand basin with wind-ripple texture & GI pools from camp + lantern!
            float sandRipple = 0.90 + 0.20 * sin(pix.y * 0.9 + sin(pix.x * 0.06) * 2.5);
            float shoreWet = smoothstep(1.22, 1.00, lagR);
            float fgAO = mix(0.42, 1.0, smoothstep(0.0, d3Y, pix.y));
            vec3 sandCol = mix(vec3(0.105, 0.095, 0.195), vec3(0.048, 0.044, 0.105), shoreWet * 0.65) * sandRipple * fgAO;
            if (pix.y > d3Y - 1.5) sandCol = vec3(0.24, 0.24, 0.40); // moonlit sand rim
            // Rich warm campfire GI bathing the sandy shore & dune bank around the nomad camp!
            sandCol += vec3(1.12, 0.54, 0.14) * exp(-length((pix - firePos) * vec2(0.75, 1.35)) / 32.0) * 0.78 * fireFlick;
            sandCol += vec3(0.95, 0.56, 0.16) * exp(-length((pix - tent1Door) * vec2(0.85, 1.35)) / 18.0) * 0.42;
            sandCol += vec3(1.00, 0.62, 0.18) * exp(-length((pix - leftLampPos) * vec2(0.85, 1.35)) / 22.0) * 0.48;
            col = sandCol;
        }
    }

    // Organic clustered Oasis Reed Tufts nestled gently at the left & right lagoon banks!
    if (abs(lagR - 1.01) < 0.065 && pix.y > waterBotY + 5.0 && pix.y < waterTopY - 2.0) {
        float tuft = vnoise(vec2(pix.x * 0.18, 3.3));
        if (tuft > 0.62 && hash11(floor(pix.x + sin(iTime * 1.4 + pix.x * 0.25) * 0.4)) > 0.48) {
            col = vec3(0.045, 0.095, 0.105) + vec3(0.65, 0.34, 0.08) * exp(-length(pix - firePos) / 28.0) * 0.55;
        }
    }

    // =========================================================================
    // 4) COZY BEDOUIN TENTS, CRACKLING CAMPFIRE, TRAVELER, CAMEL & DATE PALMS!
    // =========================================================================
    // --- BEDOUIN NOMAD TENT 2 (smaller companion tent on far right) ---
    vec2 t2 = pix - tent2Door;
    if (abs(t2.x) <= 13.0 && t2.y >= 0.0 && t2.y <= 14.0) {
        float tentW = 12.0 * (1.0 - pow(clamp(t2.y / 11.5, 0.0, 1.0), 0.72));
        if (abs(t2.x) <= tentW && t2.y <= 11.5) {
            bool stripe = mod(floor(t2.x * 0.5), 2.0) < 0.5;
            vec3 fabric = stripe ? vec3(0.32, 0.12, 0.20) : vec3(0.18, 0.14, 0.28);
            fabric += vec3(0.75, 0.38, 0.10) * exp(-length(pix - firePos) / 36.0) * (t2.x < 0.0 ? 0.65 : 0.20);
            if (abs(t2.x) <= 2.2 && t2.y <= 4.8) fabric = vec3(1.22, 0.84, 0.34) * fireFlick; // glowing tent doorway!
            col = fabric;
        }
        // Tiny fluttering pennant at tent peak
        if (t2.x >= 0.0 && t2.x <= 4.0 && abs(t2.y - (12.2 + sin(iTime * 4.0 + t2.x) * 0.4)) < 0.6) col = vec3(0.92, 0.32, 0.26);
    }

    // --- HERO BEDOUIN NOMAD TENT 1 (ornate woven stripes, glowing interior & firelight GI!) ---
    vec2 t1 = pix - tent1Door;
    if (abs(t1.x) <= 19.0 && t1.y >= 0.0 && t1.y <= 19.0) {
        float tentW = 17.0 * (1.0 - pow(clamp(t1.y / 15.5, 0.0, 1.0), 0.74));
        if (abs(t1.x) <= tentW && t1.y <= 15.5) {
            float tentAO = (t1.y < 1.4) ? 0.52 : 1.0;
            bool stripe = mod(floor(t1.x * 0.45), 2.0) < 0.5;
            vec3 fabric = (stripe ? vec3(0.46, 0.14, 0.20) : vec3(0.24, 0.18, 0.34)) * tentAO;
            // Blazing warm campfire light illuminating the left fire-facing slope of the tent!
            float fireSide = smoothstep(8.0, -14.0, t1.x);
            fabric += vec3(0.95, 0.48, 0.14) * fireSide * exp(-length(pix - firePos) / 28.0) * 0.85 * fireFlick;
            // Cool moonlight accent on upper ridge
            if (t1.x < -tentW + 1.6) fabric += vec3(0.22, 0.26, 0.44);
            // Warm glowing arched Bedouin tent entrance!
            if (abs(t1.x + 1.0) <= 3.0 && t1.y <= 6.2 && (t1.y < 4.0 || length(vec2(t1.x + 1.0, t1.y - 4.0)) < 3.0)) {
                fabric = mix(vec3(1.12, 0.66, 0.22), vec3(1.42, 1.12, 0.52), smoothstep(6.0, 1.0, t1.y)) * fireFlick;
            }
            col = fabric;
        }
        if (t1.x >= 0.0 && t1.x <= 5.0 && abs(t1.y - (16.2 + sin(iTime * 4.2 + t1.x) * 0.5)) < 0.65) col = vec3(1.04, 0.78, 0.28);
    }

    // --- SEATED DESERT TRAVELER, RESTING CAMEL & CRACKLING CAMPFIRE WITH RISING SPARKS! ---
    // Seated traveler silhouette warming by the left side of the campfire!
    vec2 trv = pix - (firePos + vec2(-6.5, 0.0));
    if (abs(trv.x) <= 2.2 && trv.y >= 0.0 && trv.y <= 6.0) {
        bool cloak = (trv.y <= 4.0 && abs(trv.x) <= (2.1 - trv.y * 0.22));
        bool turban = (trv.y > 4.0 && trv.y <= 5.8 && abs(trv.x) <= 1.2);
        if (cloak || turban) {
            col = vec3(0.06, 0.05, 0.11) + vec3(0.95, 0.48, 0.12) * (trv.x > 0.2 ? 0.85 : 0.20) * fireFlick;
        }
    }
    // Resting camel silhouette tucked peacefully near the right tent!
    vec2 rcam = pix - (tent1Door + vec2(17.0, 1.0));
    if (abs(rcam.x) <= 5.0 && rcam.y >= 0.0 && rcam.y <= 5.5) {
        bool rBody = (abs(rcam.x) <= 3.6 && rcam.y <= 2.6);
        bool rHump = (length(rcam - vec2(0.5, 2.8)) < 1.9);
        bool rNeck = (rcam.x >= -4.8 && rcam.x <= -2.5 && rcam.y >= 1.8 && rcam.y <= 5.0);
        if (rBody || rHump || rNeck) {
            col = vec3(0.05, 0.04, 0.09) + vec3(0.45, 0.22, 0.08) * (rcam.x < -1.0 ? 0.7 : 0.2);
        }
    }
    // Crackling Nomad Campfire (logs + animated 3-color pixel flame + 5 rising amber sparks!)
    vec2 fpd = pix - firePos;
    if (abs(fpd.x) <= 3.2 && fpd.y >= -0.8 && fpd.y <= 0.8) col = vec3(0.18, 0.09, 0.06); // charred firewood logs
    float flameSway = sin(iTime * 9.0 + fpd.y * 0.9) * 0.65;
    if (fpd.y >= 0.0 && fpd.y <= 5.2 && abs(fpd.x - flameSway * (fpd.y / 5.2)) <= (2.4 - fpd.y * 0.42)) {
        col = fpd.y < 1.8 ? vec3(1.55, 1.40, 0.72)
            : fpd.y < 3.4 ? vec3(1.38, 0.78, 0.18)
                          : vec3(1.12, 0.34, 0.08);
    }
    for (int sk = 0; sk < 5; ++sk) {
        float fsk = float(sk);
        float sp = fract(iTime * (0.28 + fsk * 0.07) + fsk * 0.23);
        vec2 sPos = floor(firePos + vec2(sin(sp * 7.0 + fsk * 2.1) * 3.5, 4.0 + sp * 20.0));
        if (length(pix - sPos) < 0.7) col = max(col, vec3(1.32, 0.76, 0.22) * (1.0 - sp));
    }

    // Hanging Warm Brass Lantern on curved wooden post on the left oasis shore!
    vec2 lpost = leftLampPos + vec2(-2.2, -9.0);
    if (abs(pix.x - lpost.x) < 0.7 && pix.y >= lpost.y && pix.y <= lpost.y + 11.0) col = vec3(0.08, 0.06, 0.10);
    if (pix.y >= lpost.y + 10.2 && pix.y <= lpost.y + 11.2 && pix.x >= lpost.x && pix.x <= lpost.x + 2.8) col = vec3(0.09, 0.07, 0.11);
    if (length(pix - leftLampPos) < 1.4) col = vec3(1.42, 1.12, 0.48) * fireFlick;

    // --- 5 LUSH SWAYING OASIS DATE PALMS (LIT BY MOONLIGHT LEFT & CAMPFIRE GI RIGHT!) ---
    vec2 palmBases[5] = vec2[5](
        floor(vec2(grid.x * 0.14 + mx * 5.0, waterTopY + 3.0)),
        floor(vec2(grid.x * 0.21 + mx * 5.0, waterTopY + 1.0)),
        floor(vec2(grid.x * 0.30 + mx * 5.0, waterTopY + 4.0)),
        floor(vec2(grid.x * 0.56 + mx * 5.0, waterTopY + 2.0)),
        floor(vec2(grid.x * 0.82 + mx * 5.0, waterTopY + 5.0))
    );
    float palmH[5] = float[5](36.0, 44.0, 30.0, 42.0, 38.0);
    float palmB[5] = float[5]( 8.5, 11.0,  6.5, -9.5, -8.0);
    for (int pi = 0; pi < 5; ++pi) {
        float lx;
        int hit = sampleDatePalm(pix, palmBases[pi], palmH[pi], palmB[pi], iTime, lx);
        if (hit > 0) {
            float fDist = length(pix - firePos);
            float lDist = length(pix - leftLampPos);
            float fireBounce = exp(-fDist / 38.0) * fireFlick;
            float lampBounce = exp(-lDist / 24.0);
            vec3 pCol;
            if (hit == 1) {
                // Ringed date palm trunk
                float barkRing = 0.86 + 0.24 * sin(pix.y * 1.4);
                pCol = vec3(0.065, 0.048, 0.088) * barkRing;
                if (lx < -0.35) pCol += vec3(0.14, 0.18, 0.34); // cool moonlight left edge!
            } else if (hit == 3) {
                pCol = vec3(0.24, 0.12, 0.09); // warm date clusters
            } else {
                pCol = vec3(0.028, 0.065, 0.085);
                if (lx < -0.20) pCol += vec3(0.14, 0.24, 0.38); // cool moonlight rim on left fronds!
            }
            // Warm golden campfire & lantern GI lighting nearby palm trunks & fronds!
            pCol += vec3(0.95, 0.48, 0.12) * fireBounce * 0.72;
            pCol += vec3(0.88, 0.54, 0.16) * lampBounce * 0.48;
            col = pCol;
        }
    }

    // =========================================================================
    // 5) GOLDEN DESERT FIREFLIES & BALANCED POST-GEOMETRY WARM LIGHT HALOS!
    // =========================================================================
    for (int ff = 0; ff < 10; ++ff) {
        float fff = float(ff);
        vec2 sd = hash22(vec2(fff * 7.7, fff * 19.3));
        vec2 fPos = floor(vec2(grid.x * (0.20 + sd.x * 0.55) + sin(iTime * 0.7 + fff * 2.1) * 7.0,
                               waterBotY + 6.0 + sd.y * 36.0 + cos(iTime * 0.9 + fff * 1.7) * 4.0));
        float ffd = length(pix - fPos);
        float glow = 0.45 + 0.55 * sin(iTime * 1.8 + fff * 3.7);
        if (ffd < 0.8) col = max(col, vec3(1.32, 1.18, 0.58) * glow);
        else if (ffd < 4.5) col += vec3(1.00, 0.72, 0.22) * exp(-ffd / 2.2) * 0.24 * glow;
    }

    // Balanced warm atmospheric halos around campfire, tent doorway & left oasis lantern
    col += vec3(1.15, 0.60, 0.16) * exp(-length(pix - (firePos + vec2(0.0, 2.0))) / 12.0) * 0.42 * fireFlick;
    col += vec3(0.90, 0.42, 0.10) * exp(-length(pix - (firePos + vec2(0.0, 2.0))) / 28.0) * 0.18 * fireFlick;
    col += vec3(1.00, 0.64, 0.18) * exp(-length(pix - leftLampPos) / 8.5) * 0.34 * fireFlick;
    col += vec3(0.95, 0.56, 0.16) * exp(-length(pix - (tent1Door + vec2(-1.0, 3.0))) / 10.0) * 0.24 * fireFlick;

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
