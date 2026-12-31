// Pradera Nocturna de Stardew Valley con Luciérnagas — HD-2D Raytraced Lighting & AO Edition
// Crisp 16-bit Stardew Valley pixel-art world illuminated by 12-step 2D raytraced moonlight god-rays,
// deep nocturnal valley & contact Ambient Occlusion, blazing warm farmhouse hearth light cones,
// rotating windmill blades casting REAL 2D shadows across the mill's golden light, and dynamic point-light fireflies!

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
float stipple2(vec2 p) {
    int m[4] = int[4](0, 2, 3, 1);
    return (float(m[int(mod(p.y, 2.0)) * 2 + int(mod(p.x, 2.0))]) + 0.5) / 4.0;
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float pineSilhouette(float x, float scale, float seed) {
    float cid = floor(x * scale);
    float fx = fract(x * scale) - 0.5;
    if (hash11(cid + seed * 3.1) < 0.25) return 0.0;
    float h = 10.0 + hash11(cid + seed) * 18.0;
    float cone = max(0.0, 1.0 - abs(fx) / 0.42) * h;
    return max(0.0, cone + sin(cone * 1.4) * 1.6);
}

// Iconic puffy 16-bit Stardew Valley pixel-art clouds drifting smoothly across the moonlit sky!
float singleMeadowCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 28.0 || p.y < -7.0 || p.y > 15.0) return 0.0;
    float baseCut = smoothstep(-5.0, -2.2, p.y);
    if (baseCut <= 0.01) return 0.0;
    float d = 1e5;
    d = min(d, length((p - vec2(-13.5, -1.2)) * vec2(0.86, 1.15)) - 6.2);
    d = min(d, length((p - vec2( -6.5,  3.0)) * vec2(0.92, 1.05)) - 8.6);
    d = min(d, length((p - vec2(  1.5,  4.5)) * vec2(0.88, 1.02)) - 9.8);
    d = min(d, length((p - vec2(  9.5,  2.0)) * vec2(0.90, 1.08)) - 7.8);
    d = min(d, length((p - vec2( 16.0, -1.0)) * vec2(0.86, 1.18)) - 5.6);
    d = min(d, length((p - vec2(  0.0, -1.2)) * vec2(0.46, 1.32)) - 7.0);
    d += (vnoise(p * 0.36 + center * 0.05) - 0.5) * 1.4;
    return clamp(-d / 5.2, 0.0, 1.0) * baseCut;
}
float cloudOcc(vec2 pix, vec2 grid, float time) {
    float wrapW = grid.x + 120.0;
    vec2 c1 = vec2(mod(grid.x * 0.14 + time * 3.0, wrapW) - 60.0, grid.y * 0.77);
    vec2 c2 = vec2(mod(grid.x * 0.50 + time * 2.3, wrapW) - 60.0, grid.y * 0.65);
    vec2 c3 = vec2(mod(grid.x * 0.82 + time * 3.6, wrapW) - 60.0, grid.y * 0.81);
    float d1 = singleMeadowCloud(pix, c1, 1.25);
    float d2 = singleMeadowCloud(pix, c2, 1.15);
    float d3 = singleMeadowCloud(pix, c3, 1.05);
    return max(d1, max(d2, d3));
}

// Shared rotating windmill sail occluder (used for drawing AND casting REAL 2D moving shadows!)
bool hitWindmillSail(vec2 p, vec2 sailCenter, float angle) {
    vec2 sd = rot2(angle) * (p - sailCenter);
    bool onArm = (abs(sd.x) < 0.9 && abs(sd.y) < 16.5) || (abs(sd.y) < 0.9 && abs(sd.x) < 16.5);
    bool onCloth = ((sd.x > 0.8 && sd.x < 4.2 && sd.y > 4.0 && sd.y < 15.5) ||
                    (sd.x < -0.8 && sd.x > -4.2 && sd.y < -4.0 && sd.y > -15.5) ||
                    (sd.y > 0.8 && sd.y < 4.2 && sd.x < -4.0 && sd.x > -15.5) ||
                    (sd.y < -0.8 && sd.y > -4.2 && sd.x > 4.0 && sd.x < 15.5));
    return onArm || onCloth;
}

