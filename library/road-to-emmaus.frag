// Camino a Emaús (Lucas 24:13-35)
// Orange and violet sunset along a winding rural dirt road between swaying golden wheat
// fields, poppies, dry-stone walls and cypresses: Jesus walking in conversation with
// two disciples toward the warmly lit hillside village of Emmaus with chimney smoke.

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
        p = rot * p * 2.03 + vec2(15.2, 27.4);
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
// 2. Orange & Violet Sunset Sky, Setting Sun, Clouds & Evening Birds
// ============================================================================

vec3 renderSunsetSky(vec2 pix, vec2 grid, float horizonY, vec2 sunP) {
    float yNorm = clamp((pix.y - horizonY) / max(1.0, grid.y - horizonY), 0.0, 1.0);

    vec3 skyLow  = vec3(1.26, 0.68, 0.28);
    vec3 skyMid  = vec3(0.84, 0.36, 0.48);
    vec3 skyHigh = vec3(0.20, 0.16, 0.44);

    vec3 sky = mix(skyLow, skyMid, smoothstep(0.0, 0.38, yNorm));
    sky = mix(sky, skyHigh, smoothstep(0.34, 0.94, yNorm));

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(sky + sb, 0.0, 1.32) * 22.0 + 0.5) / 22.0;

    // Low setting sun behind the western ridge
    float sd = length(pix - sunP);
    float sa = atan(pix.y - sunP.y, pix.x - sunP.x);
    float rays = pow(max(0.0, sin(sa * 9.0 + iTime * 0.07) * 0.5 + 0.5), 4.0);
    col += vec3(1.26, 0.84, 0.38) * rays * exp(-sd / 115.0) * 0.20;
    col += vec3(1.30, 0.78, 0.34) * exp(-sd / 40.0) * 0.50;
    if (sd < 13.0) {
        float pulse = 0.96 + 0.04 * sin(iTime * 1.1);
        col = mix(vec3(1.32, 0.92, 0.42), vec3(1.42, 1.24, 0.82) * pulse, smoothstep(13.0, 2.0, sd));
    }

    // First evening stars emerging high in the violet sky
    if (yNorm > 0.52) {
        vec2 starCell = floor(pix * 0.25);
        float sr = hash12(starCell + vec2(13.1, 7.9));
        if (sr > 0.985 && length(fract(pix * 0.25) - 0.5) < 0.25) {
            float tw = 0.45 + 0.55 * sin(iTime * 2.2 + sr * 40.0);
            col += vec3(0.95, 0.92, 1.10) * tw * smoothstep(0.52, 0.90, yNorm) * 0.56;
        }
    }

    // Layered sunset clouds glowing orange-gold along their underside
    for (int c = 0; c < 6; ++c) {
        float fc = float(c);
        float cx = mod(fc * 72.0 + iTime * (1.0 + fc * 0.24), grid.x + 90.0) - 45.0;
        float cy = horizonY + 32.0 + fc * 11.5 + sin(fc * 2.1) * 4.5;
        vec2 cp = pix - floor(vec2(cx, cy));
        float dCloud = min(
            sdEllipse(cp, vec2(22.0 + fc * 2.0, 4.6)),
            min(
                sdEllipse(cp - vec2(-12.0, 1.2), vec2(12.0, 3.6)),
                sdEllipse(cp - vec2(13.0, 0.8), vec2(12.0, 3.4))
            )
        );
        if (dCloud < 0.0) {
            float underLit = smoothstep(4.5, -4.0, cp.y);
            vec3 cCol = mix(vec3(0.36, 0.24, 0.48), vec3(1.26, 0.76, 0.36), underLit);
            col = mix(col, cCol, 0.68);
        }
    }

    // Evening swallows flying home across the orange sky
    for (int b = 0; b < 5; ++b) {
        float fb = float(b);
        float bx = mod(iTime * (6.8 + fb * 1.4) + fb * 46.0, grid.x + 40.0) - 20.0;
        float by = horizonY + 20.0 + fb * 9.0 + sin(iTime * 2.1 + fb * 1.8) * 3.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 6.4 + fb * 2.0) > 0.0 ? 0.62 : -0.30;
        if (abs(bp.x) <= 2.4 && abs(bp.y - abs(bp.x) * fl) < 0.70) {
            col = vec3(0.20, 0.14, 0.24);
        }
    }

    // High wispy violet-rose cirrus streaks near the zenith
    for (int s = 0; s < 4; ++s) {
        float fs = float(s);
        float sx = mod(fs * 92.0 + iTime * 0.65, grid.x + 80.0) - 40.0;
        float sy = grid.y * (0.76 + fs * 0.05);
        vec2 sp = pix - floor(vec2(sx, sy));
        if (sdEllipse(sp, vec2(28.0, 1.8)) < 0.0) {
            col = mix(col, vec3(0.56, 0.36, 0.58), 0.32);
        }
    }

    // Subtle twilight crescent moon sliver high in the upper-right violet sky
    vec2 moonC = floor(vec2(grid.x * 0.85, grid.y * 0.86));
    float dMoon = length(pix - moonC);
    float dShad = length(pix - (moonC + vec2(-2.2, 1.0)));
    if (dMoon < 5.0 && dShad > 4.4) {
        col = vec3(1.08, 1.04, 0.94);
    }

    return col;
}

// ============================================================================
// 3. Distant Hills & Illuminated Village of Emmaus with Chimney Smoke
// ============================================================================

