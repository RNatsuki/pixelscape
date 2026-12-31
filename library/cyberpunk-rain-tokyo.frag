// Lluvia Cyberpunk / Tokio Nocturno — Pixel Art Lo-Fi Rainy Skyline
// Layered neon skyscrapers with glowing pixel windows, flickering cyan/magenta/amber signs,
// distant glowing moon/haze, wet street reflection at bottom, and calm diagonal pixel rain.

const float PI = 3.14159265359;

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
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}
vec3 quantize(vec3 c, vec2 pix) {
    float b = (bayer4(pix) - 0.5) / 14.0;
    return floor(clamp(c + b, 0.0, 1.0) * 14.0 + 0.5) / 14.0;
}

vec3 neonColor(float id) {
    float r = hash11(id * 17.3);
    if (r < 0.34) return vec3(0.12, 0.92, 1.00); // electric cyan
    if (r < 0.68) return vec3(1.00, 0.22, 0.68); // hot Tokyo magenta
    if (r < 0.86) return vec3(1.00, 0.72, 0.20); // warm amber
    return vec3(0.58, 0.36, 1.00);               // neon violet
}

// Render one procedural pixel-art skyline layer with lit windows, rooftop antennas & neon signs!
bool drawSkylineLayer(vec2 pix, float baseY, float colW, float minH, float maxH, float seed,
                      vec3 wallCol, vec3 trimCol, float time, inout vec3 col) {
    float bx = floor(pix.x / colW);
    float lx = pix.x - bx * colW;
    float h = floor(minH + hash11(bx + seed) * (maxH - minH));
    float topY = baseY + h;

    // Rooftop antenna + blinking red beacon!
    float antX = floor(colW * 0.5);
    if (hash11(bx * 3.1 + seed) > 0.62 && pix.y >= topY && pix.y < topY + 14.0) {
        if (abs(lx - antX) < 0.6) {
            col = trimCol;
            if (pix.y >= topY + 12.0) {
                float blink = step(0.45, fract(time * 0.45 + hash11(bx + seed)));
                col = mix(vec3(0.35, 0.05, 0.08), vec3(1.0, 0.16, 0.24), blink);
            }
            return true;
        }
    }

    if (pix.y >= topY) return false;

    // Building body with crevice Ambient Occlusion near base & alley seams + neon rim bounce!
    float baseAO = smoothstep(baseY, baseY + 18.0, pix.y);
    float edgeDist = min(lx, colW - 1.0 - lx);
    float alleyAO = smoothstep(0.0, 3.0, edgeDist);
    vec3 bNeon = neonColor(bx + seed);
    col = wallCol * (0.48 + 0.52 * baseAO * (0.72 + 0.28 * alleyAO));
    if (lx < 1.0 || pix.y >= topY - 1.0) col = mix(trimCol, bNeon, 0.24);
    // Colored GI spill on the building facade around its neon sign!
    if (hash11(bx * 7.7 + seed) > 0.58) {
        float sy0 = topY - 10.0 - floor(hash11(bx * 2.3 + seed) * 18.0);
        float sDist = length(vec2(lx - colW * 0.5, pix.y - (sy0 + 3.0)));
        col += bNeon * exp(-sDist / 11.0) * 0.34;
    }

    // Crisp pixel window grid (2x2 windows spaced by 4px)
    if (lx >= 2.0 && lx < colW - 2.0 && pix.y > baseY + 3.0 && pix.y < topY - 3.0) {
        float wx = mod(lx - 2.0, 4.0);
        float wy = mod(pix.y - baseY, 5.0);
        if (wx < 2.0 && wy < 2.0) {
            vec2 wid = vec2(floor((lx - 2.0) / 4.0) + bx * 19.0, floor((pix.y - baseY) / 5.0) + seed * 7.0);
            float wh = hash12(wid);
            if (wh > 0.56) {
                vec3 wc = wh > 0.88 ? vec3(0.45, 0.94, 1.00)
                        : wh > 0.78 ? vec3(1.00, 0.45, 0.82)
                                    : vec3(1.00, 0.84, 0.48);
                col = wc * (0.65 + 0.35 * hash12(wid + 4.3));
            }
        }
    }

    // Glowing vertical/horizontal neon billboard sign on select buildings!
    if (hash11(bx * 7.7 + seed) > 0.58) {
        float sy = topY - 10.0 - floor(hash11(bx * 2.3 + seed) * 18.0);
        float sw = max(6.0, colW - 6.0);
        if (lx >= 3.0 && lx < 3.0 + sw && pix.y >= sy && pix.y < sy + 6.0) {
            vec3 nc = neonColor(bx + seed);
            float flick = hash11(bx + seed) > 0.82
                ? (step(0.08, fract(time * 1.3 + bx)) * 0.85 + 0.15)
                : 1.0;
            bool border = (lx < 4.0 || lx >= 2.0 + sw || pix.y < sy + 1.0 || pix.y >= sy + 5.0);
            // Animated scrolling pixel marquee dots inside each neon sign!
            float scroll = floor(time * 2.5 + bx * 3.0);
            bool glyph = (mod(lx + scroll, 3.0) < 1.5 && pix.y >= sy + 2.0 && pix.y < sy + 4.0);
            col = border ? nc * flick : (glyph ? mix(nc, vec3(1.0), 0.55) * flick : vec3(0.07, 0.05, 0.14));
        }
    }
    return true;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 250.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;

    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    float roadY = floor(grid.y * 0.19);

    // 1) Smoggy magenta-indigo cyberpunk night sky + hazy glow behind skyline
    vec3 skyTop = vec3(0.032, 0.024, 0.095);
    vec3 skyMid = vec3(0.115, 0.055, 0.220);
    vec3 skyLow = vec3(0.320, 0.105, 0.340);
    float gy = clamp((pix.y - roadY) / max(1.0, grid.y - roadY), 0.0, 1.0);
    vec3 col = mix(skyLow, mix(skyMid, skyTop, smoothstep(0.25, 1.0, gy)), smoothstep(0.0, 0.58, gy));

    // Distant hazy cyan/pink spotlight beams sweeping gently behind skyscrapers
    float beam1 = exp(-pow((uv.x - 0.32 - sin(iTime * 0.18) * 0.14 - (uv.y - 0.2) * 0.45) * 14.0, 2.0)) * (1.0 - gy) * 0.35;
    float beam2 = exp(-pow((uv.x - 0.72 + sin(iTime * 0.14) * 0.12 + (uv.y - 0.2) * 0.38) * 14.0, 2.0)) * (1.0 - gy) * 0.32;
    col += vec3(0.14, 0.78, 1.0) * beam1 + vec3(1.0, 0.26, 0.72) * beam2;
    col = quantize(col, pix);

    if (pix.y >= roadY) {
        // 3 Parallax skyscraper layers (far -> mid -> near)
        vec2 pFar  = vec2(pix.x + floor(mouse.x * 2.0), pix.y);
        vec2 pMid  = vec2(pix.x + floor(mouse.x * 4.5), pix.y);
        vec2 pNear = vec2(pix.x + floor(mouse.x * 8.0), pix.y);

        drawSkylineLayer(pFar,  roadY, 16.0, 62.0, 138.0, 11.0, vec3(0.075, 0.055, 0.165), vec3(0.14, 0.10, 0.28), iTime, col);

        // Animated flying cyberpunk spinner cars cruising smoothly between far & mid skyscrapers!
        for (int fc = 0; fc < 4; ++fc) {
            float fcf = float(fc);
            float dir = mod(fcf, 2.0) < 0.5 ? 1.0 : -1.0;
            float spd = 14.0 + fcf * 5.0;
            float cx = mod(dir * iTime * spd + hash11(fcf * 13.7) * grid.x, grid.x);
            float cy = floor(roadY + 76.0 + fcf * 18.0 + sin(iTime * 0.6 + fcf * 2.0) * 2.0);
            if (abs(pix.y - cy) < 0.7) {
                float dx = (pix.x - cx) * dir;
                if (dx >= -1.0 && dx <= 1.5) col = vec3(0.95, 0.98, 1.0); // bright body/headlight
                else if (dx > 1.5 && dx < 6.0) col = mix(col, vec3(0.20, 0.92, 1.0), (1.0 - dx / 6.0) * 0.75); // cyan beam
                else if (dx < -1.0 && dx > -9.0) col = mix(col, vec3(1.0, 0.18, 0.36), (1.0 + dx / 9.0) * 0.85); // crimson tail trail
            }
        }

        drawSkylineLayer(pMid,  roadY, 22.0, 38.0, 108.0, 37.0, vec3(0.048, 0.038, 0.112), vec3(0.11, 0.09, 0.22), iTime, col);
        drawSkylineLayer(pNear, roadY, 30.0, 20.0,  72.0, 73.0, vec3(0.025, 0.022, 0.068), vec3(0.08, 0.08, 0.17), iTime, col);

        // Elevated neon maglev rail + sleek glowing pixel train with ray-cast cyan headlight cone!
        float railY = roadY + 7.0;
        if (abs(pix.y - railY) < 0.6) col = vec3(0.08, 0.09, 0.16);
        if (pix.y < railY && pix.y >= roadY && mod(pix.x, 32.0) < 2.0) col = vec3(0.06, 0.06, 0.12);
        float trainX = mod(iTime * 36.0, grid.x + 80.0) - 40.0;
        // Volumetric cyan headlight cone projecting ahead of the maglev!
        float hlDx = pix.x - trainX;
        float hlDy = abs(pix.y - (railY + 2.0));
        if (hlDx > 0.0 && hlDx < 34.0 && hlDy < (1.2 + hlDx * 0.14)) {
            float cone = (1.0 - hlDx / 34.0) * (1.0 - hlDy / (1.2 + hlDx * 0.14));
            col += vec3(0.22, 0.88, 1.0) * cone * 0.55;
        }
        if (pix.y >= railY + 1.0 && pix.y <= railY + 3.0 && pix.x >= trainX - 28.0 && pix.x <= trainX) {
            bool win = (pix.y == railY + 2.0 && mod(floor(pix.x - trainX), 4.0) < 2.0);
            col = (pix.x > trainX - 2.0) ? vec3(0.65, 0.98, 1.0) : (win ? vec3(1.0, 0.88, 0.55) : vec3(0.14, 0.16, 0.26));
        }
        // Subtle ambient neon haze bloom near bayfront seam
        float bayGlow = exp(-(pix.y - roadY) / 14.0);
        col += neonColor(floor(pix.x / 22.0) + 37.0) * bayGlow * 0.10;
    } else {
        // Wet rain-slicked Tokyo bay / asphalt mirror reflecting colorful neon streaks!
        float depth = (roadY - pix.y) / max(1.0, roadY);
        float rx = pix.x + floor(sin(pix.y * 0.9 + iTime * 2.0) * 2.0);
        float bx = floor(rx / 22.0);
        vec3 nc = neonColor(bx + 37.0);
        col = mix(vec3(0.032, 0.028, 0.075), vec3(0.015, 0.014, 0.042), depth);
        // Shimmering vertical neon puddles
        float streak = step(0.42, hash12(vec2(floor(rx / 2.0), floor(pix.y * 0.5 - iTime * 1.2))));
        float band = exp(-pow(fract(rx / 22.0) - 0.5, 2.0) * 18.0);
        col += nc * band * streak * (0.55 - depth * 0.30);
        // Subtle puddle ripple rings from raindrops
        float drop = hash12(vec2(floor(pix.x / 18.0), floor(pix.y / 8.0) + floor(iTime * 1.8)));
        if (drop > 0.94 && mod(pix.y, 2.0) < 1.0) col += vec3(0.22, 0.35, 0.55);
        col = quantize(col, pix);
    }

    // Diagonal Lo-Fi pixel rain (2 gentle layers, calm & readable)
    for (int rl = 0; rl < 2; ++rl) {
        float fl = float(rl);
        vec2 rp = pix + vec2(pix.y * 0.22 + iTime * (14.0 + fl * 9.0) * 0.22, iTime * (32.0 + fl * 18.0));
        vec2 cell = floor(rp / vec2(12.0 - fl * 3.0, 26.0 - fl * 6.0));
        vec2 loc = mod(rp, vec2(12.0 - fl * 3.0, 26.0 - fl * 6.0));
        float rh = hash12(cell + fl * 47.3);
        if (rh > 0.72) {
            float rx = floor(hash12(cell + 9.1) * (10.0 - fl * 3.0));
            float len = 5.0 + fl * 3.0;
            if (abs(loc.x - rx) < 0.55 && loc.y < len) {
                // Raindrops catch colored neon GI bounce as they fall near city lights!
                vec3 rainCol = mix(vec3(0.58, 0.84, 1.0), neonColor(floor(pix.x / 22.0) + 37.0), smoothstep(grid.y * 0.65, roadY, pix.y) * 0.55);
                col = mix(col, rainCol, (0.32 + fl * 0.16) * (1.0 - loc.y / len));
            }
        }
    }

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
