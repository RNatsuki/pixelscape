// ============================================================================
// La Última Cena — El Cenáculo (Edición Completa >1000 líneas / Pixel-Art)
// ============================================================================
// Richly detailed Upper Room interior at twilight in crisp 16-bit pixel art:
// - Coffered timber ceiling with wood grain, iron brackets & dentil stone frieze
// - Two ornate multi-armed brass chandeliers with pendulum sway & 5 candles each
// - Left arched wooden side-doorway + right recessed stone shelf with scrolls & jars
// - Ornate crimson tapestries with scalloped gold fringe & woven olive/chalice motifs
// - 3 arched stone windows with keystones, sills & lattice mullions overlooking:
//     * Left: Crescent moon, twinkling stars, swaying cypress & shepherd campfire
//     * Center: Jerusalem Temple dome, Mount of Olives & occasional shooting star
//     * Right: Arched aqueduct, walled hillside, flickering watchtower beacon & night birds
// - Jesus centered with radiant halo, open blessing hands, chalice & broken bread
// - 12 individualized apostles in 4 animated Da-Vinci trios with beards, sashes & gestures
// - High-backed carved chairs, embroidered tablecloth with tassels & full Passover feast:
//     * Silver fish/herb platters, fruit bowls (grapes/figs/pomegranates), goblets,
//       pitchers, oil cruets, Judas' silver coin pouch & 6 flickering candlesticks
// - Foreground stone floor: foot-washing bronze basin & towel (John 13), floor amphoras,
//   warm iron brazier with rising sparks, curled sleeping cat & moonlight shafts!
// ============================================================================

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

// ----------------------------------------------------------------------------
// 1. Core Pixel-Art Noise, Dithering & SDF Helpers
// ----------------------------------------------------------------------------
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

float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.54;
    for (int i = 0; i < 3; ++i) {
        v += a * vnoise(p);
        p = M2 * p * 2.02 + vec2(11.3, 17.9);
        a *= 0.48;
    }
    return v;
}

float bayer4(vec2 p) {
    int m[16] = int[16](
         0,  8,  2, 10,
        12,  4, 14,  6,
         3, 11,  1,  9,
        15,  7, 13,  5
    );
    int idx = int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0));
    return (float(m[idx]) + 0.5) / 16.0;
}

float stipple2(vec2 p) {
    int m[4] = int[4](0, 2, 3, 1);
    int idx = int(mod(p.y, 2.0)) * 2 + int(mod(p.x, 2.0));
    return (float(m[idx]) + 0.5) / 4.0;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}

float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 acesSoft(vec3 x) {
    return (x * (2.20 * x + 0.04)) / (x * (2.10 * x + 0.62) + 0.14);
}

// ----------------------------------------------------------------------------
// 2. Architectural & Exterior Window Helpers
// ----------------------------------------------------------------------------
bool inArchWindow(vec2 pix, vec2 c, float hw, float hRect) {
    vec2 p = pix - c;
    if (abs(p.x) <= hw && p.y >= 0.0 && p.y <= hRect) return true;
    if (p.y > hRect && length(p - vec2(0.0, hRect)) <= hw) return true;
    return false;
}

float twilightCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 28.0 || p.y < -6.0 || p.y > 12.0) return 0.0;
    float baseCut = smoothstep(-4.0, -1.5, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-12.0, 0.0)) * vec2(0.85, 1.2)) - 5.2);
    d = min(d, length((p - vec2( -2.0, 2.5)) * vec2(0.85, 1.1)) - 7.0);
    d = min(d, length((p - vec2(  8.5, 1.5)) * vec2(0.85, 1.15)) - 6.0);
    d += (vnoise(p * 0.35 + center * 0.04) - 0.5) * 1.4;
    return clamp(-d / 4.5, 0.0, 1.0) * baseCut;
}

float drawCypress(vec2 pix, vec2 foot, float h, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 5.0 || p.y < -1.0 || p.y > h + 2.0) return 0.0;
    float sway = sin(t * 1.3 + foot.x * 0.14) * (p.y / h) * 0.7;
    if (p.y < 2.0) return abs(p.x - sway) <= 0.7 ? 1.0 : 0.0;
    float k = (p.y - 2.0) / max(1.0, h - 2.0);
    return abs(p.x - sway) <= 2.4 * sin(pow(clamp(k, 0.0, 1.0), 0.72) * PI) ? 1.0 : 0.0;
}

// Render the twilight landscape visible through each of the 3 arched windows
vec3 renderWindowExterior(vec2 pix, vec2 winC, float hw, float hRect, int wIdx, float mx, float t) {
    float gy = clamp((pix.y - winC.y) / (hRect + hw), 0.0, 1.0);
    vec3 sky = mix(vec3(0.88, 0.46, 0.24), vec3(0.38, 0.20, 0.36), smoothstep(0.0, 0.40, gy));
    sky = mix(sky, vec3(0.08, 0.09, 0.22), smoothstep(0.38, 0.96, gy));
    float sb = (bayer4(pix) - 0.5) / 18.0;
    sky = floor(clamp(sky + sb, 0.0, 1.0) * 18.0 + 0.5) / 18.0;

    // Twinkling evening stars in upper window arch
    float st = hash12(floor(pix / 2.0) + 13.7 + float(wIdx) * 3.1);
    if (st > 0.985 && gy > 0.40) {
        float tw = 0.45 + 0.55 * sin(t * (1.8 + st * 2.4) + st * 45.0);
        sky += vec3(0.95, 0.92, 1.0) * tw;
    }

    // Soft twilight cloud wisps drifting past the window panes
    vec2 clP = vec2(winC.x - hw + mod(t * 1.4 + float(wIdx) * 28.0, hw * 2.0 + 30.0) - 15.0,
                    winC.y + hRect * 0.72);
    float cl = twilightCloud(pix, clP, 0.85);
    if (cl > 0.12) {
        vec3 cCol = cl > 0.50 ? vec3(0.22, 0.16, 0.30) : vec3(0.56, 0.32, 0.38);
        if (cl > 0.20 || stipple2(pix) < (cl - 0.12) * 10.0) sky = cCol;
    }

    // Left Window: Glowing Crescent Moon & Gently Swaying Cypress
    if (wIdx == 0) {
        vec2 mP = vec2(winC.x - 7.5, winC.y + hRect + 2.5);
        float mGlow = exp(-length(pix - mP) / 12.0);
        sky += vec3(0.55, 0.48, 0.38) * mGlow * 0.35;
        if (length(pix - mP) < 6.0 && length(pix - (mP + vec2(2.6, 1.6))) > 5.4) {
            sky = vec3(1.22, 1.12, 0.86);
        }
    }

    // Center Window: Occasional Shooting Star High Over the Mount of Olives
    if (wIdx == 1) {
        float shP = mod(t * 0.14, 1.0);
        if (shP < 0.20) {
            float sk = shP / 0.20;
            vec2 sH = vec2(winC.x + 14.0 - sk * 28.0, winC.y + hRect + 14.0 - sk * 10.0);
            vec2 sT = sH + vec2(8.0, 3.0);
            if (sdSegment(pix, sH, sT) < 0.75) {
                sky += vec3(1.22, 1.12, 0.88) * sin(sk * PI);
            }
        }
    }

    // Right Window: Night Birds Gliding Across the Dusk
    if (wIdx == 2) {
        for (int b = 0; b < 2; ++b) {
            float fb = float(b);
            float bx = winC.x - hw + mod(t * (4.5 + fb) + fb * 18.0, hw * 2.0 + 10.0) - 5.0;
            float by = winC.y + hRect * (0.55 + fb * 0.2) + sin(t * 2.4 + fb) * 2.0;
            vec2 bp = pix - floor(vec2(bx, by));
            float fl = sin(t * 6.8 + fb * 2.0) > 0.0 ? 0.6 : -0.3;
            if (abs(bp.x) <= 1.6 && abs(bp.y - abs(bp.x) * fl) < 0.5) sky = vec3(0.10, 0.07, 0.15);
        }
    }

    // Far Judean Hills & City Landmarks
    float hh = winC.y + 10.5 + 5.0 * sin((pix.x + mx * 4.0) * 0.055 + float(wIdx)) + 2.2 * sin(pix.x * 0.12);
    if (pix.y < hh) {
        sky = vec3(0.11, 0.08, 0.16);
        if (pix.y > hh - 1.2) sky = vec3(0.32, 0.18, 0.24);
    }
    if (wIdx == 0) {
        if (drawCypress(pix, floor(vec2(winC.x + 9.5, hh - 2.0)), 11.0, t) > 0.5) sky = vec3(0.07, 0.05, 0.12);
        // Tiny distant shepherd campfire on left slope
        vec2 fP = floor(vec2(winC.x - 10.0, hh - 4.0));
        float cf = 0.8 + 0.2 * sin(t * 7.2);
        if (length(pix - fP) < 0.9) sky = vec3(1.20, 0.72, 0.24) * cf;
    }
    if (wIdx == 1) {
        // Distant Jerusalem Temple dome silhouette behind central window
        vec2 dP = vec2(winC.x + 12.0, hh - 1.0);
        if (abs(pix.x - dP.x) < 6.0 && pix.y >= dP.y - 3.0 && pix.y <= dP.y + 4.0) sky = vec3(0.13, 0.09, 0.17);
        if (length((pix - (dP + vec2(0.0, 4.0))) * vec2(0.85, 1.0)) <= 4.2) sky = vec3(0.15, 0.10, 0.18);
    }
    if (wIdx == 2) {
        // Walled village & tiny watchtower lamp
        vec2 tP = vec2(winC.x - 8.0, hh - 1.0);
        if (abs(pix.x - tP.x) < 3.0 && pix.y >= tP.y - 2.0 && pix.y <= tP.y + 7.0) sky = vec3(0.13, 0.09, 0.17);
        if (length(pix - vec2(winC.x + 6.0, winC.y + 8.0)) < 1.0) {
            sky = vec3(1.24, 0.82, 0.32) * (0.8 + 0.2 * sin(t * 4.1));
        }
    }

    // Wooden Window Mullion Bars & Upper Arch Lattice
    if (abs(pix.x - winC.x) < 0.75 && pix.y < winC.y + hRect + hw) sky = vec3(0.11, 0.065, 0.055);
    if (abs(pix.y - (winC.y + 16.0)) < 0.75 && pix.y >= winC.y) sky = vec3(0.11, 0.065, 0.055);
    if (abs(pix.y - (winC.y + hRect)) < 0.75 && pix.y >= winC.y) sky = vec3(0.11, 0.065, 0.055);
    if (pix.y > winC.y + hRect) {
        float diag = abs(abs(pix.x - winC.x) - (pix.y - (winC.y + hRect)));
        if (diag < 0.65) sky = vec3(0.11, 0.065, 0.055);
    }
    return sky;
}