vec3 renderHillsAndEmmausVillage(vec2 pix, vec2 grid, float horizonY, vec2 sunP, vec3 col) {
    // Far purple-indigo Judean hills behind Emmaus
    float farH = horizonY + 12.0 + 8.0 * sin(pix.x * 0.018 + 0.7) + 3.5 * cos(pix.x * 0.044);
    if (pix.y >= horizonY - 4.0 && pix.y <= farH) {
        vec3 mCol = mix(vec3(0.32, 0.22, 0.36), vec3(0.48, 0.28, 0.38), smoothstep(horizonY, farH, pix.y));
        mCol += vec3(0.46, 0.24, 0.10) * exp(-abs(pix.x - sunP.x) / 48.0) * smoothstep(farH - 3.5, farH, pix.y);
        col = mCol;
    }

    // Mid-ground hilltop ridge where Emmaus sits (right-center)
    float midH = horizonY + 3.0 + 6.5 * sin(pix.x * 0.025 + 2.2) + 2.5 * sin(pix.x * 0.07);
    if (pix.y >= horizonY - 12.0 && pix.y <= midH) {
        float tex = (vnoise(pix * 0.18) - 0.5) * 0.04;
        col = mix(vec3(0.18, 0.14, 0.20), vec3(0.26, 0.19, 0.22), smoothstep(horizonY - 12.0, midH, pix.y)) + vec3(tex);
    }

    // Distant olive grove silhouettes & shepherd hut on the far-left & far-right ridges
    for (int g = 0; g < 6; ++g) {
        float fg = float(g);
        float gx = g < 3 ? grid.x * (0.06 + fg * 0.055) : grid.x * (0.76 + (fg - 3.0) * 0.06);
        float gy = horizonY + 2.5 + sin(gx * 0.025 + 2.2) * 3.0;
        if (sdEllipse(pix - floor(vec2(gx, gy)), vec2(6.5, 3.2)) < 0.0) {
            col = vec3(0.14, 0.16, 0.16);
        }
    }

    // Illuminated Stone Village of Emmaus perched on the right-center hill!
    float vilX0 = floor(grid.x * 0.53);
    float vilY0 = horizonY + 3.0;

    // Low stone perimeter wall & arched village gate at the road entrance
    if (pix.x >= vilX0 - 6.0 && pix.x <= vilX0 + 82.0 && pix.y >= vilY0 - 2.0 && pix.y <= vilY0 + 3.5) {
        col = vec3(0.28, 0.22, 0.22);
    }
    vec2 gateP = pix - floor(vec2(vilX0 + 18.0, vilY0));
    if (abs(gateP.x) <= 4.5 && gateP.y >= 0.0 && gateP.y <= 7.5) {
        col = (abs(gateP.x) <= 2.0 && gateP.y <= 4.5) ? vec3(1.22, 0.84, 0.36) : vec3(0.34, 0.26, 0.24);
    }

    // Tall stone synagogue / watchtower dome rising above the village rooftops
    vec2 twP = pix - floor(vec2(vilX0 + 48.0, vilY0 + 2.0));
    if (abs(twP.x) <= 4.5 && twP.y >= 0.0 && twP.y <= 14.0) {
        col = mix(vec3(0.26, 0.20, 0.22), vec3(0.46, 0.32, 0.26), smoothstep(4.5, -4.5, twP.x));
    }
    if (sdEllipse(twP - vec2(0.0, 14.2), vec2(4.4, 2.8)) < 0.0) {
        col = vec3(0.48, 0.34, 0.28);
    }

    // 7 stone houses with warm flickering windows, arched doors, chimneys & rising smoke
    for (int h = 0; h < 7; ++h) {
        float fh = float(h);
        float hx = vilX0 + fh * 11.5;
        float hy = vilY0 + 1.0 + mod(fh * 3.0, 4.0);
        float hw = h == 3 ? 6.5 : 4.8;
        float hh = h == 3 ? 11.0 : (7.0 + mod(fh, 2.0) * 2.0);
        vec2 hp = pix - floor(vec2(hx, hy));

        // Chimney on 4 of the houses + rising silver-warm smoke plumes
        if (mod(fh, 2.0) < 0.5) {
            vec2 chTop = vec2(hx + hw - 1.8, hy + hh + 2.5);
            if (abs(pix.x - chTop.x) <= 1.1 && pix.y >= hy + hh - 0.5 && pix.y <= chTop.y) {
                col = vec3(0.24, 0.18, 0.18);
            }
            for (int sm = 0; sm < 5; ++sm) {
                float fsm = float(sm);
                float life = mod(iTime * 0.22 + fsm * 0.20 + fh * 0.13, 1.0);
                vec2 smPos = chTop + vec2(sin(iTime * 1.3 + life * 4.5 + fh) * 2.5 + life * 5.0, life * 18.0);
                if (length(pix - smPos) < 1.8 + life * 1.6) {
                    col = mix(col, vec3(0.68, 0.58, 0.66), sin(life * PI) * 0.34);
                }
            }
        }

        // House stone walls & warm rim light facing the setting sun
        if (abs(hp.x) <= hw && hp.y >= 0.0 && hp.y <= hh) {
            vec3 hCol = mix(vec3(0.24, 0.18, 0.20), vec3(0.42, 0.30, 0.26), smoothstep(hw, -hw, hp.x));
            if (hp.y > hh - 1.5) hCol = vec3(0.32, 0.22, 0.20);
            // Warm glowing candlelit windows
            if (abs(hp.y - hh * 0.55) < 1.2 && (abs(hp.x + 1.5) < 1.0 || abs(hp.x - 1.8) < 1.0)) {
                float wFlk = 0.84 + 0.16 * sin(iTime * 4.2 + fh * 2.3);
                hCol = vec3(1.26, 0.88, 0.36) * wFlk;
            }
            // Warm arched doorway on the inn / center house
            if (h == 3 && abs(hp.x) < 1.6 && hp.y < 4.5) {
                hCol = vec3(1.18, 0.78, 0.32);
            }
            col = hCol;
        }
    }

    // Warm village lantern glow halo over Emmaus
    vec2 emGlowC = floor(vec2(vilX0 + 36.0, vilY0 + 6.0));
    col += vec3(1.18, 0.72, 0.28) * exp(-length((pix - emGlowC) * vec2(0.45, 1.15)) / 26.0) * 0.18;

    // Distant stone watch-cairn on the far-center hill left of Emmaus
    vec2 wcPos = floor(vec2(grid.x * 0.48, horizonY + 3.0));
    if (abs(pix.x - wcPos.x) <= 1.8 && pix.y >= wcPos.y && pix.y <= wcPos.y + 4.5) {
        col = vec3(0.28, 0.22, 0.24);
    }

    // Small distant orchard trees tucked behind the Emmaus stone wall
    for (int t = 0; t < 4; ++t) {
        float ft = float(t);
        vec2 tp = pix - floor(vec2(vilX0 + 8.0 + ft * 19.0, vilY0 + 11.0));
        if (sdEllipse(tp, vec2(4.5, 2.8)) < 0.0) {
            col = vec3(0.16, 0.18, 0.16);
        }
    }

    return col;
}

// ============================================================================
// 4. Rural Dirt Path, Golden Wheat Fields, Poppies & Stone Walls
// ============================================================================

float getRoadCenterX(float y, vec2 grid, float horizonY) {
    float t = clamp(y / max(1.0, horizonY), 0.0, 1.0);
    return mix(grid.x * 0.34, grid.x * 0.62, pow(t, 1.15)) + sin(y * 0.055) * 8.0;
}

