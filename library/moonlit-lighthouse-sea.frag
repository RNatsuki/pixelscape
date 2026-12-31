// Faro en el Mar bajo Luna Llena — Living Coastal Pixel-Art Diorama & Balanced HD-2D Lighting
// Full moon behind drifting 2-layer puffy 16-bit clouds with 2D raytraced shadows & silver rims,
// animated Fresnel lighthouse beam & blinking spire beacon, keeper's cottage with glowing doorway,
// chimney smoke & stepped lantern path down to a wooden pier with a seated pixel fisherman,
// swaying lantern & fluttering moths, moored rowboat, blinking red buoy, dual-sail schooner,
// distant harbor village, rocky sea-stack with perched gull, bioluminescent waves & leaping dolphin!

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(9.1, 17.3); a *= 0.48; }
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

// Iconic 16-bit puffy pixel-art cumulus cloud cluster
float singlePuffyCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 30.0 || p.y < -8.0 || p.y > 16.0) return 0.0;
    float baseCut = smoothstep(-5.5, -2.5, p.y);
    if (baseCut <= 0.01) return 0.0;
    float d = 1e5;
    d = min(d, length((p - vec2(-15.0, -1.5)) * vec2(0.85, 1.15)) - 6.8);
    d = min(d, length((p - vec2( -7.5,  3.2)) * vec2(0.92, 1.05)) - 9.2);
    d = min(d, length((p - vec2(  1.5,  5.0)) * vec2(0.88, 1.02)) - 10.6);
    d = min(d, length((p - vec2( 10.5,  2.2)) * vec2(0.90, 1.08)) - 8.4);
    d = min(d, length((p - vec2( 17.5, -1.2)) * vec2(0.85, 1.18)) - 6.2);
    d = min(d, length((p - vec2(  0.0, -1.5)) * vec2(0.45, 1.35)) - 7.5);
    d += (vnoise(p * 0.35 + center * 0.05) - 0.5) * 1.6;
    return clamp(-d / 5.5, 0.0, 1.0) * baseCut;
}

float frontCloudDensity(vec2 pix, vec2 grid, float time) {
    float wrapW = grid.x + 140.0;
    vec2 c1 = vec2(mod(grid.x * 0.24 + time * 4.4, wrapW) - 70.0, grid.y * 0.69);
    vec2 c2 = vec2(mod(grid.x * 0.58 + time * 3.5, wrapW) - 70.0, grid.y * 0.77);
    vec2 c3 = vec2(mod(grid.x * 0.88 + time * 5.0, wrapW) - 70.0, grid.y * 0.57);
    vec2 c4 = vec2(mod(grid.x * 0.42 + time * 2.9, wrapW) - 70.0, grid.y * 0.85);
    float d1 = singlePuffyCloud(pix, c1, 1.45);
    float d2 = singlePuffyCloud(pix, c2, 1.25);
    float d3 = singlePuffyCloud(pix, c3, 1.05);
    float d4 = singlePuffyCloud(pix, c4, 0.92);
    return max(max(d1, d2), max(d3, d4));
}

float backCloudDensity(vec2 pix, vec2 grid, float time) {
    float wrapW = grid.x + 140.0;
    vec2 b1 = vec2(mod(grid.x * 0.10 + time * 1.7, wrapW) - 70.0, grid.y * 0.81);
    vec2 b2 = vec2(mod(grid.x * 0.46 + time * 2.0, wrapW) - 70.0, grid.y * 0.51);
    vec2 b3 = vec2(mod(grid.x * 0.79 + time * 1.5, wrapW) - 70.0, grid.y * 0.68);
    vec2 b4 = vec2(mod(grid.x * 0.30 + time * 1.1, wrapW) - 70.0, grid.y * 0.90);
    vec2 b5 = vec2(mod(grid.x * 0.94 + time * 1.3, wrapW) - 70.0, grid.y * 0.47);
    float d1 = singlePuffyCloud(pix, b1, 1.15);
    float d2 = singlePuffyCloud(pix, b2, 0.95);
    float d3 = singlePuffyCloud(pix, b3, 1.22);
    float d4 = singlePuffyCloud(pix, b4, 0.72);
    float d5 = singlePuffyCloud(pix, b5, 0.68);
    return max(max(d1, max(d2, d3)), max(d4, d5));
}