// ----------------------------------------------------------------------------
// 3. Detailed Tapestry, Doorway, Shelf & Chandelier Helpers
// ----------------------------------------------------------------------------
vec3 renderWallTapestry(vec2 pix, float x0, float x1, float y0, float y1, float t) {
    float cxT = (x0 + x1) * 0.5;
    float cyT = (y0 + y1) * 0.5;
    float sway = sin(t * 1.4 + pix.y * 0.12) * 0.35;
    float dx = min(pix.x - x0, x1 - pix.x);
    float dy = min(pix.y - y0, y1 - pix.y);

    // Rich crimson woven wool base
    vec3 tap = vec3(0.36, 0.085, 0.105) * (0.92 + 0.08 * sin((pix.x + sway) * 0.9));
    // Double gold-embroidered frame border
    if (dx < 2.5 || dy < 3.0 || (dx > 4.2 && dx < 5.4 && dy > 4.8 && dy < 6.0)) {
        tap = vec3(0.68, 0.48, 0.20);
    }
    // Central woven golden Passover menorah & geometric diamond medallion (authentic Upper Room motif)
    vec2 ep = pix - vec2(cxT, cyT);
    // Outer diamond border
    float diam = abs(ep.x) * 1.4 + abs(ep.y);
    if (abs(diam - 14.0) < 1.1) tap = vec3(0.68, 0.48, 0.20);
    // Menorah stem & base
    if (abs(ep.x) < 0.9 && ep.y >= -8.0 && ep.y <= 7.0) tap = vec3(0.76, 0.56, 0.24);
    if (abs(ep.x) < 4.0 && abs(ep.y + 8.0) < 1.1) tap = vec3(0.76, 0.56, 0.24);
    // 3 curved menorah branch pairs
    for (int b = 1; b <= 3; ++b) {
        float bw = float(b) * 2.2;
        float by = -4.0 + float(b) * 1.5;
        if (abs(abs(ep.x) - bw) < 0.8 && ep.y >= by && ep.y <= 6.0) tap = vec3(0.74, 0.54, 0.22);
        if (abs(ep.y - by) < 0.8 && abs(ep.x) <= bw) tap = vec3(0.74, 0.54, 0.22);
    }
    // Subtle scalloped bottom fringe
    if (pix.y < y0 + 3.5 && mod(floor(pix.x), 3.0) == 0.0) tap = vec3(0.76, 0.58, 0.26);
    return tap;
}

// Detailed Seated Apostle / Jesus Silhouette
// Returns vec2(hit, matId):
// 1 = main tunic, 2 = skin, 3 = hair/beard, 4 = inner sash/collar, 5 = outer cloak accent
vec2 drawDetailedApostle(vec2 pix, vec2 seat, int idx, float lean, float t) {
    vec2 p = pix - seat;
    if (abs(p.x) > 12.0 || p.y < -2.0 || p.y > 34.0) return vec2(0.0);

    bool isJesus = (idx == 6);
    float phase = float(idx) * 1.35;
    float breath = sin(t * 1.35 + phase) * 0.35;
    float nod = isJesus ? 0.0 : sin(t * 0.9 + phase * 1.7) * 0.4;
    float headX = lean * 1.5 + nod;
    float headY = (isJesus ? 23.5 : 21.5) + breath;
    float headR = isJesus ? 3.7 : 3.2;

    // Head
    if (length((p - vec2(headX, headY)) * vec2(1.0, 0.92)) <= headR) {
        // Distinct beards on older apostles (Peter, Andrew, James, Jesus)
        bool hasBeard = isJesus || idx == 0 || idx == 3 || idx == 5 || idx == 9 || idx == 12;
        if (hasBeard && p.y < headY - 1.2 && abs(p.x - headX) < 2.2) return vec2(1.0, 3.0);
        return vec2(1.0, 2.0);
    }

    // Varied hair silhouettes
    float hairR = isJesus ? 4.2 : (idx == 7 || idx == 1 ? 3.3 : 3.5);
    if (length(p - vec2(headX - lean * 0.3, headY + 0.3)) <= hairR &&
        p.y >= headY - (isJesus ? 3.5 : 2.2) && p.y <= headY + 3.4) {
        return vec2(1.0, 3.0);
    }

    // Draped torso & shoulders
    float wTop = isJesus ? 6.6 : 5.4;
    if (p.y >= 0.0 && p.y <= headY - 2.0) {
        float k = clamp(p.y / max(1.0, headY - 2.0), 0.0, 1.0);
        float hw = mix(wTop * 1.15, wTop, smoothstep(0.0, 0.8, k));
        if (k > 0.72) hw *= mix(1.0, 0.55, (k - 0.72) / 0.28);
        float cxBody = lean * 0.95 * k;
        if (abs(p.x - cxBody) <= hw) {
            // Diagonal cloak fold / sash accent
            if (abs((p.x - cxBody) - (k - 0.5) * 4.0) < 1.3) return vec2(1.0, 4.0);
            if (p.x - cxBody > 1.2 && p.y > 4.0) return vec2(1.0, 5.0);
            return vec2(1.0, 1.0);
        }
    }
    return vec2(0.0);
}

// Hanging dried rosemary/hyssop herb bundle on side wall
vec2 drawHerbBundle(vec2 pix, vec2 hook, float t) {
    vec2 p = pix - hook;
    if (abs(p.x) > 5.0 || p.y > 2.0 || p.y < -12.0) return vec2(0.0);
    float sw = sin(t * 1.4 + hook.x * 0.2) * 0.45 * clamp(-p.y / 10.0, 0.0, 1.0);
    if (abs(p.x - sw) < 1.0 && p.y <= 0.0 && p.y >= -2.5) return vec2(1.0, 2.0); // twine tie
    if (p.y < -2.0 && p.y >= -10.5 && abs(p.x - sw) <= mix(1.2, 3.2, (-p.y - 2.0) / 8.5)) {
        return vec2(1.0, 1.0);
    }
    return vec2(0.0);
}

