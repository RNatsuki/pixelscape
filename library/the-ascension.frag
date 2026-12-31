// La Ascensión — Paisaje del Monte de los Olivos (Rediseño desde 0 / Pixel-Art Diorama)
// Lush golden-hour panoramic hillside overlooking the misty Kidron Valley:
// - Layered cerulean-to-peach-to-champagne sky with crisp Bayer4 dithering & parting golden rays
// - Two parallax layers of puffy 16-bit cumulus clouds (rounded domes, lavender shadows, gold rims)
// - Distant hazy Judean ridges, terraced valley slopes & morning mist ribbon curving below
// - Richly textured mossy limestone hillside with dry-stone wall, winding stone path & wildflowers
// - Detailed gnarled olive trees with 3-tone leafy crowns & swaying Mediterranean cypresses
// - Reverent Ascension focal point: Jesus rising in a sunlit cloud break with halo, gentle sparkles & doves
// - Small varied group of disciples & 2 white-robed angels on the terraced crest looking upward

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(9.7, 15.3); a *= 0.48; }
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

// Puffy 16-bit cumulus cloud built from overlapping rounded domes
float puffyCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 38.0 || p.y < -8.0 || p.y > 18.0) return 0.0;
    float baseCut = smoothstep(-5.5, -2.0, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-20.0, -0.8)) * vec2(0.84, 1.18)) - 7.0);
    d = min(d, length((p - vec2( -8.0,  3.2)) * vec2(0.86, 1.06)) - 9.8);
    d = min(d, length((p - vec2(  5.5,  4.2)) * vec2(0.84, 1.04)) - 10.8);
    d = min(d, length((p - vec2( 18.0,  0.4)) * vec2(0.84, 1.16)) - 7.8);
    d = min(d, length((p - vec2( 26.5, -1.8)) * vec2(0.88, 1.24)) - 5.2);
    d += (vnoise(p * 0.32 + center * 0.04) - 0.5) * 1.7;
    return clamp(-d / 6.0, 0.0, 1.0) * baseCut;
}

// Panoramic asymmetric rolling terrain curves
float farRidgeH(float x, float gy) {
    float nx = x / 420.0;
    return gy * 0.39 + 14.0 * sin(nx * 2.5 + 0.3) + 8.0 * sin(nx * 6.2 - 1.1) + 4.0 * vnoise(vec2(nx * 12.0, 1.4));
}
float midValleyH(float x, float gy) {
    float nx = x / 420.0;
    return gy * 0.31 + 11.0 * sin(nx * 3.1 + 1.8) + 6.0 * cos(nx * 7.4 + 0.4) + 3.0 * vnoise(vec2(nx * 15.0, 4.2));
}
float mountOlivesH(vec2 grid, float px) {
    float u = px / grid.x;
    // Asymmetric sweeping hill rising toward a broad grassy terrace on the right-center (0.58)
    float slope = smoothstep(-0.08, 0.62, u) * grid.y * 0.22;
    float terrace = exp(-pow((u - 0.58) / 0.24, 2.0)) * grid.y * 0.085;
    float rightShoulder = exp(-pow((u - 0.94) / 0.16, 2.0)) * grid.y * 0.065;
    float gentle = sin(u * 14.0 + 0.5) * 1.8 + (vnoise(vec2(u * 26.0, 2.8)) - 0.5) * 2.6;
    return floor(grid.y * 0.095 + slope + terrace + rightShoulder + gentle);
}

// Slender swaying Mediterranean cypress silhouette
float drawCypress(vec2 pix, vec2 foot, float h, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 6.5 || p.y < -1.0 || p.y > h + 2.0) return 0.0;
    float sway = sin(t * 1.3 + foot.x * 0.14) * (p.y / h) * 0.9;
    float px = p.x - sway;
    if (p.y < 3.0) return abs(px) <= 0.8 ? 1.0 : 0.0;
    float k = (p.y - 3.0) / max(1.0, h - 3.0);
    float w = 3.2 * sin(pow(clamp(k, 0.0, 1.0), 0.72) * PI) + 0.35 * sin(p.y * 1.8);
    return abs(px) <= w ? 1.0 : 0.0;
}

