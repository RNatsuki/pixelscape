// Bosque Encantado Bioluminiscente — Magical 16-bit Twilight Forest Diorama
// Towering ancient forest trunks with shafts of silver moonlight filtering down, glowing cyan
// and violet giant mushrooms casting colorful GI onto mossy ground, arched mossy stone bridge,
// enchanted cascade feeding a shimmering pond, floating firefly spores & a glowing spirit stag!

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(11.1, 17.3); a *= 0.48; }
    return v;
}
float bayer4(vec2 p) {
    int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
    return (float(m[int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0))]) + 0.5) / 16.0;
}

// Glowing giant fantasy mushroom (returns 1 = stalk, 2 = glowing cap, 3 = bright spots)
int hitMushroom(vec2 pix, vec2 base, float h, float capR) {
    vec2 d = pix - base;
    if (d.y < -1.0 || d.y > h + capR || abs(d.x) > capR + 2.0) return 0;
    vec2 cd = d - vec2(0.0, h);
    if (cd.y >= -1.0 && length(vec2(cd.x, cd.y * 1.45)) < capR) {
        if (hash12(floor(cd * 0.55) + base * 0.1) > 0.78 && cd.y > 0.5) return 3;
        return 2;
    }
    float sw = mix(capR * 0.30, capR * 0.18, clamp(d.y / max(1.0, h), 0.0, 1.0));
    if (d.y >= 0.0 && d.y <= h && abs(d.x - sin(d.y * 0.18) * 0.7) <= sw) return 1;
    return 0;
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

    float waterY = floor(grid.y * 0.24);
    float breath = 0.85 + 0.15 * sin(iTime * 1.4);

    // 1) Deep mystical emerald-indigo canopy background + silver moonlight shafts!
    vec3 col = mix(vec3(0.032, 0.095, 0.145), vec3(0.010, 0.025, 0.068), smoothstep(0.15, 0.96, uv.y));
    float sb = (bayer4(pix) - 0.5) / 24.0;
    col = floor(clamp(col + sb, 0.0, 1.0) * 24.0 + 0.5) / 24.0;

    // Distant foggy forest silhouettes
    for (int bt = 0; bt < 10; ++bt) {
        float bx = grid.x * (0.04 + float(bt) * 0.105) + mx * 1.5;
        float bw = 4.5 + hash11(float(bt) * 7.1) * 5.0;
        if (pix.y > waterY - 2.0 && abs(pix.x - bx) < bw) {
            col = vec3(0.022, 0.062, 0.098);
        }
    }

    // Soft slanted volumetric moonlight god-rays piercing the canopy!
    for (int r = 0; r < 3; ++r) {
        float fr = float(r);
        float rx = grid.x * (0.26 + fr * 0.24) + (grid.y - pix.y) * 0.24;
        float rw = 16.0 + fr * 4.0 + (grid.y - pix.y) * 0.08;
        float rMask = exp(-pow((pix.x - rx) / rw, 2.0)) * smoothstep(waterY, grid.y * 0.95, pix.y);
        col += vec3(0.18, 0.42, 0.56) * rMask * (0.22 + 0.06 * sin(iTime * 0.5 + fr * 2.1));
    }

    // Natural jagged mossy cliff behind the waterfall + glowing cyan crystal veins!
    float wfX = floor(grid.x * 0.52 + mx * 2.0);
    float ledgeY = floor(grid.y * 0.56);
    float cliffHalfW = 28.0 + (grid.y - pix.y) * 0.18 + vnoise(vec2(pix.y * 0.22, 3.7)) * 10.0;
    float cliffTopCurve = ledgeY + (vnoise(vec2(pix.x * 0.16, 1.9)) - 0.5) * 6.0;
    if (pix.y >= waterY && pix.y < cliffTopCurve && abs(pix.x - wfX) < cliffHalfW) {
        float cr = vnoise(pix * 0.28);
        vec3 rock = mix(vec3(0.015, 0.036, 0.058), vec3(0.032, 0.072, 0.095), cr);
        if (pix.y > cliffTopCurve - 3.5) rock = vec3(0.07, 0.24, 0.20); // lush mossy ledge rim!
        // Subtle glowing turquoise crystal vein peeking out beside the waterfall
        if (abs(pix.x - (wfX - 16.0)) < 1.6 && pix.y > waterY + 18.0 && pix.y < waterY + 26.0) {
            rock = vec3(0.32, 1.12, 1.16) * breath;
        }
        if (abs(pix.x - (wfX + 18.0)) < 1.4 && pix.y > waterY + 24.0 && pix.y < waterY + 30.0) {
            rock = vec3(0.78, 0.42, 1.18) * breath;
        }
        col = rock;
    }
    if (pix.y >= waterY && pix.y < ledgeY && abs(pix.x - wfX) < 5.5) {
        float flow = vnoise(vec2(pix.x * 0.45, pix.y * 0.28 + iTime * 5.5));
        col = mix(vec3(0.08, 0.36, 0.52), vec3(0.56, 0.98, 1.05), flow * 0.72 + (1.0 - abs(pix.x - wfX) / 5.5) * 0.28);
    }
    // Misty glowing foam spray at the waterfall plunge pool
    float wfMistD = length((pix - vec2(wfX, waterY + 2.0)) * vec2(0.7, 1.8));
    if (wfMistD < 12.0 && pix.y >= waterY - 1.0) {
        col += vec3(0.24, 0.76, 0.88) * exp(-wfMistD / 5.5) * 0.42;
    }

    // Mid mossy forest ground & shimmering bioluminescent pond
    float groundY = waterY + 14.0 * smoothstep(grid.x * 0.20, grid.x * 0.02, abs(pix.x - grid.x * 0.02))
                  + 14.0 * smoothstep(grid.x * 0.28, grid.x * 0.96, pix.x);
    if (pix.y < waterY) {
        float depth = (waterY - pix.y) / max(1.0, waterY);
        col = mix(vec3(0.022, 0.075, 0.135), vec3(0.008, 0.022, 0.058), depth);
        float rip = sin(pix.y * 1.4 - iTime * 1.2 + vnoise(vec2(pix.x * 0.1, pix.y * 0.5)) * 3.0);
        float gl = smoothstep(0.32, 0.85, rip);
        col += vec3(0.14, 0.56, 0.72) * exp(-pow((pix.x - wfX) / (10.0 + depth * 12.0), 2.0)) * (0.25 + 0.70 * gl) * 0.65;
        // Floating glowing lotus pads
        for (int lp = 0; lp < 5; ++lp) {
            vec2 lpos = floor(vec2(grid.x * (0.24 + float(lp) * 0.13), waterY - 10.0 - mod(float(lp) * 11.0, 22.0)));
            vec2 ld = pix - lpos;
            if (length(vec2(ld.x * 0.65, ld.y * 1.7)) < 3.0) {
                col = vec3(0.08, 0.28, 0.24);
                if (mod(float(lp), 2.0) < 0.5 && length(ld - vec2(0.0, 0.6)) < 1.1) col = vec3(0.58, 1.18, 1.12);
            }
        }
    } else if (pix.y < groundY) {
        col = (pix.y > groundY - 2.6) ? vec3(0.09, 0.26, 0.22) : vec3(0.026, 0.052, 0.068);
    }

    // Ancient mossy arched stone bridge crossing the pond center-right
    vec2 brCenter = floor(vec2(grid.x * 0.52 + mx * 3.0, waterY + 2.0));
    vec2 brd = pix - brCenter;
    if (abs(brd.x) <= 28.0 && brd.y >= 0.0 && brd.y <= 16.0) {
        float archTop = 10.0 - (brd.x * brd.x) / 96.0;
        float archBot = 6.2 - (brd.x * brd.x) / 110.0;
        if (brd.y <= archTop + 2.2 && brd.y >= archBot && abs(brd.x) <= 26.0) {
            bool moss = (vnoise(brd * 0.45) > 0.64 && brd.y > archTop);
            col = moss ? vec3(0.12, 0.34, 0.26) : (brd.y > archTop + 0.8 ? vec3(0.24, 0.30, 0.38) : vec3(0.11, 0.14, 0.22));
        }
    }

    // Mid-ground giant ancient forest tree trunks framing both sides!
    float trX[4] = float[4](0.07, 0.17, 0.82, 0.93);
    float trW[4] = float[4](11.0, 7.5, 8.0, 12.0);
    for (int i = 0; i < 4; ++i) {
        float tx = grid.x * trX[i] + mx * 4.5 + sin(pix.y * 0.04 + float(i)) * 3.0;
        if (abs(pix.x - tx) < trW[i]) {
            bool rim = (pix.x > tx + trW[i] - 1.8 && i < 2) || (pix.x < tx - trW[i] + 1.8 && i >= 2);
            col = rim ? vec3(0.14, 0.36, 0.42) : vec3(0.024, 0.036, 0.056);
            if (hash12(vec2(floor(pix.x * 0.4), floor(pix.y * 0.2))) > 0.86) col = mix(col, vec3(0.08, 0.28, 0.28), 0.55);
        }
    }

    // Lush overhanging dark forest canopy + glowing hanging vines framing the top edge!
    float canY = grid.y * (0.86 + sin(uv.x * 11.0) * 0.045 + vnoise(vec2(uv.x * 16.0, 2.1)) * 0.05);
    if (pix.y > canY) {
        col = (pix.y < canY + 4.0) ? vec3(0.045, 0.145, 0.165) : vec3(0.012, 0.032, 0.048);
    }
    for (int vi = 0; vi < 8; ++vi) {
        float fv = float(vi);
        float vx = grid.x * (0.10 + fv * 0.115) + mx * 2.0;
        float vTop = grid.y * (0.86 + sin((0.10 + fv * 0.115) * 11.0) * 0.045);
        float vLen = 18.0 + hash11(fv * 9.3) * 28.0;
        if (pix.y <= vTop && pix.y >= vTop - vLen) {
            float drop = vTop - pix.y;
            float swV = sin(iTime * 1.1 + fv * 1.7 + drop * 0.12) * (0.8 + drop * 0.06);
            if (abs(pix.x - (vx + swV)) < 0.65) {
                bool glowBud = (mod(drop, 9.0) < 1.8 && drop > 5.0);
                col = glowBud ? ((mod(fv, 2.0) < 0.5) ? vec3(0.32, 1.12, 1.08) : vec3(0.92, 0.52, 1.18))
                              : vec3(0.04, 0.16, 0.14);
            }
        }
    }
    // Warm tiny fairy lantern tucked inside a hollow of the giant left tree trunk!
    vec2 hollowPos = floor(vec2(grid.x * 0.07 + mx * 4.5, waterY + 26.0));
    if (length(pix - hollowPos) < 2.4) col = vec3(1.38, 1.06, 0.48) * breath;
    col += vec3(1.05, 0.68, 0.22) * exp(-length(pix - hollowPos) / 10.5) * 0.34;

    // Delicate forest ferns lining the mossy left & right banks
    if (pix.y >= groundY - 0.5 && pix.y < groundY + 4.5 && (uv.x < 0.33 || uv.x > 0.68)) {
        if (hash11(floor(pix.x + sin(iTime * 1.2 + pix.x * 0.2) * 0.5)) > 0.62) {
            col = vec3(0.07, 0.26, 0.22);
        }
    }

    // Glowing Giant Bioluminescent Mushrooms (cyan, turquoise & amethyst) casting GI pools!
    vec2 mBases[6] = vec2[6](
        floor(vec2(grid.x * 0.11 + mx * 4.0, waterY + 6.0)),
        floor(vec2(grid.x * 0.19 + mx * 4.0, waterY + 2.0)),
        floor(vec2(grid.x * 0.28 + mx * 4.0, waterY + 1.0)),
        floor(vec2(grid.x * 0.72 + mx * 4.0, waterY + 2.0)),
        floor(vec2(grid.x * 0.81 + mx * 4.0, waterY + 5.0)),
        floor(vec2(grid.x * 0.89 + mx * 4.0, waterY + 8.0))
    );
    float mHs[6] = float[6](15.0, 10.0, 7.0, 9.0, 16.0, 11.0);
    float mRs[6] = float[6]( 8.5,  5.5, 4.2, 5.2,  9.0, 6.2);
    for (int i = 0; i < 6; ++i) {
        bool isCyan = (mod(float(i), 2.0) < 0.5);
        vec3 glowC = isCyan ? vec3(0.22, 1.08, 1.04) : vec3(0.84, 0.42, 1.18);
        vec2 capC = mBases[i] + vec2(0.0, mHs[i]);
        // Colored GI light pool bathing surrounding moss, trunks & pond edge!
        col += glowC * exp(-length(pix - capC) / (mRs[i] * 2.8)) * 0.28 * breath;
        int hit = hitMushroom(pix, mBases[i], mHs[i], mRs[i]);
        if (hit == 1) col = isCyan ? vec3(0.32, 0.52, 0.58) : vec3(0.46, 0.34, 0.56);
        else if (hit == 2) col = glowC * (0.78 + 0.22 * breath);
        else if (hit == 3) col = vec3(1.25, 1.24, 1.32) * breath;
    }

    // EASTER EGG: Luminous Crystal-Blue Spirit Stag standing gracefully on the mossy bridge!
    vec2 stagBase = brCenter + vec2(-2.0, 10.5);
    vec2 std = pix - stagBase;
    if (abs(std.x) <= 7.0 && std.y >= -1.0 && std.y <= 15.0) {
        bool body = (abs(std.x) <= 3.2 && std.y >= 3.2 && std.y <= 5.8);
        bool legs = (std.y >= 0.0 && std.y < 3.4 && (abs(std.x + 2.4) < 0.6 || abs(std.x + 0.9) < 0.6 || abs(std.x - 1.5) < 0.6 || abs(std.x - 2.7) < 0.6));
        bool neck = (std.x >= 1.8 && std.x <= 3.8 && std.y >= 5.2 && std.y <= 8.8);
        bool head = (std.x >= 2.2 && std.x <= 5.0 && std.y >= 7.8 && std.y <= 9.6);
        bool antler = (std.y > 9.5 && std.y <= 13.8 && abs(std.x - (2.6 + (std.y - 9.5) * 0.35)) < 0.6)
                   || (std.y > 10.8 && std.y <= 13.2 && abs(std.x - (1.8 - (std.y - 10.8) * 0.35)) < 0.55);
        if (body || legs || neck || head || antler) {
            col = vec3(0.68, 1.28, 1.35) * (0.85 + 0.15 * sin(iTime * 2.0));
        }
    }
    col += vec3(0.28, 0.92, 1.05) * exp(-length(pix - (stagBase + vec2(1.0, 6.0))) / 14.0) * 0.32;

    // 28 Floating bioluminescent turquoise & violet forest spores drifting upwards!
    for (int sp = 0; sp < 28; ++sp) {
        float fsp = float(sp);
        vec2 sd = hash22(vec2(fsp * 11.7, fsp * 23.1));
        vec2 mPos = floor(vec2(
            mod(sd.x * grid.x + sin(iTime * 0.7 + fsp * 2.1) * 10.0, grid.x),
            mod(sd.y * grid.y + iTime * (3.5 + sd.x * 2.5), grid.y)
        ));
        float d = length(pix - mPos);
        float glow = 0.5 + 0.5 * sin(iTime * 1.9 + fsp * 3.7);
        vec3 spC = sd.y > 0.45 ? vec3(0.32, 1.18, 1.12) : vec3(0.95, 0.54, 1.22);
        if (d < 0.8) col = max(col, spC * 1.15 * glow);
        else if (d < 3.6) col += spC * exp(-d / 1.8) * 0.18 * glow;
    }

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