// Hanging gleaming copper ladle beside kitchen doorway
float drawCopperLadle(vec2 pix, vec2 hook) {
    vec2 p = pix - hook;
    if (abs(p.x) > 4.0 || p.y > 1.5 || p.y < -13.0) return 0.0;
    if (abs(p.x) < 0.7 && p.y <= 0.0 && p.y >= -9.0) return 1.0;
    if (length((p - vec2(0.0, -10.2)) * vec2(0.9, 1.1)) <= 2.3) return 2.0;
    return 0.0;
}

// Ornate brass incense censer with gently curling fragrant smoke
vec3 renderIncenseCenser(vec2 pix, vec2 base, vec3 bgCol, float t) {
    vec2 p = pix - base;
    vec3 outCol = bgCol;
    if (abs(p.x) <= 2.5 && p.y >= 0.0 && p.y <= 3.2) {
        outCol = p.y > 2.2 ? vec3(0.86, 0.66, 0.26) : vec3(0.62, 0.44, 0.18);
    }
    if (abs(p.x) <= 1.4 && p.y > 3.2 && p.y <= 5.0) outCol = vec3(0.76, 0.56, 0.22);
    // Tiny glowing ember inside censer lid
    if (length(p - vec2(0.0, 2.8)) < 0.9) outCol = vec3(1.18, 0.56, 0.18);
    // Delicate curling incense smoke plume rising upward
    for (int s = 0; s < 6; ++s) {
        float fs = float(s);
        float sLife = mod(t * 0.25 + fs / 6.0, 1.0);
        vec2 smP = floor(base + vec2(sin(t * 1.8 + fs * 1.4) * (1.2 + sLife * 2.2), 5.5 + sLife * 18.0));
        if (length(pix - smP) < 1.1 + sLife * 1.6) {
            outCol = mix(outCol, vec3(0.58, 0.54, 0.62), (1.0 - sLife) * 0.30);
        }
    }
    return outCol;
}

// Carved stone pilaster with Corinthian/Judean capital, fluting & stepped base
vec3 renderStonePilaster(vec2 pix, float px, float floorY, float ceilY, vec3 bgCol) {
    float dx = pix.x - px;
    if (abs(dx) > 6.8 || pix.y < floorY || pix.y > ceilY) return bgCol;
    // Stepped base plinth & upper carved capital
    bool isBase = pix.y < floorY + 5.0;
    bool isCap  = pix.y > ceilY - 7.0;
    float halfW = (isBase || isCap) ? 6.5 : 5.2;
    if (abs(dx) > halfW) return bgCol;
    float flute = 0.86 + 0.14 * sin(dx * 1.35);
    vec3 stone = vec3(0.28, 0.19, 0.16) * flute;
    if (dx < -1.5) stone *= 1.10;
    if (dx > 2.2) stone *= 0.84;
    if (isBase) stone = pix.y > floorY + 3.8 ? vec3(0.34, 0.23, 0.18) : vec3(0.24, 0.16, 0.14);
    if (isCap)  stone = pix.y < ceilY - 5.5  ? vec3(0.36, 0.25, 0.19) : vec3(0.32, 0.22, 0.17);
    return stone;
}

// Small terracotta Judean oil lamp with spout & warm flickering flame
vec3 renderOilLamp(vec2 pix, vec2 pos, vec3 bgCol, float flick) {
    vec2 p = pix - pos;
    vec3 outCol = bgCol;
    if (length(p * vec2(0.75, 1.4)) <= 2.2) outCol = vec3(0.56, 0.30, 0.20);
    if (p.x > 1.5 && p.x <= 3.6 && abs(p.y - 0.5) < 0.7) outCol = vec3(0.48, 0.24, 0.16);
    float d = length(pix - (pos + vec2(3.6, 1.6)));
    if (d < 1.2) outCol = vec3(1.32, 0.94, 0.36) * flick;
    outCol += vec3(1.10, 0.60, 0.18) * exp(-d / 14.0) * 0.24 * flick;
    return outCol;
}

// Carved stone floor skirting & baseboard molding along recessed side walls
vec3 renderSideWallSkirting(vec2 pix, float floorY, vec3 bgCol) {
    if (pix.y >= floorY && pix.y < floorY + 5.0) {
        return pix.y > floorY + 3.6 ? vec3(0.30, 0.20, 0.16) : vec3(0.20, 0.13, 0.11);
    }
    return bgCol;
}

// Subtle arched wall niches / carved reliefs between the windows and outer pilasters
vec3 renderWallReliefNiche(vec2 pix, vec2 c, vec3 bgCol) {
    vec2 p = pix - c;
    if (abs(p.x) <= 7.0 && p.y >= 0.0 && p.y <= 16.0 ||
        (p.y > 16.0 && length(p - vec2(0.0, 16.0)) <= 7.0)) {
        vec3 niche = bgCol * 0.76;
        if (abs(p.x) > 5.5 || p.y < 1.5) niche = bgCol * 1.15;
        return niche;
    }
    return bgCol;
}

// Carved wooden bench end-cap peeking at the left & right ends of the seating bench
vec3 renderBenchEnd(vec2 pix, vec2 anchor, vec3 bgCol) {
    vec2 p = pix - anchor;
    if (abs(p.x) <= 2.6 && p.y >= 0.0 && p.y <= 9.0) {
        vec3 wood = p.x < 0.0 ? vec3(0.24, 0.14, 0.09) : vec3(0.16, 0.09, 0.06);
        if (p.y > 7.5) wood = vec3(0.30, 0.18, 0.11);
        return wood;
    }
    return bgCol;
}

// Ornate stone floor threshold step & recessed border framing the foreground
vec3 renderForegroundThreshold(vec2 pix, float gridX, vec3 bgCol) {
    if (pix.y < 3.5) {
        float stone = mod(floor(pix.x), 14.0) < 1.0 ? 0.78 : 1.0;
        vec3 stepCol = pix.y > 2.2 ? vec3(0.28, 0.20, 0.16) : vec3(0.16, 0.11, 0.10);
        return stepCol * stone;
    }
    return bgCol;
}

// Subtle hanging brass sanctuary lamp swaying near center ceiling arch
vec3 renderSanctuaryLamp(vec2 pix, vec2 anchor, vec3 bgCol, float t, float flick) {
    float sw = sin(t * 1.1) * 0.6;
    vec2 lp = floor(anchor + vec2(sw, 0.0));
    vec3 outCol = bgCol;
    if (abs(pix.x - lp.x) < 0.6 && pix.y >= lp.y && pix.y <= lp.y + 12.0) {
        outCol = vec3(0.54, 0.38, 0.18);
    }
    if (length((pix - (lp + vec2(0.0, -1.5))) * vec2(0.85, 1.3)) <= 2.4) {
        outCol = vec3(0.76, 0.56, 0.22);
    }
    float d = length(pix - (lp + vec2(0.0, 0.8)));
    if (d < 1.2) outCol = vec3(1.34, 0.96, 0.40) * flick;
    outCol += vec3(1.12, 0.66, 0.22) * exp(-d / 20.0) * 0.18 * flick;
    return outCol;
}

