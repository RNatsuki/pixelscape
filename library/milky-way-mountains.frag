// Milky Way Mountains — Pixel Art Night Sky over Layered Alpine Silhouettes
// Diagonal pixel-art Milky Way with sculpted indigo/orchid nebula clouds, compact starburst
// pockets, dense sparkling starfield, slender shooting stars, and 5 crisp alpine ridges.

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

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

vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise1(float x) {
    float i = floor(x);
    float f = fract(x);
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash11(i), hash11(i + 1.0), u);
}

float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
        mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

float fbm4(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; ++i) {
        v += a * vnoise(p);
        p = M2 * p * 2.04 + vec2(13.7, 29.1);
        a *= 0.50;
    }
    return v;
}

// Crisp jagged triangular alpine peaks (matching the reference mountain silhouettes!).
float alpineRidge(float x, float seed) {
    float h = 0.0;
    // Macro sharp triangular peaks
    float p1 = 1.0 - abs(fract(x * 0.55 + seed * 0.37) * 2.0 - 1.0);
    float p2 = 1.0 - abs(fract(x * 0.92 + seed * 0.71) * 2.0 - 1.0);
    h += max(p1 * 0.62, p2 * 0.48);
    // Medium jagged crags
    float a = 0.24;
    float f = 2.1;
    for (int i = 0; i < 4; ++i) {
        float n = 1.0 - abs(vnoise1(x * f + seed + float(i) * 17.3) * 2.0 - 1.0);
        h += a * n;
        f *= 2.25;
        a *= 0.46;
    }
    return h;
}

float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    int m[16] = int[16](
         0,  8,  2, 10,
        12,  4, 14,  6,
         3, 11,  1,  9,
        15,  7, 13,  5
    );
    return (float(m[y * 4 + x]) + 0.5) / 16.0;
}

vec3 pixelQuantize(vec3 c, vec2 pix) {
    float b = (bayer4(pix) - 0.5) / 15.0;
    return floor(clamp(c + b, 0.0, 1.0) * 15.0 + 0.5) / 15.0;
}

