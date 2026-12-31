// Las Bodas de Caná (Juan 2:1-11)
// Warm torchlit evening courtyard in Cana of Galilee beneath a timber grapevine pergola
// and hanging lantern garlands: six large carved stone water jars ("las seis tinajas")
// shimmering with ruby wine, Jesus & Mary beside them, a servant drawing wine, the
// festive wedding banquet table with bride, groom, guests & musicians, and starry sky.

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
        p = rot * p * 2.03 + vec2(19.1, 37.3);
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
// 2. Starry Galilean Night Sky, Courtyard Walls, Arches & Cobblestone Floor
// ============================================================================

vec3 renderNightSkyAndHills(vec2 pix, vec2 grid, float floorTopY, vec2 mouse) {
    float yNorm = clamp((pix.y - floorTopY) / max(1.0, grid.y - floorTopY), 0.0, 1.0);
    vec3 skyBot = vec3(0.14, 0.12, 0.28);
    vec3 skyTop = vec3(0.04, 0.05, 0.15);
    vec3 sky = mix(skyBot, skyTop, smoothstep(0.0, 0.90, yNorm));

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(sky + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Twinkling stars in the night sky above the courtyard
    vec2 starCell = floor(pix * 0.25);
    float sr = hash12(starCell + vec2(11.7, 23.3));
    if (sr > 0.982 && length(fract(pix * 0.25) - 0.5) < 0.26) {
        float tw = 0.50 + 0.50 * sin(iTime * 2.1 + sr * 44.0);
        col += vec3(0.86, 0.92, 1.08) * tw * 0.65;
    }

    // Subtle Milky Way starlight band arcing softly across the upper night sky
    float mwBand = exp(-pow((yNorm - (0.62 + (pix.x / grid.x - 0.5) * 0.28)) * 4.2, 2.0));
    float mwN = fbm(pix * 0.035 + vec2(6.4, 12.1));
    col += vec3(0.08, 0.09, 0.19) * mwBand * smoothstep(0.35, 0.80, mwN);

    // Bright evening constellation cluster in the upper-right sky
    vec2 conBase = floor(vec2(grid.x * 0.76, grid.y * 0.88));
    for (int c = 0; c < 5; ++c) {
        float fc = float(c);
        vec2 cp = conBase + vec2(fc * 6.5, sin(fc * 1.8) * 5.0);
        if (length(pix - cp) < 0.72) {
            col += vec3(1.00, 1.02, 1.18) * (0.65 + 0.35 * sin(iTime * 2.0 + fc));
        }
    }

    // Crescent moon peeking above the left-center pergola
    vec2 moonC = floor(vec2(grid.x * 0.30 - mouse.x * 1.5, grid.y * 0.85));
    float dMoon = length(pix - moonC);
    float dShad = length(pix - (moonC + vec2(2.4, 1.0)));
    col += vec3(0.36, 0.44, 0.70) * exp(-dMoon / 16.0) * 0.22;
    if (dMoon < 5.5 && dShad > 4.8) col = vec3(1.12, 1.12, 1.00);

    // Distant Galilean hills beyond the low courtyard parapet
    float hillH = floorTopY + 34.0 + 7.0 * sin(pix.x * 0.024 + 0.9) + 3.0 * cos(pix.x * 0.06);
    if (pix.y <= hillH && pix.y >= floorTopY) {
        col = mix(vec3(0.08, 0.09, 0.16), vec3(0.14, 0.14, 0.24), smoothstep(floorTopY, hillH, pix.y));
    }

    // Distant Cana hillside cypresses & village rooftops peeking above the parapet
    for (int c = 0; c < 4; ++c) {
        float fc = float(c);
        vec2 cyP = floor(vec2(grid.x * (0.20 + fc * 0.19), floorTopY + 26.0));
        float cyY = pix.y - cyP.y;
        if (cyY >= 0.0 && cyY <= 22.0) {
            float cyW = 3.4 * sin(pow(clamp(cyY / 22.0, 0.0, 1.0), 0.72) * PI);
            if (abs(pix.x - cyP.x) <= cyW) col = vec3(0.06, 0.10, 0.11);
        }
    }
    for (int h = 0; h < 3; ++h) {
        float fh = float(h);
        vec2 hp = pix - floor(vec2(grid.x * (0.32 + fh * 0.16), floorTopY + 26.0));
        if (abs(hp.x) <= 6.0 && hp.y >= 0.0 && hp.y <= 7.0) {
            col = vec3(0.16, 0.13, 0.16);
            if (abs(hp.x) < 1.2 && abs(hp.y - 3.5) < 1.0) col = vec3(1.06, 0.74, 0.28);
        }
    }

    // Subtle shooting star in the upper-right Galilean night sky
    float shootCycle = mod(iTime * 0.16, 1.0);
    if (shootCycle < 0.18) {
        float st = shootCycle / 0.18;
        vec2 shHead = floor(vec2(grid.x * (0.84 - st * 0.15), grid.y * (0.90 - st * 0.08)));
        vec2 shTail = shHead + vec2(11.0, 6.0);
        if (sdSegment(pix, shHead, shTail) < 0.75) {
            float along = 1.0 - clamp(length(pix - shHead) / 13.0, 0.0, 1.0);
            col += vec3(1.14, 1.10, 0.94) * along * sin(st * PI) * 0.80;
        }
    }

    return col;
}

vec3 renderCourtyardArchitecture(vec2 pix, vec2 grid, float floorTopY, vec3 col) {
    // Back sandstone courtyard parapet wall & arched colonnade
    float wallTop = floorTopY + 26.0;
    if (pix.y >= floorTopY && pix.y <= wallTop) {
        float stoneN = (vnoise(pix * 0.28) - 0.5) * 0.05;
        float brickX = abs(fract(pix.x * 0.045 + floor(pix.y * 0.14) * 0.5) - 0.5);
        float brickY = abs(fract(pix.y * 0.14) - 0.5);
        vec3 wCol = mix(vec3(0.24, 0.18, 0.16), vec3(0.36, 0.26, 0.21), smoothstep(floorTopY, wallTop, pix.y));
        if (brickX < 0.04 || brickY < 0.06) wCol *= 0.76;
        if (pix.y > wallTop - 2.2) wCol = vec3(0.42, 0.32, 0.25);
        col = wCol + vec3(stoneN);
    }

    // Left & Right Stone Archway Galleries framing the wedding courtyard
    for (int side = 0; side < 2; ++side) {
        float sx = side == 0 ? 0.0 : grid.x;
        float dir = side == 0 ? 1.0 : -1.0;
        float distEdge = abs(pix.x - sx);
        if (distEdge <= 46.0 && pix.y >= floorTopY && pix.y <= grid.y * 0.84) {
            vec2 archC = vec2(side == 0 ? 22.0 : grid.x - 22.0, floorTopY + 28.0);
            vec2 ap = pix - archC;
            bool inArchOpen = (abs(ap.x) <= 13.0 && ap.y <= 0.0 && pix.y >= floorTopY) ||
                              (ap.y > 0.0 && length(ap) <= 13.0);
            if (!inArchOpen) {
                float bX = abs(fract(pix.x * 0.05 + floor(pix.y * 0.12) * 0.5) - 0.5);
                float bY = abs(fract(pix.y * 0.12) - 0.5);
                vec3 aCol = mix(vec3(0.20, 0.15, 0.14), vec3(0.34, 0.25, 0.20), smoothstep(46.0, 6.0, distEdge));
                if (bX < 0.04 || bY < 0.05) aCol *= 0.75;
                col = aCol;
            } else {
                // Warm interior glow inside the arched stone alcove
                col = mix(vec3(0.26, 0.14, 0.10), vec3(0.56, 0.30, 0.16), smoothstep(13.0, 0.0, abs(ap.x)));
            }
        }
    }

    // Cobblestone / Limestone Courtyard Floor
    if (pix.y < floorTopY) {
        float depth = clamp((floorTopY - pix.y) / floorTopY, 0.0, 1.0);
        float tileX = abs(fract(pix.x * (0.045 - depth * 0.015) + floor(pix.y * 0.08) * 0.5) - 0.5);
        float tileY = abs(fract(pix.y * 0.08) - 0.5);
        float stoneN = (vnoise(pix * 0.32) - 0.5) * 0.05;
        vec3 fCol = mix(vec3(0.28, 0.21, 0.18), vec3(0.18, 0.13, 0.13), depth) + vec3(stoneN);
        if (tileX < 0.04 || tileY < 0.06) fCol *= 0.74;

        // Festive woven crimson-and-gold courtyard carpet runner leading to the banquet
        if (pix.x >= grid.x * 0.50 && pix.x <= grid.x * 0.88 && pix.y >= 62.0 && pix.y <= 92.0) {
            vec3 rug = vec3(0.46, 0.14, 0.16);
            if (pix.y < 64.5 || pix.y > 89.5 || abs(pix.x - grid.x * 0.69) > grid.x * 0.175) {
                rug = vec3(0.76, 0.58, 0.24);
            } else if (mod(floor(pix.x * 0.25) + floor(pix.y * 0.25), 2.0) < 0.5) {
                rug = vec3(0.54, 0.18, 0.20);
            }
            fCol = mix(fCol, rug, 0.88);
        }

        // Stone steps leading into the left & right arched galleries
        if ((pix.x < 36.0 || pix.x > grid.x - 36.0) && pix.y >= floorTopY - 8.0) {
            float stepBand = mod(floor(pix.y), 3.0) < 0.8 ? 0.80 : 1.05;
            fCol = vec3(0.34, 0.26, 0.22) * stepBand;
        }

        col = fCol;
    }

    return col;
}

// ============================================================================
// 3. Timber Grapevine Pergola, Lantern Garlands & Flickering Wall Torches
// ============================================================================

vec3 renderPergolaAndTorches(vec2 pix, vec2 grid, float floorTopY, vec3 col) {
    // Timber pergola beams overhead
    float beamY = floorTopY + 56.0;
    if (abs(pix.y - beamY) <= 2.4 && pix.x >= 18.0 && pix.x <= grid.x - 18.0) {
        col = vec3(0.24, 0.15, 0.10);
    }
    for (int p = 0; p < 5; ++p) {
        float px = grid.x * (0.14 + float(p) * 0.18);
        if (abs(pix.x - px) <= 2.0 && pix.y >= floorTopY && pix.y <= beamY + 4.0) {
            col = vec3(0.22, 0.14, 0.09);
            // Festive crimson-gold ribbon tied around each timber pergola post
            if (abs(pix.y - (floorTopY + 28.0)) < 1.5) col = vec3(0.84, 0.24, 0.26);
            if (abs(pix.y - (floorTopY + 26.5)) < 0.8) col = vec3(0.96, 0.78, 0.30);
        }
    }

    // Lush grapevine canopy & hanging purple grape clusters along the pergola
    for (int v = 0; v < 14; ++v) {
        float fv = float(v);
        float vx = 28.0 + fv * ((grid.x - 56.0) / 13.0);
        float vy = beamY + 1.5 + sin(fv * 1.7) * 2.5;
        float sway = sin(iTime * 1.3 + fv * 0.9) * 0.6;
        vec2 vp = pix - floor(vec2(vx + sway, vy));
        if (sdEllipse(vp, vec2(14.0, 5.5)) < 0.0) {
            float leafN = vnoise(pix * 0.45);
            col = mix(vec3(0.10, 0.22, 0.10), vec3(0.20, 0.34, 0.14), leafN);
        }
        // Hanging purple grape clusters every other vine
        if (mod(fv, 2.0) < 0.5) {
            vec2 gp = pix - floor(vec2(vx + sway * 1.3, vy - 7.5));
            if (sdEllipse(gp, vec2(2.6, 3.8)) < 0.0) {
                col = mix(vec3(0.32, 0.12, 0.34), vec3(0.56, 0.24, 0.52), smoothstep(-3.0, 3.0, gp.y));
            }
        }
    }

    // Festive swaying oil-lantern garlands strung beneath the pergola
    for (int l = 0; l < 6; ++l) {
        float fl = float(l);
        float lx = grid.x * (0.16 + fl * 0.135);
        float sag = sin((fl + 0.5) / 6.0 * PI) * 8.0;
        float ly = beamY - 6.0 - sag;
        float flk = 0.88 + 0.12 * sin(iTime * 6.5 + fl * 2.1);
        vec2 lp = pix - floor(vec2(lx, ly));
        col += vec3(1.24, 0.78, 0.26) * exp(-length(lp) / 18.0) * 0.28 * flk;
        if (abs(lp.x) <= 1.6 && abs(lp.y) <= 2.2) {
            col = vec3(1.36, 1.08, 0.48) * flk;
        }
    }

    // Draping green olive-leaf & flower garland cord connecting the pergola posts
    if (pix.x >= grid.x * 0.14 && pix.x <= grid.x * 0.86) {
        float seg = fract((pix.x - grid.x * 0.14) / (grid.x * 0.18));
        float cordY = beamY - 2.0 - sin(seg * PI) * 6.5;
        if (abs(pix.y - cordY) < 1.1) {
            col = mod(floor(pix.x), 5.0) < 1.2 ? vec3(0.92, 0.34, 0.38) : vec3(0.16, 0.34, 0.14);
        }
    }

    // Two blazing wall torches in iron brackets on the left and right galleries
    for (int t = 0; t < 2; ++t) {
        vec2 tPos = floor(vec2(t == 0 ? 48.0 : grid.x - 48.0, floorTopY + 18.0));
        vec2 tp = pix - tPos;
        float tFlk = 0.86 + 0.14 * sin(iTime * 8.2 + float(t) * 2.7);
        if (abs(tp.x) < 0.9 && tp.y >= -5.0 && tp.y <= 0.0) col = vec3(0.24, 0.18, 0.14);
        col += vec3(1.24, 0.68, 0.20) * exp(-length(tp - vec2(0.0, 2.0)) / 22.0) * 0.34 * tFlk;
        float dFl = length((tp - vec2(sin(iTime * 5.4 + float(t)) * 0.4, 2.2)) * vec2(1.3, 0.75));
        if (dFl < 2.6) {
            col = mix(vec3(1.26, 0.62, 0.14), vec3(1.38, 1.24, 0.64), smoothstep(2.6, 0.2, dFl)) * tFlk;
        }
    }

    return col;
}

// ============================================================================
// 4. The Six Stone Water Jars ("Las Seis Tinajas") & Ruby Wine Miracle
// ============================================================================

vec3 renderSixStoneJars(vec2 pix, vec2 grid, vec3 col) {
    // Low carved stone plinth on the left-center foreground holding the 6 stone jars
    float px0 = floor(grid.x * 0.07);
    float px1 = floor(grid.x * 0.39);
    if (pix.x >= px0 && pix.x <= px1 && pix.y >= 16.0 && pix.y <= 24.0) {
        vec3 pCol = pix.y > 21.5 ? vec3(0.42, 0.34, 0.28) : vec3(0.24, 0.18, 0.17);
        if (mod(floor(pix.x), 14.0) < 1.0) pCol *= 0.80;
        col = pCol;
    }

    // Six large carved limestone water jars arranged in a staggered arc
    for (int j = 0; j < 6; ++j) {
        float fj = float(j);
        float jx = grid.x * (0.105 + fj * 0.052);
        float jy = 22.0 + mod(fj, 2.0) * 2.5;
        vec2 jp = pix - floor(vec2(jx, jy));

        // Subtle ruby-gold miracle aura rising from each jar's rim
        float rimAura = exp(-length(jp - vec2(0.0, 18.5)) / 11.0);
        float pulse = 0.85 + 0.15 * sin(iTime * 1.8 + fj * 1.1);
        col += vec3(0.92, 0.22, 0.32) * rimAura * 0.18 * pulse;

        if (jp.y >= 0.0 && jp.y <= 18.5) {
            float t = jp.y / 18.5;
            float jW = t < 0.78
                ? 3.0 + 4.4 * sin(clamp(t / 0.78, 0.0, 1.0) * PI)
                : mix(3.4, 4.1, (t - 0.78) / 0.22);
            if (abs(jp.x) <= jW) {
                float shade = smoothstep(jW, -jW, jp.x);
                float stoneN = (vnoise(pix * 0.45) - 0.5) * 0.06;
                vec3 jarCol = mix(vec3(0.32, 0.28, 0.26), vec3(0.62, 0.56, 0.50), shade) + vec3(stoneN);
                // Chiseled decorative band around the jar shoulder
                if (abs(jp.y - 12.5) < 0.75) jarCol *= 0.78;
                // Rim lip & glowing ruby wine visible at the top opening
                if (jp.y > 16.8) {
                    jarCol = abs(jp.x) < jW - 0.9
                        ? vec3(0.86, 0.14, 0.24) * pulse
                        : vec3(0.68, 0.60, 0.54);
                }
                col = jarCol;
            }
        }
    }

    // Gentle ruby-gold miracle sparkles drifting upward from the six stone jars
    for (int sp = 0; sp < 10; ++sp) {
        float fsp = float(sp);
        float life = mod(iTime * 0.28 + fsp * 0.17, 1.0);
        float sx = grid.x * (0.10 + mod(fsp * 0.048, 0.27)) + sin(iTime * 1.9 + fsp) * 2.5;
        float sy = 38.0 + life * 16.0;
        if (length(pix - floor(vec2(sx, sy))) < 0.72) {
            col += vec3(1.18, 0.44, 0.48) * sin(life * PI) * 0.85;
        }
    }

    // Small clay dipping pitcher & wooden ladle resting on the left end of the plinth
    vec2 dipP = pix - floor(vec2(grid.x * 0.08, 24.0));
    if (dipP.y >= 0.0 && dipP.y <= 4.5 && abs(dipP.x) <= 1.8) {
        col = vec3(0.64, 0.36, 0.22);
    }

    // Subtle ruby-amber wine glow reflecting on the stone plinth below the six jars
    vec2 plGlow = floor(vec2(grid.x * 0.23, 20.0));
    col += vec3(0.84, 0.20, 0.26) * exp(-length((pix - plGlow) * vec2(0.30, 1.5)) / 18.0) * 0.14;

    return col;
}

vec3 renderCourtyardFountainAndBuffet(vec2 pix, vec2 grid, float floorTopY, vec3 col) {
    // Carved stone courtyard fountain / water basin in the center-back midground
    vec2 fPos = floor(vec2(grid.x * 0.46, floorTopY - 24.0));
    vec2 fp = pix - fPos;
    if (abs(fp.x) <= 13.0 && fp.y >= 0.0 && fp.y <= 7.5) {
        float brick = mod(floor(fp.x), 4.0) < 0.8 ? 0.82 : 1.0;
        col = mix(vec3(0.28, 0.24, 0.22), vec3(0.48, 0.42, 0.38), smoothstep(13.0, -13.0, fp.x)) * brick;
    }
    if (sdEllipse(fp - vec2(0.0, 7.5), vec2(13.2, 3.2)) < 0.0) {
        float rip = 0.82 + 0.18 * sin(length(fp - vec2(0.0, 7.5)) * 1.4 - iTime * 2.5);
        col = vec3(0.22, 0.36, 0.48) * rip;
    }
    // Center stone spout column & gentle water trickle
    if (abs(fp.x) <= 2.2 && fp.y >= 7.0 && fp.y <= 15.0) {
        col = vec3(0.44, 0.38, 0.34);
    }
    if (abs(abs(fp.x) - 2.6) < 0.7 && fp.y >= 8.0 && fp.y <= 14.0) {
        col = vec3(0.54, 0.72, 0.84);
    }

    // Secondary wooden serving buffet table on the left-midground
    float bx0 = floor(grid.x * 0.14);
    float bx1 = floor(grid.x * 0.30);
    float by0 = floorTopY - 28.0;
    float by1 = floorTopY - 19.0;
    if (pix.x >= bx0 && pix.x <= bx1 && pix.y >= by0 && pix.y <= by1) {
        if (pix.y > by1 - 3.5) {
            col = vec3(0.84, 0.76, 0.64);
        } else if (abs(pix.x - (bx0 + 3.0)) < 1.5 || abs(pix.x - (bx1 - 3.0)) < 1.5) {
            col = vec3(0.28, 0.18, 0.12);
        }
    }
    // Stacked flatbreads, baskets of figs & brass water pitchers on the buffet
    for (int k = 0; k < 4; ++k) {
        float fk = float(k);
        vec2 kp = pix - floor(vec2(mix(bx0 + 6.0, bx1 - 6.0, fk / 3.0), by1));
        if (k == 0 || k == 2) {
            if (sdEllipse(kp - vec2(0.0, 1.8), vec2(3.6, 1.8)) < 0.0) {
                col = k == 0 ? vec3(0.82, 0.62, 0.34) : vec3(0.48, 0.24, 0.42);
            }
        } else {
            if (kp.y >= 0.0 && kp.y <= 5.5 && abs(kp.x) <= 1.8) {
                col = vec3(0.76, 0.56, 0.26);
            }
        }
    }

    return col;
}

// ============================================================================
// 5. Jesus, Mary, Servant, Bride, Groom, Banquet Table & Musicians
// ============================================================================

vec3 renderFigure(
    vec2 pix,
    vec2 basePos,
    float facingDir,
    vec3 tunicCol,
    vec3 mantleCol,
    bool hasVeil,
    bool hasGoblet,
    bool isJesus,
    vec3 col
) {
    float breath = sin(iTime * 1.2 + basePos.x * 0.05) * 0.35;
    vec2 p = pix - (basePos + vec2(0.0, breath * 0.3));

    if (isJesus) {
        float auraD = length((p - vec2(0.0, 20.0)) * vec2(0.95, 0.72));
        col += vec3(1.16, 0.96, 0.62) * exp(-auraD / 16.0) * 0.16;
    }

    if (p.y < -1.0 || p.y > 46.0 || abs(p.x) > 15.0) return col;

    // Robe & mantle
    if (p.y >= 0.0 && p.y <= 32.0) {
        float t = clamp(p.y / 32.0, 0.0, 1.0);
        float w = mix(6.8, 4.4, t);
        if (abs(p.x) <= w) {
            vec3 c = p.x * facingDir > 0.0 ? tunicCol : mantleCol;
            c += vec3(0.18, 0.12, 0.05) * smoothstep(-w, w, p.x * facingDir);
            col = c;
        }
    }

    // Shoulders
    if (sdEllipse(p - vec2(0.0, 30.5), vec2(5.2, 3.4)) < 0.0) {
        col = mantleCol;
    }

    // Gesturing arm / holding goblet or pitcher
    vec2 handPos = vec2(facingDir * 7.8, 25.5);
    if (sdSegment(p, vec2(facingDir * 3.0, 29.0), handPos) < 1.25) {
        col = tunicCol;
    }
    if (length(p - handPos) < 1.2) col = vec3(0.88, 0.70, 0.56);
    if (hasGoblet && sdBox(p - (handPos + vec2(0.0, 1.8)), vec2(1.1, 1.3)) < 0.0) {
        col = vec3(1.12, 0.88, 0.34);
    }

    // Head & hair/veil
    vec2 hp = p - vec2(0.0, 36.5);
    if (length(hp * vec2(1.08, 0.95)) < 3.2) {
        col = vec3(0.88, 0.70, 0.56);
    }
    if (hasVeil) {
        if (length((hp - vec2(-facingDir * 0.8, 0.5)) * vec2(0.92, 0.90)) < 3.7 &&
            (hp.y > 0.8 || hp.x * facingDir < -0.2)) {
            col = vec3(0.86, 0.82, 0.74);
        }
    } else if (length((hp - vec2(-facingDir * 0.7, 0.7)) * vec2(0.95, 0.95)) < 3.5 &&
               (hp.y > 1.2 || hp.x * facingDir < -0.4)) {
        col = vec3(0.28, 0.20, 0.15);
    }

    return col;
}

vec3 renderBanquetTableAndGuests(vec2 pix, vec2 grid, float floorTopY, vec3 col) {
    // Festive Wedding Banquet Table on the right-center courtyard
    float tx0 = floor(grid.x * 0.53);
    float tx1 = floor(grid.x * 0.88);
    float ty0 = 40.0;
    float ty1 = 56.0;

    // Seated Bride, Groom & Wedding Guests behind the banquet table
    // Festive crimson-gold draped wedding canopy behind the Bride & Groom
    float canX0 = mix(tx0 + 8.0, tx1 - 8.0, 0.16);
    float canX1 = mix(tx0 + 8.0, tx1 - 8.0, 0.58);
    float canScallop = sin(clamp((pix.x - canX0) / max(1.0, canX1 - canX0), 0.0, 1.0) * PI * 4.0) * 1.8;
    if (pix.x >= canX0 && pix.x <= canX1 && pix.y >= ty1 && pix.y <= ty1 + 25.0 + canScallop) {
        float fold = 0.88 + 0.12 * sin(pix.x * 0.55);
        vec3 canC = mix(vec3(0.42, 0.12, 0.16), vec3(0.62, 0.20, 0.24), smoothstep(ty1, ty1 + 25.0, pix.y)) * fold;
        if (abs(pix.x - canX0) < 1.3 || abs(pix.x - canX1) < 1.3 || pix.y > ty1 + 23.2 + canScallop) {
            canC = vec3(0.78, 0.60, 0.24);
        }
        col = canC;
    }

    for (int g = 0; g < 8; ++g) {
        float fg = float(g);
        float gx = mix(tx0 + 10.0, tx1 - 10.0, fg / 7.0);
        float nod = sin(iTime * 2.2 + fg * 1.4) * 0.35;
        vec2 gp = pix - floor(vec2(gx, ty1 - 2.0 + nod));
        bool isBrideOrGroom = (g == 2 || g == 3);
        vec3 gCol = g == 2 ? vec3(0.92, 0.86, 0.74)
            : (g == 3 ? vec3(0.68, 0.24, 0.28)
            : (mod(fg, 3.0) < 1.0 ? vec3(0.32, 0.42, 0.56)
            : (mod(fg, 3.0) < 2.0 ? vec3(0.48, 0.36, 0.24) : vec3(0.28, 0.44, 0.34))));
        if (gp.y >= 0.0 && gp.y <= 14.0 && abs(gp.x) <= 4.4) {
            col = gCol;
        }
        if (length(gp - vec2(0.0, 17.0)) < 2.6) {
            col = vec3(0.86, 0.70, 0.56);
        }
        // Animated raised goblet toasting on alternating guests
        if (!isBrideOrGroom && mod(fg, 2.0) < 0.5) {
            float toast = max(0.0, sin(iTime * 1.8 + fg * 1.7)) * 2.2;
            vec2 cupP = gp - vec2(3.8, 12.5 + toast);
            if (sdSegment(gp, vec2(2.5, 11.0), vec2(3.8, 12.5 + toast)) < 0.9) col = gCol;
            if (abs(cupP.x) < 1.0 && abs(cupP.y) < 1.2) col = vec3(1.12, 0.88, 0.34);
        }
        // Festive wedding floral wreath on the bride & groom
        if (isBrideOrGroom && abs(gp.y - 19.2) < 0.8 && abs(gp.x) < 2.8) {
            col = vec3(0.28, 0.54, 0.24);
        }
    }

    // Banquet table body & cream-linen tablecloth
    if (pix.x >= tx0 && pix.x <= tx1 && pix.y >= ty0 && pix.y <= ty1) {
        if (pix.y > ty1 - 6.0) {
            float fold = mod(floor(pix.x), 8.0) < 1.2 ? 0.88 : 1.0;
            col = vec3(0.94, 0.88, 0.76) * fold;
        } else if (pix.y > ty1 - 9.0) {
            col = vec3(0.42, 0.26, 0.16);
        } else if (abs(pix.x - (tx0 + 6.0)) < 2.0 || abs(pix.x - (tx1 - 6.0)) < 2.0) {
            col = vec3(0.28, 0.18, 0.12);
        }
    }

    // Golden wine goblets, loaves of bread, fruit bowls & flickering table lamps
    for (int i = 0; i < 6; ++i) {
        float fi = float(i);
        vec2 ip = pix - floor(vec2(mix(tx0 + 10.0, tx1 - 10.0, fi / 5.0), ty1));
        if (mod(fi, 2.0) < 0.5) {
            // Golden goblet with ruby wine
            if (abs(ip.x) <= 1.2 && ip.y >= 0.0 && ip.y <= 3.2) col = vec3(1.10, 0.86, 0.34);
            if (abs(ip.x) <= 0.9 && ip.y > 2.2 && ip.y <= 3.2) col = vec3(0.84, 0.14, 0.24);
        } else {
            // Bowl of pomegranates & bread
            if (sdEllipse(ip - vec2(0.0, 1.4), vec2(3.2, 1.5)) < 0.0) {
                col = i == 3 ? vec3(0.84, 0.62, 0.32) : vec3(0.74, 0.20, 0.24);
            }
        }
    }

    // Centerpiece roasted platter & olive oil cruet in front of the Bride & Groom
    vec2 ctrP = pix - floor(vec2(mix(tx0, tx1, 0.48), ty1));
    if (sdEllipse(ctrP - vec2(0.0, 1.2), vec2(4.5, 1.4)) < 0.0) {
        col = vec3(0.68, 0.44, 0.26);
    }
    if (abs(ctrP.x - 6.0) < 1.0 && ctrP.y >= 0.0 && ctrP.y <= 3.5) {
        col = vec3(0.82, 0.64, 0.28);
    }

    // Two flickering oil lamps on the banquet table
    for (int l = 0; l < 2; ++l) {
        vec2 lp = pix - floor(vec2(mix(tx0 + 24.0, tx1 - 24.0, float(l)), ty1 + 1.5));
        float flk = 0.86 + 0.14 * sin(iTime * 7.4 + float(l) * 1.9);
        col += vec3(1.22, 0.78, 0.24) * exp(-length(lp) / 14.0) * 0.24 * flk;
        if (length(lp) < 1.3) col = vec3(1.34, 1.12, 0.52) * flk;
    }

    return col;
}

vec3 renderMusiciansAndPottedTrees(vec2 pix, vec2 grid, float floorTopY, vec3 col) {
    // Wedding musician playing a wooden lyre/harp on the right side of the courtyard
    vec2 musPos = floor(vec2(grid.x * 0.91, 28.0));
    col = renderFigure(
        pix, musPos, -1.0,
        vec3(0.46, 0.28, 0.42), vec3(0.68, 0.54, 0.32),
        false, false, false, col
    );
    // Wooden lyre held in front of the musician
    vec2 lyrP = pix - (musPos + vec2(-6.5, 25.0));
    if (abs(length(lyrP) - 3.2) < 0.75 && lyrP.y > -1.0) {
        col = vec3(0.82, 0.62, 0.28);
    }

    // Two terracotta-potted pomegranate trees flanking the courtyard walls
    for (int p = 0; p < 2; ++p) {
        vec2 potBase = floor(vec2(p == 0 ? grid.x * 0.05 : grid.x * 0.95, floorTopY - 4.0));
        vec2 pp = pix - potBase;
        if (pp.y >= 0.0 && pp.y <= 7.0 && abs(pp.x) <= 3.2 + pp.y * 0.25) {
            col = vec3(0.56, 0.30, 0.20);
        }
        if (abs(pp.x) < 1.0 && pp.y > 7.0 && pp.y <= 18.0) col = vec3(0.24, 0.16, 0.12);
        vec2 crP = pp - vec2(0.0, 22.0);
        if (sdEllipse(crP, vec2(9.0, 6.5)) < 0.0) {
            col = mix(vec3(0.12, 0.24, 0.12), vec3(0.24, 0.38, 0.18), vnoise(pix * 0.42));
            if (hash12(floor(pix * 0.45)) > 0.90) col = vec3(0.88, 0.22, 0.24);
        }
    }

    // Second wedding musician playing a tambourine / frame-drum near the left archway
    vec2 mus2Pos = floor(vec2(grid.x * 0.12, floorTopY - 34.0));
    col = renderFigure(
        pix, mus2Pos, 1.0,
        vec3(0.28, 0.42, 0.38), vec3(0.62, 0.46, 0.28),
        false, false, false, col
    );
    vec2 drumP = pix - (mus2Pos + vec2(6.5, 26.0 + sin(iTime * 4.5) * 0.6));
    if (length(drumP) < 2.6) {
        col = length(drumP) > 1.8 ? vec3(0.46, 0.28, 0.16) : vec3(0.86, 0.78, 0.62);
    }

    // The Steward ("el maestresala") standing near the right end of the banquet tasting wine
    vec2 stewPos = floor(vec2(grid.x * 0.89, 54.0));
    col = renderFigure(
        pix, stewPos, -1.0,
        vec3(0.44, 0.22, 0.28), vec3(0.64, 0.50, 0.26),
        false, true, false, col
    );

    return col;
}

// ============================================================================
// 6. Floating Embers, Moths & Atmospheric Polish
// ============================================================================

vec3 renderCourtyardEmbersAndMoths(vec2 pix, vec2 grid, float floorTopY, vec3 col) {
    // Rising warm torch embers & golden dust motes across the festive courtyard
    for (int i = 0; i < 24; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.7) * grid.x + sin(iTime * 0.9 + fi) * 6.0, grid.x);
        float py = mod(hash11(fi * 4.3) * grid.y * 0.85 + iTime * (2.5 + hash11(fi * 2.1) * 2.5), grid.y * 0.85);
        if (length(pix - floor(vec2(px, py))) < 0.72) {
            float tw = 0.65 + 0.35 * sin(iTime * 2.6 + fi * 1.9);
            col += vec3(1.28, 0.88, 0.38) * tw * 0.75;
        }
    }

    // Fluttering moths dancing around the two wall torches
    for (int m = 0; m < 4; ++m) {
        float fm = float(m);
        vec2 tBase = floor(vec2(m < 2 ? 48.0 : grid.x - 48.0, floorTopY + 21.0));
        vec2 mp = tBase + vec2(sin(iTime * 3.1 + fm * 2.2) * 5.0, cos(iTime * 3.6 + fm * 1.9) * 3.0);
        if (length(pix - floor(mp)) < 0.72) {
            col += vec3(1.22, 0.96, 0.52) * 0.78;
        }
    }

    return col;
}