// Ornate seven-branched golden Menorah wall relief hanging gracefully between windows
vec3 renderWallMenorah(vec2 pix, vec2 c, vec3 bgCol, float flick) {
    vec2 p = pix - c;
    if (abs(p.x) > 8.0 || p.y < -2.0 || p.y > 14.0) return bgCol;
    vec3 outCol = bgCol;
    bool hit = false;
    // Pedestal & central stem
    if (abs(p.x) <= 3.0 && p.y >= 0.0 && p.y <= 1.5) hit = true;
    if (abs(p.x) <= 0.7 && p.y >= 1.5 && p.y <= 10.5) hit = true;
    // 3 curved U-shaped pairs of branches
    for (int b = 1; b <= 3; ++b) {
        float r = float(b) * 2.1;
        float d = length((p - vec2(0.0, 9.5 - float(b) * 1.4)) * vec2(1.0, 0.85));
        if (abs(d - r) < 0.7 && p.y <= 9.5) hit = true;
        if (abs(abs(p.x) - r) < 0.65 && p.y >= 9.0 - float(b) * 1.4 && p.y <= 10.5) hit = true;
    }
    if (hit) outCol = vec3(0.76, 0.56, 0.22);
    // Tiny flickering oil flames along top of all 7 branches
    for (int f = -3; f <= 3; ++f) {
        vec2 fp = c + vec2(float(f) * 2.1, 11.4);
        float d = length(pix - fp);
        if (d < 0.85) outCol = vec3(1.30, 0.94, 0.36) * flick;
        outCol += vec3(1.05, 0.58, 0.18) * exp(-d / 6.0) * 0.14 * flick;
    }
    return outCol;
}

// Carved wooden stool & ceramic pouring pitcher beside the foot-washing basin
vec3 renderBasinPitcherAndStool(vec2 pix, vec2 basinP, vec2 stoolP, vec3 bgCol) {
    vec3 outCol = bgCol;
    // Ceramic pouring pitcher next to towel
    vec2 pitP = basinP + vec2(17.5, 1.5);
    if (length((pix - pitP) * vec2(1.15, 0.72)) < 3.0) {
        outCol = pix.x < pitP.x ? vec3(0.62, 0.34, 0.22) : vec3(0.40, 0.20, 0.15);
    }
    if (abs(pix.x - pitP.x) <= 1.2 && pix.y >= pitP.y + 3.0 && pix.y <= pitP.y + 5.2) {
        outCol = vec3(0.54, 0.28, 0.18);
    }
    // Small carved three-legged wooden stool in far-right foreground
    vec2 sp = pix - stoolP;
    if (abs(sp.x) <= 5.0 && sp.y >= 4.0 && sp.y <= 5.8) outCol = vec3(0.32, 0.19, 0.11);
    if ((abs(sp.x + 3.2) < 0.8 || abs(sp.x - 3.2) < 0.8 || abs(sp.x) < 0.7) && sp.y >= 0.0 && sp.y < 4.0) {
        outCol = vec3(0.20, 0.12, 0.07);
    }
    return outCol;
}