// Detailed gnarled olive tree: returns vec2(hit, mat) where 1=bark, 2=shadow leaf, 3=mid leaf, 4=sunlit leaf
vec2 drawOliveTree(vec2 pix, vec2 foot, float sc, float flip, float t) {
    vec2 p = (pix - foot) / sc;
    p.x *= flip;
    if (abs(p.x) > 26.0 || p.y < -2.0 || p.y > 42.0) return vec2(0.0);

    float sway = sin(t * 1.15 + foot.x * 0.09) * 0.65;
    // Twisted trunk + roots
    float trunkX = sin(p.y * 0.22) * 1.8;
    float trunkW = mix(3.4, 1.8, clamp(p.y / 18.0, 0.0, 1.0));
    bool onTrunk = (p.y >= 0.0 && p.y <= 18.5 && abs(p.x - trunkX) <= trunkW);
    bool onRootL = sdSegment(p, vec2(-0.5, 4.0), vec2(-5.5, -0.5)) <= 1.6;
    bool onRootR = sdSegment(p, vec2( 0.8, 3.8), vec2( 5.8, -0.5)) <= 1.5;
    // Forking limbs tucked under leafy canopy
    bool onB1 = sdSegment(p, vec2(trunkX, 14.0), vec2(-9.0 + sway * 0.4, 22.0)) <= 1.35;
    bool onB2 = sdSegment(p, vec2(trunkX, 15.0), vec2( 8.5 + sway * 0.4, 23.0)) <= 1.3;
    bool onB3 = sdSegment(p, vec2(trunkX, 16.0), vec2( 0.5 + sway * 0.4, 25.0)) <= 1.25;

    // Multi-cluster organic pixel-art olive canopy
    vec2 cp = p - vec2(sway, 0.0);
    float dC = 1e5;
    dC = min(dC, length((cp - vec2(-12.5, 22.0)) * vec2(0.84, 1.12)) - 7.8);
    dC = min(dC, length((cp - vec2( -5.0, 27.5)) * vec2(0.80, 1.08)) - 9.4);
    dC = min(dC, length((cp - vec2(  4.5, 28.5)) * vec2(0.78, 1.06)) - 9.8);
    dC = min(dC, length((cp - vec2( 12.8, 22.5)) * vec2(0.84, 1.12)) - 7.6);
    dC = min(dC, length((cp - vec2(  0.0, 21.5)) * vec2(0.72, 1.18)) - 7.2);
    dC += (vnoise(cp * 0.45 + foot * 0.05) - 0.5) * 3.0;

    if (dC < 0.0) {
        // Directional warm sunlight from upper-center-left sky break
        float leafTex = vnoise(cp * 0.72 + vec2(3.1, 7.4));
        float lit = smoothstep(18.0, 34.0, cp.y + leafTex * 7.0 - cp.x * 0.14);
        if (lit > 0.72) return vec2(1.0, 4.0);
        if (lit > 0.34) return vec2(1.0, 3.0);
        return vec2(1.0, 2.0);
    }
    if (onTrunk || onRootL || onRootR || onB1 || onB2 || onB3) {
        return vec2(1.0, 1.0);
    }
    return vec2(0.0);
}

