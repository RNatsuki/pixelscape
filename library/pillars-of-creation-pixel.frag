// Pilares de la Creación — Pixel Art Deep-Space Nebula Columns
// Three towering Eagle Nebula cosmic dust pillars backlit in molten gold & amber,
// surrounded by turquoise ionized gas, magenta-indigo depths, and sparkling Hubble pixel stars.

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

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
float fbm4(vec2 p) {
    float v = 0.0, a = 0.52;
    for (int i = 0; i < 4; ++i) { v += a * vnoise(p); p = M2 * p * 2.03 + vec2(13.7, 29.1); a *= 0.50; }
    return v;
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}
vec3 quantize(vec3 c, vec2 pix) {
    float b = (bayer4(pix) - 0.5) / 15.0;
    return floor(clamp(c + b, 0.0, 1.0) * 15.0 + 0.5) / 15.0;
}

// Sculpted cosmic pillar signed-density mask with billowing cloud fingers!
float pillarShape(vec2 uv, vec2 base, float topY, float width, float tilt, float seed) {
    float yNorm = clamp((uv.y - base.y) / max(0.01, topY - base.y), 0.0, 1.3);
    if (uv.y > topY + 0.14) return 0.0;
    float cx = base.x + (uv.y - base.y) * tilt + sin(uv.y * 8.0 + seed) * 0.03;
    float w = width * (1.28 - 0.35 * yNorm + 0.32 * sin(yNorm * 6.5 + seed) + 0.28 * exp(-pow((yNorm - 0.90) * 5.0, 2.0)));
    float n1 = fbm4(uv * 6.5 + vec2(seed, -seed * 0.7));
    float n2 = fbm4(uv * 15.0 + vec2(n1 * 1.8, seed * 2.0));
    float fingers = fbm4(uv * 26.0 + vec2(n2 * 2.0, -seed));
    float dx = abs(uv.x - cx) - (n1 - 0.42) * 0.13 - (n2 - 0.48) * 0.055 - (fingers - 0.5) * 0.025;
    float topCap = smoothstep(topY + 0.075 + (n1 - 0.45) * 0.09, topY - 0.06, uv.y);
    return clamp(smoothstep(w, w * 0.08, dx) * topCap, 0.0, 1.0);
}