vec3 renderFieldsAndRuralRoad(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    float fieldTopY = horizonY + 4.5 * sin(pix.x * 0.025 + 0.8) + 2.0 * cos(pix.x * 0.07);
    if (pix.y > fieldTopY && pix.y > horizonY) return col;

    float depth = clamp((fieldTopY - pix.y) / max(1.0, fieldTopY), 0.0, 1.0);
    float roadX = getRoadCenterX(pix.y, grid, horizonY);
    float roadHW = mix(3.5, 28.0, pow(depth, 0.88));
    float dRoad = abs(pix.x - roadX);
    if (pix.y > fieldTopY && dRoad > roadHW + 1.5) return col;

    // Rich golden-ochre farmland & meadow ground
    float groundN = (vnoise(pix * 0.22) - 0.5) * 0.06;
    vec3 soilFar  = vec3(0.28, 0.22, 0.16);
    vec3 soilNear = vec3(0.44, 0.34, 0.18);
    vec3 gCol = mix(soilFar, soilNear, pow(depth, 0.75)) + vec3(groundN);

    // Winding rural dirt path with sunset rim & wagon-wheel ruts
    if (dRoad < roadHW) {
        float rutA = abs(pix.x - (roadX - roadHW * 0.35));
        float rutB = abs(pix.x - (roadX + roadHW * 0.35));
        vec3 pathC = mix(vec3(0.68, 0.48, 0.30), vec3(0.52, 0.36, 0.24), smoothstep(0.0, roadHW, dRoad));
        if (rutA < 1.5 || rutB < 1.5) pathC *= 0.84;
        // Sunset golden sheen along the worn middle of the path
        pathC += vec3(0.26, 0.14, 0.04) * (1.0 - smoothstep(0.0, roadHW * 0.6, dRoad)) * (1.0 - depth * 0.4);
        // Scattered pebbles on the path
        if (hash12(floor(pix * 0.45)) > 0.965 && length(fract(pix * 0.45) - 0.5) < 0.26) {
            pathC *= 0.75;
        }
        gCol = pathC;
    }

    // Swaying Golden Wheat Fields flanking both sides of the rural road!
    if (dRoad >= roadHW + 1.5) {
        float windWave = sin(pix.x * 0.09 + pix.y * 0.08 - iTime * 2.2);
        vec2 wCell = floor(pix * vec2(0.55, 0.32));
        float wr = hash12(wCell + vec2(3.7, 11.1));
        if (wr > 0.28) {
            vec3 wheatLow  = vec3(0.46, 0.32, 0.12);
            vec3 wheatGold = vec3(0.96, 0.72, 0.28);
            vec3 wCol = mix(wheatLow, wheatGold, clamp(0.48 + 0.42 * windWave + (wr - 0.5) * 0.4, 0.0, 1.0));
            // Warm sunset backlight kissing the wheat ears
            wCol += vec3(0.24, 0.12, 0.04) * (1.0 - depth * 0.55);
            gCol = mix(gCol, wCol, 0.85);
        }

        // Red poppies & white daisies speckled among the wheat
        vec2 flCell = floor(pix * 0.35);
        float flR = hash12(flCell + vec2(19.3, 5.2));
        if (flR > 0.962 && length(fract(pix * 0.35) - 0.5) < 0.28) {
            gCol = flR > 0.980 ? vec3(0.96, 0.24, 0.22) : vec3(1.04, 0.96, 0.82);
        }
    }

    // Low dry-stone field wall bordering the left roadside
    float wallX = roadX - roadHW - 5.0;
    if (pix.y < horizonY - 10.0 && abs(pix.x - wallX) < 2.2) {
        float brick = mod(floor(pix.y), 3.0) < 0.9 ? 0.78 : 1.0;
        gCol = vec3(0.32, 0.26, 0.24) * brick;
    }

    // Rustic wooden split-rail fence along the right roadside
    float fenceX = roadX + roadHW + 4.0;
    if (pix.y < horizonY - 16.0 && abs(pix.x - fenceX) < 1.2) {
        if (mod(floor(pix.y), 10.0) < 2.2 || mod(floor(pix.x + pix.y * 0.2), 2.0) < 0.7) {
            gCol = mix(gCol, vec3(0.36, 0.24, 0.15), 0.85);
        }
    }

    // Small arched stone culvert & diagonal evening brook curving from the left field under the road
    float brookY = horizonY - 34.0 + (pix.x / grid.x) * 20.0 + sin(pix.x * 0.045) * 3.0;
    float brookW = mix(2.6, 1.3, clamp(pix.x / (grid.x * 0.72), 0.0, 1.0));
    if (pix.x < grid.x * 0.70 && abs(pix.y - brookY) < brookW + 1.2) {
        if (dRoad < roadHW + 3.0) {
            if (abs(pix.y - brookY) > 1.0) gCol = vec3(0.38, 0.30, 0.26);
        } else if (abs(pix.y - brookY) < brookW) {
            float sh = 0.82 + 0.18 * sin(pix.x * 0.3 + iTime * 2.5);
            gCol = mix(gCol, vec3(0.28, 0.34, 0.48) * sh, 0.78);
        } else {
            gCol = mix(gCol, vec3(0.18, 0.26, 0.14), 0.72);
        }
    }

    // Organic hedgerow & grassy transition along the rolling top edge of the wheat field
    if (pix.y >= fieldTopY - 3.5 && dRoad > roadHW + 2.0) {
        gCol = mix(vec3(0.18, 0.22, 0.14), vec3(0.28, 0.24, 0.16), vnoise(pix * 0.35));
    }

    return gCol;
}

// ============================================================================
// 5. Cypresses, Olive Trees, Wayside Well & Grazing Donkey
// ============================================================================

vec3 renderCypress(vec2 pix, vec2 basePos, float height, float maxW, vec3 col) {
    float cyY = pix.y - basePos.y;
    if (cyY < 0.0 || cyY > height) return col;

    float sway = sin(iTime * 1.35 + cyY * 0.08 + basePos.x * 0.1) * 0.85 * (cyY / height);
    float w = maxW * sin(pow(clamp(cyY / height, 0.0, 1.0), 0.72) * PI);
    float dx = pix.x - (basePos.x + sway);
    if (abs(dx) <= w) {
        float sunSide = smoothstep(w, -w, dx);
        vec3 cCol = mix(vec3(0.07, 0.13, 0.11), vec3(0.24, 0.28, 0.16), sunSide * 0.65);
        col = cCol;
    }
    return col;
}

