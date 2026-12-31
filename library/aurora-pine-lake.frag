// Aurora Boreal en Bosque de Pinos — Pixel Art Nordic Lake Night
// Rippling emerald/cyan/violet aurora curtains reflected over a calm lake,
// layered pine forest silhouettes, cozy lit cabin window, twinkling stars, and gentle falling snow.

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
float vnoise1(float x) {
    float i = floor(x), f = fract(x);
    return mix(hash11(i), hash11(i + 1.0), f * f * (3.0 - 2.0 * f));
}
float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x),
               mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm3(vec2 p) {
    float v = 0.0, a = 0.54;
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(11.3, 19.7); a *= 0.48; }
    return v;
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}
vec3 quantize(vec3 c, vec2 pix) {
    float b = (bayer4(pix) - 0.5) / 13.0;
    return floor(clamp(c + b, 0.0, 1.0) * 13.0 + 0.5) / 13.0;
}

// Crisp layered aurora curtain evaluation for sky & lake reflection!
vec3 evalAuroraSky(vec2 uv, float time) {
    vec3 topC = vec3(0.020, 0.035, 0.095);
    vec3 midC = vec3(0.035, 0.085, 0.175);
    vec3 horC = vec3(0.065, 0.155, 0.245);
    float g = clamp((uv.y - 0.28) / 0.72, 0.0, 1.0);
    vec3 col = mix(horC, mix(midC, topC, smoothstep(0.25, 1.0, g)), smoothstep(0.0, 0.65, g));

    // Three gentle undulating aurora ribbons
    for (int i = 0; i < 3; ++i) {
        float fi = float(i);
        float baseY = 0.50 + fi * 0.11;
        float wave = sin(uv.x * (4.2 + fi * 1.4) + time * (0.20 + fi * 0.06) + fi * 2.1) * 0.075
                   + sin(uv.x * (8.5 - fi * 1.1) - time * 0.14 + fi) * 0.03;
        float dy = uv.y - (baseY + wave);
        // Sharp glowing bottom curtain edge, tall upward shimmering rays!
        float vert = dy > 0.0 ? exp(-dy * (5.5 - fi * 0.8)) : exp(dy * 32.0);
        float rays = 0.45 + 0.55 * vnoise(vec2(uv.x * (24.0 + fi * 8.0) + time * 0.18, uv.y * 2.5 - time * 0.08));
        float streak = smoothstep(0.32, 0.86, rays) * vert;

        // Color shifts from bright emerald-mint at bottom to cyan & violet-magenta at top!
        vec3 cBot = vec3(0.16, 0.96, 0.62);
        vec3 cMid = vec3(0.12, 0.78, 0.88);
        vec3 cTop = vec3(0.56, 0.28, 0.88);
        float hNorm = clamp(dy * 4.0, 0.0, 1.0);
        vec3 aCol = mix(cBot, mix(cMid, cTop, smoothstep(0.35, 1.0, hNorm)), smoothstep(0.0, 0.55, hNorm));
        col += aCol * streak * (0.58 - fi * 0.11);
    }
    return col;
}