vec3 renderCourtyardBenchesShrubsAndGuests(vec2 pix, vec2 grid, float floorTopY, vec3 col) {
    // Potted flowering oleander & olive shrubs along the back courtyard parapet wall
    for (int s = 0; s < 5; ++s) {
        float fs = float(s);
        vec2 sPos = floor(vec2(grid.x * (0.20 + fs * 0.15), floorTopY - 3.0));
        vec2 sp = pix - sPos;
        if (sp.y >= 0.0 && sp.y <= 3.5 && abs(sp.x) <= 2.4) col = vec3(0.48, 0.28, 0.18);
        if (sdEllipse(sp - vec2(0.0, 5.5), vec2(5.5, 3.2)) < 0.0) {
            col = mix(vec3(0.11, 0.22, 0.11), vec3(0.22, 0.34, 0.16), vnoise(pix * 0.45));
            if (hash12(floor(pix * 0.5)) > 0.84) col = vec3(0.92, 0.44, 0.54);
        }
    }

    // Two joyful wedding guests conversing beside the courtyard fountain
    vec2 g1Pos = floor(vec2(grid.x * 0.37, floorTopY - 26.0));
    col = renderFigure(
        pix, g1Pos, 1.0,
        vec3(0.32, 0.38, 0.52), vec3(0.56, 0.44, 0.26),
        false, true, false, col
    );
    vec2 g2Pos = floor(vec2(grid.x * 0.55, floorTopY - 26.0));
    col = renderFigure(
        pix, g2Pos, -1.0,
        vec3(0.52, 0.28, 0.32), vec3(0.74, 0.66, 0.54),
        true, false, false, col
    );

    // Additional joyful guests conversing in the center-left courtyard
    vec2 g3Pos = floor(vec2(grid.x * 0.16, 62.0));
    col = renderFigure(
        pix, g3Pos, 1.0,
        vec3(0.28, 0.44, 0.34), vec3(0.66, 0.54, 0.32),
        false, true, false, col
    );
    vec2 g4Pos = floor(vec2(grid.x * 0.23, 64.0));
    col = renderFigure(
        pix, g4Pos, -1.0,
        vec3(0.48, 0.30, 0.44), vec3(0.76, 0.68, 0.56),
        true, false, false, col
    );

    // Lively Galilean Circle Dance in the center-midground courtyard!
    vec2 danceC = floor(vec2(grid.x * 0.38, 86.0));
    // Woven circular dance rug on the flagstones
    if (sdEllipse(pix - danceC, vec2(28.0, 10.0)) < 0.0) {
        vec3 dRug = vec3(0.38, 0.14, 0.18);
        if (sdEllipse(pix - danceC, vec2(25.0, 8.2)) > 0.0) dRug = vec3(0.76, 0.58, 0.24);
        col = mix(col, dRug, 0.82);
    }
    for (int d = 0; d < 5; ++d) {
        float fd = float(d);
        float ang = fd * (2.0 * PI / 5.0) + iTime * 0.48;
        float hop = abs(sin(iTime * 4.2 + fd * 1.3)) * 1.6;
        vec2 dPos = floor(danceC + vec2(cos(ang) * 20.0, sin(ang) * 5.5 + hop));
        vec3 tun = mod(fd, 3.0) < 1.0 ? vec3(0.72, 0.28, 0.26)
                 : (mod(fd, 3.0) < 2.0 ? vec3(0.26, 0.44, 0.58) : vec3(0.74, 0.56, 0.24));
        vec3 man = mod(fd, 2.0) < 0.5 ? vec3(0.86, 0.78, 0.64) : vec3(0.46, 0.24, 0.38);
        col = renderFigure(
            pix, dPos, cos(ang) > 0.0 ? -1.0 : 1.0,
            tun, man, mod(fd, 2.0) < 0.5, false, false, col
        );
    }

    // Two glowing courtyard fire-braziers on stone tripods flanking the dance & banquet
    for (int br = 0; br < 2; ++br) {
        vec2 brPos = floor(vec2(grid.x * (br == 0 ? 0.28 : 0.66), 92.0));
        vec2 brp = pix - brPos;
        float bFlk = 0.86 + 0.14 * sin(iTime * 7.6 + float(br) * 2.1);
        if (abs(brp.x) <= 3.5 && brp.y >= 0.0 && brp.y <= 6.5) {
            col = brp.y > 4.2 ? vec3(0.32, 0.26, 0.22) : vec3(0.20, 0.16, 0.16);
        }
        col += vec3(1.24, 0.68, 0.20) * exp(-length(brp - vec2(0.0, 8.0)) / 18.0) * 0.30 * bFlk;
        float dFl = length((brp - vec2(sin(iTime * 5.0 + float(br)) * 0.4, 8.2)) * vec2(1.2, 0.75));
        if (dFl < 2.6) {
            col = mix(vec3(1.24, 0.58, 0.14), vec3(1.38, 1.22, 0.56), smoothstep(2.6, 0.2, dFl)) * bFlk;
        }
    }

    // Extra guests seated on wooden stools in front of the banquet table & a 3rd flute musician
    for (int fg = 0; fg < 3; ++fg) {
        float ffg = float(fg);
        vec2 fgPos = floor(vec2(grid.x * (0.58 + ffg * 0.11), 24.0 + mod(ffg, 2.0) * 2.0));
        col = renderFigure(
            pix, fgPos, 1.0,
            fg == 1 ? vec3(0.34, 0.46, 0.36) : vec3(0.54, 0.34, 0.24),
            vec3(0.76, 0.66, 0.48),
            fg == 0, fg == 2, false, col
        );
    }

    // Two joyful children running/playing near the courtyard fountain
    for (int ch = 0; ch < 2; ++ch) {
        float fch = float(ch);
        float cx = grid.x * (0.43 + fch * 0.08) + sin(iTime * 2.4 + fch * 2.5) * 6.0;
        float cy = floorTopY - 30.0 + abs(sin(iTime * 4.5 + fch)) * 1.5;
        vec2 chp = pix - floor(vec2(cx, cy));
        if (abs(chp.x) <= 2.2 && chp.y >= 0.0 && chp.y <= 7.0) {
            col = ch == 0 ? vec3(0.72, 0.46, 0.24) : vec3(0.34, 0.52, 0.58);
        }
        if (length(chp - vec2(0.0, 8.6)) < 1.6) col = vec3(0.86, 0.70, 0.56);
    }

    // Carved stone courtyard bench on the lower-right foreground
    vec2 benPos = floor(vec2(grid.x * 0.72, 12.0));
    vec2 bp = pix - benPos;
    if (abs(bp.x) <= 16.0 && bp.y >= 0.0 && bp.y <= 5.5) {
        col = bp.y > 3.5 ? vec3(0.46, 0.38, 0.32) : vec3(0.26, 0.20, 0.18);
    }
    // Crimson-gold woven cushions resting on the stone bench
    if (abs(bp.x + 6.0) <= 4.0 && bp.y > 5.0 && bp.y <= 7.2) col = vec3(0.68, 0.20, 0.24);
    if (abs(bp.x - 6.0) <= 4.0 && bp.y > 5.0 && bp.y <= 7.2) col = vec3(0.78, 0.58, 0.24);

    // Ornate brass standing candelabra flanking both ends of the banquet table
    for (int c = 0; c < 2; ++c) {
        vec2 cBase = floor(vec2(grid.x * (c == 0 ? 0.51 : 0.90), 40.0));
        vec2 cp = pix - cBase;
        float flk = 0.88 + 0.12 * sin(iTime * 7.8 + float(c) * 2.3);
        if (abs(cp.x) < 0.8 && cp.y >= 0.0 && cp.y <= 15.0) col = vec3(0.78, 0.58, 0.24);
        if (abs(cp.x) <= 3.2 && abs(cp.y - 14.5) < 0.8) col = vec3(0.84, 0.64, 0.26);
        col += vec3(1.24, 0.78, 0.24) * exp(-length(cp - vec2(0.0, 16.5)) / 15.0) * 0.26 * flk;
        if (abs(cp.y - 16.5) < 1.3 && (abs(cp.x) < 1.0 || abs(abs(cp.x) - 2.6) < 0.9)) {
            col = vec3(1.36, 1.14, 0.52) * flk;
        }
    }

    // Small terracotta incense brazier near the right stone arch with rising blue-silver smoke
    vec2 incPos = floor(vec2(grid.x * 0.85, floorTopY - 12.0));
    vec2 ip = pix - incPos;
    if (ip.y >= 0.0 && ip.y <= 5.5 && abs(ip.x) <= mix(1.6, 2.8, ip.y / 5.5)) {
        col = vec3(0.48, 0.26, 0.18);
    }
    for (int sm = 0; sm < 5; ++sm) {
        float fsm = float(sm);
        float life = mod(iTime * 0.25 + fsm * 0.20, 1.0);
        vec2 smP = incPos + vec2(sin(iTime * 1.6 + life * 4.5) * 2.5, 6.0 + life * 18.0);
        if (length(pix - smP) < 1.4 + life) {
            col = mix(col, vec3(0.68, 0.72, 0.84), sin(life * PI) * 0.26);
        }
    }

    // Scattered rose & myrtle petals along the festive crimson carpet runner
    vec2 petCell = floor(pix * 0.45);
    float pr = hash12(petCell + vec2(4.2, 13.7));
    if (pix.x >= grid.x * 0.52 && pix.x <= grid.x * 0.86 && pix.y >= 64.0 && pix.y <= 90.0 &&
        pr > 0.962 && length(fract(pix * 0.45) - 0.5) < 0.28) {
        col = pr > 0.980 ? vec3(0.96, 0.36, 0.44) : vec3(0.98, 0.88, 0.62);
    }

    return col;
}

