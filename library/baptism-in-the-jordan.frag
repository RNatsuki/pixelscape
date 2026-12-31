// El Bautismo en el Río Jordán — Rediseño desde 0 (Paisaje Fluvial / Pixel-Art Diorama)
// Lush serene golden-morning Mediterranean river valley:
// - Layered cerulean-to-apricot sky with crisp Bayer4 dithering & 2 layers of puffy 16-bit clouds
// - Distant hazy Moab desert ridges, morning mist ribbon & palm groves along the horizon bend
// - Graceful S-curving emerald-turquoise Jordan River with sandy pebble beaches & horizontal scanline ripples
// - Detailed curved date palms (segmented trunks + arched feathered 3-tone fronds), swaying reeds & cattails
// - Mossy foreground stones, smooth river boulders, lily pads with blossoms, woven basket & winding trail
// - Reverent focal point: Jesus & John standing close in the sunlit shallows with concentric ripples,
//   soft parting golden light beam overhead, clearly readable white dove descending & drifting pollen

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(8.3, 14.7); a *= 0.48; }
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

// Puffy 16-bit cumulus cloud
float puffyCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 38.0 || p.y < -8.0 || p.y > 18.0) return 0.0;
    float baseCut = smoothstep(-5.5, -2.0, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-20.0, -0.8)) * vec2(0.84, 1.18)) - 7.0);
    d = min(d, length((p - vec2( -8.0,  3.2)) * vec2(0.86, 1.06)) - 9.8);
    d = min(d, length((p - vec2(  5.5,  4.2)) * vec2(0.84, 1.04)) - 10.8);
    d = min(d, length((p - vec2( 18.0,  0.4)) * vec2(0.84, 1.16)) - 7.8);
    d += (vnoise(p * 0.32 + center * 0.04) - 0.5) * 1.7;
    return clamp(-d / 6.0, 0.0, 1.0) * baseCut;
}

// Graceful detailed date palm: segmented trunk + arched feathered 3-tone fronds
// Returns vec2(hit, mat): 1=bark dark, 2=bark sunlit, 3=frond shadow, 4=frond mid, 5=frond sunlit
vec2 drawDatePalm(vec2 pix, vec2 base, float h, float bend, float sc, float t) {
    vec2 p = (pix - base) / sc;
    if (abs(p.x) > 48.0 || p.y < -2.0 || p.y > h + 28.0) return vec2(0.0);

    float sway = sin(t * 1.15 + base.x * 0.08) * 1.6;
    float kY = clamp(p.y / h, 0.0, 1.0);
    float tx = bend * pow(kY, 1.45) + sway * kY;
    float tw = mix(3.4, 1.65, kY);

    // Arched feathered fronds fanning lushly from crown
    vec2 top = vec2(bend + sway, h);
    for (int i = 0; i < 8; ++i) {
        float fi = float(i);
        float spread = mix(-2.85, 0.72, fi / 7.0);
        float fLen = 24.0 + sin(fi * 1.9) * 4.5;
        vec2 fp = p - top;
        vec2 dir = normalize(vec2(cos(spread), sin(spread) * 0.45 + 0.30));
        float along = dot(fp, dir);
        if (along >= -1.0 && along <= fLen) {
            float uF = clamp(along / fLen, 0.0, 1.0);
            float droop = uF * uF * 9.5;
            vec2 perp = vec2(-dir.y, dir.x);
            float off = dot(fp, perp) + droop * (dir.x > 0.0 ? -1.0 : 1.0) * 0.80;
            float bladeW = sin(pow(uF, 0.58) * PI) * 4.8;
            float notch = sin(along * 1.55) * 0.65;
            if (abs(off) <= bladeW + notch) {
                if (off > 0.6 || (dir.y > 0.15 && uF < 0.68)) return vec2(1.0, 5.0);
                if (abs(off) < 1.5) return vec2(1.0, 4.0);
                return vec2(1.0, 3.0);
            }
        }
    }

    // Segmented ringed trunk
    if (p.y >= 0.0 && p.y <= h && abs(p.x - tx) <= tw) {
        float ring = mod(floor(p.y), 3.0) < 1.0 ? 0.0 : 1.0;
        if (p.x - tx > 0.2 && ring > 0.5) return vec2(1.0, 2.0);
        return vec2(1.0, 1.0);
    }
    return vec2(0.0);
}