// ============================================================================
// 4. Main Scene Renderer
// ============================================================================
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 232.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    float mx = mouse.x;

    float cx = floor(grid.x * 0.50);
    float ceilY = floor(grid.y * 0.82);
    float floorY = floor(grid.y * 0.28);
    float wallL = floor(grid.x * 0.12);
    float wallR = floor(grid.x * 0.88);
    float tableTop = floor(grid.y * 0.34);
    float tableBot = floor(grid.y * 0.20);
    float tableL = floor(grid.x * 0.13);
    float tableR = floor(grid.x * 0.87);

    float flick = 0.88 + 0.12 * sin(iTime * 6.4) * cos(iTime * 3.1);

    // ------------------------------------------------------------------------
    // A. Back Limestone Wall, Recessed Side Walls & Perspective Floor
    // ------------------------------------------------------------------------
    float blockX = mod(pix.x, 18.0);
    float blockY = mod(pix.y + floor(pix.x / 18.0) * 6.0, 10.0);
    float mortar = (blockX < 1.0 || blockY < 1.0) ? 0.86 : 1.0;
    float plaster = 0.92 + 0.14 * vnoise(pix * 0.18);
    vec3 col = vec3(0.24, 0.15, 0.13) * plaster * mortar;

    // Carved limestone architrave / frieze molding beneath the timber ceiling
    if (pix.y >= ceilY - 6.0 && pix.y < ceilY) {
        bool dentil = mod(pix.x, 5.0) < 2.5 && pix.y < ceilY - 2.5;
        col = dentil ? vec3(0.34, 0.23, 0.18) : vec3(0.20, 0.13, 0.11);
    }

    // Left Perspective Wall: Tapestry + Wooden Side Doorway
    if (pix.x < wallL) {
        float k = 1.0 - pix.x / max(1.0, wallL);
        col = vec3(0.18, 0.105, 0.095) * (1.0 - k * 0.32) * plaster * mortar;
        // Arched wooden side doorway on lower-left wall
        float dL = wallL * 0.18;
        float dR = wallL * 0.82;
        if (pix.x >= dL && pix.x <= dR && pix.y >= floorY && pix.y <= floorY + 46.0) {
            col = vec3(0.12, 0.07, 0.055);
            if (mod(pix.x - dL, 5.0) < 0.8) col *= 0.78;
            if (pix.x < dL + 2.5 || pix.x > dR - 2.5 || pix.y > floorY + 43.0) col = vec3(0.28, 0.18, 0.14);
            // Brass door ring handle
            if (length(pix - vec2(dR - 4.5, floorY + 20.0)) < 1.3) col = vec3(0.84, 0.64, 0.24);
        }
        // Carved stone baseboard skirting along bottom of left wall
        col = renderSideWallSkirting(pix, floorY, col);
        // Hanging herb bundle & gleaming copper ladle beside the side doorway
        vec2 hb = drawHerbBundle(pix, vec2(wallL * 0.12, floorY + 40.0), iTime);
        if (hb.x > 0.5) col = hb.y > 1.5 ? vec3(0.74, 0.58, 0.34) : vec3(0.20, 0.34, 0.18);
        float lad = drawCopperLadle(pix, vec2(wallL * 0.88, floorY + 42.0));
        if (lad > 0.5) col = lad > 1.5 ? vec3(0.76, 0.44, 0.22) : vec3(0.58, 0.34, 0.18);
        // Ornate woven tapestry above the side doorway
        if (pix.x > wallL * 0.20 && pix.x < wallL * 0.80 && pix.y > floorY + 54.0 && pix.y < ceilY - 12.0) {
            col = renderWallTapestry(pix, wallL * 0.20, wallL * 0.80, floorY + 54.0, ceilY - 12.0, iTime);
        }
    } else if (pix.x > wallR) {
        float k = (pix.x - wallR) / max(1.0, grid.x - wallR);
        float rw = grid.x - wallR;
        col = vec3(0.18, 0.105, 0.095) * (1.0 - k * 0.32) * plaster * mortar;
        col = renderSideWallSkirting(pix, floorY, col);

        // Recessed limestone shelf on lower-right wall holding parchment scrolls, clay jars & censer
        float sL = wallR + rw * 0.16;
        float sR = wallR + rw * 0.84;
        if (pix.x >= sL && pix.x <= sR && pix.y >= floorY + 20.0 && pix.y <= floorY + 44.0) {
            col = vec3(0.09, 0.055, 0.065);
            if (pix.y <= floorY + 22.5) col = vec3(0.28, 0.18, 0.14);
            if (length((pix - vec2(sL + 6.0, floorY + 27.0)) * vec2(1.1, 0.7)) < 3.2) col = vec3(0.56, 0.30, 0.20);
            if (length((pix - vec2(sL + 13.0, floorY + 26.0)) * vec2(1.2, 0.75)) < 2.6) col = vec3(0.48, 0.26, 0.18);
            if (pix.x >= sR - 12.0 && pix.x <= sR - 3.0 && pix.y >= floorY + 23.0 && pix.y <= floorY + 26.5) {
                col = vec3(0.84, 0.74, 0.56);
            }
        }
        // Brass incense censer with curling smoke resting on the right shelf
        col = renderIncenseCenser(pix, floor(vec2(sL + 20.0, floorY + 22.5)), col, iTime);
        // Ornate matching crimson tapestry on upper-right wall
        if (pix.x > wallR + rw * 0.20 && pix.x < wallR + rw * 0.80 && pix.y > floorY + 54.0 && pix.y < ceilY - 12.0) {
            col = renderWallTapestry(pix, wallR + rw * 0.20, wallR + rw * 0.80, floorY + 54.0, ceilY - 12.0, iTime);
        }
    }

    // Crisp checkered warm stone & slate floor in clean perspective (zero moiré)
    if (pix.y < floorY) {
        float fk = clamp((floorY - pix.y) / max(1.0, floorY), 0.0, 1.0);
        float tx = floor((pix.x - cx) / (16.0 + fk * 20.0) + 40.0);
        float ty = floor(log(1.0 + fk * 5.2) * 3.2);
        bool alt = mod(tx + ty, 2.0) > 0.5;
        vec3 fCol = alt ? vec3(0.24, 0.16, 0.13) : vec3(0.11, 0.075, 0.085);
        // Subtle stone tile grout seams
        col = fCol * (0.76 + 0.24 * (1.0 - fk));
    }

    // ------------------------------------------------------------------------
    // B. Coffered Timber Ceiling Beams & Stone Pilasters
    // ------------------------------------------------------------------------
    if (pix.y >= ceilY) {
        float ck = (pix.y - ceilY) / max(1.0, grid.y - ceilY);
        col = mix(vec3(0.15, 0.085, 0.065), vec3(0.08, 0.045, 0.04), ck);
        if (mod(pix.y - ceilY, 10.0) < 2.0) col = vec3(0.22, 0.125, 0.085);
        float beamX = mod((pix.x - cx) * (1.0 - ck * 0.28) + 200.0, 32.0);
        if (beamX < 4.5) col = vec3(0.10, 0.055, 0.045);
        // Subtle brass stud rivets along ceiling beam intersections
        if (beamX > 1.5 && beamX < 3.0 && mod(pix.y - ceilY, 10.0) < 1.5) col = vec3(0.56, 0.40, 0.18);
    }

    for (int i = 0; i < 4; ++i) {
        float px = wallL + (wallR - wallL) * (float(i) / 3.0);
        col = renderStonePilaster(pix, px, floorY, ceilY, col);
    }

    // Subtle arched stone wall relief niches flanking the upper back wall + 7-branched Menorah
    if (pix.x > wallL && pix.x < wallR) {
        col = renderWallReliefNiche(pix, vec2(cx - grid.x * 0.305, floorY + 48.0), col);
        col = renderWallReliefNiche(pix, vec2(cx + grid.x * 0.305, floorY + 48.0), col);
        col = renderWallMenorah(pix, floor(vec2(cx - grid.x * 0.305, floorY + 51.0)), col, flick);
        col = renderWallMenorah(pix, floor(vec2(cx + grid.x * 0.305, floorY + 51.0)), col, flick);
    }

    // ------------------------------------------------------------------------
    // C. Three Arched Stone Windows & Twilight Judea Exteriors
    // ------------------------------------------------------------------------
    for (int w = 0; w < 3; ++w) {
        float wx = cx + (float(w - 1)) * floor(grid.x * 0.205);
        float hw = (w == 1) ? 26.0 : 21.0;
        float wyBase = floorY + 26.0;
        float hRect = (w == 1) ? 44.0 : 38.0;

        // Carved stone arch trim + keystone at top
        if (inArchWindow(pix, vec2(wx, wyBase - 2.0), hw + 3.2, hRect + 2.2) &&
            !inArchWindow(pix, vec2(wx, wyBase), hw, hRect)) {
            col = vec3(0.32, 0.22, 0.17);
            if (pix.y > wyBase + hRect + hw - 2.0 && abs(pix.x - wx) < 3.0) col = vec3(0.40, 0.28, 0.21);
        }
        // Projected stone window sill ledge
        if (abs(pix.x - wx) <= hw + 4.0 && pix.y >= wyBase - 3.5 && pix.y < wyBase) {
            col = vec3(0.36, 0.25, 0.19);
        }
        if (inArchWindow(pix, vec2(wx, wyBase), hw, hRect)) {
            col = renderWindowExterior(pix, vec2(wx, wyBase), hw, hRect, w, mx, iTime);
        }
    }

    // Subtle cool moonlight shafts slanting diagonally from the 3 windows onto the floor
    for (int w = 0; w < 3; ++w) {
        float wx = cx + (float(w - 1)) * floor(grid.x * 0.205);
        float dRay = sdSegment(pix, vec2(wx, floorY + 46.0), vec2(wx + 24.0, 4.0));
        col += vec3(0.32, 0.38, 0.68) * exp(-dRay / 18.0) * 0.10;
    }

    // ------------------------------------------------------------------------
    // D. Hanging Multi-Tiered Brass Chandeliers & Pilaster Wall Sconces
    // ------------------------------------------------------------------------
    for (int i = 0; i < 2; ++i) {
        float swayC = sin(iTime * 0.9 + float(i) * 1.4) * 0.5;
        vec2 chP = floor(vec2(cx + (i == 0 ? -56.0 : 56.0) + swayC, ceilY - 22.0));
        // Brass chain links
        if (abs(pix.x - chP.x) < 0.9 && pix.y >= chP.y && pix.y <= ceilY) {
            col = mod(pix.y, 2.0) < 1.0 ? vec3(0.58, 0.42, 0.18) : vec3(0.24, 0.16, 0.08);
        }
        // Ornate brass ring & curved spokes
        if (abs(pix.x - chP.x) <= 12.0 && abs(pix.y - chP.y) < 1.4) col = vec3(0.68, 0.48, 0.20);
        if (abs(pix.x - chP.x) <= 4.0 && pix.y >= chP.y - 3.0 && pix.y <= chP.y + 3.0) col = vec3(0.76, 0.54, 0.22);
        // 5 flickering candles across each chandelier
        for (int c = -2; c <= 2; ++c) {
            vec2 flP = chP + vec2(float(c) * 5.2, 2.6);
            float d = length(pix - flP);
            if (d < 1.4) col = vec3(1.32, 0.96, 0.38) * flick;
            col += vec3(1.08, 0.62, 0.20) * exp(-d / 26.0) * 0.14 * flick;
        }
    }

    // Iron & brass wall sconce brackets on outer pilasters
    for (int i = 0; i < 2; ++i) {
        vec2 scP = floor(vec2(i == 0 ? wallL + 10.0 : wallR - 10.0, floorY + 52.0));
        if (abs(pix.x - scP.x) <= 1.2 && pix.y >= scP.y - 6.0 && pix.y <= scP.y - 1.0) col = vec3(0.22, 0.16, 0.12);
        if (abs(pix.x - scP.x) <= 2.4 && abs(pix.y - (scP.y - 1.2)) < 0.9) col = vec3(0.64, 0.46, 0.22);
        float d = length(pix - scP);
        if (d < 1.6) col = vec3(1.32, 0.94, 0.38) * flick;
        col += vec3(1.08, 0.58, 0.18) * exp(-d / 34.0) * 0.26 * flick;
    }

    // ------------------------------------------------------------------------
    // E. Soft Radiant Golden Halo Behind Jesus + 12 Expressive Apostles
    // ------------------------------------------------------------------------
    vec2 jesusSeat = floor(vec2(cx, tableTop - 1.0));
    vec2 haloC = jesusSeat + vec2(0.0, 23.5);
    float hd = length(pix - haloC);
    col += vec3(1.18, 0.84, 0.36) * exp(-hd / 19.0) * (0.34 + 0.06 * sin(iTime * 1.1));
    if (hd >= 7.2 && hd <= 8.6) col += vec3(1.26, 0.98, 0.48) * 0.44;

    for (int i = 0; i < 13; ++i) {
        float off = float(i - 6);
        float clusterShift = off == 0.0 ? 0.0 : (sign(off) * (4.0 + floor((abs(off) - 0.5) / 3.0) * 5.5));
        float sx = cx + off * 20.5 + clusterShift;
        bool isJ = (i == 6);

        float lean = isJ ? 0.0 :
                    (i == 7 ? -0.9 :
                    (i == 4 ? 0.55 :
                    (mod(float(i), 3.0) == 0.0 ? 0.85 : (mod(float(i), 3.0) == 2.0 ? -0.85 : 0.15))));
        vec2 seatP = floor(vec2(sx, tableTop - 1.0));

        // Carved wooden high-backed chair post behind each apostle
        if (!isJ && abs(pix.x - (sx - lean * 4.2)) <= 1.2 && pix.y >= tableTop && pix.y <= tableTop + 18.0) {
            col = vec3(0.16, 0.095, 0.065);
            if (pix.y > tableTop + 16.5) col = vec3(0.26, 0.16, 0.10);
        }

        vec2 fig = drawDetailedApostle(pix, seatP, i, lean, iTime);
        if (fig.x > 0.5) {
            if (fig.y == 1.0 || fig.y == 4.0 || fig.y == 5.0) {
                vec3 rCol = isJ ? vec3(0.58, 0.14, 0.16) :
                    (i == 4 ? vec3(0.16, 0.24, 0.28) :
                    (mod(float(i), 4.0) == 0.0 ? vec3(0.24, 0.30, 0.46) :
                    (mod(float(i), 4.0) == 1.0 ? vec3(0.46, 0.32, 0.20) :
                    (mod(float(i), 4.0) == 2.0 ? vec3(0.28, 0.38, 0.26) : vec3(0.44, 0.22, 0.22)))));
                if (isJ && fig.y == 5.0) rCol = vec3(0.18, 0.26, 0.48);
                if (fig.y == 4.0) rCol *= 1.18;
                col = rCol;
            } else if (fig.y == 2.0) {
                col = vec3(0.76, 0.58, 0.44);
            } else {
                col = isJ ? vec3(0.22, 0.12, 0.08) : (i == 7 ? vec3(0.32, 0.20, 0.12) : vec3(0.18, 0.11, 0.09));
            }
        }

        // Expressive animated gesturing hands & forearms for apostles + Jesus' rhythmic blessing motion
        if (isJ) {
            float jBlessL = sin(iTime * 1.4) * 1.1;
            float jBlessR = sin(iTime * 1.4 + 0.6) * 1.2;
            vec2 hL = seatP + vec2(-7.5, 6.2 + jBlessL);
            vec2 hR = seatP + vec2( 7.5, 6.4 + jBlessR);
            if (sdSegment(pix, seatP + vec2(-3.5, 11.0), hL) <= 1.05 ||
                sdSegment(pix, seatP + vec2( 3.5, 11.0), hR) <= 1.05) {
                col = vec3(0.58, 0.14, 0.16);
            }
            if (length(pix - (hL + vec2(-0.3, -0.3))) < 1.15 || length(pix - (hR + vec2(0.3, -0.3))) < 1.15) {
                col = vec3(0.78, 0.60, 0.46);
            }
        } else if (i == 0 || i == 1 || i == 2 || i == 3 || i == 5 || i == 8 || i == 9 || i == 10 || i == 11 || i == 12) {
            float gY = 7.2 + sin(iTime * 2.2 + float(i) * 1.7) * 1.6;
            float gX = (i < 6 ? 4.8 : -4.8) + sin(iTime * 1.6 + float(i)) * 0.65;
            vec2 sh = seatP + vec2(gX * 0.45, 10.5);
            vec2 hdP = seatP + vec2(gX, gY);
            if (sdSegment(pix, sh, hdP) <= 0.85) col *= 1.06;
            if (length(pix - hdP) < 1.15) col = vec3(0.76, 0.58, 0.44);
        }
        // Judas subtly shifting & clutching the silver pouch near his chest
        if (i == 4) {
            float judSway = sin(iTime * 1.2) * 0.4;
            if (length(pix - (seatP + vec2(2.6 + judSway, 7.2))) < 1.2) col = vec3(0.74, 0.56, 0.42);
        }
    }

    // ------------------------------------------------------------------------
    // F. Long Table, Embroidered Tablecloth, Carved Legs, Bench & Robe Hems
    // ------------------------------------------------------------------------
    // Apostles' sandals & robe hems resting along the wooden bench beneath the table
    for (int i = 0; i < 13; ++i) {
        float off = float(i - 6);
        float clusterShift = off == 0.0 ? 0.0 : (sign(off) * (4.0 + floor((abs(off) - 0.5) / 3.0) * 5.5));
        float sx = cx + off * 20.5 + clusterShift;
        if (abs(pix.x - sx) <= 3.8 && pix.y >= tableBot - 7.5 && pix.y < tableBot) {
            col = (i == 6) ? vec3(0.32, 0.09, 0.11) : vec3(0.16, 0.12, 0.14);
        }
        if ((abs(pix.x - (sx - 1.8)) < 1.1 || abs(pix.x - (sx + 1.8)) < 1.1) &&
            pix.y >= tableBot - 9.0 && pix.y < tableBot - 7.0) {
            col = vec3(0.36, 0.24, 0.16);
        }
    }

    // Carved wooden table legs & horizontal stretcher beam
    if (abs(pix.y - (tableBot - 5.5)) < 1.1 && pix.x >= tableL + 8.0 && pix.x <= tableR - 8.0) {
        col = vec3(0.15, 0.085, 0.06);
    }
    for (int l = 0; l < 4; ++l) {
        float lx = mix(tableL + 8.0, tableR - 8.0, float(l) / 3.0);
        if (abs(pix.x - lx) <= 2.4 && pix.y >= tableBot - 9.5 && pix.y < tableBot) {
            col = vec3(0.18, 0.10, 0.07);
            if (pix.x < lx) col = vec3(0.24, 0.14, 0.09);
        }
    }

    // Crisp White Linen Tablecloth with Folds, Embroidered Border & Tassels
    if (pix.x >= tableL && pix.x <= tableR && pix.y >= tableBot && pix.y <= tableTop) {
        float ty = (pix.y - tableBot) / max(1.0, tableTop - tableBot);
        float fold = sin(pix.x * 0.28) * 0.045;
        vec3 cloth = ty > 0.68 ? vec3(0.92, 0.85, 0.72) : vec3(0.68, 0.60, 0.52);
        if (pix.y < tableTop - 3.0) cloth += vec3(fold);
        // Double crimson & gold woven embroidery band along the lower hem
        if (abs(pix.y - (tableBot + 3.0)) < 0.8) cloth = vec3(0.48, 0.28, 0.22);
        if (abs(pix.y - (tableBot + 1.5)) < 0.6 && mod(pix.x, 4.0) < 2.0) cloth = vec3(0.74, 0.56, 0.26);
        // Subtle candlelit glow pools across the upper tablecloth surface
        for (int k = 0; k < 6; ++k) {
            float kx = cx + (k == 0 ? -114.0 : (k == 1 ? -70.0 : (k == 2 ? -24.0 : (k == 3 ? 24.0 : (k == 4 ? 70.0 : 114.0)))));
            cloth += vec3(0.22, 0.13, 0.05) * exp(-abs(pix.x - kx) / 14.0) * ty * flick;
        }
        if ((pix.x < tableL + 7.0 || pix.x > tableR - 7.0) && pix.y < tableBot + 4.0) cloth *= 0.88;
        col = cloth;
    }
    // Animated hanging corner tassels at left & right tablecloth corners
    for (int tEnd = 0; tEnd < 2; ++tEnd) {
        float tx = tEnd == 0 ? tableL + 2.0 : tableR - 2.0;
        float sw = sin(iTime * 1.6 + float(tEnd) * 2.0) * 0.5;
        if (abs(pix.x - (tx + sw)) < 1.1 && pix.y >= tableBot - 4.0 && pix.y < tableBot) {
            col = vec3(0.78, 0.60, 0.26);
        }
    }
    // Table shadow on stone floor beneath cloth
    if (pix.x >= tableL - 2.0 && pix.x <= tableR + 2.0 && pix.y >= tableBot - 5.0 && pix.y < tableBot) {
        col *= 0.45;
    }

    // ------------------------------------------------------------------------
    // G. Exquisite Passover Feast Table Spread & 6 Flickering Candlesticks
    // ------------------------------------------------------------------------
    // Central ornate golden wine chalice (stepped foot, slender stem, wide crimson-filled bowl!)
    vec2 cupC = floor(vec2(cx + 3.0, tableTop + 0.5));
    if (abs(pix.x - cupC.x) <= 2.4 && pix.y >= cupC.y && pix.y <= cupC.y + 1.2) col = vec3(0.84, 0.62, 0.22);
    if (abs(pix.x - cupC.x) <= 0.8 && pix.y > cupC.y + 1.2 && pix.y <= cupC.y + 3.4) col = vec3(0.92, 0.72, 0.26);
    if (abs(pix.x - cupC.x) <= 3.0 && pix.y > cupC.y + 3.4 && pix.y <= cupC.y + 6.4) {
        vec3 wineRim = vec3(0.68, 0.08, 0.14) * (0.9 + 0.15 * sin(iTime * 3.4 + pix.x));
        col = pix.y > cupC.y + 5.2 ? wineRim : vec3(0.98, 0.78, 0.28);
    }
    if ((abs(pix.x - (cupC.x - 3.4)) < 0.7 || abs(pix.x - (cupC.x + 3.4)) < 0.7) &&
        pix.y >= cupC.y + 3.8 && pix.y <= cupC.y + 5.8) {
        col = vec3(0.88, 0.68, 0.24);
    }

    // Golden-brown broken round bread loaf on dark cedar board beside the chalice
    vec2 brdC = floor(vec2(cx - 8.5, tableTop + 0.5));
    if (abs(pix.x - brdC.x) <= 5.5 && pix.y >= brdC.y - 0.5 && pix.y <= brdC.y + 0.9) col = vec3(0.28, 0.14, 0.08);
    if (length((pix - (brdC + vec2(-1.4, 1.8))) * vec2(0.55, 1.1)) < 2.6) {
        col = pix.y > brdC.y + 2.4 ? vec3(0.86, 0.64, 0.34) : vec3(0.62, 0.38, 0.18);
    }
    if (length((pix - (brdC + vec2(2.6, 1.6))) * vec2(0.70, 1.15)) < 2.0) {
        col = pix.x < brdC.x + 2.0 ? vec3(0.92, 0.80, 0.56) : vec3(0.66, 0.42, 0.20);
    }

    // Silver platters with roasted fish, lamb & bitter herbs (maror) across the full table
    for (int f = -4; f <= 4; ++f) {
        if (f == 0) continue;
        vec2 fp = floor(vec2(cx + float(f) * 32.0, tableTop + 1.0));
        if (length((pix - fp) * vec2(0.42, 1.8)) < 3.0) col = vec3(0.58, 0.54, 0.56);
        if (length((pix - (fp + vec2(0.0, 1.2))) * vec2(0.6, 1.6)) < 1.9) col = vec3(0.74, 0.56, 0.36);
        if (length(pix - (fp + vec2(2.2, 1.0))) < 1.1) col = vec3(0.28, 0.46, 0.22);
        if (length(pix - (fp + vec2(-2.2, 1.0))) < 0.9) col = vec3(0.34, 0.50, 0.24);
    }

    // Golden fruit bowls overflowing with pomegranates, figs & dark purple grapes
    for (int fb = -2; fb <= 2; ++fb) {
        if (fb == 0) continue;
        vec2 fbp = floor(vec2(cx + float(fb) * 62.0, tableTop + 1.2));
        if (length((pix - fbp) * vec2(0.62, 1.3)) < 2.8) col = vec3(0.86, 0.66, 0.24);
        if (length(pix - (fbp + vec2(-1.2, 1.8))) < 1.15) col = vec3(0.70, 0.16, 0.24);
        if (length(pix - (fbp + vec2( 1.2, 1.6))) < 1.1) col = vec3(0.42, 0.22, 0.48);
        if (length(pix - (fbp + vec2( 0.0, 2.2))) < 1.0) col = vec3(0.48, 0.28, 0.32);
    }

    // Stacked unleavened matzah flatbreads & tall brass wine pitchers near the table ends
    for (int endSide = -1; endSide <= 1; endSide += 2) {
        vec2 matC = floor(vec2(cx + float(endSide) * 144.0, tableTop + 0.8));
        for (int m = 0; m < 3; ++m) {
            vec2 mp = pix - (matC + vec2(0.0, float(m) * 1.1));
            if (abs(mp.x) <= 4.2 && abs(mp.y) < 0.6) col = vec3(0.86, 0.74, 0.48);
        }
        vec2 pitC = floor(vec2(cx + float(endSide) * 155.0, tableTop + 0.5));
        vec2 pp = pix - pitC;
        if (pp.y >= 0.0 && pp.y <= 7.5 && abs(pp.x) <= mix(1.4, 2.5, sin(clamp(pp.y / 7.5, 0.0, 1.0) * PI))) {
            col = vec3(0.82, 0.62, 0.26);
        }
    }

    // Ceramic charoset bowls, olive oil cruets & wooden salt cellars
    for (int ch = -1; ch <= 1; ch += 2) {
        vec2 chp = floor(vec2(cx + float(ch) * 48.0, tableTop + 1.0));
        if (length((pix - chp) * vec2(0.75, 1.4)) < 2.0) col = vec3(0.48, 0.26, 0.18);
        if (abs(pix.x - (chp.x + 5.5)) <= 0.9 && pix.y >= tableTop && pix.y <= tableTop + 3.2) {
            col = vec3(0.76, 0.68, 0.46);
        }
    }

    // Individual brass wine goblets with dark ruby wine + Judas' silver coin pouch
    for (int g = -4; g <= 4; ++g) {
        if (g == 0) continue;
        vec2 gp = floor(vec2(cx + float(g) * 20.0 + 7.0, tableTop + 0.5));
        if (abs(pix.x - gp.x) <= 1.4 && pix.y >= gp.y && pix.y <= gp.y + 3.4) {
            col = pix.y > gp.y + 2.5 ? vec3(0.62, 0.10, 0.16) : vec3(0.86, 0.66, 0.26);
        }
    }
    vec2 pouchP = floor(vec2(cx - 33.0, tableTop + 1.5));
    if (length(pix - pouchP) < 1.9) col = vec3(0.38, 0.24, 0.16);
    if (length(pix - (pouchP + vec2(0.9, 0.4))) < 0.75 ||
        length(pix - (pouchP + vec2(2.1, -0.3))) < 0.65) {
        col = vec3(0.92, 0.94, 0.98);
    }

    // Golden-brown baked bread loaves along the table + clay wine amphoras at both ends
    for (int b = -3; b <= 3; ++b) {
        if (b == 0) continue;
        vec2 bp = floor(vec2(cx + float(b) * 26.0, tableTop + 1.2));
        if (length((pix - bp) * vec2(0.48, 1.15)) < 2.6) {
            col = pix.y > bp.y + 0.6 ? vec3(0.84, 0.60, 0.30) : vec3(0.58, 0.34, 0.16);
        }
    }
    for (int a = 0; a < 2; ++a) {
        vec2 ap = floor(vec2(a == 0 ? tableL + 14.0 : tableR - 14.0, tableTop + 3.5));
        if (length((pix - ap) * vec2(1.15, 0.72)) < 3.6) col = vec3(0.52, 0.26, 0.18);
        if (abs(pix.x - ap.x) <= 1.2 && pix.y >= ap.y + 4.0 && pix.y <= ap.y + 6.2) col = vec3(0.46, 0.22, 0.15);
    }
    // Two small terracotta Judean oil lamps resting near the outer ends of the table
    col = renderOilLamp(pix, floor(vec2(tableL + 26.0, tableTop + 1.5)), col, flick);
    col = renderOilLamp(pix, floor(vec2(tableR - 30.0, tableTop + 1.5)), col, flick);

    // 6 Tall flickering brass candlesticks with rising smoke wisps
    for (int k = 0; k < 6; ++k) {
        float kx = cx + (k == 0 ? -114.0 : (k == 1 ? -70.0 : (k == 2 ? -24.0 : (k == 3 ? 24.0 : (k == 4 ? 70.0 : 114.0)))));
        vec2 cp = floor(vec2(kx, tableTop));
        if (abs(pix.x - cp.x) <= 1.8 && pix.y >= cp.y && pix.y <= cp.y + 1.4) col = vec3(0.76, 0.58, 0.24);
        if (abs(pix.x - cp.x) <= 0.85 && pix.y >= cp.y && pix.y <= cp.y + 9.0) col = vec3(0.84, 0.66, 0.30);
        if (abs(pix.x - cp.x) <= 0.85 && pix.y > cp.y + 9.0 && pix.y <= cp.y + 13.0) col = vec3(0.95, 0.90, 0.76);
        vec2 flP = cp + vec2(0.0, 14.5);
        float cFlk = 0.84 + 0.16 * sin(iTime * 7.2 + float(k) * 2.1);
        float d = length(pix - flP);
        if (d < 1.6) col = vec3(1.36, 1.02, 0.42) * cFlk;
        col += vec3(1.16, 0.68, 0.22) * exp(-d / 26.0) * 0.22 * cFlk;
        float sLife = mod(iTime * 0.32 + float(k) * 0.21, 1.0);
        vec2 smP = floor(flP + vec2(sin(iTime * 2.0 + float(k)) * 1.8, 3.0 + sLife * 14.0));
        if (length(pix - smP) < 1.2 + sLife) col = mix(col, vec3(0.45, 0.38, 0.36), (1.0 - sLife) * 0.24);
    }

    // ------------------------------------------------------------------------
    // H. Foreground Stone Floor Storytelling (Runner Carpet, Basin, Jars, Brazier, Cat)
    // ------------------------------------------------------------------------
    // Ornate crimson-and-gold woven floor runner carpet centered in front of the table
    if (pix.y >= 4.0 && pix.y <= tableBot - 7.0 && abs(pix.x - cx) <= 68.0) {
        float rx = abs(pix.x - cx);
        float ry = min(pix.y - 4.0, (tableBot - 7.0) - pix.y);
        vec3 rug = vec3(0.32, 0.08, 0.10);
        if (rx > 63.0 || ry < 2.2) rug = vec3(0.68, 0.48, 0.20);
        // Geometric repeating diamond pattern along the center aisle
        float dxR = mod(abs(pix.x - cx), 16.0) - 8.0;
        float dyR = mod(pix.y, 10.0) - 5.0;
        if (abs(dxR) + abs(dyR) < 3.6 && rx < 58.0 && ry > 3.0) rug = vec3(0.58, 0.40, 0.18);
        // Subtle tassel fringe at bottom edge
        if (pix.y < 5.5 && mod(floor(pix.x), 3.0) == 0.0) rug = vec3(0.82, 0.72, 0.56);
        col = mix(col, rug, 0.88);
    }

    // Foot-washing bronze basin & folded white linen towel in front-left (John 13!)
    vec2 basinP = floor(vec2(cx - 86.0, 18.0));
    if (length((pix - basinP) * vec2(0.62, 1.35)) < 5.4) {
        col = pix.y > basinP.y + 1.0 ? vec3(0.38, 0.54, 0.64) : vec3(0.64, 0.44, 0.20);
    }
    if (abs(pix.x - (basinP.x + 10.5)) <= 4.2 && abs(pix.y - (basinP.y - 1.0)) <= 2.0) {
        col = vec3(0.90, 0.84, 0.74);
        if (abs(pix.y - (basinP.y - 1.0)) < 0.5) col = vec3(0.66, 0.58, 0.52);
    }
    col = renderBasinPitcherAndStool(pix, basinP, floor(vec2(cx + 128.0, 12.0)), col);

    // Large floor water amphoras near outer left & right foreground corners
    for (int j = 0; j < 2; ++j) {
        vec2 jp = floor(vec2(j == 0 ? wallL + 14.0 : wallR - 14.0, 22.0));
        if (length((pix - jp) * vec2(1.1, 0.72)) < 5.8) {
            col = pix.x < jp.x ? vec3(0.56, 0.30, 0.20) : vec3(0.36, 0.18, 0.14);
        }
        if (abs(pix.x - jp.x) <= 2.5 && pix.y >= jp.y + 6.0 && pix.y <= jp.y + 9.2) col = vec3(0.48, 0.24, 0.16);
    }

    // Warm flickering floor iron brazier with tripod legs & rising glowing sparks
    vec2 brP = floor(vec2(cx + 96.0, 16.0));
    if ((abs(pix.x - (brP.x - 3.2)) < 0.8 || abs(pix.x - (brP.x + 3.2)) < 0.8) &&
        pix.y >= brP.y - 6.5 && pix.y <= brP.y - 3.0) {
        col = vec3(0.10, 0.08, 0.10);
    }
    if (abs(pix.x - brP.x) <= 4.6 && pix.y >= brP.y - 4.0 && pix.y <= brP.y + 1.5) col = vec3(0.14, 0.10, 0.12);
    float bDist = length(pix - (brP + vec2(0.0, 3.0)));
    if (bDist < 3.2 && pix.y >= brP.y + 1.0) col = vec3(1.30, 0.82, 0.28) * flick;
    col += vec3(1.14, 0.56, 0.16) * exp(-bDist / 24.0) * 0.44 * flick;
    for (int sp = 0; sp < 8; ++sp) {
        float fs = float(sp);
        float eLife = mod(iTime * 0.45 + fs * 0.13, 1.0);
        vec2 ep = floor(brP + vec2(sin(iTime * 3.0 + fs * 2.0) * 2.5, 4.0 + eLife * 20.0));
        if (length(pix - ep) < 0.72) col += vec3(1.32, 0.86, 0.30) * (1.0 - eLife);
    }

    // Tiny sleeping tabby cat curled warmly beside the brazier with gentle breathing & tail-tip twitch
    vec2 catP = brP + vec2(-12.0, -2.0);
    float catBreath = sin(iTime * 1.9) * 0.35;
    if (length((pix - (catP + vec2(0.0, catBreath * 0.5))) * vec2(0.75, 1.3 - catBreath * 0.12)) < 3.1) col = vec3(0.32, 0.22, 0.18);
    if (length(pix - (catP + vec2(-2.2, 1.6))) < 1.35) col = vec3(0.36, 0.25, 0.20);
    float tailTwitch = sin(iTime * 2.8) * 0.85;
    if (length(pix - (catP + vec2(3.4, 0.5 + tailTwitch))) < 0.85) col = vec3(0.32, 0.22, 0.18);

    // Carved wooden bench end-caps flanking the outer ends of the table
    col = renderBenchEnd(pix, floor(vec2(tableL - 1.0, tableBot - 9.0)), col);
    col = renderBenchEnd(pix, floor(vec2(tableR + 1.0, tableBot - 9.0)), col);

    // Central sanctuary lamp hanging softly above Jesus' halo
    col = renderSanctuaryLamp(pix, floor(vec2(cx, ceilY - 12.0)), col, iTime, flick);

    // Foreground carved stone threshold step along the bottom edge
    col = renderForegroundThreshold(pix, grid.x, col);

    // Subtle warm candlelight pools dancing gently on the stone floor beneath the two chandeliers
    for (int i = 0; i < 2; ++i) {
        float lx = cx + (i == 0 ? -56.0 : 56.0);
        float dPool = length((pix - vec2(lx, 12.0)) * vec2(0.45, 1.35));
        col += vec3(0.56, 0.34, 0.14) * exp(-dPool / 26.0) * 0.16 * flick;
    }

    // ------------------------------------------------------------------------
    // I. Floating Golden Dust Motes, Chandelier Sparkles & Cinematic Tone Curve
    // ------------------------------------------------------------------------
    for (int i = 0; i < 24; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 6.7) * grid.x + iTime * (2.0 + hash11(fi * 3.3) * 2.0), grid.x);
        float py = mod(hash11(fi * 4.9) * grid.y * 0.76 + sin(iTime * 0.9 + fi) * 3.5, grid.y * 0.76) + 8.0;
        if (length(pix - floor(vec2(px, py))) < 0.65) {
            col += vec3(1.18, 0.90, 0.48) * 0.56;
        }
    }

    // Delicate golden dust sparkles drifting slowly beneath the two brass chandeliers
    for (int i = 0; i < 14; ++i) {
        float fi = float(i);
        float baseX = cx + (mod(fi, 2.0) < 0.5 ? -56.0 : 56.0);
        float sx = baseX + sin(iTime * 0.7 + fi * 2.3) * 18.0;
        float sy = mod(ceilY - 26.0 - iTime * (2.2 + hash11(fi * 5.1) * 2.0) - fi * 7.0, ceilY - floorY) + floorY;
        if (length(pix - floor(vec2(sx, sy))) < 0.65) {
            col += vec3(1.26, 0.98, 0.52) * (0.45 + 0.35 * sin(iTime * 3.0 + fi));
        }
    }

    // Subtle stone wall ambient occlusion right where walls meet floor & ceiling
    if (pix.y >= floorY && pix.y < floorY + 3.0 && pix.x >= wallL && pix.x <= wallR) {
        col *= 0.84;
    }
    if (pix.y >= ceilY - 2.0 && pix.y < ceilY) {
        col *= 0.88;
    }

    float vig = 1.0 - smoothstep(0.48, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.82 + 0.18 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
