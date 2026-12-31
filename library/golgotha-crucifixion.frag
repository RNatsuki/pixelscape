// Monte Gólgota — La Crucifixión (Edición Completa / Pixel-Art Diorama)
// Richly detailed, animated twilight eclipse over Calvary:
// - Pulsing solar eclipse with diamond-ring glint, drifting crepuscular rays & central light shaft
// - Two parallax layers of backlit storm clouds + rare distant forked lightning & shooting star
// - Walled Jerusalem with arched aqueduct, domes, beacon fire, temple lights, banners & hearth smoke
// - Olive grove & swaying cypress silhouettes across layered Judean hills with drifting valley mist
// - Distant animated torch procession along the valley road toward Calvary
// - Three detailed hand-hewn crosses with wedges, INRI plaque, iron nail glints, crown-light & fluttering linen
// - Wooden ladder, coiled rope, bucket/hyssop reed, skull-shaped rock outcrop (Golgotha)
// - Mary, John & mourning woman with tiny flickering oil lamp; kneeling & gentle breeze motion
// - Roman centurion & soldiers with crested helmets, glinting spears, scutum shield & rippling red banner
// - Flickering iron brazier with curling smoke plume & rising glowing embers casting warm rock light
// - Foreground swaying olive branches & dry grass, drifting golden dust motes, birds & soaring white dove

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

// Distant forked lightning bolt (rare, gentle)
float lightningBolt(vec2 pix, float baseX, float topY, float botY, float seed) {
    if (pix.y < botY || pix.y > topY) return 0.0;
    float k = (topY - pix.y) / max(1.0, topY - botY);
    float zig = sin(k * 16.0 + seed * 10.0) * 5.0 + sin(k * 35.0 + seed * 23.0) * 2.2;
    float bx = baseX + zig * smoothstep(0.0, 0.2, k);
    float d = abs(pix.x - bx);
    // Secondary branch
    if (k > 0.35 && k < 0.78) {
        float bk = (k - 0.35) / 0.43;
        float brX = baseX + sin(0.35 * 16.0 + seed * 10.0) * 5.0 + bk * 11.0 + sin(bk * 14.0) * 1.8;
        d = min(d, abs(pix.x - brX) * 1.25);
    }
    return smoothstep(1.3, 0.2, d);
}

