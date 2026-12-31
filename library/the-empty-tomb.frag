// La Resurrección — La Tumba Vacía (Vista desde el Interior de la Cueva)
// Completely unique interior-to-exterior framing: carved limestone cave & stone burial bench
// with neatly folded white linen cloths in the foreground, looking OUT through the open arched
// doorway past the giant rolled millstone into the blazing golden Easter dawn garden,
// cypress silhouette, white Easter lilies, soaring doves & floating sunrise dust motes!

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

    vec2 doorC = floor(vec2(grid.x * 0.52 - mouse.x * 3.0, grid.y * 0.44));
    float doorHW = 62.0;
    float doorRectH = 44.0;
    vec2 dp = pix - doorC;
    float edgeNoise = (vnoise(pix * 0.14) - 0.5) * 6.5;

    // Archway mask (looking OUT through the open stone tomb doorway)
    bool inDoor = (abs(dp.x) <= doorHW + edgeNoise && dp.y >= -32.0 && dp.y <= doorRectH) ||
                  (dp.y > doorRectH && length((dp - vec2(0.0, doorRectH)) * vec2(1.0, 1.05)) <= doorHW + edgeNoise);

    // Subtle parallax outside world
    vec3 col = vec3(0.0);

    // 1) OUTSIDE WORLD (Blazing Golden Easter Sunrise, Garden Path, Cypresses & Lilies)
    if (inDoor) {
        float gy = clamp((dp.y + 32.0) / (doorRectH + doorHW + 32.0), 0.0, 1.0);
        vec3 sky = mix(vec3(1.22, 0.94, 0.56), vec3(1.06, 0.66, 0.58), smoothstep(0.0, 0.34, gy));
        sky = mix(sky, vec3(0.46, 0.52, 0.86), smoothstep(0.32, 0.78, gy));
        float sb = (bayer4(pix) - 0.5) / 20.0;
        col = floor(clamp(sky + sb, 0.0, 1.0) * 20.0 + 0.5) / 20.0;

        vec2 sunP = doorC + vec2(-18.0 - mouse.x * 2.0, 16.0);
        float sd = length(pix - sunP);
        float sa = atan(pix.y - sunP.y, pix.x - sunP.x);
        float rays = pow(max(0.0, sin(sa * 10.0 + iTime * 0.12) * 0.5 + 0.5), 3.0);
        col += vec3(1.24, 1.02, 0.62) * rays * exp(-sd / 110.0) * 0.25;
        col += vec3(1.28, 0.98, 0.52) * exp(-sd / 34.0) * 0.52;
        if (sd < 14.0) col = mix(vec3(1.32, 1.08, 0.64), vec3(1.40, 1.34, 1.05), smoothstep(14.0, 2.0, sd));

        // Soft distant garden hills visible outside the doorway
        float hOut = doorC.y - 4.0 + 8.0 * sin((pix.x - doorC.x) * 0.045) + 3.0 * cos(pix.x * 0.1);
        if (pix.y < hOut) {
            col = mix(vec3(0.28, 0.44, 0.22), vec3(0.14, 0.28, 0.16), smoothstep(hOut, doorC.y - 34.0, pix.y));
            // Winding sunlit stone path leading away from tomb
            if (abs((pix.x - doorC.x) - sin(pix.y * 0.08) * 6.0) < mix(10.0, 4.0, clamp((pix.y - (doorC.y - 32.0)) / 28.0, 0.0, 1.0))) {
                col = mix(col, vec3(0.84, 0.72, 0.52), 0.72);
            }
        }

        // Tall dark cypress silhouette standing outside right of the sun
        vec2 cyF = doorC + vec2(-42.0, -10.0);
        float cyY = pix.y - cyF.y;
        if (cyY >= 0.0 && cyY <= 58.0) {
            float cyW = 7.5 * sin(pow(clamp(cyY / 58.0, 0.0, 1.0), 0.72) * PI);
            if (abs(pix.x - cyF.x - sin(iTime * 1.4 + cyY * 0.08) * 0.8) <= cyW) {
                col = vec3(0.12, 0.24, 0.15);
            }
        }

        // Soaring white doves outside against the golden dawn
        for (int i = 0; i < 3; ++i) {
            float fi = float(i);
            float bx = doorC.x - 52.0 + mod(iTime * (7.0 + fi * 1.5) + fi * 38.0, 110.0);
            float by = doorC.y + 42.0 + fi * 11.0 + sin(iTime * 2.2 + fi) * 3.0;
            vec2 bp = pix - floor(vec2(bx, by));
            float fl = sin(iTime * 6.8 + fi * 2.0) > 0.0 ? 0.65 : -0.3;
            if (abs(bp.x) <= 2.5 && abs(bp.y - abs(bp.x) * fl) < 0.7) col = vec3(1.24, 1.18, 1.0);
        }

        // Giant circular millstone rolled HALFWAY across the right side of the open archway!
        vec2 stC = doorC + vec2(doorHW + 12.0, 10.0);
        float stD = length(pix - stC);
        if (stD <= 46.0) {
            float tex = (vnoise(pix * 0.28) - 0.5) * 0.08;
            float rim = smoothstep(38.0, 45.5, stD);
            vec3 sCol = mix(vec3(0.14, 0.10, 0.13), vec3(0.32, 0.24, 0.22), rim) + vec3(tex);
            // Blazing golden sunrise rim kissing the edge facing the opening!
            sCol += vec3(0.95, 0.72, 0.36) * smoothstep(32.0, 45.5, stD) * smoothstep(0.0, -40.0, pix.x - stC.x) * 0.65;
            col = sCol;
        }
    } else {
        // 2) INTERIOR CARVED LIMESTONE CAVE WALLS (Framing Entire Screen!)
        float strata = vnoise(vec2(pix.x * 0.055, pix.y * 0.18 + sin(pix.x * 0.04) * 1.4));
        float rough = vnoise(pix * 0.32) * 0.08;
        float distOut = min(abs(abs(dp.x) - doorHW), max(0.0, dp.y - doorRectH));
        float bounce = exp(-length((pix - doorC) * vec2(0.7, 0.85)) / 78.0);
        vec3 cave = mix(vec3(0.055, 0.042, 0.072), vec3(0.28, 0.19, 0.15), bounce * 0.88);
        cave *= 0.82 + 0.34 * strata;
        cave += vec3(rough * 0.6);
        // Organic warm golden bounce-light following the arched stone opening (no boxy lines!)
        vec2 archRef = dp - vec2(0.0, clamp(dp.y, -28.0, doorRectH));
        float archDist = max(0.0, length(archRef) - doorHW);
        float rimGlow = exp(-archDist / 16.0);
        cave += vec3(0.76, 0.50, 0.24) * rimGlow * 0.52;
        col = cave;

        // Sun-lit stone floor inside the cave pouring straight from the doorway
        if (pix.y < doorC.y - 30.0) {
            float fk = clamp((doorC.y - 30.0 - pix.y) / 60.0, 0.0, 1.0);
            vec3 fCol = mix(vec3(0.32, 0.23, 0.19), vec3(0.07, 0.05, 0.08), fk);
            // Blazing golden trapezoid of sunrise light across the cave floor
            float lightHalfW = doorHW * (0.95 + fk * 0.55);
            if (abs(dp.x) < lightHalfW) {
                float kIn = smoothstep(lightHalfW, lightHalfW * 0.25, abs(dp.x));
                fCol = mix(fCol, vec3(1.16, 0.88, 0.48), kIn * (1.0 - fk * 0.55) * 0.72);
            }
            col = fCol;
        }
    }

    // 3) Foreground Carved Stone Burial Bench (Left Side Inside Cave) + Folded White Linen Cloths
    vec2 benchBase = floor(vec2(grid.x * 0.06, 0.0));
    if (pix.x >= benchBase.x && pix.x <= grid.x * 0.36 && pix.y >= 12.0 && pix.y <= 54.0) {
        float topEdge = pix.y > 46.0 ? 1.0 : 0.0;
        vec3 bCol = topEdge > 0.5 ? vec3(0.34, 0.26, 0.22) : vec3(0.14, 0.10, 0.12);
        // Warm golden sunlight kissing the right corner facing the open doorway
        bCol += vec3(0.68, 0.46, 0.22) * smoothstep(grid.x * 0.14, grid.x * 0.36, pix.x) * (0.25 + 0.55 * topEdge);
        col = bCol;
        // Neatly folded white linen shroud & face cloth resting on the bench!
        if (pix.x >= grid.x * 0.16 && pix.x <= grid.x * 0.30 && pix.y >= 47.0 && pix.y <= 59.0) {
            float fold = mod(pix.y, 4.0) < 1.0 ? 0.78 : 1.0;
            col = vec3(0.96, 0.90, 0.78) * fold;
        }
        if (pix.x >= grid.x * 0.31 && pix.x <= grid.x * 0.35 && pix.y >= 47.0 && pix.y <= 53.0) {
            col = vec3(1.04, 0.96, 0.84);
        }
    }

    // Hanging creeping ivy/moss vines at the top of the archway opening
    for (int v = 0; v < 7; ++v) {
        float vx = doorC.x - 42.0 + float(v) * 14.0;
        float vLen = 10.0 + hash11(float(v) * 4.3) * 14.0;
        float vTop = doorC.y + doorRectH + sqrt(max(0.0, doorHW * doorHW - (vx - doorC.x) * (vx - doorC.x)));
        float sway = sin(iTime * 1.4 + float(v)) * 1.2;
        if (pix.y <= vTop && pix.y >= vTop - vLen &&
            abs(pix.x - (vx + sway * ((vTop - pix.y) / vLen))) < 1.1) {
            col = vec3(0.08, 0.16, 0.10);
        }
    }

    // 4) Floating Golden Sunrise Dust Motes Drifting Inside the Light Shaft
    for (int i = 0; i < 22; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.1) * grid.x + iTime * (2.4 + hash11(fi * 3.1) * 2.5), grid.x);
        float py = mod(hash11(fi * 4.9) * grid.y * 0.85 + sin(iTime * 0.9 + fi) * 3.5, grid.y * 0.85);
        if (length(pix - floor(vec2(px, py))) < 0.72) {
            float mLit = exp(-length(vec2(px, py) - doorC) / 95.0);
            col += vec3(1.30, 1.06, 0.56) * mLit * 0.85;
        }
    }

    float vig = 1.0 - smoothstep(0.42, 0.98, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.80 + 0.20 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
