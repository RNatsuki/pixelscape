// Monte Gólgota — La Crucifixión (Pixel-Art Diorama)
// Dramatic eclipse twilight over Calvary with three wooden crosses, respectful silhouettes,
// glowing golden horizon break & crepuscular god rays, puffy backlit storm clouds,
// distant walled Jerusalem with domes & glowing oil lamps, Roman spears & brazier,
// mourners kneeling near the cross, cypress & olive trees, wind-blown dust motes & white dove.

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(11.3, 17.7); a *= 0.48; }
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

float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}

// Rounded puffy 16-bit cumulus storm cloud
float stormCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 38.0 || p.y < -8.0 || p.y > 18.0) return 0.0;
    float baseCut = smoothstep(-6.0, -2.2, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-20.0, -1.0)) * vec2(0.82, 1.18)) - 7.5);
    d = min(d, length((p - vec2( -8.0,  3.6)) * vec2(0.85, 1.06)) - 10.2);
    d = min(d, length((p - vec2(  5.0,  4.4)) * vec2(0.84, 1.04)) - 11.0);
    d = min(d, length((p - vec2( 17.5,  0.5)) * vec2(0.82, 1.16)) - 8.2);
    d = min(d, length((p - vec2( 26.0, -2.0)) * vec2(0.88, 1.24)) - 5.4);
    d += (vnoise(p * 0.30 + center * 0.04) - 0.5) * 1.8;
    return clamp(-d / 6.2, 0.0, 1.0) * baseCut;
}

// Terrain heights
float farHillH(float x, float gy) {
    float nx = x / 420.0;
    return gy * 0.32 + 12.0 * sin(nx * 3.1 + 0.4) + 7.0 * sin(nx * 7.8 - 1.2) + 4.0 * vnoise(vec2(nx * 14.0, 2.3));
}
float midHillH(float x, float gy) {
    float nx = x / 420.0;
    return gy * 0.25 + 9.0 * sin(nx * 4.2 + 2.1) + 5.0 * cos(nx * 9.5 + 0.5) + 3.0 * vnoise(vec2(nx * 18.0, 5.1));
}
float calvaryH(vec2 grid, float px) {
    float u = px / grid.x;
    float mound = exp(-pow((u - 0.50) / 0.27, 2.0)) * grid.y * 0.27;
    float shoulderL = exp(-pow((u - 0.22) / 0.16, 2.0)) * grid.y * 0.075;
    float shoulderR = exp(-pow((u - 0.80) / 0.18, 2.0)) * grid.y * 0.065;
    float rockRough = (vnoise(vec2(u * 26.0, 3.7)) - 0.5) * 4.2 + (vnoise(vec2(u * 58.0, 8.1)) - 0.5) * 1.8;
    return floor(grid.y * 0.105 + mound + shoulderL + shoulderR + rockRough);
}