vec3 renderTreesAndRoadsideProps(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Tall dark cypresses lining the rural path & village approach
    col = renderCypress(pix, floor(vec2(grid.x * 0.12, horizonY - 14.0)), 44.0, 6.5, col);
    col = renderCypress(pix, floor(vec2(grid.x * 0.22, horizonY - 8.0)),  34.0, 5.2, col);
    col = renderCypress(pix, floor(vec2(grid.x * 0.44, horizonY - 4.0)),  28.0, 4.4, col);
    col = renderCypress(pix, floor(vec2(grid.x * 0.84, horizonY - 16.0)), 48.0, 7.0, col);
    col = renderCypress(pix, floor(vec2(grid.x * 0.91, horizonY - 26.0)), 52.0, 7.5, col);

    // Gnarled Olive Tree on the foreground-left edge of the wheat field
    vec2 olBase = floor(vec2(grid.x * 0.08, 34.0));
    if (pix.y >= olBase.y && pix.y <= olBase.y + 24.0) {
        float tx = olBase.x + sin((pix.y - olBase.y) * 0.22) * 2.0;
        if (abs(pix.x - tx) < mix(2.8, 1.4, (pix.y - olBase.y) / 24.0)) {
            col = vec3(0.22, 0.16, 0.13);
        }
    }
    vec2 olCrown = olBase + vec2(0.0, 27.0);
    float sway = sin(iTime * 1.15 + pix.y * 0.1) * 0.7;
    float dCrown = min(
        sdEllipse(pix - (olCrown + vec2(sway, 0.0)), vec2(16.0, 9.0)),
        min(
            sdEllipse(pix - (olCrown + vec2(-10.0 + sway, -2.5)), vec2(9.5, 6.2)),
            sdEllipse(pix - (olCrown + vec2(10.0 + sway, -2.0)), vec2(10.0, 6.5))
        )
    );
    if (dCrown < 0.0) {
        float leafN = vnoise(pix * 0.42);
        vec3 oCol = mix(vec3(0.14, 0.22, 0.14), vec3(0.36, 0.44, 0.26), leafN);
        if (pix.x > olCrown.x) oCol += vec3(0.22, 0.14, 0.04);
        col = oCol;
    }

    // Small wayside stone well / drinking trough & clay pitcher on the right roadside
    vec2 wellC = floor(vec2(grid.x * 0.74, 34.0));
    vec2 wp = pix - wellC;
    if (abs(wp.x) <= 7.5 && wp.y >= 0.0 && wp.y <= 6.5) {
        float brick = mod(floor(wp.y), 2.5) < 0.7 ? 0.80 : 1.0;
        col = mix(vec3(0.28, 0.24, 0.22), vec3(0.48, 0.40, 0.34), smoothstep(7.5, -7.5, wp.x)) * brick;
    }
    if (sdEllipse(wp - vec2(0.0, 6.5), vec2(7.8, 2.0)) < 0.0) {
        col = vec3(0.24, 0.32, 0.42);
    }
    // Clay water pitcher resting on the well rim
    vec2 jarP = wp - vec2(-4.5, 6.8);
    if (jarP.y >= 0.0 && jarP.y <= 4.5 && abs(jarP.x) <= mix(1.2, 1.8, sin(clamp(jarP.y / 4.5, 0.0, 1.0) * PI))) {
        col = vec3(0.68, 0.40, 0.24);
    }

    // Rustic wooden milestone post & broken wagon wheel leaning near the foreground left
    vec2 msP = pix - floor(vec2(grid.x * 0.18, 26.0));
    if (abs(msP.x) <= 1.6 && msP.y >= 0.0 && msP.y <= 8.0) {
        col = vec3(0.44, 0.38, 0.34);
    }
    vec2 whC = floor(vec2(grid.x * 0.15, 22.0));
    float dWheel = abs(length(pix - whC) - 5.2);
    if (dWheel < 0.9 || (length(pix - whC) < 5.2 && (abs(pix.x - whC.x) < 0.6 || abs(pix.y - whC.y) < 0.6))) {
        col = vec3(0.32, 0.22, 0.15);
    }

    // Grazing donkey silhouette by the right wheat field edge
    vec2 donkC = floor(vec2(grid.x * 0.84, 52.0));
    vec2 dp = pix - donkC;
    if (sdEllipse(dp, vec2(4.2, 2.4)) < 0.0) col = vec3(0.28, 0.24, 0.24);
    if (sdSegment(dp, vec2(-3.0, 0.5), vec2(-5.5, -2.0)) < 1.1) col = vec3(0.26, 0.22, 0.22);
    if (abs(dp.x + 2.5) < 0.6 && dp.y >= -4.2 && dp.y < -1.0) col = vec3(0.22, 0.18, 0.18);
    if (abs(dp.x - 2.5) < 0.6 && dp.y >= -4.2 && dp.y < -1.0) col = vec3(0.22, 0.18, 0.18);

    // Second gnarled olive tree on the mid-right wheat field edge
    vec2 ol2Base = floor(vec2(grid.x * 0.89, 76.0));
    if (pix.y >= ol2Base.y && pix.y <= ol2Base.y + 18.0) {
        if (abs(pix.x - (ol2Base.x + sin((pix.y - ol2Base.y) * 0.25) * 1.4)) < 1.8) {
            col = vec3(0.22, 0.16, 0.13);
        }
    }
    vec2 ol2Crown = ol2Base + vec2(0.0, 20.0);
    if (sdEllipse(pix - ol2Crown, vec2(12.0, 6.5)) < 0.0) {
        vec3 o2C = mix(vec3(0.14, 0.22, 0.14), vec3(0.36, 0.44, 0.26), vnoise(pix * 0.42));
        if (pix.x < ol2Crown.x) o2C += vec3(0.18, 0.12, 0.04);
        col = o2C;
    }

    return col;
}

vec3 renderWheatSheavesAndHarvestCart(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Bundled golden wheat sheaves / haystacks ("gavillas de trigo") in the fields
    for (int s = 0; s < 5; ++s) {
        float fs = float(s);
        vec2 shPos = s < 3
            ? floor(vec2(grid.x * (0.09 + fs * 0.085), 62.0 + fs * 14.0))
            : floor(vec2(grid.x * (0.72 + (fs - 3.0) * 0.11), 66.0 + (fs - 3.0) * 18.0));
        vec2 sp = pix - shPos;
        if (sp.y >= 0.0 && sp.y <= 9.0) {
            float w = sp.y < 3.5 ? mix(4.8, 2.2, sp.y / 3.5) : mix(2.2, 4.2, (sp.y - 3.5) / 5.5);
            if (abs(sp.x) <= w) {
                vec3 shC = mix(vec3(0.56, 0.38, 0.14), vec3(1.02, 0.76, 0.30), smoothstep(w, -w, sp.x));
                if (abs(sp.y - 3.5) < 0.7) shC = vec3(0.38, 0.24, 0.12);
                col = shC;
            }
        }
    }

    // Wooden harvest ox-cart parked quietly on the lower-left field edge
    vec2 cartC = floor(vec2(grid.x * 0.23, 24.0));
    vec2 cp = pix - cartC;
    if (sdBox(cp - vec2(0.0, 5.0), vec2(9.5, 3.2)) < 0.0) {
        col = mix(vec3(0.28, 0.18, 0.12), vec3(0.46, 0.30, 0.18), smoothstep(2.0, 8.0, cp.y));
    }
    // Grain sacks piled in the cart bed
    if (sdEllipse(cp - vec2(-2.0, 8.5), vec2(4.5, 2.4)) < 0.0 ||
        sdEllipse(cp - vec2(3.5, 8.2), vec2(3.8, 2.2)) < 0.0) {
        col = vec3(0.76, 0.66, 0.48);
    }
    // Two wooden spoked cart wheels
    for (int w = 0; w < 2; ++w) {
        vec2 wc = cartC + vec2(w == 0 ? -5.5 : 5.5, 2.0);
        float wd = abs(length(pix - wc) - 3.4);
        if (wd < 0.8 || (length(pix - wc) < 3.4 && (abs(pix.x - wc.x) < 0.5 || abs(pix.y - wc.y) < 0.5))) {
            col = vec3(0.24, 0.16, 0.11);
        }
    }

    // Warm roadside oil-lantern post near the Emmaus village approach
    vec2 lanBase = floor(vec2(grid.x * 0.58, horizonY - 12.0));
    vec2 lp = pix - lanBase;
    float flk = 0.86 + 0.14 * sin(iTime * 6.8 + 1.1);
    if (abs(lp.x) < 0.7 && lp.y >= 0.0 && lp.y <= 9.0) col = vec3(0.24, 0.18, 0.14);
    col += vec3(1.22, 0.78, 0.28) * exp(-length(lp - vec2(0.0, 9.5)) / 12.0) * 0.24 * flk;
    if (length(lp - vec2(0.0, 9.5)) < 1.3) col = vec3(1.32, 1.06, 0.46) * flk;

    return col;
}