// Wooden cross with respectful silhouette & animated wind-stirred cloth
// kind: 0 = central (Jesus), -1 = left thief, 1 = right thief
// Returns vec2(hitMask, materialId): 1=wood, 2=figure, 3=cloth/titulus, 4=nail glint
vec2 drawCrossAndFigure(vec2 pix, vec2 base, float h, float halfArm, float armY, float thick, int kind, float t) {
    vec2 p = pix - base;
    if (abs(p.x) > halfArm + 10.0 || p.y < -6.0 || p.y > h + 10.0) return vec2(0.0);

    float wood = 0.0;
    float matId = 0.0;

    // Rustic hand-hewn vertical beam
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
    if (kind == 0 && abs(p.x) <= thick + 0.9 && abs(p.y - armY) <= thick + 0.7) {
        wood = 1.0;
        matId = 1.0;
    }
    // Timber support wedges at base
    if (abs(p.x) <= thick + 2.2 && p.y >= -2.0 && p.y <= 3.0) {
        wood = 1.0;
        matId = 1.0;
    }

    // Small aged-wood/parchment titulus plaque (INRI) above Jesus' crossbar
    if (kind == 0 && abs(p.x) <= 4.3 && p.y >= h - 6.0 && p.y <= h - 2.0) {
        if (abs(p.y - (h - 4.0)) < 0.6 && (abs(p.x) == 2.0 || abs(p.x) == 0.0)) return vec2(1.0, 1.0);
        return vec2(1.0, 3.0);
    }

    // Footrest (suppedaneum) on central cross
    if (kind == 0 && abs(p.x) <= 4.2 && p.y >= armY - 30.0 && p.y <= armY - 28.0) {
        wood = 1.0;
        matId = 1.0;
    }

    // Dignified silhouette of figure
    float body = 0.0;
    float armS = (kind == 0) ? 1.0 : 0.84;
    float headLean = (kind == 0) ? 1.1 : (kind == -1 ? 1.3 : -1.3);
    vec2 headC = vec2(headLean, armY - 3.5);
    float headR = (kind == 0) ? 3.2 : 2.6;

    if (length((p - headC) * vec2(1.05, 0.92)) <= headR) {
        body = 1.0;
        matId = 2.0;
    }
    // Gently wind-stirred hair on central figure
    float hairSway = sin(t * 2.1) * 0.4;
    if (kind == 0 && length(p - (headC + vec2(-0.9 + hairSway * 0.5, 0.3))) <= headR + 0.75 && p.y >= headC.y - 2.8) {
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

    // Outstretched arms gently sagging toward nailed hands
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

    // Subtle metallic nail glint on central cross hands & feet
    if (kind == 0) {
        if (length(p - handL) < 0.7 || length(p - handR) < 0.7 ||
            length(p - vec2(0.0, armY - 28.5)) < 0.7) {
            return vec2(1.0, 4.0);
        }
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

    // Animated linen loincloth (perizonium) with flowing tail
    float breeze = sin(t * 2.5 + float(kind) * 1.4) * 1.25;
    if (abs(p.x - 0.6 * breeze * smoothstep(armY - 16.0 * armS, armY - 21.5 * armS, p.y)) <= 2.9 * armS &&
        p.y <= armY - 15.0 * armS && p.y >= armY - 19.6 * armS) {
        return vec2(1.0, 3.0);
    }
    if (kind == 0 && p.x > 1.8 && p.x < 7.2 + breeze && p.y < armY - 15.2 && p.y > armY - 22.8) {
        float wave = sin((p.x - 2.0) * 0.85 - t * 3.8) * 0.75;
        float tail = abs((p.y - (armY - 17.5)) + (p.x - 2.0) * 0.55 - wave - 0.35 * breeze);
        if (tail < 1.15 * smoothstep(8.2, 2.5, p.x)) return vec2(1.0, 3.0);
    }

    if (body > 0.5) return vec2(1.0, matId);
    if (wood > 0.5) return vec2(1.0, 1.0);
    return vec2(0.0);
}

// Hooded standing/kneeling figure silhouette with gentle breathing sway
float drawMourner(vec2 pix, vec2 foot, float height, float lean, float kneel, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 9.0 || p.y < -1.0 || p.y > height + 5.0) return 0.0;
    float breath = sin(t * 1.35 + foot.x * 0.31) * 0.28;
    float sway = sin(t * 1.55 + foot.x * 0.2) * 0.26;
    float headY = (kneel > 0.5 ? height * 0.68 : height * 0.84) + breath;
    if (length((p - vec2(lean * 1.5, headY)) * vec2(1.0, 0.92)) <= 2.15) return 1.0;
    float wBase = kneel > 0.5 ? 4.9 : 3.4;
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
    float sway = sin(t * 1.4 + foot.x * 0.13) * (p.y / h) * 0.95;
    float px = p.x - sway;
    if (p.y < 3.0) return abs(px) <= 0.8 ? 1.0 : 0.0;
    float k = (p.y - 3.0) / max(1.0, h - 3.0);
    float w = 3.2 * sin(pow(clamp(k, 0.0, 1.0), 0.72) * PI) + 0.35 * sin(p.y * 1.7);
    return abs(px) <= w ? 1.0 : 0.0;
}

// Gnarled olive tree silhouette for midground slopes
float drawOliveTree(vec2 pix, vec2 foot, float sc, float t) {
    vec2 p = (pix - foot) / sc;
    if (abs(p.x) > 10.0 || p.y < -1.0 || p.y > 14.0) return 0.0;
    float sway = sin(t * 1.2 + foot.x * 0.17) * 0.45;
    if (abs(p.x - sin(p.y * 0.4) * 0.6) <= 1.1 && p.y >= 0.0 && p.y <= 6.2) return 1.0;
    float c1 = length((p - vec2(-3.2 + sway, 7.6)) * vec2(0.85, 1.15));
    float c2 = length((p - vec2( 0.4 + sway, 8.8)) * vec2(0.78, 1.08));
    float c3 = length((p - vec2( 3.6 + sway, 7.4)) * vec2(0.88, 1.18));
    return (c1 < 3.6 || c2 < 4.2 || c3 < 3.4) ? 1.0 : 0.0;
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
    vec3 skyRaw = mix(vec3(1.04, 0.49, 0.18), vec3(0.56, 0.19, 0.25), smoothstep(0.0, 0.30, gy));
    skyRaw = mix(skyRaw, vec3(0.18, 0.11, 0.24), smoothstep(0.28, 0.62, gy));
    skyRaw = mix(skyRaw, vec3(0.045, 0.045, 0.115), smoothstep(0.60, 1.00, gy));

    // Warm golden horizon break centered behind the central cross
    vec2 breakC = vec2(grid.x * 0.50 - mx * 1.5, horizonY + 12.0);
    float bDist = length((pix - breakC) * vec2(0.50, 1.15));
    float horizonPulse = 0.94 + 0.06 * sin(iTime * 0.65);
    skyRaw += vec3(1.05, 0.56, 0.18) * exp(-bDist / 60.0) * 0.56 * horizonPulse;
    skyRaw += vec3(1.22, 0.88, 0.40) * exp(-bDist / 28.0) * 0.40 * horizonPulse;

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Twinkling early stars in darkened eclipse zenith
    vec2 scell = floor(pix / 2.0);
    float st = hash12(scell * 1.37 + 19.3);
    if (st > 0.990 && gy > 0.42) {
        float tw = 0.45 + 0.55 * sin(iTime * (1.2 + st * 2.8) + st * 60.0);
        col += vec3(0.86, 0.84, 0.98) * tw * smoothstep(0.42, 0.82, gy) * 0.78;
    }

    // Occasional gentle shooting star crossing the upper zenith
    float shootPhase = mod(iTime * 0.16, 1.0);
    if (shootPhase < 0.18) {
        float sk = shootPhase / 0.18;
        vec2 sHead = vec2(grid.x * (0.78 - sk * 0.34), grid.y * (0.93 - sk * 0.14));
        vec2 sTail = sHead + vec2(18.0, 7.5);
        float sd = sdSegment(pix, sHead, sTail);
        float sAlong = clamp(dot(pix - sHead, sTail - sHead) / max(1.0, dot(sTail - sHead, sTail - sHead)), 0.0, 1.0);
        float sFade = sin(sk * PI) * (1.0 - sAlong);
        if (sd < 0.85) col += vec3(1.20, 1.10, 0.88) * sFade * 0.85;
    }

    // Faint high-altitude twilight cirrus wisps behind the stars
    float cirrus = vnoise(vec2(uv.x * 9.0 - iTime * 0.015, uv.y * 28.0 + sin(uv.x * 5.0) * 0.6));
    col += vec3(0.46, 0.24, 0.34) * smoothstep(0.62, 0.90, cirrus) * smoothstep(0.32, 0.68, gy) * 0.14;

    // Animated crepuscular god rays radiating behind the crosses from the eclipse
    vec2 toEc = pix - eclipsePos;
    float ecDist = length(toEc);
    float ecAng = atan(toEc.y, toEc.x);
    float rays = pow(max(0.0, sin(ecAng * 9.0 + 0.45 + sin(iTime * 0.16) * 0.10) * 0.5 + 0.5), 3.0);
    float rayMask = smoothstep(ecR + 2.0, ecR + 18.0, ecDist) * exp(-ecDist / 148.0);
    col += vec3(1.02, 0.70, 0.32) * rays * rayMask * (0.20 + 0.04 * sin(iTime * 0.45));

    // Gentle diagonal sacred light shaft descending from eclipse toward the central cross
    vec2 shaftA = eclipsePos + vec2(ecR * 0.65, -ecR * 0.55);
    vec2 shaftB = vec2(grid.x * 0.50, horizonY + 10.0);
    float dShaft = sdSegment(pix, shaftA, shaftB);
    float shaftPulse = 0.85 + 0.15 * sin(iTime * 0.75);
    col += vec3(1.16, 0.86, 0.44) * exp(-dShaft / 12.0) * 0.14 * shaftPulse;

    // Solar eclipse disc + pulsing golden corona ring + diamond-ring glint
    float corPulse = 0.90 + 0.10 * sin(iTime * 1.1);
    col += vec3(1.12, 0.70, 0.28) * exp(-max(0.0, ecDist - ecR) / 15.0) * 0.64 * corPulse;
    if (ecDist <= ecR + 2.0 && ecDist >= ecR - 0.6) {
        float corona = 0.82 + 0.18 * sin(ecAng * 12.0 + iTime * 0.65);
        col = mix(col, vec3(1.32, 1.00, 0.54) * corona, smoothstep(ecR + 2.0, ecR + 0.1, ecDist));
    }
    if (ecDist < ecR - 0.2) {
        col = vec3(0.038, 0.028, 0.075);
        float glint = exp(-length(pix - (eclipsePos + vec2(ecR * 0.72, -ecR * 0.68))) / 4.4);
        col += vec3(1.38, 1.08, 0.58) * glint * (0.85 + 0.20 * sin(iTime * 2.1));
    }

    // Subtle outer crimson-gold corona ring shimmer around the eclipse
    if (ecDist > ecR + 2.0 && ecDist < ecR + 7.5) {
        float outerRing = exp(-pow((ecDist - (ecR + 4.4)) / 1.6, 2.0));
        float flare = 0.72 + 0.28 * sin(ecAng * 7.0 - iTime * 0.55);
        col += vec3(0.95, 0.42, 0.22) * outerRing * flare * 0.22;
    }

    // Rare distant forked lightning illuminating far left & far right storm banks (alternating)
    float lCycle = mod(iTime, 11.5);
    float flashL = exp(-abs(lCycle - 2.3) * 14.0) + 0.55 * exp(-abs(lCycle - 2.52) * 18.0);
    if (flashL > 0.02) {
        float bolt = lightningBolt(pix, grid.x * 0.14, grid.y * 0.78, horizonY + 8.0, floor(iTime / 11.5));
        col += vec3(0.88, 0.84, 1.25) * bolt * flashL * 0.85;
        col += vec3(0.55, 0.48, 0.90) * exp(-length(pix - vec2(grid.x * 0.14, grid.y * 0.74)) / 52.0) * flashL * 0.36;
    }
    float rCycle = mod(iTime + 5.8, 13.5);
    float flashR = exp(-abs(rCycle - 3.1) * 15.0);
    if (flashR > 0.02) {
        float boltR = lightningBolt(pix, grid.x * 0.86, grid.y * 0.76, horizonY + 12.0, floor((iTime + 5.8) / 13.5) + 4.0);
        col += vec3(0.82, 0.76, 1.18) * boltR * flashR * 0.55;
        col += vec3(0.48, 0.40, 0.82) * exp(-length(pix - vec2(grid.x * 0.86, grid.y * 0.72)) / 48.0) * flashR * 0.26;
    }

    // 2) Two Parallax Layers of Puffy Backlit Storm Clouds + gentle breathing eclipse haze
    float darkCycle = 0.5 + 0.5 * sin(iTime * 0.22);
    float haze = exp(-length((pix - eclipsePos) * vec2(0.45, 0.90)) / 78.0);
    col = mix(col, vec3(0.06, 0.04, 0.11), haze * darkCycle * 0.18);

    float wrapW = grid.x + 180.0;
    vec2 fc1 = vec2(mod(grid.x * 0.14 + iTime * 1.1, wrapW) - 90.0, grid.y * 0.82);
    vec2 fc2 = vec2(mod(grid.x * 0.78 + iTime * 0.9, wrapW) - 90.0, grid.y * 0.78);
    vec2 fc3 = vec2(mod(grid.x * 0.52 + iTime * 1.3, wrapW) - 90.0, grid.y * 0.88);
    float clFar = max(stormCloud(pix, fc1, 1.85), max(stormCloud(pix, fc2, 1.65), stormCloud(pix, fc3, 1.45)));
    if (clFar > 0.08) {
        float lit = smoothstep(175.0, 28.0, length(pix - eclipsePos));
        float lowerLit = smoothstep(grid.y * 0.90, grid.y * 0.70, pix.y);
        float edge = smoothstep(0.08, 0.30, clFar) * (1.0 - smoothstep(0.32, 0.70, clFar));
        vec3 cDark = vec3(0.09, 0.06, 0.15);
        vec3 cMid  = vec3(0.22, 0.13, 0.25);
        vec3 cRim  = mix(vec3(0.58, 0.24, 0.24), vec3(1.02, 0.62, 0.28), lit);
        vec3 cCol  = mix(cDark, cMid, smoothstep(0.65, 0.22, clFar));
        cCol = mix(cCol, cRim, edge * (0.25 + 0.75 * lowerLit) * (0.45 + 0.55 * lit));
        if (pix.x < grid.x * 0.35) cCol += vec3(0.40, 0.38, 0.68) * flashL * 0.38;
        if (clFar > 0.16 || stipple2(pix) < (clFar - 0.08) * 12.0) col = cCol;
    }

    vec2 nc1 = vec2(mod(grid.x * 0.09 + iTime * 2.0, wrapW) - 90.0, grid.y * 0.63);
    vec2 nc2 = vec2(mod(grid.x * 0.88 + iTime * 1.7, wrapW) - 90.0, grid.y * 0.61);
    float clNear = max(stormCloud(pix, nc1, 1.38), stormCloud(pix, nc2, 1.42));
    if (clNear > 0.10) {
        float lit = smoothstep(185.0, 40.0, length(pix - eclipsePos));
        float botEdge = smoothstep(0.10, 0.30, clNear) * (1.0 - smoothstep(0.28, 0.58, clNear));
        vec3 nc = mix(vec3(0.07, 0.05, 0.12), vec3(0.18, 0.10, 0.21), smoothstep(0.58, 0.18, clNear));
        nc = mix(nc, vec3(0.88, 0.44, 0.22), botEdge * lit * 0.68);
        if (clNear > 0.18 || stipple2(pix) < (clNear - 0.10) * 12.0) col = nc;
    }

    // Distant flock of birds + graceful white dove soaring through the light shaft
    for (int i = 0; i < 6; ++i) {
        float fi = float(i);
        float bx = mod(grid.x * (0.14 + fi * 0.15) + iTime * (3.4 + fi * 0.55), grid.x + 70.0) - 35.0;
        float by = grid.y * (0.48 + 0.09 * sin(fi * 2.3)) + sin(iTime * 1.8 + fi * 1.9) * 3.2;
        vec2 bp = pix - floor(vec2(bx, by));
        float flap = sin(iTime * 6.5 + fi * 2.1) > 0.0 ? 1.0 : 0.0;
        if (abs(bp.x) <= 2.0 && abs(bp.y - abs(bp.x) * (flap > 0.5 ? 0.6 : -0.3)) < 0.6) {
            col = vec3(0.09, 0.06, 0.13);
        }
    }
    vec2 dovePos = floor(vec2(grid.x * 0.57 + sin(iTime * 0.42) * 14.0, grid.y * 0.58 + cos(iTime * 0.54) * 5.0));
    vec2 dp = pix - dovePos;
    float dFlap = sin(iTime * 5.6);
    col += vec3(1.15, 1.02, 0.72) * exp(-length(dp) / 7.5) * 0.18;
    if ((abs(dp.x) <= 1.3 && abs(dp.y) <= 0.75) ||
        (abs(dp.x) > 0.8 && abs(dp.x) <= 3.8 && abs(dp.y - abs(dp.x - 0.5) * (0.35 + 0.48 * dFlap)) < 0.72)) {
        col = vec3(1.24, 1.18, 1.00);
    }

    // Distant Judean hillside terrace walls + tiny shepherd campfires on left hill
    float fh = farHillH(pix.x + mx * 4.0, grid.y);
    if (pix.y < fh) {
        float cShadow = 0.88 + 0.12 * sin(pix.x * 0.03 - iTime * 0.28);
        vec3 fhCol = vec3(0.18, 0.10, 0.18) * cShadow;
        // Subtle horizontal agricultural terrace lines on far Judean slope
        if (pix.y < fh - 3.0 && mod(floor(pix.y + sin(pix.x * 0.03) * 1.5), 5.0) == 0.0) {
            fhCol *= 1.16;
        }
        if (pix.y > fh - 1.6) fhCol = mix(fhCol, vec3(0.78, 0.36, 0.22), 0.56);
        col = fhCol;
    }
    // Two tiny distant shepherd campfires twinkling on the left ridge + grazing sheep flock
    for (int f = 0; f < 2; ++f) {
        float cx = grid.x * (f == 0 ? 0.11 : 0.21);
        vec2 campP = floor(vec2(cx, farHillH(cx + mx * 4.0, grid.y) - 6.0));
        float cf = 0.78 + 0.22 * sin(iTime * (6.2 + float(f) * 2.1));
        if (length(pix - campP) < 0.9) col = vec3(1.26, 0.78, 0.28) * cf;
        col += vec3(1.00, 0.48, 0.14) * exp(-length(pix - campP) / 5.5) * 0.24 * cf;
        if (f == 0) {
            // Tiny cream pixel flock of sheep beside left campfire
            for (int sh = 0; sh < 4; ++sh) {
                float sf = float(sh);
                float sx = cx + 6.0 + sf * 3.8 + sin(iTime * 0.35 + sf * 1.9) * 0.9;
                float sy = farHillH(sx + mx * 4.0, grid.y) - 6.0;
                if (length((pix - floor(vec2(sx, sy))) * vec2(0.75, 1.25)) < 1.1) col = vec3(0.82, 0.74, 0.66);
            }
        }
    }

    // Arched Roman aqueduct leading from left toward Jerusalem
    float aqL = floor(grid.x * 0.58);
    float aqR = floor(grid.x * 0.675);
    float aqTop = farHillH(aqR + mx * 4.0, grid.y) + 2.0;
    if (pix.x >= aqL && pix.x <= aqR && pix.y >= fh - 4.0 && pix.y <= aqTop) {
        float ax = mod(floor(pix.x - aqL), 7.0) - 3.5;
        bool inArch = (pix.y < aqTop - 3.0) && (length(vec2(ax, pix.y - (aqTop - 6.0))) < 2.3 || (abs(ax) < 2.1 && pix.y < aqTop - 6.0));
        if (!inArch) col = vec3(0.15, 0.09, 0.16);
    }

    // Jerusalem city silhouette firmly grounded into far ridge
    float cityL = floor(grid.x * 0.67);
    float cityR = floor(grid.x * 0.95);
    float cityRidgeY = farHillH(floor((cityL + cityR) * 0.5) + mx * 4.0, grid.y);
    float cityBase = cityRidgeY - 4.0;
    // Faint drifting hearth smoke from Jerusalem towers
    for (int s = 0; s < 5; ++s) {
        float sf = float(s);
        float sLife = mod(iTime * 0.22 + sf * 0.2, 1.0);
        vec2 smP = floor(vec2(cityL + (cityR - cityL) * 0.78 + sLife * 14.0 + sin(iTime * 1.4 + sf) * 2.0,
                              cityBase + 19.0 + sLife * 18.0));
        if (length(pix - smP) < 1.8 + sLife * 1.8) {
            col = mix(col, vec3(0.32, 0.20, 0.26), (1.0 - sLife) * 0.35);
        }
    }
    if (pix.x >= cityL && pix.x <= cityR && pix.y >= fh - 16.0 && pix.y <= cityBase + 29.0) {
        float lx = floor(pix.x - cityL);
        float ly = floor(pix.y - cityBase);
        float wallW = cityR - cityL;
        float crenel = mod(lx, 4.0) < 2.0 ? 1.5 : 0.0;
        bool inCity = false;
        vec3 cityCol = vec3(0.14, 0.08, 0.15);

        if (ly >= -22.0 && ly <= 8.0 + crenel) inCity = true;
        if ((lx < 8.0 || lx > wallW - 8.0 || abs(lx - wallW * 0.34) < 4.5) && ly >= -22.0 && ly <= 14.5 + crenel) inCity = true;
        float domeX1 = wallW * 0.56;
        if (abs(lx - domeX1) <= 13.5 && ly >= 5.0 && ly <= 14.0) inCity = true;
        if (length((vec2(lx, ly) - vec2(domeX1, 14.0)) * vec2(0.85, 1.05)) <= 8.0) {
            inCity = true;
            cityCol = vec3(0.22, 0.13, 0.20);
            if (ly >= 18.0) cityCol = vec3(0.76, 0.42, 0.24);
        }
        float domeX2 = wallW * 0.22;
        if (length((vec2(lx, ly) - vec2(domeX2, 10.0)) * vec2(0.9, 1.0)) <= 4.5) inCity = true;
        // Watchtower with fluttering tiny banner
        float wtX = wallW * 0.78;
        if (abs(lx - wtX) <= 3.5 && ly >= 5.0 && ly <= 19.5 + crenel) inCity = true;
        if (abs(lx - wtX) < 0.6 && ly > 19.5 && ly <= 25.0) inCity = true;
        if (lx > wtX && lx <= wtX + 4.5 && abs(ly - (23.5 + sin(iTime * 4.2 + lx * 0.9) * 0.5)) <= 1.2) {
            inCity = true;
            cityCol = vec3(0.55, 0.14, 0.16);
        }
        if (inCity && ly >= 7.0 + crenel - 1.0 && ly <= 8.0 + crenel) cityCol = mix(cityCol, vec3(0.70, 0.36, 0.22), 0.48);

        if (inCity) {
            col = cityCol;
            // Warm flickering oil-lamp windows
            float winH = hash12(floor(vec2(lx / 4.0, (ly + 12.0) / 3.0)) + 7.1);
            if (ly >= -1.0 && ly <= 11.0 && mod(lx, 4.0) == 2.0 && mod(ly + 12.0, 3.0) == 1.0 && winH > 0.64) {
                float flk = 0.78 + 0.22 * sin(iTime * 3.4 + winH * 30.0);
                col = vec3(1.24, 0.82, 0.32) * flk;
            }
        }
    }
    // Flickering beacon brazier on Jerusalem left corner tower
    vec2 beaconP = floor(vec2(cityL + 4.0, cityBase + 16.5));
    float bFlk = 0.82 + 0.18 * sin(iTime * 8.2);
    if (length(pix - beaconP) < 1.3) col = vec3(1.34, 0.88, 0.32) * bFlk;
    col += vec3(1.10, 0.56, 0.18) * exp(-length(pix - beaconP) / 8.0) * 0.30 * bFlk;

    // Bright guiding star with delicate cross-flare over Jerusalem's central dome
    vec2 jStar = floor(vec2(cityL + (cityR - cityL) * 0.56, cityBase + 46.0));
    float jsTw = 0.82 + 0.18 * sin(iTime * 1.9);
    float jsD = length(pix - jStar);
    if (jsD < 1.2) col = vec3(1.36, 1.28, 0.96) * jsTw;
    if ((abs(pix.x - jStar.x) < 0.6 && abs(pix.y - jStar.y) <= 4.5) ||
        (abs(pix.y - jStar.y) < 0.6 && abs(pix.x - jStar.x) <= 4.5)) {
        col += vec3(1.18, 1.06, 0.72) * (1.0 - jsD / 5.0) * 0.65 * jsTw;
    }
    col += vec3(1.14, 0.96, 0.62) * exp(-jsD / 7.5) * 0.28 * jsTw;

    // Gentle drifting valley mist layer behind midground ridge
    float mistY = horizonY - 8.0 + sin(pix.x * 0.04 + iTime * 0.25) * 3.0;
    float mist = exp(-abs(pix.y - mistY) / 9.0) * vnoise(vec2(pix.x * 0.03 - iTime * 0.18, 2.7));
    col = mix(col, vec3(0.62, 0.34, 0.28), mist * 0.22);

    // 4) Midground Ridge + Olive Grove, Cypress Trees & Distant Torch Procession
    float mh = midHillH(pix.x + mx * 6.0, grid.y);
    if (pix.y < mh) {
        vec3 mhCol = vec3(0.11, 0.07, 0.13);
        if (pix.y > mh - 1.4) mhCol = mix(mhCol, vec3(0.64, 0.29, 0.19), 0.50);
        col = mhCol;
    }
    for (int i = 0; i < 6; ++i) {
        float fx = i < 3 ? grid.x * (0.06 + float(i) * 0.055) : grid.x * (0.74 + float(i - 3) * 0.072);
        float fy = midHillH(fx + mx * 6.0, grid.y) - 1.0;
        if (drawCypress(pix, floor(vec2(fx, fy)), 14.0 + hash11(float(i)) * 7.0, iTime) > 0.5) {
            col = vec3(0.06, 0.04, 0.09);
        }
    }
    // Small dark ravens circling around the left cypress grove (contrast to the white dove)
    for (int r = 0; r < 3; ++r) {
        float rf = float(r);
        float rx = grid.x * 0.11 + cos(iTime * 0.85 + rf * 2.1) * (11.0 + rf * 3.0);
        float ry = midHillH(grid.x * 0.11 + mx * 6.0, grid.y) + 18.0 + sin(iTime * 1.15 + rf * 2.1) * 4.5;
        vec2 rp = pix - floor(vec2(rx, ry));
        float rFlap = sin(iTime * 7.2 + rf * 1.9) > 0.0 ? 0.55 : -0.35;
        if (abs(rp.x) <= 1.8 && abs(rp.y - abs(rp.x) * rFlap) < 0.6) col = vec3(0.05, 0.035, 0.07);
    }
    // Olive trees on left & right midground slopes
    for (int i = 0; i < 3; ++i) {
        float ox = (i == 0 ? grid.x * 0.14 : (i == 1 ? grid.x * 0.78 : grid.x * 0.84));
        float oy = midHillH(ox + mx * 6.0, grid.y) - 1.0;
        if (drawOliveTree(pix, floor(vec2(ox, oy)), 1.05, iTime) > 0.5) {
            col = vec3(0.07, 0.05, 0.095);
        }
    }

    // Rock-cut garden tomb organically carved into the slope halfway down the background right hill
    vec2 bgTomb = floor(vec2(grid.x * 0.915, midHillH(grid.x * 0.915 + mx * 6.0, grid.y) - 12.0));
    // Winding dusty footpath descending gently from the tomb doorway along the lower hillside
    if (pix.y < bgTomb.y + 0.5 && pix.y > bgTomb.y - 20.0 && pix.x > grid.x * 0.72 && pix.x < bgTomb.x + 12.0) {
        float pk = clamp((bgTomb.y - pix.y) / 20.0, 0.0, 1.0);
        float pCenter = bgTomb.x - pk * 28.0 + sin(pk * 5.0) * 4.5;
        float pd = abs(pix.x - pCenter);
        float pHalfW = mix(1.5, 2.5, pk);
        if (pd < pHalfW && pix.y < midHillH(pix.x + mx * 6.0, grid.y)) {
            col = mix(col, vec3(0.28, 0.19, 0.18), smoothstep(pHalfW, 0.4, pd) * 0.62);
        }
    }
    vec2 btp = pix - bgTomb;
    // Soft contact ground shadow beneath the rock-cut cliff & stone
    if (abs(btp.x - 1.5) < 11.5 && abs(btp.y + 2.4) < 1.8) {
        col *= 0.62;
    }
    // Irregular organic limestone cliff face blending smoothly into the hillside
    float cliffNoise = (vnoise(btp * 0.48 + vec2(3.7, 1.9)) - 0.5) * 2.2;
    float cliffD = length((btp - vec2(0.0, 1.2)) * vec2(0.58, 0.96)) + cliffNoise;
    if (cliffD < 7.2 && btp.y >= -2.5) {
        float strata = vnoise(vec2(btp.x * 0.35, btp.y * 0.9)) * 0.05;
        float fade = smoothstep(7.2, 4.2, cliffD);
        vec3 rockBase = btp.y > 4.2 ? vec3(0.26, 0.16, 0.16) : vec3(0.15, 0.095, 0.125);
        rockBase += vec3(strata, strata * 0.7, strata * 0.5);
        // Subtle vertical chisel edge right around the tomb doorway recess
        if (abs(btp.x) < 4.4 && btp.y > -2.2 && btp.y < 3.6) rockBase *= 0.82;
        col = mix(col, rockBase, fade);
    }
    // Dark recessed stone groove / rolling track in front of entrance
    if (btp.x >= -3.5 && btp.x <= 8.0 && btp.y >= -2.5 && btp.y <= -1.2) {
        col = vec3(0.075, 0.048, 0.078);
    }
    // Small arched doorway carved cleanly into the rock face
    if ((abs(btp.x) <= 2.4 && btp.y >= -1.8 && btp.y <= 1.8) || (length(btp - vec2(0.0, 1.8)) <= 2.4 && btp.y >= 1.5)) {
        col = vec3(0.025, 0.018, 0.04);
    }
    // Weathered limestone shrubs / creeping moss framing the top-left & top-right edges of the tomb
    if (length(btp - vec2(-5.4, 3.8)) < 2.2 || length(btp - vec2(4.8, 4.0)) < 1.9 ||
        length(btp - vec2(-2.2, 5.2)) < 1.6) {
        col = vec3(0.07, 0.05, 0.085);
    }
    // Distinct circular millstone sitting inside its recessed groove beside the doorway
    vec2 bgStone = bgTomb + vec2(5.6, 0.6);
    float bsD = length(pix - bgStone);
    if (bsD <= 3.1) {
        float stRim = smoothstep(1.8, 3.0, bsD);
        float stTex = (vnoise(pix * 0.9) - 0.5) * 0.04;
        col = mix(vec3(0.16, 0.10, 0.125), vec3(0.32, 0.20, 0.18), stRim * 0.78) + vec3(stTex);
    }
    // Tiny scattered threshold stones where the path meets the tomb
    if ((abs(btp.x + 3.2) < 0.7 && abs(btp.y + 2.6) < 0.7) ||
        (abs(btp.x - 1.2) < 0.7 && abs(btp.y + 2.9) < 0.7)) {
        col = vec3(0.24, 0.16, 0.15);
    }
    // Distant tiny torch procession walking slowly along valley slope
    for (int i = 0; i < 3; ++i) {
        float fi = float(i);
        float tx = mod(grid.x * 0.88 - iTime * 2.1 - fi * 8.0, grid.x * 0.35) + grid.x * 0.63;
        float ty = midHillH(tx + mx * 6.0, grid.y) + 1.5;
        float td = length(pix - floor(vec2(tx, ty)));
        if (td < 0.9) col = vec3(1.26, 0.82, 0.30) * (0.8 + 0.2 * sin(iTime * 7.0 + fi));
        col += vec3(1.05, 0.52, 0.16) * exp(-td / 5.0) * 0.22;
    }

    // 5) Three Detailed Crosses on Mount Calvary
    vec2 cCenterBase = floor(vec2(grid.x * 0.50, calvaryH(grid, grid.x * 0.50) - 2.0));
    vec2 cLeftBase   = floor(vec2(grid.x * 0.37, calvaryH(grid, grid.x * 0.37) - 2.0));
    vec2 cRightBase  = floor(vec2(grid.x * 0.63, calvaryH(grid, grid.x * 0.63) - 2.0));

    float centralGlow = exp(-length(pix - (cCenterBase + vec2(0.0, 48.0))) / 30.0);
    col += vec3(1.14, 0.74, 0.32) * centralGlow * (0.25 + 0.05 * sin(iTime * 0.9));

    vec2 hitL = drawCrossAndFigure(pix, cLeftBase,   50.0, 14.0, 39.0, 1.5, -1, iTime);
    vec2 hitR = drawCrossAndFigure(pix, cRightBase,  50.0, 14.0, 39.0, 1.5,  1, iTime);
    vec2 hitC = drawCrossAndFigure(pix, cCenterBase, 68.0, 20.0, 52.0, 2.0,  0, iTime);

    vec2 crossHit = hitC.x > 0.5 ? hitC : (hitL.x > 0.5 ? hitL : hitR);
    if (crossHit.x > 0.5) {
        if (crossHit.y == 1.0) {
            float grain = vnoise(vec2(pix.x * 0.6, pix.y * 0.25)) * 0.03;
            col = vec3(0.07 + grain, 0.045 + grain * 0.6, 0.055);
            if (hitC.x > 0.5 && abs(pix.x - cCenterBase.x) >= 1.4 && pix.y > cCenterBase.y + 8.0) {
                col += vec3(0.34, 0.17, 0.08);
            }
        } else if (crossHit.y == 2.0) {
            col = vec3(0.05, 0.035, 0.06);
            if (hitC.x > 0.5) col += vec3(0.16, 0.09, 0.05);
        } else if (crossHit.y == 3.0) {
            col = hitC.x > 0.5 ? vec3(0.68, 0.58, 0.45) : vec3(0.42, 0.34, 0.30);
        } else if (crossHit.y == 4.0) {
            col = vec3(1.18, 0.96, 0.66) * (0.7 + 0.3 * sin(iTime * 2.5 + pix.x));
        }
    }

    // Subtle delicate golden halo glint around central figure's crown
    if (hitC.x < 0.5) {
        vec2 haloC = cCenterBase + vec2(1.0, 48.5);
        float hd = length(pix - haloC);
        if (hd >= 4.4 && hd <= 5.6 && pix.y >= haloC.y - 1.0) {
            col += vec3(1.22, 0.92, 0.44) * (0.44 + 0.14 * sin(iTime * 1.4));
        }
    }

    // Wooden ladder leaning solidly inward against the right cross's crossbar
    vec2 ladA = cRightBase + vec2(15.5, -4.0);
    vec2 ladB = cRightBase + vec2(8.0, 40.0);
    float dRail1 = sdSegment(pix, ladA, ladB);
    float dRail2 = sdSegment(pix, ladA + vec2(4.0, 0.0), ladB + vec2(4.0, 0.0));
    bool onRung = false;
    for (int r = 1; r <= 7; ++r) {
        float rf = float(r) / 8.0;
        if (sdSegment(pix, mix(ladA, ladB, rf), mix(ladA + vec2(4.0, 0.0), ladB + vec2(4.0, 0.0), rf)) <= 0.55) {
            onRung = true;
        }
    }
    if (dRail1 <= 0.65 || dRail2 <= 0.65 || onRung) col = vec3(0.08, 0.05, 0.06);

    // Tall hyssop reed with sponge leaning slightly beside central cross
    vec2 reedA = cCenterBase + vec2(-9.0, 0.0);
    vec2 reedB = cCenterBase + vec2(-6.5, 22.0);
    if (sdSegment(pix, reedA, reedB) <= 0.55) col = vec3(0.09, 0.06, 0.06);
    if (length(pix - reedB) <= 1.35) col = vec3(0.24, 0.16, 0.11);

    // 6) Mount Calvary Rocky Hillside Foreground
    float ch = calvaryH(grid, pix.x);
    vec2 torchPos = floor(vec2(grid.x * 0.27, calvaryH(grid, grid.x * 0.27) + 9.0));
    float torchFlick = 0.85 + 0.15 * sin(iTime * 7.8) * cos(iTime * 3.9);
    vec2 lampPos = floor(vec2(grid.x * 0.525, calvaryH(grid, grid.x * 0.525) + 4.5));
    float lampFlick = 0.88 + 0.12 * sin(iTime * 5.6 + 1.4);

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
        if (pebble > 0.90) hillCol += vec3(0.045, 0.028, 0.022);

        // Winding dusty limestone path with individual warm-edged stepping stones
        float pathX = grid.x * (0.16 + 0.34 * smoothstep(8.0, ch, pix.y));
        float pathDist = abs(pix.x - pathX - sin(pix.y * 0.12) * 8.0);
        if (pathDist < 6.8 && pix.y < grid.y * 0.33) {
            hillCol = mix(hillCol, vec3(0.17, 0.105, 0.115), smoothstep(6.8, 2.0, pathDist) * 0.58);
            // Individual stepping stones along the path
            float stepY = mod(pix.y, 4.0);
            float stepHash = hash12(floor(vec2((pix.x - pathX) / 4.0, pix.y / 4.0)));
            if (pathDist < 4.5 && stepY >= 1.0 && stepY <= 2.4 && stepHash > 0.45) {
                hillCol += vec3(0.055, 0.038, 0.032);
            }
        }

        // Organic rounded limestone boulders blended into both rocky slopes
        for (int b = 0; b < 5; ++b) {
            float bf = float(b);
            float bx = grid.x * (0.12 + bf * 0.19 + hash11(bf * 2.3) * 0.04);
            if (abs(bx - grid.x * 0.50) < 18.0) continue;
            float by = calvaryH(grid, bx) - 6.0 - hash11(bf * 5.7) * 14.0;
            vec2 bp = pix - floor(vec2(bx, by));
            float bRad = 4.2 + hash11(bf * 8.1) * 3.0;
            float bd = length(bp * vec2(0.76, 1.15)) + (vnoise(bp * 0.65 + bf * 3.1) - 0.5) * 1.4;
            if (bd < bRad) {
                float topRim = smoothstep(bRad * 0.25, bRad * 0.92, bp.y);
                hillCol = mix(vec3(0.075, 0.048, 0.082), vec3(0.20, 0.12, 0.13), topRim * 0.72);
            }
        }

        // Long soft diagonal shadows cast by the three crosses across the hill crest
        for (int s = 0; s < 3; ++s) {
            float sx = s == 0 ? cCenterBase.x : (s == 1 ? cLeftBase.x : cRightBase.x);
            float shLen = s == 0 ? 32.0 : 22.0;
            float shY = calvaryH(grid, sx);
            vec2 sA = vec2(sx, shY - 1.0);
            vec2 sB = vec2(sx + shLen, shY - 11.0);
            vec2 sBar = mix(sA, sB, 0.68);
            float dSh = min(sdSegment(pix, sA, sB), sdSegment(pix, sBar + vec2(-5.0, 2.5), sBar + vec2(5.0, -2.5)));
            if (dSh < 2.2) hillCol *= 0.66;
        }

        // Subtle vertical rock fissure below central cross with faint warm inner gleam & tremor cycle
        float tremor = pow(max(0.0, sin(iTime * 0.32)), 12.0);
        vec2 crTop = floor(vec2(grid.x * 0.52, calvaryH(grid, grid.x * 0.52) - 8.0));
        vec2 crBot = crTop + vec2(2.0, -18.0);
        float crD = abs((pix.x - mix(crTop.x, crBot.x, clamp((crTop.y - pix.y) / 18.0, 0.0, 1.0))) - sin(pix.y * 0.9) * 1.1);
        if (pix.y <= crTop.y && pix.y >= crBot.y && crD < 0.95) {
            hillCol = mix(vec3(0.02, 0.015, 0.03), vec3(0.55, 0.28, 0.14), 0.22 + 0.55 * tremor);
        }

        // Warm rim-light along top crest from golden horizon break
        float rimW = smoothstep(ch - 3.5, ch, pix.y);
        float centerRim = exp(-abs(pix.x - grid.x * 0.50) / 110.0);
        hillCol += vec3(0.70, 0.33, 0.16) * rimW * (0.35 + 0.65 * centerRim);

        // Localized warm torch & mourner oil-lamp pools on rocks
        hillCol += vec3(1.16, 0.60, 0.18) * exp(-length(pix - torchPos) / 28.0) * 0.58 * torchFlick;
        hillCol += vec3(1.18, 0.72, 0.24) * exp(-length(pix - lampPos) / 18.0) * 0.46 * lampFlick;

        // Subtle skull-shaped limestone outcrop (Golgotha, "Place of the Skull")
        vec2 skullC = floor(vec2(grid.x * 0.44, calvaryH(grid, grid.x * 0.44) - 10.0));
        vec2 sp = pix - skullC;
        if (length(sp * vec2(0.88, 1.05)) < 4.5 &&
            length(sp - vec2(-1.4, -0.4)) > 1.2 &&
            length(sp - vec2( 1.5, -0.4)) > 1.2) {
            hillCol = mix(hillCol, vec3(0.25, 0.16, 0.15), 0.58);
        }

        // Wooden bucket/amphora & coiled rope near right cross base
        vec2 ropeC = cRightBase + vec2(6.5, -1.5);
        if (length((pix - ropeC) * vec2(0.8, 1.3)) < 2.2) hillCol = vec3(0.28, 0.19, 0.12);
        vec2 ampC = cRightBase + vec2(11.5, -2.5);
        if (length((pix - ampC) * vec2(1.2, 0.85)) < 2.0) hillCol = vec3(0.32, 0.18, 0.12);

        // Folded crimson garment & tiny dice/lots on limestone near left Roman soldiers
        vec2 robeC = floor(vec2(grid.x * 0.335, calvaryH(grid, grid.x * 0.335) - 3.5));
        if (length((pix - robeC) * vec2(0.7, 1.4)) < 3.0) hillCol = vec3(0.36, 0.08, 0.10);
        if (length(pix - (robeC + vec2(4.2, 0.5))) < 0.7 || length(pix - (robeC + vec2(5.6, -0.3))) < 0.7) {
            hillCol = vec3(0.78, 0.70, 0.58);
        }

        col = hillCol;
    }

    // Clustered pixel grass tufts along hillside crest
    for (int i = 0; i < 12; ++i) {
        float gx = floor(grid.x * (0.05 + hash11(float(i) * 3.17) * 0.90));
        float gyBase = calvaryH(grid, gx);
        float sway = sin(iTime * 2.1 + gx * 0.3) * 0.55;
        vec2 gp = pix - vec2(gx, gyBase);
        if (gp.y >= 0.0 && gp.y <= 3.0 && abs(gp.x) <= 2.4 - gp.y * 0.55) {
            if (mod(gp.x + 4.0, 2.0) < 1.2 || gp.y < 1.2) col = vec3(0.06, 0.04, 0.07);
        }
        if (gp.y >= 2.0 && gp.y <= 3.4 && abs(gp.x - sway) <= 0.7) col = vec3(0.06, 0.04, 0.07);
    }

    // 7) Mourners (Mary, John & Mourning Woman with Oil Lamp)
    vec2 m1Foot = floor(vec2(grid.x * 0.545, calvaryH(grid, grid.x * 0.545) - 1.0));
    vec2 m2Foot = floor(vec2(grid.x * 0.578, calvaryH(grid, grid.x * 0.578) - 1.0));
    vec2 m3Foot = floor(vec2(grid.x * 0.518, calvaryH(grid, grid.x * 0.518) - 1.0));
    if (drawMourner(pix, m1Foot, 12.0, -0.9, 1.0, iTime) > 0.5) col = vec3(0.045, 0.032, 0.06);
    if (drawMourner(pix, m2Foot, 15.5, -0.4, 0.0, iTime) > 0.5) col = vec3(0.05, 0.035, 0.065);
    if (drawMourner(pix, m3Foot, 11.2, -0.7, 1.0, iTime) > 0.5) col = vec3(0.045, 0.032, 0.06);
    // Tiny warm oil lamp glowing beside kneeling woman
    float lDist = length(pix - lampPos);
    if (lDist < 1.2) col = vec3(1.32, 0.96, 0.38) * lampFlick;
    col += vec3(1.18, 0.68, 0.22) * exp(-lDist / 10.0) * 0.38 * lampFlick;

    // Roman Centurion, Soldier, Crested Helmet, Rippling Banner & Scutum Shield
    vec2 s1Foot = floor(vec2(grid.x * 0.30, calvaryH(grid, grid.x * 0.30) - 1.0));
    vec2 s2Foot = floor(vec2(grid.x * 0.24, calvaryH(grid, grid.x * 0.24) - 1.0));
    if (drawMourner(pix, s1Foot, 15.5, 0.3, 0.0, iTime) > 0.5) col = vec3(0.055, 0.035, 0.06);
    if (abs(pix.x - (s1Foot.x + 0.4)) <= 1.8 && pix.y >= s1Foot.y + 14.5 && pix.y <= s1Foot.y + 16.5) {
        col = vec3(0.58, 0.12, 0.14);
    }
    float cWave = sin(iTime * 2.9) * 1.2;
    if (pix.x < s1Foot.x - 1.0 && pix.x > s1Foot.x - 6.2 - cWave && pix.y > s1Foot.y + 3.0 && pix.y < s1Foot.y + 11.0) {
        col = vec3(0.44, 0.09, 0.11);
    }
    if (drawMourner(pix, s2Foot, 15.0, 0.2, 0.0, iTime) > 0.5) col = vec3(0.055, 0.035, 0.06);

    // Roman Centurion bronze helmet & breastplate glint synced with light shaft pulse
    if (length(pix - (s1Foot + vec2(0.8, 12.6))) < 0.75) {
        col += vec3(1.30, 0.98, 0.48) * (0.45 + 0.55 * shaftPulse);
    }
    if (length(pix - (s1Foot + vec2(1.0, 8.6))) < 0.75) {
        col += vec3(1.18, 0.84, 0.36) * (0.35 + 0.50 * shaftPulse);
    }

    // Distant standing Roman guard below right cross for balance
    vec2 s3Foot = floor(vec2(grid.x * 0.695, calvaryH(grid, grid.x * 0.695) - 1.0));
    if (drawMourner(pix, s3Foot, 14.5, -0.2, 0.0, iTime) > 0.5) col = vec3(0.055, 0.036, 0.062);
    if (abs(pix.x - (s3Foot.x + 2.5)) < 0.65 && pix.y >= s3Foot.y && pix.y <= s3Foot.y + 22.0) col = vec3(0.06, 0.04, 0.06);
    if (abs(pix.x - (s3Foot.x + 2.5)) <= 0.75 && pix.y > s3Foot.y + 22.0 && pix.y <= s3Foot.y + 25.0) col = vec3(0.90, 0.78, 0.62);

    // Two Roman soldiers tucked slightly lower between left and central crosses (subtle secondary detail)
    vec2 rAFootBase = floor(vec2(grid.x * 0.412, calvaryH(grid, grid.x * 0.412) - 4.0));
    vec2 rBFootBase = floor(vec2(grid.x * 0.454, calvaryH(grid, grid.x * 0.454) - 4.0));

    // Calmer tug-of-war rhythm so it reads gracefully without stealing focus from the central cross
    float tugRaw = sin(iTime * 1.9) + 0.30 * sin(iTime * 3.8 - 0.5);
    float tugBias = clamp(tugRaw * 0.55, -0.75, 0.75);
    float tension = clamp(pow(abs(sin(iTime * 1.9)), 0.8), 0.0, 1.0);
    float heavePulse = pow(max(0.0, abs(sin(iTime * 1.9))), 6.0);

    float shiftA = -tension * 0.85 + tugBias * 0.65;
    float shiftB =  tension * 0.85 + tugBias * 0.65;
    vec2 rAFoot = floor(rAFootBase + vec2(shiftA, 0.0));
    vec2 rBFoot = floor(rBFootBase + vec2(shiftB, 0.0));
    float leanA = -0.58 * tension - max(0.0, -tugBias) * 0.55;
    float leanB =  0.58 * tension + max(0.0,  tugBias) * 0.55;

    // Articulated Roman Soldier A (left, slightly smaller scale)
    vec2 rAHip = rAFoot + vec2(0.0, 4.2);
    vec2 rAShoulder = rAHip + vec2(leanA * 1.25, 4.5);
    vec2 rAHead = rAShoulder + vec2(leanA * 0.5, 2.2 - heavePulse * 0.25);
    vec2 rAFootF = rAFoot + vec2(2.0, 0.0);
    vec2 rAFootB = rAFoot + vec2(-1.7, 0.0);
    vec2 handA = rAShoulder + vec2(3.5 + tugBias * 0.25 - tension * 0.4, -0.6 + heavePulse * 0.3);
    vec2 elbowA = mix(rAShoulder, handA, 0.5) + vec2(-0.2, -0.8);
    vec3 romCol = vec3(0.055, 0.036, 0.062);

    if (sdSegment(pix, rAHip, rAFootF) <= 1.05 || sdSegment(pix, rAHip, rAFootB) <= 1.05 ||
        sdSegment(pix, rAHip, rAShoulder) <= 1.95 ||
        length((pix - rAHead) * vec2(1.0, 0.92)) <= 1.7 ||
        sdSegment(pix, rAShoulder, elbowA) <= 0.88 || sdSegment(pix, elbowA, handA) <= 0.85) {
        col = romCol;
    }
    if (length((pix - (rAHead + vec2(leanA * 0.3 - 0.15, 1.7))) * vec2(0.7, 1.35)) <= 1.0) {
        col = vec3(0.38, 0.09, 0.11);
    }

    // Articulated Roman Soldier B (right, slightly smaller scale)
    vec2 rBHip = rBFoot + vec2(0.0, 4.2);
    vec2 rBShoulder = rBHip + vec2(leanB * 1.25, 4.5);
    vec2 rBHead = rBShoulder + vec2(leanB * 0.5, 2.2 - heavePulse * 0.25);
    vec2 rBFootF = rBFoot + vec2(-2.0, 0.0);
    vec2 rBFootB = rBFoot + vec2(1.7, 0.0);
    vec2 handB = rBShoulder + vec2(-3.5 + tugBias * 0.25 + tension * 0.4, -0.6 + heavePulse * 0.3);
    vec2 elbowB = mix(rBShoulder, handB, 0.5) + vec2(0.2, -0.8);

    if (sdSegment(pix, rBHip, rBFootF) <= 1.05 || sdSegment(pix, rBHip, rBFootB) <= 1.05 ||
        sdSegment(pix, rBHip, rBShoulder) <= 1.95 ||
        length((pix - rBHead) * vec2(1.0, 0.92)) <= 1.7 ||
        sdSegment(pix, rBShoulder, elbowB) <= 0.88 || sdSegment(pix, elbowB, handB) <= 0.85) {
        col = romCol;
    }
    if (length((pix - (rBHead + vec2(leanB * 0.3 + 0.15, 1.7))) * vec2(0.7, 1.35)) <= 1.0) {
        col = vec3(0.38, 0.09, 0.11);
    }

    // Faint dust puff at braced heels during strong heaves
    if (heavePulse > 0.38) {
        vec2 dustA = rAFootF + vec2(0.6, 0.8 + heavePulse * 1.0);
        vec2 dustB = rBFootF + vec2(-0.6, 0.8 + heavePulse * 1.0);
        if (length(pix - dustA) < 1.0 || length(pix - dustB) < 1.0) {
            col = mix(col, vec3(0.36, 0.24, 0.20), heavePulse * 0.38);
        }
    }

    // Softened twilight linen cloth so it blends harmoniously without competing with the central cross
    if (pix.x >= handA.x - 0.5 && pix.x <= handB.x + 0.5) {
        float uCloth = clamp((pix.x - handA.x) / max(1.0, handB.x - handA.x), 0.0, 1.0);
        float sagAmp = mix(2.6, 0.45, tension);
        float snapVib = sin(uCloth * 20.0 + iTime * 14.0) * 0.20 * tension;
        float sag = sin(uCloth * PI) * sagAmp;
        float topY = mix(handA.y, handB.y, uCloth) + 0.5 - sag * 0.52 + snapVib;
        float thickness = mix(4.2, 2.8, tension) + sin(uCloth * PI) * (1.1 - tension * 0.6);
        float billow = sin(iTime * 3.0 + uCloth * 6.0) * mix(0.55, 0.16, tension);
        float botY = topY - thickness + billow;
        if (pix.y <= topY && pix.y >= botY) {
            float fold = sin(uCloth * (10.0 + tension * 5.0) + iTime * 2.5) * 0.06;
            float topLit = smoothstep(botY, topY, pix.y);
            vec3 cShade = vec3(0.38, 0.31, 0.32);
            vec3 cBright = mix(vec3(0.62, 0.54, 0.48), vec3(0.68, 0.60, 0.52), tension * 0.4);
            col = mix(cShade, cBright, clamp(topLit * 0.72 + 0.18 + fold, 0.0, 1.0));
        }
    }

    // Tall Roman spears with subtle glint
    for (int i = 0; i < 2; ++i) {
        vec2 base = (i == 0 ? s1Foot + vec2(3.0, 0.0) : s2Foot + vec2(-3.0, 0.0));
        if (abs(pix.x - base.x) < 0.7 && pix.y >= base.y && pix.y <= base.y + 24.0) col = vec3(0.06, 0.04, 0.06);
        if (abs(pix.x - base.x) <= 0.8 && pix.y > base.y + 24.0 && pix.y <= base.y + 27.5) {
            col = vec3(0.94, 0.82, 0.66);
        }
    }

    // Rippling crimson Roman vexillum banner planted behind left soldiers
    vec2 banBase = floor(vec2(grid.x * 0.205, calvaryH(grid, grid.x * 0.205) - 2.0));
    if (abs(pix.x - banBase.x) <= 0.7 && pix.y >= banBase.y && pix.y <= banBase.y + 29.0) col = vec3(0.07, 0.05, 0.06);
    if (pix.x > banBase.x && pix.x <= banBase.x + 11.0 && pix.y >= banBase.y + 19.0 && pix.y <= banBase.y + 27.0) {
        float bx = pix.x - banBase.x;
        float bWave = sin(bx * 0.55 - iTime * 3.8) * 1.1;
        if (pix.y >= banBase.y + 19.0 + bWave && pix.y <= banBase.y + 27.0 + bWave) {
            col = vec3(0.46, 0.08, 0.10);
            // Tiny golden emblem bar
            if (abs(pix.y - (banBase.y + 23.0 + bWave)) < 0.8 && bx > 2.0 && bx < 8.5) col = vec3(0.88, 0.66, 0.24);
        }
    }

    // Rectangular Roman scutum shield resting by centurion
    vec2 shC = s1Foot + vec2(-5.5, 4.0);
    if (abs(pix.x - shC.x) <= 2.2 && abs(pix.y - shC.y) <= 4.0) {
        col = vec3(0.32, 0.07, 0.09);
        if (length(pix - shC) < 1.1) col = vec3(0.86, 0.66, 0.28);
    }

    // Solid Roman iron brazier / torch pole with curling smoke & rising sparks
    if (abs(pix.x - torchPos.x) <= 0.9 && pix.y >= calvaryH(grid, torchPos.x) - 2.0 && pix.y <= torchPos.y) {
        col = vec3(0.05, 0.035, 0.055);
    }
    if (abs(pix.x - torchPos.x) <= 2.4 && pix.y >= torchPos.y - 1.2 && pix.y <= torchPos.y + 0.6) {
        col = vec3(0.06, 0.04, 0.06);
    }
    // Curling brazier smoke plume
    for (int i = 0; i < 8; ++i) {
        float fi = float(i);
        float sLife = mod(iTime * 0.35 + fi / 8.0, 1.0);
        vec2 smP = floor(torchPos + vec2(sLife * 14.0 + sin(iTime * 2.4 + fi) * 2.0, 3.0 + sLife * 26.0));
        if (length(pix - smP) < 1.5 + sLife * 2.5) {
            col = mix(col, vec3(0.24, 0.16, 0.20), (1.0 - sLife) * 0.38);
        }
    }
    float flDist = length(pix - (torchPos + vec2(0.0, 2.0)));
    if (flDist < 2.4 && pix.y >= torchPos.y) {
        col = mix(vec3(1.32, 0.94, 0.36), vec3(1.12, 0.42, 0.12), flDist / 2.4) * torchFlick;
    }
    col += vec3(1.14, 0.58, 0.18) * exp(-flDist / 18.0) * 0.48 * torchFlick;

    // Delicate crimson 1-pixel droplets falling slowly from the nails in Jesus' hands down to the hill crest
    for (int h = 0; h < 2; ++h) {
        vec2 nailP = cCenterBase + vec2(h == 0 ? -17.8 : 17.8, 51.6);
        float groundY = calvaryH(grid, nailP.x);
        float fallH = max(4.0, nailP.y - groundY);
        // Subtle dark crimson pixel stain where droplets meet the ground
        if (abs(pix.x - floor(nailP.x)) <= 1.2 && abs(pix.y - groundY) <= 0.8) {
            col = mix(col, vec3(0.46, 0.04, 0.06), 0.72);
        }
        // Two staggered falling 1-pixel drops per hand with natural gravity acceleration
        for (int d = 0; d < 2; ++d) {
            float phase = mod(iTime * 0.42 + float(h) * 0.48 + float(d) * 0.50, 1.0);
            float dropY = nailP.y - phase * phase * fallH;
            vec2 dropP = floor(vec2(nailP.x + sin(phase * 3.0 + float(h)) * 0.35, dropY));
            if (pix.x == dropP.x && pix.y == dropP.y) {
                col = vec3(0.76, 0.06, 0.09);
            }
        }
    }

    // Rising glowing embers from the brazier
    for (int i = 0; i < 10; ++i) {
        float fi = float(i);
        float eLife = mod(iTime * (0.45 + hash11(fi * 3.1) * 0.35) + fi * 0.17, 1.0);
        vec2 ep = floor(torchPos + vec2(eLife * 22.0 + sin(iTime * 3.2 + fi * 2.7) * 3.5, 2.0 + eLife * 34.0));
        if (length(pix - ep) < 0.7) {
            col += mix(vec3(1.35, 0.88, 0.32), vec3(1.10, 0.40, 0.10), eLife) * (1.0 - eLife * 0.85);
        }
    }

    // Small Roman guard tent on lower-left slope with gently rippling flap & entrance lantern
    vec2 tentC = floor(vec2(grid.x * 0.135, calvaryH(grid, grid.x * 0.135) - 2.0));
    vec2 tentLantern = tentC + vec2(0.0, 2.0);
    float tlFlk = 0.86 + 0.14 * sin(iTime * 5.9 + 0.6);
    vec2 tp2 = pix - tentC;
    if (tp2.y >= 0.0 && tp2.y <= 9.0 && abs(tp2.x) <= (9.0 - tp2.y) * 1.15) {
        col = vec3(0.32, 0.075, 0.095);
        float flapW = sin(iTime * 3.1) * 0.7;
        if (tp2.y <= 5.0 && abs(tp2.x - flapW * (1.0 - tp2.y / 5.0)) <= 2.2) {
            col = vec3(0.04, 0.028, 0.045);
        }
        if (abs(tp2.y - (9.0 - abs(tp2.x) / 1.15)) < 1.1) col += vec3(0.24, 0.12, 0.08);
    }
    if (length(pix - tentLantern) < 1.0) col = vec3(1.28, 0.86, 0.32) * tlFlk;
    col += vec3(1.08, 0.58, 0.18) * exp(-length(pix - tentLantern) / 11.0) * 0.34 * tlFlk;

    // 8) Foreground Framing Swaying Olive Branches, Thorny Briars & Desert Wildflowers
    float brSway = sin(iTime * 1.5) * 1.1;
    if (pix.x < 34.0 && pix.y < 20.0) {
        float dBranch = sdSegment(pix, vec2(-2.0, 2.0), vec2(20.0 + brSway, 11.0));
        if (dBranch < 1.2) col = vec3(0.04, 0.025, 0.05);
        // Fine thorny briar twig arching inward
        float dThorn = sdSegment(pix, vec2(4.0, 0.0), vec2(27.0 + brSway * 1.2, 7.5));
        if (dThorn < 0.65) col = vec3(0.05, 0.032, 0.05);
        if (length(pix - vec2(12.0 + brSway * 0.5, 9.0)) < 3.0 ||
            length(pix - vec2(19.0 + brSway, 11.5)) < 3.4) col = vec3(0.045, 0.03, 0.055);
        // Tiny dusty-gold wildflower pixel sprigs
        if (length(pix - vec2(16.0 + brSway * 0.6, 5.2)) < 0.8 ||
            length(pix - vec2(24.0 + brSway, 6.2)) < 0.8) col = vec3(0.78, 0.56, 0.28);
    }
    if (pix.x > grid.x - 34.0 && pix.y < 20.0) {
        float dBranch = sdSegment(pix, vec2(grid.x + 2.0, 2.0), vec2(grid.x - 20.0 + brSway, 10.5));
        if (dBranch < 1.2) col = vec3(0.04, 0.025, 0.05);
        float dThornR = sdSegment(pix, vec2(grid.x - 4.0, 0.0), vec2(grid.x - 28.0 + brSway * 1.1, 7.0));
        if (dThornR < 0.65) col = vec3(0.05, 0.032, 0.05);
        if (length(pix - vec2(grid.x - 13.0 + brSway * 0.5, 8.5)) < 3.2 ||
            length(pix - vec2(grid.x - 20.0 + brSway, 11.0)) < 3.0) col = vec3(0.045, 0.03, 0.055);
        if (length(pix - vec2(grid.x - 18.0 + brSway * 0.7, 5.5)) < 0.8 ||
            length(pix - vec2(grid.x - 26.0 + brSway, 6.8)) < 0.8) col = vec3(0.78, 0.56, 0.28);
    }

    // Gentle low wind-blown dust wisps skimming across the hillside slope
    float lowDust = vnoise(vec2(pix.x * 0.045 - iTime * 0.45, pix.y * 0.14));
    float dustBand = exp(-abs(pix.y - (ch - 5.0)) / 8.0) * smoothstep(0.55, 0.90, lowDust);
    col = mix(col, vec3(0.46, 0.28, 0.22), dustBand * 0.16);

    // Subtle rising golden motes along the central sacred light shaft
    for (int i = 0; i < 6; ++i) {
        float fi = float(i);
        float mLife = mod(iTime * 0.18 + fi / 6.0, 1.0);
        vec2 mp = floor(mix(shaftB, shaftA, mLife) + vec2(sin(iTime * 1.4 + fi * 2.1) * 5.0, 0.0));
        if (length(pix - mp) < 0.75) {
            col += vec3(1.26, 0.98, 0.52) * sin(mLife * PI) * 0.75;
        }
    }

    // 9) Gentle Wind-Blown Golden Dust Motes Drifting Across the Rays
    for (int i = 0; i < 24; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.13) * grid.x + iTime * (3.2 + hash11(fi * 2.9) * 3.8), grid.x);
        float py = mod(hash11(fi * 4.21) * grid.y * 0.78 + sin(iTime * 0.8 + fi) * 4.5, grid.y * 0.78) + grid.y * 0.06;
        if (length(pix - floor(vec2(px, py))) < 0.65) {
            float mGlow = exp(-length(vec2(px, py) - eclipsePos) / 145.0);
            col += mix(vec3(0.45, 0.30, 0.25), vec3(1.18, 0.86, 0.44), mGlow) * 0.78;
        }
    }

    // Subtle cinematic vignette & soft ACES tone curve
    float vig = 1.0 - smoothstep(0.46, 0.98, length((uv - 0.5) * vec2(1.05, 0.92)));
    col *= 0.84 + 0.16 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