// Wooden cross with subtle figure silhouette
// kind: 0 = central (Jesus), -1 = left thief, 1 = right thief
// Returns vec2(hitMask, materialId): 1=wood, 2=figure, 3=cloth/titulus, 4=crown/halo
vec2 drawCrossAndFigure(vec2 pix, vec2 base, float h, float halfArm, float armY, float thick, int kind, float t) {
    vec2 p = pix - base;
    if (abs(p.x) > halfArm + 8.0 || p.y < -6.0 || p.y > h + 10.0) return vec2(0.0);

    float wood = 0.0;
    float matId = 0.0;

    // Slight hand-hewn wobble for rustic wood
    float wob = floor(sin(p.y * 0.23 + float(kind) * 2.1) * 0.45);
    if (abs(p.x - wob) <= thick && p.y >= -4.0 && p.y <= h) {
        wood = 1.0;
        matId = 1.0;
    }
    // Crossbar (patibulum)
    float barWob = floor(sin(p.x * 0.26 + float(kind)) * 0.35);
    if (abs(p.x) <= halfArm && abs(p.y - armY - barWob) <= max(1.0, thick - 0.5)) {
        wood = 1.0;
        matId = 1.0;
    }
    // Central mortise/peg collar on main cross
    if (kind == 0 && abs(p.x) <= thick + 0.8 && abs(p.y - armY) <= thick + 0.6) {
        wood = 1.0;
        matId = 1.0;
    }

    // Small aged-wood/parchment titulus plaque (INRI) above Jesus' crossbar
    if (kind == 0 && abs(p.x) <= 4.2 && p.y >= h - 6.0 && p.y <= h - 2.0) {
        // Tiny dark pixel marks hinting at inscription
        if (abs(p.y - (h - 4.0)) < 0.6 && (abs(p.x) == 2.0 || abs(p.x) == 0.0)) return vec2(1.0, 1.0);
        return vec2(1.0, 3.0);
    }

    // Footrest (suppedaneum) on central cross
    if (kind == 0 && abs(p.x) <= 4.0 && p.y >= armY - 30.0 && p.y <= armY - 28.0) {
        wood = 1.0;
        matId = 1.0;
    }

    // Dignified silhouette of figure
    float body = 0.0;
    float armS = (kind == 0) ? 1.0 : 0.84;
    float headLean = (kind == 0) ? 1.1 : (kind == -1 ? 1.3 : -1.3);
    vec2 headC = vec2(headLean, armY - 3.5);
    float headR = (kind == 0) ? 3.2 : 2.6;

    // Head
    if (length((p - headC) * vec2(1.05, 0.92)) <= headR) {
        body = 1.0;
        matId = 2.0;
    }
    // Soft flowing hair / crown edge on central figure
    if (kind == 0 && length(p - (headC + vec2(-0.8, 0.4))) <= headR + 0.7 && p.y >= headC.y - 2.6) {
        body = 1.0;
        matId = 2.0;
    }
    // Neck & torso
    float dTorso = sdSegment(p, vec2(0.0, armY - 6.0), vec2(0.0, armY - 17.5 * armS));
    float torsoW = (p.y > armY - 12.0 * armS) ? 2.6 * armS : 2.1 * armS;
    if (dTorso <= torsoW) {
        body = 1.0;
        matId = 2.0;
    }
    // Outstretched arms gently sagging from shoulders to nailed hands
    vec2 shL = vec2(-2.2 * armS, armY - 5.2 * armS);
    vec2 shR = vec2( 2.2 * armS, armY - 5.2 * armS);
    vec2 handL = vec2(-halfArm + 2.2, armY + 0.2);
    vec2 handR = vec2( halfArm - 2.2, armY + 0.2);
    vec2 midL = mix(shL, handL, 0.5) + vec2(0.0, -1.3);
    vec2 midR = mix(shR, handR, 0.5) + vec2(0.0, -1.3);
    float armW = (kind == 0) ? 1.35 : 1.15;
    if (sdSegment(p, shL, midL) <= armW || sdSegment(p, midL, handL) <= armW ||
        sdSegment(p, shR, midR) <= armW || sdSegment(p, midR, handR) <= armW) {
        body = 1.0;
        matId = 2.0;
    }
    // Legs slightly bent toward footrest
    float kneeX = (kind == 0) ? 1.4 : (kind == -1 ? 1.2 : -1.2);
    vec2 hip = vec2(0.0, armY - 17.5 * armS);
    vec2 knee = vec2(kneeX, armY - 23.5 * armS);
    vec2 foot = vec2(0.0, armY - 28.5 * armS);
    if (sdSegment(p, hip, knee) <= 1.7 * armS || sdSegment(p, knee, foot) <= 1.45 * armS) {
        body = 1.0;
        matId = 2.0;
    }

    // Wind-stirred linen loincloth (perizonium)
    float breeze = sin(t * 2.2 + float(kind) * 1.4) * 1.1;
    if (abs(p.x - 0.6 * breeze * smoothstep(armY - 16.0 * armS, armY - 21.5 * armS, p.y)) <= 2.9 * armS &&
        p.y <= armY - 15.0 * armS && p.y >= armY - 19.6 * armS) {
        return vec2(1.0, 3.0);
    }
    // Fluttering cloth tail on central figure
    if (kind == 0 && p.x > 1.8 && p.x < 5.6 + breeze && p.y < armY - 15.5 && p.y > armY - 21.5) {
        float tail = abs((p.y - (armY - 17.5)) + (p.x - 2.0) * 0.45 - 0.35 * breeze);
        if (tail < 1.15) return vec2(1.0, 3.0);
    }

    if (body > 0.5) return vec2(1.0, matId);
    if (wood > 0.5) return vec2(1.0, 1.0);
    return vec2(0.0);
}

