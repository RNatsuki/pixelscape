// Arrecife Submarino y Ruinas de Atlántida — Sunlit 16-bit Underwater Diorama
// Shimmering ocean surface with volumetric golden-cyan caustic sunbeams piercing down,
// sunken marble temple columns & glowing cyan runes of Atlantis, swaying kelp & colorful corals,
// schooling pixel fish, sea turtle, rising bubble streams & a majestic gliding manta ray!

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
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    float mx = mouse.x;

    // 1) Rich Turquoise-to-Abyssal-Sapphire Underwater Gradient + Volumetric Sunbeams!
    vec3 cTop = vec3(0.14, 0.68, 0.78);
    vec3 cMid = vec3(0.04, 0.28, 0.48);
    vec3 cBot = vec3(0.012, 0.075, 0.185);
    vec3 col = mix(cBot, cMid, smoothstep(0.0, 0.56, uv.y));
    col = mix(col, cTop, smoothstep(0.50, 0.99, uv.y));
    float sb = (bayer4(pix) - 0.5) / 22.0;
    col = floor(clamp(col + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

    // Rippling sunlit water surface band at very top
    float surfY = grid.y * (0.94 + sin(pix.x * 0.08 + iTime * 1.4) * 0.012);
    if (pix.y > surfY) col = vec3(0.62, 0.98, 1.05);

    // Volumetric shimmering caustic sunbeams piercing down from the ocean surface!
    for (int r = 0; r < 5; ++r) {
        float fr = float(r);
        float rx = grid.x * (0.14 + fr * 0.18) + (grid.y - pix.y) * 0.22 + sin(iTime * 0.6 + fr * 1.9) * 5.0;
        float rw = 12.0 + (grid.y - pix.y) * 0.09;
        float rMask = exp(-pow((pix.x - rx) / rw, 2.0)) * smoothstep(0.12, 0.96, uv.y);
        col += vec3(0.22, 0.68, 0.74) * rMask * (0.18 + 0.08 * sin(iTime * 1.2 + fr * 2.3));
    }

    // Distant sunken Atlantis dome silhouette fading into deep teal fog
    float farBase = grid.y * 0.26;
    vec2 domC = vec2(grid.x * 0.50 + mx * 1.5, farBase + 22.0);
    if (length((pix - domC) * vec2(0.75, 1.0)) < 26.0 && pix.y > farBase) {
        col = mix(col, vec3(0.032, 0.185, 0.305), 0.72);
    }
    if (abs(pix.x - domC.x) < 2.5 && pix.y > domC.y + 18.0 && pix.y < domC.y + 34.0) col = vec3(0.04, 0.22, 0.36);

    // Sandy ocean floor with shimmering animated light caustics!
    float sandY = grid.y * (0.16 + sin(uv.x * 5.2 + 0.8) * 0.03 + sin(uv.x * 11.0) * 0.012);
    if (pix.y < sandY) {
        float caust = pow(max(0.0, sin(pix.x * 0.22 + iTime * 1.4 + vnoise(pix * 0.08) * 4.0) * cos(pix.y * 0.35 - iTime * 0.9)), 2.0);
        col = mix(vec3(0.055, 0.145, 0.225), vec3(0.14, 0.36, 0.44), smoothstep(0.0, sandY, pix.y));
        col += vec3(0.22, 0.62, 0.66) * caust * 0.38;
    }

    // 2) Sunken Marble Columns & Glowing Rune Pedestal of Atlantis!
    float colXs[4] = float[4](0.32, 0.44, 0.58, 0.68);
    float colHs[4] = float[4](54.0, 68.0, 44.0, 62.0);
    for (int i = 0; i < 4; ++i) {
        float cx = floor(grid.x * colXs[i] + mx * 3.0);
        float cBase = floor(grid.y * (0.16 + sin(colXs[i] * 5.2 + 0.8) * 0.03));
        float ch = colHs[i];
        if (abs(pix.x - cx) <= 4.5 && pix.y >= cBase && pix.y <= cBase + ch) {
            bool flute = (mod(pix.x - cx + 4.0, 2.5) < 0.8);
            vec3 stone = (pix.x < cx) ? vec3(0.28, 0.52, 0.58) : vec3(0.10, 0.24, 0.32);
            if (flute) stone *= 0.86;
            // Glowing Atlantean rune carvings pulsing softly cyan!
            if (abs(pix.x - cx) < 1.2 && mod(pix.y - cBase, 9.0) < 3.0 && pix.y < cBase + ch - 8.0) {
                stone = mix(stone, vec3(0.44, 1.18, 1.26), 0.55 + 0.35 * sin(iTime * 2.0 + float(i)));
            }
            col = stone;
        }
        // Broken column capital ledge
        if (i != 2 && abs(pix.x - cx) <= 6.2 && pix.y >= cBase + ch && pix.y <= cBase + ch + 3.2) {
            col = vec3(0.32, 0.56, 0.62);
        }
    }
    // Marble architrave beam + glowing floating Atlantean Energy Orb between columns 0-1!
    float beamY = floor(grid.y * 0.16 + 70.0);
    if (pix.x >= grid.x * 0.30 + mx * 3.0 && pix.x <= grid.x * 0.46 + mx * 3.0 && pix.y >= beamY && pix.y <= beamY + 5.0) {
        col = (pix.y > beamY + 3.2) ? vec3(0.36, 0.66, 0.72) : vec3(0.16, 0.34, 0.42);
    }
    vec2 orbPos = floor(vec2(grid.x * 0.38 + mx * 3.0, beamY - 22.0 + sin(iTime * 1.7) * 2.2));
    float orbD = length(pix - orbPos);
    float orbPulse = 0.85 + 0.15 * sin(iTime * 2.6);
    col += vec3(0.22, 0.96, 1.12) * exp(-orbD / 14.0) * 0.42 * orbPulse;
    if (orbD < 3.6) col = mix(vec3(0.32, 1.12, 1.24), vec3(1.22, 1.32, 1.34), smoothstep(3.6, 0.8, orbD));

    // Tiny swimming pixel Sea Turtle gliding gracefully in upper-right water!
    vec2 tPos = floor(vec2(grid.x * 0.86 - mod(iTime * 4.2 + 20.0, grid.x * 0.95), grid.y * 0.56 + sin(iTime * 0.9) * 3.5));
    vec2 td = pix - tPos;
    if (abs(td.x) < 10.0 && abs(td.y) < 6.0) {
        bool shell = (length(vec2(td.x * 0.72, (td.y - 0.5) * 1.2)) < 3.6 && td.y >= -0.5);
        bool headT = (length(td - vec2(-4.8, 0.2)) < 1.5);
        float flip = sin(iTime * 2.8) * 1.1;
        bool fFlip = (abs(td.x + 1.8) < 1.4 && abs(td.y - (-2.0 + flip)) < 1.0);
        bool bFlip = (abs(td.x - 2.8) < 1.2 && abs(td.y + 1.2) < 0.9);
        if (shell) col = (td.y > 1.2) ? vec3(0.24, 0.56, 0.44) : vec3(0.10, 0.30, 0.28);
        else if (headT || fFlip || bFlip) col = vec3(0.28, 0.62, 0.48);
    }

    // Scattered sunken rubble blocks & ancient stone steps along the seabed
    for (int rb = 0; rb < 5; ++rb) {
        float rx = grid.x * (0.35 + float(rb) * 0.085) + mx * 3.0;
        float ry = grid.y * (0.16 + sin((0.35 + float(rb) * 0.085) * 5.2 + 0.8) * 0.03);
        if (abs(pix.x - rx) < (3.0 + mod(float(rb), 2.0) * 1.5) && pix.y >= ry - 1.0 && pix.y <= ry + 2.8) {
            col = (pix.y > ry + 1.6) ? vec3(0.28, 0.50, 0.56) : vec3(0.12, 0.26, 0.34);
        }
    }

    // 3) Swaying Kelp Forests & Vibrant Foreground Coral Reef!
    for (int k = 0; k < 6; ++k) {
        float fk = float(k);
        float kxBase = (k < 3) ? (grid.x * (0.06 + fk * 0.065)) : (grid.x * (0.76 + (fk - 3.0) * 0.065));
        float kh = 48.0 + hash11(fk * 5.7) * 34.0;
        if (pix.y >= sandY - 4.0 && pix.y < sandY + kh) {
            float ky = pix.y - sandY;
            float sway = sin(iTime * 1.4 + fk * 1.8 + ky * 0.10) * (1.5 + ky * 0.08);
            if (abs(pix.x - (kxBase + sway)) < 1.3) col = (ky > kh * 0.6) ? vec3(0.14, 0.48, 0.36) : vec3(0.06, 0.24, 0.22);
        }
    }
    // Colorful pixel corals along left & right reef mounds
    vec2 corPos[4] = vec2[4](
        vec2(grid.x * 0.14, sandY),
        vec2(grid.x * 0.23, sandY),
        vec2(grid.x * 0.79, sandY),
        vec2(grid.x * 0.88, sandY)
    );
    vec3 corCols[4] = vec3[4](
        vec3(0.95, 0.38, 0.46),
        vec3(1.02, 0.64, 0.28),
        vec3(0.76, 0.36, 0.88),
        vec3(0.98, 0.46, 0.56)
    );
    for (int c = 0; c < 4; ++c) {
        vec2 cd = pix - corPos[c];
        if (cd.y >= 0.0 && cd.y <= 14.0 && abs(cd.x) <= 8.0) {
            float branch = sin(cd.x * 0.9 + float(c)) * 3.0 + 9.0;
            if (cd.y < branch && (abs(cd.x) < 1.5 || abs(abs(cd.x) - 4.0) < 1.4)) col = corCols[c];
        }
    }

    // 4) Majestic Gliding Manta Ray (Easter Egg Silhouette!) & School of Tropical Fish!
    vec2 mPos = floor(vec2(mod(iTime * 5.2 + grid.x * 0.35, grid.x + 60.0) - 30.0, grid.y * 0.64 + sin(iTime * 0.8) * 5.0));
    vec2 md = pix - mPos;
    if (abs(md.x) < 18.0 && abs(md.y) < 9.0) {
        float wing = sin(iTime * 2.2) * 1.6;
        bool mBody = (abs(md.x) <= 10.0 && abs(md.y - wing * abs(md.x) * 0.08) <= (3.2 - abs(md.x) * 0.26));
        bool mTail = (md.x < -9.0 && md.x > -17.0 && abs(md.y) < 0.6);
        if (mBody || mTail) col = (md.y > 0.5) ? vec3(0.14, 0.34, 0.52) : vec3(0.04, 0.12, 0.24);
    }

    // School of 9 colorful tropical reef fish swimming cleanly together
    for (int f = 0; f < 9; ++f) {
        float ff = float(f);
        vec2 sd = hash22(vec2(ff * 7.3, ff * 19.1));
        vec2 fp = floor(vec2(
            mod(grid.x * 0.62 - iTime * (8.0 + sd.x * 3.5) + sd.x * 55.0, grid.x + 30.0) - 15.0,
            grid.y * (0.34 + sd.y * 0.24) + sin(iTime * 2.0 + ff * 1.6) * 2.5
        ));
        vec2 fd = pix - fp;
        if (length(vec2(fd.x * 0.65, fd.y)) < 1.8) col = (mod(ff, 2.0) < 0.5) ? vec3(1.06, 0.72, 0.24) : vec3(0.98, 0.44, 0.36);
        else if (abs(fd.x - 2.6) < 1.0 && abs(fd.y) < 1.2) col = vec3(1.02, 0.88, 0.36);
    }

    // Rising crystal-cyan underwater bubble streams!
    for (int b = 0; b < 18; ++b) {
        float fb = float(b);
        vec2 sd = hash22(vec2(fb * 13.1, fb * 5.7));
        vec2 bp = floor(vec2(
            sd.x * grid.x + sin(iTime * 1.6 + fb * 2.5) * 3.0,
            mod(sd.y * grid.y + iTime * (7.0 + sd.x * 5.0), grid.y)
        ));
        float bd = length(pix - bp);
        if (abs(bd - 1.2) < 0.55) col = mix(col, vec3(0.76, 1.08, 1.15), 0.75);
    }

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
