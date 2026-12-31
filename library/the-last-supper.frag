// La Última Cena — El Cenáculo (Pixel-Art Diorama)
// Warm Upper Room interior framed by 3 arched windows overlooking twilight Judea,
// coffered timber ceiling, hanging brass chandeliers, stone pilasters, tapestries,
// flickering wall sconces, long table with white linen tablecloth, chalice, bread loaves,
// candlesticks, amphora, Jesus centered with golden halo & 12 animated seated apostles,
// rising candle smoke wisps, floating dust motes & checkered stone floor in perspective.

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
float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}

// Check if pixel is inside an arched window opening
bool inArchWindow(vec2 pix, vec2 c, float hw, float hRect) {
    vec2 p = pix - c;
    if (abs(p.x) <= hw && p.y >= 0.0 && p.y <= hRect) return true;
    if (p.y > hRect && length(p - vec2(0.0, hRect)) <= hw) return true;
    return false;
}

// Seated apostle / figure silhouette with gentle breathing & subtle lean
vec2 drawSeatedFigure(vec2 pix, vec2 seat, float isJesus, float lean, float phase, float t) {
    vec2 p = pix - seat;
    if (abs(p.x) > 10.0 || p.y < -2.0 || p.y > 32.0) return vec2(0.0);
    float breath = sin(t * 1.4 + phase) * 0.35;
    float headX = lean * 1.4 + sin(t * 0.8 + phase * 1.7) * 0.35;
    float headY = (isJesus > 0.5 ? 23.0 : 21.5) + breath;
    // Head
    if (length((p - vec2(headX, headY)) * vec2(1.0, 0.92)) <= (isJesus > 0.5 ? 3.8 : 3.2)) return vec2(1.0, 2.0);
    // Hair/beard framing
    if (length(p - vec2(headX - 0.5, headY - 0.8)) <= (isJesus > 0.5 ? 4.1 : 3.3) && p.y >= headY - 4.0 && p.y <= headY + 1.5) {
        return vec2(1.0, 3.0);
    }
    // Shoulders & draped robe
    float wTop = isJesus > 0.5 ? 6.4 : 5.4;
    if (p.y >= 0.0 && p.y <= headY - 2.2) {
        float k = clamp(p.y / max(1.0, headY - 2.2), 0.0, 1.0);
        float hw = mix(wTop * 1.15, wTop, smoothstep(0.0, 0.8, k));
        if (k > 0.72) hw *= mix(1.0, 0.55, (k - 0.72) / 0.28);
        if (abs(p.x - lean * k) <= hw) return vec2(1.0, 1.0);
    }
    return vec2(0.0);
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

    float cx = floor(grid.x * 0.50);
    float ceilY = floor(grid.y * 0.82);
    float floorY = floor(grid.y * 0.28);
    float wallL = floor(grid.x * 0.12);
    float wallR = floor(grid.x * 0.88);
    float tableTop = floor(grid.y * 0.34);
    float tableBot = floor(grid.y * 0.20);
    float tableL = floor(grid.x * 0.13);
    float tableR = floor(grid.x * 0.87);

    // 1) Back Limestone Room Wall + Subtle Masonry Blocks
    float blockX = mod(pix.x, 18.0);
    float blockY = mod(pix.y + floor(pix.x / 18.0) * 6.0, 10.0);
    float mortar = (blockX < 1.0 || blockY < 1.0) ? 0.86 : 1.0;
    float plaster = 0.92 + 0.14 * vnoise(pix * 0.18);
    vec3 col = vec3(0.24, 0.15, 0.13) * plaster * mortar;

    // Perspective side walls (left & right recessed stone walls)
    if (pix.x < wallL) {
        float k = 1.0 - pix.x / max(1.0, wallL);
        col = vec3(0.18, 0.105, 0.095) * (1.0 - k * 0.32) * plaster * mortar;
        // Hanging woven crimson tapestry on left side wall with gold border & emblem
        if (pix.x > wallL * 0.22 && pix.x < wallL * 0.78 && pix.y > floorY + 26.0 && pix.y < ceilY - 24.0) {
            col = vec3(0.34, 0.085, 0.10);
            float txB = min(pix.x - wallL * 0.22, wallL * 0.78 - pix.x);
            float tyB = min(pix.y - (floorY + 26.0), (ceilY - 24.0) - pix.y);
            if (txB < 2.2 || tyB < 3.0) col = vec3(0.62, 0.44, 0.20);
            if (abs(pix.x - wallL * 0.5) < 1.2 && abs(pix.y - (floorY + ceilY) * 0.5) < 10.0) col = vec3(0.58, 0.40, 0.18);
            if (abs(pix.y - (floorY + ceilY) * 0.5) < 1.2 && abs(pix.x - wallL * 0.5) < 5.0) col = vec3(0.58, 0.40, 0.18);
        }
    } else if (pix.x > wallR) {
        float k = (pix.x - wallR) / max(1.0, grid.x - wallR);
        col = vec3(0.18, 0.105, 0.095) * (1.0 - k * 0.32) * plaster * mortar;
        if (pix.x > wallR + (grid.x - wallR) * 0.22 && pix.x < wallR + (grid.x - wallR) * 0.78 &&
            pix.y > floorY + 26.0 && pix.y < ceilY - 24.0) {
            col = vec3(0.34, 0.085, 0.10);
            float rw = grid.x - wallR;
            float rxC = wallR + rw * 0.5;
            float txB = min(pix.x - (wallR + rw * 0.22), (wallR + rw * 0.78) - pix.x);
            float tyB = min(pix.y - (floorY + 26.0), (ceilY - 24.0) - pix.y);
            if (txB < 2.2 || tyB < 3.0) col = vec3(0.62, 0.44, 0.20);
            if (abs(pix.x - rxC) < 1.2 && abs(pix.y - (floorY + ceilY) * 0.5) < 10.0) col = vec3(0.58, 0.40, 0.18);
            if (abs(pix.y - (floorY + ceilY) * 0.5) < 1.2 && abs(pix.x - rxC) < 5.0) col = vec3(0.58, 0.40, 0.18);
        }
    }

    // Crisp checkered warm stone & slate floor in clean perspective (zero moiré)
    if (pix.y < floorY) {
        float fk = clamp((floorY - pix.y) / max(1.0, floorY), 0.0, 1.0);
        float tx = floor((pix.x - cx) / (16.0 + fk * 20.0) + 40.0);
        float ty = floor(log(1.0 + fk * 5.2) * 3.2);
        bool alt = mod(tx + ty, 2.0) > 0.5;
        vec3 fCol = alt ? vec3(0.24, 0.16, 0.13) : vec3(0.11, 0.075, 0.085);
        col = fCol * (0.76 + 0.24 * (1.0 - fk));
    }

    // 2) Coffered Timber Ceiling Beams & Stone Pilasters
    if (pix.y >= ceilY) {
        float ck = (pix.y - ceilY) / max(1.0, grid.y - ceilY);
        col = mix(vec3(0.15, 0.085, 0.065), vec3(0.08, 0.045, 0.04), ck);
        if (mod(pix.y - ceilY, 10.0) < 2.0) col = vec3(0.22, 0.125, 0.085);
        // Perspective wooden rafters fanning toward center
        float beamX = mod((pix.x - cx) * (1.0 - ck * 0.28) + 200.0, 32.0);
        if (beamX < 4.5) col = vec3(0.10, 0.055, 0.045);
    }
    // Stone pilasters framing the 3 arched windows
    for (int i = 0; i < 4; ++i) {
        float px = wallL + (wallR - wallL) * (float(i) / 3.0);
        if (abs(pix.x - px) < 5.5 && pix.y >= floorY && pix.y <= ceilY) {
            col = vec3(0.28, 0.19, 0.16) * (0.85 + 0.15 * sin((pix.x - px) * 0.7));
            if (pix.y > ceilY - 4.0) col += vec3(0.08, 0.05, 0.03);
        }
    }

    // 3) Three Arched Windows Opening onto Twilight Judea
    for (int w = 0; w < 3; ++w) {
        float wx = cx + (float(w - 1)) * floor(grid.x * 0.205);
        float hw = (w == 1) ? 26.0 : 21.0;
        float wyBase = floorY + 26.0;
        float hRect = (w == 1) ? 44.0 : 38.0;
        // Stone arch trim
        if (inArchWindow(pix, vec2(wx, wyBase - 2.0), hw + 3.0, hRect + 2.0) &&
            !inArchWindow(pix, vec2(wx, wyBase), hw, hRect)) {
            col = vec3(0.32, 0.22, 0.17);
        }
        if (inArchWindow(pix, vec2(wx, wyBase), hw, hRect)) {
            float gy = clamp((pix.y - wyBase) / (hRect + hw), 0.0, 1.0);
            vec3 sky = mix(vec3(0.86, 0.46, 0.26), vec3(0.36, 0.20, 0.36), smoothstep(0.0, 0.42, gy));
            sky = mix(sky, vec3(0.09, 0.10, 0.24), smoothstep(0.40, 0.96, gy));
            float sb = (bayer4(pix) - 0.5) / 18.0;
            sky = floor(clamp(sky + sb, 0.0, 1.0) * 18.0 + 0.5) / 18.0;
            // Twinkling stars
            float st = hash12(floor(pix / 2.0) + 13.7);
            if (st > 0.986 && gy > 0.42) {
                sky += vec3(0.95, 0.92, 1.0) * (0.5 + 0.5 * sin(iTime * 2.2 + st * 40.0));
            }
            // Crescent moon visible through left window
            if (w == 0) {
                vec2 mP = vec2(wx - 7.0, wyBase + hRect + 2.0);
                if (length(pix - mP) < 6.0 && length(pix - (mP + vec2(2.6, 1.6))) > 5.4) {
                    sky = vec3(1.18, 1.08, 0.84);
                }
            }
            // Distant Judean hills, olive/cypress silhouettes & tiny Jerusalem domes through center/right windows
            float hh = wyBase + 10.0 + 5.0 * sin((pix.x + mx * 4.0) * 0.055 + float(w)) + 2.5 * sin(pix.x * 0.12);
            if (pix.y < hh) sky = vec3(0.11, 0.08, 0.16);
            if (w == 0 && abs(pix.x - (wx + 9.0)) < 2.2 && pix.y >= hh - 1.0 && pix.y <= hh + 9.0) {
                sky = vec3(0.08, 0.06, 0.13);
            }
            if (w == 2 && length(pix - vec2(wx - 7.0, hh + 2.0)) < 4.5) sky = vec3(0.13, 0.09, 0.17);
            if (w == 2 && length(pix - vec2(wx + 6.0, wyBase + 8.0)) < 1.0) {
                sky = vec3(1.24, 0.82, 0.32) * (0.8 + 0.2 * sin(iTime * 4.1));
            }
            // Subtle window sill & wooden mullion cross-bar
            if (abs(pix.x - wx) < 0.7 && pix.y < wyBase + hRect + hw) sky = vec3(0.10, 0.06, 0.05);
            if (abs(pix.y - (wyBase + 16.0)) < 0.7 && pix.y >= wyBase) sky = vec3(0.10, 0.06, 0.05);
            col = sky;
        }
    }

    // Subtle cool moonlight shafts slanting gently from the 3 arched windows onto the floor
    for (int w = 0; w < 3; ++w) {
        float wx = cx + (float(w - 1)) * floor(grid.x * 0.205);
        float dRay = sdSegment(pix, vec2(wx, floorY + 46.0), vec2(wx + 24.0, 4.0));
        col += vec3(0.32, 0.38, 0.68) * exp(-dRay / 18.0) * 0.10;
    }

    // 4) Hanging Brass Chandeliers & Detailed Wall Bracket Torches
    float flick = 0.88 + 0.12 * sin(iTime * 6.4) * cos(iTime * 3.1);
    for (int i = 0; i < 2; ++i) {
        vec2 chP = floor(vec2(cx + (i == 0 ? -56.0 : 56.0), ceilY - 22.0));
        // Brass chain & hanging ring
        if (abs(pix.x - chP.x) < 0.9 && pix.y >= chP.y && pix.y <= ceilY) {
            col = mod(pix.y, 2.0) < 1.0 ? vec3(0.56, 0.40, 0.18) : vec3(0.24, 0.16, 0.08);
        }
        if (abs(pix.x - chP.x) <= 10.0 && abs(pix.y - chP.y) < 1.3) col = vec3(0.64, 0.46, 0.20);
        for (int c = -1; c <= 1; ++c) {
            vec2 flP = chP + vec2(float(c) * 8.5, 2.4);
            float d = length(pix - flP);
            if (d < 1.5) col = vec3(1.32, 0.96, 0.38) * flick;
            col += vec3(1.08, 0.62, 0.20) * exp(-d / 28.0) * 0.18 * flick;
        }
    }
    // Iron & brass wall sconce brackets on outer pilasters with flickering flames
    for (int i = 0; i < 2; ++i) {
        vec2 scP = floor(vec2(i == 0 ? wallL + 10.0 : wallR - 10.0, floorY + 52.0));
        if (abs(pix.x - scP.x) <= 1.2 && pix.y >= scP.y - 6.0 && pix.y <= scP.y - 1.0) col = vec3(0.22, 0.16, 0.12);
        if (abs(pix.x - scP.x) <= 2.2 && abs(pix.y - (scP.y - 1.2)) < 0.9) col = vec3(0.64, 0.46, 0.22);
        float d = length(pix - scP);
        if (d < 1.6) col = vec3(1.32, 0.94, 0.38) * flick;
        col += vec3(1.08, 0.58, 0.18) * exp(-d / 34.0) * 0.26 * flick;
    }

    // 5) Soft Radiant Golden Halo Behind Jesus (Center Window Frame)
    vec2 jesusSeat = floor(vec2(cx, tableTop - 1.0));
    vec2 haloC = jesusSeat + vec2(0.0, 23.0);
    float hd = length(pix - haloC);
    col += vec3(1.18, 0.84, 0.36) * exp(-hd / 18.0) * (0.34 + 0.06 * sin(iTime * 1.1));
    if (hd >= 7.2 && hd <= 8.6) col += vec3(1.26, 0.98, 0.48) * 0.42;

    // 6) Jesus & 12 Expressive Apostles Seated Behind the Table (Grouped in 4 Animated Trios!)
    for (int i = 0; i < 13; ++i) {
        float off = float(i - 6);
        float clusterShift = off == 0.0 ? 0.0 : (sign(off) * (3.0 + floor(abs(off) / 3.0) * 2.5));
        float sx = cx + off * 17.5 + clusterShift;
        float isJ = (i == 6) ? 1.0 : 0.0;
        // Expressive Da-Vinci-inspired leans: John leans toward Jesus, Judas slightly hunched, trios conversing!
        float lean = isJ > 0.5 ? 0.0 :
                    (i == 7 ? -0.9 :
                    (i == 4 ? 0.55 :
                    (mod(float(i), 3.0) == 0.0 ? 0.85 : (mod(float(i), 3.0) == 2.0 ? -0.85 : 0.15))));
        vec2 seatP = floor(vec2(sx, tableTop - 1.0));
        // Subtle wooden chair-back post peeking behind each apostle
        if (isJ < 0.5 && abs(pix.x - (sx - lean * 4.2)) <= 1.2 && pix.y >= tableTop && pix.y <= tableTop + 17.0) {
            col = vec3(0.16, 0.095, 0.065);
        }
        vec2 fig = drawSeatedFigure(pix, seatP, isJ, lean, float(i) * 1.3, iTime);
        if (fig.x > 0.5) {
            if (fig.y == 1.0) {
                vec3 rCol = isJ > 0.5 ? vec3(0.58, 0.14, 0.16) :
                    (i == 4 ? vec3(0.16, 0.24, 0.28) : // Judas in shadowed dark teal
                    (mod(float(i), 4.0) == 0.0 ? vec3(0.24, 0.30, 0.46) :
                    (mod(float(i), 4.0) == 1.0 ? vec3(0.46, 0.32, 0.20) :
                    (mod(float(i), 4.0) == 2.0 ? vec3(0.28, 0.38, 0.26) : vec3(0.44, 0.22, 0.22)))));
                col = rCol;
                if (isJ > 0.5 && pix.x > sx + 1.0 && pix.y > tableTop + 4.0) col = vec3(0.18, 0.26, 0.48);
                // Subtle tunic sash/collar fold
                if (abs(pix.x - sx) < 1.2 && pix.y > tableTop + 8.0 && pix.y < tableTop + 15.0) col *= 1.16;
            } else if (fig.y == 2.0) {
                col = vec3(0.76, 0.58, 0.44);
            } else {
                col = isJ > 0.5 ? vec3(0.22, 0.12, 0.08) : (i == 7 ? vec3(0.32, 0.20, 0.12) : vec3(0.18, 0.11, 0.09));
            }
        }
        // Expressive animated gesturing hands for select apostles & Jesus' open hands over bread/chalice
        if (isJ > 0.5) {
            if (sdSegment(pix, seatP + vec2(-3.5, 11.0), seatP + vec2(-7.5, 6.0)) <= 1.0 ||
                sdSegment(pix, seatP + vec2( 3.5, 11.0), seatP + vec2( 7.5, 6.0)) <= 1.0) {
                col = vec3(0.58, 0.14, 0.16);
            }
            if (length(pix - (seatP + vec2(-7.8, 5.6))) < 1.1 || length(pix - (seatP + vec2(7.8, 5.6))) < 1.1) {
                col = vec3(0.78, 0.60, 0.46);
            }
        } else if (i == 2 || i == 5 || i == 8 || i == 10) {
            float gY = 7.5 + sin(iTime * 2.2 + float(i) * 1.7) * 1.4;
            float gX = (i < 6 ? 4.8 : -4.8);
            if (length(pix - (seatP + vec2(gX, gY))) < 1.15) col = vec3(0.76, 0.58, 0.44);
        }
    }

    // 7) Long Table Draped in Crisp White Linen Tablecloth (Folds, Knotted Corners & Legs)
    // Carved wooden table legs & bench legs peeking beneath the cloth shadow
    for (int l = 0; l < 4; ++l) {
        float lx = mix(tableL + 8.0, tableR - 8.0, float(l) / 3.0);
        if (abs(pix.x - lx) <= 2.2 && pix.y >= tableBot - 8.0 && pix.y < tableBot) {
            col = vec3(0.18, 0.10, 0.07);
        }
    }
    if (pix.x >= tableL && pix.x <= tableR && pix.y >= tableBot && pix.y <= tableTop) {
        float ty = (pix.y - tableBot) / max(1.0, tableTop - tableBot);
        float fold = sin(pix.x * 0.28) * 0.045;
        vec3 cloth = ty > 0.68 ? vec3(0.92, 0.85, 0.72) : vec3(0.68, 0.60, 0.52);
        if (pix.y < tableTop - 3.0) cloth += vec3(fold);
        if (abs(pix.y - (tableBot + 3.0)) < 0.8) cloth = vec3(0.48, 0.28, 0.22);
        // Knotted linen corner drapes hanging slightly lower at both table ends
        if ((pix.x < tableL + 7.0 || pix.x > tableR - 7.0) && pix.y < tableBot + 4.0) cloth *= 0.88;
        col = cloth;
    }
    // Table shadow on stone floor beneath cloth
    if (pix.x >= tableL - 2.0 && pix.x <= tableR + 2.0 && pix.y >= tableBot - 5.0 && pix.y < tableBot) {
        col *= 0.45;
    }

    // 8) Rich Feast Table Props: Golden Chalice, Fish Platters, Fruit Bowl, Goblets, Bread & Candles
    vec2 cupC = floor(vec2(cx, tableTop + 1.0));
    if (abs(pix.x - cupC.x) <= 2.0 && pix.y >= cupC.y && pix.y <= cupC.y + 4.5) col = vec3(0.96, 0.76, 0.28);
    if (abs(pix.x - cupC.x) <= 1.0 && pix.y >= cupC.y - 1.5 && pix.y < cupC.y) col = vec3(0.84, 0.62, 0.22);

    // Silver/wooden platters with roasted fish & figs between the candles
    for (int f = -2; f <= 2; ++f) {
        if (f == 0) continue;
        vec2 fp = floor(vec2(cx + float(f) * 34.0, tableTop + 1.0));
        if (length((pix - fp) * vec2(0.45, 1.8)) < 2.6) col = vec3(0.56, 0.52, 0.54);
        if (length((pix - (fp + vec2(0.0, 1.2))) * vec2(0.6, 1.6)) < 1.8) col = vec3(0.74, 0.56, 0.36);
    }
    // Tiny brass wine goblets & Judas' silver coin pouch on left side
    for (int g = -4; g <= 4; ++g) {
        if (g == 0) continue;
        vec2 gp = floor(vec2(cx + float(g) * 20.0 + 7.0, tableTop + 0.5));
        if (abs(pix.x - gp.x) <= 0.9 && pix.y >= gp.y && pix.y <= gp.y + 2.4) col = vec3(0.84, 0.66, 0.28);
    }
    vec2 pouchP = floor(vec2(cx - 33.0, tableTop + 1.5));
    if (length(pix - pouchP) < 1.7) col = vec3(0.38, 0.24, 0.16);
    if (length(pix - (pouchP + vec2(0.8, 0.4))) < 0.7) col = vec3(0.88, 0.90, 0.94); // silver coin glint

    // Unleavened bread loaves & golden fruit bowl
    for (int b = -3; b <= 3; ++b) {
        if (b == 0) continue;
        vec2 bp = floor(vec2(cx + float(b) * 26.0, tableTop + 1.0));
        if (length((pix - bp) * vec2(0.55, 1.4)) < 2.2) col = vec3(0.72, 0.48, 0.24);
    }
    // Clay wine amphora on left & right table ends
    for (int a = 0; a < 2; ++a) {
        vec2 ap = floor(vec2(a == 0 ? tableL + 14.0 : tableR - 14.0, tableTop + 3.5));
        if (length((pix - ap) * vec2(1.15, 0.72)) < 3.4) col = vec3(0.52, 0.26, 0.18);
    }
    // Tall flickering brass candlesticks lighting the apostles
    for (int k = 0; k < 4; ++k) {
        float kx = cx + (k < 2 ? (k == 0 ? -46.0 : -92.0) : (k == 2 ? 46.0 : 92.0));
        vec2 cp = floor(vec2(kx, tableTop));
        if (abs(pix.x - cp.x) <= 0.8 && pix.y >= cp.y && pix.y <= cp.y + 9.0) col = vec3(0.84, 0.66, 0.30);
        if (abs(pix.x - cp.x) <= 0.8 && pix.y > cp.y + 9.0 && pix.y <= cp.y + 13.0) col = vec3(0.95, 0.90, 0.76);
        vec2 flP = cp + vec2(0.0, 14.5);
        float cFlk = 0.84 + 0.16 * sin(iTime * 7.2 + float(k) * 2.1);
        float d = length(pix - flP);
        if (d < 1.6) col = vec3(1.36, 1.02, 0.42) * cFlk;
        col += vec3(1.16, 0.68, 0.22) * exp(-d / 28.0) * 0.28 * cFlk;
        // Soft rising candle smoke wisp
        float sLife = mod(iTime * 0.32 + float(k) * 0.27, 1.0);
        vec2 smP = floor(flP + vec2(sin(iTime * 2.0 + float(k)) * 1.8, 3.0 + sLife * 14.0));
        if (length(pix - smP) < 1.2 + sLife) col = mix(col, vec3(0.45, 0.38, 0.36), (1.0 - sLife) * 0.25);
    }

    // 9) Floating Golden Dust Motes Drifting Gently Through the Upper Room
    for (int i = 0; i < 20; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 6.7) * grid.x + iTime * (2.0 + hash11(fi * 3.3) * 2.0), grid.x);
        float py = mod(hash11(fi * 4.9) * grid.y * 0.72 + sin(iTime * 0.9 + fi) * 3.5, grid.y * 0.72) + floorY;
        if (length(pix - floor(vec2(px, py))) < 0.65) {
            col += vec3(1.16, 0.88, 0.46) * 0.55;
        }
    }

    // Subtle cinematic vignette & soft ACES tone curve
    float vig = 1.0 - smoothstep(0.48, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.82 + 0.18 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