// Small hooded standing/kneeling figure silhouette with rounded shoulders
float drawMourner(vec2 pix, vec2 foot, float height, float lean, float kneel, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 9.0 || p.y < -1.0 || p.y > height + 5.0) return 0.0;
    float sway = sin(t * 1.5 + foot.x * 0.2) * 0.25;
    float headY = kneel > 0.5 ? height * 0.68 : height * 0.84;
    // Hooded head
    if (length((p - vec2(lean * 1.5, headY)) * vec2(1.0, 0.92)) <= 2.15) return 1.0;
    // Draped cloak body
    float wBase = kneel > 0.5 ? 4.8 : 3.4;
    float topY = headY - 1.4;
    if (p.y >= 0.0 && p.y <= topY) {
        float k = clamp(p.y / max(1.0, topY), 0.0, 1.0);
        float shoulderCurve = smoothstep(1.0, 0.55, k);
        float halfW = mix(wBase, 1.9, k * 0.65) * (0.72 + 0.28 * shoulderCurve);
        float cx = mix(kneel > 0.5 ? -lean * 0.6 : 0.0, lean * 1.3 + sway * 0.35, k);
        if (abs(p.x - cx) <= halfW) return 1.0;
    }
    return 0.0;
}

// Slender Mediterranean cypress silhouette
float drawCypress(vec2 pix, vec2 foot, float h, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 6.0 || p.y < -1.0 || p.y > h + 2.0) return 0.0;
    float sway = sin(t * 1.4 + foot.x * 0.13) * (p.y / h) * 0.9;
    float px = p.x - sway;
    if (p.y < 3.0) return abs(px) <= 0.8 ? 1.0 : 0.0;
    float k = (p.y - 3.0) / max(1.0, h - 3.0);
    float w = 3.2 * sin(pow(clamp(k, 0.0, 1.0), 0.72) * PI) + 0.35 * sin(p.y * 1.7);
    return abs(px) <= w ? 1.0 : 0.0;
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
    float my = mouse.y;

    float horizonY = floor(grid.y * 0.33);
    vec2 eclipsePos = floor(vec2(grid.x * 0.43 - mx * 3.0, grid.y * 0.64 - my * 2.0));
    float ecR = 14.5;

    // 1) Dramatic Eclipse Twilight Sky
    float gy = clamp((pix.y - horizonY) / max(1.0, grid.y - horizonY), 0.0, 1.0);
    vec3 skyRaw = mix(vec3(1.02, 0.48, 0.18), vec3(0.56, 0.19, 0.24), smoothstep(0.0, 0.30, gy));
    skyRaw = mix(skyRaw, vec3(0.18, 0.11, 0.24), smoothstep(0.28, 0.62, gy));
    skyRaw = mix(skyRaw, vec3(0.05, 0.05, 0.12), smoothstep(0.60, 1.00, gy));

    // Warm golden horizon break centered behind the central cross
    vec2 breakC = vec2(grid.x * 0.50 - mx * 1.5, horizonY + 12.0);
    float bDist = length((pix - breakC) * vec2(0.52, 1.15));
    skyRaw += vec3(1.05, 0.56, 0.18) * exp(-bDist / 58.0) * 0.55;
    skyRaw += vec3(1.20, 0.86, 0.38) * exp(-bDist / 26.0) * 0.38;

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Faint early stars in darkened eclipse zenith
    vec2 scell = floor(pix / 2.0);
    float st = hash12(scell * 1.37 + 19.3);
    if (st > 0.991 && gy > 0.45) {
        float tw = 0.5 + 0.5 * sin(iTime * (1.2 + st * 2.5) + st * 60.0);
        col += vec3(0.85, 0.82, 0.96) * tw * smoothstep(0.45, 0.82, gy) * 0.72;
    }

    // Subtle crepuscular god rays radiating behind the crosses from the eclipse
    vec2 toEc = pix - eclipsePos;
    float ecDist = length(toEc);
    float ecAng = atan(toEc.y, toEc.x);
    float rays = pow(max(0.0, sin(ecAng * 9.0 + 0.45 + sin(iTime * 0.12) * 0.08) * 0.5 + 0.5), 3.0);
    float rayMask = smoothstep(ecR + 2.0, ecR + 18.0, ecDist) * exp(-ecDist / 140.0);
    col += vec3(1.00, 0.68, 0.30) * rays * rayMask * 0.22;

    // Solar eclipse disc + delicate golden corona ring
    col += vec3(1.10, 0.68, 0.28) * exp(-max(0.0, ecDist - ecR) / 14.0) * 0.62;
    if (ecDist <= ecR + 1.8 && ecDist >= ecR - 0.6) {
        float corona = 0.85 + 0.15 * sin(ecAng * 12.0 + iTime * 0.5);
        col = mix(col, vec3(1.30, 0.98, 0.52) * corona, smoothstep(ecR + 1.8, ecR + 0.1, ecDist));
    }
    if (ecDist < ecR - 0.2) {
        col = vec3(0.04, 0.03, 0.08);
        // Tiny diamond-ring glint on lower-right limb toward the central cross
        float glint = exp(-length(pix - (eclipsePos + vec2(ecR * 0.72, -ecR * 0.68))) / 4.2);
        col += vec3(1.35, 1.05, 0.55) * glint * 0.90;
    }

    // Distant soft lightning glow inside far storm clouds (very subtle, rare)
    float flashL = pow(max(0.0, sin(iTime * 0.73) * sin(iTime * 1.91 + 0.8)), 14.0);
    col += vec3(0.65, 0.58, 0.95) * exp(-length(pix - vec2(grid.x * 0.14, grid.y * 0.76)) / 42.0) * flashL * 0.42;

    // 2) Two Parallax Layers of Puffy Backlit Storm Clouds (rim-lit from below & eclipse side)
    float wrapW = grid.x + 180.0;
    vec2 fc1 = vec2(mod(grid.x * 0.14 + iTime * 0.9, wrapW) - 90.0, grid.y * 0.82);
    vec2 fc2 = vec2(mod(grid.x * 0.78 + iTime * 0.7, wrapW) - 90.0, grid.y * 0.78);
    vec2 fc3 = vec2(mod(grid.x * 0.52 + iTime * 1.1, wrapW) - 90.0, grid.y * 0.88);
    float clFar = max(stormCloud(pix, fc1, 1.85), max(stormCloud(pix, fc2, 1.65), stormCloud(pix, fc3, 1.45)));
    if (clFar > 0.08) {
        float lit = smoothstep(170.0, 28.0, length(pix - eclipsePos));
        float lowerLit = smoothstep(grid.y * 0.90, grid.y * 0.70, pix.y);
        float edge = smoothstep(0.08, 0.30, clFar) * (1.0 - smoothstep(0.32, 0.70, clFar));
        vec3 cDark = vec3(0.09, 0.06, 0.15);
        vec3 cMid  = vec3(0.22, 0.13, 0.25);
        vec3 cRim  = mix(vec3(0.58, 0.24, 0.24), vec3(1.02, 0.62, 0.28), lit);
        vec3 cCol  = mix(cDark, cMid, smoothstep(0.65, 0.22, clFar));
        cCol = mix(cCol, cRim, edge * (0.25 + 0.75 * lowerLit) * (0.45 + 0.55 * lit));
        if (clFar > 0.16 || stipple2(pix) < (clFar - 0.08) * 12.0) col = cCol;
    }

    vec2 nc1 = vec2(mod(grid.x * 0.09 + iTime * 1.6, wrapW) - 90.0, grid.y * 0.63);
    vec2 nc2 = vec2(mod(grid.x * 0.88 + iTime * 1.4, wrapW) - 90.0, grid.y * 0.61);
    float clNear = max(stormCloud(pix, nc1, 1.38), stormCloud(pix, nc2, 1.42));
    if (clNear > 0.10) {
        float lit = smoothstep(180.0, 40.0, length(pix - eclipsePos));
        float botEdge = smoothstep(0.10, 0.30, clNear) * (1.0 - smoothstep(0.28, 0.58, clNear));
        vec3 nc = mix(vec3(0.07, 0.05, 0.12), vec3(0.18, 0.10, 0.21), smoothstep(0.58, 0.18, clNear));
        nc = mix(nc, vec3(0.86, 0.42, 0.22), botEdge * lit * 0.65);
        if (clNear > 0.18 || stipple2(pix) < (clNear - 0.10) * 12.0) col = nc;
    }

    // Distant soaring birds + subtle white dove rising in the light rays (easter egg!)
    for (int i = 0; i < 4; ++i) {
        float fi = float(i);
        float bx = mod(grid.x * (0.20 + fi * 0.18) + iTime * (3.2 + fi * 0.7), grid.x + 60.0) - 30.0;
        float by = grid.y * (0.50 + 0.08 * sin(fi * 2.3)) + sin(iTime * 1.8 + fi * 1.9) * 3.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float flap = sin(iTime * 6.5 + fi * 2.1) > 0.0 ? 1.0 : 0.0;
        if (abs(bp.x) <= 2.0 && abs(bp.y - abs(bp.x) * (flap > 0.5 ? 0.6 : -0.3)) < 0.6) {
            col = vec3(0.10, 0.07, 0.14);
        }
    }
    vec2 dovePos = floor(vec2(grid.x * 0.58 + sin(iTime * 0.45) * 8.0, grid.y * 0.57 + cos(iTime * 0.55) * 4.0));
    vec2 dp = pix - dovePos;
    float dFlap = sin(iTime * 5.2);
    if ((abs(dp.x) <= 1.2 && abs(dp.y) <= 0.7) ||
        (abs(dp.x) > 0.8 && abs(dp.x) <= 3.6 && abs(dp.y - abs(dp.x - 0.5) * (0.35 + 0.45 * dFlap)) < 0.7)) {
        col = vec3(1.18, 1.12, 0.96);
    }

    // 3) Far Judean Hills & Ancient Walled Jerusalem Silhouette (Right)
    float fh = farHillH(pix.x + mx * 4.0, grid.y);
    if (pix.y < fh) {
        vec3 fhCol = vec3(0.18, 0.10, 0.18);
        if (pix.y > fh - 1.5) fhCol = mix(fhCol, vec3(0.76, 0.36, 0.22), 0.55);
        col = fhCol;
    }

    // Jerusalem city silhouette firmly grounded into the far ridge
    float cityL = floor(grid.x * 0.67);
    float cityR = floor(grid.x * 0.94);
    float cityRidgeY = farHillH(floor((cityL + cityR) * 0.5) + mx * 4.0, grid.y);
    float cityBase = cityRidgeY - 4.0;
    if (pix.x >= cityL && pix.x <= cityR && pix.y >= fh - 16.0 && pix.y <= cityBase + 28.0) {
        float lx = floor(pix.x - cityL);
        float ly = floor(pix.y - cityBase);
        float wallW = cityR - cityL;
        float crenel = mod(lx, 4.0) < 2.0 ? 1.5 : 0.0;
        bool inCity = false;
        vec3 cityCol = vec3(0.14, 0.08, 0.15);

        // Deep limestone foundation wall grounded into the hillside
        if (ly >= -22.0 && ly <= 8.0 + crenel) inCity = true;
        if ((lx < 8.0 || lx > wallW - 8.0 || abs(lx - wallW * 0.34) < 4.5) && ly >= -22.0 && ly <= 14.5 + crenel) inCity = true;
        // Central grand temple/dome + side dome
        float domeX1 = wallW * 0.56;
        if (abs(lx - domeX1) <= 13.0 && ly >= 5.0 && ly <= 14.0) inCity = true;
        if (length((vec2(lx, ly) - vec2(domeX1, 14.0)) * vec2(0.85, 1.05)) <= 7.8) {
            inCity = true;
            cityCol = vec3(0.22, 0.13, 0.20);
            if (ly >= 18.0) cityCol = vec3(0.72, 0.40, 0.24);
        }
        float domeX2 = wallW * 0.22;
        if (length((vec2(lx, ly) - vec2(domeX2, 10.0)) * vec2(0.9, 1.0)) <= 4.5) inCity = true;
        // Square watchtower
        if (abs(lx - wallW * 0.78) <= 3.5 && ly >= 5.0 && ly <= 19.5 + crenel) inCity = true;
        // Subtle warm rim-light along upper wall crest
        if (inCity && ly >= 7.0 + crenel - 1.0 && ly <= 8.0 + crenel) cityCol = mix(cityCol, vec3(0.68, 0.36, 0.22), 0.45);

        if (inCity) {
            col = cityCol;
            // Warm distant oil-lamp windows glowing through dusk
            float winH = hash12(floor(vec2(lx / 4.0, (ly + 12.0) / 3.0)) + 7.1);
            if (ly >= -1.0 && ly <= 11.0 && mod(lx, 4.0) == 2.0 && mod(ly + 12.0, 3.0) == 1.0 && winH > 0.66) {
                float flk = 0.8 + 0.2 * sin(iTime * 3.1 + winH * 30.0);
                col = vec3(1.22, 0.80, 0.32) * flk;
            }
        }
    }

    // 4) Midground Ridge + Olive & Cypress Trees
    float mh = midHillH(pix.x + mx * 6.0, grid.y);
    if (pix.y < mh) {
        vec3 mhCol = vec3(0.11, 0.07, 0.13);
        if (pix.y > mh - 1.4) mhCol = mix(mhCol, vec3(0.62, 0.28, 0.18), 0.50);
        col = mhCol;
    }
    // Cypress trees along mid ridge
    for (int i = 0; i < 6; ++i) {
        float fx = i < 3 ? grid.x * (0.07 + float(i) * 0.055) : grid.x * (0.73 + float(i - 3) * 0.072);
        float fy = midHillH(fx + mx * 6.0, grid.y) - 1.0;
        if (drawCypress(pix, floor(vec2(fx, fy)), 14.0 + hash11(float(i)) * 7.0, iTime) > 0.5) {
            col = vec3(0.06, 0.04, 0.09);
        }
    }

    // 5) Three Crosses on Mount Calvary (drawn right behind hillside crest so bases plant cleanly!)
    vec2 cCenterBase = floor(vec2(grid.x * 0.50, calvaryH(grid, grid.x * 0.50) - 2.0));
    vec2 cLeftBase   = floor(vec2(grid.x * 0.37, calvaryH(grid, grid.x * 0.37) - 2.0));
    vec2 cRightBase  = floor(vec2(grid.x * 0.63, calvaryH(grid, grid.x * 0.63) - 2.0));

    // Soft reverent amber-white rim halo behind the central cross & head
    float centralGlow = exp(-length(pix - (cCenterBase + vec2(0.0, 48.0))) / 28.0);
    col += vec3(1.12, 0.72, 0.30) * centralGlow * 0.26;

    vec2 hitL = drawCrossAndFigure(pix, cLeftBase,   50.0, 14.0, 39.0, 1.5, -1, iTime);
    vec2 hitR = drawCrossAndFigure(pix, cRightBase,  50.0, 14.0, 39.0, 1.5,  1, iTime);
    vec2 hitC = drawCrossAndFigure(pix, cCenterBase, 68.0, 20.0, 52.0, 2.0,  0, iTime);

    vec2 crossHit = hitC.x > 0.5 ? hitC : (hitL.x > 0.5 ? hitL : hitR);
    if (crossHit.x > 0.5) {
        if (crossHit.y == 1.0) {
            // Weathered dark cedar wood with warm grain rim
            float grain = vnoise(vec2(pix.x * 0.6, pix.y * 0.25)) * 0.03;
            col = vec3(0.07 + grain, 0.045 + grain * 0.6, 0.055);
            // Subtle warm backlight on edges facing eclipse/horizon
            if (hitC.x > 0.5 && abs(pix.x - cCenterBase.x) >= 1.4 && pix.y > cCenterBase.y + 8.0) {
                col += vec3(0.32, 0.16, 0.08);
            }
        } else if (crossHit.y == 2.0) {
            col = vec3(0.05, 0.035, 0.06);
            if (hitC.x > 0.5) col += vec3(0.16, 0.09, 0.05);
        } else if (crossHit.y == 3.0) {
            // Soft linen cloth / INRI titulus catching the golden dusk light
            col = hitC.x > 0.5 ? vec3(0.66, 0.56, 0.44) : vec3(0.42, 0.34, 0.30);
        }
    }

    // Subtle delicate crown-light glint right above central figure's head
    if (hitC.x < 0.5) {
        vec2 haloC = cCenterBase + vec2(1.0, 48.5);
        float hd = length(pix - haloC);
        if (hd >= 4.4 && hd <= 5.6 && pix.y >= haloC.y - 1.0) {
            col += vec3(1.18, 0.90, 0.42) * (0.42 + 0.12 * sin(iTime * 1.4));
        }
    }

    // Wooden ladder leaning against rock near right cross
    vec2 ladA = cRightBase + vec2(10.0, 0.0);
    vec2 ladB = cRightBase + vec2(17.0, 22.0);
    float dRail1 = sdSegment(pix, ladA, ladB);
    float dRail2 = sdSegment(pix, ladA + vec2(5.0, 0.0), ladB + vec2(5.0, 0.0));
    bool onRung = false;
    for (int r = 1; r <= 5; ++r) {
        float rf = float(r) / 6.0;
        if (sdSegment(pix, mix(ladA, ladB, rf), mix(ladA + vec2(5.0, 0.0), ladB + vec2(5.0, 0.0), rf)) <= 0.55) {
            onRung = true;
        }
    }
    if (dRail1 <= 0.65 || dRail2 <= 0.65 || onRung) col = vec3(0.08, 0.05, 0.06);

    // 6) Mount Calvary Rocky Hillside Foreground
    float ch = calvaryH(grid, pix.x);
    vec2 torchPos = floor(vec2(grid.x * 0.27, calvaryH(grid, grid.x * 0.27) + 9.0));
    float torchFlick = 0.86 + 0.14 * sin(iTime * 7.8) * cos(iTime * 3.9);

    if (pix.y <= ch) {
        float depth = clamp((ch - pix.y) / 48.0, 0.0, 1.0);
        float strata = vnoise(vec2(pix.x * 0.06, pix.y * 0.18 + sin(pix.x * 0.05) * 1.2));
        float pebble = hash12(pix * 0.85);

        vec3 rockTop = vec3(0.20, 0.11, 0.13);
        vec3 rockMid = vec3(0.09, 0.055, 0.09);
        vec3 rockBot = vec3(0.04, 0.028, 0.06);
        vec3 hillCol = mix(rockTop, rockMid, smoothstep(0.0, 0.45, depth));
        hillCol = mix(hillCol, rockBot, smoothstep(0.42, 1.0, depth));
        if (strata > 0.62) hillCol *= 1.18;
        if (strata < 0.34) hillCol *= 0.80;
        if (pebble > 0.90) hillCol += vec3(0.04, 0.025, 0.02);

        // Winding dusty limestone path climbing from lower-left toward central cross
        float pathX = grid.x * (0.16 + 0.34 * smoothstep(8.0, ch, pix.y));
        float pathDist = abs(pix.x - pathX - sin(pix.y * 0.12) * 8.0);
        if (pathDist < 6.5 && pix.y < grid.y * 0.33) {
            hillCol = mix(hillCol, vec3(0.16, 0.10, 0.11), smoothstep(6.5, 2.0, pathDist) * 0.55);
        }

        // Warm rim-light along the top rocky crest from the golden horizon break
        float rimW = smoothstep(ch - 3.5, ch, pix.y);
        float centerRim = exp(-abs(pix.x - grid.x * 0.50) / 110.0);
        hillCol += vec3(0.68, 0.32, 0.16) * rimW * (0.35 + 0.65 * centerRim);

        // Localized warm torch/brazier glow on nearby rocks
        float tDist = length(pix - torchPos);
        hillCol += vec3(1.15, 0.58, 0.18) * exp(-tDist / 26.0) * 0.55 * torchFlick;

        // Subtle skull-shaped limestone boulder outcrop (Golgotha, "Place of the Skull")
        vec2 skullC = floor(vec2(grid.x * 0.44, calvaryH(grid, grid.x * 0.44) - 10.0));
        vec2 sp = pix - skullC;
        if (length(sp * vec2(0.88, 1.05)) < 4.5 &&
            length(sp - vec2(-1.4, -0.4)) > 1.2 &&
            length(sp - vec2( 1.5, -0.4)) > 1.2) {
            hillCol = mix(hillCol, vec3(0.24, 0.16, 0.15), 0.55);
        }

        col = hillCol;
    }

    // Clustered pixel grass tufts & rocky shrubs along the hillside
    for (int i = 0; i < 12; ++i) {
        float gx = floor(grid.x * (0.05 + hash11(float(i) * 3.17) * 0.90));
        float gyBase = calvaryH(grid, gx);
        float sway = sin(iTime * 2.0 + gx * 0.3) * 0.5;
        vec2 gp = pix - vec2(gx, gyBase);
        if (gp.y >= 0.0 && gp.y <= 3.0 && abs(gp.x) <= 2.4 - gp.y * 0.55) {
            if (mod(gp.x + 4.0, 2.0) < 1.2 || gp.y < 1.2) col = vec3(0.06, 0.04, 0.07);
        }
        if (gp.y >= 2.0 && gp.y <= 3.4 && abs(gp.x - sway) <= 0.7) col = vec3(0.06, 0.04, 0.07);
    }

    // 7) Mourners Kneeling Near Central Cross (Mary & John) + Roman Soldiers & Spears
    vec2 m1Foot = floor(vec2(grid.x * 0.545, calvaryH(grid, grid.x * 0.545) - 1.0));
    vec2 m2Foot = floor(vec2(grid.x * 0.578, calvaryH(grid, grid.x * 0.578) - 1.0));
    if (drawMourner(pix, m1Foot, 12.0, -0.9, 1.0, iTime) > 0.5) col = vec3(0.045, 0.032, 0.06);
    if (drawMourner(pix, m2Foot, 15.5, -0.4, 0.0, iTime) > 0.5) col = vec3(0.05, 0.035, 0.065);

    // Roman centurion & soldier with crested helmets & tall glinting spears on left slope
    vec2 s1Foot = floor(vec2(grid.x * 0.30, calvaryH(grid, grid.x * 0.30) - 1.0));
    vec2 s2Foot = floor(vec2(grid.x * 0.24, calvaryH(grid, grid.x * 0.24) - 1.0));
    if (drawMourner(pix, s1Foot, 15.5, 0.3, 0.0, iTime) > 0.5) col = vec3(0.055, 0.035, 0.06);
    // Centurion red helmet crest
    if (abs(pix.x - (s1Foot.x + 0.4)) <= 1.8 && pix.y >= s1Foot.y + 14.5 && pix.y <= s1Foot.y + 16.5) {
        col = vec3(0.56, 0.12, 0.14);
    }
    // Flowing red centurion cloak
    float cWave = sin(iTime * 2.8) * 1.1;
    if (pix.x < s1Foot.x - 1.0 && pix.x > s1Foot.x - 6.0 - cWave && pix.y > s1Foot.y + 3.0 && pix.y < s1Foot.y + 11.0) {
        col = vec3(0.42, 0.09, 0.11);
    }
    if (drawMourner(pix, s2Foot, 15.0, 0.2, 0.0, iTime) > 0.5) col = vec3(0.055, 0.035, 0.06);

    // Tall Roman spears with subtle metallic tip glint
    for (int i = 0; i < 2; ++i) {
        vec2 base = (i == 0 ? s1Foot + vec2(3.0, 0.0) : s2Foot + vec2(-3.0, 0.0));
        if (abs(pix.x - base.x) < 0.7 && pix.y >= base.y && pix.y <= base.y + 24.0) col = vec3(0.06, 0.04, 0.06);
        if (abs(pix.x - base.x) <= 0.8 && pix.y > base.y + 24.0 && pix.y <= base.y + 27.5) {
            col = vec3(0.92, 0.80, 0.64);
        }
    }

    // Solid Roman iron brazier / torch pole grounded in the hillside
    if (abs(pix.x - torchPos.x) <= 0.9 && pix.y >= calvaryH(grid, torchPos.x) - 2.0 && pix.y <= torchPos.y) {
        col = vec3(0.05, 0.035, 0.055);
    }
    // Iron brazier cup
    if (abs(pix.x - torchPos.x) <= 2.4 && pix.y >= torchPos.y - 1.2 && pix.y <= torchPos.y + 0.6) {
        col = vec3(0.06, 0.04, 0.06);
    }
    float flDist = length(pix - (torchPos + vec2(0.0, 2.0)));
    if (flDist < 2.4 && pix.y >= torchPos.y) {
        col = mix(vec3(1.30, 0.92, 0.34), vec3(1.10, 0.42, 0.12), flDist / 2.4) * torchFlick;
    }
    col += vec3(1.12, 0.56, 0.18) * exp(-flDist / 18.0) * 0.46 * torchFlick;

    // 8) Gentle Wind-Blown Dust Motes / Ash Specks Drifting Across the Rays
    for (int i = 0; i < 18; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.13) * grid.x + iTime * (3.5 + hash11(fi * 2.9) * 3.5), grid.x);
        float py = mod(hash11(fi * 4.21) * grid.y * 0.75 + sin(iTime * 0.8 + fi) * 4.0, grid.y * 0.75) + grid.y * 0.08;
        if (length(pix - floor(vec2(px, py))) < 0.65) {
            float mGlow = exp(-length(vec2(px, py) - eclipsePos) / 140.0);
            col += mix(vec3(0.45, 0.30, 0.25), vec3(1.15, 0.82, 0.42), mGlow) * 0.75;
        }
    }

    // Subtle cinematic vignette & soft ACES tone curve
    float vig = 1.0 - smoothstep(0.46, 0.98, length((uv - 0.5) * vec2(1.05, 0.92)));
    col *= 0.84 + 0.16 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