// Delicate 1-pixel dashed constellation line segment helper
float segDist(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(0.001, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}

vec3 acesSoft(vec3 x) {
    return (x * (2.20 * x + 0.04)) / (x * (2.10 * x + 0.62) + 0.14);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 230.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    float seaY = floor(grid.y * 0.34);

    // Full Moon (upper center-left)
    vec2 moonPos = floor(vec2(grid.x * 0.32 - mouse.x * 3.0, grid.y * 0.73 - mouse.y * 2.0));
    vec2 moonUv = (moonPos + 0.5) / grid;
    float moonR = 20.0;

    // Dynamic moon transmission as foreground puffy pixel clouds pass across it
    float moonCover = clamp(frontCloudDensity(moonPos, grid, iTime) * 0.65
                          + frontCloudDensity(moonPos + vec2(6.0, -5.0), grid, iTime) * 0.35, 0.0, 0.85);
    float moonTransmit = 1.0 - moonCover * 0.50;

    // Key Coastal Positions
    vec2 cliffBase = vec2(grid.x * 0.76 + mouse.x * 5.0, seaY);
    vec2 lampPos = floor(vec2(cliffBase.x, seaY + 58.0));
    vec2 spireTipPos = vec2(lampPos.x, seaY + 69.0);
    float spireBlink = smoothstep(0.35, 0.90, 0.5 + 0.5 * sin(iTime * 3.1));
    vec2 cotLightPos = vec2(lampPos.x + 13.5, seaY + 23.5);

    // Two cozy low stepping-stone path lanterns climbing from pier up to the lighthouse cottage!
    vec2 pathLamp1 = floor(vec2(cliffBase.x - 24.0, seaY + 12.0));
    vec2 pathLamp2 = floor(vec2(cliffBase.x - 11.0, seaY + 18.0));

    // Wooden Pier + Swaying Harbor Lantern + Seated Fisherman extending left from cliff!
    float pierRightX = cliffBase.x - 32.0;
    float pierLeftX  = cliffBase.x - 70.0;
    float pierY      = seaY + 5.0;
    float lampSway   = sin(iTime * 1.45) * 0.7;
    vec2 pierLampPos = vec2(pierLeftX + 6.0 + lampSway, pierY + 12.0);
    float pierFlick  = 0.90 + 0.10 * sin(iTime * 5.2 + sin(iTime * 2.3));

    // Moored wooden rowboat gently bobbing right beside the pier
    float rowBob = sin(iTime * 1.6 + 0.8) * 0.85;
    vec2 rowPos = floor(vec2(pierLeftX - 14.0, seaY - 1.5 + rowBob));

    // Floating Navigation Buoy with blinking crimson beacon in mid-bay
    float buoyBob = sin(iTime * 1.85 + 2.4) * 1.1;
    vec2 buoyPos = floor(vec2(grid.x * 0.48 + mouse.x * 2.0, seaY - 18.0 + buoyBob));
    float buoyPulse = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(iTime * 2.4 + 1.8));
    vec2 buoyLightPos = buoyPos + vec2(0.0, 7.5);

    // Upgraded Coastal Dual-Sail Schooner gliding along near horizon
    vec2 shipPos = floor(vec2(mod(grid.x * 0.15 + iTime * 1.25, grid.x * 0.46), seaY - 5.0 + sin(iTime * 1.2) * 0.8));

    // Distant Illuminated Coastal Steamship / Ferry cruising slowly along the far horizon!
    vec2 ferryPos = floor(vec2(grid.x * 0.56 - mod(iTime * 0.65 + grid.x * 0.12, grid.x * 0.42), seaY - 1.0));

    // Distant secondary headland beacon pulsing on the tip of the far-left peninsula!
    vec2 farBeaconPos = floor(vec2(grid.x * 0.215, seaY + 5.0));
    float farBeaconPulse = pow(0.5 + 0.5 * sin(iTime * 1.6 + 0.8), 6.0);

    // Floating wooden sea-barrel bobbing gently in the right-center foreground bay!
    float barrelBob = sin(iTime * 1.7 + 1.1) * 0.85;
    vec2 barrelPos = floor(vec2(grid.x * 0.60 + mouse.x * 3.0, seaY - 40.0 + barrelBob));

    // Wooden Boathouse porthole light at shore-end of the pier!
    vec2 boatHouseLight = floor(vec2(pierRightX - 3.5, pierY + 4.5));

    // Sweeping coastal Fresnel lighthouse beam
    float sweepPhase = iTime * 0.32;
    float sweepAngle = sin(sweepPhase) * 0.28 - 0.06;
    float beamIntensity = 0.68 + 0.32 * cos(sweepPhase * 0.5);
    vec2 beamDir = normalize(vec2(-cos(sweepAngle), sin(sweepAngle)));

    vec3 col = vec3(0.0);

    // =========================================================================
    // 1) NIGHT SKY, SUBTLE MILKY WAY HAZE, 4-POINT STARS, PUFFY CLOUDS & BEAMS
    // =========================================================================
    if (pix.y >= seaY) {
        float gy = clamp((pix.y - seaY) / max(1.0, grid.y - seaY), 0.0, 1.0);
        vec3 skyRaw = mix(vec3(0.058, 0.102, 0.220), vec3(0.013, 0.022, 0.070), smoothstep(0.0, 0.85, gy));

        // Subtle misty diagonal Milky Way dust glow curving softly through the upper-right sky!
        float mwDiag = (uv.x - 0.72) * 0.85 + (uv.y - 0.72) * 0.52;
        float mwBand = exp(-mwDiag * mwDiag * 26.0) * smoothstep(0.22, 0.75, gy);
        float mwTex = fbm3(uv * vec2(5.5, 6.5) + vec2(2.1, -1.4));
        skyRaw += mix(vec3(0.045, 0.062, 0.145), vec3(0.095, 0.068, 0.165), mwTex) * mwBand * mwTex * 0.95;

        // Whisper-soft translucent polar aurora veil breathing high along the top zenith!
        float aurBand = smoothstep(0.76, 0.98, uv.y);
        float aurWave = sin(uv.x * 7.5 + iTime * 0.14 + fbm3(vec2(uv.x * 3.5, iTime * 0.04)) * 3.2);
        float aurCurtain = smoothstep(0.10, 0.92, 0.5 + 0.5 * aurWave) * aurBand;
        skyRaw += mix(vec3(0.04, 0.24, 0.22), vec3(0.16, 0.10, 0.30), smoothstep(0.84, 0.98, uv.y)) * aurCurtain * 0.18;

        // Soft luminous coastal horizon mist hugging the waterline
        skyRaw += vec3(0.025, 0.048, 0.092) * exp(-gy * 9.5);

        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        float md = length(pix - moonPos);
        float cBack = backCloudDensity(pix, grid, iTime);
        float cFront = frontCloudDensity(pix, grid, iTime);

        // Crisp 1-pixel twinkling stars (slightly richer inside the subtle Milky Way band!)
        float hs = hash12(pix + vec2(23.1, 11.7));
        float starThresh = 0.988 - mwBand * 0.008;
        if (hs > starThresh && cBack < 0.08 && cFront < 0.08 && md > moonR + 3.0) {
            float n = (hs - starThresh) / (1.0 - starThresh);
            float tw = 0.65 + 0.35 * sin(iTime * (0.5 + n) + hs * 80.0);
            vec3 stCol = n > 0.75 ? vec3(1.00, 0.96, 0.84) : vec3(0.84, 0.92, 1.00);
            col = max(col, stCol * (0.42 + 0.58 * n) * tw);
        }

        // Iconic sparse 4-point pixel "+" hero stars sparkling in the clear upper sky!
        const float scell = 34.0;
        vec2 scid = floor(pix / scell);
        vec2 sloc = pix - scid * scell;
        float shc = hash12(scid + vec2(53.1, 19.7));
        if (gy > 0.28 && shc > 0.82 && cBack < 0.08 && cFront < 0.08 && md > moonR + 10.0) {
            vec2 srnd = hash22(scid + vec2(11.7, 37.3));
            vec2 scenter = floor(vec2(5.0) + srnd * (scell - 10.0));
            vec2 sd2 = abs(sloc - scenter);
            float spulse = 0.65 + 0.35 * sin(iTime * (0.7 + srnd.x * 0.6) + srnd.y * 30.0);
            vec3 sc = srnd.y < 0.5 ? vec3(0.76, 0.90, 1.00) : vec3(1.00, 0.93, 0.76);
            if (sd2.x < 0.5 && sd2.y < 0.5) col = max(col, vec3(1.04, 1.02, 0.98));
            else if ((sd2.x < 0.5 && sd2.y < 1.5) || (sd2.y < 0.5 && sd2.x < 1.5)) col = max(col, sc * 0.74 * spulse);
        }

        // Delicate Orion Constellation (Betelgeuse, Rigel & 3-star slanted Belt!) in upper-left sky!
        if (uv.x > 0.04 && uv.x < 0.20 && uv.y > 0.80 && cBack < 0.08 && cFront < 0.08) {
            vec2 oB1 = floor(vec2(grid.x * 0.075, grid.y * 0.935)); // Betelgeuse (warm amber-red)
            vec2 oB2 = floor(vec2(grid.x * 0.145, grid.y * 0.925)); // Bellatrix
            vec2 oM1 = floor(vec2(grid.x * 0.096, grid.y * 0.882)); // Belt 1
            vec2 oM2 = floor(vec2(grid.x * 0.112, grid.y * 0.876)); // Belt 2
            vec2 oM3 = floor(vec2(grid.x * 0.128, grid.y * 0.870)); // Belt 3
            vec2 oF1 = floor(vec2(grid.x * 0.084, grid.y * 0.828)); // Saiph
            vec2 oF2 = floor(vec2(grid.x * 0.152, grid.y * 0.822)); // Rigel (cool ice-blue)
            float oPulse = 0.74 + 0.26 * sin(iTime * 0.50 + 1.4);
            // Ultra-faint dashed constellation connectors
            float od = min(min(segDist(pix, oB1, oM1), segDist(pix, oB2, oM3)),
                       min(min(segDist(pix, oM1, oM3), segDist(pix, oM1, oF1)), segDist(pix, oM3, oF2)));
            if (od < 0.52 && mod(pix.x + pix.y, 3.0) < 1.0) col += vec3(0.14, 0.22, 0.42) * 0.46 * oPulse;
            vec2 oStars[7] = vec2[7](oB1, oB2, oM1, oM2, oM3, oF1, oF2);
            for (int oi = 0; oi < 7; ++oi) {
                vec2 osd = abs(pix - oStars[oi]);
                vec3 osc = (oi == 0) ? vec3(1.05, 0.68, 0.44) : ((oi == 6) ? vec3(0.72, 0.90, 1.08) : vec3(0.84, 0.92, 1.02));
                if (osd.x < 0.5 && osd.y < 0.5) col = max(col, osc * 1.12);
                else if ((osd.x < 0.5 && osd.y < 1.5) || (osd.y < 0.5 && osd.x < 1.5)) col = max(col, osc * 0.65 * oPulse);
            }
        }

        // Delicate Cassiopeia "W" constellation in upper-center sky (subtle dashed lines + crisp stars!)
        if (uv.x > 0.48 && uv.x < 0.70 && uv.y > 0.78 && cBack < 0.08 && cFront < 0.08) {
            vec2 cs[5] = vec2[5](
                floor(vec2(grid.x * 0.52, grid.y * 0.89)),
                floor(vec2(grid.x * 0.56, grid.y * 0.84)),
                floor(vec2(grid.x * 0.60, grid.y * 0.88)),
                floor(vec2(grid.x * 0.635, grid.y * 0.83)),
                floor(vec2(grid.x * 0.675, grid.y * 0.90))
            );
            float cPulse = 0.72 + 0.28 * sin(iTime * 0.55);
            for (int k = 0; k < 4; ++k) {
                float dl = segDist(pix, cs[k], cs[k + 1]);
                if (dl < 0.52 && mod(pix.x + pix.y, 3.0) < 1.0) {
                    col += vec3(0.14, 0.22, 0.42) * 0.52 * cPulse;
                }
            }
            for (int k = 0; k < 5; ++k) {
                vec2 cd2 = abs(pix - cs[k]);
                if (cd2.x < 0.5 && cd2.y < 0.5) col = vec3(1.12, 1.08, 0.96);
                else if ((cd2.x < 0.5 && cd2.y < 1.5) || (cd2.y < 0.5 && cd2.x < 1.5)) {
                    col = max(col, vec3(0.74, 0.88, 1.00) * 0.72 * cPulse);
                }
            }
        }

        // Tiny Jewel-Like Ringed Pastel Planet tucked serenely in the upper-right sky!
        vec2 plPos = floor(vec2(grid.x * 0.88, grid.y * 0.87));
        vec2 pld = pix - plPos;
        if (length(pld) < 11.0 && cBack < 0.08 && cFront < 0.08) {
            vec2 prd = vec2(pld.x * 0.92 + pld.y * 0.39, -pld.x * 0.39 + pld.y * 0.92);
            float pr = length(pld);
            float ringR = length(vec2(prd.x * 0.48, prd.y * 2.1));
            bool onRing = (ringR > 3.6 && ringR < 5.0);
            if (onRing && prd.y >= 0.0 && pr > 3.6) col = vec3(0.62, 0.58, 0.78);
            if (pr <= 3.6) {
                col = (pld.x < 0.5 && pld.y > -0.5) ? vec3(0.96, 0.84, 0.72) : vec3(0.46, 0.36, 0.58);
            }
            if (onRing && prd.y < 0.0) col = vec3(0.92, 0.82, 0.68);
        }

        // High-altitude distant night airplane cruising lazily near top of sky with blinking wingtip light!
        float apCyc = fract((iTime + 14.0) / 30.0);
        if (apCyc < 0.65 && cFront < 0.08) {
            float app = apCyc / 0.65;
            vec2 apPos = floor(vec2(grid.x * (0.04 + app * 0.92), grid.y * (0.93 - app * 0.04)));
            vec2 apd = pix - apPos;
            if (abs(apd.x) <= 2.0 && abs(apd.y) < 0.6) col = vec3(0.32, 0.38, 0.52);
            if (abs(apd.x) < 0.6 && abs(apd.y) <= 1.2) col = vec3(0.28, 0.34, 0.48);
            float apBlink = step(0.68, fract(iTime * 1.2));
            if (abs(apd.x - 1.5) < 0.6 && abs(apd.y) < 0.6) col = mix(vec3(0.55, 0.14, 0.16), vec3(1.35, 0.32, 0.28), apBlink);
            if (abs(apd.x + 1.5) < 0.6 && abs(apd.y) < 0.6) col = mix(vec3(0.50, 0.58, 0.70), vec3(1.15, 1.18, 1.22), 1.0 - apBlink);
        }

        // Two staggered serene pixel shooting stars high in the starry sky!
        for (int sIdx = 0; sIdx < 2; ++sIdx) {
            float fsi = float(sIdx);
            float per = (sIdx == 0) ? 18.0 : 31.0;
            float scyc = floor((iTime + 6.0 + fsi * 13.0) / per);
            float st = fract((iTime + 6.0 + fsi * 13.0) / per);
            if (st < 0.08 && cFront < 0.08) {
                float sp = st / 0.08;
                vec2 ss = vec2(grid.x * ((sIdx == 0 ? 0.54 : 0.16) + hash11(scyc * 9.3 + fsi * 5.0) * 0.28),
                               grid.y * (0.85 + hash11(scyc * 4.1 + fsi * 7.0) * 0.10));
                vec2 sdir = normalize(vec2(sIdx == 0 ? -1.0 : 1.0, -0.38));
                vec2 sh = floor(ss + sdir * sp * 58.0);
                vec2 sr = pix - sh;
                float sa = dot(sr, -sdir);
                if (sa >= 0.0 && sa < 12.0 && abs(dot(sr, vec2(sdir.y, -sdir.x))) < 0.65) {
                    float env = (1.0 - sa / 12.0) * sin(sp * PI);
                    col = max(col, mix(vec3(0.68, 0.86, 1.0), vec3(1.0, 0.99, 0.94), 1.0 - sa / 12.0) * env);
                }
            }
        }

        // --- 3 COZY WARM PAPER SKY LANTERNS RISING SLOWLY FROM THE DISTANT HARBOR VILLAGE! ---
        for (int sl = 0; sl < 3; ++sl) {
            float fsl = float(sl);
            float lProg = fract(iTime * (0.014 + fsl * 0.003) + fsl * 0.34 + 0.18);
            vec2 lanPos = floor(vec2(grid.x * (0.06 + fsl * 0.055) + sin(iTime * 0.45 + fsl * 2.3) * 4.0 + lProg * 14.0,
                                     seaY + 8.0 + lProg * (grid.y * 0.42)));
            float lanDist = length(pix - lanPos);
            float lanEnv = smoothstep(0.0, 0.12, lProg) * smoothstep(1.0, 0.78, lProg);
            float lanFlick = 0.86 + 0.14 * sin(iTime * 4.5 + fsl * 3.1);
            if (lanDist < 1.1 && cFront < 0.18) {
                col = mix(col, vec3(1.22, 0.78, 0.36) * lanFlick, lanEnv);
            } else if (lanDist < 6.0 && cFront < 0.18) {
                col += vec3(0.95, 0.48, 0.16) * exp(-lanDist / 2.4) * 0.28 * lanEnv * lanFlick;
            }
        }

        // --- DISTANT MISTY HARBOR PENINSULA, VILLAGE LIGHTS & BLINKING HEADLAND BEACON! ---
        if (uv.x < 0.27 && pix.y < seaY + 26.0) {
            float penEnv = smoothstep(0.26, 0.04, uv.x);
            float penH = (6.0 + 11.0 * sin(uv.x * 16.0 + 0.5) * 0.5 + 7.5 * vnoise(vec2(uv.x * 24.0, 3.7))) * penEnv;
            if (pix.y < seaY + penH) {
                bool penRim = pix.y > seaY + penH - 1.2;
                col = penRim ? vec3(0.085, 0.135, 0.265) * (0.65 + 0.35 * moonTransmit)
                             : mix(vec3(0.018, 0.028, 0.068), vec3(0.036, 0.055, 0.125), smoothstep(seaY, seaY + penH, pix.y));
                if (pix.y >= seaY + 1.0 && pix.y <= seaY + 4.0) {
                    float vx = mod(pix.x + 2.0, 11.0);
                    float vid = floor((pix.x + 2.0) / 11.0);
                    if (abs(vx - 4.0) < 0.6 && abs(pix.y - (seaY + 1.5 + floor(hash11(vid * 5.7) * 2.5))) < 0.6 && hash11(vid * 13.3) > 0.32) {
                        float vtw = 0.80 + 0.20 * sin(iTime * (1.8 + hash11(vid) * 2.0) + vid * 7.0);
                        col = vec3(1.12, 0.82, 0.38) * vtw;
                    }
                }
            }
        }
        // Tiny distant blinking harbor beacon standing on the far-left peninsula tip!
        if (abs(pix.x - farBeaconPos.x) < 0.7 && pix.y >= seaY + 2.0 && pix.y <= farBeaconPos.y) {
            col = vec3(0.09, 0.11, 0.18);
        }
        if (length(pix - farBeaconPos) < 1.1) {
            col = mix(vec3(0.35, 0.32, 0.28), vec3(1.38, 1.18, 0.72), farBeaconPulse);
        }
        col += vec3(1.00, 0.82, 0.42) * exp(-length(pix - farBeaconPos) / 5.5) * 0.32 * farBeaconPulse;

        // --- LAYER A: CRISP PIXELATED PUFFY BACKGROUND CLOUDS (behind the moon) ---
        if (cBack > 0.06) {
            vec2 toMoonPx = normalize(moonPos - pix);
            float cBackToward = backCloudDensity(pix + toMoonPx * 3.5, grid, iTime);
            float bRim = clamp((cBack - cBackToward) * 2.8, 0.0, 1.0);
            vec3 bcCol = cBack > 0.55 ? vec3(0.036, 0.056, 0.128)
                       : cBack > 0.24 ? vec3(0.068, 0.104, 0.212)
                                      : vec3(0.115, 0.168, 0.312);
            if (bRim > 0.18) bcCol = mix(bcCol, vec3(0.45, 0.60, 0.86), clamp(bRim * exp(-md / 120.0), 0.0, 0.85));
            if (cBack > 0.14 || stipple2(pix) < cBack * 7.0) col = bcCol;
        }

        // Subtle atmospheric moon corona
        col += vec3(0.28, 0.44, 0.72) * exp(-md / 30.0) * 0.42 * moonTransmit
             + vec3(0.12, 0.22, 0.42) * exp(-md / 78.0) * 0.24 * moonTransmit;

        // --- FULL PIXEL MOON (hand-pixelated lunar craters & limb shading) ---
        if (md <= moonR) {
            vec2 mrel = (pix - moonPos) / moonR;
            float crater = fbm3(mrel * 3.6 + vec2(4.2, 1.8));
            vec3 mCol = crater > 0.56 ? vec3(0.78, 0.83, 0.90)
                      : crater > 0.42 ? vec3(0.95, 0.96, 0.93)
                                      : vec3(1.06, 1.04, 0.94);
            if (md > moonR - 2.4) mCol *= 0.84;
            col = mCol;
        }

        // --- LAYER B: CRISP PIXELATED PUFFY FOREGROUND CLOUDS (DRIFTING IN FRONT OF MOON!) ---
        if (cFront > 0.06) {
            vec2 toMoonPx = normalize(moonPos - pix);
            float cFrontToward = frontCloudDensity(pix + toMoonPx * 3.5, grid, iTime);
            float edgeTowardMoon = clamp((cFront - cFrontToward) * 2.8, 0.0, 1.0);
            float silverLining = clamp(edgeTowardMoon * 0.95 + (1.0 - cFront) * 0.55, 0.0, 1.0) * exp(-md / 95.0);

            vec3 fcDark = vec3(0.024, 0.038, 0.092);
            vec3 fcMid  = vec3(0.058, 0.088, 0.182);
            vec3 fcRim  = vec3(0.18, 0.26, 0.44);
            vec3 fcCol  = cFront > 0.58 ? fcDark : (cFront > 0.26 ? fcMid : fcRim);

            if (md < moonR + 9.0) {
                float throughMoon = smoothstep(moonR + 9.0, moonR * 0.25, md) * (1.0 - cFront * 0.68);
                fcCol = mix(fcCol, vec3(0.76, 0.85, 0.98), throughMoon * 0.68);
            }
            if (silverLining > 0.20) {
                fcCol = mix(fcCol, vec3(0.86, 0.92, 1.00), clamp(silverLining * 0.90, 0.0, 0.88));
            }
            // Dynamic golden rim on clouds facing the lighthouse beam!
            vec2 lvCloud = pix - lampPos;
            float alongC = dot(lvCloud, beamDir);
            float perpC = abs(dot(lvCloud, vec2(-beamDir.y, beamDir.x)));
            float beamHitC = (alongC > 0.0) ? exp(-pow(perpC / (6.0 + alongC * 0.15), 2.0)) * exp(-alongC / 210.0) : 0.0;
            vec2 toLampPx = normalize(lampPos - pix);
            float cFrontTowardLamp = frontCloudDensity(pix + toLampPx * 3.5, grid, iTime);
            float lampRim = clamp((cFront - cFrontTowardLamp) * 3.0, 0.0, 1.0);
            fcCol += vec3(0.95, 0.72, 0.28) * (lampRim * 0.75 + 0.20) * beamHitC * beamIntensity;

            if (cFront > 0.14) {
                float opacity = (md <= moonR + 1.0) ? clamp(0.42 + cFront * 0.54, 0.0, 0.92) : 1.0;
                col = mix(col, fcCol, opacity);
            } else if (stipple2(pix) < (cFront - 0.06) * 12.0) {
                col = mix(col, fcCol, 0.78);
            }
        }

        // --- 10-STEP 2D RAYTRACED MOONBEAM SHAFTS PEEKING AROUND THE PUFFY CLOUDS! ---
        if (md > moonR * 0.95) {
            float occ = 0.0;
            vec2 mStep = (moonPos - pix) / 10.0;
            for (int k = 1; k <= 9; ++k) {
                vec2 sp = pix + mStep * float(k);
                float w = smoothstep(moonR * 0.7, moonR * 1.5, length(sp - moonPos));
                occ += (frontCloudDensity(sp, grid, iTime) * 0.30 + backCloudDensity(sp, grid, iTime) * 0.12) * w;
            }
            float rayVis = exp(-occ * 1.65);
            float distUv = length((uv - moonUv) * vec2(grid.x / grid.y, 1.0));
            float dither = 0.84 + 0.16 * bayer4(pix);
            col += vec3(0.22, 0.38, 0.68) * exp(-distUv * 2.55) * rayVis * dither * 0.42 * (0.65 + 0.35 * moonTransmit);
        }

        // Three silhouetted coastal seabirds gliding slowly across the night sky
        for (int b = 0; b < 3; ++b) {
            float fb = float(b);
            vec2 bPos = floor(vec2(mod(iTime * (4.8 + fb * 1.3) + fb * 95.0 + 35.0, grid.x + 20.0) - 10.0,
                                   grid.y * (0.58 + fb * 0.065) + sin(iTime * 0.8 + fb * 2.7) * 3.0));
            vec2 bd = pix - bPos;
            bool wingUp = mod(floor(iTime * 2.4 + fb * 1.7), 2.0) < 0.5;
            float wy = wingUp ? abs(bd.x) * 0.5 : -abs(bd.x) * 0.35;
            if (abs(bd.x) <= 3.0 && abs(bd.y - floor(wy + 0.5)) < 0.6) {
                col = vec3(0.02, 0.03, 0.07);
            }
        }

        // --- SLEEK, BALANCED 2D RAYTRACED GOLDEN LIGHTHOUSE BEAM! ---
        vec2 lv = pix - lampPos;
        float along = dot(lv, beamDir);
        float perp = abs(dot(lv, vec2(-beamDir.y, beamDir.x)));
        float coneSpread = 2.4 + max(0.0, along) * 0.125;
        if (along > 0.0 && perp < coneSpread * 1.35) {
            float beamOcc = 0.0;
            vec2 bStep = (lampPos - pix) / 8.0;
            for (int k = 1; k <= 7; ++k) {
                vec2 sp = pix + bStep * float(k);
                beamOcc += frontCloudDensity(sp, grid, iTime) * 0.20;
            }
            float beamVis = exp(-beamOcc * 1.25);
            float radialCore = exp(-pow(perp / (coneSpread * 0.48), 2.0));
            float radialOuter = smoothstep(coneSpread * 1.35, 0.0, perp);
            float distFade = exp(-along / 185.0);
            float cloudCatch = 1.0 + max(cFront, cBack) * 0.72;
            float bPower = (radialCore * 0.68 + radialOuter * 0.22) * distFade * beamVis * cloudCatch * beamIntensity;
            float pxGrain = 0.86 + 0.14 * bayer4(pix);
            col += mix(vec3(0.98, 0.70, 0.24), vec3(1.12, 1.02, 0.68), radialCore) * bPower * pxGrain * 0.66;
        }
        float backAlong = dot(lv, -beamDir);
        float backPerp = abs(dot(lv, vec2(-beamDir.y, beamDir.x)));
        float backSpread = 2.2 + max(0.0, backAlong) * 0.11;
        if (backAlong > 0.0 && backPerp < backSpread * 1.2) {
            float bCore = exp(-pow(backPerp / (backSpread * 0.50), 2.0)) * exp(-backAlong / 55.0);
            col += vec3(0.95, 0.74, 0.34) * bCore * 0.22;
        }
    } else {
        // =====================================================================
        // 2) CRISP 16-BIT PIXEL-ART OCEAN WITH HORIZONTAL RIPPLES & GLITTER!
        // =====================================================================
        float depth = (seaY - pix.y) / max(1.0, seaY);
        col = mix(vec3(0.036, 0.076, 0.168), vec3(0.008, 0.018, 0.054), pow(depth, 0.85));

        // Perspective-foreshortened horizontal ocean swells (fine ripples near horizon -> wider swells up close)
        float pz = 1.0 / (depth + 0.11);
        float swell = fbm3(vec2(pix.x * (0.018 + (1.0 - depth) * 0.018) - iTime * 0.035, pz * 1.15 + iTime * 0.14));
        col *= (1.0 - smoothstep(0.46, 0.16, swell) * 0.26);

        // Crisp 1-pixel horizontal broken wave dashes (classic 16-bit pixel-art sea texture!)
        float rowScaleX = mix(0.24, 0.075, depth);
        float rowDrift = (mod(pix.y, 2.0) < 0.5 ? 1.0 : -0.7) * iTime * (0.28 + depth * 0.35);
        float dashNoise = vnoise(vec2(pix.x * rowScaleX + rowDrift, pix.y * 0.92 + sin(pix.x * 0.04 + iTime * 0.3) * 0.6));
        float rowBeat = sin(pix.y * mix(2.2, 0.78, depth) + iTime * 1.05 + swell * 4.5);
        float dashMask = smoothstep(0.62, 0.78, dashNoise) * smoothstep(0.32, 0.82, rowBeat);
        float waveCrest = clamp(dashMask * 0.85 + smoothstep(0.68, 0.90, swell) * 0.22, 0.0, 1.0);
        col += vec3(0.042, 0.084, 0.155) * waveCrest * (0.45 + 0.55 * (1.0 - depth * 0.30));

        // Organic per-scanline horizontal shimmer offset (zero straight vertical lines!)
        float rowShift = (vnoise(vec2(pix.y * 0.48, iTime * 0.55)) - 0.5) * (6.0 + depth * 22.0)
                       + (swell - 0.5) * (5.0 + depth * 14.0);
        float rowWidthVar = 0.62 + 0.76 * vnoise(vec2(pix.y * 0.55 + 7.1, iTime * 0.65));

        // Delicate turquoise-cyan bioluminescent sea-sparkle glints riding foreground wave dashes!
        if (depth > 0.26 && dashMask > 0.45) {
            float bioH = hash12(vec2(floor(pix.x * 0.5 + iTime * 0.3), pix.y));
            if (bioH > 0.978) {
                float bTw = 0.5 + 0.5 * sin(iTime * 2.5 + bioH * 90.0);
                col += vec3(0.18, 0.78, 0.92) * bTw * 0.55 * depth;
            }
        }

        // Subtle rippling starlight reflections twinkling in calm dark ocean troughs!
        float starReflH = hash12(vec2(floor(pix.x + rowShift * 0.2), floor(pix.y * 0.5)));
        if (starReflH > 0.994 && depth > 0.08 && depth < 0.85 && waveCrest < 0.25) {
            float srTw = 0.45 + 0.55 * sin(iTime * 1.4 + starReflH * 120.0);
            col += vec3(0.42, 0.58, 0.85) * srTw * 0.32;
        }

        // Faint warm reflections of distant left harbor village lights + blinking peninsula beacon!
        if (uv.x < 0.19 && depth < 0.20) {
            float vx = mod(pix.x + 2.0 + rowShift * 0.15, 11.0);
            float vid = floor((pix.x + 2.0) / 11.0);
            if (abs(vx - 4.0) < 1.2 && hash11(vid * 13.3) > 0.32) {
                col += vec3(0.85, 0.58, 0.22) * exp(-depth * 14.0) * (0.35 + 0.65 * waveCrest) * 0.40;
            }
        }
        float fbRefl = exp(-pow((pix.x - farBeaconPos.x + rowShift * 0.15) / 2.6, 2.0)) * exp(-depth * 9.5);
        col += vec3(1.00, 0.80, 0.38) * fbRefl * (0.35 + 0.65 * waveCrest) * 0.52 * farBeaconPulse;

        // Warm shimmering reflection of the distant illuminated horizon steamship/ferry!
        float fyRefl = exp(-pow((pix.x - ferryPos.x + rowShift * 0.22) / 9.5, 2.0)) * exp(-depth * 11.0);
        col += vec3(1.00, 0.72, 0.30) * fyRefl * (0.30 + 0.70 * waveCrest) * 0.44;

        // Crisp sparkling horizontal pixel-art moonlight reflection path (organic jagged scanline ribbons!)
        float moonXDist = abs(pix.x - moonPos.x + rowShift * 0.55);
        float colWidth = (7.5 + depth * 19.0) * rowWidthVar;
        float moonEnv = exp(-pow(moonXDist / max(3.5, colWidth), 2.0));
        float silverStroke = smoothstep(0.35, 0.72, dashNoise * 0.65 + (0.5 + 0.5 * rowBeat) * 0.55);
        float silverCore = smoothstep(0.38, 0.78, moonEnv * (0.55 + 0.75 * silverStroke));
        col += vec3(0.24, 0.40, 0.68) * exp(-pow(moonXDist / (15.0 + depth * 32.0), 2.0)) * 0.22 * moonTransmit;
        col += vec3(0.86, 0.94, 1.00) * moonEnv * silverStroke * 0.52 * moonTransmit;
        col += vec3(1.05, 1.06, 1.02) * silverCore * 0.62 * moonTransmit;

        // Sweeping golden spotlight reflection synchronized with the lighthouse beam (crisp horizontal dashes!)
        float sweepTargetX = lampPos.x - (95.0 + 75.0 * cos(sweepPhase)) * (0.45 + depth * 0.85);
        float beamWaterDist = abs(pix.x - sweepTargetX + rowShift * 0.65);
        float spotWidth = (13.0 + depth * 32.0) * (0.75 + 0.50 * rowWidthVar);
        float waterSpot = exp(-pow(beamWaterDist / spotWidth, 2.0)) * smoothstep(0.92, 0.04, depth) * beamIntensity;
        float goldenSparkle = smoothstep(0.28, 0.74, dashNoise * 0.60 + (0.5 + 0.5 * rowBeat) * 0.55);
        col += vec3(0.96, 0.72, 0.26) * waterSpot * (0.14 + 0.72 * goldenSparkle) * 0.56;

        // Vertical reflections: Lighthouse, Cottage, Path Lamps & Pier Harbor Lantern!
        float lhDist = abs(pix.x - lampPos.x + rowShift * 0.35);
        float lhRefl = exp(-pow(lhDist / ((5.5 + depth * 6.5) * rowWidthVar), 2.0)) * exp(-depth * 2.5);
        col += vec3(1.00, 0.72, 0.28) * lhRefl * (0.28 + 0.78 * goldenSparkle) * 0.64;

        float cotDistX = abs(pix.x - cotLightPos.x + rowShift * 0.32);
        float cotRefl = exp(-pow(cotDistX / (7.0 * rowWidthVar), 2.0)) * exp(-depth * 3.8);
        col += vec3(0.98, 0.54, 0.16) * cotRefl * (0.30 + 0.68 * goldenSparkle) * 0.50;

        float pierReflX = abs(pix.x - pierLampPos.x + rowShift * 0.30);
        float pierRefl = exp(-pow(pierReflX / ((4.5 + depth * 5.0) * rowWidthVar), 2.0)) * exp(-depth * 4.4);
        col += vec3(1.05, 0.68, 0.22) * pierRefl * (0.32 + 0.76 * goldenSparkle) * 0.76 * pierFlick;

        // Pulsing crimson navigation beacon reflection dancing on horizontal ripples beneath the buoy!
        if (pix.y < buoyPos.y + 1.0) {
            float bDepth = max(0.0, (buoyPos.y - pix.y) / 28.0);
            float bReflX = abs(pix.x - buoyPos.x + rowShift * 0.24);
            float bRefl = exp(-pow(bReflX / ((2.6 + bDepth * 4.2) * rowWidthVar), 2.0)) * exp(-bDepth * 2.4);
            col += vec3(1.15, 0.16, 0.18) * bRefl * (0.28 + 0.78 * goldenSparkle) * (0.20 + 0.80 * buoyPulse) * 0.86;
        }

        // Occasional graceful pixel dolphin arcing out of the moonlit bay waves (every ~20s)!
        float dCyc = fract((iTime + 13.0) / 20.0);
        if (dCyc < 0.14) {
            float dp = dCyc / 0.14;
            float dolX = grid.x * 0.37 + dp * 22.0;
            float dolY = seaY - 26.0 + sin(dp * PI) * 9.5;
            vec2 dd = pix - vec2(dolX, dolY);
            if (pix.y >= seaY - 26.0) {
                float bodyD = length(vec2(dd.x * 0.45, dd.y + dd.x * dd.x * 0.06));
                bool dorsal = (abs(dd.x - 0.5) < 1.1 && dd.y >= 1.2 && dd.y <= 3.0);
                if (bodyD < 1.8 || dorsal) {
                    col = dd.y > 0.3 ? vec3(0.45, 0.62, 0.84) : vec3(0.08, 0.14, 0.26);
                }
            }
            if (abs(pix.y - (seaY - 25.5)) < 1.2 && abs(pix.x - dolX) < 5.0 && (dp < 0.25 || dp > 0.75)) {
                if (hash12(pix + floor(iTime * 8.0)) > 0.65) col = vec3(0.75, 0.88, 0.98);
            }
        }

        // Graceful Humpback Whale Tail (Fluke) surfacing slowly in mid-left bay with silver moonlight sheen!
        float wCyc = fract((iTime - 1.1) / 28.0);
        if (wCyc < 0.22) {
            float wp = wCyc / 0.22;
            float wRise = sin(wp * PI);
            vec2 wBase = floor(vec2(grid.x * 0.25, seaY - 36.0));
            vec2 wd = pix - vec2(wBase.x, wBase.y - (1.0 - wRise) * 9.0 + 1.0);
            if (pix.y >= wBase.y) {
                // Curved tail stock + wide iconic twin whale flukes!
                bool stock = (wd.y >= 0.0 && wd.y <= 7.0 && abs(wd.x - wd.y * 0.16) <= (2.3 - wd.y * 0.14));
                float fx = abs(wd.x - 1.1);
                float wingY = 6.8 + sin(fx * 0.38) * 1.6 - fx * 0.10;
                bool flukes = (fx <= 7.2 && fx > 0.6 && wd.y >= wingY - 1.8 && wd.y <= wingY + 1.2);
                if (stock || flukes) {
                    bool wRim = (wd.y > wingY + 0.1 || wd.x < -0.4);
                    col = wRim ? vec3(0.42, 0.58, 0.84) * (0.7 + 0.3 * moonTransmit) : vec3(0.04, 0.07, 0.16);
                }
            }
            // Delicate foaming splash & turquoise bioluminescent ring at whale waterline!
            if (abs(pix.y - wBase.y) < 1.1 && abs(pix.x - wBase.x) < 8.5) {
                float spNoise = hash12(vec2(pix.x, floor(iTime * 5.0)));
                if (spNoise > 0.45) col = mix(col, vec3(0.55, 0.82, 0.96), wRise * 0.65);
            }
        }

        // Bobbing Wooden Sea-Barrel drifting peacefully in the right-center foreground bay!
        vec2 brd = pix - barrelPos;
        if (brd.y >= -2.5 && brd.y < -0.8 && abs(brd.x) <= 4.2) col *= 0.48; // water shadow
        if (abs(brd.x) <= 2.8 && brd.y >= -1.0 && brd.y <= 2.4 && length(brd * vec2(0.85, 1.1)) < 2.8) {
            bool hoop = (abs(brd.x) > 0.8 && abs(brd.x) < 1.6);
            col = hoop ? vec3(0.07, 0.08, 0.13) : (brd.y > 0.8 ? vec3(0.24, 0.16, 0.14) : vec3(0.12, 0.08, 0.09));
            if (brd.y > 1.6) col += vec3(0.16, 0.26, 0.44) * moonTransmit;
        }
        if (abs(brd.y + 1.0) < 0.7 && abs(brd.x) <= 4.8 && abs(brd.x) > 2.4) {
            col = mix(col, vec3(0.32, 0.50, 0.72), 0.38); // gentle foam ring around barrel
        }

        // Tiny Bobbing Message-in-a-Bottle floating serenely in the lower-left foreground waves!
        vec2 botPos = floor(vec2(grid.x * 0.13 + sin(iTime * 0.42) * 3.0, seaY - 54.0 + sin(iTime * 1.9 + 0.5) * 0.8));
        vec2 btd = pix - botPos;
        if (abs(btd.x) <= 3.5 && abs(btd.y) <= 2.5) {
            bool bGlass = (btd.x >= -1.5 && btd.x <= 1.2 && abs(btd.y) <= 0.9);
            bool bNeck  = (btd.x > 1.2 && btd.x <= 2.4 && abs(btd.y - 0.5) <= 0.55);
            if (bGlass) col = (btd.y > 0.2) ? vec3(0.64, 0.84, 0.82) : vec3(0.86, 0.76, 0.52); // glass glint + parchment roll!
            if (bNeck)  col = (btd.x > 1.9) ? vec3(0.55, 0.36, 0.20) : vec3(0.52, 0.74, 0.72); // tiny cork!
            if (abs(btd.y + 1.2) < 0.6 && abs(btd.x) <= 3.0) col = mix(col, vec3(0.36, 0.54, 0.76), 0.42);
        }

        // Faint Glowing Bioluminescent Jellyfish pulsing serenely just beneath the foreground waves!
        float jfPulse = 0.5 + 0.5 * sin(iTime * 2.1);
        vec2 jfPos = floor(vec2(grid.x * 0.71 + sin(iTime * 0.35) * 5.0, seaY - 57.0 + sin(iTime * 1.1) * 2.5));
        vec2 jfd = pix - jfPos;
        if (abs(jfd.x) < 7.0 && jfd.y > -7.0 && jfd.y < 5.0) {
            float bellW = 2.6 + jfPulse * 0.6;
            float bellD = length(vec2(jfd.x / bellW, (jfd.y - 0.5) / 1.8));
            if (bellD < 1.0 && jfd.y >= 0.0) {
                col += vec3(0.18, 0.72, 0.94) * (1.0 - bellD * 0.4) * (0.34 + 0.22 * jfPulse);
            }
            // 3 delicate swaying underwater tentacles
            if (jfd.y < 0.0 && jfd.y > -5.5) {
                float sw = sin(iTime * 2.4 + jfd.y * 0.8) * 0.6;
                if (abs(jfd.x - (-1.2 + sw)) < 0.48 || abs(jfd.x - (0.0 - sw * 0.7)) < 0.48 || abs(jfd.x - (1.2 + sw)) < 0.48) {
                    col += vec3(0.32, 0.52, 0.92) * (1.0 + jfd.y / 6.0) * 0.32;
                }
            }
        }
    }

    // --- EASTER EGG: JESUS WALKING SERENELY ACROSS THE MOONLIT WATER! ---
    // Emerges gracefully out of the moonbeam every ~36s, walks across the waves with
    // glowing concentric ripples under his feet, flowing white robe, crimson sash & golden halo!
    float jCyc = fract((iTime + 4.5) / 36.0);
    if (jCyc < 0.44) {
        float jp = jCyc / 0.44;
        float jEnv = smoothstep(0.0, 0.12, jp) * smoothstep(1.0, 0.88, jp);
        vec2 jBase = floor(vec2(grid.x * (0.31 + jp * 0.12), seaY - 30.0));
        float stepBob = step(0.55, abs(sin(iTime * 2.8)));
        vec2 jd = pix - (jBase + vec2(0.0, stepBob));
        vec2 jFoot = pix - jBase;

        // Soft warm golden radiance lighting the dark waves right around his steps!
        float jRad = length(pix - (jBase + vec2(0.0, 7.0)));
        if (jRad < 22.0) {
            col += vec3(0.95, 0.82, 0.44) * exp(-jRad / 8.5) * 0.24 * jEnv;
        }

        // Expanding luminous silver-gold concentric water ripples beneath his feet!
        if (abs(jFoot.y) < 3.5 && abs(jFoot.x) < 12.0) {
            float ripR = length(vec2(jFoot.x, jFoot.y * 3.0));
            for (int rr = 0; rr < 2; ++rr) {
                float rProg = fract(iTime * 0.48 + float(rr) * 0.5);
                float ringRad = 1.5 + rProg * 9.0;
                if (abs(ripR - ringRad) < 0.65) {
                    col = mix(col, vec3(1.12, 1.02, 0.72), (1.0 - rProg) * 0.72 * jEnv);
                }
            }
        }

        // Soft shimmering golden-white reflection on the ripples directly beneath him
        if (jFoot.y < -0.5 && jFoot.y > -12.0 && abs(jFoot.x) < 4.5) {
            float rDepth = -jFoot.y / 12.0;
            float rWob = sin(pix.y * 1.4 - iTime * 1.8) * 0.8;
            if (abs(jFoot.x + rWob) < (2.4 - rDepth * 1.0)) {
                col = mix(col, vec3(0.95, 0.88, 0.66), (1.0 - rDepth) * 0.34 * jEnv);
            }
        }

        // Crisp 16-bit Pixel-Art Sprite (flowing white robe, crimson sash, hair/beard & golden halo)
        if (abs(jd.x) < 6.0 && jd.y >= -1.0 && jd.y <= 15.0) {
            // Glowing golden pixel halo hovering behind/above his head
            float haloD = length(vec2(jd.x, (jd.y - 11.4) * 1.25));
            if (abs(haloD - 2.35) < 0.58 && jd.y >= 10.2) {
                col = mix(col, vec3(1.38, 1.14, 0.52), 0.92 * jEnv);
            }
            // Flowing white robe with gentle sea-breeze hem sway & subtle moonlight shading
            float hemSway = sin(iTime * 2.4 + jd.y * 0.4) * (1.0 - jd.y / 9.0) * 0.45;
            float robeW = mix(2.5, 1.4, clamp(jd.y / 8.5, 0.0, 1.0));
            if (jd.y >= 0.0 && jd.y <= 8.5 && abs(jd.x - hemSway) <= robeW) {
                vec3 rCol = (jd.x < 0.5) ? vec3(0.98, 0.97, 0.94) : vec3(0.76, 0.78, 0.86);
                // Iconic diagonal crimson sash draped from left shoulder across the robe!
                if (jd.y >= 2.2 && jd.y <= 7.8 && abs((jd.y - 4.8) + jd.x * 1.25) < 0.82) {
                    rCol = (jd.x < 0.4) ? vec3(0.84, 0.20, 0.24) : vec3(0.58, 0.12, 0.16);
                }
                col = mix(col, rCol, jEnv);
            }
            // Gentle outstretched walking sleeve & hand on the right
            if (jd.x >= 1.3 && jd.x <= 3.1 && abs(jd.y - 6.0) < 0.75) {
                vec3 armC = jd.x > 2.4 ? vec3(0.92, 0.74, 0.58) : vec3(0.90, 0.90, 0.92);
                col = mix(col, armC, jEnv);
            }
            // Shoulder-length dark brown hair, warm face & beard
            if (jd.y >= 8.2 && jd.y <= 11.4 && abs(jd.x) <= 1.65) {
                vec3 hCol = vec3(0.24, 0.14, 0.10);
                if (jd.y >= 9.3 && jd.y <= 10.9 && abs(jd.x - 0.25) <= 0.95) hCol = vec3(0.92, 0.74, 0.58);
                else if (jd.y >= 8.3 && jd.y < 9.3 && abs(jd.x - 0.25) <= 0.85) hCol = vec3(0.22, 0.13, 0.09);
                col = mix(col, hCol, jEnv);
            }
        }
    }

    // --- DISTANT ILLUMINATED COASTAL STEAMSHIP / FERRY CRUISING THE FAR HORIZON! ---
    vec2 fyd = pix - ferryPos;
    if (abs(fyd.x) < 14.0 && fyd.y >= -2.0 && fyd.y <= 14.0) {
        if (fyd.y >= -1.0 && fyd.y <= 1.2 && abs(fyd.x) <= (9.5 - max(0.0, -fyd.y) * 1.5)) col = vec3(0.03, 0.04, 0.09); // hull
        if (fyd.y > 1.2 && fyd.y <= 3.6 && abs(fyd.x) <= 6.8) {
            col = vec3(0.12, 0.15, 0.24); // white-ish deck cabin in moonlight
            // Row of 4 warm glowing porthole windows!
            if (abs(fyd.y - 2.3) < 0.65 && mod(fyd.x + 6.5, 3.2) < 1.1 && abs(fyd.x) <= 5.5) {
                col = vec3(1.18, 0.88, 0.38);
            }
        }
        // Smokestack + gently trailing pixel steam dots!
        if (abs(fyd.x - 0.5) < 1.1 && fyd.y > 3.6 && fyd.y <= 6.2) col = vec3(0.24, 0.10, 0.14);
        if (fyd.y > 6.2 && fyd.y < 12.0) {
            float fyS = fyd.y - 6.2;
            float fxS = 0.5 + fyS * 0.9 + sin(fyS * 0.8 - iTime * 1.5) * 0.7;
            if (abs(fyd.x - fxS) < 1.0 && hash12(vec2(floor(fyS - iTime * 2.0), 3.1)) > 0.45) {
                col = mix(col, vec3(0.38, 0.46, 0.64), (1.0 - fyS / 6.0) * 0.45);
            }
        }
        if (abs(fyd.x + 8.5) < 0.7 && abs(fyd.y - 1.5) < 0.7) col = vec3(1.10, 0.24, 0.22); // port red nav light
        if (abs(fyd.x - 8.5) < 0.7 && abs(fyd.y - 1.5) < 0.7) col = vec3(0.30, 1.00, 0.52); // starboard green light
    }

    // --- UPGRADED COASTAL SAILBOAT (drawn across horizon so mast, dual sails & pennant never clip!) ---
    vec2 sd = pix - shipPos;
    if (abs(sd.x) < 16.0 && sd.y > -8.0 && sd.y < 16.0) {
        float boatGlowDist = length(sd - vec2(-2.0, 1.5));
        float shipBeamCatch = exp(-abs(shipPos.x - (lampPos.x - 130.0 - 70.0 * cos(sweepPhase))) / 65.0) * 0.45;
        col += vec3(0.95, 0.64, 0.22) * exp(-boatGlowDist / 6.5) * (pix.y < seaY ? 0.36 : 0.16);
        if (sd.y >= -3.0 && sd.y < -1.0 && abs(sd.x) <= 7.0) col *= 0.46; // hull water-contact AO
        if (sd.y >= -1.0 && sd.y <= 1.2 && abs(sd.x) <= (6.2 + sd.y)) {
            col = vec3(0.025, 0.038, 0.090) + vec3(0.40, 0.24, 0.06) * exp(-boatGlowDist / 5.0);
            if (sd.y > 0.6) col += vec3(0.14, 0.18, 0.28) * moonTransmit;
        }
        if (sd.y >= 1.0 && sd.y <= 12.5 && abs(sd.x) < 0.6) col = vec3(0.08, 0.10, 0.18); // full tall mast
        float flagWave = sin(iTime * 4.5 + sd.x * 0.8) * 0.6;
        if (sd.x >= 0.5 && sd.x <= 4.2 && abs(sd.y - (12.0 + flagWave)) < 0.7) col = vec3(0.86, 0.26, 0.28); // pennant
        bool mainSail = (sd.y >= 2.0 && sd.y <= 11.0 && sd.x > 0.6 && sd.x <= (11.6 - sd.y) * 0.74);
        bool jibSail  = (sd.y >= 2.0 && sd.y <= 8.8  && sd.x < -0.6 && sd.x >= -(9.4 - sd.y) * 0.58);
        if (mainSail || jibSail) {
            col = vec3(0.54, 0.66, 0.84) * (0.75 + 0.25 * moonTransmit)
                + vec3(0.32, 0.19, 0.06) * exp(-boatGlowDist / 7.0)
                + vec3(0.55, 0.42, 0.18) * shipBeamCatch;
            if ((mainSail && sd.x < 1.8) || (jibSail && sd.x < -(9.4 - sd.y) * 0.58 + 1.2)) {
                col += vec3(0.24, 0.34, 0.48) * moonTransmit;
            }
        }
        if (abs(sd.x + 2.2) < 0.8 && abs(sd.y - 1.5) < 0.8) col = vec3(1.22, 0.96, 0.44);
        if (abs(sd.x - 5.5) < 0.7 && abs(sd.y - 1.4) < 0.7) col = vec3(0.35, 1.05, 0.58);
    }

    // =========================================================================
    // 3) WOODEN HARBOR PIER, SEATED FISHERMAN, CRATES, LANTERN, ROWBOAT & BUOY!
    // =========================================================================
    if (pix.x >= pierLeftX && pix.x <= pierRightX + 4.0 && pix.y <= pierY + 4.5 && pix.y >= seaY - 9.0) {
        float postMod = mod(pix.x - pierLeftX + 1.0, 10.0);
        bool onPost = (postMod < 2.2 && pix.y <= pierY);
        bool onDeck = (pix.y >= pierY - 1.5 && pix.y <= pierY + 0.5);
        bool onRail = (pix.x > pierLeftX + 6.0 && pix.y >= pierY + 0.5 && pix.y <= pierY + 4.0
                       && (postMod < 1.5 || abs(pix.y - (pierY + 3.0)) < 0.6));
        if (onPost || onDeck || onRail) {
            float pLit = exp(-length(pix - pierLampPos) / 18.0) * pierFlick;
            float postAO = (pix.y < seaY + 1.0) ? 0.42 : (pix.y < pierY - 1.5 ? 0.68 : 1.0);
            vec3 wood = (onDeck && pix.y > pierY - 0.5) ? vec3(0.14, 0.12, 0.18) : vec3(0.08, 0.06, 0.10);
            wood *= postAO;
            wood += vec3(0.95, 0.58, 0.18) * pLit * (onDeck ? 0.85 : 0.55);
            if (onDeck && pix.y > pierY - 0.4) wood += vec3(0.14, 0.22, 0.36) * moonTransmit;
            col = wood;
        }
        if (onPost && abs(pix.y - seaY) < 1.0) col = mix(col, vec3(0.42, 0.56, 0.72), 0.55);
    }

    // Wooden cargo crates stacked beside the pier lamppost + Cozy Pixel Cat watching the fisherman!
    vec2 crPos = vec2(pierLeftX + 12.0, pierY + 0.5);
    if (pix.x >= crPos.x && pix.x <= crPos.x + 5.5 && pix.y >= crPos.y && pix.y <= crPos.y + 4.5) {
        float cLit = exp(-length(pix - pierLampPos) / 14.0) * pierFlick;
        bool topEdge = (pix.y > crPos.y + 3.5);
        col = vec3(0.10, 0.07, 0.09) + vec3(0.75, 0.44, 0.14) * cLit * (topEdge ? 0.95 : 0.52);
    }
    // Adorable tiny silhouetted coastal cat perched on top of the wooden crate (gently curling tail!)
    vec2 catBase = crPos + vec2(2.6, 4.6);
    vec2 ctd = pix - catBase;
    bool catBody = (abs(ctd.x) <= 1.2 && ctd.y >= 0.0 && ctd.y <= 2.2);
    bool catHead = (abs(ctd.x + 0.5) <= 0.9 && ctd.y >= 2.2 && ctd.y <= 3.5);
    bool catEars = (abs(ctd.y - 3.9) < 0.6 && (abs(ctd.x + 1.1) < 0.55 || abs(ctd.x - 0.1) < 0.55));
    float tailCurl = sin(iTime * 2.6 + ctd.y * 0.8) * 0.7;
    bool catTail = (ctd.y >= 0.4 && ctd.y <= 3.0 && abs(ctd.x - (1.8 + tailCurl * 0.5 + ctd.y * 0.25)) < 0.55);
    if (catBody || catHead || catEars || catTail) {
        float catLit = exp(-length(pix - pierLampPos) / 12.0) * pierFlick;
        col = vec3(0.04, 0.04, 0.07) + vec3(0.72, 0.42, 0.12) * catLit * (ctd.x < 0.0 ? 0.92 : 0.28);
    }

    // Colorful hanging fishing floats draped along the pier railing!
    for (int bf = 0; bf < 3; ++bf) {
        vec2 flPos = vec2(pierLeftX + 19.0 + float(bf) * 4.5, pierY + 2.0 + sin(float(bf) * 1.4) * 0.6);
        if (length(pix - flPos) < 0.85) {
            col = (bf == 1) ? vec3(0.28, 0.64, 0.72) : vec3(0.84, 0.34, 0.24);
        }
    }

    // Cozy Wooden Boathouse / Tool Shed tucked at the shore-end of the wooden pier!
    vec2 bhBase = vec2(pierRightX - 7.0, pierY + 0.5);
    vec2 bhd = pix - bhBase;
    if (bhd.x >= 0.0 && bhd.x <= 8.5 && bhd.y >= 0.0 && bhd.y <= 8.0) {
        bool bhRoof = (bhd.y > 4.5 && abs(bhd.x - 4.25) <= (5.2 - (bhd.y - 4.5) * 1.1));
        bool bhWall = (bhd.y <= 4.5 && bhd.x >= 0.5 && bhd.x <= 8.0);
        if (bhRoof) col = (bhd.x < 4.2) ? vec3(0.16, 0.14, 0.24) : vec3(0.08, 0.07, 0.14);
        if (bhWall) {
            float bhAO = (bhd.y > 3.6 || bhd.y < 1.0) ? 0.55 : 1.0;
            col = vec3(0.08, 0.08, 0.14) * bhAO + vec3(0.55, 0.32, 0.10) * exp(-length(pix - boatHouseLight) / 4.5);
            // Warm glowing round porthole window on the boathouse!
            if (length(pix - boatHouseLight) < 1.3) col = vec3(1.25, 0.94, 0.42);
        }
    }

    // Cozy Seated Pixel Fisherman at the left edge of the pier with fishing rod & bobbing red/white float!
    vec2 fPos = vec2(pierLeftX + 1.5, pierY + 0.5);
    vec2 fmd = pix - fPos;
    // Seated torso + dangling boots + cozy fisherman hat
    bool fBody = (abs(fmd.x) <= 1.2 && fmd.y >= 0.0 && fmd.y <= 3.2);
    bool fHead = (abs(fmd.x) <= 1.0 && fmd.y >= 3.2 && fmd.y <= 4.8);
    bool fHat  = (abs(fmd.x) <= 1.8 && abs(fmd.y - 4.8) < 0.7);
    bool fLegs = (fmd.x >= -2.2 && fmd.x <= -0.5 && fmd.y >= -2.2 && fmd.y <= 0.5);
    if (fBody || fHead || fHat || fLegs) {
        float fLit = exp(-length(pix - pierLampPos) / 12.0) * pierFlick;
        col = vec3(0.05, 0.05, 0.09) + vec3(0.65, 0.38, 0.12) * fLit * (fmd.x > 0.0 ? 0.85 : 0.25);
    }
    // Slender angled fishing rod extending out over the water + fine line down to a tiny bobber!
    vec2 rodStart = fPos + vec2(-0.5, 2.2);
    vec2 rodTip   = fPos + vec2(-8.5, 7.2 + sin(iTime * 1.4) * 0.4);
    vec2 bobberPos = vec2(rodTip.x, seaY - 3.5 + sin(iTime * 2.2) * 0.6);
    if (pix.x >= rodTip.x && pix.x <= rodStart.x) {
        float rt = (pix.x - rodTip.x) / max(1.0, rodStart.x - rodTip.x);
        float ry = mix(rodTip.y, rodStart.y, rt);
        if (abs(pix.y - ry) < 0.55) col = vec3(0.24, 0.20, 0.18);
    }
    if (abs(pix.x - rodTip.x) < 0.48 && pix.y >= bobberPos.y && pix.y <= rodTip.y) {
        col = mix(col, vec3(0.55, 0.64, 0.78), 0.35); // fine moonlit fishing line
    }
    if (length(pix - bobberPos) < 0.85) col = vec3(1.10, 0.28, 0.22); // tiny red bobber!

    // Iron Lamppost + Swaying Harbor Lantern + 3 Tiny Moths fluttering around the warm glow!
    vec2 lpBase = vec2(pierLeftX + 4.0, pierY);
    if (abs(pix.x - lpBase.x) < 0.8 && pix.y >= lpBase.y && pix.y <= lpBase.y + 15.0) {
        col = vec3(0.06, 0.07, 0.12) + vec3(0.42, 0.26, 0.08) * exp(-length(pix - pierLampPos) / 7.0);
    }
    if (pix.y >= lpBase.y + 14.2 && pix.y <= lpBase.y + 15.2 && pix.x >= lpBase.x && pix.x <= lpBase.x + 3.2) {
        col = vec3(0.08, 0.09, 0.14);
    }
    if (length(pix - pierLampPos) < 1.6) {
        col = length(pix - pierLampPos) < 0.85 ? vec3(1.42, 1.24, 0.72) * pierFlick : vec3(1.12, 0.74, 0.24) * pierFlick;
    }
    for (int m = 0; m < 3; ++m) {
        float fm = float(m);
        vec2 mPos = floor(pierLampPos + vec2(cos(iTime * (2.6 + fm * 0.7) + fm * 2.1) * (3.2 + fm * 1.1),
                                             sin(iTime * (3.2 + fm * 0.9) + fm * 1.5) * (2.4 + fm * 0.7)));
        if (length(pix - mPos) < 0.65) col = vec3(1.15, 0.96, 0.62);
    }

    // Moored wooden rowboat bobbing beside the pier + curved mooring rope!
    vec2 rd = pix - rowPos;
    if (rd.y >= -2.5 && rd.y < -1.0 && abs(rd.x) <= 6.0) col *= 0.50;
    if (rd.y >= -1.0 && rd.y <= 1.2 && abs(rd.x) <= (4.8 + rd.y * 1.1)) {
        float rLit = exp(-length(pix - pierLampPos) / 22.0) * pierFlick;
        col = vec3(0.07, 0.05, 0.09) + vec3(0.68, 0.40, 0.12) * rLit * (rd.x > 0.0 ? 0.85 : 0.35);
        if (rd.y > 0.6) col += vec3(0.16, 0.24, 0.38) * moonTransmit;
    }
    if (pix.x >= rowPos.x + 4.0 && pix.x <= pierLeftX + 1.0) {
        float rt = (pix.x - (rowPos.x + 4.0)) / max(1.0, (pierLeftX + 1.0) - (rowPos.x + 4.0));
        float ropeY = mix(rowPos.y + 0.8, pierY, rt) - sin(rt * PI) * 2.2;
        if (abs(pix.y - ropeY) < 0.55) col = vec3(0.18, 0.15, 0.16);
    }

    // Floating Navigation Buoy bobbing in the bay with blinking crimson beacon!
    vec2 bd = pix - buoyPos;
    if (bd.y >= -2.0 && bd.y < -0.5 && abs(bd.x) <= 4.5) col *= 0.48;
    if (bd.y >= -0.5 && bd.y <= 2.0 && abs(bd.x) <= (3.6 - bd.y * 0.4)) {
        col = (bd.y > 0.8 ? vec3(0.62, 0.14, 0.18) : vec3(0.42, 0.10, 0.14)) * (bd.x < 0.0 ? 1.15 : 0.68);
        col += vec3(0.85, 0.12, 0.14) * buoyPulse * 0.32;
    }
    if (bd.y > 2.0 && bd.y <= 6.8 && abs(bd.x) <= (1.6 - (bd.y - 2.0) * 0.18)) {
        col = vec3(0.18, 0.16, 0.22) + vec3(0.95, 0.18, 0.18) * buoyPulse * 0.35;
    }
    if (length(pix - buoyLightPos) < 1.3) {
        col = mix(vec3(0.32, 0.06, 0.08), vec3(1.55, 0.32, 0.28), buoyPulse);
    }

    // =========================================================================
    // 4) ROCKY CLIFF, STEPPING-PATH LANTERNS, SEA-SPRAY, SEA-STACK & PINE!
    // =========================================================================
    float dx = pix.x - cliffBase.x;
    float cliffH = 26.0 * exp(-pow((dx - 18.0) / 52.0, 2.0))
                 + 12.0 * exp(-pow((dx - 5.0) / 22.0, 2.0))
                 + vnoise(vec2(pix.x * 0.18, 2.1)) * 7.0;
    float cliffTopY = seaY + cliffH - 6.0;
    // Soft dark cliff shadow & wet rock reflection grounding the headland smoothly into the sea!
    if (dx > -42.0 && cliffTopY > seaY + 1.0 && pix.y < seaY && pix.y >= seaY - 5.0) {
        float wFade = smoothstep(seaY - 5.0, seaY, pix.y);
        col *= mix(1.0, 0.42, wFade);
    }
    if (dx > -42.0 && pix.y < cliffTopY && pix.y >= seaY) {
        float cAO = smoothstep(seaY, seaY + 11.0, pix.y);
        // Subtle horizontal stratified basalt cliff rock ledges
        float strata = 0.85 + 0.30 * sin(pix.y * 0.75 + vnoise(pix * 0.22) * 3.5);
        vec3 rockBase = mix(vec3(0.010, 0.016, 0.034), vec3(0.038, 0.052, 0.098), cAO * strata * 0.78);
        bool moonRim = (pix.y > cliffTopY - 2.0 || (dx < -16.0 && pix.y > cliffTopY - 5.0));
        if (moonRim) rockBase += vec3(0.20, 0.32, 0.54) * moonTransmit;
        float towerShadow = (dx > 5.0 && dx < 26.0 && pix.y < seaY + 21.0) ? 0.62 : 1.0;
        rockBase *= towerShadow;
        // Warm GI pools from cottage, pier lantern AND the 2 cliff stepping-path lanterns!
        rockBase += vec3(0.95, 0.52, 0.14) * exp(-length(pix - cotLightPos) / 10.5) * 0.52;
        rockBase += vec3(0.88, 0.52, 0.14) * exp(-length(pix - pierLampPos) / 15.0) * 0.42 * pierFlick;
        rockBase += vec3(0.92, 0.56, 0.16) * exp(-length(pix - pathLamp1) / 8.0) * 0.50;
        rockBase += vec3(0.92, 0.56, 0.16) * exp(-length(pix - pathLamp2) / 8.0) * 0.50;
        rockBase += vec3(0.75, 0.56, 0.22) * exp(-length(pix - lampPos) / 30.0) * 0.18;
        col = rockBase;
    }
    // Delicate organic 1-pixel lapping surf line right where sea meets the wet cliff rocks (zero blocky squares!)
    if (dx > -43.0 && cliffTopY > seaY + 1.5 && abs(pix.y - seaY) < 0.75) {
        float lap = 0.5 + 0.5 * sin(pix.x * 0.19 - iTime * 1.15 + vnoise(vec2(pix.x * 0.14, 4.7)) * 4.2);
        float surfStrength = smoothstep(0.45, 0.92, lap);
        if (surfStrength > 0.05) {
            vec3 surfCol = vec3(0.36, 0.54, 0.74) * (0.65 + 0.35 * moonTransmit)
                         + vec3(0.28, 0.18, 0.06) * exp(-abs(dx - 12.0) / 18.0)
                         + vec3(0.32, 0.18, 0.06) * exp(-length(pix - pierLampPos) / 16.0);
            col = mix(col, surfCol, surfStrength * 0.68);
        }
    }

    // Animated white pixel sea-spray droplets popping periodically where waves hit the left cliff rocks!
    float sprayCycle = fract(iTime * 0.28 + 0.35);
    if (sprayCycle < 0.35) {
        float sp = sprayCycle / 0.35;
        for (int dr = 0; dr < 5; ++dr) {
            float fdr = float(dr);
            vec2 spPos = floor(vec2(cliffBase.x - 36.0 + (fdr - 2.0) * 2.2 - sp * (3.0 + fdr),
                                    seaY + 1.5 + sin(sp * PI) * (5.5 + hash11(fdr * 7.1) * 4.5)));
            if (length(pix - spPos) < 0.7) {
                col = mix(col, vec3(0.78, 0.88, 0.98) + vec3(0.35, 0.22, 0.08) * exp(-length(pix - pierLampPos) / 20.0), (1.0 - sp) * 0.85);
            }
        }
    }

    // Small Rocky Sea-Stack Islet off the far-right shore + Perched Seabird Silhouette!
    vec2 stackBase = floor(vec2(cliffBase.x + 74.0, seaY));
    vec2 skd = pix - stackBase;
    float stackH = 15.0 * exp(-pow(skd.x / 10.0, 2.0)) + vnoise(vec2(pix.x * 0.3, 8.1)) * 3.0;
    if (abs(skd.x) < 13.0 && stackH > 2.5 && pix.y < seaY && pix.y >= seaY - 3.5) {
        col *= mix(1.0, 0.48, smoothstep(seaY - 3.5, seaY, pix.y));
    }
    if (abs(skd.x) < 15.0 && pix.y >= seaY && pix.y < seaY + stackH - 1.5) {
        bool sRim = (pix.y > seaY + stackH - 3.0 && skd.x < 3.0);
        col = sRim ? vec3(0.18, 0.28, 0.48) * moonTransmit : vec3(0.022, 0.032, 0.068);
    }
    if (abs(skd.x) < 13.0 && stackH > 2.5 && abs(pix.y - seaY) < 0.75) {
        float sLap = smoothstep(0.45, 0.90, 0.5 + 0.5 * sin(pix.x * 0.25 + iTime * 1.1));
        col = mix(col, vec3(0.38, 0.54, 0.74), sLap * 0.55);
    }
    // Tiny perched coastal gull resting peacefully on top of the sea-stack!
    vec2 gullPos = stackBase + vec2(-1.0, 15.2);
    if (abs(pix.x - gullPos.x) <= 1.2 && abs(pix.y - gullPos.y) <= 0.8) col = vec3(0.72, 0.80, 0.92);
    if (abs(pix.x - (gullPos.x - 1.3)) < 0.6 && abs(pix.y - (gullPos.y + 0.9)) < 0.6) col = vec3(0.86, 0.90, 0.96);

    // Two cozy warm bollard lanterns + stone stepping path climbing from pier up to the cottage!
    for (int stp = 0; stp < 5; ++stp) {
        float fst = float(stp) / 4.0;
        vec2 stPos = floor(mix(pathLamp1 + vec2(-4.0, -3.5), pathLamp2 + vec2(4.0, -2.5), fst));
        if (abs(pix.x - stPos.x) <= 1.8 && abs(pix.y - stPos.y) < 0.7) {
            float stLit = exp(-length(pix - pathLamp1) / 8.0) + exp(-length(pix - pathLamp2) / 8.0);
            col = vec3(0.09, 0.10, 0.16) + vec3(0.55, 0.34, 0.10) * clamp(stLit, 0.0, 1.0) * 0.65;
        }
    }
    for (int pl = 0; pl < 2; ++pl) {
        vec2 pL = (pl == 0) ? pathLamp1 : pathLamp2;
        if (abs(pix.x - pL.x) < 0.7 && pix.y >= pL.y - 3.0 && pix.y <= pL.y) col = vec3(0.08, 0.08, 0.12);
        if (length(pix - pL) < 1.1) col = vec3(1.32, 1.02, 0.44);
    }

    // Slender Maritime Flagpole with gently fluttering coastal pennant beside the cottage!
    vec2 fpBase = floor(vec2(cliffBase.x + 22.0, seaY + 21.0));
    if (abs(pix.x - fpBase.x) < 0.55 && pix.y >= fpBase.y && pix.y <= fpBase.y + 13.0) {
        col = vec3(0.24, 0.28, 0.38);
    }
    if (pix.x > fpBase.x && pix.x <= fpBase.x + 5.5) {
        float fwav = sin(iTime * 4.2 - (pix.x - fpBase.x) * 0.7) * 0.65;
        float fyF = fpBase.y + 11.6 + fwav;
        float fHalf = mix(1.3, 0.3, (pix.x - fpBase.x) / 5.5);
        if (abs(pix.y - fyF) < fHalf) {
            col = (pix.x - fpBase.x < 2.5) ? vec3(0.86, 0.88, 0.94) : vec3(0.22, 0.46, 0.82);
        }
    }

    // Wind-Bent Coastal Pine Tree + Smaller Companion Pine & Sea-Grass Tufts on the right cliff!
    vec2 pineBase = floor(vec2(cliffBase.x + 28.0, seaY + 20.0));
    vec2 pd = pix - pineBase;
    if (pd.x >= -10.0 && pd.x <= 14.0 && pd.y >= 0.0 && pd.y <= 24.0) {
        float bend = pd.y * 0.16 + sin(iTime * 1.1 + pd.y * 0.18) * 0.35;
        bool trunk = (abs(pd.x - bend * 0.5) < 1.1 && pd.y < 7.0);
        float tx = pd.x - bend;
        float t1 = (pd.y >= 5.0  && pd.y <= 13.0) ? (8.2 - (pd.y - 5.0) * 0.92 + sin(pd.y * 2.2) * 0.8) : -1.0;
        float t2 = (pd.y >= 10.0 && pd.y <= 18.0) ? (6.6 - (pd.y - 10.0) * 0.82 + sin(pd.y * 2.5) * 0.7) : -1.0;
        float t3 = (pd.y >= 15.0 && pd.y <= 22.5) ? (4.8 - (pd.y - 15.0) * 0.65) : -1.0;
        bool canopy = (abs(tx) <= t1 || abs(tx) <= t2 || abs(tx) <= t3);
        if (trunk) col = vec3(0.05, 0.04, 0.06);
        if (canopy) {
            float treeAO = smoothstep(5.0, 15.0, pd.y);
            vec3 pCol = mix(vec3(0.014, 0.036, 0.058), vec3(0.038, 0.088, 0.118), treeAO);
            if (tx < 0.8) pCol += vec3(0.75, 0.44, 0.12) * exp(-length(pix - cotLightPos) / 17.0) * 0.58;
            float maxT = max(t1, max(t2, t3));
            if (tx < -maxT + 1.4) pCol += vec3(0.22, 0.34, 0.56) * moonTransmit;
            col = pCol;
        }
    }
    // Second smaller companion pine perched lower on the right slope
    vec2 pine2Base = floor(vec2(cliffBase.x + 39.0, seaY + 14.0));
    vec2 pd2 = pix - pine2Base;
    if (pd2.x >= -7.0 && pd2.x <= 9.0 && pd2.y >= 0.0 && pd2.y <= 15.0) {
        float bend2 = pd2.y * 0.14 + sin(iTime * 1.2 + pd2.y * 0.22) * 0.25;
        float tx2 = pd2.x - bend2;
        float s1 = (pd2.y >= 3.0 && pd2.y <= 9.5)  ? (5.2 - (pd2.y - 3.0) * 0.78) : -1.0;
        float s2 = (pd2.y >= 7.0 && pd2.y <= 13.5) ? (3.8 - (pd2.y - 7.0) * 0.62) : -1.0;
        if (abs(pd2.x - bend2 * 0.4) < 0.8 && pd2.y < 4.5) col = vec3(0.04, 0.03, 0.05);
        if (abs(tx2) <= s1 || abs(tx2) <= s2) {
            col = vec3(0.024, 0.058, 0.088);
            if (tx2 < -max(s1, s2) + 1.1) col += vec3(0.18, 0.28, 0.48) * moonTransmit;
        }
    }
    // Gently swaying pixel sea-grass tufts along the cliff ridge
    if (dx >= -28.0 && dx <= 46.0) {
        float grassTop = cliffTopY + (hash11(floor(pix.x + sin(iTime * 1.5 + pix.x * 0.2) * 0.5)) > 0.62 ? 2.2 : 0.0);
        if (pix.y >= cliffTopY - 0.5 && pix.y < grassTop && (dx < -7.0 || dx > 21.0)) {
            col = vec3(0.035, 0.075, 0.105) + vec3(0.14, 0.22, 0.36) * moonTransmit;
        }
    }

    // Rustic wooden cliff fence beside the lighthouse path
    if (dx >= -26.0 && dx <= -8.0) {
        float fy = seaY + cliffH - 6.5;
        if (pix.y >= fy && pix.y <= fy + 4.0) {
            bool fPost = mod(pix.x, 5.0) < 1.2;
            bool fRail = abs(pix.y - (fy + 2.8)) < 0.55;
            if (fPost || fRail) {
                col = vec3(0.09, 0.08, 0.14)
                    + vec3(0.45, 0.26, 0.08) * exp(-length(pix - pierLampPos) / 22.0)
                    + vec3(0.55, 0.32, 0.10) * exp(-length(pix - pathLamp1) / 8.0);
            }
        }
    }

    // =========================================================================
    // 5) 3D-SHADED PIXEL LIGHTHOUSE, ANIMATED FRESNEL LENS & KEEPER'S COTTAGE!
    // =========================================================================
    vec2 ld = pix - vec2(lampPos.x, seaY + 20.0);
    if (ld.y >= 0.0 && ld.y < 34.0) {
        float halfW = mix(6.5, 4.2, ld.y / 34.0);
        if (abs(ld.x) <= halfW) {
            float nx = clamp(ld.x / halfW, -1.0, 1.0);
            float nz = sqrt(max(0.05, 1.0 - nx * nx));
            bool redBand = mod(floor(ld.y / 8.0), 2.0) < 0.5;
            vec3 albedo = redBand ? vec3(0.84, 0.20, 0.22) : vec3(0.94, 0.93, 0.88);

            float baseAO = smoothstep(0.0, 4.5, ld.y);
            float eaveAO = smoothstep(34.0, 29.5, ld.y);
            float towerAO = mix(0.32, 1.0, baseAO * eaveAO);

            float moonDiff = max(0.0, dot(vec2(nx, nz), normalize(vec2(-0.82, 0.58)))) * (0.65 + 0.35 * moonTransmit);
            float silverRim = pow(max(0.0, -nx), 3.0) * 0.55 * moonTransmit;
            float lanternSpill = exp(-(34.0 - ld.y) / 11.0) * 0.38;
            float cottageGI = exp(-length(pix - cotLightPos) / 11.0) * max(0.0, nx * 0.8 + 0.3) * 0.55;

            vec3 lit = albedo * (vec3(0.11, 0.15, 0.28) * towerAO
                               + vec3(0.58, 0.74, 1.02) * moonDiff * 0.72
                               + vec3(1.00, 0.76, 0.30) * lanternSpill
                               + vec3(1.05, 0.56, 0.16) * cottageGI);
            lit += vec3(0.45, 0.62, 0.88) * silverRim * 0.42;
            col = lit;

            if (abs(ld.x) < 1.1 && (abs(ld.y - 12.0) < 1.5 || abs(ld.y - 24.0) < 1.5)) {
                col = vec3(1.22, 0.98, 0.46);
            }
        }
    }
    if (ld.y >= 34.0 && ld.y < 36.0 && abs(ld.x) <= 6.4) {
        col = ld.y >= 35.0 ? vec3(0.42, 0.34, 0.20) : vec3(0.08, 0.10, 0.18);
    }
    // Tiny silhouetted Lighthouse Keeper standing on the left gallery balcony looking out over the sea!
    if (ld.x >= -5.6 && ld.x <= -4.0 && ld.y >= 35.5 && ld.y <= 39.2) {
        bool kHead = (ld.y >= 38.0 && abs(ld.x + 4.8) <= 0.65);
        bool kTorso = (ld.y < 38.0 && abs(ld.x + 4.8) <= 0.75);
        if (kHead || kTorso) {
            col = (ld.x > -4.5) ? vec3(0.48, 0.34, 0.16) : vec3(0.06, 0.07, 0.12); // warm golden backlight on his back!
        }
    }
    if (ld.y >= 36.0 && ld.y < 41.0 && abs(ld.x) <= 4.0) {
        float lensX = -sin(sweepPhase) * 2.2;
        float lensFocus = exp(-abs(ld.x - lensX) * 0.95);
        col = mix(vec3(1.08, 0.78, 0.30), vec3(1.52, 1.44, 1.05), lensFocus);
        if (abs(abs(ld.x) - 3.6) < 0.6) col *= 0.42;
    }
    if (ld.y >= 41.0 && ld.y < 46.0 && abs(ld.x) <= (5.2 - (ld.y - 41.0) * 1.1)) {
        col = ld.x < 0.0 ? vec3(0.62, 0.20, 0.24) : vec3(0.24, 0.08, 0.12);
        if (ld.y < 42.0) col += vec3(0.55, 0.38, 0.12);
    }
    if (ld.y >= 46.0 && ld.y < 49.0 && abs(ld.x) < 0.6) col = vec3(0.76, 0.84, 0.92);
    // Tiny blinking red warning beacon right on the tip of the lighthouse spire!
    if (length(pix - spireTipPos) < 0.9) {
        col = mix(vec3(0.35, 0.08, 0.10), vec3(1.45, 0.26, 0.22), spireBlink);
    }

    // Keeper's Cottage with warm doorway, 2 hearth windows, pitched roof & curling chimney smoke!
    if (ld.x >= 7.0 && ld.x <= 20.0 && ld.y >= 0.0 && ld.y <= 9.0) {
        bool roof = ld.y > 5.0;
        if (roof) {
            float tShad = ld.x < 12.0 ? 0.68 : 1.0;
            col = (ld.y > 7.5 ? vec3(0.24, 0.22, 0.34) : vec3(0.12, 0.09, 0.16)) * tShad;
        } else {
            float wallAO = (ld.y > 4.2 || ld.y < 1.2) ? 0.48 : 1.0;
            float wDist = min(length(ld - vec2(11.0, 3.0)), length(ld - vec2(17.0, 3.0)));
            col = vec3(0.09, 0.11, 0.19) * wallAO + vec3(0.78, 0.42, 0.12) * exp(-wDist / 3.8) * 0.55;
            // Warm glowing cottage door + arched lintel in center
            if (ld.y >= 0.0 && ld.y <= 3.6 && abs(ld.x - 14.0) <= 1.1) {
                col = ld.y > 2.2 ? vec3(1.15, 0.78, 0.32) : vec3(0.36, 0.20, 0.12);
            }
            // Two glowing hearth windows flanking the doorway
            if (ld.y >= 2.0 && ld.y <= 4.0 && (abs(ld.x - 10.5) < 1.2 || abs(ld.x - 17.5) < 1.2)) {
                col = vec3(1.28, 0.98, 0.42);
            }
        }
    }
    // Brick Chimney + Curling Animated Pixel Smoke + Tiny Roof Weathervane!
    if (abs(ld.x - 10.0) < 0.6 && ld.y >= 9.0 && ld.y <= 12.2) col = vec3(0.32, 0.38, 0.52);
    float wvDir = 1.6 * cos(iTime * 0.6);
    if (abs(ld.y - 11.8) < 0.55 && ld.x >= min(10.0, 10.0 + wvDir) - 0.8 && ld.x <= max(10.0, 10.0 + wvDir) + 0.8) {
        col = vec3(0.55, 0.62, 0.78);
    }
    if (ld.x >= 16.5 && ld.x <= 18.8 && ld.y >= 8.0 && ld.y <= 12.5) {
        col = vec3(0.18, 0.12, 0.18);
    }
    if (ld.y > 12.5 && ld.y < 30.0) {
        float sy = ld.y - 12.5;
        float sx = 17.6 + sin(sy * 0.38 - iTime * 0.8) * 1.8 + sy * 0.22;
        if (abs(ld.x - sx) < (1.0 + sy * 0.07) && hash12(vec2(floor(sy - iTime * 2.2), 7.3)) > 0.36) {
            float sFade = (1.0 - sy / 17.5) * 0.48;
            col = mix(col, vec3(0.46, 0.54, 0.72), sFade);
        }
    }

    // =========================================================================
    // 6) BALANCED POST-GEOMETRY VOLUMETRIC HALOS FOR EVERY COASTAL LIGHT!
    // =========================================================================
    vec2 lDelta = pix - lampPos;
    float lDist = length(lDelta);
    col += vec3(1.05, 0.84, 0.38) * exp(-lDist / 7.5) * 0.48;
    col += vec3(0.85, 0.54, 0.18) * exp(-lDist / 20.0) * 0.22;
    float flareH = exp(-abs(lDelta.y) / 1.1) * exp(-abs(lDelta.x) / 22.0) * beamIntensity;
    col += vec3(1.05, 0.92, 0.58) * flareH * 0.35;

    // Blinking spire tip crimson halo
    col += vec3(1.10, 0.20, 0.18) * exp(-length(pix - spireTipPos) / 3.8) * 0.32 * spireBlink;

    // Warm keeper's cottage window aura
    col += vec3(0.95, 0.52, 0.14) * exp(-length(pix - cotLightPos) / 9.5) * 0.20;

    // Warm glowing stepping-path bollard lantern halos
    col += vec3(1.00, 0.64, 0.20) * exp(-length(pix - pathLamp1) / 5.0) * 0.28;
    col += vec3(1.00, 0.64, 0.20) * exp(-length(pix - pathLamp2) / 5.0) * 0.28;

    // Warm glowing boathouse porthole & harbor pier lantern halos
    col += vec3(0.95, 0.56, 0.16) * exp(-length(pix - boatHouseLight) / 6.5) * 0.24;
    col += vec3(1.05, 0.68, 0.22) * exp(-length(pix - pierLampPos) / 7.5) * 0.42 * pierFlick;
    col += vec3(0.85, 0.46, 0.12) * exp(-length(pix - pierLampPos) / 18.0) * 0.14 * pierFlick;

    // Blinking crimson floating buoy halo
    col += vec3(1.15, 0.18, 0.20) * exp(-length(pix - buoyLightPos) / 5.5) * 0.52 * buoyPulse;

    // Subtle dark foreground coastal rocks framing the far bottom-right corner with 1px moonlight rim!
    if (uv.x > 0.87 && pix.y < 14.0) {
        float fgH = (uv.x - 0.87) * 82.0 + vnoise(vec2(pix.x * 0.24, 5.5)) * 4.5;
        if (pix.y < fgH) {
            bool fgRim = (pix.y > fgH - 1.4);
            col = fgRim ? vec3(0.11, 0.18, 0.32) * (0.65 + 0.35 * moonTransmit) : vec3(0.008, 0.012, 0.028);
        } else if (pix.y < fgH + 1.0 && sin(pix.x * 0.35 - iTime * 1.3) > 0.35) {
            col = mix(col, vec3(0.28, 0.44, 0.64), 0.42);
        }
    }

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