// Small dignified standing/looking-up disciple silhouette
float drawDisciple(vec2 pix, vec2 foot, float h, float lean, float raiseArm, float phase, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 7.0 || p.y < -1.0 || p.y > h + 6.0) return 0.0;
    float breath = sin(t * 1.4 + phase) * 0.25;
    float headY = h * 0.84 + breath;
    if (length((p - vec2(lean * 0.9, headY)) * vec2(1.0, 0.92)) <= 1.85) return 1.0;
    float topY = headY - 1.3;
    if (p.y >= 0.0 && p.y <= topY) {
        float k = clamp(p.y / max(1.0, topY), 0.0, 1.0);
        float hw = mix(2.7, 1.7, k * 0.6) * (0.78 + 0.22 * smoothstep(1.0, 0.5, k));
        if (abs(p.x - lean * 0.6 * k) <= hw) return 1.0;
    }
    if (raiseArm > 0.5) {
        vec2 sh = vec2(lean > 0.0 ? 1.4 : -1.4, h * 0.62);
        vec2 hand = sh + vec2(lean > 0.0 ? 2.6 : -2.6, 3.2 + sin(t * 1.8 + phase) * 0.4);
        if (sdSegment(p, sh, hand) <= 0.78) return 1.0;
    }
    return 0.0;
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

    float horizonY = floor(grid.y * 0.36);
    vec2 gloryPos = floor(vec2(grid.x * 0.56 - mx * 3.0, grid.y * 0.74 - my * 2.0));

    // 1) Serene Golden-Hour Sky (Deep Cerulean -> Soft Sky Blue -> Warm Peach -> Champagne Gold)
    float gy = clamp((pix.y - horizonY) / max(1.0, grid.y - horizonY), 0.0, 1.0);
    vec3 skyRaw = mix(vec3(1.10, 0.88, 0.56), vec3(0.96, 0.72, 0.56), smoothstep(0.0, 0.24, gy));
    skyRaw = mix(skyRaw, vec3(0.48, 0.70, 0.92), smoothstep(0.22, 0.58, gy));
    skyRaw = mix(skyRaw, vec3(0.22, 0.44, 0.78), smoothstep(0.56, 1.00, gy));

    // Warm sunlit sky break right where the clouds part above the hill terrace
    float gDist = length((pix - gloryPos) * vec2(0.68, 1.05));
    float gPulse = 0.94 + 0.06 * sin(iTime * 0.8);
    skyRaw += vec3(1.18, 0.98, 0.58) * exp(-gDist / 56.0) * 0.42 * gPulse;
    skyRaw += vec3(1.30, 1.18, 0.82) * exp(-gDist / 24.0) * 0.36 * gPulse;

    float sb = (bayer4(pix) - 0.5) / 22.0;
    vec3 col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Gentle crepuscular god rays slanting softly from the golden cloud opening
    vec2 toG = pix - gloryPos;
    float rDist = length(toG);
    float rAng = atan(toG.y, toG.x);
    float rays = pow(max(0.0, sin(rAng * 10.0 + 0.35 + sin(iTime * 0.14) * 0.08) * 0.5 + 0.5), 3.0);
    float rayMask = smoothstep(8.0, 26.0, rDist) * exp(-rDist / 165.0) * smoothstep(0.4, -0.3, sin(rAng));
    col += vec3(1.18, 0.98, 0.58) * rays * rayMask * 0.24;

    // Soft distant high-altitude cloud bank behind the parting break
    float wrapW = grid.x + 180.0;
    vec2 fc1 = vec2(mod(grid.x * 0.10 + iTime * 1.1, wrapW) - 90.0, grid.y * 0.78);
    vec2 fc2 = vec2(mod(grid.x * 0.33 + iTime * 0.9, wrapW) - 90.0, grid.y * 0.70);
    vec2 fc3 = vec2(mod(grid.x * 0.82 + iTime * 1.0, wrapW) - 90.0, grid.y * 0.79);
    vec2 fc4 = vec2(mod(grid.x * 0.92 + iTime * 1.3, wrapW) - 90.0, grid.y * 0.65);
    float clFar = max(max(puffyCloud(pix, fc1, 1.65), puffyCloud(pix, fc2, 1.35)),
                      max(puffyCloud(pix, fc3, 1.55), puffyCloud(pix, fc4, 1.25)));
    if (clFar > 0.08) {
        float lit = smoothstep(130.0, 18.0, length(pix - gloryPos));
        vec3 cDark = vec3(0.68, 0.72, 0.86);
        vec3 cMid  = vec3(0.96, 0.90, 0.84);
        vec3 cGold = vec3(1.24, 1.10, 0.76);
        vec3 cCol = clFar > 0.56 ? cDark : (clFar > 0.26 ? mix(cMid, cGold, lit * 0.55) : mix(cMid, cGold, 0.55 + 0.45 * lit));
        if (clFar > 0.16 || stipple2(pix) < (clFar - 0.08) * 12.0) col = cCol;
    }

    // Second closer parallax layer of smaller puffy sunlit clouds framing the lower sky
    vec2 nc1 = vec2(mod(grid.x * 0.20 + iTime * 1.9, wrapW) - 90.0, grid.y * 0.58);
    vec2 nc2 = vec2(mod(grid.x * 0.80 + iTime * 1.6, wrapW) - 90.0, grid.y * 0.55);
    float clNear = max(puffyCloud(pix, nc1, 1.18), puffyCloud(pix, nc2, 1.08));
    if (clNear > 0.10) {
        float lit = smoothstep(140.0, 22.0, length(pix - gloryPos));
        vec3 nc = clNear > 0.54 ? vec3(0.76, 0.76, 0.86) : (clNear > 0.26 ? vec3(1.02, 0.92, 0.80) : mix(vec3(1.10, 0.94, 0.72), vec3(1.26, 1.12, 0.78), lit));
        if (clNear > 0.18 || stipple2(pix) < (clNear - 0.10) * 12.0) col = nc;
    }

    // 2) Far Hazy Judean Hills & Soft Valley Terraces
    float fh = farRidgeH(pix.x + mx * 4.0, grid.y);
    if (pix.y < fh) {
        float fDepth = clamp((fh - pix.y) / 36.0, 0.0, 1.0);
        vec3 fCol = mix(vec3(0.56, 0.56, 0.68), vec3(0.38, 0.42, 0.54), fDepth);
        if (pix.y > fh - 1.5) fCol = mix(fCol, vec3(1.10, 0.88, 0.58), 0.58);
        col = fCol;
    }

    // Soft glowing morning mist ribbon resting inside the Kidron Valley
    float mistY = grid.y * 0.31 + sin(pix.x * 0.025 + iTime * 0.18) * 3.5;
    float mist = exp(-abs(pix.y - mistY) / 10.0) * vnoise(vec2(pix.x * 0.028 - iTime * 0.12, 3.1));
    col = mix(col, vec3(1.02, 0.88, 0.72), mist * 0.38);

    // 3) Midground Rolling Valley Slope with Distant Cypresses & Limestone Terraces
    float mv = midValleyH(pix.x + mx * 6.0, grid.y);
    if (pix.y < mv) {
        float mDepth = clamp((mv - pix.y) / 34.0, 0.0, 1.0);
        vec3 mCol = mix(vec3(0.36, 0.48, 0.30), vec3(0.20, 0.32, 0.24), mDepth);
        // Subtle sunlit agricultural terrace stripes on the valley slope
        if (pix.y < mv - 3.0 && mod(floor(pix.y + sin(pix.x * 0.03) * 1.4), 6.0) == 0.0) {
            mCol = mix(mCol, vec3(0.54, 0.50, 0.38), 0.35);
        }
        if (pix.y > mv - 1.5) mCol = mix(mCol, vec3(0.92, 0.78, 0.44), 0.52);
        col = mCol;
    }
    // Distant village of Bethany (two pale limestone cottages & watchtower) on the left terraced slope
    float vX = floor(grid.x * 0.21);
    float vY = floor(midValleyH(vX + mx * 6.0, grid.y) - 10.0);
    if (pix.x >= vX - 18.0 && pix.x <= vX + 22.0 && pix.y >= vY - 4.0 && pix.y <= vY + 12.0) {
        for (int h = 0; h < 3; ++h) {
            float hx = vX + float(h - 1) * 12.0;
            float hw = h == 1 ? 4.5 : 3.5;
            float hh = h == 1 ? 7.5 : 4.5;
            if (abs(pix.x - hx) <= hw && pix.y >= vY && pix.y <= vY + hh) {
                col = vec3(0.76, 0.68, 0.58);
                if (pix.y > vY + hh - 1.4) col = vec3(0.68, 0.36, 0.26); // terracotta roof
                if (abs(pix.x - hx) < 1.0 && abs(pix.y - (vY + 2.2)) < 1.0) col = vec3(0.28, 0.22, 0.24);
            }
        }
    }
    // Gentle curling chimney smoke drifting up from the village cottage
    for (int s = 0; s < 5; ++s) {
        float sf = float(s);
        float sLife = mod(iTime * 0.20 + sf * 0.2, 1.0);
        vec2 smP = floor(vec2(vX + sLife * 10.0 + sin(iTime * 1.4 + sf) * 1.6, vY + 9.0 + sLife * 14.0));
        if (length(pix - smP) < 1.2 + sLife * 1.8) col = mix(col, vec3(0.92, 0.86, 0.80), (1.0 - sLife) * 0.35);
    }

    // Tiny grazing sheep flock along the lower distant left ridge
    for (int sh = 0; sh < 4; ++sh) {
        float sf = float(sh);
        float shx = grid.x * 0.08 + sf * 5.2 + sin(iTime * 0.3 + sf * 2.1) * 1.0;
        float shy = midValleyH(shx + mx * 6.0, grid.y) - 6.0;
        if (length((pix - floor(vec2(shx, shy))) * vec2(0.75, 1.25)) < 1.15) col = vec3(0.92, 0.88, 0.80);
    }

    for (int i = 0; i < 6; ++i) {
        float fx = grid.x * (0.07 + float(i) * 0.068);
        float fy = midValleyH(fx + mx * 6.0, grid.y) - 1.0;
        if (drawCypress(pix, floor(vec2(fx, fy)), 13.0 + hash11(float(i) * 2.7) * 6.0, iTime) > 0.5) {
            col = vec3(0.14, 0.24, 0.17);
        }
    }

    // 4) Soaring White Doves Gliding Around the Sunlit Opening
    for (int i = 0; i < 6; ++i) {
        float fi = float(i);
        float bx = mod(grid.x * (0.15 + fi * 0.15) + iTime * (3.6 + fi * 0.55), grid.x + 60.0) - 30.0;
        float by = grid.y * (0.58 + 0.14 * sin(fi * 2.3)) + sin(iTime * 2.1 + fi) * 3.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float fl = sin(iTime * 6.6 + fi * 1.9) > 0.0 ? 0.65 : -0.3;
        if (abs(bp.x) <= 2.2 && abs(bp.y - abs(bp.x) * fl) < 0.68) col = vec3(1.22, 1.16, 1.00);
    }

    // 5) Reverent Ascension Focal Point: Jesus Rising Peacefully in the Golden Cloud Break
    vec2 jPos = floor(vec2(grid.x * 0.56 - mx * 1.5, grid.y * 0.61 + sin(iTime * 1.1) * 1.8));
    vec2 jp = pix - jPos;
    float jHd = length(jp - vec2(0.0, 11.5));
    col += vec3(1.30, 1.14, 0.68) * exp(-jHd / 22.0) * 0.36;
    if (jHd >= 4.0 && jHd <= 5.2) col += vec3(1.34, 1.20, 0.72) * 0.58;
    float robeW = mix(4.6, 2.7, clamp((jp.y + 6.0) / 16.0, 0.0, 1.0));
    if (jp.y >= -6.0 && jp.y <= 9.5 && abs(jp.x) <= robeW + sin(jp.y * 0.55 - iTime * 2.6) * 0.55) {
        col = vec3(1.08, 1.04, 0.94);
        if (abs(jp.x) < 1.1 && jp.y > -2.0 && jp.y < 8.5) col = vec3(0.96, 0.78, 0.38);
    }
    if (length(jp - vec2(0.0, 11.5)) <= 2.1) col = vec3(0.92, 0.76, 0.62);
    if (sdSegment(pix, jPos + vec2(-2.1, 7.8), jPos + vec2(-7.8, 11.2)) <= 1.05 ||
        sdSegment(pix, jPos + vec2( 2.1, 7.8), jPos + vec2( 7.8, 11.2)) <= 1.05) {
        col = vec3(1.10, 1.06, 0.96);
    }

    // Gentle streams of rising golden light motes ascending toward the cloud break
    for (int i = 0; i < 18; ++i) {
        float fi = float(i);
        float sLife = mod(iTime * (0.24 + hash11(fi * 3.1) * 0.22) + fi * 0.11, 1.0);
        float sx = grid.x * (0.44 + hash11(fi * 7.3) * 0.24) + sin(iTime * 1.4 + fi) * 4.0;
        float sy = grid.y * 0.36 + sLife * grid.y * 0.44;
        if (length(pix - floor(vec2(sx, sy))) < 0.72) {
            col += vec3(1.32, 1.12, 0.58) * sin(sLife * PI) * 0.80;
        }
    }

    // 6) Foreground Mount of Olives — Lush Textured Hillside, Path, Dry-Stone Wall & Boulders
    float mh = mountOlivesH(grid, pix.x);
    if (pix.y <= mh) {
        float depth = clamp((mh - pix.y) / 62.0, 0.0, 1.0);
        float patchN = fbm3(vec2(pix.x * 0.055, pix.y * 0.12));
        float blade = hash12(pix * 0.9);
        float cShadow = 0.90 + 0.10 * sin(pix.x * 0.025 - iTime * 0.28);

        vec3 gSun  = vec3(0.46, 0.58, 0.24);
        vec3 gMid  = vec3(0.22, 0.38, 0.18);
        vec3 gDeep = vec3(0.09, 0.20, 0.13);
        vec3 gCol = mix(gSun, gMid, smoothstep(0.0, 0.42, depth));
        gCol = mix(gCol, gDeep, smoothstep(0.38, 1.0, depth)) * cShadow;
        if (patchN > 0.62) gCol *= 1.14;
        if (patchN < 0.38) gCol *= 0.84;
        if (blade > 0.92 && depth < 0.65) gCol += vec3(0.06, 0.08, 0.03);

        // Winding dusty limestone footpath climbing from lower-left to the grassy terrace crest
        float pathU = clamp(pix.y / max(1.0, mh), 0.0, 1.0);
        float pathX = grid.x * (0.14 + 0.40 * pow(pathU, 0.88)) + sin(pix.y * 0.11) * 7.0;
        float pd = abs(pix.x - pathX);
        float pHW = mix(9.0, 4.2, pathU);
        if (pd < pHW && pix.y < grid.y * 0.38) {
            vec3 pCol = mix(vec3(0.56, 0.44, 0.32), vec3(0.34, 0.26, 0.20), depth * 0.6);
            float stepN = hash12(floor(vec2((pix.x - pathX) / 4.0, pix.y / 3.0)));
            if (pd < pHW * 0.72 && mod(pix.y, 3.0) < 1.8 && stepN > 0.50) pCol += vec3(0.07, 0.05, 0.03);
            gCol = mix(gCol, pCol, smoothstep(pHW, pHW * 0.35, pd) * 0.88);
        }

        // Low mossy limestone dry-stone wall hugging the exact contour of the left slope
        float wallY = mountOlivesH(grid, pix.x) - 4.0;
        if (uv.x > 0.17 && uv.x < 0.34 && abs(pix.y - wallY) <= 3.0) {
            float bX = mod(pix.x + floor(pix.y / 2.2) * 4.0, 7.0);
            float mortar = (bX < 1.0 || mod(pix.y, 2.2) < 0.7) ? 0.78 : 1.0;
            gCol = (pix.y > wallY + 1.2 ? vec3(0.54, 0.46, 0.36) : vec3(0.32, 0.26, 0.24)) * mortar;
        }

        // Scattered organic limestone boulders with sunlit tops (kept clear of the footpath!)
        for (int b = 0; b < 4; ++b) {
            float bf = float(b);
            float bx = grid.x * (b == 0 ? 0.26 : (b == 1 ? 0.64 : (b == 2 ? 0.80 : 0.72)));
            float by = mountOlivesH(grid, bx) - (b == 2 ? 12.0 : 18.0);
            vec2 bp = pix - floor(vec2(bx, by));
            float bRad = 4.2 + hash11(bf * 9.1) * 2.4;
            float bd = length(bp * vec2(0.75, 1.15)) + (vnoise(bp * 0.65 + bf * 2.3) - 0.5) * 1.4;
            if (bd < bRad) {
                float topRim = smoothstep(bRad * 0.2, bRad * 0.9, bp.y);
                gCol = mix(vec3(0.18, 0.16, 0.18), vec3(0.52, 0.44, 0.36), topRim * 0.78);
            }
        }

        // Clay water amphora & folded travel cloak beside the terrace edge
        vec2 ampC = floor(vec2(grid.x * 0.675, mountOlivesH(grid, grid.x * 0.675) - 5.0));
        if (length((pix - ampC) * vec2(1.15, 0.82)) < 2.3) gCol = vec3(0.62, 0.34, 0.22);
        if (length((pix - (ampC + vec2(4.2, -0.5))) * vec2(0.65, 1.35)) < 2.4) gCol = vec3(0.32, 0.38, 0.54);

        // Ancient carved limestone stone bench nestled under the right olive tree
        vec2 benC = floor(vec2(grid.x * 0.835, mountOlivesH(grid, grid.x * 0.835) - 6.0));
        if (abs(pix.x - benC.x) <= 6.2 && pix.y >= benC.y && pix.y <= benC.y + 3.0) {
            gCol = pix.y > benC.y + 1.5 ? vec3(0.64, 0.56, 0.46) : vec3(0.36, 0.30, 0.28);
        }
        if ((abs(pix.x - (benC.x - 4.0)) <= 1.2 || abs(pix.x - (benC.x + 4.0)) <= 1.2) &&
            pix.y >= benC.y - 2.6 && pix.y < benC.y) {
            gCol = vec3(0.28, 0.23, 0.22);
        }

        // Woven wicker basket & wooden shepherd's staff beside the left stone wall
        vec2 bskC = floor(vec2(grid.x * 0.24, mountOlivesH(grid, grid.x * 0.24) - 8.5));
        if (length((pix - bskC) * vec2(0.82, 1.15)) < 2.4) gCol = vec3(0.62, 0.44, 0.24);

        // Golden hour rim-light crowning the upper grassy edge
        gCol += vec3(0.68, 0.54, 0.20) * smoothstep(mh - 3.5, mh, pix.y) * 0.65;
        col = gCol;
    }

    // Wooden shepherd's staff leaning gently by the left stone wall + pilgrim marker post along path
    vec2 staffA = floor(vec2(grid.x * 0.225, mountOlivesH(grid, grid.x * 0.225) - 9.0));
    vec2 staffB = staffA + vec2(3.5, 11.5);
    if (sdSegment(pix, staffA, staffB) <= 0.65) col = vec3(0.30, 0.19, 0.12);
    vec2 signP = floor(vec2(grid.x * 0.385, mountOlivesH(grid, grid.x * 0.385) - 2.0));
    if (abs(pix.x - signP.x) <= 0.65 && pix.y >= signP.y - 2.0 && pix.y <= signP.y + 8.0) col = vec3(0.28, 0.18, 0.11);
    if (pix.x >= signP.x - 1.0 && pix.x <= signP.x + 4.5 && abs(pix.y - (signP.y + 6.8)) <= 1.2) col = vec3(0.46, 0.32, 0.20);

    // Clustered swaying grass tufts along the terrace crest
    for (int i = 0; i < 16; ++i) {
        float gx = floor(grid.x * (0.04 + hash11(float(i) * 3.17) * 0.92));
        float gyBase = mountOlivesH(grid, gx);
        float sway = sin(iTime * 2.0 + gx * 0.25) * 0.55;
        vec2 gp = pix - vec2(gx, gyBase);
        if (gp.y >= 0.0 && gp.y <= 3.2 && abs(gp.x) <= 2.4 - gp.y * 0.5) {
            if (mod(gp.x + 4.0, 2.0) < 1.2 || gp.y < 1.2) col = vec3(0.24, 0.38, 0.17);
        }
        if (gp.y >= 2.0 && gp.y <= 3.5 && abs(gp.x - sway) <= 0.7) col = vec3(0.36, 0.48, 0.20);
    }

    // 7) Reverent Small Group of Disciples & Two White-Robed Angels on the Terrace Crest
    for (int i = 0; i < 9; ++i) {
        float off = float(i - 4);
        bool isAngel = (i == 0 || i == 8);
        float sx = grid.x * 0.56 + off * (isAngel ? 13.5 : 9.8);
        float sy = mountOlivesH(grid, sx) - 1.0;
        float lean = off < 0.0 ? 0.5 : (off > 0.0 ? -0.5 : 0.0);
        float raise = (!isAngel && (i == 2 || i == 6)) ? 1.0 : 0.0;
        float hit = drawDisciple(pix, floor(vec2(sx, sy)), isAngel ? 14.0 : 12.0 + hash11(float(i)) * 1.8, lean, raise, float(i) * 1.5, iTime);
        if (hit > 0.5) {
            vec2 ap = pix - floor(vec2(sx, sy));
            if (ap.y > (isAngel ? 10.2 : 9.0)) {
                col = isAngel ? vec3(1.10, 1.02, 0.88) : vec3(0.76, 0.56, 0.42);
            } else {
                col = isAngel ? vec3(1.06, 1.02, 0.94) :
                     (mod(float(i), 3.0) == 0.0 ? vec3(0.28, 0.36, 0.54) :
                     (mod(float(i), 3.0) == 1.0 ? vec3(0.58, 0.26, 0.22) : vec3(0.64, 0.46, 0.28)));
            }
        }
        // Soft delicate feathered wing silhouette + warm golden edge so both angels read crisply
        if (isAngel) {
            vec2 ap = pix - floor(vec2(sx, sy));
            if (abs(ap.x) > 1.6 && abs(ap.x) <= 5.8 && ap.y >= 3.8 && ap.y <= 11.8 &&
                abs(ap.y - (6.2 + abs(ap.x) * 0.68)) < 1.9) {
                col = vec3(0.76, 0.64, 0.46);
            }
            if (abs(ap.x) > 1.8 && abs(ap.x) <= 5.3 && ap.y >= 4.2 && ap.y <= 11.2 &&
                abs(ap.y - (6.2 + abs(ap.x) * 0.68)) < 1.35) {
                col = vec3(1.16, 1.12, 0.98);
            }
        }
    }

    // 8) Richly Detailed Gnarled Ancient Olive Trees Framing Left Slope & Right Foreground
    vec2 olL = drawOliveTree(pix, floor(vec2(grid.x * 0.14, mountOlivesH(grid, grid.x * 0.14) - 2.0)), 1.55, 1.0, iTime);
    if (olL.x > 0.5) {
        col = olL.y == 1.0 ? vec3(0.22, 0.14, 0.10) :
             (olL.y == 2.0 ? vec3(0.14, 0.24, 0.14) :
             (olL.y == 3.0 ? vec3(0.28, 0.40, 0.21) : vec3(0.50, 0.60, 0.30)));
    }
    vec2 olR = drawOliveTree(pix, floor(vec2(grid.x * 0.90, mountOlivesH(grid, grid.x * 0.90) - 4.0)), 1.95, -1.0, iTime);
    if (olR.x > 0.5) {
        col = olR.y == 1.0 ? vec3(0.18, 0.12, 0.09) :
             (olR.y == 2.0 ? vec3(0.11, 0.21, 0.13) :
             (olR.y == 3.0 ? vec3(0.24, 0.36, 0.19) : vec3(0.46, 0.56, 0.28)));
    }

    // 9) Vibrant Swaying Wildflowers (Chamomile, Lavender, Golden Lilies & Scarlet Poppies)
    for (int f = 0; f < 34; ++f) {
        float ff = float(f);
        float fx = floor(grid.x * (0.03 + hash11(ff * 3.91) * 0.94));
        float maxY = max(6.0, mountOlivesH(grid, fx) - 6.0);
        float fy = floor(hash11(ff * 7.13) * (maxY - 3.0) + 2.0);
        float sw = sin(iTime * 2.1 + fx * 0.22) * 0.55;
        vec2 fp = pix - vec2(fx, fy);
        if (abs(fp.x - sw * 0.6) < 0.55 && fp.y >= 0.0 && fp.y <= 2.4) col = vec3(0.14, 0.28, 0.13);
        if (length(fp - vec2(sw, 2.8)) < 1.1) {
            float cPick = mod(ff, 4.0);
            col = cPick < 1.0 ? vec3(1.08, 1.04, 0.90) :
                 (cPick < 2.0 ? vec3(0.98, 0.84, 0.28) :
                 (cPick < 3.0 ? vec3(0.92, 0.26, 0.24) : vec3(0.76, 0.64, 0.92)));
        }
    }

    // Animated drifting olive leaves detaching gently from the right gnarled olive tree
    for (int lf = 0; lf < 7; ++lf) {
        float fl = float(lf);
        float lLife = mod(iTime * (0.20 + hash11(fl * 4.7) * 0.18) + fl * 0.15, 1.0);
        float lx = grid.x * (0.86 + hash11(fl * 2.1) * 0.08) - lLife * 34.0 + sin(iTime * 2.8 + fl * 2.0) * 3.5;
        float ly = mountOlivesH(grid, grid.x * 0.90) + 34.0 - lLife * 42.0;
        if (length(pix - floor(vec2(lx, ly))) < 0.85) col = vec3(0.42, 0.54, 0.26);
    }

    // 3 tiny colorful flapping butterflies hovering playfully over the foreground wildflowers
    for (int bf = 0; bf < 3; ++bf) {
        float f = float(bf);
        float bx = grid.x * (0.28 + f * 0.22) + sin(iTime * (0.8 + f * 0.2) + f * 3.1) * 14.0;
        float by = 18.0 + f * 6.0 + cos(iTime * (1.7 + f * 0.3) + f) * 5.0;
        vec2 bp = pix - floor(vec2(bx, by));
        float wingW = abs(sin(iTime * 11.0 + f * 2.0)) > 0.35 ? 1.5 : 0.7;
        if (abs(bp.x) <= wingW && abs(bp.y) <= 0.85) {
            col = bf == 0 ? vec3(1.10, 0.88, 0.28) : (bf == 1 ? vec3(0.96, 0.58, 0.72) : vec3(0.68, 0.86, 1.12));
        }
    }

    // Subtle foreground warm pollen motes drifting slowly across the meadow
    for (int i = 0; i < 16; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 8.3) * grid.x + iTime * (2.8 + hash11(fi * 2.7) * 2.8), grid.x);
        float py = mod(hash11(fi * 5.1) * grid.y * 0.82 + sin(iTime * 1.0 + fi) * 4.0, grid.y * 0.82);
        if (length(pix - floor(vec2(px, py))) < 0.68) col += vec3(1.26, 1.08, 0.60) * 0.65;
    }

    float vig = 1.0 - smoothstep(0.48, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.86 + 0.14 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