vec3 renderSheepFlockAndEveningMist(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Small flock of white sheep resting on the far-right hillside pasture
    for (int sh = 0; sh < 5; ++sh) {
        float fsh = float(sh);
        vec2 shp = pix - floor(vec2(grid.x * (0.81 + fsh * 0.028), horizonY - 7.0 - mod(fsh * 2.0, 5.0)));
        if (sdEllipse(shp, vec2(2.4, 1.4)) < 0.0) {
            col = vec3(0.86, 0.82, 0.76);
        }
        if (length(shp - vec2(-2.2, 0.4)) < 0.8) col = vec3(0.22, 0.18, 0.16);
    }
    // Shepherd's crook & small resting sheepdog beside the flock
    vec2 dogP = pix - floor(vec2(grid.x * 0.78, horizonY - 9.0));
    if (sdEllipse(dogP, vec2(2.0, 1.1)) < 0.0) col = vec3(0.32, 0.22, 0.16);
    if (length(dogP - vec2(1.8, 0.8)) < 0.9) col = vec3(0.28, 0.18, 0.14);

    // Soft golden-violet evening mist drifting low over the wheat field hollows
    float mistBand = exp(-abs(pix.y - (horizonY - 18.0)) / 9.0);
    float mistN = fbm(vec2(pix.x * 0.028 - iTime * 0.05, pix.y * 0.07));
    col = mix(col, vec3(0.82, 0.56, 0.52), mistBand * smoothstep(0.42, 0.82, mistN) * 0.24);

    // Tall foreground wheat stalks framing the bottom-left and bottom-right corners
    for (int fg = 0; fg < 18; ++fg) {
        float ffg = float(fg);
        float fx = fg < 9 ? grid.x * (0.02 + ffg * 0.018) : grid.x * (0.82 + (ffg - 9.0) * 0.019);
        float fy = 2.0 + mod(ffg * 5.0, 8.0);
        float sw = sin(iTime * 2.0 + ffg * 1.1) * 1.2;
        float h = 11.0 + hash11(ffg * 4.1) * 5.0;
        if (pix.y >= fy && pix.y <= fy + h && abs(pix.x - (fx + sw * ((pix.y - fy) / h))) < 0.72) {
            col = pix.y > fy + h - 3.5 ? vec3(0.98, 0.74, 0.28) : vec3(0.44, 0.32, 0.14);
        }
    }

    return col;
}

vec3 renderVineyardAndAqueduct(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Distant Roman/Judean stone aqueduct arches nestled in the far-left valley
    float aqX0 = floor(grid.x * 0.28);
    float aqX1 = floor(grid.x * 0.42);
    float aqY  = horizonY + 1.0;
    if (pix.x >= aqX0 && pix.x <= aqX1 && pix.y >= aqY && pix.y <= aqY + 6.5) {
        float archPhase = fract((pix.x - aqX0) * 0.16);
        bool inArch = (pix.y < aqY + 4.2) && (abs(archPhase - 0.5) < 0.26);
        if (!inArch) {
            col = vec3(0.32, 0.24, 0.28);
        }
    }

    // Terraced hillside vineyard rows on the far-right slope below Emmaus
    for (int r = 0; r < 3; ++r) {
        float fr = float(r);
        float vy = horizonY - 12.0 - fr * 7.0;
        for (int p = 0; p < 6; ++p) {
            float fp = float(p);
            vec2 vp = pix - floor(vec2(grid.x * (0.72 + fp * 0.042), vy));
            if (abs(vp.x) < 0.6 && vp.y >= 0.0 && vp.y <= 4.5) col = vec3(0.28, 0.18, 0.12);
            if (sdEllipse(vp - vec2(0.0, 3.8), vec2(4.2, 1.8)) < 0.0) {
                col = mix(vec3(0.16, 0.26, 0.14), vec3(0.28, 0.36, 0.18), vnoise(pix * 0.4));
            }
        }
    }

    // Small stone shepherd's watch-hut on the far-right ridge
    vec2 hutP = pix - floor(vec2(grid.x * 0.94, horizonY + 1.0));
    if (abs(hutP.x) <= 4.2 && hutP.y >= 0.0 && hutP.y <= 6.5) {
        vec3 hCol = mix(vec3(0.24, 0.19, 0.20), vec3(0.38, 0.28, 0.24), smoothstep(4.2, -4.2, hutP.x));
        if (abs(hutP.x) < 1.2 && hutP.y < 3.5) hCol = vec3(1.12, 0.74, 0.28);
        col = hCol;
    }

    return col;
}