vec3 renderGalleryCarvingsAndForegroundProps(vec2 pix, vec2 grid, float floorTopY, vec3 col) {
    // Carved stone voussoirs & keystones framing both gallery archways
    for (int side = 0; side < 2; ++side) {
        vec2 archC = vec2(side == 0 ? 22.0 : grid.x - 22.0, floorTopY + 28.0);
        vec2 ap = pix - archC;
        float rA = length(ap);
        if (ap.y > 0.0 && rA > 13.0 && rA < 17.0) {
            float ang = atan(ap.y, ap.x);
            if (abs(fract(ang * 4.0) - 0.5) < 0.05) col *= 0.74;
        }
        // Hanging ivy tendrils from the top of the left & right gallery roofs
        for (int v = 0; v < 3; ++v) {
            float vx = (side == 0 ? 8.0 : grid.x - 36.0) + float(v) * 12.0;
            float vTop = grid.y * 0.84;
            float vLen = 10.0 + hash11(float(v + side * 3) * 5.1) * 10.0;
            float sway = sin(iTime * 1.4 + float(v)) * 0.8;
            if (pix.y <= vTop && pix.y >= vTop - vLen && abs(pix.x - (vx + sway)) < 1.0) {
                col = vec3(0.11, 0.22, 0.12);
            }
        }
    }

    // Small wooden wine-barrel & coiled rope tucked quietly in the bottom-left corner
    vec2 barPos = floor(vec2(grid.x * 0.045, 10.0));
    vec2 bp = pix - barPos;
    if (abs(bp.x) <= 4.2 && bp.y >= 0.0 && bp.y <= 7.5) {
        vec3 bCol = abs(bp.y - 2.0) < 0.6 || abs(bp.y - 5.5) < 0.6
            ? vec3(0.22, 0.20, 0.24)
            : mix(vec3(0.28, 0.18, 0.12), vec3(0.46, 0.30, 0.18), smoothstep(4.2, -4.2, bp.x));
        col = bCol;
    }

    // Pair of brass floor lanterns illuminating the six stone jars from the front
    for (int l = 0; l < 2; ++l) {
        vec2 lPos = floor(vec2(grid.x * (l == 0 ? 0.055 : 0.405), 14.0));
        vec2 lp = pix - lPos;
        float flk = 0.88 + 0.12 * sin(iTime * 7.2 + float(l) * 2.5);
        col += vec3(1.22, 0.78, 0.26) * exp(-length(lp - vec2(0.0, 2.5)) / 14.0) * 0.26 * flk;
        if (abs(lp.x) <= 1.8 && lp.y >= 0.0 && lp.y <= 4.5) {
            col = lp.y > 1.2 && lp.y < 3.6 && abs(lp.x) < 1.0
                ? vec3(1.36, 1.12, 0.50) * flk
                : vec3(0.32, 0.24, 0.16);
        }
    }

    // Low terracotta flowerpots with white wedding lilies along the bottom-right edge
    for (int p = 0; p < 3; ++p) {
        float fp = float(p);
        vec2 potP = pix - floor(vec2(grid.x * (0.85 + fp * 0.048), 8.0));
        if (potP.y >= 0.0 && potP.y <= 3.5 && abs(potP.x) <= 1.8) col = vec3(0.52, 0.28, 0.18);
        if (potP.y > 3.5 && potP.y <= 7.0 && abs(potP.x) < 0.6) col = vec3(0.16, 0.34, 0.16);
        if (length(potP - vec2(0.0, 7.8)) < 1.6) col = vec3(1.06, 0.98, 0.88);
    }

    // Subtle warm golden light reflection on the courtyard floor under the banquet table
    vec2 tabGlow = floor(vec2(grid.x * 0.70, 38.0));
    col += vec3(1.10, 0.68, 0.22) * exp(-length((pix - tabGlow) * vec2(0.35, 1.25)) / 24.0) * 0.14;

    // Carved stone parapet crenellations / coping stones atop both side galleries
    for (int side = 0; side < 2; ++side) {
        float sx = side == 0 ? 0.0 : grid.x;
        if (abs(pix.x - sx) <= 46.0 && pix.y > grid.y * 0.84 && pix.y <= grid.y * 0.865) {
            if (mod(floor(pix.x), 8.0) < 5.0) col = vec3(0.36, 0.28, 0.22);
        }
    }

    // Second servant carrying a clay water amphora from the fountain toward the jars
    vec2 srv2Pos = floor(vec2(grid.x * 0.30, 52.0));
    col = renderFigure(
        pix, srv2Pos, -1.0,
        vec3(0.42, 0.34, 0.24), vec3(0.56, 0.44, 0.30),
        false, false, false, col
    );
    vec2 ampP = pix - (srv2Pos + vec2(-5.5, 25.0));
    if (sdEllipse(ampP, vec2(2.0, 3.2)) < 0.0) {
        col = vec3(0.66, 0.38, 0.22);
    }

    // Fireflies blinking softly above the distant Galilean hillside cypresses
    for (int f = 0; f < 6; ++f) {
        float ff = float(f);
        vec2 fp = floor(vec2(grid.x * (0.20 + ff * 0.12) + sin(iTime * 0.9 + ff) * 4.0, floorTopY + 34.0 + mod(ff * 5.0, 12.0)));
        if (length(pix - fp) < 0.72) {
            float p = 0.35 + 0.65 * max(0.0, sin(iTime * 2.5 + ff * 2.9));
            col += vec3(0.94, 1.12, 0.46) * p * 0.70;
        }
    }

    // Small wooden serving stool beside the stone bench in the foreground
    vec2 stP = pix - floor(vec2(grid.x * 0.58, 12.0));
    if ((abs(stP.x) <= 3.5 && abs(stP.y - 3.5) < 0.8) ||
        (abs(abs(stP.x) - 2.4) < 0.7 && stP.y >= 0.0 && stP.y <= 3.5)) {
        col = vec3(0.38, 0.24, 0.15);
    }

    // Extra clay wine amphorae leaning against the left courtyard wall
    for (int a = 0; a < 3; ++a) {
        float fa = float(a);
        vec2 ap = pix - floor(vec2(grid.x * (0.08 + fa * 0.025), floorTopY - 8.0));
        if (ap.y >= 0.0 && ap.y <= 6.5 && abs(ap.x) <= mix(1.2, 2.2, sin(clamp(ap.y / 6.5, 0.0, 1.0) * PI))) {
            col = mix(vec3(0.48, 0.26, 0.16), vec3(0.68, 0.40, 0.24), smoothstep(2.2, -2.2, ap.x));
        }
    }

    // Warm golden floor pools cast onto the flagstones below the hanging pergola lanterns
    for (int l = 0; l < 6; ++l) {
        float fl = float(l);
        vec2 poolC = floor(vec2(grid.x * (0.16 + fl * 0.135), floorTopY - 10.0));
        col += vec3(1.08, 0.68, 0.22) * exp(-length((pix - poolC) * vec2(0.55, 1.65)) / 12.0) * 0.10;
    }

    // Subtle olive-branch wreaths hanging on the left & right gallery arch pillars
    for (int w = 0; w < 2; ++w) {
        vec2 wrC = floor(vec2(w == 0 ? 40.0 : grid.x - 40.0, floorTopY + 14.0));
        if (abs(length(pix - wrC) - 3.0) < 0.85) {
            col = vec3(0.18, 0.36, 0.16);
        }
    }

    // Gentle golden-white miracle light shimmer on the servant's raised goblet
    vec2 gobGlow = floor(vec2(grid.x * 0.38 - 7.8, 49.0));
    col += vec3(1.18, 0.72, 0.38) * exp(-length(pix - gobGlow) / 8.0) * 0.16;

    // Woven wicker basket overflowing with purple grapes beside the wine barrel
    vec2 grBPos = floor(vec2(grid.x * 0.095, 10.0));
    vec2 gbp = pix - grBPos;
    if (gbp.y >= 0.0 && gbp.y <= 4.2 && abs(gbp.x) <= 2.6 + gbp.y * 0.2) {
        col = vec3(0.58, 0.42, 0.24);
    }
    if (sdEllipse(gbp - vec2(0.0, 4.8), vec2(2.8, 1.6)) < 0.0) {
        col = vec3(0.46, 0.18, 0.46);
    }

    // Small carved stone courtyard birdbath / olive-oil pedestal near the right bench
    vec2 pedP = pix - floor(vec2(grid.x * 0.81, 14.0));
    if (abs(pedP.x) <= 1.4 && pedP.y >= 0.0 && pedP.y <= 5.5) col = vec3(0.38, 0.32, 0.28);
    if (sdEllipse(pedP - vec2(0.0, 6.0), vec2(3.6, 1.2)) < 0.0) col = vec3(0.46, 0.38, 0.32);

    // Subtle warm lantern reflection glints on the courtyard fountain water
    vec2 fWater = floor(vec2(grid.x * 0.46, floorTopY - 16.5));
    if (length(pix - fWater) < 8.0 && hash12(floor(pix * 0.5) + floor(iTime * 2.0)) > 0.94) {
        col += vec3(1.18, 0.84, 0.38) * 0.55;
    }

    // Extra courtyard stone planter with rosemary near the left serving buffet
    vec2 rmP = pix - floor(vec2(grid.x * 0.33, floorTopY - 26.0));
    if (rmP.y >= 0.0 && rmP.y <= 3.0 && abs(rmP.x) <= 2.0) col = vec3(0.48, 0.28, 0.18);
    if (sdEllipse(rmP - vec2(0.0, 4.5), vec2(3.8, 2.2)) < 0.0) {
        col = mix(vec3(0.14, 0.26, 0.14), vec3(0.38, 0.42, 0.64), step(0.75, vnoise(pix * 0.6)));
    }

    // Soft warm glow around the celebratory wine-tasting Steward
    vec2 stGlow = floor(vec2(grid.x * 0.89 - 7.8, 80.0));
    col += vec3(1.14, 0.84, 0.36) * exp(-length(pix - stGlow) / 10.0) * 0.12;

    // Subtle foreground cobblestone shadow border along the bottom edge
    if (pix.y < 4.0) {
        col *= 0.86 + 0.14 * (pix.y / 4.0);
    }

    // Small resting flute & olive branch on the lower-right stone bench
    vec2 flP = pix - floor(vec2(grid.x * 0.72, 18.2));
    if (sdSegment(flP, vec2(-2.5, -0.3), vec2(2.5, 0.5)) < 0.6) {
        col = vec3(0.76, 0.62, 0.34);
    }

    // Warm golden dust motes hovering gently around the wedding canopy
    for (int d = 0; d < 8; ++d) {
        float fd = float(d);
        float life = mod(iTime * 0.22 + fd * 0.14, 1.0);
        vec2 dp = floor(vec2(grid.x * (0.58 + fd * 0.025) + sin(iTime * 1.3 + fd) * 3.0, 58.0 + life * 22.0));
        if (length(pix - dp) < 0.72) {
            col += vec3(1.22, 0.96, 0.46) * sin(life * PI) * 0.70;
        }
    }

    // Subtle stone threshold step under the six stone jars plinth
    if (pix.x >= grid.x * 0.06 && pix.x <= grid.x * 0.40 && pix.y >= 13.5 && pix.y < 16.0) {
        col = vec3(0.18, 0.14, 0.14);
    }

    // Extra festive red & gold bunting pennant dots along the upper canopy rim
    if (pix.x >= grid.x * 0.58 && pix.x <= grid.x * 0.78 && abs(pix.y - 80.5) < 1.0) {
        if (mod(floor(pix.x), 4.0) < 1.5) col = vec3(1.06, 0.86, 0.36);
    }

    // Small hanging brass lantern inside each side stone gallery arch
    for (int a = 0; a < 2; ++a) {
        vec2 archLan = floor(vec2(a == 0 ? 22.0 : grid.x - 22.0, floorTopY + 34.0));
        float flk = 0.86 + 0.14 * sin(iTime * 6.9 + float(a) * 1.7);
        col += vec3(1.20, 0.76, 0.24) * exp(-length(pix - archLan) / 10.0) * 0.22 * flk;
        if (length(pix - archLan) < 1.2) col = vec3(1.34, 1.08, 0.48) * flk;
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

    float floorTopY = floor(grid.y * 0.48);

    // 1) STARRY NIGHT SKY, COURTYARD WALLS, ARCHES & COBBLESTONE FLOOR
    vec3 col = renderNightSkyAndHills(pix, grid, floorTopY, mouse);
    col = renderCourtyardArchitecture(pix, grid, floorTopY, col);

    // 2) TIMBER PERGOLA, HANGING GRAPEVINES, LANTERN GARLANDS & WALL TORCHES
    col = renderPergolaAndTorches(pix, grid, floorTopY, col);

    // 3) THE SIX STONE WATER JARS & RUBY WINE MIRACLE
    col = renderCourtyardFountainAndBuffet(pix, grid, floorTopY, col);
    col = renderSixStoneJars(pix, grid, col);

    // 4) JESUS, MARY, SERVANT & FESTIVE BANQUET TABLE WITH BRIDE, GROOM & MUSICIANS
    vec2 servantPos = floor(vec2(grid.x * 0.38, 22.0));
    col = renderFigure(
        pix, servantPos, -1.0,
        vec3(0.46, 0.38, 0.28), vec3(0.32, 0.26, 0.20),
        false, true, false, col
    );
    vec2 maryPos = floor(vec2(grid.x * 0.44, 34.0));
    col = renderFigure(
        pix, maryPos, 1.0,
        vec3(0.22, 0.32, 0.58), vec3(0.76, 0.72, 0.66),
        true, false, false, col
    );
    vec2 jesusPos = floor(vec2(grid.x * 0.49, 35.0));
    col = renderFigure(
        pix, jesusPos, -1.0,
        vec3(0.94, 0.88, 0.76), vec3(0.68, 0.22, 0.22),
        false, false, true, col
    );

    col = renderBanquetTableAndGuests(pix, grid, floorTopY, col);
    col = renderMusiciansAndPottedTrees(pix, grid, floorTopY, col);
    col = renderCourtyardBenchesShrubsAndGuests(pix, grid, floorTopY, col);
    col = renderGalleryCarvingsAndForegroundProps(pix, grid, floorTopY, col);

    // 5) TORCH EMBERS & GOLDEN MOTES
    col = renderCourtyardEmbersAndMoths(pix, grid, floorTopY, col);

    // Gentle vignette & ACES soft tone mapping
    float vig = 1.0 - smoothstep(0.44, 0.98, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.80 + 0.20 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
