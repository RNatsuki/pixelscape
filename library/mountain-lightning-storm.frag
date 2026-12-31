// Tormenta Eléctrica sobre Montañas — Rich Alpine Storm Pixel-Art Diorama
// Towering sculpted 16-bit cumulonimbus thunderheads with AO bellies & internal sheet lightning,
// multi-branch pixel lightning bolts striking snow-capped faceted alpine peaks, animated waterfall,
// misty valley stone viaduct with a cozy illuminated mountain train, left wooden fire-lookout tower,
// right snow-roofed alpine refuge chalet with chimney smoke, wind-whipped pines & layered rain!

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}
float vnoise1(float x) { float i = floor(x), f = fract(x); return mix(hash11(i), hash11(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x),
               mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm3(vec2 p) {
    float v = 0.0, a = 0.54;
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.03 + vec2(13.7, 19.1); a *= 0.48; }
    return v;
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}
float stipple2(vec2 p) {
    int m[4] = int[4](0, 2, 3, 1);
    return (float(m[int(mod(p.y, 2.0)) * 2 + int(mod(p.x, 2.0))]) + 0.5) / 4.0;
}

// Sculpted towering pixel-art cumulonimbus thunderhead bank!
float stormCloudPuff(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 48.0 || p.y < -14.0 || p.y > 32.0) return 0.0;
    float baseCut = smoothstep(-10.0, -4.0, p.y);
    if (baseCut <= 0.01) return 0.0;
    float d = 1e5;
    d = min(d, length((p - vec2(-26.0, -1.0)) * vec2(0.80, 1.15)) - 11.5);
    d = min(d, length((p - vec2(-12.0,  6.5)) * vec2(0.85, 1.05)) - 15.0);
    d = min(d, length((p - vec2(  3.0, 11.0)) * vec2(0.82, 0.96)) - 17.5);
    d = min(d, length((p - vec2( 18.0,  5.5)) * vec2(0.85, 1.05)) - 14.2);
    d = min(d, length((p - vec2( 31.0, -1.5)) * vec2(0.80, 1.18)) - 10.8);
    d = min(d, length((p - vec2(  0.0, -2.0)) * vec2(0.36, 1.30)) - 11.5);
    d += (vnoise(p * 0.24 + center * 0.04) - 0.5) * 3.0;
    return clamp(-d / 7.5, 0.0, 1.0) * baseCut;
}

float thunderheadField(vec2 pix, vec2 grid, float time) {
    float wrapW = grid.x + 200.0;
    // Continuous brooding storm deck across upper sky + sculpted hanging cumulonimbus bellies!
    float topDeck = smoothstep(grid.y * 0.72, grid.y * 0.88, pix.y + sin(pix.x * 0.035 - time * 0.25) * 8.0 + vnoise(vec2(pix.x * 0.06 - time * 0.08, 3.1)) * 14.0);
    vec2 c1 = vec2(mod(grid.x * 0.12 - time * 2.2, wrapW) - 100.0, grid.y * 0.73);
    vec2 c2 = vec2(mod(grid.x * 0.42 - time * 2.6, wrapW) - 100.0, grid.y * 0.69);
    vec2 c3 = vec2(mod(grid.x * 0.72 - time * 2.1, wrapW) - 100.0, grid.y * 0.72);
    vec2 c4 = vec2(mod(grid.x * 0.96 - time * 2.5, wrapW) - 100.0, grid.y * 0.75);
    vec2 c5 = vec2(mod(grid.x * 0.26 - time * 1.5, wrapW) - 100.0, grid.y * 0.80);
    vec2 c6 = vec2(mod(grid.x * 0.58 - time * 1.7, wrapW) - 100.0, grid.y * 0.79);
    float d1 = stormCloudPuff(pix, c1, 2.05);
    float d2 = stormCloudPuff(pix, c2, 2.20);
    float d3 = stormCloudPuff(pix, c3, 2.05);
    float d4 = stormCloudPuff(pix, c4, 1.90);
    float d5 = stormCloudPuff(pix, c5, 1.85);
    float d6 = stormCloudPuff(pix, c6, 1.95);
    float puffs = max(max(max(d1, d2), max(d3, d4)), max(d5, d6));
    return max(puffs, topDeck * 0.82);
}

float alpinePeak(float x, float seed) {
    float p1 = 1.0 - abs(fract(x * 0.52 + seed * 0.41) * 2.0 - 1.0);
    float p2 = 1.0 - abs(fract(x * 0.88 + seed * 0.73) * 2.0 - 1.0);
    float h = max(p1 * 0.65, p2 * 0.50);
    float a = 0.24, f = 2.2;
    for (int i = 0; i < 4; ++i) {
        h += a * (1.0 - abs(vnoise1(x * f + seed + float(i) * 15.1) * 2.0 - 1.0));
        f *= 2.2; a *= 0.45;
    }
    return h;
}