vec3 renderRoadsideShrubsAndShadows(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Low blooming rosemary & lavender shrubs beside the wayside stone well and wall
    for (int s = 0; s < 6; ++s) {
        float fs = float(s);
        vec2 sPos = s < 3
            ? floor(vec2(grid.x * (0.30 + fs * 0.04), 16.0 + fs * 12.0))
            : floor(vec2(grid.x * (0.68 + (fs - 3.0) * 0.06), 22.0 + (fs - 3.0) * 14.0));
        vec2 sp = pix - sPos;
        if (sdEllipse(sp, vec2(4.5, 2.5)) < 0.0) {
            col = mix(vec3(0.14, 0.22, 0.14), vec3(0.28, 0.34, 0.20), vnoise(pix * 0.5));
            if (sp.y > 0.5 && hash12(floor(pix)) > 0.72) col = vec3(0.58, 0.44, 0.76);
        }
    }

    // Long warm sunset shadows cast rightward by the foreground cypresses & sheaves
    vec2 sh1 = pix - floor(vec2(grid.x * 0.16, 40.0));
    if (sdEllipse(sh1, vec2(12.0, 2.2)) < 0.0) col *= 0.76;
    vec2 sh2 = pix - floor(vec2(grid.x * 0.87, 50.0));
    if (sdEllipse(sh2, vec2(10.0, 2.0)) < 0.0) col *= 0.76;

    // Woven harvest basket & water flask resting near the olive tree
    vec2 bPos = floor(vec2(grid.x * 0.11, 32.0));
    vec2 bp = pix - bPos;
    if (bp.y >= 0.0 && bp.y <= 4.2 && abs(bp.x) <= 2.8 + bp.y * 0.2) {
        col = vec3(0.62, 0.46, 0.26);
    }

    // Foreground overhanging olive branch silhouette in the far top-left corner
    vec2 brOrigin = vec2(0.0, grid.y - 8.0);
    if (sdSegment(pix, brOrigin, vec2(26.0, grid.y - 18.0)) < 1.2) {
        col = vec3(0.16, 0.12, 0.12);
    }
    for (int l = 0; l < 5; ++l) {
        float fl = float(l);
        vec2 lp = pix - (brOrigin + vec2(5.0 + fl * 5.0, -2.0 - fl * 2.0 + sin(iTime * 1.4 + fl) * 0.5));
        if (sdEllipse(lp, vec2(4.2, 2.2)) < 0.0) {
            col = vec3(0.12, 0.18, 0.12);
        }
    }

    // Small wooden signpost at the fork of the rural path pointing toward Emmaus
    vec2 spBase = floor(vec2(grid.x * 0.54, 72.0));
    vec2 spp = pix - spBase;
    if (abs(spp.x) < 0.8 && spp.y >= 0.0 && spp.y <= 9.0) col = vec3(0.28, 0.18, 0.12);
    if (spp.x >= -1.0 && spp.x <= 5.0 && abs(spp.y - 7.5) < 1.1) col = vec3(0.42, 0.30, 0.18);

    // Warm golden wildflower clusters & clover along the lower road verge
    for (int v = 0; v < 14; ++v) {
        float fv = float(v);
        float vy = 6.0 + fv * 7.5;
        float vx = getRoadCenterX(vy, grid, horizonY) + (mod(fv, 2.0) < 0.5 ? -1.0 : 1.0) * (14.0 + mod(fv * 3.0, 8.0));
        if (length(pix - floor(vec2(vx, vy))) < 0.95) {
            col = mod(fv, 3.0) < 1.0 ? vec3(0.98, 0.32, 0.24) : vec3(1.04, 0.94, 0.68);
        }
    }

    // Subtle stone boulders flanking the wayside well & cart
    for (int b = 0; b < 4; ++b) {
        float fb = float(b);
        vec2 bPos = floor(vec2(grid.x * (0.28 + fb * 0.16), 14.0 + mod(fb * 7.0, 12.0)));
        if (sdEllipse(pix - bPos, vec2(4.2, 2.4)) < 0.0) {
            col = mix(vec3(0.22, 0.18, 0.18), vec3(0.42, 0.34, 0.28), smoothstep(-2.4, 2.4, pix.y - bPos.y));
        }
    }

    return col;
}

vec3 renderEveningPlowAndSilo(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Ancient wooden hand-plow resting quietly in the left field after the day's work
    vec2 plPos = floor(vec2(grid.x * 0.06, 18.0));
    vec2 pp = pix - plPos;
    if (sdSegment(pp, vec2(-6.0, 0.0), vec2(6.0, 2.0)) < 0.85) {
        col = vec3(0.30, 0.20, 0.13);
    }
    if (sdSegment(pp, vec2(-5.0, 0.5), vec2(-8.0, 6.5)) < 0.75) {
        col = vec3(0.34, 0.22, 0.14);
    }
    if (sdSegment(pp, vec2(4.0, 1.5), vec2(7.0, -1.5)) < 0.75) {
        col = vec3(0.36, 0.36, 0.42);
    }

    // Round stone grain silo / vineyard watchtower on the far-left ridge
    vec2 silPos = floor(vec2(grid.x * 0.04, horizonY + 1.0));
    vec2 sp = pix - silPos;
    if (abs(sp.x) <= 4.5 && sp.y >= 0.0 && sp.y <= 9.5) {
        vec3 sCol = mix(vec3(0.24, 0.18, 0.20), vec3(0.44, 0.32, 0.26), smoothstep(4.5, -4.5, sp.x));
        if (sp.y > 8.2) sCol = vec3(0.34, 0.22, 0.18);
        col = sCol;
    }

    // Tiny distant lantern-bearer silhouette near the Emmaus village gate
    vec2 lgPos = floor(vec2(grid.x * 0.56 + sin(iTime * 0.5) * 3.0, horizonY + 2.0));
    if (abs(pix.x - lgPos.x) < 0.8 && pix.y >= lgPos.y && pix.y <= lgPos.y + 3.2) {
        col = vec3(0.20, 0.14, 0.16);
    }
    if (length(pix - (lgPos + vec2(1.2, 2.0))) < 0.75) {
        col += vec3(1.22, 0.86, 0.36) * 0.85;
    }

    // Distant murmuration of evening starlings arcing above the western hills
    for (int st = 0; st < 8; ++st) {
        float fst = float(st);
        vec2 stPos = floor(vec2(
            grid.x * 0.14 + mod(iTime * 4.2 + fst * 5.0, 38.0),
            horizonY + 26.0 + sin(iTime * 1.8 + fst * 0.9) * 4.0 + mod(fst * 3.0, 7.0)
        ));
        if (length(pix - stPos) < 0.72) {
            col = vec3(0.22, 0.14, 0.24);
        }
    }

    // Carved limestone boundary pillar on the right foreground verge
    vec2 pilPos = floor(vec2(grid.x * 0.63, 16.0));
    vec2 plp = pix - pilPos;
    if (abs(plp.x) <= 2.2 && plp.y >= 0.0 && plp.y <= 7.5) {
        vec3 pCol = mix(vec3(0.28, 0.22, 0.22), vec3(0.54, 0.42, 0.34), smoothstep(2.2, -2.2, plp.x));
        if (abs(plp.y - 5.0) < 0.6) pCol *= 0.76;
        col = pCol;
    }

    // Extra cypresses framing the distant right village & left ridge
    col = renderCypress(pix, floor(vec2(grid.x * 0.07, horizonY - 2.0)), 26.0, 4.0, col);
    col = renderCypress(pix, floor(vec2(grid.x * 0.72, horizonY - 3.0)), 30.0, 4.6, col);

    return col;
}

