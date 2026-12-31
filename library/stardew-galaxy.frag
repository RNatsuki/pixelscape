// Stardew Galaxy — Intricate 16-bit Pixel Art Spiral Galaxy
// Cozy Stardew Valley aesthetic: crisp painterly pixel clusters, multi-branch spiral arms
// with feathered wisps, carved dust rifts, glowing nebula knots, stardust clusters,
// crescent moon, ringed pastel planet, and calm serene motion.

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

float ridged3(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 3; ++i) {
        float n = 1.0 - abs(vnoise(p) * 2.0 - 1.0);
        v += a * n * n;
        p = M2 * p * 2.12 + vec2(7.3, 19.4);
        a *= 0.48;
    }
    return v;
}

mat2 rot2(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

// Gentle 2x2 stipple only along band borders for painterly hand-pixelated edges.
float stipple2(vec2 p) {
    int x = int(mod(p.x, 2.0));
    int y = int(mod(p.y, 2.0));
    int m[4] = int[4](0, 2, 3, 1);
    return (float(m[y * 2 + x]) + 0.5) / 4.0;
}

// Cozy Stardew Valley 12-color cosmic palette.
vec3 stardewPalette(int idx) {
    vec3 pal[12] = vec3[12](
        vec3(0.047, 0.059, 0.165), // 0: deep twilight indigo (#0C0F2A)
        vec3(0.078, 0.102, 0.267), // 1: night sky navy (#141A44)
        vec3(0.118, 0.169, 0.408), // 2: dreamy dusk blue (#1E2B68)
        vec3(0.180, 0.278, 0.596), // 3: royal cerulean (#2E4798)
        vec3(0.282, 0.443, 0.788), // 4: periwinkle blue (#4871C9)
        vec3(0.412, 0.620, 0.922), // 5: soft sky-aqua crest (#699EEB)
        vec3(0.478, 0.341, 0.745), // 6: stardrop purple (#7A57BE)
        vec3(0.678, 0.369, 0.835), // 7: cozy amethyst (#AD5ED5)
        vec3(0.875, 0.471, 0.835), // 8: dreamy orchid rose (#DF78D5)
        vec3(0.980, 0.698, 0.831), // 9: blossom peach-pink (#FAB2D4)
        vec3(1.000, 0.886, 0.690), // 10: warm starlight gold (#FFE2B0)
        vec3(1.000, 0.980, 0.890)  // 11: butter-cream heart (#FFFAE3)
    );
    return pal[clamp(idx, 0, 11)];
}

// Painterly multi-zone Stardew color mapping: outer blue/aqua arms, inner amethyst/rose, warm gold core.
vec3 sampleDetailedStardew(float lum, float r, float aquaRim, float roseKnot, float dustMask, vec2 pix) {
    float edgeDither = stipple2(pix);

    // Map luminance into cool outer spiral vs warm inner spiral cleanly!
    float warmZone = smoothstep(0.58, 0.10, r);

    // Outer spiral palette indices: 0..5 (indigo -> cerulean -> periwinkle -> sky-aqua)
    // Inner spiral palette indices: 6..11 (purple -> amethyst -> rose -> peach -> gold -> cream)
    float s;
    if (lum < 0.48) {
        // Deep space & outer arms (0..5)
        float t = clamp(lum / 0.48, 0.0, 1.0);
        // Inner regions shift smoothly toward purple even at medium luminance
        float maxStop = mix(5.0, 7.0, warmZone);
        s = t * maxStop;
    } else {
        // Bright inner arms, ridges, & core (6..11)
        float t = clamp((lum - 0.48) / 0.52, 0.0, 1.0);
        s = mix(6.0, 11.0, t);
    }

    float base = floor(s);
    float f = fract(s);
    // Clean solid clusters with delicate stipple only at the very edge of each band
    float stepUp = smoothstep(0.64, 0.96, f) > edgeDither ? 1.0 : 0.0;
    int idx = clamp(int(base + stepUp), 0, 11);
    vec3 col = stardewPalette(idx);

    // Crisp Stardew-style aqua/sky-blue rim highlight on the outer spiral arm crests!
    if (aquaRim > 0.42 && r > 0.28 && idx >= 3 && idx <= 6) {
        if (aquaRim > 0.68 || edgeDither < (aquaRim - 0.42) * 2.2) {
            col = aquaRim > 0.72 ? vec3(0.58, 0.85, 0.98) : vec3(0.39, 0.65, 0.94);
        }
    }

    // Glowing Stardew blossom-coral / magenta nebula knots beaded inside the arms!
    if (roseKnot > 0.45 && idx >= 2 && idx <= 9) {
        if (roseKnot > 0.74) {
            col = vec3(1.00, 0.76, 0.86); // warm pink-cream star-forming heart
        } else if (roseKnot > 0.56 || edgeDither < (roseKnot - 0.45) * 3.0) {
            col = vec3(0.92, 0.44, 0.72); // cozy berry-rose nebula puff
        }
    }

    // Deep twilight-plum dust rifts flow cleanly through the inter-arm valleys.
    if (dustMask > 0.36 && r > 0.10 && idx <= 5) {
        if (dustMask > 0.66) {
            col = vec3(0.055, 0.062, 0.185);
        } else if (edgeDither < (dustMask - 0.36) * 2.4) {
            col = vec3(0.095, 0.095, 0.265);
        }
    }

    return col;
}

// Cozy hand-pixelated Stardew Valley Crescent Moon (top-left).
vec3 drawCrescentMoon(vec2 pix, vec2 center, vec3 bg) {
    vec2 d = pix - center;
    float r = length(d);
    vec3 col = bg;
    if (r < 22.0) {
        float halo = smoothstep(22.0, 11.0, r);
        if (halo > stipple2(pix) * 0.85 + 0.28) {
            col = mix(col, vec3(0.24, 0.34, 0.62), 0.42);
        }
    }
    float inner = length(d - vec2(5.2, 2.6));
    if (r <= 12.2 && inner >= 9.8) {
        if (inner < 11.3 || d.y < -5.5) {
            col = vec3(0.910, 0.808, 0.569);
        } else {
            col = vec3(1.000, 0.965, 0.812);
        }
        if (length(d - vec2(-5.0, 2.5)) < 1.5 || length(d - vec2(-2.5, -6.0)) < 1.2) {
            col = vec3(0.84, 0.73, 0.50);
        }
    }
    return col;
}

// Cute pixel-art ringed pastel planet (upper-right) with real raytraced ring/planet shadows!
vec3 drawRingedPlanet(vec2 pix, vec2 center, vec3 bg) {
    vec2 d = pix - center;
    vec2 rd = rot2(-0.38) * d;
    float r = length(d);
    float ringR = length(vec2(rd.x * 0.52, rd.y * 2.15));
    bool onRing = (ringR > 7.4 && ringR < 10.2);
    bool onBody = (r <= 7.4);

    vec3 col = bg;
    // Soft pastel atmospheric glow halo around the planet
    if (r < 12.0 && !onBody) {
        float pGlow = smoothstep(12.0, 7.4, r);
        if (pGlow > stipple2(pix) * 0.8 + 0.3) col = mix(col, vec3(0.32, 0.24, 0.56), 0.32);
    }
    if (onRing && rd.y >= 0.0 && !onBody) {
        // Real curved shadow cast by the planet sphere onto the upper-right back ring!
        bool inPlanetShadow = (rd.x > 1.8 && rd.x < 10.5 && rd.y < 3.6);
        col = inPlanetShadow ? vec3(0.24, 0.20, 0.40) : vec3(0.72, 0.66, 0.90);
    }
    if (onBody) {
        vec3 nrm = normalize(vec3(d / 7.4, sqrt(max(0.0, 1.0 - dot(d, d) / 54.76))));
        float shade = dot(nrm, normalize(vec3(-0.55, 0.55, 0.62)));
        float limbAo = 0.72 + 0.28 * nrm.z;
        float band = sin(rd.y * 1.05);
        // Real thin shadow cast by the front ring onto the planet's lower-right equatorial belt!
        float shadowBand = abs(rd.y + 1.55 - 0.08 * rd.x);
        float ringShadow = (shadowBand < 0.75 && rd.x > -4.0) ? 0.52 : 1.0;
        if (shade > 0.55)      col = (band > 0.0 ? vec3(0.99, 0.84, 0.94) : vec3(0.96, 0.76, 0.86)) * ringShadow;
        else if (shade > 0.15) col = (band > 0.0 ? vec3(0.76, 0.56, 0.88) : vec3(0.65, 0.46, 0.82)) * limbAo * ringShadow;
        else                   col = vec3(0.26, 0.20, 0.46) * limbAo;
        // Crisp warm rim bounce on the galaxy-facing lower-left limb!
        if (r > 6.1 && d.x < -1.5 && d.y < 2.0) col = mix(col, vec3(0.96, 0.78, 0.90), 0.35);
    }
    if (onRing && rd.y < 0.0) {
        // Slight ring-to-body contact AO where front ring crosses the dark terminator
        float rLit = rd.x < 3.0 ? 1.0 : 0.72;
        col = (ringR > 8.8 ? vec3(0.98, 0.88, 0.78) : vec3(0.84, 0.74, 0.94)) * rLit;
    }
    return col;
}

// Cozy Stardew Valley stars: dense sparkling stardust inside the spiral arms + 4-point hero stars!
vec3 stardewStars(vec2 pix, vec2 gridSize, float time, float armPresence, float dustMask, float r) {
    vec3 col = vec3(0.0);

    // 1) Crisp 1-pixel stars: rich sparkling stardust nestled right inside the spiral arms!
    float h1 = hash12(pix + vec2(17.3, 9.1));
    float armBoost = (dustMask < 0.35 && r < 1.38) ? clamp(armPresence, 0.0, 1.0) * 0.078 : 0.0;
    float thresh = 0.991 - armBoost;
    if (h1 > thresh) {
        float n = (h1 - thresh) / (1.0 - thresh);
        float tw = 0.74 + 0.26 * sin(time * (0.45 + n * 0.45) + h1 * 80.0);
        vec3 tint = (r < 0.32 && armPresence > 0.15) ? vec3(1.00, 0.95, 0.78)
                  : n > 0.66 ? vec3(1.00, 0.96, 0.78) // warm cream-gold stardust
                  : n > 0.34 ? vec3(0.70, 0.90, 1.00) // bright sky-cyan star
                             : vec3(1.00, 0.76, 0.92); // soft blossom pink star
        col = max(col, tint * (0.58 + 0.42 * n) * tw);
    }

    // 2) Iconic chunky Stardew 4-point twinkling stars ("+" -> "✦")
    const float cell = 28.0;
    vec2 cid = floor(pix / cell);
    vec2 local = pix - cid * cell;
    float hc = hash12(cid + vec2(41.7, 23.1));
    if (hc > 0.80) {
        vec2 rnd = hash22(cid + vec2(13.3, 59.7));
        vec2 center = floor(vec2(5.0) + rnd * (cell - 10.0));
        vec2 d = abs(local - center);
        float norm = (hc - 0.80) / 0.20;
        float frame = mod(floor(time * 0.80 + rnd.x * 20.0), 8.0);
        bool bigFrame = (frame < 1.0);
        bool midFrame = (frame < 3.0);

        vec3 coreC = vec3(1.00, 0.99, 0.92);
        vec3 armC  = rnd.y < 0.45 ? vec3(1.00, 0.89, 0.58)
                   : rnd.y < 0.78 ? vec3(0.66, 0.86, 1.00)
                                  : vec3(1.00, 0.68, 0.88);

        if (d.x < 0.5 && d.y < 0.5) {
            col = max(col, coreC);
        } else if ((midFrame || norm > 0.45) && ((d.x < 0.5 && d.y < 1.5) || (d.y < 0.5 && d.x < 1.5))) {
            col = max(col, armC * (bigFrame ? 1.0 : 0.78));
        } else if ((bigFrame || norm > 0.78) && ((d.x < 0.5 && d.y < 2.5) || (d.y < 0.5 && d.x < 2.5))) {
            col = max(col, armC * 0.48);
        }
    }

    // 3) Rare golden shooting star across deep space (every ~22s)
    float sc = floor(time * 0.045);
    float st = fract(time * 0.045);
    if (st < 0.075) {
        float prog = st / 0.075;
        vec2 start = vec2(hash12(vec2(sc, 3.1)) * gridSize.x * 0.5 + gridSize.x * 0.25,
                          hash12(vec2(sc, 7.9)) * gridSize.y * 0.30 + gridSize.y * 0.58);
        vec2 dir = normalize(vec2(1.0, -0.42));
        vec2 head = floor(start + dir * prog * 68.0);
        vec2 rel = pix - head;
        float along = dot(rel, -dir);
        float perp = abs(dot(rel, vec2(dir.y, -dir.x)));
        if (along >= 0.0 && along < 11.0 && perp < 0.65) {
            float fade = (1.0 - along / 11.0) * sin(prog * PI);
            vec3 trailC = along < 1.8 ? vec3(1.00, 0.99, 0.90) : vec3(1.00, 0.86, 0.55);
            col = max(col, trailC * fade);
        }
    }

    return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    // Detailed Stardew 16-bit pixel grid (~224 logical rows -> crisp, cozy, richly detailed!).
    float pixelRows = 224.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 gridSize = floor(iResolution.xy / pixelSize);

    vec2 uv = ((pix + 0.5) - 0.5 * gridSize) / gridSize.y;

    vec2 mouse = vec2(0.0);
    if (iMouse.x > 0.0 || iMouse.y > 0.0) {
        mouse = (iMouse.xy / iResolution.xy - 0.5) * 2.0;
    }

    // Gentle Stardew twilight sky gradient.
    float skyGrad = (1.0 - (pix.y / max(1.0, gridSize.y))) * 0.09;

    // Tilted 3D oval galactic plane framed gracefully in the center.
    vec2 gUv = uv - mouse * 0.010;
    gUv = rot2(-0.10 + mouse.x * 0.025) * gUv;
    vec2 disk = vec2(gUv.x * 1.12, gUv.y * (1.84 - mouse.y * 0.06));
    disk /= (1.0 + gUv.y * 0.22);

    float r = length(disk);

    // Calm, serene slow rotation (zero boiling/flickering!).
    float spin = -iTime * 0.008;
    vec2 rp = rot2(spin) * disk;

    float theta = atan(rp.y, rp.x);
    float logR = log(r + 0.055);

    // Multi-scale turbulent gas, feathered filaments & intricate ridges.
    float w1 = fbm4(rp * 2.9 + vec2(0.6, -0.7));
    float w2 = fbm4(rp * 6.4 + vec2(w1 * 1.5, -w1 * 1.2));
    float fil = ridged3(rp * 7.6 + vec2(w1 * 1.1));
    float micro = ridged3(rp * 13.5 - vec2(w2 * 1.4));

    // Intricate 4-branch spiral architecture:
    // 2 grand-design primary arms + 2 secondary offset arms + feathered outer tendrils!
    float twist = 8.2;
    float pMain = 2.0 * theta - twist * logR + (w1 - 0.5) * 0.95;
    float armMain = pow(0.5 + 0.5 * cos(pMain), 3.4);

    float pSec = 2.0 * theta - twist * logR + PI * 0.52 + (w2 - 0.5) * 1.25;
    float armSec = pow(0.5 + 0.5 * cos(pSec), 4.0) * 0.62;

    float pTendril = 4.0 * theta - (twist * 1.18) * logR + (w1 - 0.5) * 1.85;
    float armTendril = pow(0.5 + 0.5 * cos(pTendril), 4.8) * 0.44;

    // Fine feathering breaks smooth edges into intricate hand-pixelated spiral wisps!
    float feather = 0.35 + 0.75 * fil * (0.55 + 0.55 * w2);
    float armMask = clamp(armMain + armSec + armTendril, 0.0, 1.40);

    // Central luminous galactic bar gently feeding the inner spiral arms.
    float bar = pow(0.5 + 0.5 * cos(2.0 * theta + 0.45), 5.0) * exp(-r * 3.8) * 0.35;

    // Crisp dark cosmic dust rifts flowing cleanly along the concave valleys between arms!
    float dustMain = pow(0.5 + 0.5 * cos(pMain - 1.38), 4.6);
    float dustSec  = pow(0.5 + 0.5 * cos(pSec - 1.25), 5.0) * 0.55;
    float dustVein = smoothstep(0.28, 0.80, ridged3(rp * 9.5 + vec2(w1 * 1.2)));
    float dustMask = (dustMain + dustSec) * dustVein * smoothstep(0.08, 0.28, r) * exp(-r * 1.15);

    // Glowing Stardew berry-rose star-forming nebula knots nestled along the ridges!
    float roseKnot = pow(armMain + armSec * 0.6, 3.6) * pow(max(0.0, micro * w2 * 1.45), 2.2)
                   * smoothstep(0.18, 0.55, r) * exp(-r * 1.15);

    // Crisp sky-aqua rim highlights along the sharp outer spiral crests!
    float aquaRim = pow(armMain, 3.2) * smoothstep(0.42, 0.88, fil * (0.65 + 0.5 * micro))
                  * smoothstep(0.24, 0.68, r) * exp(-r * 1.05);

    // Graceful radial disk falloff & fine luminous spiral core (NOT a flat yellow blob!).
    float diskEnv = exp(-r * 1.58) * smoothstep(1.48, 0.18, r);
    float outerMist = exp(-r * 2.15) * (0.20 + 0.16 * w1);

    // Intricate golden-cream nucleus with tiny spiral arms curling right into the center.
    float innerSwirl = 0.72 + 0.28 * pow(0.5 + 0.5 * cos(pMain), 1.8);
    float bulge = exp(-r * 6.4) * (0.58 + 0.22 * fil) * innerSwirl;
    float core = exp(-r * r * 185.0) * 0.56;

    // 6-step 2D raytraced radial core god-rays occluded by the spiral dust rifts!
    float coreRayOcc = 0.0;
    if (r > 0.06 && r < 1.15) {
        for (int s = 1; s <= 6; ++s) {
            vec2 sp = rp * (float(s) / 7.0);
            float sr = length(sp);
            float st = atan(sp.y, sp.x);
            float spMain = 2.0 * st - twist * log(sr + 0.055);
            float dLane = pow(0.5 + 0.5 * cos(spMain - 1.38), 4.2) * smoothstep(0.08, 0.26, sr);
            coreRayOcc += dLane * 0.26;
        }
    }
    float coreRayVis = clamp(1.0 - coreRayOcc, 0.0, 1.0);
    float coreShaft = coreRayVis * exp(-r * 2.4) * (0.20 + 0.22 * pow(0.5 + 0.5 * cos(theta * 6.0 - 0.6), 2.0));

    float armLight = (armMask * feather + bar) * diskEnv;
    float lum = skyGrad + outerMist + armLight * 0.80 + bulge * 0.74 + core + coreShaft * 0.55;
    // Deeper cosmic dust-rift AO contrast so golden core & bright star clusters shine dramatically!
    lum *= mix(0.28, 1.0, exp(-dustMask * 2.15));

    // Subtle deep-space drifting clouds in the night sky corners.
    float bgClouds = fbm4((uv + vec2(iTime * 0.0008, 0.0)) * 2.5 + vec2(2.3, -1.7));
    lum = max(lum, skyGrad + smoothstep(0.48, 0.86, bgClouds) * 0.14);

    // Render richly detailed Stardew pixel-art galaxy + soft radial golden core bloom!
    vec3 col = sampleDetailedStardew(lum, r, aquaRim, roseKnot, dustMask, pix);
    col += vec3(0.42, 0.28, 0.14) * coreShaft * 0.42 * (stipple2(pix) < 0.72 ? 1.0 : 0.6);

    // Tiny cozy warm-amber distant moon in lower-left.
    vec2 miniPos = floor(vec2(gridSize.x * 0.11, gridSize.y * 0.21));
    vec2 md = pix - miniPos;
    if (length(md) <= 4.0) {
        col = (md.x < 1.0 && md.y > -1.0) ? vec3(0.99, 0.80, 0.58) : vec3(0.68, 0.42, 0.48);
    }

    // Hand-pixelated Stardew Crescent Moon (top-left) & Ringed Pastel Planet with orbiting moonlet (top-right).
    vec2 moonPos = floor(vec2(gridSize.x * 0.14, gridSize.y * 0.80));
    vec2 planetPos = floor(vec2(gridSize.x * 0.85, gridSize.y * 0.76));
    col = drawCrescentMoon(pix, moonPos, col);
    col = drawRingedPlanet(pix, planetPos, col);

    // Tiny pale-cream moonlet orbiting serenely around the ringed pastel planet!
    vec2 mletPos = floor(planetPos + vec2(cos(iTime * 0.45) * 14.0, sin(iTime * 0.45) * 6.0));
    if (length(pix - mletPos) <= 1.6) {
        col = vec3(1.00, 0.94, 0.82);
    }

    // Rare adorable Stardew Valley pixel UFO with glowing emerald volumetric tractor beam!
    float ufoCyc = fract((iTime + 11.0) / 28.0);
    if (ufoCyc < 0.22) {
        float up = ufoCyc / 0.22;
        vec2 ufoPos = floor(vec2(gridSize.x * (-0.06 + up * 1.12), gridSize.y * (0.86 + sin(up * PI * 4.0) * 0.025)));
        vec2 ud = pix - ufoPos;
        // Soft stippled emerald volumetric beam cone beneath the UFO
        if (ud.y < -1.0 && ud.y > -20.0) {
            float bw = 1.6 + (-ud.y) * 0.30;
            if (abs(ud.x) < bw && stipple2(pix) < 0.68) {
                float bFade = (1.0 - (-ud.y) / 20.0) * (1.0 - abs(ud.x) / bw);
                col += vec3(0.18, 0.72, 0.48) * bFade * 0.55;
            }
        }
        if (ud.y >= 1.0 && ud.y <= 3.0 && abs(ud.x) <= (3.0 - ud.y * 0.5)) col = vec3(0.55, 0.94, 1.00); // glass dome
        if (ud.y >= -1.0 && ud.y <= 0.5 && abs(ud.x) <= 4.5) {
            bool lightDot = (ud.y == 0.0 && mod(abs(ud.x) + floor(iTime * 4.0), 3.0) < 1.0);
            col = lightDot ? vec3(0.35, 1.00, 0.68) : vec3(0.72, 0.76, 0.86);
        }
    }

    // Sparkling stardust clusters inside the spiral arms + twinkling 4-point Stardew stars!
    col = max(col, stardewStars(pix, gridSize, iTime, armMask * diskEnv, dustMask, r));

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
