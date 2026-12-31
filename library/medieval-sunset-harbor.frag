// Puerto Medieval al Atardecer Dorado — Warm Golden-Hour Pixel-Art Harbor Diorama
// Tiered medieval hillside town with red-tiled cottages, smoking chimneys, hilltop castle keep,
// glowing harbor lanterns reflected across a golden perspective sea, incoming wooden caravel,
// stone sea-wall quay, drifting sunset clouds, circling gulls & a soaring dragon easter egg!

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
    for (int i = 0; i < 3; ++i) { v += a * vnoise(p); p = M2 * p * 2.02 + vec2(10.1, 17.9); a *= 0.48; }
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

float harborCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 32.0 || p.y < -7.0 || p.y > 16.0) return 0.0;
    float baseCut = smoothstep(-5.0, -2.0, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-15.0, -1.0)) * vec2(0.84, 1.22)) - 6.5);
    d = min(d, length((p - vec2( -5.0,  3.0)) * vec2(0.88, 1.10)) - 9.0);
    d = min(d, length((p - vec2(  6.0,  3.8)) * vec2(0.86, 1.08)) - 9.4);
    d = min(d, length((p - vec2( 16.0, -0.5)) * vec2(0.82, 1.22)) - 6.5);
    d += (vnoise(p * 0.34 + center * 0.05) - 0.5) * 1.6;
    return clamp(-d / 5.5, 0.0, 1.0) * baseCut;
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

    float seaY = floor(grid.y * 0.30);
    vec2 sunPos = floor(vec2(grid.x * 0.22 - mx * 3.0, seaY + 26.0 - mouse.y * 2.0));
    float sunR = 20.0;
    float lampFlick = 0.90 + 0.10 * sin(iTime * 4.4);

    vec3 col = vec3(0.0);

    // 1) Golden-Amber Medieval Sunset Sky, Clouds & Circling Gulls
    if (pix.y >= seaY) {
        float gy = clamp((pix.y - seaY) / max(1.0, grid.y - seaY), 0.0, 1.0);
        vec3 skyRaw = mix(vec3(1.00, 0.68, 0.34), vec3(0.68, 0.28, 0.34), smoothstep(0.0, 0.45, gy));
        skyRaw = mix(skyRaw, vec3(0.14, 0.12, 0.30), smoothstep(0.42, 0.96, gy));
        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        float sd = length(pix - sunPos);
        col += vec3(1.05, 0.64, 0.24) * exp(-sd / 48.0) * 0.45;
        if (sd <= sunR) {
            col = mix(vec3(1.18, 0.78, 0.34), vec3(1.28, 1.18, 0.76), smoothstep(sunR, 2.0, sd));
        }

        float wrapW = grid.x + 140.0;
        vec2 c1 = vec2(mod(grid.x * 0.16 + iTime * 2.0, wrapW) - 70.0, grid.y * 0.72);
        vec2 c2 = vec2(mod(grid.x * 0.52 + iTime * 1.4, wrapW) - 70.0, grid.y * 0.82);
        vec2 c3 = vec2(mod(grid.x * 0.82 + iTime * 2.3, wrapW) - 70.0, grid.y * 0.68);
        float cl = max(harborCloud(pix, c1, 1.25), max(harborCloud(pix, c2, 1.15), harborCloud(pix, c3, 1.05)));
        if (cl > 0.08) {
            vec3 cCol = cl > 0.55 ? vec3(0.32, 0.18, 0.32) : (cl > 0.25 ? vec3(0.68, 0.34, 0.36) : vec3(1.00, 0.68, 0.42));
            if (cl > 0.16 || stipple2(pix) < (cl - 0.08) * 12.0) col = cCol;
        }

        // Distant coastal headland behind left horizon + tiny distant lighthouse blinking!
        if (uv.x < 0.38) {
            float hL = 16.0 * smoothstep(0.36, 0.04, uv.x) + vnoise(vec2(uv.x * 16.0, 1.4)) * 4.0;
            if (pix.y < seaY + hL) col = vec3(0.24, 0.14, 0.24);
        }
        vec2 farLh = floor(vec2(grid.x * 0.08, seaY + 21.0));
        if (abs(pix.x - farLh.x) < 1.0 && pix.y >= seaY + 13.0 && pix.y <= farLh.y) col = vec3(0.32, 0.22, 0.28);
        float lhB = 0.5 + 0.5 * sin(iTime * 2.2);
        if (length(pix - farLh) < 1.1) col = vec3(1.32, 1.02, 0.48) * (0.4 + 0.6 * lhB);
        col += vec3(1.05, 0.72, 0.28) * exp(-length(pix - farLh) / 8.0) * 0.28 * lhB;

        // Early evening stars emerging in the deep indigo upper twilight sky!
        if (gy > 0.68) {
            float hs = hash12(pix + vec2(19.3, 47.7));
            if (hs > 0.990) col = max(col, vec3(1.00, 0.95, 0.86) * smoothstep(0.68, 0.95, gy));
        }

        // Flock of circling harbor seagulls
        for (int b = 0; b < 4; ++b) {
            float fb = float(b);
            vec2 bp = floor(vec2(mod(grid.x * 0.36 + iTime * (4.5 + fb * 0.5) + fb * 24.0, grid.x), grid.y * (0.64 + sin(fb * 2.1) * 0.08)));
            vec2 bd = pix - bp;
            bool up = mod(floor(iTime * 2.8 + fb), 2.0) < 0.5;
            if (abs(bd.x) <= 2.5 && abs(bd.y - (up ? abs(bd.x) * 0.5 : -abs(bd.x) * 0.35)) < 0.6) col = vec3(0.20, 0.10, 0.18);
        }

        // EASTER EGG: Distant silhouetted Dragon gliding high past the hilltop castle (every ~28s)!
        float dCyc = fract((iTime + 12.0) / 28.0);
        if (dCyc < 0.36) {
            float dp = dCyc / 0.36;
            vec2 drPos = floor(vec2(grid.x * (0.98 - dp * 0.85), grid.y * (0.84 + sin(dp * PI * 2.0) * 0.03)));
            vec2 dd = pix - drPos;
            bool wUp = mod(floor(iTime * 2.8), 2.0) < 0.5;
            bool body = (abs(dd.x) <= 4.0 && abs(dd.y) < 1.0);
            bool wings = (abs(dd.x) <= 3.0 && abs(dd.y - (wUp ? 2.6 : -2.2)) < 1.6);
            bool tail = (dd.x > 4.0 && dd.x < 9.5 && abs(dd.y + sin(dd.x * 0.6) * 0.8) < 0.6);
            if (body || wings || tail) col = vec3(0.14, 0.06, 0.12);
        }
    } else {
        // 2) Perspective Golden Sunset Ocean Reflecting Sun, Castle & Harbor Lamps!
        float depth = (seaY - pix.y) / max(1.0, seaY);
        col = mix(vec3(0.28, 0.16, 0.28), vec3(0.055, 0.042, 0.115), pow(depth, 0.85));
        float rowShift = (vnoise(vec2(pix.y * 0.5, iTime * 0.6)) - 0.5) * (6.0 + depth * 18.0);
        float dashN = vnoise(vec2(pix.x * mix(0.22, 0.08, depth) + iTime * 0.3, pix.y * 0.9));
        float beat = sin(pix.y * mix(2.0, 0.8, depth) + iTime * 1.1);
        float gl = smoothstep(0.28, 0.78, dashN * 0.65 + (0.5 + 0.5 * beat) * 0.55);
        col += vec3(0.08, 0.05, 0.08) * gl * 0.45;
        // Blazing golden sunset path on water
        float sDist = abs(pix.x - sunPos.x + rowShift * 0.75);
        col += vec3(1.12, 0.72, 0.28) * exp(-pow(sDist / (12.0 + depth * 28.0), 2.0)) * (0.20 + 0.78 * gl) * 0.78;
        // Warm amber reflections from harbor quay lights on the right
        float hRefl = exp(-pow((pix.x - grid.x * 0.74 + rowShift * 0.45) / 55.0, 2.0)) * exp(-depth * 2.2);
        col += vec3(1.00, 0.56, 0.18) * hRefl * (0.25 + 0.65 * gl) * 0.42;
    }

    // 3) Right Hillside Medieval Town, Red-Tiled Cottages & Hilltop Castle Keep!
    float townHill = seaY + 46.0 * smoothstep(grid.x * 0.46, grid.x * 0.92, pix.x) + vnoise(vec2(pix.x * 0.08, 2.3)) * 5.0;
    if (pix.x > grid.x * 0.44 && pix.y >= seaY && pix.y < townHill) {
        col = vec3(0.10, 0.08, 0.14);
    }

    // Stone Harbor Quay Sea-Wall + 3 Glowing Harbor Bollard Lamps!
    float quayL = floor(grid.x * 0.44 + mx * 3.0);
    if (pix.x >= quayL && pix.y >= seaY - 2.0 && pix.y <= seaY + 7.0) {
        float st = 0.86 + 0.24 * hash12(floor(pix / vec2(4.0, 2.0)));
        col = vec3(0.22, 0.18, 0.24) * st;
    }
    for (int i = 0; i < 3; ++i) {
        vec2 lp = floor(vec2(quayL + 10.0 + float(i) * 42.0, seaY + 14.0));
        if (abs(pix.x - lp.x) < 0.7 && pix.y >= seaY + 7.0 && pix.y <= lp.y) col = vec3(0.09, 0.07, 0.11);
        if (length(pix - lp) < 1.3) col = vec3(1.42, 1.06, 0.44) * lampFlick;
        col += vec3(1.05, 0.62, 0.18) * exp(-length(pix - lp) / 11.0) * 0.32 * lampFlick;
    }

    // 5 Tiered Medieval Half-Timbered Cottages firmly grounded on the hillside!
    float hXs[5] = float[5](0.53, 0.62, 0.71, 0.86, 0.93);
    float hWs[5] = float[5](11.0, 12.0, 11.0, 11.0, 10.0);
    float hYs[5] = float[5]( 4.0, 10.0, 18.0, 22.0, 18.0);
    for (int i = 0; i < 5; ++i) {
        vec2 hb = floor(vec2(grid.x * hXs[i] + mx * 3.0, seaY + hYs[i]));
        vec2 hd = pix - hb;
        float hw = hWs[i];
        if (abs(hd.x) <= hw + 2.0 && hd.y >= -6.0 && hd.y <= 22.0) {
            if (hd.y <= 11.0 && abs(hd.x) <= hw) {
                col = (hd.x < 0.0) ? vec3(0.46, 0.34, 0.32) : vec3(0.22, 0.16, 0.22);
                if (hd.y >= 3.5 && hd.y <= 7.2 && (abs(hd.x + 4.5) < 1.8 || abs(hd.x - 4.5) < 1.8)) {
                    col = vec3(1.26, 0.90, 0.36) * lampFlick;
                }
            } else if (hd.y > 11.0 && hd.y <= 18.0 && abs(hd.x) <= (hw + 2.0 - (hd.y - 11.0) * 1.8)) {
                col = (hd.x < 0.0) ? vec3(0.76, 0.26, 0.20) : vec3(0.42, 0.12, 0.16);
            }
            // Smoking cottage chimneys on cottages 1 & 3
            if (abs(hd.x - (hw * 0.5)) < 1.1 && hd.y >= 13.0 && hd.y <= 19.0) col = vec3(0.24, 0.16, 0.20);
        }
        if (hd.y > 19.0 && hd.y < 32.0 && (i == 1 || i == 3)) {
            float sy = hd.y - 19.0;
            float sx = hw * 0.5 + sy * 0.28 + sin(sy * 0.5 - iTime * 1.4 + float(i)) * 1.2;
            if (abs(hd.x - sx) < 1.2 && hash12(vec2(floor(sy - iTime * 2.2), float(i) + 3.1)) > 0.40) {
                col = mix(col, vec3(0.86, 0.68, 0.62), (1.0 - sy / 13.0) * 0.46);
            }
        }
    }

    // Hilltop Medieval Castle Keep & Twin Bannered Turrets (grounded firmly into the hilltop!)
    vec2 casBase = floor(vec2(grid.x * 0.79 + mx * 2.5, seaY + 34.0));
    vec2 cd = pix - casBase;
    if (abs(cd.x) <= 28.0 && cd.y >= -10.0 && cd.y <= 54.0) {
        bool keep = (abs(cd.x) <= 13.0 && cd.y <= 32.0);
        bool towL = (cd.x >= -22.0 && cd.x <= -13.0 && cd.y <= 38.0);
        bool towR = (cd.x >=  13.0 && cd.x <=  22.0 && cd.y <= 42.0);
        if (keep || towL || towR) {
            col = (cd.x < -2.0) ? vec3(0.44, 0.34, 0.38) : vec3(0.18, 0.14, 0.24);
            if (keep && cd.y >= 16.0 && cd.y <= 21.0 && (abs(cd.x + 5.0) < 1.4 || abs(cd.x - 5.0) < 1.4)) col = vec3(1.22, 0.88, 0.36);
            if (towL && cd.y >= 24.0 && cd.y <= 28.0 && abs(cd.x + 17.5) < 1.2) col = vec3(1.22, 0.88, 0.36);
            if (towR && cd.y >= 28.0 && cd.y <= 32.0 && abs(cd.x - 17.5) < 1.2) col = vec3(1.22, 0.88, 0.36);
        }
        // Crenellations along the central keep parapet
        if (cd.y > 32.0 && cd.y <= 34.5 && abs(cd.x) <= 13.0 && mod(cd.x + 13.0, 5.0) < 3.0) {
            col = (cd.x < 0.0) ? vec3(0.48, 0.36, 0.40) : vec3(0.22, 0.16, 0.26);
        }
        // Conical crimson turret roofs & fluttering flags
        if (cd.y > 38.0 && cd.y <= 47.0 && abs(cd.x + 17.5) <= (5.5 - (cd.y - 38.0) * 0.6)) col = vec3(0.68, 0.20, 0.22);
        if (cd.y > 42.0 && cd.y <= 52.0 && abs(cd.x - 17.5) <= (5.5 - (cd.y - 42.0) * 0.55)) col = vec3(0.68, 0.20, 0.22);
        float fw = sin(iTime * 4.5 + cd.x) * 0.5;
        if (cd.x >= 17.5 && cd.x <= 24.0 && abs(cd.y - (53.0 + fw)) < 0.8) col = vec3(0.95, 0.32, 0.24);
    }

    // 4) Incoming Wooden Medieval Caravel Ship Sailing into the Harbor!
    vec2 shipPos = floor(vec2(grid.x * 0.28 + sin(iTime * 0.24) * 18.0, seaY - 8.0 + sin(iTime * 1.2) * 0.8));
    vec2 sd = pix - shipPos;
    if (abs(sd.x) < 22.0 && sd.y > -6.0 && sd.y < 28.0) {
        if (sd.y >= -3.0 && sd.y < -1.0 && abs(sd.x) <= 10.0) col *= 0.48;
        if (sd.y >= -1.0 && sd.y <= 3.0 && abs(sd.x) <= (9.5 + sd.y * 0.9)) {
            col = (sd.x < 0.0) ? vec3(0.32, 0.16, 0.14) : vec3(0.14, 0.08, 0.10);
            if (sd.y >= 0.8 && sd.y <= 1.8 && abs(sd.x - 5.5) < 0.9) col = vec3(1.22, 0.88, 0.36);
        }
        if (abs(sd.x + 2.0) < 0.7 && sd.y >= 2.5 && sd.y <= 21.0) col = vec3(0.12, 0.08, 0.10);
        if (abs(sd.x - 4.0) < 0.6 && sd.y >= 2.5 && sd.y <= 16.0) col = vec3(0.12, 0.08, 0.10);
        bool s1 = (sd.y >= 5.5 && sd.y <= 18.0 && abs(sd.x + 2.0) <= (5.2 - abs(sd.y - 11.5) * 0.16));
        bool s2 = (sd.y >= 5.0 && sd.y <= 13.8 && abs(sd.x - 4.0) <= (3.8 - abs(sd.y - 9.2) * 0.14));
        if (s1 || s2) {
            col = (sd.x < -1.0) ? vec3(0.98, 0.82, 0.64) : vec3(0.58, 0.42, 0.44);
            // Red cross emblem on the mainsail!
            if (s1 && (abs(sd.x + 2.0) < 0.75 || abs(sd.y - 11.8) < 0.75) && abs(sd.y - 11.8) < 3.0 && abs(sd.x + 2.0) < 2.6) {
                col = vec3(0.84, 0.20, 0.22);
            }
        }
    }

    col = acesSoft(max(col, 0.0));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
