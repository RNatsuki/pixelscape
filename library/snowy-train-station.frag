// Estación de Tren en la Nieve (Pueblo Invernal) — Cozy 16-bit Winter Night Diorama
// Snow-blanketed pine village under a twilight starry sky, wooden alpine train station with
// glowing clock gable & warm platform lamps, arriving express steam train cutting the snowfall
// with a golden headlight cone, smoking cottages, 3-layer drifting snow & a tiny snowman easter egg!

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(9.3, 17.1); a *= 0.48; }
    return v;
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}

float snowPine(vec2 pix, vec2 base, float h, out bool isSnow) {
    isSnow = false;
    vec2 d = pix - base;
    if (d.y < 0.0 || d.y > h || abs(d.x) > h * 0.5) return 0.0;
    if (d.y < h * 0.22 && abs(d.x) < 1.2) return 1.0;
    float tier = fract((d.y - h * 0.16) / (h * 0.28));
    float env = clamp(1.0 - (d.y - h * 0.16) / (h * 0.84), 0.0, 1.0);
    float halfW = (0.38 + 0.62 * (1.0 - tier)) * env * h * 0.46;
    if (abs(d.x) <= halfW && d.y >= h * 0.16) {
        isSnow = (tier > 0.68 || abs(d.x) > halfW - 1.1) && d.y > h * 0.28;
        return 2.0;
    }
    return 0.0;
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

    float railY = floor(grid.y * 0.24);
    float platY = railY + 4.0;
    vec2 moonPos = floor(vec2(grid.x * 0.78 - mx * 2.5, grid.y * 0.80 - mouse.y * 1.5));
    vec2 stationBase = floor(vec2(grid.x * 0.34 + mx * 3.0, platY));
    vec2 lamp1 = floor(vec2(grid.x * 0.18 + mx * 3.0, platY + 18.0));
    vec2 lamp2 = floor(vec2(grid.x * 0.52 + mx * 3.0, platY + 18.0));
    vec2 lamp3 = floor(vec2(grid.x * 0.74 + mx * 3.0, platY + 18.0));
    float flick = 0.92 + 0.08 * sin(iTime * 4.5 + sin(iTime * 2.1));

    // Arriving Express Train (glides in smoothly from right to left!)
    float trCycle = fract(iTime * 0.025 + 0.38);
    float trFrontX = floor(mix(grid.x + 30.0, -140.0, trCycle));
    vec2 hlPos = vec2(trFrontX - 1.0, railY + 5.5);

    // Crisp Winter Night Sky with whisper-soft northern aurora tint high in the zenith!
    vec3 skyRaw = mix(vec3(0.115, 0.155, 0.295), vec3(0.020, 0.032, 0.095), smoothstep(0.22, 0.96, uv.y));
    float aur = smoothstep(0.72, 0.96, uv.y) * (0.5 + 0.5 * sin(uv.x * 7.0 + iTime * 0.18 + sin(uv.x * 3.0) * 2.0));
    skyRaw += mix(vec3(0.04, 0.22, 0.20), vec3(0.14, 0.10, 0.28), smoothstep(0.82, 0.98, uv.y)) * aur * 0.22;
    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    float md = length(pix - moonPos);
    float hs = hash12(pix + vec2(11.7, 37.3));
    if (uv.y > 0.35 && hs > 0.988 && md > 17.0) {
        float n = (hs - 0.988) / 0.012;
        col = max(col, vec3(0.90, 0.95, 1.0) * (0.45 + 0.55 * n) * (0.65 + 0.35 * sin(iTime + hs * 80.0)));
    }
    col += vec3(0.28, 0.42, 0.68) * exp(-md / 30.0) * 0.38;
    if (md <= 14.0) {
        col = fbm3((pix - moonPos) / 14.0 * 3.2) > 0.56 ? vec3(0.84, 0.88, 0.94) : vec3(1.06, 1.06, 0.98);
    }

    // Far snowy mountain peaks
    float mtnH = grid.y * (0.40 + abs(sin(uv.x * 3.6 + 0.4)) * 0.14 + vnoise(vec2(uv.x * 8.0, 2.3)) * 0.06);
    if (pix.y < mtnH) {
        bool snowEdge = (pix.y > mtnH - 9.0 + sin(pix.x * 0.25) * 2.5);
        col = snowEdge ? vec3(0.28, 0.36, 0.54) : vec3(0.085, 0.115, 0.225);
    }

    // Mid snowy forest hill + cozy distant village cottages
    float hillH = grid.y * (0.31 + sin(uv.x * 5.0 + 1.8) * 0.035);
    if (pix.y < hillH) {
        col = mix(vec3(0.10, 0.14, 0.25), vec3(0.26, 0.34, 0.50), smoothstep(railY, hillH, pix.y));
    }

    // Snow-laden evergreen pines behind the station & cottages
    float pXs[9] = float[9](0.06, 0.11, 0.24, 0.46, 0.58, 0.63, 0.82, 0.89, 0.95);
    float pHs[9] = float[9](40.0, 30.0, 34.0, 32.0, 38.0, 28.0, 42.0, 34.0, 30.0);
    for (int i = 0; i < 9; ++i) {
        bool isSn;
        float r = snowPine(pix, floor(vec2(grid.x * pXs[i] + mx * 2.0, platY + 3.0)), pHs[i], isSn);
        if (r > 0.0) {
            if (r == 1.0) col = vec3(0.09, 0.07, 0.09);
            else col = isSn ? vec3(0.56, 0.68, 0.86) : vec3(0.045, 0.095, 0.125);
            // Warm glow spill from nearby station & platform lamps
            col += vec3(0.85, 0.50, 0.16) * (exp(-length(pix - lamp1) / 22.0) + exp(-length(pix - lamp2) / 22.0) + exp(-length(pix - lamp3) / 22.0)) * 0.28;
        }
    }

    // Cozy distant snowy village cottage on the right (x ~ 0.68)
    vec2 cotPos = floor(vec2(grid.x * 0.68 + mx * 2.5, platY + 4.0));
    vec2 cd = pix - cotPos;
    if (abs(cd.x) <= 12.0 && cd.y >= 0.0 && cd.y <= 26.0) {
        bool cWall = (cd.y <= 9.0 && abs(cd.x) <= 9.0);
        bool cRoof = (cd.y > 8.5 && cd.y <= 16.0 && abs(cd.x) <= (12.0 - (cd.y - 8.5) * 1.55));
        if (cWall) {
            col = vec3(0.14, 0.10, 0.14);
            if (cd.y >= 2.5 && cd.y <= 6.2 && (abs(cd.x + 4.5) <= 1.8 || abs(cd.x - 4.5) <= 1.8)) {
                col = vec3(1.28, 0.92, 0.38) * flick;
            }
        }
        if (cRoof) col = (cd.y > 11.0 || abs(cd.x) > 8.5) ? vec3(0.68, 0.78, 0.94) : vec3(0.18, 0.10, 0.14);
        if (abs(cd.x - 5.5) < 1.2 && cd.y >= 12.0 && cd.y <= 18.0) col = vec3(0.18, 0.14, 0.18);
        if (cd.y > 18.0) {
            float sy = cd.y - 18.0;
            float sx = 5.5 + sin(sy * 0.45 - iTime * 1.4) * 1.6 + sy * 0.25;
            if (abs(cd.x - sx) < 1.4 && hash12(vec2(floor(sy - iTime * 2.4), 5.1)) > 0.38) {
                col = mix(col, vec3(0.62, 0.70, 0.86), (1.0 - sy / 12.0) * 0.50);
            }
        }
    }

    // --- WOODEN ALPINE TRAIN STATION WITH GLOWING CLOCK GABLE & SNOWY ROOF ---
    vec2 sd = pix - stationBase;
    if (abs(sd.x) <= 32.0 && sd.y >= 0.0 && sd.y <= 48.0) {
        // Main timber station hall
        if (sd.y <= 18.0 && abs(sd.x) <= 26.0) {
            float wallAO = (sd.y > 16.0 || sd.y < 1.8) ? 0.55 : 1.0;
            col = vec3(0.18, 0.11, 0.12) * wallAO;
            // Warm glowing arched ticket windows!
            if (sd.y >= 4.0 && sd.y <= 12.0 && (abs(sd.x + 15.0) < 3.6 || abs(sd.x + 5.0) < 3.6 || abs(sd.x - 5.0) < 3.6 || abs(sd.x - 15.0) < 3.6)) {
                bool frame = (abs(sd.y - 8.0) < 0.5 || abs(mod(sd.x + 25.0, 10.0) - 5.0) < 0.45);
                col = frame ? vec3(0.24, 0.14, 0.12) : vec3(1.30, 0.94, 0.40) * flick;
            }
            // Station awning overhang + warm glowing fairy string lights draped underneath!
            if (sd.y >= 13.0 && sd.y <= 15.2 && abs(sd.x) <= 29.0) col = vec3(0.12, 0.08, 0.12);
            if (abs(sd.y - 12.2) < 0.7 && abs(sd.x) <= 27.0 && mod(sd.x + 27.0, 4.5) < 1.1) {
                col = vec3(1.38, 1.12, 0.54) * (0.85 + 0.15 * sin(iTime * 3.0 + sd.x));
            }
        }
        // Steep snow-covered gable roof
        if (sd.y > 17.5 && sd.y <= 32.0 && abs(sd.x) <= (30.5 - (sd.y - 17.5) * 2.0)) {
            bool thickSnow = (sd.y > 20.5 || abs(abs(sd.x) - (30.5 - (sd.y - 17.5) * 2.0)) < 3.5);
            col = thickSnow ? vec3(0.72, 0.82, 0.96) : vec3(0.22, 0.12, 0.14);
        }
        // Illuminated Station Clock Face centered in the gable!
        float ckD = length(sd - vec2(0.0, 23.0));
        if (ckD < 3.6) {
            col = ckD > 2.8 ? vec3(0.14, 0.12, 0.18) : vec3(1.22, 1.12, 0.78);
            if (abs(sd.x) < 0.55 && sd.y >= 23.0 && sd.y <= 25.4) col = vec3(0.10, 0.08, 0.12); // hour hand
            if (abs(sd.y - 23.0) < 0.55 && sd.x >= 0.0 && sd.x <= 2.2) col = vec3(0.10, 0.08, 0.12); // min hand
        }
        // Station chimney & cozy rising smoke
        if (sd.x >= -20.0 && sd.x <= -17.0 && sd.y >= 22.0 && sd.y <= 31.0) col = vec3(0.20, 0.14, 0.16);
        if (sd.y > 31.0 && sd.y < 48.0) {
            float sy = sd.y - 31.0;
            float sx = -18.5 + sin(sy * 0.4 - iTime * 1.3) * 1.8 + sy * 0.22;
            if (abs(sd.x - sx) < 1.6 && hash12(vec2(floor(sy - iTime * 2.2), 2.3)) > 0.35) {
                col = mix(col, vec3(0.66, 0.74, 0.90), (1.0 - sy / 17.0) * 0.50);
            }
        }
    }

    // Wooden Platform & Trackside Snowbanks with warm GI from platform lamps!
    if (pix.y < platY) {
        if (pix.y >= railY) {
            // Snow-dusted wooden station platform
            col = (pix.y > platY - 1.5) ? vec3(0.46, 0.56, 0.74) : vec3(0.10, 0.10, 0.16);
        } else {
            // Snowy foreground ground plane with iron train tracks & ties
            vec3 fgSnow = mix(vec3(0.18, 0.24, 0.38), vec3(0.40, 0.50, 0.68), smoothstep(0.0, railY, pix.y));
            col = fgSnow;
            if (pix.y >= railY - 3.5 && pix.y < railY) {
                col = (abs(pix.y - (railY - 1.5)) < 0.6) ? vec3(0.55, 0.62, 0.74) : vec3(0.14, 0.11, 0.13);
            }
        }
        // Rich warm amber light pools spilled onto the white snow beneath all 3 station lamps!
        col += vec3(1.12, 0.68, 0.22) * (exp(-length(pix - vec2(lamp1.x, platY)) / 22.0)
                                       + exp(-length(pix - vec2(lamp2.x, platY)) / 22.0)
                                       + exp(-length(pix - vec2(lamp3.x, platY)) / 22.0)) * 0.42 * flick;
        col += vec3(1.00, 0.60, 0.18) * exp(-length(pix - vec2(stationBase.x, platY)) / 36.0) * 0.28;
    }

    // Vintage Wooden Railroad Crossing "X" Sign near left side of platform!
    vec2 rxBase = floor(vec2(grid.x * 0.10 + mx * 3.0, platY));
    vec2 rxd = pix - rxBase;
    if (abs(rxd.x) < 0.7 && rxd.y >= 0.0 && rxd.y <= 14.0) col = vec3(0.56, 0.56, 0.62);
    if (rxd.y >= 9.5 && rxd.y <= 15.5 && (abs(rxd.x - (rxd.y - 12.5)) < 0.75 || abs(rxd.x + (rxd.y - 12.5)) < 0.75)) {
        col = vec3(0.88, 0.88, 0.92);
    }

    // 3 Vintage Victorian Iron Platform Lamps!
    for (int li = 0; li < 3; ++li) {
        vec2 lp = (li == 0) ? lamp1 : ((li == 1) ? lamp2 : lamp3);
        if (abs(pix.x - lp.x) < 0.7 && pix.y >= platY && pix.y <= lp.y) col = vec3(0.08, 0.09, 0.14);
        if (length(pix - lp) < 1.8) col = vec3(1.42, 1.18, 0.58) * flick;
    }

    // --- EASTER EGG: CUTE LITTLE PIXEL SNOWMAN WITH RED SCARF & CARROT NOSE! ---
    vec2 smBase = floor(vec2(grid.x * 0.86 + mx * 3.0, railY - 12.0));
    vec2 smd = pix - smBase;
    if (abs(smd.x) <= 6.0 && smd.y >= 0.0 && smd.y <= 14.0) {
        bool bot = length(smd - vec2(0.0, 3.2)) < 3.4;
        bool mid = length(smd - vec2(0.0, 7.6)) < 2.6;
        bool head = length(smd - vec2(0.0, 11.2)) < 1.9;
        if (bot || mid || head) col = (smd.x > 0.5) ? vec3(0.86, 0.92, 1.00) : vec3(0.56, 0.66, 0.82);
        if (abs(smd.y - 9.4) < 0.7 && abs(smd.x) <= 2.4) col = vec3(0.86, 0.18, 0.22); // red scarf
        if (smd.x >= 2.0 && smd.x <= 3.6 && abs(smd.y - 9.0) < 0.6) col = vec3(0.86, 0.18, 0.22);
        if (smd.x >= -2.5 && smd.x <= -1.0 && abs(smd.y - 11.2) < 0.5) col = vec3(1.00, 0.48, 0.16); // carrot nose!
    }

    // --- ARRIVING WINTER EXPRESS STEAM TRAIN & WARM HEADLIGHT CONE! ---
    // Headlight beam slicing left through the falling snow
    vec2 hlv = pix - hlPos;
    if (hlv.x < 0.0 && hlv.x > -72.0) {
        float spread = 2.5 + (-hlv.x) * 0.19;
        if (abs(hlv.y) < spread) {
            float hp = (1.0 - abs(hlv.y) / spread) * exp(hlv.x / 36.0) * smoothstep(-72.0, -18.0, hlv.x);
            col += vec3(1.18, 0.92, 0.42) * hp * 0.52;
        }
    }
    // Locomotive (left) + 3 illuminated warm passenger carriages
    vec2 ld = pix - vec2(trFrontX, railY);
    if (ld.x >= 0.0 && ld.x <= 22.0 && ld.y >= 0.0 && ld.y <= 11.5) {
        bool boiler = (ld.x <= 14.0 && ld.y >= 1.5 && ld.y <= 8.2);
        bool cab    = (ld.x > 13.0 && ld.y >= 1.5 && ld.y <= 10.5);
        bool stack  = (ld.x >= 3.0 && ld.x <= 6.2 && ld.y > 8.0 && ld.y <= 11.5);
        bool cow    = (ld.x < 2.0 && ld.y >= 0.0 && ld.y <= 3.0 && ld.y <= 3.0 - ld.x);
        if (boiler || cab || stack || cow) col = vec3(0.055, 0.060, 0.105);
        if (cab && ld.x >= 15.0 && ld.x <= 19.5 && ld.y >= 5.2 && ld.y <= 8.5) col = vec3(1.26, 0.92, 0.38);
        if (ld.x <= 1.2 && ld.y >= 4.2 && ld.y <= 6.8) col = vec3(1.50, 1.38, 0.92); // headlight!
        if (ld.y < 2.0 && mod(ld.x, 4.5) < 2.5) col = vec3(0.18, 0.10, 0.12); // red wheels
    }
    // Billowing steam plume drifting back over the carriages
    if (ld.x > 5.0 && ld.x < 95.0 && ld.y > 11.0 && ld.y < 34.0) {
        float sx = ld.x - 5.0;
        float syTarget = 12.5 + sx * 0.22 + sin(sx * 0.28 - iTime * 2.4) * 2.2;
        if (abs(ld.y - syTarget) < (2.5 + sx * 0.09) && hash12(vec2(floor(sx - iTime * 6.0), 4.3)) > 0.36) {
            col = mix(col, vec3(0.76, 0.84, 0.96), (1.0 - sx / 90.0) * 0.48);
        }
    }
    for (int car = 0; car < 3; ++car) {
        float cx = trFrontX + 24.0 + float(car) * 32.0;
        vec2 ccd = pix - vec2(cx, railY);
        if (ccd.x >= 0.0 && ccd.x <= 29.0 && ccd.y >= 1.2 && ccd.y <= 9.8) {
            col = (ccd.y > 8.2) ? vec3(0.68, 0.78, 0.92) : vec3(0.14, 0.09, 0.12);
            if (ccd.y >= 4.0 && ccd.y <= 7.0 && ccd.x >= 3.0 && ccd.x <= 26.0 && mod(ccd.x - 3.0, 6.0) < 3.8) {
                col = vec3(1.28, 0.94, 0.42);
            }
        }
    }

    // Soft glowing halos around platform lamps
    for (int li = 0; li < 3; ++li) {
        vec2 lp = (li == 0) ? lamp1 : ((li == 1) ? lamp2 : lamp3);
        col += vec3(1.12, 0.72, 0.22) * exp(-length(pix - lp) / 9.5) * 0.36 * flick;
    }

    // 3-Layer Drifting Winter Snowfall (lit golden near lamps & headlight!)
    float warmSnow = exp(-length(pix - lamp1) / 20.0) + exp(-length(pix - lamp2) / 20.0)
                   + exp(-length(pix - lamp3) / 20.0) + exp(-length(pix - hlPos) / 26.0);
    for (int sl = 0; sl < 3; ++sl) {
        float fsl = float(sl);
        float sp = 10.0 + fsl * 8.0;
        vec2 cellSz = vec2(18.0 - fsl * 3.0, 18.0 - fsl * 3.0);
        vec2 q = pix + vec2(sin(iTime * (0.4 + fsl * 0.2) + pix.y * 0.05) * (3.0 + fsl), iTime * sp);
        vec2 cid = floor(q / cellSz);
        vec2 loc = mod(q, cellSz);
        if (hash12(cid + fsl * 43.1) > (0.64 - fsl * 0.06)) {
            vec2 spPos = floor(hash22(cid + 9.1) * (cellSz - 3.0)) + 1.5;
            if (length(loc - spPos) < (0.65 + fsl * 0.15)) {
                vec3 sCol = mix(vec3(0.86, 0.92, 1.00), vec3(1.22, 0.96, 0.52), clamp(warmSnow * 0.65, 0.0, 0.85));
                col = max(col, sCol * (0.55 + fsl * 0.20));
            }
        }
    }

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
