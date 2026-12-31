// Atardecer Synthwave en la Playa — Pixel Art Vaporwave Sunset Ocean
// Striped retro sun sinking over a sparkling pixel ocean, silhouetted swaying palm trees
// framing left & right shores, dreamy violet/peach sunset clouds, and emerging twilight stars.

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(12.3, 7.1); a *= 0.48; }
    return v;
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}
vec3 quantize(vec3 c, vec2 pix) {
    float b = (bayer4(pix) - 0.5) / 14.0;
    return floor(clamp(c + b, 0.0, 1.0) * 14.0 + 0.5) / 14.0;
}

// Procedural pixel-art palm tree silhouette (curved trunk + 6 gently swaying drooping fronds!).
bool onPalmTree(vec2 pix, vec2 base, float height, float bend, float flip, float time) {
    vec2 d = pix - base;
    d.x *= flip;
    float sway = sin(time * 0.9 + base.x * 0.05) * 2.4;

    // Curved trunk
    if (d.y >= 0.0 && d.y <= height) {
        float t = d.y / height;
        float tx = bend * t * t + sway * t * t * 0.4;
        float halfW = mix(4.2, 1.6, t);
        if (abs(d.x - tx) <= halfW) return true;
    }

    // Crown center + cute pixel coconuts hanging right under the fronds!
    vec2 crown = vec2(bend + sway * 0.4, height);
    vec2 cd = d - crown;
    float cr = length(cd);
    if (cr < 4.0) return true;
    if (length(cd - vec2(-3.0, -3.5)) < 2.2 || length(cd - vec2(2.8, -3.2)) < 2.1) return true;

    // 7 lush sweeping arched tropical palm fronds fanning out all around the crown!
    float angles[7]  = float[7](-2.85, -2.25, -1.55, -0.70, 0.20, 0.90, 1.75);
    float lengths[7] = float[7](46.0,  54.0,  48.0,  56.0, 52.0, 46.0, 40.0);
    for (int i = 0; i < 7; ++i) {
        float ang = angles[i] + sin(time * 0.95 + float(i) * 1.1) * 0.045;
        vec2 dir = vec2(cos(ang), sin(ang) * 0.72 + 0.32);
        dir = normalize(dir);
        float along = dot(cd, dir);
        if (along > 0.0 && along < lengths[i]) {
            float ft = along / lengths[i];
            vec2 archPt = dir * along + vec2(0.0, -ft * ft * 24.0);
            vec2 perpVec = cd - archPt;
            float dist = length(perpVec);
            float leafTooth = 3.8 + sin(along * 1.25) * 1.8;
            float thickness = mix(2.6, 0.8, ft) + (perpVec.y < 0.0 ? leafTooth * (1.0 - ft * 0.55) : 0.0);
            if (dist < thickness) return true;
        }
    }
    return false;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 230.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    float seaY = floor(grid.y * 0.35);
    vec2 sunPos = floor(vec2(grid.x * 0.50 - mouse.x * 4.0, seaY + 34.0 - mouse.y * 2.0));
    float sunR = 36.0;

    vec3 col;
    if (pix.y >= seaY) {
        // Dreamy Synthwave sunset sky: deep violet zenith -> magenta -> coral-peach horizon!
        float gy = clamp((pix.y - seaY) / max(1.0, grid.y - seaY), 0.0, 1.0);
        vec3 cTop = vec3(0.08, 0.04, 0.22);
        vec3 cMid = vec3(0.46, 0.14, 0.48);
        vec3 cLow = vec3(0.98, 0.42, 0.44);
        vec3 cHor = vec3(1.00, 0.72, 0.44);
        col = mix(cHor, cLow, smoothstep(0.0, 0.22, gy));
        col = mix(col, cMid, smoothstep(0.18, 0.58, gy));
        col = mix(col, cTop, smoothstep(0.52, 1.0, gy));

        // Retro striped glowing sun!
        float sd = length(pix - sunPos);
        col += vec3(1.00, 0.48, 0.38) * exp(-sd / 58.0) * 0.45;
        if (sd <= sunR) {
            float sy = (pix.y - (sunPos.y - sunR)) / (2.0 * sunR); // 0 bottom -> 1 top
            // Iconic horizontal vaporwave scanline cutouts on the lower half of the sun!
            bool cutout = false;
            if (sy < 0.52) {
                float band = fract(sy * 12.0 - iTime * 0.12);
                cutout = band < mix(0.48, 0.10, sy / 0.52);
            }
            if (!cutout) {
                vec3 sunCol = mix(vec3(1.00, 0.24, 0.52), vec3(1.00, 0.94, 0.42), smoothstep(0.08, 0.88, sy));
                col = sunCol;
            }
        }

        // 2D Raytraced Crepuscular God Rays radiating out from the sun & occluded by clouds!
        vec2 toSun = sunPos - pix;
        float sunDistPx = length(toSun);
        if (sunDistPx > sunR * 0.8 && sunDistPx < 220.0) {
            float rayOcc = 0.0;
            vec2 rStep = toSun / 7.0;
            for (int k = 1; k <= 6; ++k) {
                vec2 su = (pix + rStep * float(k)) / grid;
                float sgy = clamp((su.y * grid.y - seaY) / max(1.0, grid.y - seaY), 0.0, 1.0);
                float scl = fbm3(vec2(su.x * 4.2 + iTime * 0.008, su.y * 8.0) + vec2(1.7, 3.2));
                rayOcc += smoothstep(0.35, 0.56, scl * smoothstep(0.18, 0.52, sgy) * smoothstep(0.92, 0.58, sgy));
            }
            float godRay = exp(-rayOcc * 0.72) * exp(-sunDistPx / 115.0) * smoothstep(220.0, 70.0, sunDistPx);
            float rayBeams = 0.6 + 0.4 * sin(atan(toSun.y, toSun.x) * 14.0 + iTime * 0.2);
            col += vec3(1.00, 0.66, 0.42) * godRay * rayBeams * 0.45;
        }

        // Soft pastel sunset pixel clouds with sunlit golden underside rim & deep shadowed core!
        float cl = fbm3(vec2(uv.x * 4.2 + iTime * 0.008, uv.y * 8.0) + vec2(1.7, 3.2));
        float cloudEnv = smoothstep(0.18, 0.52, gy) * smoothstep(0.92, 0.58, gy);
        if (cl * cloudEnv > 0.36 && sd > sunR * 0.85) {
            float t = smoothstep(0.36, 0.62, cl * cloudEnv);
            // Sunlit bottom rim glow (2D light direction from sunPos!)
            float clBelow = fbm3(vec2(uv.x * 4.2 + iTime * 0.008, (uv.y - 0.016) * 8.0) + vec2(1.7, 3.2));
            float sunRim = clamp((cl - clBelow) * 3.2, 0.0, 1.0) * exp(-sd / 140.0);
            vec3 clCol = mix(vec3(1.00, 0.70, 0.56), vec3(0.24, 0.10, 0.34), t);
            clCol += vec3(1.00, 0.88, 0.56) * sunRim * 0.85;
            col = mix(col, clCol, 0.88);
        }

        col = quantize(col, pix);

        // Emerging twilight stars in the violet zenith!
        float hs = hash12(pix + vec2(13.1, 41.7));
        if (gy > 0.55 && hs > 0.988) {
            float n = (hs - 0.988) / 0.012;
            float tw = 0.65 + 0.35 * sin(iTime * (0.6 + n) + hs * 70.0);
            col = max(col, vec3(1.0, 0.95, 0.98) * smoothstep(0.55, 0.82, gy) * tw);
        }

        // Flock of 3 tiny retro coastal birds gliding serenely across the sunset sky!
        for (int b = 0; b < 3; ++b) {
            float fb = float(b);
            vec2 bp = floor(vec2(mod(iTime * 7.0 + fb * 11.0 + 90.0, grid.x + 30.0) - 15.0,
                                 seaY + 46.0 + fb * 5.0 + sin(iTime * 1.1 + fb * 1.6) * 2.5));
            vec2 bd = pix - bp;
            bool up = mod(floor(iTime * 2.8 + fb * 1.3), 2.0) < 0.5;
            float wy = up ? abs(bd.x) * 0.5 : -abs(bd.x) * 0.35;
            if (abs(bd.x) <= 2.5 && abs(bd.y - floor(wy + 0.5)) < 0.6) {
                col = vec3(0.14, 0.05, 0.22);
            }
        }

        // Distant purple island silhouette + tiny drifting yacht on the far horizon
        float isl = seaY + 7.0 * exp(-pow((uv.x - 0.22) * 14.0, 2.0)) + 5.0 * exp(-pow((uv.x - 0.80) * 16.0, 2.0));
        if (pix.y < isl) col = vec3(0.16, 0.07, 0.24);
        vec2 yPos = floor(vec2(mod(grid.x * 0.66 - iTime * 1.2, grid.x), seaY + 1.0));
        vec2 yd = pix - yPos;
        if ((yd.y >= 0.0 && yd.y <= 1.0 && abs(yd.x) <= 4.0) || (yd.y >= 2.0 && yd.y <= 6.0 && yd.x >= 0.0 && yd.x <= 6.0 - yd.y)) {
            col = vec3(0.12, 0.04, 0.20);
        }
    } else {
        // Sparkling pixel Synthwave Ocean reflecting the golden-magenta sun!
        float depth = (seaY - pix.y) / max(1.0, seaY);
        col = mix(vec3(0.34, 0.12, 0.42), vec3(0.08, 0.04, 0.20), depth);

        // Gentle cyan-violet pixel ocean wave bands
        float wave = sin(pix.x * 0.12 + pix.y * 0.65 + iTime * 0.9 + sin(pix.y * 0.25) * 2.5);
        if (wave > 0.72) col += vec3(0.10, 0.06, 0.18) * (1.0 - depth * 0.5);

        // Wide shimmering golden-pink sun reflection path!
        float sunDist = abs(pix.x - sunPos.x + sin(pix.y * 0.42 + iTime * 1.1) * (3.0 + depth * 12.0));
        float pathW = mix(sunR * 0.95, sunR * 1.55, depth);
        if (sunDist < pathW) {
            float core = 1.0 - sunDist / pathW;
            float glint = sin(pix.y * 1.35 - iTime * 1.6 + hash11(pix.y) * 6.0);
            if (glint > 0.18 - core * 0.62) {
                vec3 refC = mix(vec3(1.00, 0.34, 0.58), vec3(1.00, 0.90, 0.46), core);
                col = mix(col, refC, clamp(core * 0.92, 0.0, 1.0));
            }
        }
        // Animated diamond sparkle glints dancing along the golden sun reflection!
        float sp = hash12(vec2(floor(pix.x / 2.0), floor(pix.y / 2.0) + floor(iTime * 2.2)));
        if (sunDist < pathW * 0.7 && sp > 0.965) {
            col = vec3(1.0, 0.98, 0.86);
        }
        col = quantize(col, pix);
    }

    // Foreground beach shore with gentle animated pink-white surf foam!
    float surf = sin(iTime * 1.4 + uv.x * 9.0) * 1.4;
    float beachL = 16.0 * exp(-pow(uv.x * 4.5, 2.0));
    float beachR = 16.0 * exp(-pow((1.0 - uv.x) * 4.5, 2.0));
    if ((pix.y < beachL + 2.2 + surf && pix.y >= beachL) || (pix.y < beachR + 2.2 + surf && pix.y >= beachR)) {
        col = vec3(0.96, 0.66, 0.78);
    }
    if (pix.y < beachL || pix.y < beachR) {
        col = vec3(0.06, 0.025, 0.12);
    }

    vec2 palmL = vec2(grid.x * 0.09 + mouse.x * 6.0, 8.0);
    vec2 palmR = vec2(grid.x * 0.91 + mouse.x * 6.0, 6.0);
    bool hitL = onPalmTree(pix, palmL, 118.0, 26.0,  1.0, iTime);
    bool hitR = onPalmTree(pix, palmR, 108.0, 24.0, -1.0, iTime + 1.5);
    if (hitL || hitR) {
        // Warm golden-coral sunset rim-lighting on sun-facing edges of palm trunk & fronds + base AO!
        vec2 stepToSun = normalize(sunPos - pix) * 1.4;
        bool edgeLit = (hitL && !onPalmTree(pix + stepToSun, palmL, 118.0, 26.0,  1.0, iTime))
                    || (hitR && !onPalmTree(pix + stepToSun, palmR, 108.0, 24.0, -1.0, iTime + 1.5));
        float pAO = smoothstep(6.0, 48.0, pix.y);
        col = edgeLit ? mix(vec3(0.28, 0.08, 0.24), vec3(0.98, 0.48, 0.42), pAO * 0.72)
                      : mix(vec3(0.020, 0.008, 0.048), vec3(0.055, 0.022, 0.115), pAO);
    }

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
