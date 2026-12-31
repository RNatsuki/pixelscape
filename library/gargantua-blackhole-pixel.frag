// Agujero Negro Gargantúa — Pixel Art Black Hole & Gravitational Lensing
// Analytical 2D relativistic lensing ring + swirling golden-amber & electric-cyan accretion disk,
// crisp pitch-black event horizon, Bayer 4x4 pixel dithering, and lensed starfield!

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
float fbm3(vec2 p) {
    float v = 0.0, a = 0.54;
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.04 + vec2(11.7, 23.1); a *= 0.48; }
    return v;
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}

// Gargantua hot plasma color ramp (deep void -> ember red -> molten orange -> golden amber -> blazing cream-white).
vec3 plasmaPalette(float t, float blueDoppler) {
    vec3 pal[10] = vec3[10](
        vec3(0.014, 0.014, 0.036),
        vec3(0.085, 0.028, 0.055),
        vec3(0.280, 0.068, 0.055),
        vec3(0.560, 0.165, 0.060),
        vec3(0.840, 0.340, 0.085),
        vec3(0.960, 0.560, 0.140),
        vec3(1.000, 0.760, 0.280),
        vec3(1.000, 0.895, 0.560),
        vec3(1.000, 0.965, 0.820),
        vec3(1.000, 0.995, 0.960)
    );
    float s = clamp(t, 0.0, 1.0) * 9.0;
    int i0 = int(floor(s));
    int i1 = min(9, i0 + 1);
    vec3 c = mix(pal[i0], pal[i1], fract(s));
    // Subtle relativistic Doppler blue-shift on the approaching left edge!
    c = mix(c, vec3(0.55, 0.82, 1.00) * (0.4 + 0.7 * t), clamp(blueDoppler, 0.0, 0.45));
    return c;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 230.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = ((pix + 0.5) - 0.5 * grid) / grid.y;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    vec2 p = rot2(-0.14 + mouse.x * 0.08) * (uv - mouse * 0.015);

    float r = length(p);
    float shadowR = 0.165; // Black hole shadow radius

    // 1) Gravitationally lensed deep-space background + stars (Einstein ring deflection!)
    float deflect = (shadowR * shadowR * 1.15) / max(r * r, 0.012);
    vec2 lensedUv = p * (1.0 - min(0.75, deflect * 0.65));
    float bgMist = fbm3(lensedUv * 3.0 + vec2(3.1, -2.4));
    vec3 bgCol = vec3(0.016, 0.018, 0.048) * (0.65 + 0.7 * bgMist);
    bgCol += vec3(0.09, 0.04, 0.08) * exp(-r * 2.4) * bgMist;

    // Lensed starfield
    float hs = hash12(floor(lensedUv * 180.0));
    if (hs > 0.986 && r > shadowR + 0.008) {
        float n = (hs - 0.986) / 0.014;
        float tw = 0.72 + 0.28 * sin(iTime * (0.6 + n) + hs * 90.0);
        bgCol = max(bgCol, mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.92, 0.78), n) * tw);
    }

    // Subtle pulsing relativistic polar jets (faint electric-cyan plasma wisps above & below core)
    float jetX = abs(p.x);
    float jetY = abs(p.y);
    float jetMask = exp(-pow(jetX / (0.012 + jetY * 0.075), 2.0)) * smoothstep(shadowR * 1.02, shadowR * 1.25, jetY)
                  * exp(-jetY * 2.8) * (0.55 + 0.45 * fbm3(vec2(p.x * 24.0, p.y * 12.0 - sign(p.y) * iTime * 0.9)));
    bgCol += vec3(0.20, 0.56, 0.96) * jetMask * 0.48;

    // 2) Gravitationally bent upper & lower photon-ring arches (wrapping over/under the black hole!)
    float archDist = abs(r - (shadowR * 1.06 + 0.018 * pow(abs(p.y / max(r, 0.001)), 1.5)));
    float archAngle = atan(p.y, p.x);
    float archSwirl = fbm3(vec2(archAngle * 3.5 - iTime * 0.35, r * 18.0));
    // Upper arch brighter & wider, lower arch tighter (just like Interstellar's Gargantua!)
    float archWidth = p.y >= 0.0 ? 0.062 : 0.036;
    float archGlow = exp(-pow(archDist / archWidth, 1.75)) * (0.62 + 0.55 * archSwirl) * smoothstep(shadowR * 0.96, shadowR * 1.03, r);
    // Razor-sharp inner photon ring
    float photonRing = exp(-pow((r - shadowR * 1.015) / 0.009, 2.0)) * 1.15;

    // Horizontal relativistic accretion disk sweeping brightly IN FRONT of the event horizon!
    vec2 diskCoord = vec2(p.x, (p.y + 0.008) * 5.2);
    float dr = length(diskCoord);
    float dAngle = atan(diskCoord.y, diskCoord.x);
    float bands = 0.5 + 0.5 * sin(dr * 46.0 - iTime * 0.45 + fbm3(vec2(dAngle * 3.0 - iTime * 0.25, dr * 12.0)) * 4.5);
    float turb = fbm3(vec2(dAngle * 4.0 - iTime * 0.42, dr * 14.0));
    float diskRadial = exp(-max(0.0, dr - shadowR) * 2.8) * smoothstep(0.80, 0.34, dr);
    float diskThickness = exp(-pow((p.y + 0.008) / (0.025 + 0.016 * exp(-dr * 2.4)), 2.0));
    float diskGlow = diskRadial * diskThickness * (0.55 + 0.58 * bands) * (0.68 + 0.52 * turb) * 1.55;

    // Relativistic Doppler beaming: left approaching side burns brighter & slightly hotter/bluer!
    float doppler = clamp(-p.x / 0.55, -0.35, 0.55);
    float dopplerBoost = 1.0 + doppler * 0.45;

    // Soft relativistic corona & 2nd-order raytraced inner Einstein photon ring!
    float lightScatter = exp(-max(0.0, r - shadowR) * 7.2) * (0.32 + 0.28 * archSwirl) * smoothstep(shadowR, shadowR + 0.03, r);
    // Secondary crisp lensed inner Einstein ring (2nd-order raytraced photon orbit!)
    float secondRing = exp(-pow((r - shadowR * 1.008) / 0.0045, 2.0)) * 0.85;

    // Orbiting bright plasma hot-spots spiralling around the front accretion disk!
    float orbitX = sin(iTime * 0.55) * 0.36;
    float orbitY = -0.008 + cos(iTime * 0.55) * 0.014;
    float hotspot = exp(-dot(p - vec2(orbitX, orbitY), p - vec2(orbitX, orbitY)) * 950.0) * (cos(iTime * 0.55) > 0.0 ? 0.9 : 0.0);
    // Disk dust cavity AO increases contrast right beside the blazing inner photon ring
    float diskAO = 1.0 - 0.32 * exp(-pow((dr - shadowR * 1.8) / 0.08, 2.0)) * (1.0 - bands);
    float totalPlasma = (archGlow * 0.90 + photonRing + secondRing + diskGlow * diskAO + hotspot * 0.75 + lightScatter * 0.22) * dopplerBoost;

    // Pure pitch-black Event Horizon (occludes back arches & stars, while front accretion disk passes over!)
    bool inShadow = (r < shadowR);
    if (inShadow) {
        totalPlasma = diskGlow * dopplerBoost * 1.15;
        bgCol = vec3(0.004, 0.004, 0.010);
    }

    // Quantize through our hot Gargantua palette with crisp Bayer 4x4 pixel dithering!
    float b = (bayer4(pix) - 0.5) / 10.0;
    float qt = clamp(totalPlasma + b, 0.0, 1.0);
    float blueShift = clamp(doppler * 0.65 * smoothstep(0.25, 0.85, totalPlasma), 0.0, 0.35);
    vec3 plasmaCol = plasmaPalette(floor(qt * 9.0 + 0.5) / 9.0, blueShift);

    vec3 col = totalPlasma > 0.06 ? max(bgCol, plasmaCol) : bgCol;

    // Subtle crisp anamorphic horizontal lens flare across the blazing Doppler-boosted left limb!
    if (abs(p.y + 0.01) < 0.007 && abs(p.x + shadowR * 1.15) < 0.30) {
        float fl = exp(-abs(p.x + shadowR * 1.15) * 10.5) * exp(-abs(p.y + 0.01) * 260.0);
        col = max(col, vec3(1.0, 0.95, 0.82) * fl * 0.95);
    }

    // Tiny Endurance-style pixel ring-station drifting peacefully in distant upper-right orbit!
    vec2 shipPos = floor(vec2(grid.x * 0.76 + sin(iTime * 0.15) * 8.0, grid.y * 0.72 + cos(iTime * 0.18) * 3.0));
    vec2 shd = pix - shipPos;
    float shr = length(shd);
    if (shr >= 2.2 && shr <= 3.3) col = vec3(0.84, 0.90, 0.98);
    if (shr < 0.8) {
        float nav = step(0.5, fract(iTime * 0.8));
        col = mix(vec3(0.35, 0.45, 0.60), vec3(1.0, 0.32, 0.28), nav);
    }

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