vec3 renderForegroundWheatAndMoths(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Rich red poppy & golden wheat-ear clusters in the lower-left and lower-right corners
    for (int p = 0; p < 12; ++p) {
        float fp = float(p);
        float px = p < 6 ? grid.x * (0.04 + fp * 0.032) : grid.x * (0.76 + (fp - 6.0) * 0.036);
        float py = 4.0 + mod(fp * 5.0, 14.0);
        float sw = sin(iTime * 1.9 + fp * 1.3) * 0.8;
        if (pix.y >= py && pix.y <= py + 5.0 && abs(pix.x - (px + sw * ((pix.y - py) / 5.0))) < 0.65) {
            col = vec3(0.26, 0.34, 0.14);
        }
        if (length(pix - floor(vec2(px + sw, py + 5.2))) < 1.1) {
            col = mod(fp, 2.0) < 0.5 ? vec3(0.96, 0.24, 0.20) : vec3(1.02, 0.82, 0.30);
        }
    }

    // Fluttering twilight moths near the roadside lantern & wayside well
    for (int m = 0; m < 4; ++m) {
        float fm = float(m);
        vec2 mBase = m < 2
            ? floor(vec2(grid.x * 0.58, horizonY - 3.0))
            : floor(vec2(grid.x * 0.74, 42.0));
        vec2 mp = mBase + vec2(sin(iTime * 2.8 + fm * 2.1) * 4.0, cos(iTime * 3.4 + fm * 1.7) * 2.5);
        if (length(pix - floor(mp)) < 0.72) {
            col += vec3(1.16, 0.96, 0.58) * 0.72;
        }
    }

    // Subtle warm golden sunset sparkles on the evening brook
    float brookY = horizonY - 34.0 + (pix.x / grid.x) * 20.0 + sin(pix.x * 0.045) * 3.0;
    if (pix.x < grid.x * 0.70 && abs(pix.y - brookY) < 1.5 && abs(pix.x - getRoadCenterX(pix.y, grid, horizonY)) > 16.0) {
        vec2 bCell = floor(pix * 0.4);
        if (hash12(bCell + vec2(floor(iTime * 2.0), 5.1)) > 0.975) {
            col += vec3(1.18, 0.82, 0.36) * 0.70;
        }
    }

    // Grass tufts & golden straw clusters along the foreground dirt road edges
    for (int gt = 0; gt < 16; ++gt) {
        float fgt = float(gt);
        float gy = 4.0 + fgt * 6.0;
        float gx = getRoadCenterX(gy, grid, horizonY) + (mod(fgt, 2.0) < 0.5 ? -1.0 : 1.0) * (22.0 - fgt * 0.7);
        float sw = sin(iTime * 1.7 + fgt * 1.2) * 0.6;
        if (pix.y >= gy && pix.y <= gy + 3.5 && abs(pix.x - (gx + sw)) < 0.65) {
            col = vec3(0.36, 0.28, 0.14);
        }
    }

    // Distant twilight glow reflecting softly on the wayside stone well water
    vec2 wellWaterC = floor(vec2(grid.x * 0.74, 40.5));
    if (length(pix - wellWaterC) < 3.5) {
        col += vec3(0.24, 0.16, 0.08) * (0.7 + 0.3 * sin(iTime * 2.0));
    }

    // Drifting golden wheat chaff & dandelion seeds catching the sunset light
    for (int ch = 0; ch < 14; ++ch) {
        float fch = float(ch);
        float cx = mod(hash11(fch * 6.7) * grid.x + iTime * (3.2 + hash11(fch * 2.3) * 1.5), grid.x);
        float cy = 8.0 + mod(hash11(fch * 9.1) * (horizonY - 12.0) + sin(iTime * 1.5 + fch) * 4.0, horizonY - 12.0);
        if (length(pix - floor(vec2(cx, cy))) < 0.72) {
            col += vec3(1.22, 0.96, 0.48) * 0.62;
        }
    }

    // Warm sunset rim-light on the wooden cartwheel & ox-cart edge
    vec2 cartGlow = floor(vec2(grid.x * 0.23, 27.0));
    if (length(pix - cartGlow) < 6.0) {
        col += vec3(0.14, 0.08, 0.03);
    }

    // Small resting clay amphora beside the wayside boundary pillar
    vec2 amP = pix - floor(vec2(grid.x * 0.65, 16.0));
    if (amP.y >= 0.0 && amP.y <= 3.8 && abs(amP.x) <= 1.4) {
        col = vec3(0.58, 0.34, 0.20);
    }

    // Warm brazier glow beside the Emmaus inn gate
    vec2 brP = floor(vec2(grid.x * 0.53 + 15.0, horizonY + 1.5));
    if (length(pix - brP) < 1.2) {
        col += vec3(1.24, 0.72, 0.22) * (0.85 + 0.15 * sin(iTime * 7.0));
    }

    return col;
}

// ============================================================================
// 6. The Three Figures Walking Toward Emmaus (Jesus & Two Disciples)
// ============================================================================