// Long slender luminous diagonal shooting star (bright diamond head + slender cyan-white tail).
vec3 drawShootingStar(vec2 pix, vec2 gridSize, float time, float seed, float period) {
    float cyc = floor((time + seed * 5.7 + 9.2) / period);
    float ft = fract((time + seed * 5.7 + 9.2) / period);
    if (ft > 0.24) return vec3(0.0);

    float prog = ft / 0.24;
    float ease = 1.0 - pow(1.0 - prog, 1.5);

    vec2 start = vec2(
        gridSize.x * (0.62 + hash11(cyc * 13.7 + seed) * 0.22),
        gridSize.y * (0.76 + hash11(cyc * 29.1 + seed) * 0.14)
    );
    vec2 dir = normalize(vec2(-1.0, -0.56));
    float travel = gridSize.x * 0.30;
    vec2 head = floor(start + dir * ease * travel);

    vec2 rel = pix - head;
    float along = dot(rel, -dir);
    float perp = abs(dot(rel, vec2(dir.y, -dir.x)));

    float fadeEnvelope = smoothstep(0.0, 0.12, prog) * smoothstep(1.0, 0.72, prog);
    vec3 col = vec3(0.0);

    vec2 hd = abs(pix - head);
    float hRad = length(pix - head);
    if (hRad < 4.2) {
        col = max(col, vec3(0.45, 0.72, 1.00) * pow(1.0 - hRad / 4.2, 2.0) * 0.55 * fadeEnvelope);
    }
    if (hd.x + hd.y <= 1.2) {
        col = vec3(1.0, 0.99, 1.0) * (hd.x + hd.y < 0.5 ? 1.3 : 0.88) * fadeEnvelope;
    }

    float tailLen = gridSize.x * (0.24 * min(1.0, prog * 2.2));
    if (along > 0.5 && along < tailLen && perp < 0.72) {
        float t = 1.0 - along / tailLen;
        float glow = pow(t, 1.4) * fadeEnvelope;
        vec3 tailCol = mix(vec3(0.24, 0.52, 0.98), vec3(0.86, 0.96, 1.00), pow(t, 1.7));
        col = max(col, tailCol * glow);
    }

    return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    // Crisp high-detail pixel-art resolution (~270 logical rows -> exact 4x4 on 1080p!).
    float pixelRows = 270.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 gridSize = floor(iResolution.xy / pixelSize);

    vec2 uv = (pix + 0.5) / gridSize;
    vec2 aspectUv = vec2((uv.x - 0.5) * (gridSize.x / max(1.0, gridSize.y)), uv.y - 0.5);

    vec2 mouse = vec2(0.0);
    if (iMouse.x > 0.0 || iMouse.y > 0.0) {
        mouse = (iMouse.xy / iResolution.xy - 0.5) * 2.0;
    }

    // 1) Dreamy vertical midnight-to-twilight-blue gradient behind the mountains.
    float horizon = pow(clamp(1.0 - uv.y, 0.0, 1.0), 1.85);
    vec3 skyTop = vec3(0.024, 0.036, 0.132);
    vec3 skyMid = vec3(0.058, 0.088, 0.265);
    vec3 skyHor = vec3(0.210, 0.285, 0.625);
    vec3 col = mix(skyTop, skyMid, smoothstep(0.0, 0.62, horizon));
    col = mix(col, skyHor, smoothstep(0.36, 0.98, horizon));

    // 2) Sculpted diagonal Milky Way river (delicate clouds, vivid indigo/orchid/rose, compact starbursts).
    vec2 mwUv = aspectUv - mouse * 0.010;
    float angle = 0.72;
    float cs = cos(angle), sn = sin(angle);
    vec2 dUv = vec2(mwUv.x * cs - mwUv.y * sn, mwUv.x * sn + mwUv.y * cs);

    float breathe = sin(iTime * 0.22) * 0.03;
    float warp1 = fbm4(dUv * vec2(2.8, 3.8) + vec2(1.4, -2.1));
    float warp2 = fbm4(dUv * vec2(6.2, 7.8) + vec2(warp1 * 1.6, -warp1 * 1.3));
    float fineCloud = fbm4(dUv * vec2(13.0, 15.0) + vec2(warp2 * 1.4));

    // Organic meandering centerline
    float curve = (warp1 - 0.5) * 0.20 + sin(dUv.x * 3.8 + 0.5) * 0.055;
    float distFromBand = abs(dUv.y - curve);

    float bandWide = exp(-distFromBand * distFromBand * 24.0);
    float bandCore = exp(-distFromBand * distFromBand * 78.0);
    float alongFade = smoothstep(-1.12, -0.42, dUv.x) * smoothstep(1.02, 0.30, dUv.x);

    // Sculpted puffy cloud lobes & dark dust rifts
    float cloudDensity = smoothstep(0.28, 0.84, warp1 * 0.48 + warp2 * 0.52) * bandWide * alongFade;
    float darkRift = smoothstep(0.42, 0.76, fbm4(dUv * vec2(4.6, 9.5) + vec2(-2.7, 4.3)))
                   * exp(-distFromBand * distFromBand * 55.0);

    // Distinct, compact luminous starburst pockets (blue-white upper-left, pink-white center, rose lower-right)
    float p1 = exp(-dot(dUv - vec2(-0.52,  0.03), dUv - vec2(-0.52,  0.03)) * 125.0);
    float p2 = exp(-dot(dUv - vec2(-0.22,  0.01), dUv - vec2(-0.22,  0.01)) * 78.0);
    float p3 = exp(-dot(dUv - vec2( 0.06, -0.02), dUv - vec2( 0.06, -0.02)) * 88.0);
    float p4 = exp(-dot(dUv - vec2( 0.34, -0.04), dUv - vec2( 0.34, -0.04)) * 95.0);
    float sideCloud = exp(-dot(dUv - vec2( 0.04,  0.22), dUv - vec2( 0.04,  0.22)) * 85.0) * smoothstep(0.28, 0.80, warp2);

    float pinkMix = smoothstep(-0.18, 0.30, dUv.x + (warp2 - 0.5) * 0.24);
    vec3 cSapphire = vec3(0.24, 0.42, 0.90);
    vec3 cViolet   = vec3(0.54, 0.34, 0.88);
    vec3 cOrchid   = vec3(0.86, 0.44, 0.88);
    vec3 cIceWhite = vec3(0.88, 0.95, 1.00);
    vec3 cRoseCore = vec3(1.00, 0.86, 0.98);

    vec3 nebColor = mix(mix(cSapphire, cViolet, 0.45), cOrchid, pinkMix);
    vec3 mwLight = nebColor * cloudDensity * (0.68 + 0.52 * fineCloud + breathe);
    mwLight += cSapphire * sideCloud * 0.52;
    mwLight += mix(cSapphire * 1.2, cOrchid * 1.15, pinkMix) * bandCore * smoothstep(0.36, 0.86, warp2) * 0.55 * alongFade;
    // Compact crisp bright star-cluster pockets (luminous dreamy glow like the reference)
    mwLight += cIceWhite * (p1 * 0.95 + p2 * 1.35) * (0.60 + 0.65 * fineCloud);
    mwLight += cRoseCore * (p3 * 1.25 + p4 * 0.85) * (0.60 + 0.65 * fineCloud);

    // Carve deeper dark dust-rift AO & soft-compress highlights so violet/pink glow with sculpted depth!
    mwLight *= mix(0.24, 1.0, exp(-darkRift * 2.15));
    mwLight = 1.0 - exp(-mwLight * 1.16);
    col = clamp(col + mwLight * 0.92, 0.0, 1.0);

    // Crisp pixel-art Bayer quantization on sky & Milky Way.
    col = pixelQuantize(col, pix);

    // 3) Dense sparkling pixel starfield across the entire night sky!
    float hStar = hash12(pix + vec2(19.7, 43.1));
    float mwStarBoost = clamp(cloudDensity * 1.4 + (p1 + p2 + p3 + p4) * 0.5, 0.0, 1.0) * 0.058;
    float starThresh = 0.982 - mwStarBoost;
    if (hStar > starThresh) {
        float n = (hStar - starThresh) / (1.0 - starThresh);
        float tw = 0.68 + 0.32 * sin(iTime * (0.50 + n * 0.80) + hStar * 113.0);
        vec3 sTint = n > 0.72 ? vec3(0.97, 0.98, 1.00)
                   : n > 0.42 ? vec3(0.72, 0.86, 1.00)
                              : vec3(0.98, 0.80, 0.98);
        col = max(col, sTint * (0.45 + 0.55 * n) * tw);
    }

    // Crisp pixel "+" stars scattered across deep space
    const float scell = 26.0;
    vec2 scid = floor(pix / scell);
    vec2 sloc = pix - scid * scell;
    float shc = hash12(scid + vec2(61.3, 17.9));
    if (shc > 0.81) {
        vec2 srnd = hash22(scid + vec2(11.1, 37.3));
        vec2 scenter = floor(vec2(4.0) + srnd * (scell - 8.0));
        vec2 sd = abs(sloc - scenter);
        float spulse = 0.76 + 0.24 * sin(iTime * (0.55 + srnd.x * 0.65) + srnd.y * 30.0);
        vec3 sc = srnd.y < 0.5 ? vec3(0.74, 0.88, 1.0) : vec3(1.0, 0.94, 1.0);
        if (sd.x < 0.5 && sd.y < 0.5) {
            col = max(col, vec3(1.0));
        } else if ((sd.x < 0.5 && sd.y < 1.5) || (sd.y < 0.5 && sd.x < 1.5)) {
            col = max(col, sc * 0.72 * spulse);
        }
    }

    // 4) Luminous diagonal shooting stars streaking across the Milky Way!
    col = max(col, drawShootingStar(pix, gridSize, iTime, 0.0, 12.0));
    col = max(col, drawShootingStar(pix, gridSize, iTime, 1.0, 21.0) * 0.85);

    // 5) 5 Crisp layered alpine mountain silhouettes with valley contact AO & Milky Way starlight rims!
    float mx = mouse.x;
    // Sky-light profile along the horizon (brightest lavender-blue beneath the Milky Way band!)
    float mwRimBoost = 0.45 + 0.55 * exp(-pow((uv.x - 0.66) * 2.8, 2.0));
    vec3 starRimCol = mix(vec3(0.32, 0.42, 0.78), vec3(0.68, 0.52, 0.94), smoothstep(0.45, 0.85, uv.x));

    // Far misty peaks
    float h1 = 0.12 + alpineRidge(uv.x * 3.8 + mx * 0.004, 1.7) * 0.14;
    if (uv.y < h1) {
        float ao1 = mix(0.64, 1.0, smoothstep(h1 - 0.08, h1, uv.y));
        bool rim1 = uv.y > h1 - 0.0045;
        col = rim1 ? mix(vec3(0.18, 0.24, 0.52), starRimCol, 0.55 * mwRimBoost)
                   : vec3(0.155, 0.205, 0.455) * ao1;
    }

    // Mid-far alpine ridge + gentle misty valley fog drifting between layers 2 & 3!
    float h2 = 0.095 + alpineRidge(uv.x * 3.2 + mx * 0.007, 6.4) * 0.155;
    if (uv.y < h2) {
        float ao2 = mix(0.58, 1.0, smoothstep(h2 - 0.08, h2, uv.y));
        bool rim2 = uv.y > h2 - 0.0045;
        col = rim2 ? mix(vec3(0.13, 0.17, 0.40), starRimCol, 0.48 * mwRimBoost)
                   : vec3(0.098, 0.132, 0.320) * ao2;
    }

    float vFog = exp(-pow((uv.y - 0.165) / 0.035, 2.0)) * fbm4(vec2(uv.x * 4.2 - iTime * 0.006, uv.y * 9.0));
    if (vFog > 0.28 && uv.y < h2 + 0.04) {
        col = mix(col, mix(vec3(0.24, 0.32, 0.62), starRimCol, 0.25 * mwRimBoost), clamp((vFog - 0.28) * 1.15, 0.0, 0.42));
    }

    // Central prominent mountain peak
    float centerPeak = exp(-pow((uv.x - 0.43) * 6.5, 2.0)) * 0.08;
    float h3 = 0.072 + alpineRidge(uv.x * 2.7 + mx * 0.011, 13.1) * 0.145 + centerPeak;
    if (uv.y < h3) {
        float ao3 = mix(0.54, 1.0, smoothstep(h3 - 0.07, h3, uv.y));
        bool rim3 = uv.y > h3 - 0.0045;
        col = rim3 ? mix(vec3(0.08, 0.11, 0.28), starRimCol, 0.42 * mwRimBoost)
                   : vec3(0.055, 0.074, 0.198) * ao3;
    }

    // Near dark peaks
    float rightPeak = exp(-pow((uv.x - 0.84) * 5.2, 2.0)) * 0.09;
    float h4 = 0.048 + alpineRidge(uv.x * 2.3 + mx * 0.016, 21.9) * 0.12 + rightPeak;
    if (uv.y < h4) {
        float ao4 = mix(0.52, 1.0, smoothstep(h4 - 0.06, h4, uv.y));
        bool rim4 = uv.y > h4 - 0.004;
        col = rim4 ? mix(vec3(0.05, 0.06, 0.18), starRimCol, 0.36 * mwRimBoost)
                   : vec3(0.028, 0.036, 0.108) * ao4;
    }

    // Dramatic foreground jagged silhouette (tall left peak like the reference!)
    float leftPeak = exp(-pow((uv.x - 0.10) * 5.8, 2.0)) * 0.21;
    float h5 = 0.020 + alpineRidge(uv.x * 2.4 + mx * 0.022, 34.2) * 0.075 + leftPeak;
    if (uv.y < h5) {
        bool rim5 = uv.y > h5 - 0.004;
        col = rim5 ? vec3(0.045, 0.060, 0.165) : vec3(0.011, 0.014, 0.044);
    }

    // Tiny cozy glowing campsite tent + flickering pixel campfire with 2D radial GI & directional occlusion!
    vec2 camp = floor(vec2(gridSize.x * 0.56 - mx * 3.0, gridSize.y * 0.042));
    vec2 cd = pix - camp;
    float fireFlick = 0.85 + 0.15 * sin(iTime * 7.5 + sin(iTime * 3.2));
    // Multi-layered warm radial GI from the campfire onto the valley floor, rocks, and cool night air!
    float fDist = length(cd - vec2(7.0, 1.5));
    if (fDist < 22.0) {
        float fireGi = pow(1.0 - fDist / 22.0, 2.0) * fireFlick;
        // Shadow cast to the left of the tent away from the campfire!
        float tentShadow = (cd.x < -3.0 && cd.y < 5.5) ? 0.28 : 1.0;
        col += vec3(0.64, 0.28, 0.08) * fireGi * tentShadow * (uv.y < h5 ? 0.82 : 0.34);
    }
    // Cozy triangular tent: right side catches blazing firelight GI, left side in cool shadow + ground AO!
    if (cd.y >= 0.0 && cd.y <= 5.0 && abs(cd.x) <= (5.5 - cd.y)) {
        bool door = (abs(cd.x) <= 1.2 && cd.y <= 3.0);
        float tentBaseAo = cd.y < 1.0 ? 0.65 : 1.0;
        vec3 tentCol = cd.x > 0.5
            ? vec3(0.62, 0.32, 0.16) * (0.85 + 0.25 * fireFlick)
            : vec3(0.18, 0.13, 0.22);
        col = door ? vec3(1.00, 0.82, 0.36) * fireFlick : tentCol * tentBaseAo;
    }
    // Tiny flickering 3-pixel campfire flame + warm glowing ember aura + rising amber sparks!
    vec2 fd = cd - vec2(7.0, 0.0);
    if (fd.y >= 0.0 && fd.y <= 2.5 && abs(fd.x) <= (1.6 - fd.y * 0.5)) {
        col = fd.y < 1.2 ? vec3(1.00, 0.96, 0.62) : vec3(1.00, 0.48, 0.14);
    }
    for (int sk = 0; sk < 3; ++sk) {
        float fsk = float(sk);
        float sp = fract(iTime * (0.35 + fsk * 0.12) + fsk * 0.37);
        vec2 spos = floor(vec2(7.0 + sin(sp * 6.0 + fsk * 2.0) * 2.0, 3.0 + sp * 13.0));
        if (length(cd - spos) < 0.7) {
            col = max(col, vec3(1.0, 0.72, 0.28) * (1.0 - sp));
        }
    }

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