// Wind-whipped swaying alpine pine forest silhouette!
float stormPineHeight(float x, float scale, float seed, float time) {
    float cid = floor(x * scale);
    float sway = sin(time * 2.9 + cid * 1.7 + sin(time * 1.4)) * 0.06;
    float fx = fract(x * scale) - 0.5 - sway;
    if (hash11(cid + seed * 3.7) < 0.22) return 0.0;
    float h = 5.5 + hash11(cid + seed) * 9.5;
    float cone = max(0.0, 1.0 - abs(fx) / 0.40) * h;
    return max(0.0, cone + sin(cone * 1.7) * 1.1);
}

vec3 acesSoft(vec3 x) {
    return (x * (2.15 * x + 0.04)) / (x * (2.05 * x + 0.62) + 0.14);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 240.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    float mx = mouse.x;

    // =========================================================================
    // 1) DUAL-STRIKE LIGHTNING KINEMATICS (HERO BOLT + DISTANT SHEET FLASHES)
    // =========================================================================
    float period = 7.0;
    float tShift = iTime + 2.95; // aligns hero bolt dramatically at thumbnail t = 4.2s!
    float strikeId = floor(tShift / period);
    float ft = fract(tShift / period);
    float flash = exp(-pow((ft - 0.04) / 0.024, 2.0)) * 1.0
                + exp(-pow((ft - 0.11) / 0.042, 2.0)) * 0.62;
    float boltX = 0.34 + hash11(strikeId * 19.3 + 4.1) * 0.36;
    float boltTopY = 0.66;

    // Secondary distant flash on alternating side between main strikes so storm stays alive!
    float secT = fract((iTime + 6.4) / 9.5);
    float secId = floor((iTime + 6.4) / 9.5);
    float secFlash = exp(-pow((secT - 0.04) / 0.030, 2.0)) * 0.65;
    float secX = (mod(secId, 2.0) < 0.5) ? 0.18 : 0.84;

    float sheetL = pow(max(0.0, sin(iTime * 0.72 + 1.3)), 14.0) * exp(-length((uv - vec2(0.20, 0.76)) * vec2(1.4, 1.0)) * 3.4);
    float sheetR = pow(max(0.0, sin(iTime * 0.58 + 4.1)), 16.0) * exp(-length((uv - vec2(0.82, 0.72)) * vec2(1.4, 1.0)) * 3.4);

    // =========================================================================
    // 2) BROODING STORM SKY, SCULPTED CUMULONIMBUS CLOUDS & MULTI-BRANCH BOLTS!
    // =========================================================================
    vec3 skyTop = vec3(0.020, 0.028, 0.068);
    vec3 skyHor = vec3(0.075, 0.108, 0.210);
    vec3 col = mix(skyHor, skyTop, smoothstep(0.16, 0.92, uv.y));
    float sb = (bayer4(pix) - 0.5) / 22.0;
    col = floor(clamp(col + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Distant slanted rain-curtain (virga) streaming down beneath the thunderheads!
    float virga = fbm3(vec2(uv.x * 9.0 + uv.y * 2.5 - iTime * 0.03, uv.y * 3.5 + iTime * 0.12));
    float virgaMask = smoothstep(0.45, 0.85, virga) * smoothstep(0.70, 0.25, uv.y) * smoothstep(0.12, 0.35, uv.y);
    col = mix(col, vec3(0.065, 0.092, 0.175), virgaMask * 0.38);

    // Faint stormy cloud-break glow high on the far upper-left (hint of hidden moon behind storm)
    float moonBreak = exp(-length((uv - vec2(0.11, 0.86)) * vec2(1.5, 1.0)) * 5.5);
    col += vec3(0.08, 0.12, 0.22) * moonBreak;

    // Bolt sky illumination & volumetric scatter
    vec2 boltCore = vec2(boltX, 0.56);
    float flashDist = length(vec2((uv.x - boltCore.x) * 1.45, uv.y - boltCore.y));
    float secDist = length(vec2((uv.x - secX) * 1.4, uv.y - 0.62));
    col += vec3(0.28, 0.44, 0.88) * flash * exp(-flashDist * 2.4) * 0.62;
    col += vec3(0.26, 0.36, 0.78) * secFlash * exp(-secDist * 3.2) * 0.45;

    // --- CRISP MULTI-BRANCH JAGGED PIXEL LIGHTNING BOLT (originates deep inside thunderhead deck!) ---
    float strikeGroundY = 0.18 + alpinePeak(boltX * 3.2 + mx * 0.005, 2.3) * 0.23;
    if (flash > 0.06 && uv.y > strikeGroundY - 0.05 && uv.y < 0.88) {
        // Sharp piecewise-linear jagged zig-zag (authentic angular lightning fractures!)
        float seg1 = mix(hash11(floor(uv.y * 14.0) + strikeId * 11.7), hash11(floor(uv.y * 14.0) + 1.0 + strikeId * 11.7), fract(uv.y * 14.0));
        float seg2 = mix(hash11(floor(uv.y * 38.0) + strikeId * 27.3), hash11(floor(uv.y * 38.0) + 1.0 + strikeId * 27.3), fract(uv.y * 38.0));
        float bx = boltX + (seg1 - 0.5) * 0.068 + (seg2 - 0.5) * 0.022 - (0.76 - uv.y) * 0.06;
        float distMain = abs(uv.x - bx);

        // Right primary jagged fork
        float fork1Y = 0.57;
        float distFork1 = 10.0;
        if (uv.y < fork1Y && uv.y > 0.31) {
            float f1 = mix(hash11(floor(uv.y * 26.0) + strikeId * 5.3), hash11(floor(uv.y * 26.0) + 1.0 + strikeId * 5.3), fract(uv.y * 26.0));
            float fx1 = bx + (fork1Y - uv.y) * 0.38 + (f1 - 0.5) * 0.028;
            distFork1 = abs(uv.x - fx1);
        }
        // Left secondary twig branch
        float fork2Y = 0.48;
        float distFork2 = 10.0;
        if (uv.y < fork2Y && uv.y > 0.34) {
            float f2 = mix(hash11(floor(uv.y * 30.0) + strikeId * 9.1), hash11(floor(uv.y * 30.0) + 1.0 + strikeId * 9.1), fract(uv.y * 30.0));
            float fx2 = bx - (fork2Y - uv.y) * 0.34 + (f2 - 0.5) * 0.024;
            distFork2 = abs(uv.x - fx2);
        }

        float bPx = 1.0 / grid.x;
        float boltSheath = exp(-distMain / (bPx * 6.0)) * 0.58
                         + exp(-distFork1 / (bPx * 3.5)) * 0.34
                         + exp(-distFork2 / (bPx * 3.0)) * 0.25;
        col += vec3(0.45, 0.70, 1.08) * boltSheath * flash;

        if (distMain < bPx * 1.35 || distFork1 < bPx * 0.90 || distFork2 < bPx * 0.80) {
            col = vec3(1.25, 1.28, 1.38) * (0.65 + 0.35 * flash);
        }
    }
    // Soft atmospheric ridge-strike flash glow behind the mountains
    float boltImpactGlow = flash * exp(-length((uv - vec2(boltX - 0.01, strikeGroundY + 0.02)) * vec2(1.4, 1.2)) * 8.5);
    col += vec3(0.55, 0.72, 1.05) * boltImpactGlow * 0.52;

    // Secondary distant fork bolt on alternating side (originates inside thunderheads!)
    if (secFlash > 0.12 && uv.y > 0.24 && uv.y < 0.84) {
        float sz = (vnoise1(uv.y * 20.0 + secId * 7.7) - 0.5) * 0.05;
        float ds = abs(uv.x - (secX + sz));
        float bPx = 1.0 / grid.x;
        if (ds < bPx * 1.1) col = max(col, vec3(0.92, 0.96, 1.12) * secFlash);
        else col += vec3(0.35, 0.52, 0.95) * exp(-ds / (bPx * 5.0)) * secFlash * 0.45;
    }

    // --- SCULPTED 3-TONE PIXEL-ART CUMULONIMBUS THUNDERHEADS (DRAWN OVER BOLT ORIGIN!) ---
    float thHere = thunderheadField(pix, grid, iTime);
    if (thHere > 0.06) {
        // Directional check toward bolt origin so cloud undersides blaze electric-blue!
        vec2 boltOriginPx = vec2(boltX * grid.x, boltTopY * grid.y);
        float thBelow = thunderheadField(pix + vec2(0.0, -4.5), grid, iTime);
        float bellyEdge = clamp((thHere - thBelow) * 2.8, 0.0, 1.0);
        float thTop = thunderheadField(pix + vec2(0.0, 4.0), grid, iTime);
        float topRim = clamp((thHere - thTop) * 2.4, 0.0, 1.0);

        // Deep brooding 3-tone pixel storm cloud palette with strong belly AO!
        vec3 cDeep = vec3(0.022, 0.030, 0.072);
        vec3 cMid  = vec3(0.052, 0.068, 0.142);
        vec3 cHigh = vec3(0.105, 0.125, 0.228);
        vec3 cCol = thHere > 0.62 ? cDeep : (thHere > 0.28 ? cMid : cHigh);
        // Subtle cool moonlight edge on high storm cloud tops
        if (topRim > 0.22) cCol = mix(cCol, vec3(0.16, 0.21, 0.36), topRim * 0.55);

        // Internal electric lightning glow lighting up the cloud core & undersides!
        float boltCloudGlow = flash * exp(-length((pix - boltOriginPx) * vec2(0.85, 1.3)) / 92.0);
        float secCloudGlow  = secFlash * exp(-length((pix - vec2(secX * grid.x, 0.65 * grid.y)) * vec2(0.85, 1.3)) / 78.0);
        float internalLit = boltCloudGlow * (0.55 + 0.85 * bellyEdge) + secCloudGlow * 0.7 + (sheetL + sheetR) * 0.85;
        cCol += mix(vec3(0.36, 0.50, 0.96), vec3(0.82, 0.92, 1.18), clamp(bellyEdge + 0.25, 0.0, 1.0)) * internalLit * 0.95;

        if (thHere > 0.14 || stipple2(pix) < (thHere - 0.06) * 12.0) {
            col = cCol;
        }
    }

    // =========================================================================
    // 3) SNOW-CAPPED FACETED ALPINE PEAKS, WATERFALL, VIADUCT & NIGHT TRAIN!
    // =========================================================================
    float boltProx = exp(-abs(uv.x - boltX) * 3.0);
    float totalFlash = clamp(flash * (0.35 + 0.65 * boltProx) + secFlash * 0.35, 0.0, 1.0);
    float epsX = 0.008;

    // --- LAYER 1: TALL FAR SNOW-CAPPED FACETED ALPINE PEAKS ---
    float h1 = 0.18 + alpinePeak(uv.x * 3.2 + mx * 0.005, 2.3) * 0.23;
    if (uv.y < h1) {
        float h1R = 0.18 + alpinePeak((uv.x + epsX) * 3.2 + mx * 0.005, 2.3) * 0.23;
        float slope1 = (h1R - h1) * 44.0;
        float face1 = clamp(sign(boltX - uv.x) * slope1 + 0.5, 0.0, 1.0);
        float ao1 = mix(0.45, 1.0, smoothstep(h1 - 0.14, h1, uv.y));
        // Jagged high-altitude summit snow patches (only on steep tall peaks, broken by dark rock ridges!)
        float snowNoise = fbm3(vec2(uv.x * 26.0, uv.y * 24.0));
        bool isSnow = (uv.y > 0.315 && uv.y > h1 - 0.048 * snowNoise && snowNoise > 0.42 && abs(slope1) < 1.35);
        bool rim1 = (uv.y > h1 - 0.0045);
        vec3 rock1 = mix(vec3(0.052, 0.072, 0.148), vec3(0.20, 0.30, 0.58), totalFlash * face1) * ao1;
        vec3 snow1 = mix(vec3(0.16, 0.22, 0.36), vec3(0.68, 0.80, 1.06), totalFlash * (0.45 + 0.55 * face1));
        col = isSnow ? snow1 : rock1;
        if (rim1) col = mix(col, vec3(0.58, 0.74, 1.04), 0.22 + 0.58 * totalFlash);
    }

    // --- LAYER 2: MID ALPINE RANGE + STEPPED CASCADING PIXEL WATERFALL! ---
    float h2 = 0.13 + alpinePeak(uv.x * 2.7 + mx * 0.009, 9.7) * 0.20;
    if (uv.y < h2) {
        float h2R = 0.13 + alpinePeak((uv.x + epsX) * 2.7 + mx * 0.009, 9.7) * 0.20;
        float slope2 = (h2R - h2) * 38.0;
        float face2 = clamp(sign(boltX - uv.x) * slope2 + 0.5, 0.0, 1.0);
        float ao2 = mix(0.40, 1.0, smoothstep(h2 - 0.12, h2, uv.y));
        bool rim2 = (uv.y > h2 - 0.004);
        vec3 rock2 = mix(vec3(0.032, 0.046, 0.098), vec3(0.14, 0.22, 0.44), totalFlash * face2) * ao2;
        col = rim2 ? mix(rock2, vec3(0.48, 0.64, 0.96), 0.18 + 0.55 * totalFlash) : rock2;

        // Delicate two-tier rocky Alpine Waterfall tumbling down a narrow mid-left mountain gorge!
        float wfCurve = 0.258 - mx * 0.003 + smoothstep(0.24, 0.16, uv.y) * 0.009;
        float wfW = 0.0038 + (0.255 - uv.y) * 0.010;
        if (abs(uv.x - wfCurve) < wfW && uv.y < 0.252 && uv.y > 0.155) {
            // Small dark rock ledge dividing upper & lower waterfall tiers!
            bool rockLedge = (abs(uv.y - 0.205) < 0.006 && uv.x < wfCurve + 0.001);
            if (!rockLedge) {
                float wfFlow = vnoise(vec2(uv.x * 220.0, uv.y * 85.0 + iTime * 6.0));
                vec3 wfCol = mix(vec3(0.16, 0.28, 0.48), vec3(0.70, 0.86, 1.06), wfFlow * 0.65 + totalFlash * 0.42);
                col = mix(col, wfCol, 0.78);
            }
        }
        // Soft foaming mist spray at the waterfall plunge pool
        float poolD = length((uv - vec2(wfCurve + 0.002, 0.158)) * vec2(2.6, 5.2));
        if (poolD < 0.10) {
            col = mix(col, mix(vec3(0.18, 0.28, 0.46), vec3(0.62, 0.78, 1.02), totalFlash * 0.5), (1.0 - poolD / 0.10) * 0.52);
        }
    }

    // --- ROLLING VALLEY STORM FOG BANK ---
    float fogBand = exp(-pow((uv.y - 0.175) / 0.045, 2.0));
    float fogNoise = fbm3(vec2(uv.x * 4.6 - iTime * 0.016, uv.y * 9.5) + vec2(3.3, 1.7));
    if (fogBand * fogNoise > 0.22) {
        vec3 fogC = mix(vec3(0.095, 0.135, 0.245), vec3(0.46, 0.62, 0.96), totalFlash * 0.72);
        col = mix(col, fogC, clamp((fogBand * fogNoise - 0.22) * 1.35, 0.0, 0.55));
    }

    // --- ARCHED STONE ALPINE VIADUCT & COZY ILLUMINATED NIGHT MOUNTAIN TRAIN! ---
    float viaY = floor(grid.y * 0.205);
    float viaL = floor(grid.x * 0.34);
    float viaR = floor(grid.x * 0.66);
    if (pix.x >= viaL && pix.x <= viaR && pix.y <= viaY + 1.5 && pix.y >= viaY - 30.0) {
        float archPeriod = 18.0;
        float ax = mod(pix.x - viaL, archPeriod) - archPeriod * 0.5;
        bool inArchHole = (abs(ax) < 6.4 && pix.y < viaY - 4.5 && (pix.y < viaY - 11.5 || length(vec2(ax, pix.y - (viaY - 11.5))) < 6.4));
        if (!inArchHole) {
            float stoneTex = 0.85 + 0.30 * hash12(floor(pix / vec2(3.0, 2.0)));
            vec3 stone = mix(vec3(0.042, 0.056, 0.105), vec3(0.18, 0.26, 0.46), totalFlash * 0.65) * stoneTex;
            if (pix.y >= viaY - 0.5) stone = mix(stone, vec3(0.28, 0.38, 0.60), 0.32 + 0.45 * totalFlash);
            col = stone;
        }
    }
    // Cozy 3-car Mountain Steam Train gliding slowly left-to-right across the stone viaduct!
    float trainProg = fract(iTime * 0.022 + 0.32);
    float trainHeadX = floor(mix(viaL - 42.0, viaR + 52.0, trainProg));
    float trainY = viaY + 1.5;
    // Train warm headlight cone cutting diagonally forward through the stormy mist & rain!
    vec2 hlOrigin = vec2(trainHeadX + 1.0, trainY + 3.0);
    vec2 hlv = pix - hlOrigin;
    if (hlv.x > 0.0 && hlv.x < 44.0 && pix.x >= viaL - 6.0 && pix.x <= viaR + 18.0) {
        float hlSpread = 1.8 + hlv.x * 0.22;
        if (abs(hlv.y + hlv.x * 0.06) < hlSpread) {
            float hlPow = (1.0 - abs(hlv.y + hlv.x * 0.06) / hlSpread) * exp(-hlv.x / 20.0) * smoothstep(44.0, 10.0, hlv.x);
            col += vec3(1.10, 0.84, 0.38) * hlPow * 0.56;
        }
    }
    // Draw locomotive + 2 cozy passenger carriages (only within viaduct span so it emerges from mountain tunnels!)
    if (pix.x >= viaL && pix.x <= viaR) {
        // Locomotive (front)
        vec2 locD = pix - vec2(trainHeadX, trainY);
        if (locD.x >= -10.0 && locD.x <= 1.0 && locD.y >= 0.0 && locD.y <= 5.2) {
            bool cab = (locD.x <= -5.5 && locD.y <= 5.0);
            bool boiler = (locD.x > -5.5 && locD.y <= 3.6);
            bool stack = (locD.x >= -2.5 && locD.x <= -0.8 && locD.y > 3.6 && locD.y <= 5.2);
            if (cab || boiler || stack) col = vec3(0.03, 0.04, 0.08);
            if (cab && locD.x >= -8.8 && locD.x <= -6.8 && locD.y >= 2.2 && locD.y <= 3.8) col = vec3(1.25, 0.88, 0.36); // firebox cab
            if (locD.x >= 0.0 && locD.y >= 2.2 && locD.y <= 3.6) col = vec3(1.45, 1.32, 0.88); // bright headlight!
        }
        // Wind-blown pixel steam puffs trailing back from the locomotive smokestack!
        if (locD.y > 5.0 && locD.y < 16.0 && locD.x < -1.0 && locD.x > -34.0) {
            float sx = -(locD.x + 1.5);
            float syTarget = 5.4 + sx * 0.24 + sin(sx * 0.45 - iTime * 2.5) * 1.2;
            if (abs(locD.y - syTarget) < (1.2 + sx * 0.06) && hash12(vec2(floor(sx - iTime * 4.5), 9.1)) > 0.42) {
                vec3 stCol = mix(vec3(0.28, 0.36, 0.54), vec3(0.75, 0.86, 1.05), totalFlash * 0.65);
                col = mix(col, stCol, (1.0 - sx / 34.0) * 0.55);
            }
        }
        // 2 Illuminated Passenger Carriages with warm golden windows!
        for (int car = 0; car < 2; ++car) {
            float carR = trainHeadX - 12.0 - float(car) * 16.0;
            vec2 cd = pix - vec2(carR, trainY);
            if (cd.x >= -14.0 && cd.x <= 0.0 && cd.y >= 0.0 && cd.y <= 4.6) {
                col = (cd.y > 3.8) ? vec3(0.08, 0.10, 0.18) : vec3(0.04, 0.05, 0.10);
                // Row of 4 warm glowing passenger windows per carriage!
                if (cd.y >= 1.8 && cd.y <= 3.2 && cd.x <= -1.2 && cd.x >= -12.8 && mod(-cd.x, 3.0) > 1.1) {
                    col = vec3(1.26, 0.92, 0.38);
                }
            }
            // Warm glow spill beneath each carriage onto the stone viaduct!
            float cGlow = exp(-length(pix - vec2(carR - 7.0, trainY + 2.0)) / 9.5);
            col += vec3(0.95, 0.58, 0.16) * cGlow * 0.16;
        }
    }

    // --- LAYER 3: NEAR ALPINE RIDGE WITH SWAYING PINE FOREST, LOOKOUT TOWER & CHALET! ---
    float h3Base = 0.068 + alpinePeak(uv.x * 2.4 + mx * 0.014, 18.1) * 0.145;
    float pines3 = stormPineHeight(uv.x + mx * 0.014, 34.0, 14.3, iTime) / grid.y;
    // Clear tiny flat pads for the left lookout tower (x ~ 0.14) and right chalet (x ~ 0.77)
    float padClear = smoothstep(0.02, 0.045, abs(uv.x - 0.145)) * smoothstep(0.025, 0.055, abs(uv.x - 0.77));
    float h3 = h3Base + pines3 * padClear;

    vec2 cabPos = floor(vec2(grid.x * 0.77, grid.y * (0.068 + alpinePeak(0.77 * 2.4 + mx * 0.014, 18.1) * 0.145) - 1.0));
    vec2 cabLightPos = cabPos + vec2(0.0, 3.2);
    float cabPulse = 0.88 + 0.12 * sin(iTime * 4.2 + sin(iTime * 1.9));

    vec2 lookPos = floor(vec2(grid.x * 0.145, grid.y * (0.068 + alpinePeak(0.145 * 2.4 + mx * 0.014, 18.1) * 0.145) + 3.0));
    vec2 lookWinPos = lookPos + vec2(0.0, 15.5);
    vec2 lookBeaconPos = lookPos + vec2(0.0, 23.0);
    float lookBlink = smoothstep(0.30, 0.88, 0.5 + 0.5 * sin(iTime * 2.8));

    if (uv.y < h3) {
        float h3R = 0.068 + alpinePeak((uv.x + epsX) * 2.4 + mx * 0.014, 18.1) * 0.145;
        float face3 = clamp(sign(boltX - uv.x) * (h3R - h3Base) * 35.0 + 0.45, 0.0, 1.0);
        float ao3 = mix(0.38, 1.0, smoothstep(h3Base - 0.08, h3Base, uv.y));
        bool rim3 = (uv.y > h3 - 0.0045);
        col = mix(vec3(0.020, 0.028, 0.062), vec3(0.09, 0.14, 0.30), totalFlash * face3) * ao3;
        if (rim3) col = mix(col, vec3(0.45, 0.62, 0.96), 0.18 + 0.60 * totalFlash);
        // Warm GI pools from the right alpine chalet & left lookout tower illuminating swaying pines!
        col += vec3(1.00, 0.56, 0.16) * exp(-length(pix - cabLightPos) / 17.0) * 0.62 * cabPulse;
        col += vec3(0.95, 0.58, 0.18) * exp(-length(pix - lookWinPos) / 16.0) * 0.35;
    }

    // --- LEFT PEAK: WOODEN MOUNTAIN FIRE-LOOKOUT TOWER ON STILTS + BLINKING LIGHTNING ROD! ---
    vec2 lkd = pix - lookPos;
    if (abs(lkd.x) <= 9.0 && lkd.y >= 0.0 && lkd.y <= 24.0) {
        // Wooden cross-braced stilts (y = 0..13)
        float legSpread = mix(5.2, 3.4, clamp(lkd.y / 13.0, 0.0, 1.0));
        bool legs = (lkd.y <= 13.0 && abs(abs(lkd.x) - legSpread) < 0.75);
        bool xBrace = (lkd.y >= 2.0 && lkd.y <= 12.0 && abs(lkd.x) < legSpread
                       && (abs(mod(lkd.y + lkd.x * 1.4, 7.0) - 3.5) < 0.55 || abs(mod(lkd.y - lkd.x * 1.4, 7.0) - 3.5) < 0.55));
        if (legs || xBrace) {
            col = vec3(0.04, 0.045, 0.085) + vec3(0.28, 0.38, 0.65) * totalFlash * 0.45
                + vec3(0.65, 0.38, 0.10) * exp(-length(pix - lookWinPos) / 11.0) * 0.45;
        }
        // Catwalk platform (y = 13..14)
        if (lkd.y >= 13.0 && lkd.y < 14.5 && abs(lkd.x) <= 6.2) col = vec3(0.07, 0.08, 0.14);
        // Lookout cabin (y = 14.5..18.5) with wide warm glowing panoramic window!
        if (lkd.y >= 14.5 && lkd.y <= 18.5 && abs(lkd.x) <= 4.2) {
            col = vec3(0.06, 0.06, 0.11);
            if (lkd.y >= 15.5 && lkd.y <= 17.4 && abs(lkd.x) <= 3.0 && abs(lkd.x) > 0.45) {
                col = vec3(1.32, 0.96, 0.42);
            }
        }
        // Overhanging pyramid roof (y = 18.5..21.2) + lightning rod spire!
        if (lkd.y > 18.5 && lkd.y <= 21.2 && abs(lkd.x) <= (5.8 - (lkd.y - 18.5) * 1.9)) {
            col = mix(vec3(0.08, 0.10, 0.18), vec3(0.45, 0.58, 0.88), totalFlash * 0.65);
        }
        if (lkd.y > 21.2 && lkd.y <= 23.0 && abs(lkd.x) < 0.55) col = vec3(0.32, 0.38, 0.52);
        if (length(pix - lookBeaconPos) < 1.0) {
            col = mix(vec3(0.35, 0.08, 0.10), vec3(1.45, 0.28, 0.24), lookBlink);
        }
    }

    // --- RIGHT RIDGE: UPGRADED COZY ALPINE TIMBER CHALET WITH SNOW ROOF, PORCH LAMP & SMOKE! ---
    vec2 cbd = pix - cabPos;
    if (abs(cbd.x) <= 13.0 && cbd.y >= 0.0 && cbd.y <= 28.0) {
        // Cozy timber chalet body (width 16, height 10)
        bool roof = (cbd.y >= 5.5 && cbd.y <= 11.2 && abs(cbd.x) <= (10.5 - (cbd.y - 5.5) * 1.75));
        bool wall = (cbd.y >= 0.0 && cbd.y < 5.8 && abs(cbd.x) <= 7.8);
        if (wall) {
            float wallAO = (cbd.y > 4.8 || cbd.y < 1.0) ? 0.50 : 1.0;
            col = vec3(0.075, 0.052, 0.075) * wallAO + vec3(0.68, 0.36, 0.10) * exp(-length(pix - cabLightPos) / 8.0) * 0.55;
            // Warm glowing paned windows + glowing cottage door!
            if (cbd.y >= 2.0 && cbd.y <= 4.2 && (abs(cbd.x + 4.0) <= 1.5 || abs(cbd.x - 4.0) <= 1.5)) {
                bool paneBar = (abs(cbd.y - 3.1) < 0.42 || abs(abs(cbd.x) - 4.0) < 0.42);
                col = paneBar ? vec3(0.28, 0.16, 0.10) : vec3(1.38, 1.02, 0.44) * cabPulse;
            }
            if (cbd.y >= 0.0 && cbd.y <= 3.8 && abs(cbd.x) <= 1.2) {
                col = (cbd.y > 2.2) ? vec3(1.18, 0.80, 0.32) * cabPulse : vec3(0.24, 0.13, 0.09);
            }
        }
        if (roof) {
            // Snow-dusted A-frame roof catching dramatic electric lightning flash!
            bool snowCap = (abs(cbd.x) > (8.2 - (cbd.y - 5.5) * 1.75) || cbd.y > 9.4);
            col = snowCap ? mix(vec3(0.24, 0.30, 0.46), vec3(0.74, 0.86, 1.12), totalFlash * 0.72)
                          : mix(vec3(0.08, 0.06, 0.11), vec3(0.24, 0.32, 0.55), totalFlash * 0.55);
        }
        // Porch lantern glowing warmly just right of the chalet!
        if (abs(cbd.x - 10.2) < 0.6 && cbd.y >= 0.0 && cbd.y <= 4.5) col = vec3(0.07, 0.06, 0.10);
        if (length(cbd - vec2(10.2, 4.8)) < 1.1) col = vec3(1.38, 1.04, 0.46) * cabPulse;
        // Stone chimney + wind-blown diagonal pixel smoke!
        if (cbd.x >= 3.2 && cbd.x <= 5.2 && cbd.y >= 8.0 && cbd.y <= 12.8) col = vec3(0.11, 0.10, 0.16);
        if (cbd.y > 12.8 && cbd.y < 27.0) {
            float sy = cbd.y - 12.8;
            float sx = 4.2 - sy * 0.55 + sin(sy * 0.45 - iTime * 2.2) * 1.3; // blown diagonally left by storm wind!
            if (abs(cbd.x - sx) < (1.0 + sy * 0.08) && hash12(vec2(floor(sy - iTime * 3.8), 6.3)) > 0.38) {
                col = mix(col, mix(vec3(0.24, 0.28, 0.42), vec3(0.62, 0.74, 0.98), totalFlash * 0.55), (1.0 - sy / 14.5) * 0.50);
            }
        }
    }

    // --- LAYER 4: DRAMATIC FOREGROUND CRAG & WIND-WHIPPED PINE SILHOUETTES! ---
    float h4Base = 0.028 + alpinePeak(uv.x * 2.1 + mx * 0.020, 29.4) * 0.082
                 + exp(-pow((uv.x - 0.08) * 5.5, 2.0)) * 0.12
                 + exp(-pow((uv.x - 0.94) * 6.5, 2.0)) * 0.10;
    float pines4 = stormPineHeight(uv.x + mx * 0.020, 26.0, 27.1, iTime) / grid.y;
    float h4 = h4Base + pines4 * smoothstep(0.06, 0.18, uv.x);
    if (uv.y < h4) {
        bool rim4 = (uv.y > h4 - 0.004);
        col = rim4 ? mix(vec3(0.028, 0.038, 0.082), vec3(0.32, 0.48, 0.82), totalFlash * 0.80)
                   : vec3(0.009, 0.013, 0.028);
        // Subtle wet-rock lightning specular glint on the left foreground crag!
        if (uv.x < 0.20 && uv.y > h4Base - 0.025 && uv.y < h4Base) {
            col += vec3(0.18, 0.28, 0.54) * totalFlash * vnoise(pix * 0.45) * 0.55;
        }
    }

    // =========================================================================
    // 4) POST-GEOMETRY WARM HALOS & 2-LAYER DIAGONAL STORM RAIN CATCHING GI!
    // =========================================================================
    col += vec3(1.05, 0.62, 0.16) * exp(-length(pix - cabLightPos) / 11.5) * 0.34 * cabPulse;
    col += vec3(1.00, 0.56, 0.14) * exp(-length(pix - (cabPos + vec2(10.2, 4.8))) / 7.5) * 0.28 * cabPulse;
    col += vec3(1.00, 0.64, 0.18) * exp(-length(pix - lookWinPos) / 10.0) * 0.28;
    col += vec3(1.15, 0.20, 0.20) * exp(-length(pix - lookBeaconPos) / 4.2) * 0.34 * lookBlink;

    // 2-Layer Slanted Pixel Storm Rain catching electric lightning & warm chalet/train/lookout GI!
    float cabRainProx = exp(-length(pix - cabLightPos) / 22.0) * cabPulse;
    float lookRainProx = exp(-length(pix - lookWinPos) / 18.0);
    float trainRainProx = exp(-length(pix - hlOrigin) / 28.0);
    float warmRainProx = clamp(cabRainProx + lookRainProx * 0.8 + trainRainProx * 0.7, 0.0, 1.0);

    for (int rl = 0; rl < 2; ++rl) {
        float fl = float(rl);
        float colW = 11.0 - fl * 2.0;
        float cellH = 26.0 - fl * 5.0;
        float sx = pix.x + pix.y * 0.30 + iTime * (18.0 + fl * 11.0) * 0.30;
        float colId = floor(sx / colW);
        // Per-column random vertical phase offset eliminates any horizontal row-banding!
        float sy = pix.y + iTime * (42.0 + fl * 22.0) + hash11(colId * 13.7 + fl * 31.1) * cellH * 2.0;
        vec2 cell = vec2(colId, floor(sy / cellH));
        vec2 loc = vec2(mod(sx, colW), mod(sy, cellH));
        if (hash12(cell + fl * 53.7) > 0.64) {
            float rx = floor(hash12(cell + 7.1) * (colW - 2.0));
            float len = 6.0 + fl * 3.0;
            if (abs(loc.x - rx) < 0.55 && loc.y < len) {
                vec3 rainCol = mix(vec3(0.52, 0.68, 0.92), vec3(0.95, 0.98, 1.10), totalFlash);
                rainCol = mix(rainCol, vec3(1.10, 0.80, 0.38), warmRainProx * 0.78);
                col = mix(col, rainCol, (0.20 + fl * 0.14 + totalFlash * 0.22 + warmRainProx * 0.18) * (1.0 - loc.y / len));
            }
        }
    }

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