vec3 renderTraveler(
    vec2 pix,
    vec2 basePos,
    float scale,
    vec3 tunicCol,
    vec3 cloakCol,
    float stridePhase,
    bool hasStaff,
    bool isJesus,
    vec3 col
) {
    float bob = abs(sin(iTime * 2.4 + stridePhase)) * 0.55 * scale;
    vec2 p = (pix - (basePos + vec2(0.0, bob))) / max(0.22, scale);

    // Soft ground shadow stretched rightward from the setting sun
    vec2 shP = p - vec2(6.0, 0.0);
    if (sdEllipse(shP, vec2(8.5, 2.2)) < 0.0) {
        col *= 0.68;
    }

    // Very subtle serene golden rim-glow around Jesus
    if (isJesus) {
        float auraD = length((p - vec2(0.0, 14.0)) * vec2(0.95, 0.72));
        col += vec3(1.14, 0.88, 0.44) * exp(-auraD / 13.5) * 0.14;
    }

    if (p.y < -1.0 || p.y > 34.0 || abs(p.x) > 10.0) return col;

    // Walking legs/sandals
    float legOff = sin(iTime * 2.4 + stridePhase) * 1.4;
    if (p.y >= 0.0 && p.y <= 5.0) {
        if (abs(p.x - (-1.8 + legOff)) < 1.1 || abs(p.x - (1.8 - legOff)) < 1.1) {
            col = vec3(0.24, 0.18, 0.14);
        }
    }

    // Tunic & traveling cloak
    if (p.y >= 4.0 && p.y <= 24.0) {
        float t = clamp((p.y - 4.0) / 20.0, 0.0, 1.0);
        float w = mix(5.2, 3.8, t) + sin(iTime * 2.2 + p.y * 0.25 + stridePhase) * 0.3 * (1.0 - t);
        if (abs(p.x) <= w) {
            vec3 c = p.x > 0.0 ? cloakCol : tunicCol;
            // Warm orange sunset rim kissing the left side
            c += vec3(0.28, 0.14, 0.04) * smoothstep(w, -w, p.x);
            // Subtle woven belt & hem stripe
            if (abs(p.y - 13.0) < 0.8) c *= 0.78;
            if (p.y < 5.5) c = mix(c, vec3(0.84, 0.72, 0.48), 0.35);
            col = c;
        }
    }

    // Small travel satchel slung at the hip of the two disciples
    if (!isJesus && sdBox(p - vec2(3.2, 12.0), vec2(1.8, 2.2)) < 0.0) {
        col = vec3(0.30, 0.20, 0.14);
    }

    // Gesturing hand in lively conversation
    vec2 handP = vec2(isJesus ? 4.2 : -4.0, 17.5 + sin(iTime * 2.0 + stridePhase) * 0.6);
    if (length(p - handP) < 1.1) {
        col = vec3(0.86, 0.68, 0.54);
    }

    // Shoulders
    if (sdEllipse(p - vec2(0.0, 22.5), vec2(4.4, 2.8)) < 0.0) {
        col = cloakCol + vec3(0.12, 0.06, 0.02);
    }

    // Walking staff
    if (hasStaff) {
        vec2 stBot = vec2(-5.5, 0.0);
        vec2 stTop = vec2(-4.8, 25.0);
        if (sdSegment(p, stBot, stTop) < 0.72) {
            col = vec3(0.32, 0.22, 0.14);
        }
    }

    // Head & hair
    vec2 hp = p - vec2(0.0, 27.5);
    if (length(hp * vec2(1.05, 0.95)) < 2.6) {
        col = vec3(0.86, 0.68, 0.54);
    }
    if (length(hp - vec2(0.2, 0.6)) < 2.8 && hp.y > 0.5) {
        col = vec3(0.28, 0.20, 0.15);
    }

    return col;
}

// ============================================================================
// 7. Evening Fireflies, Sunset Dust Motes & Atmospheric Polish
// ============================================================================

vec3 renderEveningMotesAndFireflies(vec2 pix, vec2 grid, float horizonY, vec3 col) {
    // Golden sunset dust motes drifting across the rural road & wheat
    for (int m = 0; m < 24; ++m) {
        float fm = float(m);
        float mx = mod(hash11(fm * 7.3) * grid.x + iTime * (2.0 + hash11(fm * 3.1) * 1.8), grid.x);
        float my = mod(hash11(fm * 4.9) * horizonY + sin(iTime * 0.9 + fm) * 3.0, horizonY);
        if (length(pix - floor(vec2(mx, my))) < 0.72) {
            float tw = 0.60 + 0.40 * sin(iTime * 2.2 + fm * 1.7);
            col += vec3(1.26, 0.90, 0.42) * tw * 0.62;
        }
    }

    // Early evening fireflies blinking gently among the foreground wheat stalks
    for (int f = 0; f < 10; ++f) {
        float ff = float(f);
        float fx = grid.x * (0.06 + ff * 0.095) + sin(iTime * 0.8 + ff * 2.4) * 6.0;
        float fy = 10.0 + hash11(ff * 8.7) * 36.0 + cos(iTime * 1.2 + ff * 1.9) * 2.5;
        if (length(pix - floor(vec2(fx, fy))) < 0.72) {
            float pulse = 0.30 + 0.70 * max(0.0, sin(iTime * 2.6 + ff * 3.1));
            col += vec3(0.98, 1.12, 0.44) * pulse * 0.78;
        }
    }

    return col;
}

// ============================================================================
// 8. Main Shader Entry
// ============================================================================

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 232.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);

    float horizonY = floor(grid.y * 0.54);
    vec2 sunP = floor(vec2(grid.x * 0.24 - mouse.x * 2.5, horizonY + 8.0));

    // 1) ORANGE & VIOLET SUNSET SKY, CLOUDS, BIRDS & EMMAUS VILLAGE
    vec3 col = renderSunsetSky(pix, grid, horizonY, sunP);
    col = renderHillsAndEmmausVillage(pix, grid, horizonY, sunP, col);

    // 2) RURAL DIRT ROAD, GOLDEN WHEAT FIELDS, POPPIES & STONE WALL
    col = renderFieldsAndRuralRoad(pix, grid, horizonY, col);

    // 3) CYPRESSES, OLIVE TREES, WAYSIDE WELL, CART, SHEAVES & DONKEY
    col = renderVineyardAndAqueduct(pix, grid, horizonY, col);
    col = renderTreesAndRoadsideProps(pix, grid, horizonY, col);
    col = renderWheatSheavesAndHarvestCart(pix, grid, horizonY, col);
    col = renderRoadsideShrubsAndShadows(pix, grid, horizonY, col);
    col = renderEveningPlowAndSilo(pix, grid, horizonY, col);
    col = renderSheepFlockAndEveningMist(pix, grid, horizonY, col);
    col = renderForegroundWheatAndMoths(pix, grid, horizonY, col);

    // 4) THE THREE FIGURES WALKING TOGETHER TOWARD EMMAUS (Continuous Perspective Loop)
    float walkProgress = fract(iTime * 0.032 + 0.30);
    if (walkProgress < 0.97) {
        float walkY = mix(6.0, horizonY + 0.5, pow(walkProgress, 0.82));
        float walkScale = mix(1.18, 0.26, pow(walkProgress, 0.85));
        float walkCenterX = getRoadCenterX(min(walkY, horizonY), grid, horizonY);
        float spread = 11.5 * walkScale;

        // Left disciple (Cleopas) with walking staff
        col = renderTraveler(
            pix, floor(vec2(walkCenterX - spread, walkY + 2.0 * walkScale)), walkScale,
            vec3(0.46, 0.26, 0.20), vec3(0.36, 0.24, 0.18),
            0.0, true, false, col
        );
        // Jesus in the center-right
        col = renderTraveler(
            pix, floor(vec2(walkCenterX + 1.0 * walkScale, walkY + 3.0 * walkScale)), walkScale,
            vec3(0.94, 0.88, 0.76), vec3(0.76, 0.68, 0.58),
            1.2, false, true, col
        );
        // Right disciple
        col = renderTraveler(
            pix, floor(vec2(walkCenterX + spread, walkY)), walkScale,
            vec3(0.24, 0.30, 0.44), vec3(0.48, 0.38, 0.24),
            2.4, false, false, col
        );
    }

    // 5) SUNSET DUST MOTES & FIREFLIES
    col = renderEveningMotesAndFireflies(pix, grid, horizonY, col);

    // Gentle vignette & ACES soft tone mapping
    float vig = 1.0 - smoothstep(0.44, 0.98, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.82 + 0.18 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