// Fast analytical pillar occluder for cheap 7-step 2D raytraced crepuscular god-rays!
float pillarOccFast(vec2 p, vec2 base, float topY, float w, float tilt, float seed) {
    if (p.y > topY + 0.04) return 0.0;
    float yNorm = clamp((p.y - base.y) / max(0.01, topY - base.y), 0.0, 1.1);
    float cx = base.x + (p.y - base.y) * tilt + sin(p.y * 8.0 + seed) * 0.025;
    float hw = w * (1.15 - 0.30 * yNorm);
    return smoothstep(hw, hw * 0.18, abs(p.x - cx)) * smoothstep(topY + 0.04, topY - 0.05, p.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 256.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    vec2 pUv = uv - mouse * 0.012;
    float breathe = sin(iTime * 0.22) * 0.03;

    // 1) Hubble Eagle Nebula background: deep sapphire/indigo top -> glowing turquoise-cyan mid -> warm amber mist!
    float nBg1 = fbm4(pUv * 3.2 + vec2(1.7, -2.4) + vec2(iTime * 0.002, 0.0));
    float nBg2 = fbm4(pUv * 6.8 + vec2(nBg1 * 1.3, 3.1));

    vec3 cDeep = vec3(0.016, 0.026, 0.085);
    vec3 cTeal = vec3(0.065, 0.320, 0.460);
    vec3 cCyan = vec3(0.200, 0.660, 0.760);
    vec3 cGold = vec3(0.960, 0.580, 0.240);
    vec3 cMag  = vec3(0.460, 0.150, 0.480);

    vec3 col = mix(cDeep, cTeal, smoothstep(0.18, 0.82, nBg1) * (0.35 + 0.65 * (1.0 - uv.y * 0.55)));
    // Luminous backlit cyan-turquoise nebula wall behind the pillars
    float backGlow = exp(-pow((pUv.x - 0.48) * 1.9, 2.0) - pow((pUv.y - 0.50) * 2.1, 2.0));
    col += cCyan * backGlow * (0.36 + 0.48 * nBg2 + breathe);
    col += cMag * smoothstep(0.38, 0.82, nBg2) * (1.0 - backGlow * 0.7) * 0.42;

    // 2) Three iconic towering Pillars of Creation with 7-step 2D raytraced UV god-rays & dusty cavity AO!
    float p1 = pillarShape(pUv, vec2(0.22, 0.0), 0.88, 0.115, 0.16, 1.4);
    float p2 = pillarShape(pUv, vec2(0.50, 0.0), 0.68, 0.100, 0.14, 5.7);
    float p3 = pillarShape(pUv, vec2(0.73, 0.0), 0.50, 0.088, 0.12, 9.3);

    float pillars = max(p1, max(p2, p3));

    // 7-step 2D shadow-ray march toward upper-right OB star cluster casting volumetric god-rays!
    vec2 uvCluster = vec2(0.62, 0.98);
    float godRayOcc = 0.0;
    for (int gr = 1; gr <= 7; ++gr) {
        vec2 sp = mix(pUv, uvCluster, float(gr) / 8.0);
        float o1 = pillarOccFast(sp, vec2(0.22, 0.0), 0.88, 0.105, 0.16, 1.4);
        float o2 = pillarOccFast(sp, vec2(0.50, 0.0), 0.68, 0.092, 0.14, 5.7);
        float o3 = pillarOccFast(sp, vec2(0.73, 0.0), 0.50, 0.080, 0.12, 9.3);
        godRayOcc += max(o1, max(o2, o3)) * 0.28;
    }
    float rayVis = clamp(1.0 - godRayOcc, 0.0, 1.0);
    float clusterFalloff = exp(-length((pUv - uvCluster) * vec2(1.1, 0.95)) * 1.45);
    // Volumetric cyan-gold photoionization shafts streaming between the pillars!
    col += mix(vec3(0.18, 0.62, 0.82), vec3(0.95, 0.78, 0.44), 0.32 + 0.25 * nBg2) * rayVis * clusterFalloff * 0.52;
    // Cool deep shadow shafts behind occluded pillar silhouettes
    col *= mix(0.62, 1.0, rayVis * 0.75 + 0.25);

    vec2 lightDir = normalize(uvCluster - pUv) * 0.024;
    float pShifted = max(
        pillarShape(pUv + lightDir, vec2(0.22, 0.0), 0.88, 0.115, 0.16, 1.4),
        max(
            pillarShape(pUv + lightDir, vec2(0.50, 0.0), 0.68, 0.100, 0.14, 5.7),
            pillarShape(pUv + lightDir, vec2(0.73, 0.0), 0.50, 0.088, 0.12, 9.3)
        )
    );
    float rimLight = clamp((pillars - pShifted) * 4.6, 0.0, 1.0) * (0.45 + 0.55 * rayVis);
    float edgeGlow = smoothstep(0.02, 0.36, pillars) * smoothstep(0.86, 0.24, pillars);

    // Rich internal dusty pillar texture with deep cavity AO at thick pillar cores & bases!
    float pTex = fbm4(pUv * 12.0 + vec2(3.1, -1.9));
    float pDark = fbm4(pUv * 22.0 - vec2(1.4, 4.2));
    float cavityAo = mix(0.36, 1.0, smoothstep(0.92, 0.22, pillars) * (0.40 + 0.60 * pTex) * smoothstep(0.0, 0.35, pUv.y));
    vec3 pillarCore = mix(vec3(0.052, 0.024, 0.040), vec3(0.400, 0.175, 0.098), pTex * (0.65 + 0.55 * pDark)) * cavityAo;
    pillarCore = mix(pillarCore, cGold, edgeGlow * (0.68 + 0.32 * rayVis));
    pillarCore += vec3(1.00, 0.92, 0.58) * rimLight * 1.15;
    // Soft blue-white evaporating photoionization wisps rising off the backlit pillar tops!
    float steam = clamp(pShifted - pillars, 0.0, 1.0) * (0.5 + 0.5 * nBg2) * (0.45 + 0.55 * rayVis);
    col += vec3(0.44, 0.88, 1.00) * steam * 0.95;

    col = mix(col, pillarCore, smoothstep(0.12, 0.52, pillars));

    // Glowing proto-star buds ("EGGs") with pulsing warm radial GI bounce on nearby pillar tips!
    vec2 egg1 = vec2(0.36, 0.86);
    vec2 egg2 = vec2(0.60, 0.66);
    vec2 egg3 = vec2(0.79, 0.48);
    float e1p = 0.75 + 0.25 * sin(iTime * 1.1);
    float e2p = 0.75 + 0.25 * sin(iTime * 1.3 + 2.0);
    float e3p = 0.75 + 0.25 * sin(iTime * 0.9 + 4.0);
    float eg = exp(-dot(pUv - egg1, pUv - egg1) * 2400.0) * e1p
             + exp(-dot(pUv - egg2, pUv - egg2) * 2800.0) * e2p
             + exp(-dot(pUv - egg3, pUv - egg3) * 3000.0) * e3p;
    float egGi = exp(-dot(pUv - egg1, pUv - egg1) * 180.0) * e1p
               + exp(-dot(pUv - egg2, pUv - egg2) * 210.0) * e2p
               + exp(-dot(pUv - egg3, pUv - egg3) * 230.0) * e3p;
    col += vec3(1.00, 0.66, 0.34) * egGi * (0.28 + 0.24 * pillars);
    col += vec3(1.00, 0.88, 0.72) * eg * 1.25;

    col = quantize(col, pix);

    // Rising iridescent golden-cyan stardust motes drifting gently upward off the pillars!
    for (int dm = 0; dm < 14; ++dm) {
        float fdm = float(dm);
        vec2 sd = hash22(vec2(fdm * 9.3, fdm * 17.7));
        vec2 mp = floor(vec2(
            grid.x * (0.18 + sd.x * 0.68) + sin(iTime * 0.5 + fdm * 2.1) * 4.0,
            mod(sd.y * grid.y + iTime * (2.5 + sd.x * 2.0), grid.y)
        ));
        if (length(pix - mp) < 0.7) {
            float pulse = 0.55 + 0.45 * sin(iTime * 1.2 + fdm * 3.0);
            col = max(col, mix(vec3(1.0, 0.86, 0.48), vec3(0.55, 0.96, 1.0), sd.y) * pulse);
        }
    }

    // Rare graceful deep-space comet with slender cyan-white tail gliding across upper nebula!
    float ccyc = floor((iTime + 4.0) / 18.0);
    float ct = fract((iTime + 4.0) / 18.0);
    if (ct < 0.28) {
        float cp = ct / 0.28;
        vec2 cs = vec2(grid.x * 0.94, grid.y * (0.78 + hash12(vec2(ccyc, 3.1)) * 0.14));
        vec2 cdir = normalize(vec2(-1.0, -0.22));
        vec2 ch = floor(cs + cdir * cp * grid.x * 0.42);
        vec2 cr = pix - ch;
        float ca = dot(cr, -cdir);
        float cperp = abs(dot(cr, vec2(cdir.y, -cdir.x)));
        float env = sin(cp * PI);
        if (length(cr) < 1.2) col = max(col, vec3(1.0, 0.99, 0.92) * env);
        else if (ca > 0.0 && ca < 28.0 && cperp < (0.65 + ca * 0.04)) {
            col = max(col, vec3(0.45, 0.92, 1.0) * (1.0 - ca / 28.0) * 0.75 * env);
        }
    }

    // 3) Rich Hubble pixel starfield + 4-point diffraction-spike hero stars!
    float hs = hash12(pix + vec2(17.1, 37.3));
    float starThresh = pillars > 0.45 ? 0.994 : 0.984;
    if (hs > starThresh) {
        float n = (hs - starThresh) / (1.0 - starThresh);
        float tw = 0.72 + 0.28 * sin(iTime * (0.5 + n * 0.7) + hs * 90.0);
        vec3 st = n > 0.68 ? vec3(0.75, 0.92, 1.00)
                : n > 0.35 ? vec3(1.00, 0.96, 0.86)
                           : vec3(1.00, 0.74, 0.52);
        col = max(col, st * (0.48 + 0.52 * n) * tw);
    }

    // Iconic Hubble "+" and "✦" bright foreground stars!
    const float cell = 30.0;
    vec2 cid = floor(pix / cell);
    vec2 loc = pix - cid * cell;
    float hc = hash12(cid + vec2(23.7, 51.3));
    if (hc > 0.78) {
        vec2 rnd = hash22(cid + vec2(9.1, 41.7));
        vec2 c = floor(vec2(5.0) + rnd * (cell - 10.0));
        vec2 d = abs(loc - c);
        float norm = (hc - 0.78) / 0.22;
        float tw = 0.78 + 0.22 * sin(iTime * (0.6 + rnd.x * 0.6) + rnd.y * 25.0);
        vec3 st = rnd.y < 0.45 ? vec3(0.68, 0.90, 1.00)
                : rnd.y < 0.80 ? vec3(1.00, 0.94, 0.74)
                               : vec3(1.00, 0.68, 0.86);
        if (d.x < 0.5 && d.y < 0.5) col = vec3(1.0, 0.99, 0.96);
        else if ((d.x < 0.5 && d.y < 1.5) || (d.y < 0.5 && d.x < 1.5)) col = max(col, st * 0.85 * tw);
        else if (norm > 0.52 && ((d.x < 0.5 && d.y < 3.5) || (d.y < 0.5 && d.x < 3.5))) col = max(col, st * 0.42 * tw);
    }

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