vec3 acesLite(vec3 x) {
    return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    // Cozy chunky Stardew 16-bit grid (~190 logical rows)
    float pixelRows = 190.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);

    // =========================================================================
    // 1) DEEP VELVET STARDEW NIGHT SKY + 12-STEP 2D RAYTRACED MOONBEAMS!
    // =========================================================================
    float skyGrad = clamp(1.0 - uv.y, 0.0, 1.0);
    vec3 col = mix(vec3(0.016, 0.024, 0.078), vec3(0.088, 0.135, 0.285), pow(skyGrad, 1.45));

    vec2 moonPos = floor(vec2(grid.x * 0.20 - mouse.x * 2.0, grid.y * 0.80 - mouse.y * 1.5));
    vec2 moonUv = (moonPos + 0.5) / grid;
    vec2 md = pix - moonPos;
    float mr = length(md);

    // Twinkling Stardew 4-point stars
    const float scell = 24.0;
    vec2 scid = floor(pix / scell);
    vec2 sloc = pix - scid * scell;
    float shc = hash12(scid + vec2(19.3, 47.1));
    float clHere = cloudOcc(pix, grid, iTime);
    if (uv.y > 0.34 && shc > 0.78 && mr > 12.0 && clHere < 0.20) {
        vec2 srnd = hash22(scid + vec2(7.1, 31.9));
        vec2 scenter = floor(vec2(4.0) + srnd * (scell - 8.0));
        vec2 sd = abs(sloc - scenter);
        float frame = mod(floor(iTime * 0.8 + srnd.x * 16.0), 8.0);
        vec3 sc = srnd.y < 0.55 ? vec3(1.0, 0.92, 0.64) : vec3(0.72, 0.88, 1.0);
        if (sd.x < 0.5 && sd.y < 0.5) col = vec3(1.15, 1.12, 1.02);
        else if (frame < 3.0 && ((sd.x < 0.5 && sd.y < 1.5) || (sd.y < 0.5 && sd.x < 1.5))) col = sc * 0.85;
    }
    if (uv.y > 0.34 && hash12(pix + vec2(5.1, 13.7)) > 0.990 && mr > 12.0 && clHere < 0.20) {
        col = max(col, vec3(0.92, 0.95, 0.86) * (0.6 + 0.4 * sin(iTime * 0.7 + hash12(pix) * 60.0)));
    }

    // Radiant crescent moon bloom + crisp hand-pixelated crescent!
    float moonCover = clamp(cloudOcc(moonPos, grid, iTime), 0.0, 0.85);
    float moonTrans = 1.0 - moonCover * 0.55;
    col += vec3(0.68, 0.72, 0.62) * exp(-mr / 13.0) * 0.36 * moonTrans
         + vec3(0.22, 0.36, 0.68) * exp(-mr / 40.0) * 0.25 * moonTrans;
    if (mr <= 10.5 && length(md - vec2(4.2, 2.2)) >= 8.5) {
        col = (md.y < -4.0 || length(md - vec2(4.2, 2.2)) < 9.7)
            ? vec3(0.98, 0.86, 0.58) : vec3(1.16, 1.12, 0.90);
    }

    // Crisp pixelated puffy twilight clouds drifting IN FRONT OF the moon with silver backlit pixel rims!
    if (clHere > 0.06) {
        vec2 toMoonPx = normalize(moonPos - pix);
        float clToward = cloudOcc(pix + toMoonPx * 3.0, grid, iTime);
        float moonRim = clamp((clHere - clToward) * 2.8 + (1.0 - clHere) * 0.5, 0.0, 1.0) * exp(-mr / 80.0);
        vec3 cBody = clHere > 0.56 ? vec3(0.036, 0.056, 0.142)
                   : clHere > 0.24 ? vec3(0.072, 0.110, 0.240)
                                   : vec3(0.135, 0.198, 0.370);
        if (mr < 14.0) {
            cBody = mix(cBody, vec3(0.68, 0.78, 0.94), smoothstep(14.0, 3.0, mr) * (1.0 - clHere * 0.68) * 0.60);
        }
        if (moonRim > 0.20) cBody = mix(cBody, vec3(0.76, 0.88, 1.00), clamp(moonRim * 0.88, 0.0, 0.85));
        if (clHere > 0.14) {
            float op = (mr <= 11.0) ? clamp(0.42 + clHere * 0.54, 0.0, 0.92) : 1.0;
            col = mix(col, cBody, op);
        } else if (stipple2(pix) < (clHere - 0.06) * 12.0) {
            col = mix(col, cBody, 0.78);
        }
    }

    // --- 10-STEP 2D RAYTRACED MOONBEAM SHAFTS PEEKING AROUND THE PUFFY PIXEL CLOUDS! ---
    float moonRayOcc = 0.0;
    vec2 mStep = (moonPos - pix) / 10.0;
    for (int s = 1; s <= 9; ++s) {
        vec2 sp = pix + mStep * float(s);
        float w = smoothstep(8.0, 18.0, length(sp - moonPos));
        moonRayOcc += cloudOcc(sp, grid, iTime) * 0.28 * w;
    }
    float moonRayVis = exp(-moonRayOcc * 1.60);
    float mDistUv = length((uv - moonUv) * vec2(grid.x / grid.y, 1.0));
    col += vec3(0.22, 0.38, 0.72) * exp(-mDistUv * 2.45) * moonRayVis * 0.44 * (0.65 + 0.35 * moonTrans);

    // Iconic Stardew Valley Night Owl fluttering silently across the moonlit sky!
    float owlCycle = fract(iTime * 0.055);
    if (owlCycle < 0.42) {
        float op = owlCycle / 0.42;
        vec2 owlPos = floor(vec2(grid.x * (1.06 - op * 1.15), grid.y * (0.72 + sin(op * PI * 3.0) * 0.04)));
        vec2 od = pix - owlPos;
        bool flapUp = mod(floor(iTime * 3.2), 2.0) < 0.5;
        bool body = (abs(od.x) <= 1.2 && abs(od.y) <= 1.6);
        bool wings = (abs(od.x) > 1.2 && abs(od.x) <= 4.5 && abs(od.y - (flapUp ? abs(od.x) * 0.45 : -abs(od.x) * 0.35)) < 0.8);
        if (body || wings) col = vec3(0.10, 0.08, 0.16);
        if (abs(od.x + 1.0) < 0.6 && abs(od.y - 0.5) < 0.6) col = vec3(1.35, 1.12, 0.48);
    }

    // Rare golden Stardew shooting star
    float sc = floor(iTime * 0.05);
    float st = fract(iTime * 0.05);
    if (st < 0.08) {
        float sp = st / 0.08;
        vec2 ss = vec2(grid.x * (0.30 + hash11(sc * 7.1) * 0.40), grid.y * (0.82 + hash11(sc * 3.3) * 0.12));
        vec2 sdir = normalize(vec2(1.0, -0.4));
        vec2 sh = floor(ss + sdir * sp * 62.0);
        vec2 sr = pix - sh;
        float sa = dot(sr, -sdir);
        if (sa >= 0.0 && sa < 10.0 && abs(dot(sr, vec2(sdir.y, -sdir.x))) < 0.65) {
            col = max(col, mix(vec3(1.1, 0.92, 0.52), vec3(1.3, 1.28, 1.1), 1.0 - sa / 10.0) * (1.0 - sa / 10.0) * sin(sp * PI));
        }
    }

    // =========================================================================
    // 2) LAYERED STARDEW HILLS, FARMHOUSE & WINDMILL WITH DEEP AO & GI!
    // =========================================================================
    float x1 = uv.x + mouse.x * 0.006;
    float hill1 = grid.y * (0.34 + sin(x1 * 4.5 + 0.4) * 0.055 + sin(x1 * 9.0) * 0.02);
    if (pix.y < hill1) {
        // Strong valley depth AO + bright silvery moonlight crest illuminated by moonRayVis!
        float h1Ao = mix(0.28, 1.0, smoothstep(hill1 - 24.0, hill1, pix.y));
        bool h1Rim = pix.y > hill1 - 1.8;
        col = vec3(0.052, 0.088, 0.185) * h1Ao;
        col += vec3(0.18, 0.34, 0.65) * moonRayVis * smoothstep(hill1 - 14.0, hill1, pix.y) * 0.55;
        if (h1Rim) col += vec3(0.32, 0.52, 0.88) * (0.45 + 0.55 * moonRayVis);
    }

    // Key Warm Light Positions (Farmhouse & Windmill)
    float houseU = 0.24;
    float hx2 = houseU + mouse.x * 0.011;
    float houseGroundY = grid.y * (0.26 + sin(hx2 * 5.2 + 2.2) * 0.045 + cos(hx2 * 2.8) * 0.03) - 2.0;
    vec2 hBase = floor(vec2(grid.x * houseU - mouse.x * 4.0, houseGroundY));
    vec2 hd = pix - hBase;
    float hearth = 0.90 + 0.10 * sin(iTime * 3.8 + sin(iTime * 1.7));
    vec2 hWinL = hBase + vec2(-4.0, 3.2);
    vec2 hWinR = hBase + vec2(4.0, 3.2);
    float hWinDist = min(length(pix - hWinL), length(pix - hWinR));

    float millU = 0.74;
    float millX2 = millU + mouse.x * 0.011;
    float millGroundY = grid.y * (0.26 + sin(millX2 * 5.2 + 2.2) * 0.045 + cos(millX2 * 2.8) * 0.03) - 2.0;
    vec2 millBase = floor(vec2(grid.x * millU - mouse.x * 4.0, millGroundY));
    vec2 md2 = pix - millBase;
    vec2 millWinPos = millBase + vec2(0.0, 12.5);
    vec2 sailCenter = millBase + vec2(0.0, 21.0);
    float sailAngle = iTime * 0.38;
    float mWinDist = length(pix - millWinPos);

    // Mid meadow hill + pine forest (deep contact AO + warm farmhouse/windmill GI bounce on nearby pines!)
    float x2 = uv.x + mouse.x * 0.011;
    float hill2 = grid.y * (0.26 + sin(x2 * 5.2 + 2.2) * 0.045 + cos(x2 * 2.8) * 0.03);
    float pines2 = pineSilhouette(x2, 22.0, 11.7);
    if (pix.y < hill2 + pines2) {
        float pTop = hill2 + pines2;
        float valleyAo = mix(0.24, 1.0, smoothstep(hill2 - 16.0, hill2 + 2.0, pix.y));
        float pineBaseAo = (pines2 > 1.0 && abs(pix.y - hill2) < 3.0) ? 0.42 : 1.0;
        bool pRim = pix.y > pTop - 1.4;
        col = vec3(0.032, 0.068, 0.135) * valleyAo * pineBaseAo;
        if (pRim) col += vec3(0.24, 0.44, 0.78) * (0.40 + 0.60 * moonRayVis);

        // BLAZING warm golden hearthlight spill across the hillside & facing pine silhouettes!
        float houseHillCone = exp(-pow((hd.x) / (15.0 + max(0.0, -hd.y) * 1.4), 2.0)) * exp(-abs(hd.y + 3.0) / 14.0);
        col += vec3(1.15, 0.68, 0.18) * (exp(-hWinDist / 16.0) * 0.72 + houseHillCone * 0.55) * hearth;

        // Warm golden windmill window GI lighting the right hilltop & nearby pines!
        col += vec3(1.05, 0.62, 0.16) * exp(-mWinDist / 20.0) * 0.62;
    }

    // Cozy Stardew Farmhouse with eave/base AO, moonlit roof & blazing hearth windows!
    if (hd.x >= -10.0 && hd.x <= 10.0 && hd.y >= 0.0 && hd.y <= 13.0) {
        bool roof = (hd.y >= 7.0 && abs(hd.x) <= (12.0 - (hd.y - 7.0) * 1.8));
        bool wall = (hd.y < 7.0 && abs(hd.x) <= 8.5);
        if (roof) {
            // Left roof slope catches bright silver moonlight; right slope in deep cozy shadow!
            col = hd.x < 0.0 ? vec3(0.38, 0.28, 0.48) : vec3(0.10, 0.05, 0.10);
            if (hd.x < 0.0 && abs(abs(hd.x) - (12.0 - (hd.y - 7.0) * 1.8)) < 1.6) col += vec3(0.30, 0.45, 0.75);
        }
        if (wall) {
            float wallAo = (hd.y > 5.4 || hd.y < 1.3) ? 0.36 : 1.0;
            col = vec3(0.09, 0.07, 0.14) * wallAo;
            col += vec3(1.05, 0.60, 0.16) * exp(-hWinDist / 5.5) * 0.85 * hearth;
        }
        if (wall && hd.y >= 2.0 && hd.y <= 4.5 && (abs(hd.x + 4.0) <= 1.5 || abs(hd.x - 4.0) <= 1.5)) {
            col = vec3(1.65, 1.30, 0.55) * hearth;
        }
        if (wall && hd.y >= 0.0 && hd.y <= 4.0 && abs(hd.x) <= 1.2) {
            col = vec3(0.22, 0.12, 0.10) + vec3(0.35, 0.20, 0.06) * hearth;
        }
    }
    // Chimney + curling smoke lit silver by moon & warm amber from hearth below!
    if (abs(hd.x - 5.0) < 1.1 && hd.y >= 9.0 && hd.y <= 14.0) col = vec3(0.10, 0.07, 0.14);
    if (hd.y > 14.0 && hd.y < 29.0) {
        float sx = 5.0 + sin(hd.y * 0.35 - iTime * 0.65) * 2.0 + (hd.y - 14.0) * 0.18;
        if (abs(hd.x - sx) < 1.4 && hash12(vec2(floor(hd.y - iTime * 1.8), 5.0)) > 0.38) {
            col = mix(col, vec3(0.45, 0.56, 0.82), 0.52);
        }
    }

    // --- COZY WOODEN WINDMILL WITH REAL 2D RAYTRACED MOVING SAIL SHADOWS! ---
    // Cast a 6-step shadow ray from nearby pixels back to the mill window through the turning sails!
    float millSailShadow = 1.0;
    if (mWinDist > 2.5 && mWinDist < 36.0) {
        for (int k = 1; k <= 6; ++k) {
            vec2 sp = mix(pix, millWinPos, float(k) / 7.0);
            if (hitWindmillSail(sp, sailCenter, sailAngle)) {
                millSailShadow *= 0.42;
            }
        }
    }
    // Dramatic golden volumetric aura around windmill window cut by rotating sail shadows!
    if (mWinDist < 38.0) {
        float mFade = smoothstep(38.0, 6.0, mWinDist);
        col += vec3(1.15, 0.72, 0.22) * exp(-mWinDist / 13.5) * mFade * millSailShadow * 0.70;
    }

    if (md2.y >= 0.0 && md2.y < 24.0) {
        float hw = mix(6.5, 4.0, md2.y / 24.0);
        if (abs(md2.x) <= hw) {
            float millAo = (md2.y < 2.5 || md2.y > 21.5) ? 0.38 : 1.0;
            bool mMoonRim = (md2.x < -hw + 1.3);
            col = (md2.x < 0.0 ? vec3(0.12, 0.11, 0.20) : vec3(0.05, 0.05, 0.11)) * millAo;
            if (mMoonRim) col += vec3(0.38, 0.56, 0.90);
            col += vec3(1.15, 0.68, 0.18) * exp(-mWinDist / 6.5) * millSailShadow * 0.95;
            if (abs(md2.x) <= 1.2 && md2.y >= 11.0 && md2.y <= 14.0) col = vec3(1.65, 1.32, 0.58);
        }
    }
    if (md2.y >= 24.0 && md2.y < 29.0 && abs(md2.x) <= (5.2 - (md2.y - 24.0) * 1.1)) {
        col = md2.x < 0.0 ? vec3(0.36, 0.20, 0.34) : vec3(0.12, 0.06, 0.11);
    }
    // Rotating windmill sails catching blazing warm golden bounce as they pass the window!
    vec2 sd2 = rot2(sailAngle) * (pix - sailCenter);
    bool onArm = (abs(sd2.x) < 0.85 && abs(sd2.y) < 16.2) || (abs(sd2.y) < 0.85 && abs(sd2.x) < 16.2);
    bool onCloth = ((sd2.x > 0.8 && sd2.x < 4.1 && sd2.y > 4.0 && sd2.y < 15.2) ||
                    (sd2.x < -0.8 && sd2.x > -4.1 && sd2.y < -4.0 && sd2.y > -15.2) ||
                    (sd2.y > 0.8 && sd2.y < 4.1 && sd2.x < -4.0 && sd2.x > -15.2) ||
                    (sd2.y < -0.8 && sd2.y > -4.1 && sd2.x > 4.0 && sd2.x < 15.2));
    if (onCloth) {
        col = vec3(0.18, 0.24, 0.42) + vec3(1.25, 0.82, 0.28) * exp(-mWinDist / 12.0) * 0.95;
    }
    if (onArm) col = vec3(0.08, 0.07, 0.14) + vec3(0.55, 0.34, 0.10) * exp(-mWinDist / 10.0);

    // =========================================================================
    // 3) FOREGROUND MEADOW GRASS, RUSTIC FENCE & DEEP CONTACT AO!
    // =========================================================================
    float x3 = uv.x + mouse.x * 0.018;
    float hill3 = grid.y * (0.16 + sin(x3 * 4.2 + 4.4) * 0.035 + cos(x3 * 8.0) * 0.01);
    float breeze = sin(iTime * 1.4 + pix.x * 0.16) * 0.6;
    float blade = hash11(floor(pix.x + breeze) + 17.0) > 0.52 ? 2.4 : 0.0;
    float fBase = floor(hill3);
    bool isFence = false;
    if (pix.y >= fBase && pix.y < fBase + 8.0 && uv.x > 0.08 && uv.x < 0.58) {
        bool post = mod(pix.x, 12.0) < 2.0;
        bool rail = (abs(pix.y - (fBase + 3.0)) < 0.6 || abs(pix.y - (fBase + 6.0)) < 0.6);
        if (post || rail) {
            isFence = true;
            bool topRim = (pix.y >= fBase + 5.8 && pix.y < fBase + 6.6) || (post && pix.y >= fBase + 7.0);
            col = topRim ? vec3(0.28, 0.36, 0.56) : vec3(0.06, 0.05, 0.10);
        }
    }
    bool inGrass = (pix.y < hill3 + blade);
    if (inGrass) {
        // Deep moody emerald-night AO in foreground so firefly light pools EXPLODE with golden warmth!
        float depthAo = mix(0.22, 1.0, smoothstep(0.0, hill3, pix.y));
        float postAo = (uv.x > 0.08 && uv.x < 0.58 && mod(pix.x + 1.0, 12.0) < 4.5 && pix.y > hill3 - 4.0) ? 0.42 : 1.0;
        bool gRim = (pix.y > hill3 - 1.6);
        col = vec3(0.024, 0.064, 0.095) * depthAo * postAo;
        if (gRim) col += vec3(0.14, 0.32, 0.48) * (0.45 + 0.55 * moonRayVis);
        float fh = hash12(pix + vec2(9.1, 3.7));
        if (fh > 0.994 && pix.y < hill3 - 2.0) {
            col = fh > 0.997 ? vec3(0.75, 0.42, 0.68) : vec3(0.36, 0.62, 0.85);
        }
    }

    // =========================================================================
    // 4) VOLUMETRIC HEARTH LIGHT CONES & 24 DYNAMIC POINT-LIGHT FIREFLIES!
    // =========================================================================
    // Soft volumetric warm hearth bloom pouring out from the farmhouse windows into the cool mist!
    col += vec3(1.25, 0.78, 0.24) * exp(-hWinDist / 10.0) * 0.55 * hearth;
    col += vec3(0.95, 0.50, 0.12) * exp(-hWinDist / 24.0) * 0.26 * hearth;

    // 24 Radiant Stardew Valley Fireflies casting bright golden GI pools & shadows across the meadow!
    for (int i = 0; i < 24; ++i) {
        float fi = float(i);
        vec2 seed = hash22(vec2(fi * 7.3, fi * 13.9));
        vec2 fpos = vec2(
            mod(seed.x * grid.x + sin(iTime * (0.35 + seed.y * 0.35) + fi * 2.1) * 14.0 + iTime * (1.2 - seed.x * 2.4), grid.x),
            grid.y * (0.07 + seed.y * 0.36) + cos(iTime * (0.45 + seed.x * 0.3) + fi * 1.7) * 8.0
        );
        vec2 fd = pix - floor(fpos);
        float dist = length(fd);
        float glowCycle = 0.40 + 0.60 * (0.5 + 0.5 * sin(iTime * (0.85 + seed.x * 0.8) + fi * 4.3));

        // 2D shadow check behind rustic fence posts for fireflies hovering near the fence!
        float fenceOcc = 1.0;
        if (inGrass && dist < 18.0 && fpos.y > hill3 && uv.x > 0.08 && uv.x < 0.58) {
            vec2 midPt = mix(pix, fpos, 0.5);
            if (midPt.y >= fBase && midPt.y < fBase + 8.0 && mod(midPt.x, 12.0) < 2.2) {
                fenceOcc = 0.32; // crisp tiny post shadow cast onto the meadow!
            }
        }

        // Tasteful cozy Stardew firefly core + tight golden bloom & subtle meadow GI!
        if (dist < 0.85) {
            col = max(col, vec3(1.45, 1.38, 0.92) * glowCycle);
        } else if (dist < 16.0) {
            float env = smoothstep(16.0, 1.0, dist);
            float env2 = env * env;
            float tightHalo = exp(-dist / 2.0) * 0.82;
            float wideBloom = exp(-dist / 5.5) * 0.24 * env2;
            col += vec3(1.05, 0.78, 0.22) * (tightHalo + wideBloom) * glowCycle * fenceOcc;
            if (inGrass || isFence) {
                float giPool = exp(-dist / 6.8) * env2 * (isFence ? 0.65 : 0.48);
                col += vec3(0.68, 0.72, 0.18) * giPool * glowCycle * fenceOcc;
            }
        }
    }

    // Filmic tone-mapping so the volumetric god-rays, hearth cones & fireflies pop cleanly!
    col = acesLite(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