// Organic S-curving Jordan River edges in pixel grid coordinates
float riverCenterX(float py, float gy, float gx) {
    float v = clamp(py / max(1.0, gy * 0.46), 0.0, 1.0);
    return gx * (0.50 + sin(v * 3.2 - 0.6) * 0.085 - v * 0.02);
}
float riverHalfW(float py, float gy, float gx) {
    float v = clamp(py / max(1.0, gy * 0.46), 0.0, 1.0);
    return gx * mix(0.32, 0.075, pow(v, 0.85));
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

    float horizonY = floor(grid.y * 0.46);
    vec2 gloryTop = vec2(grid.x * 0.48 - mx * 2.5, grid.y * 0.88);
    vec2 gloryBot = vec2(grid.x * 0.49, horizonY - 26.0);

    vec3 col = vec3(0.0);

    // 1) Serene Golden-Morning Sky (Cerulean -> Soft Sky Blue -> Warm Apricot -> Gold Horizon)
    if (pix.y >= horizonY) {
        float gy = clamp((pix.y - horizonY) / max(1.0, grid.y - horizonY), 0.0, 1.0);
        vec3 skyRaw = mix(vec3(1.12, 0.86, 0.56), vec3(0.98, 0.72, 0.58), smoothstep(0.0, 0.24, gy));
        skyRaw = mix(skyRaw, vec3(0.46, 0.72, 0.92), smoothstep(0.22, 0.62, gy));
        skyRaw = mix(skyRaw, vec3(0.20, 0.44, 0.78), smoothstep(0.58, 1.00, gy));
        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        // Soft glowing cloud opening high above the river
        float gDist = length((pix - gloryTop) * vec2(0.75, 1.1));
        col += vec3(1.22, 1.02, 0.62) * exp(-gDist / 58.0) * 0.40;

        // Two parallax layers of crisp puffy 16-bit cumulus clouds
        float wrapW = grid.x + 180.0;
        vec2 fc1 = vec2(mod(grid.x * 0.12 + iTime * 1.1, wrapW) - 90.0, grid.y * 0.80);
        vec2 fc2 = vec2(mod(grid.x * 0.82 + iTime * 0.9, wrapW) - 90.0, grid.y * 0.78);
        vec2 fc3 = vec2(mod(grid.x * 0.30 + iTime * 1.2, wrapW) - 90.0, grid.y * 0.68);
        float clFar = max(puffyCloud(pix, fc1, 1.6), max(puffyCloud(pix, fc2, 1.5), puffyCloud(pix, fc3, 1.2)));
        if (clFar > 0.08) {
            float lit = smoothstep(130.0, 20.0, length(pix - gloryTop));
            vec3 cCol = clFar > 0.56 ? vec3(0.70, 0.74, 0.86) :
                       (clFar > 0.26 ? vec3(0.98, 0.90, 0.84) : mix(vec3(1.08, 0.92, 0.72), vec3(1.26, 1.12, 0.78), lit));
            if (clFar > 0.16 || stipple2(pix) < (clFar - 0.08) * 12.0) col = cCol;
        }
        vec2 nc1 = vec2(mod(grid.x * 0.76 + iTime * 1.6, wrapW) - 90.0, grid.y * 0.62);
        vec2 nc2 = vec2(mod(grid.x * 0.16 + iTime * 1.8, wrapW) - 90.0, grid.y * 0.58);
        float clNear = max(puffyCloud(pix, nc1, 1.15), puffyCloud(pix, nc2, 1.05));
        if (clNear > 0.10) {
            vec3 nc = clNear > 0.54 ? vec3(0.78, 0.78, 0.88) : (clNear > 0.26 ? vec3(1.02, 0.92, 0.82) : vec3(1.18, 1.02, 0.72));
            if (clNear > 0.18 || stipple2(pix) < (clNear - 0.10) * 12.0) col = nc;
        }

        // Distant hazy Moab desert ridges & rose-gold rim across the Jordan Valley
        float farH = horizonY + 14.0 + 11.0 * sin((pix.x + mx * 4.0) * 0.022 + 0.5) + 5.0 * sin(pix.x * 0.065);
        if (pix.y < farH) {
            vec3 hCol = mix(vec3(0.62, 0.52, 0.58), vec3(0.42, 0.40, 0.52), smoothstep(farH, horizonY, pix.y));
            if (pix.y > farH - 1.5) hCol = mix(hCol, vec3(1.12, 0.88, 0.58), 0.58);
            col = hCol;
        }
        // Soft morning mist band resting right above the far river bend
        float mist = exp(-abs(pix.y - (horizonY + 2.0)) / 8.0) * vnoise(vec2(pix.x * 0.03 - iTime * 0.10, 2.3));
        col = mix(col, vec3(1.08, 0.92, 0.72), mist * 0.45);

        // Organic gentle grassy banks rising slightly on the left & right valley floor (breaks flat horizon!)
        float bankRiseL = smoothstep(0.42, 0.02, uv.x) * 16.0 + sin(pix.x * 0.05) * 2.2;
        float bankRiseR = smoothstep(0.58, 0.98, uv.x) * 14.0 + cos(pix.x * 0.05) * 2.0;
        float farBankY = horizonY + bankRiseL + bankRiseR;
        if (pix.y < farBankY) {
            float bk = clamp((farBankY - pix.y) / 18.0, 0.0, 1.0);
            vec3 fbCol = mix(vec3(0.42, 0.54, 0.25), vec3(0.28, 0.42, 0.20), bk);
            if (pix.y > farBankY - 1.6) fbCol = mix(fbCol, vec3(0.84, 0.72, 0.36), 0.55);
            col = fbCol;
        }
        // Soft clustered distant river shrubs & cypress accents nestled naturally along the curving banks
        for (int i = 0; i < 6; ++i) {
            float fi = float(i);
            float gx = grid.x * (i < 3 ? (0.09 + fi * 0.11) : (0.64 + (fi - 3.0) * 0.12));
            float gu = gx / grid.x;
            float gyB = horizonY + smoothstep(0.42, 0.02, gu) * 16.0 + smoothstep(0.58, 0.98, gu) * 14.0 - 1.0;
            float rS = 4.2 + hash11(fi * 3.7) * 3.0;
            if (length((pix - vec2(gx, gyB + 2.5)) * vec2(0.75, 1.15)) < rS) {
                col = pix.y > gyB + 4.0 ? vec3(0.32, 0.46, 0.24) : vec3(0.18, 0.30, 0.18);
            }
        }

        // Tiny morning swallows soaring softly across the valley sky
        for (int i = 0; i < 4; ++i) {
            float fi = float(i);
            float bx = mod(grid.x * (0.14 + fi * 0.22) + iTime * (4.2 + fi * 0.7), grid.x + 50.0) - 25.0;
            float by = grid.y * (0.64 + 0.12 * sin(fi * 2.1)) + sin(iTime * 2.4 + fi) * 3.0;
            vec2 bp = pix - floor(vec2(bx, by));
            float fl = sin(iTime * 7.2 + fi * 2.0) > 0.0 ? 0.65 : -0.3;
            if (abs(bp.x) <= 2.0 && abs(bp.y - abs(bp.x) * fl) < 0.6) col = vec3(0.26, 0.32, 0.44);
        }
    } else {
        // 2) Winding S-Curving Emerald-Turquoise Jordan River & Lush Flanking Banks
        float wy = clamp((horizonY - pix.y) / max(1.0, horizonY), 0.0, 1.0);
        float rCenter = riverCenterX(pix.y, grid.y, grid.x);
        float rHW = riverHalfW(pix.y, grid.y, grid.x);
        float bankNoise = (vnoise(vec2(pix.y * 0.12, pix.x * 0.05)) - 0.5) * 6.0;
        float dEdge = abs(pix.x - rCenter) - (rHW + bankNoise);

        if (dEdge <= 0.0) {
            // Crystal turquoise-emerald water with horizontal perspective ripples
            float shallow = smoothstep(-16.0, 0.0, dEdge);
            vec3 wDeep = vec3(0.10, 0.40, 0.50);
            vec3 wMid  = vec3(0.24, 0.66, 0.72);
            vec3 wShal = vec3(0.56, 0.78, 0.68);
            vec3 wCol = mix(wDeep, wMid, smoothstep(1.0, 0.15, wy));
            wCol = mix(wCol, wShal, shallow * 0.58);

            float row = floor(pix.y);
            float rip = sin(row * 1.85 + iTime * 2.3 + hash11(row) * 9.0) * 0.5 + 0.5;
            float beamRef = exp(-abs(pix.x - gloryBot.x) / (16.0 + wy * 26.0));
            if (rip > 0.52) wCol = mix(wCol, vec3(1.16, 1.00, 0.66), beamRef * 0.68);
            if (dEdge > -2.0) wCol = mix(wCol, vec3(0.92, 0.90, 0.78), 0.42); // soft shoreline foam
            col = wCol;
        } else {
            // Sandy golden pebble beach transitioning smoothly into lush green riverside meadow
            float sand = smoothstep(10.0, 0.0, dEdge);
            float patchN = fbm3(vec2(pix.x * 0.06, pix.y * 0.13));
            float blade = hash12(pix * 0.9);
            float cShadow = 0.90 + 0.10 * sin(pix.x * 0.025 - iTime * 0.30);
            vec3 gCol = mix(vec3(0.42, 0.56, 0.24), vec3(0.14, 0.30, 0.15), clamp(wy * 0.85, 0.0, 1.0)) * cShadow;
            if (patchN > 0.62) gCol *= 1.14;
            if (patchN < 0.38) gCol *= 0.85;
            if (blade > 0.92) gCol += vec3(0.06, 0.09, 0.03);
            vec3 sCol = vec3(0.76, 0.62, 0.42) * (0.9 + 0.2 * hash12(pix));
            col = mix(gCol, sCol, sand * 0.92);

            // Small winding dirt trail descending the right meadow toward the river shallows
            if (pix.x > rCenter + rHW) {
                float trailX = rCenter + rHW + 18.0 + (horizonY - pix.y) * 0.55 + sin(pix.y * 0.10) * 5.0;
                float td = abs(pix.x - trailX);
                if (td < 5.2) col = mix(col, vec3(0.62, 0.48, 0.34), smoothstep(5.2, 1.5, td) * 0.72);
            }

            // Smooth wet river boulders along both sandy banks
            for (int b = 0; b < 4; ++b) {
                float bf = float(b);
                float by = 18.0 + bf * 20.0;
                float bx = riverCenterX(by, grid.y, grid.x) + (mod(bf, 2.0) < 0.5 ? -1.0 : 1.0) * (riverHalfW(by, grid.y, grid.x) + 3.0);
                vec2 bp = pix - floor(vec2(bx, by));
                float bd = length(bp * vec2(0.75, 1.25)) + (vnoise(bp * 0.7 + bf) - 0.5) * 1.2;
                if (bd < 4.4) col = mix(vec3(0.24, 0.22, 0.24), vec3(0.64, 0.56, 0.46), smoothstep(0.0, 3.0, bp.y));
            }

            // Clustered colorful meadow wildflowers (poppies, lilies, chamomile) across both banks
            float flH = hash12(floor(pix / 3.0) + 5.7);
            if (flH > 0.991 && sand < 0.2) {
                col = flH > 0.996 ? vec3(0.94, 0.26, 0.24) : (flH > 0.993 ? vec3(0.98, 0.84, 0.28) : vec3(1.06, 1.02, 0.90));
            }

            // Small stacked stone marker cairn on right grassy bank
            vec2 cairnP = floor(vec2(grid.x * 0.78, 56.0));
            if (length((pix - cairnP) * vec2(0.8, 1.3)) < 3.4) col = vec3(0.46, 0.40, 0.36);
            if (length((pix - (cairnP + vec2(0.0, 2.8))) * vec2(0.9, 1.3)) < 2.2) col = vec3(0.58, 0.50, 0.42);
        }
    }

    // 3) Soft Golden Light Shaft Parting Down Onto Jesus & John in the Calm River Bend
    float dBeam = sdSegment(pix, gloryTop, gloryBot);
    float bPulse = 0.90 + 0.10 * sin(iTime * 1.0);
    col += vec3(1.24, 1.08, 0.66) * exp(-dBeam / 22.0) * 0.28 * bPulse;

    // 4) Jesus & John the Baptist Standing Close Together in the Sunlit Shallows + Ripples
    vec2 jBase = floor(vec2(grid.x * 0.485, horizonY - 26.0));
    vec2 johnBase = floor(vec2(grid.x * 0.514, horizonY - 25.0));
    if (pix.y < horizonY) {
        float rD = length((pix - (jBase + vec2(4.0, 0.0))) * vec2(0.48, 1.65));
        float wave = sin(rD * 1.15 - iTime * 3.0) * exp(-rD / 22.0);
        if (wave > 0.34) col += vec3(0.55, 0.62, 0.46);
    }

    // Jesus (white linen tunic, warm skin, dark hair, delicate golden halo)
    vec2 jp = pix - jBase;
    float jHd = length(jp - vec2(0.0, 17.5));
    col += vec3(1.28, 1.12, 0.64) * exp(-jHd / 14.0) * 0.32;
    if (jHd >= 3.6 && jHd <= 4.6) col += vec3(1.32, 1.16, 0.66) * 0.52;
    if (jp.y >= 0.0 && jp.y <= 15.0 && abs(jp.x) <= mix(3.8, 2.6, jp.y / 15.0)) col = vec3(0.98, 0.94, 0.86);
    if (length(jp - vec2(0.0, 17.2)) <= 2.2) col = vec3(0.80, 0.60, 0.46);
    if (jp.y >= 16.0 && jp.y <= 19.2 && abs(jp.x) <= 2.5 && length(jp - vec2(0.0, 17.2)) > 1.4) col = vec3(0.24, 0.14, 0.09);

    // John the Baptist (camel-hair tunic, wooden staff, gentle hand raised toward Jesus)
    vec2 bp = pix - johnBase;
    if (bp.y >= 0.0 && bp.y <= 16.0 && abs(bp.x) <= mix(4.0, 2.8, bp.y / 16.0)) col = vec3(0.40, 0.25, 0.16);
    if (length(bp - vec2(0.0, 18.0)) <= 2.2) col = vec3(0.76, 0.56, 0.42);
    if (abs(bp.x - 4.8) < 0.7 && bp.y >= 0.0 && bp.y <= 24.0) col = vec3(0.26, 0.16, 0.10);
    if (sdSegment(pix, johnBase + vec2(-1.8, 13.5), jBase + vec2(2.8, 18.5 + sin(iTime * 1.5) * 0.5)) <= 0.95) {
        col = vec3(0.40, 0.25, 0.16);
    }

    // 5) Graceful White Dove Descending Inside the Golden Beam + Soft Descending Sparkles
    vec2 dovePos = floor(vec2(grid.x * 0.492, grid.y * 0.66 + sin(iTime * 1.8) * 2.8));
    vec2 dp = pix - dovePos;
    float dFlap = sin(iTime * 6.2);
    col += vec3(1.30, 1.18, 0.76) * exp(-length(dp) / 14.0) * 0.36;
    if ((abs(dp.x) <= 2.4 && abs(dp.y) <= 1.6) ||
        (abs(dp.x) > 1.0 && abs(dp.x) <= 6.2 && abs(dp.y - abs(dp.x - 0.8) * (0.35 + 0.52 * dFlap)) < 1.45)) {
        col = vec3(0.72, 0.60, 0.44);
    }
    if ((abs(dp.x) <= 1.8 && abs(dp.y) <= 1.0) ||
        (abs(dp.x) > 1.0 && abs(dp.x) <= 5.5 && abs(dp.y - abs(dp.x - 0.8) * (0.35 + 0.52 * dFlap)) < 0.95)) {
        col = vec3(1.34, 1.30, 1.12);
    }
    for (int s = 0; s < 10; ++s) {
        float fs = float(s);
        float sLife = mod(iTime * 0.24 + fs * 0.11, 1.0);
        vec2 sp = floor(vec2(grid.x * 0.492 + sin(iTime * 1.5 + fs * 2.1) * 8.0, grid.y * 0.82 - sLife * 52.0));
        if (length(pix - sp) < 0.7) col += vec3(1.28, 1.12, 0.64) * sin(sLife * PI) * 0.82;
    }

    // 5b) People & Witnesses Watching Along Both Jordan Riverbanks
    // Left Sandy Bank: 4 standing disciples/witnesses
    for (int w = 0; w < 4; ++w) {
        float fw = float(w);
        vec2 wf = floor(vec2(grid.x * (0.23 + fw * 0.038), 64.0 + mod(fw, 2.0) * 6.0));
        vec2 wp = pix - wf;
        float nod = sin(iTime * 1.4 + fw * 1.9) * 0.25;
        vec3 wCol = w == 0 ? vec3(0.28, 0.36, 0.56) : (w == 1 ? vec3(0.58, 0.26, 0.22) : (w == 2 ? vec3(0.66, 0.46, 0.26) : vec3(0.32, 0.44, 0.28)));
        if (abs(wp.x) <= 2.3 && wp.y >= 0.0 && wp.y <= 8.5) col = wCol;
        if (length(wp - vec2(0.2, 10.0 + nod)) <= 1.6) col = vec3(0.76, 0.56, 0.42);
        if (w == 0 && abs(wp.x - 2.8) < 0.6 && wp.y >= 0.0 && wp.y <= 12.5) col = vec3(0.26, 0.16, 0.10); // wooden staff
    }
    // Right Bank: 3 followers (including one kneeling near the water's edge) + distant pilgrim on trail
    for (int w = 0; w < 3; ++w) {
        float fw = float(w);
        vec2 wf = floor(vec2(grid.x * (0.69 + fw * 0.038), 62.0 + fw * 4.0));
        vec2 wp = pix - wf;
        float hFig = (w == 0) ? 5.8 : 8.5;
        vec3 wCol = w == 0 ? vec3(0.64, 0.44, 0.24) : (w == 1 ? vec3(0.26, 0.34, 0.52) : vec3(0.56, 0.24, 0.24));
        if (abs(wp.x) <= (w == 0 ? 2.8 : 2.3) && wp.y >= 0.0 && wp.y <= hFig) col = wCol;
        if (length(wp - vec2(-0.3, hFig + 1.5)) <= 1.6) col = vec3(0.76, 0.56, 0.42);
    }

    // 6) Small Moored Wooden Skiff, Basket, Folded Cloth & Clay Amphoras on Left Shore
    // Gently bobbing moored river boat tied to a wooden stake
    vec2 skiffC = floor(vec2(grid.x * 0.295, 36.0 + sin(iTime * 1.9) * 0.6));
    vec2 spB = pix - skiffC;
    if (abs(spB.x) <= 7.5 && spB.y >= -1.8 && spB.y <= 1.6) {
        float kB = (spB.x * spB.x) * 0.025;
        if (spB.y >= -1.8 + kB) col = spB.y > 0.4 ? vec3(0.46, 0.28, 0.16) : vec3(0.24, 0.14, 0.09);
    }
    vec2 stakeP = floor(vec2(grid.x * 0.255, 38.0));
    if (abs(pix.x - stakeP.x) < 0.8 && pix.y >= stakeP.y - 2.0 && pix.y <= stakeP.y + 4.5) col = vec3(0.26, 0.15, 0.09);
    if (sdSegment(pix, stakeP + vec2(0.0, 2.5), skiffC + vec2(-6.5, 0.8)) <= 0.5) col = vec3(0.68, 0.58, 0.42);

    // Woven basket, folded linen cloth & clay water amphora on left beach
    vec2 bskP = floor(vec2(grid.x * 0.20, 32.0));
    if (length((pix - bskP) * vec2(0.8, 1.2)) < 3.0) col = vec3(0.62, 0.44, 0.24);
    if (length((pix - (bskP + vec2(4.6, -1.0))) * vec2(0.68, 1.4)) < 2.6) col = vec3(0.94, 0.88, 0.78);
    vec2 ampP = floor(vec2(grid.x * 0.17, 30.0));
    if (length((pix - ampP) * vec2(1.15, 0.72)) < 2.8) col = vec3(0.56, 0.28, 0.18);

    // Tiny glistening fish occasionally leaping in the foreground river + splash ring
    float fPhase = mod(iTime * 0.48, 1.0);
    vec2 fBase = floor(vec2(grid.x * 0.56, 26.0));
    if (fPhase < 0.24) {
        float fk = fPhase / 0.24;
        vec2 fP = floor(fBase + vec2(fk * 7.5, sin(fk * PI) * 4.5));
        if (length(pix - fP) < 0.85) col = vec3(1.16, 1.12, 0.96);
    } else if (fPhase < 0.52) {
        float rk = (fPhase - 0.24) / 0.28;
        float rD = length((pix - (fBase + vec2(7.5, 0.0))) * vec2(0.55, 1.65));
        if (abs(rD - rk * 5.0) < 0.65) col = mix(col, vec3(1.06, 1.02, 0.88), (1.0 - rk) * 0.65);
    }

    // 3 colorful dragonflies/butterflies darting playfully over the lily pads & reeds
    for (int df = 0; df < 3; ++df) {
        float f = float(df);
        float dx = grid.x * (0.34 + f * 0.14) + sin(iTime * (1.2 + f * 0.3) + f * 2.5) * 14.0;
        float dy = 16.0 + f * 8.0 + cos(iTime * (2.0 + f * 0.4) + f) * 5.0;
        vec2 bp = pix - floor(vec2(dx, dy));
        float wW = abs(sin(iTime * 12.0 + f * 2.0)) > 0.35 ? 1.5 : 0.7;
        if (abs(bp.x) <= wW && abs(bp.y) <= 0.8) {
            col = df == 0 ? vec3(0.54, 0.92, 1.12) : (df == 1 ? vec3(1.12, 0.88, 0.28) : vec3(0.98, 0.58, 0.76));
        }
    }

    // 7) Floating Foreground Lily Pads & Pink Water Blossoms
    for (int l = 0; l < 6; ++l) {
        float fl = float(l);
        float ly = 10.0 + hash11(fl * 8.1) * 32.0;
        float lx = riverCenterX(ly, grid.y, grid.x) + (hash11(fl * 4.3) - 0.5) * riverHalfW(ly, grid.y, grid.x) * 1.4;
        vec2 lp = pix - floor(vec2(lx, ly));
        if (length(lp * vec2(0.68, 1.45)) < 4.2) {
            col = vec3(0.16, 0.38, 0.19);
            if (length(lp - vec2(0.0, 1.1)) < 1.25 && mod(fl, 2.0) < 0.5) col = vec3(1.02, 0.80, 0.86);
        }
    }

    // 8) Detailed Curved Date Palms Framing Both Sides of the Jordan Oasis
    vec2 pL = drawDatePalm(pix, floor(vec2(grid.x * 0.08, 22.0)), 96.0, 22.0, 1.25, iTime);
    if (pL.x > 0.5) {
        col = pL.y == 1.0 ? vec3(0.24, 0.15, 0.10) : (pL.y == 2.0 ? vec3(0.42, 0.28, 0.18) :
             (pL.y == 3.0 ? vec3(0.11, 0.24, 0.14) : (pL.y == 4.0 ? vec3(0.22, 0.42, 0.20) : vec3(0.46, 0.60, 0.28))));
    }
    vec2 pR = drawDatePalm(pix, floor(vec2(grid.x * 0.91, 20.0)), 104.0, -24.0, 1.30, iTime);
    if (pR.x > 0.5) {
        col = pR.y == 1.0 ? vec3(0.22, 0.14, 0.09) : (pR.y == 2.0 ? vec3(0.40, 0.26, 0.17) :
             (pR.y == 3.0 ? vec3(0.10, 0.22, 0.13) : (pR.y == 4.0 ? vec3(0.20, 0.39, 0.19) : vec3(0.44, 0.58, 0.26))));
    }

    // Swaying tall foreground river reeds & cattails framing lower corners
    for (int i = 0; i < 18; ++i) {
        float rx = grid.x * (i < 9 ? (0.015 + float(i) * 0.025) : (0.77 + float(i - 9) * 0.025));
        float rh = 16.0 + hash11(float(i) * 5.1) * 18.0;
        float sway = sin(iTime * 1.9 + rx * 0.22) * 1.8;
        vec2 rp = pix - vec2(rx, 0.0);
        if (rp.y >= 0.0 && rp.y <= rh && abs(rp.x - sway * (rp.y / rh)) < 0.78) col = vec3(0.14, 0.30, 0.14);
        if (length((rp - vec2(sway, rh - 1.5)) * vec2(1.0, 0.45)) < 1.35) col = vec3(0.36, 0.22, 0.12);
    }

    // 9) Drifting Golden Pollen Motes
    for (int i = 0; i < 18; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.3) * grid.x + iTime * (2.5 + hash11(fi * 2.1) * 2.5), grid.x);
        float py = mod(hash11(fi * 4.7) * grid.y * 0.85 + sin(iTime * 1.0 + fi) * 3.5, grid.y * 0.85);
        if (length(pix - floor(vec2(px, py))) < 0.72) col += vec3(1.26, 1.08, 0.62) * 0.68;
    }

    float vig = 1.0 - smoothstep(0.48, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.88 + 0.12 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