// Procedural silhouetted Nordic spruce tree line.
float pineHeight(float x, float scale, float seed) {
    float cell = floor(x * scale);
    float fx = fract(x * scale) - 0.5;
    float h = 0.045 + hash11(cell + seed) * 0.095;
    float w = 0.42;
    // Jagged tiered pine branches
    float cone = max(0.0, 1.0 - abs(fx) / w) * h;
    float tiers = sin(cone * 130.0) * 0.008;
    return max(0.0, cone + tiers);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 250.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    float waterY = 0.29;
    vec3 col;

    if (uv.y >= waterY) {
        // Sky + Aurora
        col = evalAuroraSky(uv - vec2(mouse.x * 0.015, mouse.y * 0.01), iTime);
        col = quantize(col, pix);

        // Crisp twinkling Nordic stars + occasional shooting star above the aurora
        float hs = hash12(pix + vec2(17.1, 31.3));
        if (hs > 0.988) {
            float n = (hs - 0.988) / 0.012;
            float tw = 0.65 + 0.35 * sin(iTime * (0.6 + n) + hs * 90.0);
            col = max(col, vec3(0.85, 0.96, 1.0) * (0.45 + 0.55 * n) * tw);
        }
        // Periodic Nordic shooting star
        float sc = floor(iTime * 0.055);
        float st = fract(iTime * 0.055);
        if (st < 0.09) {
            float sp = st / 0.09;
            vec2 ss = vec2(grid.x * (0.22 + hash11(sc * 9.3) * 0.45), grid.y * (0.82 + hash11(sc * 4.7) * 0.12));
            vec2 sdir = normalize(vec2(1.0, -0.35));
            vec2 sh = floor(ss + sdir * sp * 78.0);
            vec2 sr = pix - sh;
            float sa = dot(sr, -sdir);
            if (sa >= 0.0 && sa < 13.0 && abs(dot(sr, vec2(sdir.y, -sdir.x))) < 0.65) {
                col = max(col, vec3(0.75, 1.0, 0.92) * (1.0 - sa / 13.0) * sin(sp * PI));
            }
        }

        // Distant snowy mountain ridge with aurora bounce-light & valley AO!
        float m1 = waterY + 0.075 + (1.0 - abs(fract(uv.x * 2.4 + 0.2 + mouse.x * 0.005) * 2.0 - 1.0)) * 0.12
                 + vnoise1(uv.x * 11.0 + 3.0) * 0.025;
        if (uv.y < m1) {
            float mAO = smoothstep(waterY, waterY + 0.09, uv.y);
            vec3 auroraBounce = vec3(0.06, 0.26, 0.22) * (0.45 + 0.55 * sin(uv.x * 4.2 + iTime * 0.2));
            col = uv.y > m1 - 0.014 ? (vec3(0.24, 0.34, 0.48) + auroraBounce * 0.85)
                                    : (vec3(0.045, 0.075, 0.15) * (0.45 + 0.55 * mAO) + auroraBounce * 0.22 * mAO);
        }

        // Far pine silhouette with base AO
        float pFar = waterY + 0.02 + pineHeight(uv.x + mouse.x * 0.009, 34.0, 5.1) * 0.72;
        if (uv.y < pFar) {
            float fAO = smoothstep(waterY, pFar, uv.y);
            col = mix(vec3(0.012, 0.024, 0.048), vec3(0.036, 0.078, 0.135), fAO);
        }

        // Near dark pine forest with contact AO at shoreline + aurora rim + cabin warm GI spill!
        float bay = 1.0 - exp(-pow((uv.x - 0.52) * 3.2, 2.0)) * 0.68;
        float pNear = waterY + 0.006 + pineHeight(uv.x + mouse.x * 0.015, 22.0, 17.3) * bay;
        vec2 cab = floor(vec2(grid.x * 0.73, grid.y * waterY));
        vec2 cd = pix - cab;
        float hearth = 0.90 + 0.10 * sin(iTime * 4.2 + sin(iTime * 1.9));
        float cabDist = length(cd - vec2(0.0, 3.0));
        if (uv.y < pNear) {
            float nAO = smoothstep(waterY, pNear, uv.y);
            col = (uv.y > pNear - 0.007) ? vec3(0.075, 0.220, 0.230) : mix(vec3(0.008, 0.014, 0.030), vec3(0.020, 0.038, 0.072), nAO);
            // Warm golden GI bounce from cabin hearth lighting nearby pine trunks!
            col += vec3(0.85, 0.48, 0.14) * exp(-cabDist / 16.0) * 0.55 * hearth;
        }

        // Radial atmospheric warm lantern glow around the cabin (volumetric spill in cold air!)
        col += vec3(1.00, 0.68, 0.24) * exp(-cabDist / 18.0) * 0.24 * hearth;

        // Cozy little Nordic wooden cabin with gently flickering hearth windows on right shore!
        if (cd.x >= -9.0 && cd.x <= 9.0 && cd.y >= 0.0 && cd.y <= 9.0) {
            bool roof = (cd.y > 5.0 && abs(cd.x) <= (10.5 - (cd.y - 5.0) * 2.0));
            bool wall = (cd.y <= 5.0 && abs(cd.x) <= 7.0);
            if (roof) col = (cd.y > 8.0) ? vec3(0.45, 0.64, 0.72) : vec3(0.04, 0.06, 0.12);
            if (wall) col = mix(vec3(0.018, 0.024, 0.048), vec3(0.045, 0.055, 0.095), cd.y / 5.0);
            if ((cd.x >= -5.0 && cd.x <= -3.0 || cd.x >= 2.0 && cd.x <= 4.0) && cd.y >= 2.0 && cd.y <= 3.5) {
                col = vec3(1.00, 0.84, 0.40) * hearth;
            }
        }
        // Chimney + tiny pixel smoke puffs drifting softly up
        if (abs(cd.x - 4.0) < 1.0 && cd.y >= 7.0 && cd.y <= 11.0) col = vec3(0.04, 0.05, 0.10);
        if (cd.y > 11.0 && cd.y < 24.0) {
            float sx = 4.0 + sin(cd.y * 0.35 - iTime * 0.7) * 2.2 + (cd.y - 11.0) * 0.2;
            if (abs(cd.x - sx) < 1.3 && hash12(vec2(floor(cd.y - iTime * 2.0), 3.0)) > 0.35) {
                col = mix(col, vec3(0.35, 0.44, 0.56), 0.45);
            }
        }
    } else {
        // Calm Lake Reflection of the aurora & cabin lantern light with pixel ripples!
        float depth = (waterY - uv.y) / waterY;
        float ripple = sin(uv.y * 190.0 + iTime * 1.4 + sin(uv.x * 18.0) * 2.0) * 0.008 * (0.3 + depth);
        vec2 refUv = vec2(uv.x + ripple, waterY + (waterY - uv.y) * 1.25);
        vec3 refCol = evalAuroraSky(refUv - vec2(mouse.x * 0.015, mouse.y * 0.01), iTime) * 0.68;
        // Darken shoreline reflection
        float shoreDark = smoothstep(0.0, 0.12, depth);
        col = mix(vec3(0.016, 0.032, 0.068), refCol, 0.45 + 0.45 * shoreDark);
        // Horizontal water shimmer lines
        if (sin(pix.y * 2.1 + iTime * 0.8 + hash11(pix.y) * 6.0) > 0.86) {
            col += vec3(0.04, 0.12, 0.14) * (1.0 - depth * 0.5);
        }
        // Drifting cold lake mist near shoreline
        float mist = fbm3(vec2(uv.x * 5.0 - iTime * 0.018, uv.y * 12.0)) * exp(-depth * 4.5);
        col += vec3(0.06, 0.18, 0.22) * smoothstep(0.45, 0.82, mist) * 0.55;

        // Warm golden cabin window reflection shimmering vertically in the lake!
        float cabRefDist = abs(uv.x - 0.73 + ripple * 1.4);
        if (cabRefDist < 0.014 && depth < 0.55) {
            float flicker = step(0.35, fract(pix.y * 0.37 - iTime * 0.5));
            col = mix(col, vec3(0.95, 0.72, 0.32), (1.0 - depth / 0.55) * 0.65 * flicker);
        }
        col = quantize(col, pix);

        // Cozy wooden pixel rowboat with contact AO shadow underneath + warm lantern GI halo!
        vec2 boatPos = floor(vec2(grid.x * 0.27 + sin(iTime * 0.35) * 2.0, grid.y * (waterY - 0.055) + sin(iTime * 1.1) * 0.9));
        vec2 bd = pix - boatPos;
        // Water contact AO directly under hull
        if (bd.y >= -3.0 && bd.y < -1.0 && abs(bd.x) < 6.5) col *= 0.45;
        // Warm radial lantern GI illuminating surrounding water & hull bow
        float lanDist = length(bd - vec2(5.0, 3.0));
        col += vec3(1.00, 0.74, 0.28) * exp(-lanDist / 8.5) * 0.36;
        if (bd.y >= -1.0 && bd.y <= 2.0 && abs(bd.x) <= (5.5 + bd.y * 1.1)) {
            col = bd.y > 1.0 ? vec3(0.18, 0.13, 0.11) : vec3(0.035, 0.035, 0.065);
            if (bd.x > 1.5) col += vec3(0.45, 0.28, 0.08) * (1.0 - lanDist / 9.0);
        }
        if (abs(bd.x - 5.0) < 0.8 && abs(bd.y - 3.0) < 0.8) col = vec3(1.00, 0.94, 0.58);
        if (abs(bd.y + 2.5) < 0.6 && abs(bd.x) < 7.5 && sin(bd.x * 0.9 + iTime * 1.6) > 0.1) {
            col = mix(col, vec3(0.32, 0.72, 0.70), 0.55);
        }
    }

    // Gentle slow-falling Nordic pixel snow (2 calm parallax layers)
    for (int sl = 0; sl < 2; ++sl) {
        float fl = float(sl);
        float speed = 4.5 + fl * 3.0;
        vec2 sp = pix + vec2(sin(iTime * 0.35 + pix.y * 0.04 + fl * 4.0) * 3.0, iTime * speed);
        vec2 sc = floor(sp / (18.0 - fl * 4.0));
        vec2 sf = floor(mod(sp, 18.0 - fl * 4.0));
        vec2 sr = floor(hash22(sc + fl * 31.7) * (16.0 - fl * 4.0));
        if (hash12(sc + fl * 71.3) > 0.76 && length(sf - sr) < 0.6) {
            col = max(col, vec3(0.82, 0.92, 1.0) * (0.65 + 0.25 * fl));
        }
    }

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
