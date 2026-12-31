// Galaxy Spirals HD — Smooth High-Detail Analytical 3D Spiral Galaxy (zero raymarching)
// Hubble-style filamentary dust lanes, magenta-to-sapphire spiral arms, crisp star clusters.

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

float ridged4(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 4; ++i) {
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

vec3 starTint(float s) {
    if (s < 0.28) return vec3(0.58, 0.78, 1.00);
    if (s < 0.60) return vec3(0.92, 0.96, 1.00);
    if (s < 0.82) return vec3(1.00, 0.90, 0.76);
    if (s < 0.93) return vec3(0.94, 0.66, 1.00);
    return vec3(1.00, 0.62, 0.46);
}

vec3 starLayer(vec2 uv, float scale, float density, float seed, float time, bool spikes) {
    vec2 p = uv * scale + vec2(seed * 37.2, seed * 19.8);
    vec2 id = floor(p);
    vec2 f = fract(p) - 0.5;
    float h = hash12(id + seed * 53.1);
    if (h < density) return vec3(0.0);
    vec2 rnd = hash22(id + seed * 17.7);
    vec2 d = f - (rnd - 0.5) * 0.64;
    float dist = length(d);
    float n = (h - density) / (1.0 - density);
    float r = mix(0.016, 0.044, pow(n, 2.2));
    float tw = 0.80 + 0.20 * sin(time * (0.9 + rnd.x * 1.8) + rnd.y * 62.83);
    float glow = exp(-dist * dist / (r * r * 0.24)) + 0.22 * exp(-dist / (r * 1.8));
    if (spikes && n > 0.78) {
        float sp = exp(-abs(d.y) * 76.0) * exp(-abs(d.x) * 7.0)
                 + exp(-abs(d.x) * 76.0) * exp(-abs(d.y) * 7.0);
        glow += sp * (n - 0.74) * 2.0;
    }
    return starTint(rnd.x) * glow * tw * mix(0.40, 1.30, n);
}

vec3 galaxyStars(vec2 rp, float armWeight, float radialFade, float time) {
    vec3 s = vec3(0.0);
    vec2 p1 = rp * 20.0;
    vec2 i1 = floor(p1);
    vec2 f1 = fract(p1) - 0.5;
    float h1 = hash12(i1 + 3.1);
    if (h1 > 0.44) {
        vec2 r1 = hash22(i1 + 11.7);
        float d1 = length(f1 - (r1 - 0.5) * 0.68);
        float n1 = (h1 - 0.44) / 0.56;
        float tw1 = 0.82 + 0.18 * sin(time * (1.0 + r1.x * 1.8) + r1.y * 50.0);
        float b1 = exp(-d1 * d1 / 0.0028) * (0.35 + 1.25 * pow(n1, 1.6)) * tw1;
        s += mix(vec3(0.62, 0.82, 1.0), vec3(1.0, 0.68, 0.98), r1.y) * b1;
    }
    vec2 p2 = rp * 44.0;
    vec2 i2 = floor(p2);
    vec2 f2 = fract(p2) - 0.5;
    float h2 = hash12(i2 + 19.4);
    if (h2 > 0.36) {
        vec2 r2 = hash22(i2 + 27.3);
        float d2 = length(f2 - (r2 - 0.5) * 0.68);
        float n2 = (h2 - 0.36) / 0.64;
        s += starTint(r2.x) * exp(-d2 * d2 / 0.0042) * (0.28 + 0.95 * n2) * 0.95;
    }
    return s * (0.12 + 1.45 * armWeight) * radialFade;
}

vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);

    vec2 skyUv = uv + mouse * 0.025;
    float bgNeb1 = fbm4(skyUv * 2.4 + vec2(4.1, -2.3));
    float bgNeb2 = fbm4(skyUv * 5.0 - vec2(1.7, 5.4));
    vec3 col = vec3(0.005, 0.008, 0.026) * (0.55 + 0.85 * bgNeb1);
    col += vec3(0.025, 0.035, 0.11) * pow(max(0.0, bgNeb1 * bgNeb2 - 0.18), 2.2) * 1.1;
    col += starLayer(skyUv, 16.0, 0.90, 1.0, iTime, true)  * 0.90;
    col += starLayer(skyUv, 36.0, 0.84, 2.0, iTime, false) * 0.65;
    col += starLayer(skyUv, 74.0, 0.78, 3.0, iTime, false) * 0.42;

    vec2 sat = rot2(0.55) * (skyUv - vec2(0.58, 0.28));
    sat.y *= 2.2;
    col += vec3(0.75, 0.84, 1.0) * exp(-length(sat) * 26.0) * 0.28 + vec3(0.32, 0.46, 0.95) * exp(-length(sat) * 11.0) * 0.09;

    float elev = 0.64 + mouse.y * 0.12;
    vec2 ruv = rot2(-0.14 + mouse.x * 0.08) * uv;
    vec3 ro = vec3(0.0, sin(elev) * 4.45, cos(elev) * 4.45);
    vec3 fwd = normalize(-ro);
    vec3 right = vec3(1.0, 0.0, 0.0);
    vec3 up = cross(fwd, right);
    vec3 rd = normalize(fwd * 1.55 + right * ruv.x - up * ruv.y);

    if (rd.y < -0.001) {
        float t = -ro.y / rd.y;
        vec2 gp = ro.xz + rd.xz * t;
        float r2 = dot(gp, gp);
        if (r2 < 11.5) {
            float r = sqrt(r2);
            vec2 rp = rot2(-iTime * (0.012 + 0.008 / (r + 0.45))) * gp;
            float theta = atan(rp.y, rp.x);
            float logR = log(r + 0.08);
            float w1 = fbm4(rp * 1.85 + vec2(0.4, -0.7));
            float w2 = fbm4(rp * 4.2 + vec2(w1 * 1.4, -w1 * 1.1));
            float ridges = ridged4(rp * 3.6 + vec2(w1 * 1.2));
            float fineFil = ridged4(rp * 9.0 - vec2(w2 * 1.5));

            float twist = 6.6;
            float phaseMain = 2.0 * theta - twist * logR + (w1 - 0.5) * 0.95;
            float armMain   = pow(0.5 + 0.5 * cos(phaseMain), 3.4);
            float armSec    = pow(0.5 + 0.5 * cos(2.0 * theta - twist * logR + PI * 0.52 + (w2 - 0.5) * 1.35), 4.2) * 0.52;
            float armSpur   = pow(0.5 + 0.5 * cos(4.0 * theta - (twist * 1.18) * logR + (w1 - 0.5) * 1.8), 5.0) * 0.34;
            float armEnvelope = smoothstep(0.08, 0.36, r) * exp(-r * 0.78) * smoothstep(3.25, 0.85, r);
            float spiralMask = clamp(armMain + armSec + armSpur, 0.0, 1.35) * armEnvelope;
            float bar = pow(0.5 + 0.5 * cos(2.0 * theta + 0.55), 5.0) * exp(-r * 2.4) * 0.42;

            float filament = 0.35 + 0.75 * ridges * (0.55 + 0.55 * fineFil);
            float armGas = (spiralMask + bar) * filament;
            float diskMist = exp(-r * 1.05) * (0.12 + 0.16 * w2) * smoothstep(3.3, 0.6, r);
            float dust = pow(0.5 + 0.5 * cos(phaseMain - 0.62), 5.2) * smoothstep(0.28, 0.85, ridged4(rp * 5.6 + vec2(w1 * 1.1))) * smoothstep(0.12, 0.42, r) * exp(-r * 0.72);
            float dustTransmit = exp(-dust * 2.6);
            float hiiKnots = pow(armMain, 4.5) * pow(max(0.0, fineFil * ridges), 3.4) * smoothstep(0.28, 0.72, r) * exp(-r * 0.82);

            float innerBulge = exp(-r * 2.75) * (0.78 + 0.28 * ridges);
            float nucleus = exp(-r * r * 28.0) * 1.35 + exp(-r * 7.5) * 0.48;
            float tRad = smoothstep(0.20, 1.85, r);
            vec3 cInner = vec3(0.92, 0.30, 1.00);
            vec3 cOuter = vec3(0.10, 0.32, 0.95);
            vec3 armColor = mix(cInner, mix(vec3(0.32, 0.38, 1.00), cOuter, smoothstep(0.55, 1.80, r)), tRad);
            armColor = mix(armColor, vec3(0.45, 0.82, 1.00), pow(armMain, 4.5) * fineFil * tRad * 0.60);

            vec3 galCol = armColor * armGas * 1.85
                        + mix(cInner, cOuter, smoothstep(0.25, 1.6, r)) * diskMist
                        + vec3(1.00, 0.22, 0.65) * hiiKnots * 1.65
                        + mix(cInner, vec3(1.00, 0.72, 0.94), 0.42) * innerBulge * 0.88
                        + vec3(1.00, 0.92, 1.00) * nucleus * 0.92;
            galCol = galCol * mix(0.18, 1.0, dustTransmit) + vec3(0.22, 0.05, 0.24) * dust * innerBulge * 0.45;
            galCol += galaxyStars(rp, clamp(armMain + armSec * 0.9, 0.0, 1.2), armEnvelope + exp(-r * 1.5) * 0.45, iTime) * mix(0.35, 1.0, dustTransmit);
            col = col * mix(0.35, 1.0, dustTransmit) + galCol * smoothstep(11.5, 4.5, r2);
        }
    }

    col = pow(max(aces(col * 1.12), vec3(0.0)), vec3(0.95)) * clamp(1.0 - 0.18 * dot(uv, uv), 0.78, 1.0);
    fragColor = vec4(clamp(col + (hash12(fragCoord + fract(iTime)) - 0.5) / 255.0, 0.0, 1.0), 1.0);
}
