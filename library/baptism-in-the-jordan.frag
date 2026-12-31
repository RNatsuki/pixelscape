// El Bautismo en el Río Jordán (Cañón Fluvial y Cascada)
// Unique intimate canyon-gorge framing: warm sandstone cliffs & waterfall on the left,
// diagonal turquoise Jordan River winding between lush banks & hanging jungle vines,
// slanted diagonal golden sunbeam piercing the canopy directly onto Jesus & John in the water,
// glowing white dove flying inside the diagonal shaft, lotus pads & swaying foreground reeds!

const float PI = 3.14159265359;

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
float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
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

    float waterLine = floor(grid.y * 0.56);

    // 1) Radiant Warm Morning Sky Seen Through the Narrow Canyon Opening
    vec3 col = vec3(0.0);
    if (pix.y >= waterLine) {
        float gy = clamp((pix.y - waterLine) / max(1.0, grid.y - waterLine), 0.0, 1.0);
        vec3 sky = mix(vec3(1.12, 0.90, 0.60), vec3(0.46, 0.72, 0.92), smoothstep(0.0, 0.65, gy));
        sky = mix(sky, vec3(0.22, 0.48, 0.80), smoothstep(0.60, 1.00, gy));
        float sb = (bayer4(pix) - 0.5) / 20.0;
        col = floor(clamp(sky + sb, 0.0, 1.0) * 20.0 + 0.5) / 20.0;

        // Distant soft desert mesas beyond the river gorge
        float mesaH = waterLine + 16.0 + 10.0 * sin(pix.x * 0.032 + 1.2) + 4.0 * vnoise(vec2(pix.x * 0.08, 2.0));
        if (pix.y < mesaH) col = mix(vec3(0.42, 0.46, 0.56), vec3(0.68, 0.56, 0.50), smoothstep(waterLine, mesaH, pix.y));
    } else {
        // 2) Crystal Emerald-Turquoise Jordan River Filling Lower Half
        float wy = (waterLine - pix.y) / max(1.0, waterLine);
        vec3 wCol = mix(vec3(0.22, 0.68, 0.74), vec3(0.06, 0.28, 0.40), wy);
        float rip = sin(floor(pix.y) * 1.7 + iTime * 2.5 + vnoise(pix * 0.14) * 5.0) * 0.5 + 0.5;
        if (rip > 0.60) wCol += vec3(0.14, 0.22, 0.18);
        col = wCol;
    }

    // 3) Flanking Warm Sandstone Canyon Cliffs (Left & Right Natural Frame)
    float leftEdge = grid.x * (0.28 - uv.y * 0.08) + (vnoise(vec2(pix.y * 0.09, 1.2)) - 0.5) * 14.0;
    float rightEdge = grid.x * (0.74 + uv.y * 0.08) + (vnoise(vec2(pix.y * 0.09, 7.8)) - 0.5) * 14.0;
    if (pix.x < leftEdge) {
        float strata = vnoise(vec2(pix.x * 0.08, pix.y * 0.22)) * 0.14;
        float rim = smoothstep(leftEdge - 8.0, leftEdge, pix.x);
        col = mix(vec3(0.24, 0.14, 0.12), vec3(0.56, 0.36, 0.24), rim * 0.75 + strata);
        float mossEdge = grid.y * 0.70 + (vnoise(vec2(pix.x * 0.09, 3.1)) - 0.5) * 18.0;
        if (pix.y > mossEdge) col = mix(col, vec3(0.14, 0.32, 0.15), smoothstep(mossEdge, mossEdge + 6.0, pix.y) * 0.85);
    }
    if (pix.x > rightEdge) {
        float strata = vnoise(vec2(pix.x * 0.08, pix.y * 0.22 + 3.0)) * 0.14;
        float rim = smoothstep(rightEdge + 8.0, rightEdge, pix.x);
        col = mix(vec3(0.20, 0.12, 0.11), vec3(0.48, 0.30, 0.20), rim * 0.75 + strata);
        float mossEdgeR = grid.y * 0.68 + (vnoise(vec2(pix.x * 0.09, 8.7)) - 0.5) * 18.0;
        if (pix.y > mossEdgeR) col = mix(col, vec3(0.14, 0.30, 0.14), smoothstep(mossEdgeR, mossEdgeR + 6.0, pix.y) * 0.85);
    }

    // Animated glistening waterfall cascading down the left sandstone cliff into the river!
    float wfX = floor(grid.x * 0.23);
    if (abs(pix.x - wfX) <= 3.5 && pix.y >= waterLine - 18.0 && pix.y <= grid.y * 0.68) {
        float foam = vnoise(vec2(pix.x * 0.6, pix.y * 0.22 + iTime * 4.5));
        col = mix(vec3(0.36, 0.76, 0.86), vec3(1.12, 1.18, 1.16), smoothstep(0.42, 0.78, foam));
    }
    // Splash mist where waterfall hits the turquoise pool
    float splashD = length((pix - vec2(wfX, waterLine - 18.0)) * vec2(0.7, 1.5));
    if (splashD < 12.0) col = mix(col, vec3(0.92, 1.02, 1.00), (1.0 - splashD / 12.0) * 0.55);

    // 4) Diagonal Golden Sunbeam Slanting From Upper-Right Canopy Onto Jesus & John
    vec2 beamA = vec2(grid.x * 0.72, grid.y * 1.02);
    vec2 beamB = vec2(grid.x * 0.48, waterLine - 34.0);
    float dBeam = sdSegment(pix, beamA, beamB);
    float beamPulse = 0.90 + 0.10 * sin(iTime * 1.1);
    col += vec3(1.26, 1.08, 0.64) * exp(-dBeam / 20.0) * 0.34 * beamPulse;

    // 5) Jesus & John Standing Close Together in the Shimmering Shallows + Concentric Ripples
    vec2 jBase = floor(vec2(grid.x * 0.478, waterLine - 46.0));
    vec2 johnBase = floor(vec2(grid.x * 0.506, waterLine - 44.0));
    if (pix.y < waterLine) {
        float rD = length((pix - (jBase + vec2(8.0, -1.0))) * vec2(0.48, 1.65));
        float wave = sin(rD * 1.05 - iTime * 3.0) * exp(-rD / 24.0);
        if (wave > 0.34) col += vec3(0.55, 0.62, 0.48);
    }

    // Jesus (white robe, subtle golden halo, serene posture)
    vec2 jp = pix - jBase;
    float jHd = length(jp - vec2(0.0, 22.0));
    col += vec3(1.28, 1.12, 0.64) * exp(-jHd / 14.0) * 0.34;
    if (jHd >= 4.4 && jHd <= 5.6) col += vec3(1.32, 1.16, 0.66) * 0.55;
    if (jp.y >= 0.0 && jp.y <= 19.0 && abs(jp.x) <= mix(4.6, 3.2, jp.y / 19.0)) col = vec3(0.98, 0.94, 0.86);
    if (length(jp - vec2(0.0, 21.5)) <= 2.7) col = vec3(0.80, 0.60, 0.46);
    if (jp.y >= 20.0 && jp.y <= 24.0 && abs(jp.x) <= 3.0 && length(jp - vec2(0.0, 21.5)) > 1.8) col = vec3(0.24, 0.14, 0.09);

    // John the Baptist (camel-hair tunic, wooden staff, extended hand blessing)
    vec2 bp = pix - johnBase;
    if (bp.y >= 0.0 && bp.y <= 20.0 && abs(bp.x) <= mix(4.8, 3.4, bp.y / 20.0)) col = vec3(0.38, 0.24, 0.16);
    if (length(bp - vec2(0.0, 22.5)) <= 2.7) col = vec3(0.76, 0.56, 0.42);
    if (abs(bp.x - 5.8) < 0.8 && bp.y >= 0.0 && bp.y <= 29.0) col = vec3(0.26, 0.16, 0.10);
    if (sdSegment(pix, johnBase + vec2(-2.2, 17.0), jBase + vec2(3.8, 23.0 + sin(iTime * 1.6) * 0.6)) <= 1.1) {
        col = vec3(0.38, 0.24, 0.16);
    }

    // Glowing White Dove Soaring Inside the Diagonal Sunbeam Overhead
    vec2 dovePos = floor(mix(beamA, beamB, 0.42) + vec2(sin(iTime * 1.4) * 3.0, sin(iTime * 2.0) * 2.5));
    vec2 dp = pix - dovePos;
    float dFlap = sin(iTime * 6.2);
    if ((abs(dp.x) <= 2.5 && abs(dp.y) <= 1.8) ||
        (abs(dp.x) > 1.0 && abs(dp.x) <= 6.5 && abs(dp.y - abs(dp.x - 0.8) * (0.35 + 0.52 * dFlap)) < 1.5)) {
        col = vec3(0.68, 0.58, 0.40);
    }
    if ((abs(dp.x) <= 1.9 && abs(dp.y) <= 1.2) ||
        (abs(dp.x) > 1.0 && abs(dp.x) <= 5.8 && abs(dp.y - abs(dp.x - 0.8) * (0.35 + 0.52 * dFlap)) < 1.0)) {
        col = vec3(1.34, 1.30, 1.12);
    }

    // 6) Floating Lotus Pads & Blossoms in Foreground Pool
    for (int l = 0; l < 6; ++l) {
        float fl = float(l);
        vec2 lp = floor(vec2(grid.x * (0.20 + hash11(fl * 4.3) * 0.60), 10.0 + hash11(fl * 8.1) * 36.0));
        if (length((pix - lp) * vec2(0.7, 1.4)) < 4.0) {
            col = vec3(0.14, 0.36, 0.18);
            if (length(pix - (lp + vec2(0.0, 1.2))) < 1.2 && mod(fl, 2.0) < 0.5) col = vec3(0.98, 0.78, 0.84);
        }
    }

    // Hanging jungle vines & overhanging dark canopy framing the top corners
    for (int v = 0; v < 9; ++v) {
        float vx = grid.x * (v < 5 ? (0.04 + float(v) * 0.055) : (0.74 + float(v - 5) * 0.065));
        float vLen = 24.0 + hash11(float(v) * 3.7) * 34.0;
        float sway = sin(iTime * 1.5 + float(v)) * 1.8;
        if (pix.y >= grid.y - vLen && abs(pix.x - (vx + sway * ((grid.y - pix.y) / vLen))) < 1.2) {
            col = vec3(0.07, 0.18, 0.10);
        }
    }

    // Drifting golden canyon sun motes
    for (int i = 0; i < 18; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.3) * grid.x + iTime * (2.2 + hash11(fi * 2.1) * 2.2), grid.x);
        float py = mod(hash11(fi * 4.7) * grid.y * 0.85 + sin(iTime * 1.0 + fi) * 3.5, grid.y * 0.85);
        if (length(pix - floor(vec2(px, py))) < 0.72) col += vec3(1.24, 1.06, 0.62) * 0.65;
    }

    float vig = 1.0 - smoothstep(0.46, 1.00, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.86 + 0.14 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
