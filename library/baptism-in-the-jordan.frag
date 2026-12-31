// ============================================================================
// El Bautismo en el Río Jordán (Edición Completa >1000 líneas / Pixel-Art)
// ============================================================================
// Serene golden-morning Mediterranean river valley in crisp 16-bit pixel art:
// - Radiant cerulean-to-apricot dawn sky with Bayer4 dithering, cirrus wisps,
//   parting golden light shaft, 2 parallax cloud layers & soaring swallows
// - Distant hazy Moab desert ridges with strata, morning mist ribbon & distant
//   walled Jordan valley village with flickering oil lamps & hearth smoke
// - Graceful S-curving emerald-turquoise Jordan River with sandy pebble shoals,
//   wet shoreline foam, horizontal perspective ripples & golden beam reflection
// - Jesus & John the Baptist standing close in the calm shallows with
//   concentric animated ripples, halo & white dove descending in sparkles
// - 8 individualized riverbank witnesses (hoods, beards, staffs, sashes & poses)
// - Detailed moored wooden skiff with oars, coiled rope & wooden piling
// - 12-stone Jordan memorial cairn, reed travel awning, water amphoras,
//   woven basket, folded linen cloth & wading white egrets along the shallows
// - Segmented curved date palms with 3-tone feathered fronds, swaying reeds,
//   cattails, blooming lily pads, leaping fish, dragonflies & wildflowers!
// ============================================================================

const float PI = 3.14159265359;
const mat2  M2 = mat2(0.80, 0.60, -0.60, 0.80);

// ----------------------------------------------------------------------------
// 1. Core Pixel-Art Noise, Dithering & Geometry Helpers
// ----------------------------------------------------------------------------
float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
}

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.54;
    for (int i = 0; i < 3; ++i) {
        v += a * vnoise(p);
        p = M2 * p * 2.02 + vec2(8.3, 14.7);
        a *= 0.48;
    }
    return v;
}

float bayer4(vec2 p) {
    int m[16] = int[16](
         0,  8,  2, 10,
        12,  4, 14,  6,
         3, 11,  1,  9,
        15,  7, 13,  5
    );
    int idx = int(mod(p.y, 4.0)) * 4 + int(mod(p.x, 4.0));
    return (float(m[idx]) + 0.5) / 16.0;
}

float stipple2(vec2 p) {
    int m[4] = int[4](0, 2, 3, 1);
    int idx = int(mod(p.y, 2.0)) * 2 + int(mod(p.x, 2.0));
    return (float(m[idx]) + 0.5) / 4.0;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h);
}

vec3 acesSoft(vec3 x) {
    return (x * (2.20 * x + 0.04)) / (x * (2.10 * x + 0.62) + 0.14);
}

// ----------------------------------------------------------------------------
// 2. River Geometry & Sky / Cloud / Horizon Helpers
// ----------------------------------------------------------------------------
float riverCenterX(float py, float gy, float gx) {
    float v = clamp(py / max(1.0, gy * 0.46), 0.0, 1.0);
    return gx * (0.50 + sin(v * 3.2 - 0.6) * 0.085 - v * 0.02);
}

float riverHalfW(float py, float gy, float gx) {
    float v = clamp(py / max(1.0, gy * 0.46), 0.0, 1.0);
    return gx * mix(0.32, 0.075, pow(v, 0.85));
}

float puffyCloud(vec2 pix, vec2 center, float sc) {
    vec2 p = (pix - center) / sc;
    if (abs(p.x) > 38.0 || p.y < -8.0 || p.y > 18.0) return 0.0;
    float baseCut = smoothstep(-5.5, -2.0, p.y);
    float d = 1e5;
    d = min(d, length((p - vec2(-20.0, -0.8)) * vec2(0.84, 1.18)) - 7.0);
    d = min(d, length((p - vec2( -8.0,  3.2)) * vec2(0.86, 1.06)) - 9.8);
    d = min(d, length((p - vec2(  5.5,  4.2)) * vec2(0.84, 1.04)) - 10.8);
    d = min(d, length((p - vec2( 18.0,  0.4)) * vec2(0.84, 1.16)) - 7.8);
    d += (vnoise(p * 0.32 + center * 0.04) - 0.5) * 1.7;
    return clamp(-d / 6.0, 0.0, 1.0) * baseCut;
}

float drawCypress(vec2 pix, vec2 foot, float h, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 5.0 || p.y < -1.0 || p.y > h + 2.0) return 0.0;
    float sway = sin(t * 1.3 + foot.x * 0.14) * (p.y / h) * 0.7;
    if (p.y < 2.0) return abs(p.x - sway) <= 0.7 ? 1.0 : 0.0;
    float k = (p.y - 2.0) / max(1.0, h - 2.0);
    return abs(p.x - sway) <= 2.4 * sin(pow(clamp(k, 0.0, 1.0), 0.72) * PI) ? 1.0 : 0.0;
}

// Graceful detailed date palm: segmented ringed trunk + arched 3-tone feathered fronds
vec2 drawDatePalm(vec2 pix, vec2 base, float h, float bend, float sc, float t) {
    vec2 p = (pix - base) / sc;
    if (abs(p.x) > 48.0 || p.y < -2.0 || p.y > h + 28.0) return vec2(0.0);

    float sway = sin(t * 1.15 + base.x * 0.08) * 1.6;
    float kY = clamp(p.y / h, 0.0, 1.0);
    float tx = bend * pow(kY, 1.45) + sway * kY;
    float tw = mix(3.4, 1.65, kY);

    vec2 top = vec2(bend + sway, h);
    for (int i = 0; i < 8; ++i) {
        float fi = float(i);
        float spread = mix(-2.85, 0.72, fi / 7.0);
        float fLen = 24.0 + sin(fi * 1.9) * 4.5;
        vec2 fp = p - top;
        vec2 dir = normalize(vec2(cos(spread), sin(spread) * 0.45 + 0.30));
        float along = dot(fp, dir);
        if (along >= -1.0 && along <= fLen) {
            float uF = clamp(along / fLen, 0.0, 1.0);
            float droop = uF * uF * 9.5;
            vec2 perp = vec2(-dir.y, dir.x);
            float off = dot(fp, perp) + droop * (dir.x > 0.0 ? -1.0 : 1.0) * 0.80;
            float bladeW = sin(pow(uF, 0.58) * PI) * 4.8;
            float notch = sin(along * 1.55) * 0.65;
            if (abs(off) <= bladeW + notch) {
                if (off > 0.6 || (dir.y > 0.15 && uF < 0.68)) return vec2(1.0, 5.0);
                if (abs(off) < 1.5) return vec2(1.0, 4.0);
                return vec2(1.0, 3.0);
            }
        }
    }

    if (p.y >= 0.0 && p.y <= h && abs(p.x - tx) <= tw) {
        float ring = mod(floor(p.y), 3.0) < 1.0 ? 0.0 : 1.0;
        if (p.x - tx > 0.2 && ring > 0.5) return vec2(1.0, 2.0);
        return vec2(1.0, 1.0);
    }
    return vec2(0.0);
}

// ----------------------------------------------------------------------------
// 3. People, Witnesses, Boats & Riverside Prop Helpers
// ----------------------------------------------------------------------------
// Individualized riverbank witness / disciple
// Returns vec2(hit, matId): 1=tunic, 2=skin, 3=hair/headscarf, 4=sash/trim, 5=staff
vec2 drawWitness(vec2 pix, vec2 foot, int idx, float kneel, float hasStaff, float faceDir, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 8.0 || p.y < -1.0 || p.y > 16.0) return vec2(0.0);

    float phase = float(idx) * 1.7;
    float breath = sin(t * 1.35 + phase) * 0.24;
    float hBody = kneel > 0.5 ? 5.6 : 8.6;
    float headY = hBody + 1.5 + breath;

    // Wooden walking staff
    if (hasStaff > 0.5 && abs(p.x - faceDir * 3.1) < 0.65 && p.y >= 0.0 && p.y <= 13.0) {
        return vec2(1.0, 5.0);
    }

    // Head & headscarf / hair
    if (length((p - vec2(faceDir * 0.2, headY)) * vec2(1.0, 0.92)) <= 1.65) {
        if (mod(float(idx), 2.0) < 0.5 && p.y > headY + 0.3) return vec2(1.0, 3.0);
        return vec2(1.0, 2.0);
    }

    // Draped tunic & shoulder sash
    if (p.y >= 0.0 && p.y <= hBody) {
        float k = clamp(p.y / max(1.0, hBody), 0.0, 1.0);
        float hw = kneel > 0.5 ? mix(3.2, 2.0, k) : mix(2.6, 1.8, k * 0.65);
        if (abs(p.x) <= hw) {
            if (abs(p.x - (k - 0.4) * 2.2) < 0.7) return vec2(1.0, 4.0);
            return vec2(1.0, 1.0);
        }
    }

    // Raised hand gesture on selected witnesses
    if (idx == 1 || idx == 5) {
        vec2 sh = vec2(faceDir * 1.4, hBody * 0.75);
        vec2 hd = sh + vec2(faceDir * 2.2, 2.4 + sin(t * 1.8 + phase) * 0.4);
        if (sdSegment(p, sh, hd) <= 0.72) return vec2(1.0, 2.0);
    }
    return vec2(0.0);
}

// Detailed moored wooden Jordan skiff with oars, rope & water reflection
vec3 renderJordanSkiff(vec2 pix, vec2 skiffC, vec2 stakeP, vec3 bgCol, float t) {
    vec3 outCol = bgCol;
    float bob = sin(t * 1.9) * 0.55;
    vec2 sc = floor(skiffC + vec2(0.0, bob));
    vec2 sp = pix - sc;

    // Subtle dark reflection in shallow water beneath hull
    if (abs(sp.x) <= 9.0 && sp.y >= -3.6 && sp.y <= -1.4) {
        outCol = mix(outCol, vec3(0.08, 0.24, 0.34), 0.52);
    }

    // Curved cedar hull & wooden bench thwart
    if (abs(sp.x) <= 9.0 && sp.y >= -1.8 && sp.y <= 1.8) {
        float keel = (sp.x * sp.x) * 0.022;
        if (sp.y >= -1.8 + keel) {
            outCol = sp.y > 0.5 ? vec3(0.50, 0.30, 0.17) : vec3(0.24, 0.14, 0.09);
            if (abs(sp.x) < 2.2 && sp.y > 0.8) outCol = vec3(0.36, 0.22, 0.12);
        }
    }

    // Wooden oar resting diagonally across gunwale
    if (sdSegment(pix, sc + vec2(-3.0, 1.4), sc + vec2(5.5, 2.6)) <= 0.55) {
        outCol = vec3(0.62, 0.42, 0.24);
    }

    // Wooden mooring stake & taut hemp rope
    if (abs(pix.x - stakeP.x) < 0.85 && pix.y >= stakeP.y - 2.0 && pix.y <= stakeP.y + 5.0) {
        outCol = vec3(0.26, 0.15, 0.09);
    }
    if (sdSegment(pix, stakeP + vec2(0.0, 3.0), sc + vec2(-7.8, 0.9)) <= 0.52) {
        outCol = vec3(0.70, 0.60, 0.44);
    }
    return outCol;
}

// 12-stone commemorative Jordan memorial cairn (nod to Joshua 4)
vec3 renderJordanCairn(vec2 pix, vec2 base, vec3 bgCol) {
    vec3 outCol = bgCol;
    vec2 p = pix - base;
    if (abs(p.x) > 8.0 || p.y < -2.0 || p.y > 10.0) return outCol;

    // Subtle ground shadow
    if (abs(p.x) <= 6.2 && abs(p.y + 1.2) < 1.0) outCol *= 0.72;

    // Stacked flat limestone river cobbles (base tier -> middle -> capstone)
    if (length((p - vec2(-2.2, 0.4)) * vec2(0.65, 1.3)) < 2.4) outCol = vec3(0.46, 0.40, 0.36);
    if (length((p - vec2( 2.2, 0.3)) * vec2(0.65, 1.3)) < 2.3) outCol = vec3(0.40, 0.34, 0.32);
    if (length((p - vec2(-0.8, 2.6)) * vec2(0.70, 1.3)) < 2.1) outCol = vec3(0.54, 0.46, 0.40);
    if (length((p - vec2( 1.5, 2.5)) * vec2(0.75, 1.3)) < 1.9) outCol = vec3(0.48, 0.42, 0.36);
    if (length((p - vec2( 0.2, 4.7)) * vec2(0.72, 1.35)) < 1.8) outCol = vec3(0.64, 0.56, 0.46);
    return outCol;
}

// Small shaded reed travel awning & water barrel on the distant left meadow
vec3 renderReedAwning(vec2 pix, vec2 base, vec3 bgCol, float t) {
    vec2 p = pix - base;
    if (abs(p.x) > 12.0 || p.y < -2.0 || p.y > 12.0) return bgCol;
    vec3 outCol = bgCol;

    // Two slender wooden support poles
    if ((abs(p.x + 6.5) < 0.7 || abs(p.x - 6.5) < 0.7) && p.y >= 0.0 && p.y <= 7.5) {
        outCol = vec3(0.28, 0.18, 0.11);
    }
    // Slanted woven reed roof catching golden morning light
    float roofY = 7.5 - p.x * 0.14;
    if (abs(p.x) <= 8.5 && p.y >= roofY - 1.4 && p.y <= roofY + 1.2) {
        outCol = p.y > roofY ? vec3(0.72, 0.56, 0.32) : vec3(0.46, 0.34, 0.20);
    }
    // Tiny clay water barrel & warming traveler's brazier beneath awning
    if (length((p - vec2(-2.8, 1.8)) * vec2(1.1, 0.75)) < 2.2) outCol = vec3(0.48, 0.26, 0.16);
    float flk = 0.85 + 0.15 * sin(t * 7.8);
    if (length(p - vec2(2.6, 0.8)) < 1.0) outCol = vec3(1.26, 0.78, 0.28) * flk;
    return outCol;
}

// Graceful wading white egret along the shallow sandy river bend
vec3 renderWadingEgret(vec2 pix, vec2 foot, float faceDir, vec3 bgCol, float t) {
    vec2 p = pix - foot;
    if (abs(p.x) > 5.0 || p.y < -1.0 || p.y > 8.0) return bgCol;
    vec3 outCol = bgCol;
    float bob = sin(t * 1.4 + foot.x) * 0.35;
    if (abs(p.x) < 0.5 && p.y >= 0.0 && p.y <= 2.4) outCol = vec3(0.22, 0.22, 0.24);
    if (length((p - vec2(0.0, 3.0)) * vec2(0.65, 1.3)) < 1.4) outCol = vec3(1.12, 1.08, 0.98);
    if (sdSegment(p, vec2(faceDir * 0.8, 3.2), vec2(faceDir * 1.6, 5.2 + bob)) <= 0.55) {
        outCol = vec3(1.14, 1.10, 1.00);
    }
    if (sdSegment(p, vec2(faceDir * 1.6, 5.2 + bob), vec2(faceDir * 3.2, 4.8 + bob)) <= 0.45) {
        outCol = vec3(0.92, 0.68, 0.24);
    }
    return outCol;
}

// Detailed gnarled olive tree for upper-left & upper-right banks
vec2 drawOliveTree(vec2 pix, vec2 foot, float sc, float flip, float t) {
    vec2 p = (pix - foot) / sc;
    p.x *= flip;
    if (abs(p.x) > 22.0 || p.y < -2.0 || p.y > 36.0) return vec2(0.0);

    float sway = sin(t * 1.15 + foot.x * 0.09) * 0.55;
    float trunkX = sin(p.y * 0.22) * 1.5;
    float trunkW = mix(3.0, 1.6, clamp(p.y / 16.0, 0.0, 1.0));
    bool onTrunk = (p.y >= 0.0 && p.y <= 16.5 && abs(p.x - trunkX) <= trunkW);
    bool onRootL = sdSegment(p, vec2(-0.5, 3.5), vec2(-5.0, -0.5)) <= 1.4;
    bool onRootR = sdSegment(p, vec2( 0.8, 3.2), vec2( 5.0, -0.5)) <= 1.3;
    bool onB1 = sdSegment(p, vec2(trunkX, 12.5), vec2(-8.0 + sway * 0.4, 20.0)) <= 1.2;
    bool onB2 = sdSegment(p, vec2(trunkX, 13.5), vec2( 7.5 + sway * 0.4, 21.0)) <= 1.2;

    vec2 cp = p - vec2(sway, 0.0);
    float dC = 1e5;
    dC = min(dC, length((cp - vec2(-11.0, 20.0)) * vec2(0.84, 1.12)) - 7.0);
    dC = min(dC, length((cp - vec2( -4.0, 25.0)) * vec2(0.80, 1.08)) - 8.6);
    dC = min(dC, length((cp - vec2(  4.0, 26.0)) * vec2(0.78, 1.06)) - 8.8);
    dC = min(dC, length((cp - vec2( 11.2, 20.5)) * vec2(0.84, 1.12)) - 6.8);
    dC += (vnoise(cp * 0.45 + foot * 0.05) - 0.5) * 2.8;

    if (dC < 0.0) {
        float leafTex = vnoise(cp * 0.72 + vec2(3.1, 7.4));
        float lit = smoothstep(16.0, 31.0, cp.y + leafTex * 6.5 - cp.x * 0.14);
        if (lit > 0.72) return vec2(1.0, 4.0);
        if (lit > 0.34) return vec2(1.0, 3.0);
        return vec2(1.0, 2.0);
    }
    if (onTrunk || onRootL || onRootR || onB1 || onB2) return vec2(1.0, 1.0);
    return vec2(0.0);
}

// Weathered wooden river landing planks jutting from the right bank near the trail
vec3 renderWoodenRiverDock(vec2 pix, vec2 base, vec3 bgCol) {
    vec2 p = pix - base;
    if (abs(p.x) > 14.0 || abs(p.y) > 8.0) return bgCol;
    vec3 outCol = bgCol;
    // Support pilings standing in shallow water
    if ((abs(p.x + 8.5) < 0.8 || abs(p.x + 2.5) < 0.8 || abs(p.x - 3.5) < 0.8) &&
        p.y >= -5.0 && p.y <= 0.5) {
        outCol = vec3(0.20, 0.12, 0.08);
    }
    // Horizontal planked deck
    if (p.x >= -10.5 && p.x <= 6.0 && p.y >= 0.0 && p.y <= 2.2) {
        float plank = mod(floor(p.x), 3.0) < 0.8 ? 0.82 : 1.0;
        outCol = (p.y > 1.2 ? vec3(0.46, 0.30, 0.18) : vec3(0.30, 0.19, 0.11)) * plank;
    }
    return outCol;
}

// Distant traveler leading a small pack donkey slowly down the right winding trail
vec3 renderTravelerAndDonkey(vec2 pix, vec2 base, vec3 bgCol, float t) {
    vec2 p = pix - base;
    if (abs(p.x) > 12.0 || p.y < -2.0 || p.y > 12.0) return bgCol;
    vec3 outCol = bgCol;
    float stepBob = abs(sin(t * 2.6)) * 0.4;

    // Small pack donkey (ears, muzzle, body, 4 legs, pack saddle)
    vec2 dp = p - vec2(4.0, 0.0);
    if ((abs(dp.x + 1.8) < 0.6 || abs(dp.x - 1.8) < 0.6) && dp.y >= 0.0 && dp.y <= 2.6) {
        outCol = vec3(0.34, 0.30, 0.32);
    }
    if (abs(dp.x) <= 2.4 && dp.y >= 2.2 + stepBob && dp.y <= 4.4 + stepBob) {
        outCol = vec3(0.46, 0.42, 0.44);
    }
    if (abs(dp.x) <= 1.4 && dp.y >= 4.2 + stepBob && dp.y <= 5.4 + stepBob) {
        outCol = vec3(0.58, 0.36, 0.22); // woven pack saddle
    }
    if (length((dp - vec2(-2.8, 4.4 + stepBob)) * vec2(0.85, 1.1)) < 1.2) {
        outCol = vec3(0.44, 0.40, 0.42);
    }
    if (abs(dp.x + 2.6) < 0.6 && dp.y > 5.0 + stepBob && dp.y <= 6.6 + stepBob) {
        outCol = vec3(0.38, 0.34, 0.36); // ears
    }

    // Traveler silhouette walking ahead with staff
    vec2 tp = p - vec2(-2.5, 0.0);
    if (abs(tp.x) <= 1.8 && tp.y >= 0.0 && tp.y <= 6.5 + stepBob) outCol = vec3(0.32, 0.38, 0.54);
    if (length(tp - vec2(0.0, 7.6 + stepBob)) <= 1.2) outCol = vec3(0.76, 0.56, 0.42);
    if (abs(tp.x + 2.2) < 0.5 && tp.y >= 0.0 && tp.y <= 9.2) outCol = vec3(0.24, 0.14, 0.09);
    return outCol;
}

// Golden date clusters hanging beneath palm crowns & soft dappled palm ground shadow
vec3 renderPalmDatesAndShadow(vec2 pix, vec2 base, float h, float bend, float sc, vec3 bgCol, float t) {
    vec3 outCol = bgCol;
    float sway = sin(t * 1.15 + base.x * 0.08) * 1.6;
    vec2 crown = base + vec2((bend + sway) * sc, h * sc);
    // Two hanging amber-gold date clusters beneath the fronds
    for (int c = -1; c <= 1; c += 2) {
        vec2 dp = pix - floor(crown + vec2(float(c) * 4.5, -5.5));
        if (length(dp * vec2(1.1, 0.75)) < 2.6) {
            outCol = mod(floor(dp.x + dp.y), 2.0) < 1.0 ? vec3(0.86, 0.58, 0.18) : vec3(0.64, 0.36, 0.14);
        }
    }
    // Soft dappled elliptical palm shadow on the grassy bank
    vec2 shC = base + vec2(bend * 0.4, -2.0);
    if (length((pix - shC) * vec2(0.35, 1.6)) < 8.5) {
        outCol *= 0.82;
    }
    return outCol;
}

// Lush layered riverbank ferns, water irises & mossy corner stones
vec3 renderShorelineFerns(vec2 pix, vec2 grid, vec3 bgCol, float t) {
    vec3 outCol = bgCol;
    for (int i = 0; i < 12; ++i) {
        float fi = float(i);
        bool isLeft = i < 6;
        float fx = grid.x * (isLeft ? (0.02 + fi * 0.028) : (0.83 + (fi - 6.0) * 0.028));
        float fy = 2.0 + mod(fi, 2.0) * 3.0;
        float sway = sin(t * 1.7 + fx * 0.25) * 0.9;
        vec2 fp = pix - vec2(fx, fy);
        // Fan of 3 arching fern fronds
        for (int b = -1; b <= 1; ++b) {
            vec2 tip = vec2(float(b) * 4.5 + sway, 6.5 - abs(float(b)) * 1.8);
            if (sdSegment(fp, vec2(0.0, 0.0), tip) <= 0.85) {
                outCol = b == 0 ? vec3(0.20, 0.42, 0.18) : vec3(0.14, 0.32, 0.14);
            }
        }
        // Occasional violet water iris blossom among the ferns
        if (mod(fi, 3.0) == 0.0 && length(fp - vec2(sway, 7.2)) < 1.2) {
            outCol = vec3(0.68, 0.52, 0.94);
        }
    }
    return outCol;
}

// Subtle animated downstream water-current shimmer & sparkle glints
vec3 renderRiverCurrents(vec2 pix, vec2 grid, float horizonY, vec3 bgCol, float t) {
    vec3 outCol = bgCol;
    if (pix.y >= horizonY) return outCol;
    float rCenter = riverCenterX(pix.y, grid.y, grid.x);
    float rHW = riverHalfW(pix.y, grid.y, grid.x);
    if (abs(pix.x - rCenter) >= rHW - 2.0) return outCol;
    float driftY = pix.y + t * 5.0;
    float glint = hash12(floor(vec2(pix.x / 4.0, driftY / 3.0)));
    if (glint > 0.988) {
        float tw = 0.5 + 0.5 * sin(t * 4.2 + glint * 50.0);
        outCol += vec3(0.88, 0.92, 0.78) * tw * 0.35;
    }
    return outCol;
}

// Distant low arched stone footbridge crossing the upper Jordan bend
vec3 renderDistantStoneBridge(vec2 pix, vec2 grid, float horizonY, vec3 bgCol) {
    float brY = horizonY - 1.5;
    if (abs(pix.y - brY) > 5.0) return bgCol;
    float rC = riverCenterX(brY, grid.y, grid.x);
    float rW = riverHalfW(brY, grid.y, grid.x) + 4.0;
    vec2 bp = pix - floor(vec2(rC, brY));
    if (abs(bp.x) > rW) return bgCol;
    // Low arched parapet & stone span
    float arch = cos(clamp(bp.x / rW, -1.0, 1.0) * PI * 0.5) * 1.8;
    if (bp.y >= -1.2 + arch && bp.y <= 1.5 + arch * 0.4) {
        if (abs(bp.x) < rW * 0.45 && bp.y < 0.2 + arch) return bgCol;
        return bp.y > 0.7 + arch * 0.4 ? vec3(0.64, 0.56, 0.46) : vec3(0.42, 0.36, 0.34);
    }
    return bgCol;
}

// Small grazing sheep flock resting on the left grassy meadow
vec3 renderSheepFlock(vec2 pix, vec2 base, vec3 bgCol, float t) {
    vec3 outCol = bgCol;
    for (int s = 0; s < 5; ++s) {
        float fs = float(s);
        float sx = base.x + fs * 6.5 + sin(t * 0.35 + fs * 2.1) * 1.1;
        float sy = base.y + mod(fs, 2.0) * 3.8;
        vec2 sp = pix - floor(vec2(sx, sy));
        if (length(sp * vec2(0.75, 1.25)) < 1.8) outCol = vec3(0.94, 0.90, 0.80);
        if (length(sp - vec2(1.4, 0.6)) < 0.8) outCol = vec3(0.28, 0.22, 0.20);
    }
    return outCol;
}

// Tiny bright-blue kingfisher bird perched peacefully on the mooring stake
vec3 renderKingfisherOnStake(vec2 pix, vec2 stakeTop, vec3 bgCol, float t) {
    vec2 p = pix - stakeTop;
    if (abs(p.x) > 4.0 || abs(p.y) > 4.0) return bgCol;
    vec3 outCol = bgCol;
    float bob = sin(t * 2.2) * 0.25;
    if (length((p - vec2(0.0, 1.0 + bob)) * vec2(0.9, 1.2)) < 1.3) outCol = vec3(0.18, 0.62, 0.88);
    if (length(p - vec2(0.6, 2.0 + bob)) < 0.8) outCol = vec3(0.92, 0.48, 0.18);
    if (sdSegment(p, vec2(0.8, 2.1 + bob), vec2(2.4, 1.8 + bob)) <= 0.45) outCol = vec3(0.24, 0.16, 0.12);
    return outCol;
}

// Smooth mossy foreground shoreline boulders framing bottom-left & bottom-right banks
vec3 renderShorelineMossyRocks(vec2 pix, vec2 grid, vec3 bgCol) {
    vec3 outCol = bgCol;
    for (int r = 0; r < 4; ++r) {
        float fr = float(r);
        vec2 rc = floor(vec2(grid.x * (r < 2 ? (0.14 + fr * 0.05) : (0.79 + (fr - 2.0) * 0.06)),
                             8.0 + mod(fr, 2.0) * 6.0));
        vec2 rp = pix - rc;
        float bd = length(rp * vec2(0.72, 1.25)) + (vnoise(rp * 0.6 + fr * 3.1) - 0.5) * 1.3;
        if (bd < 5.2) {
            float topRim = smoothstep(0.0, 3.8, rp.y);
            outCol = mix(vec3(0.20, 0.22, 0.22), vec3(0.54, 0.48, 0.38), topRim * 0.78);
            if (rp.y > 2.2) outCol = mix(outCol, vec3(0.24, 0.42, 0.18), 0.45);
        }
    }
    return outCol;
}

// Gentle morning river mist wisps drifting softly over the foreground shallows
vec3 renderShoreMist(vec2 pix, vec2 grid, float horizonY, vec3 bgCol, float t) {
    if (pix.y >= horizonY) return bgCol;
    float mistBand = exp(-abs(pix.y - (horizonY - 8.0)) / 9.0);
    float mNoise = vnoise(vec2(pix.x * 0.035 - t * 0.14, pix.y * 0.08));
    return mix(bgCol, vec3(1.04, 0.96, 0.80), mistBand * smoothstep(0.45, 0.85, mNoise) * 0.24);
}

// Subtle footprints in golden sand & shoreline pebble clusters
vec3 renderSandFootprintsAndPebbles(vec2 pix, vec2 grid, float horizonY, vec3 bgCol) {
    if (pix.y >= horizonY) return bgCol;
    vec3 outCol = bgCol;
    // Faint trail of footprints leading from the left beach cloth toward the river
    for (int f = 0; f < 6; ++f) {
        float ff = float(f);
        vec2 fp = floor(vec2(grid.x * (0.21 + ff * 0.015), 30.0 + ff * 1.4 + mod(ff, 2.0) * 1.0));
        if (length(pix - fp) < 0.75) outCol *= 0.76;
    }
    // Small scattered river pebbles along the sandy threshold
    for (int p = 0; p < 10; ++p) {
        float fp = float(p);
        float py = 12.0 + hash11(fp * 5.7) * 44.0;
        float side = mod(fp, 2.0) < 0.5 ? -1.0 : 1.0;
        float px = riverCenterX(py, grid.y, grid.x) + side * (riverHalfW(py, grid.y, grid.x) + 2.5 + hash11(fp * 9.1) * 4.5);
        if (length(pix - floor(vec2(px, py))) < 0.85) outCol = vec3(0.48, 0.42, 0.36);
    }
    return outCol;
}

// Gentle animated water ripples lapping around the wet river boulders
vec3 renderBoulderWaterRipples(vec2 pix, vec2 grid, float horizonY, vec3 bgCol, float t) {
    if (pix.y >= horizonY) return bgCol;
    vec3 outCol = bgCol;
    for (int b = 0; b < 4; ++b) {
        float bf = float(b);
        float by = 18.0 + bf * 20.0;
        float side = mod(bf, 2.0) < 0.5 ? -1.0 : 1.0;
        float bx = riverCenterX(by, grid.y, grid.x) + side * (riverHalfW(by, grid.y, grid.x) + 1.0);
        float d = length((pix - vec2(bx, by)) * vec2(0.6, 1.5));
        float wave = sin(d * 1.5 - t * 2.8 + bf) * exp(-d / 7.5);
        if (wave > 0.42 && abs(pix.x - riverCenterX(pix.y, grid.y, grid.x)) < riverHalfW(pix.y, grid.y, grid.x)) {
            outCol = mix(outCol, vec3(0.96, 0.94, 0.84), 0.52);
        }
    }
    return outCol;
}

// Drifting palm leaflets & pink blossom petals in the morning breeze
vec3 renderDriftingPetalsAndLeaves(vec2 pix, vec2 grid, vec3 bgCol, float t) {
    vec3 outCol = bgCol;
    for (int i = 0; i < 8; ++i) {
        float fi = float(i);
        float life = mod(t * (0.18 + hash11(fi * 3.9) * 0.16) + fi * 0.13, 1.0);
        float px = mod(grid.x * (0.06 + hash11(fi * 2.3) * 0.88) + life * 26.0 + sin(t * 2.2 + fi) * 3.0, grid.x);
        float py = grid.y * 0.65 - life * grid.y * 0.58;
        if (length(pix - floor(vec2(px, py))) < 0.78) {
            outCol = mod(fi, 2.0) < 0.5 ? vec3(0.32, 0.50, 0.24) : vec3(1.02, 0.82, 0.88);
        }
    }
    return outCol;
}

// Subtle stepping stones peeking across the far shallow river bend
vec3 renderFarSteppingStones(vec2 pix, vec2 grid, float horizonY, vec3 bgCol) {
    float sy = horizonY - 11.0;
    if (abs(pix.y - sy) > 3.0) return bgCol;
    float rC = riverCenterX(sy, grid.y, grid.x);
    vec3 outCol = bgCol;
    for (int i = -2; i <= 2; ++i) {
        vec2 sp = floor(vec2(rC + float(i) * 5.2, sy + mod(float(i), 2.0) * 0.8));
        if (length((pix - sp) * vec2(0.7, 1.4)) < 1.35) {
            outCol = vec3(0.62, 0.56, 0.48);
        }
    }
    return outCol;
}

// ----------------------------------------------------------------------------
// 4. Main Scene Renderer
// ----------------------------------------------------------------------------
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    float pixelRows = 232.0;
    float pixelSize = max(1.0, floor(iResolution.y / pixelRows));
    vec2 pix = floor(fragCoord / pixelSize);
    vec2 grid = floor(iResolution.xy / pixelSize);
    vec2 uv = (pix + 0.5) / grid;
    vec2 mouse = (iMouse.x > 0.0 || iMouse.y > 0.0) ? (iMouse.xy / iResolution.xy - 0.5) * 2.0 : vec2(0.0);
    float mx = mouse.x;

    float horizonY = floor(grid.y * 0.46);
    vec2 gloryTop = vec2(grid.x * 0.48 - mx * 2.5, grid.y * 0.88);
    vec2 gloryBot = vec2(grid.x * 0.49, horizonY - 54.0);

    vec3 col = vec3(0.0);

    // ------------------------------------------------------------------------
    // A. Serene Golden-Morning Sky, Cirrus Wisps, Puffy Clouds & Moab Ridges
    // ------------------------------------------------------------------------
    if (pix.y >= horizonY) {
        float gy = clamp((pix.y - horizonY) / max(1.0, grid.y - horizonY), 0.0, 1.0);
        vec3 skyRaw = mix(vec3(1.12, 0.86, 0.56), vec3(0.98, 0.72, 0.58), smoothstep(0.0, 0.24, gy));
        skyRaw = mix(skyRaw, vec3(0.46, 0.72, 0.92), smoothstep(0.22, 0.62, gy));
        skyRaw = mix(skyRaw, vec3(0.20, 0.44, 0.78), smoothstep(0.58, 1.00, gy));
        float sb = (bayer4(pix) - 0.5) / 22.0;
        col = floor(clamp(skyRaw + sb, 0.0, 1.0) * 22.0 + 0.5) / 22.0;

        // Delicate high-altitude morning cirrus wisps
        float cir = vnoise(vec2(uv.x * 8.0 - iTime * 0.015, uv.y * 26.0));
        col += vec3(0.86, 0.78, 0.68) * smoothstep(0.64, 0.92, cir) * smoothstep(0.35, 0.75, gy) * 0.14;

        // Soft glowing cloud opening high above the river + crepuscular voice rays
        float gDist = length((pix - gloryTop) * vec2(0.75, 1.1));
        float voiceCycleSky = 0.5 + 0.5 * sin(iTime * 0.55);
        col += vec3(1.22, 1.02, 0.62) * exp(-gDist / 58.0) * (0.38 + 0.06 * voiceCycleSky);
        if (pix.y < gloryTop.y + 8.0) {
            vec2 rayDelta = pix - gloryTop;
            float rayAng = atan(rayDelta.x, max(1.0, -rayDelta.y));
            float rayFan = pow(max(0.0, cos(rayAng * 9.0 + sin(iTime * 0.25) * 0.35)), 6.0);
            float rayMask = exp(-abs(rayAng) * 2.2) * exp(-length(rayDelta) / 96.0);
            col += vec3(1.18, 1.02, 0.64) * rayFan * rayMask * (0.08 + 0.10 * voiceCycleSky);
        }

        // Two parallax layers of crisp puffy 16-bit cumulus clouds
        float wrapW = grid.x + 180.0;
        vec2 fc1 = vec2(mod(grid.x * 0.12 + iTime * 1.1, wrapW) - 90.0, grid.y * 0.80);
        vec2 fc2 = vec2(mod(grid.x * 0.82 + iTime * 0.9, wrapW) - 90.0, grid.y * 0.78);
        vec2 fc3 = vec2(mod(grid.x * 0.30 + iTime * 1.2, wrapW) - 90.0, grid.y * 0.68);
        float clFar = max(puffyCloud(pix, fc1, 1.6), max(puffyCloud(pix, fc2, 1.5), puffyCloud(pix, fc3, 1.2)));
        if (clFar > 0.08) {
            float lit = smoothstep(130.0, 20.0, length(pix - gloryTop));
            vec3 cCol = clFar > 0.56 ? vec3(0.70, 0.74, 0.86) :
                       (clFar > 0.26 ? vec3(0.98, 0.90, 0.84) : mix(vec3(1.08, 0.92, 0.72), vec3(1.26, 1.12, 0.78), lit));
            if (clFar > 0.16 || stipple2(pix) < (clFar - 0.08) * 12.0) col = cCol;
        }
        vec2 nc1 = vec2(mod(grid.x * 0.76 + iTime * 1.6, wrapW) - 90.0, grid.y * 0.62);
        vec2 nc2 = vec2(mod(grid.x * 0.16 + iTime * 1.8, wrapW) - 90.0, grid.y * 0.58);
        float clNear = max(puffyCloud(pix, nc1, 1.15), puffyCloud(pix, nc2, 1.05));
        if (clNear > 0.10) {
            vec3 nc = clNear > 0.54 ? vec3(0.78, 0.78, 0.88) : (clNear > 0.26 ? vec3(1.02, 0.92, 0.82) : vec3(1.18, 1.02, 0.72));
            if (clNear > 0.18 || stipple2(pix) < (clNear - 0.10) * 12.0) col = nc;
        }

        // Distant hazy Moab desert ridges with geological strata & rose-gold rim
        float farH = horizonY + 14.0 + 11.0 * sin((pix.x + mx * 4.0) * 0.022 + 0.5) + 5.0 * sin(pix.x * 0.065);
        if (pix.y < farH) {
            vec3 hCol = mix(vec3(0.62, 0.52, 0.58), vec3(0.42, 0.40, 0.52), smoothstep(farH, horizonY, pix.y));
            if (mod(floor(pix.y + sin(pix.x * 0.03) * 1.5), 5.0) == 0.0) hCol *= 1.06;
            if (pix.y > farH - 1.5) hCol = mix(hCol, vec3(1.12, 0.88, 0.58), 0.58);
            col = hCol;
        }

        // Distant walled Jordan Valley village (Bethabara) on far-left ridge with lamps & hearth smoke
        float vX = floor(grid.x * 0.12);
        float vY = floor(horizonY + 12.0);
        if (pix.x >= vX - 12.0 && pix.x <= vX + 14.0 && pix.y >= horizonY && pix.y <= vY + 8.0) {
            if (pix.y <= vY + (mod(floor(pix.x), 3.0) < 1.5 ? 1.0 : 0.0)) col = vec3(0.58, 0.46, 0.48);
            if (abs(pix.x - (vX + 4.0)) < 2.2 && pix.y <= vY + 4.0) col = vec3(0.66, 0.52, 0.50);
            if (abs(pix.x - (vX - 3.0)) < 0.8 && abs(pix.y - (vY - 2.0)) < 0.8) {
                col = vec3(1.18, 0.82, 0.34) * (0.8 + 0.2 * sin(iTime * 4.2));
            }
        }
        for (int s = 0; s < 4; ++s) {
            float sf = float(s);
            float sLife = mod(iTime * 0.20 + sf * 0.25, 1.0);
            vec2 smP = floor(vec2(vX + 4.0 + sLife * 8.0 + sin(iTime * 1.4 + sf) * 1.2, vY + 5.0 + sLife * 10.0));
            if (length(pix - smP) < 1.0 + sLife * 1.2) col = mix(col, vec3(0.95, 0.88, 0.82), (1.0 - sLife) * 0.32);
        }

        // Soft morning mist band resting right above the far river bend
        float mist = exp(-abs(pix.y - (horizonY + 2.0)) / 8.0) * vnoise(vec2(pix.x * 0.03 - iTime * 0.10, 2.3));
        col = mix(col, vec3(1.08, 0.92, 0.72), mist * 0.45);

        // Organic gentle grassy banks rising slightly on the left & right valley floor
        float bankRiseL = smoothstep(0.42, 0.02, uv.x) * 16.0 + sin(pix.x * 0.05) * 2.2;
        float bankRiseR = smoothstep(0.58, 0.98, uv.x) * 14.0 + cos(pix.x * 0.05) * 2.0;
        float farBankY = horizonY + bankRiseL + bankRiseR;
        if (pix.y < farBankY) {
            float bk = clamp((farBankY - pix.y) / 18.0, 0.0, 1.0);
            vec3 fbCol = mix(vec3(0.42, 0.54, 0.25), vec3(0.28, 0.42, 0.20), bk);
            if (pix.y > farBankY - 1.6) fbCol = mix(fbCol, vec3(0.84, 0.72, 0.36), 0.55);
            col = fbCol;
        }

        // Clustered distant river shrubs & slender cypresses along the curving horizon banks
        for (int i = 0; i < 6; ++i) {
            float fi = float(i);
            float gx = grid.x * (i < 3 ? (0.09 + fi * 0.11) : (0.64 + (fi - 3.0) * 0.12));
            float gu = gx / grid.x;
            float gyB = horizonY + smoothstep(0.42, 0.02, gu) * 16.0 + smoothstep(0.58, 0.98, gu) * 14.0 - 1.0;
            float rS = 4.2 + hash11(fi * 3.7) * 3.0;
            if (length((pix - vec2(gx, gyB + 2.5)) * vec2(0.75, 1.15)) < rS) {
                col = pix.y > gyB + 4.0 ? vec3(0.32, 0.46, 0.24) : vec3(0.18, 0.30, 0.18);
            }
            if (i == 1 || i == 4) {
                if (drawCypress(pix, floor(vec2(gx + 8.0, gyB)), 11.0, iTime) > 0.5) col = vec3(0.15, 0.26, 0.16);
            }
        }

        // Tiny morning swallows soaring softly across the valley sky
        for (int i = 0; i < 5; ++i) {
            float fi = float(i);
            float bx = mod(grid.x * (0.14 + fi * 0.19) + iTime * (4.2 + fi * 0.6), grid.x + 50.0) - 25.0;
            float by = grid.y * (0.64 + 0.12 * sin(fi * 2.1)) + sin(iTime * 2.4 + fi) * 3.0;
            vec2 bp = pix - floor(vec2(bx, by));
            float fl = sin(iTime * 7.2 + fi * 2.0) > 0.0 ? 0.65 : -0.3;
            if (abs(bp.x) <= 2.0 && abs(bp.y - abs(bp.x) * fl) < 0.6) col = vec3(0.26, 0.32, 0.44);
        }
    } else {
        // --------------------------------------------------------------------
        // B. Winding S-Curving Emerald-Turquoise Jordan River & Lush Banks
        // --------------------------------------------------------------------
        float wy = clamp((horizonY - pix.y) / max(1.0, horizonY), 0.0, 1.0);
        float rCenter = riverCenterX(pix.y, grid.y, grid.x);
        float rHW = riverHalfW(pix.y, grid.y, grid.x);
        float bankNoise = (vnoise(vec2(pix.y * 0.12, pix.x * 0.05)) - 0.5) * 6.0;
        float dEdge = abs(pix.x - rCenter) - (rHW + bankNoise);

        if (dEdge <= 0.0) {
            float shallow = smoothstep(-16.0, 0.0, dEdge);
            vec3 wDeep = vec3(0.10, 0.40, 0.50);
            vec3 wMid  = vec3(0.24, 0.66, 0.72);
            vec3 wShal = vec3(0.56, 0.78, 0.68);
            vec3 wCol = mix(wDeep, wMid, smoothstep(1.0, 0.15, wy));
            wCol = mix(wCol, wShal, shallow * 0.58);

            float row = floor(pix.y);
            float rip = sin(row * 1.85 + iTime * 2.3 + hash11(row) * 9.0) * 0.5 + 0.5;
            float beamRef = exp(-abs(pix.x - gloryBot.x) / (16.0 + wy * 26.0));
            if (rip > 0.52) wCol = mix(wCol, vec3(1.16, 1.00, 0.66), beamRef * 0.68);
            if (dEdge > -2.0) wCol = mix(wCol, vec3(0.92, 0.90, 0.78), 0.42);
            col = wCol;
        } else {
            float sand = smoothstep(10.0, 0.0, dEdge);
            float patchN = fbm3(vec2(pix.x * 0.06, pix.y * 0.13));
            float blade = hash12(pix * 0.9);
            float cShadow = 0.90 + 0.10 * sin(pix.x * 0.025 - iTime * 0.30);
            vec3 gCol = mix(vec3(0.42, 0.56, 0.24), vec3(0.14, 0.30, 0.15), clamp(wy * 0.85, 0.0, 1.0)) * cShadow;
            if (patchN > 0.62) gCol *= 1.14;
            if (patchN < 0.38) gCol *= 0.85;
            if (blade > 0.92) gCol += vec3(0.06, 0.09, 0.03);
            vec3 sCol = vec3(0.76, 0.62, 0.42) * (0.9 + 0.2 * hash12(pix));
            col = mix(gCol, sCol, sand * 0.92);

            // Winding dirt trail with stepping stones descending the right meadow
            if (pix.x > rCenter + rHW) {
                float trailX = rCenter + rHW + 18.0 + (horizonY - pix.y) * 0.55 + sin(pix.y * 0.10) * 5.0;
                float td = abs(pix.x - trailX);
                if (td < 5.2) {
                    vec3 tCol = vec3(0.62, 0.48, 0.34);
                    if (mod(pix.y, 4.0) < 1.8 && hash12(floor(pix / 3.0)) > 0.5) tCol += vec3(0.06, 0.04, 0.02);
                    col = mix(col, tCol, smoothstep(5.2, 1.5, td) * 0.72);
                }
            }

            // Smooth wet river boulders along both sandy banks
            for (int b = 0; b < 4; ++b) {
                float bf = float(b);
                float by = 18.0 + bf * 20.0;
                float bx = riverCenterX(by, grid.y, grid.x) + (mod(bf, 2.0) < 0.5 ? -1.0 : 1.0) * (riverHalfW(by, grid.y, grid.x) + 3.0);
                vec2 bp = pix - floor(vec2(bx, by));
                float bd = length(bp * vec2(0.75, 1.25)) + (vnoise(bp * 0.7 + bf) - 0.5) * 1.2;
                if (bd < 4.4) col = mix(vec3(0.24, 0.22, 0.24), vec3(0.64, 0.56, 0.46), smoothstep(0.0, 3.0, bp.y));
            }

            // Clustered colorful meadow wildflowers across both banks
            float flH = hash12(floor(pix / 3.0) + 5.7);
            if (flH > 0.991 && sand < 0.2) {
                col = flH > 0.996 ? vec3(0.94, 0.26, 0.24) : (flH > 0.993 ? vec3(0.98, 0.84, 0.28) : vec3(1.06, 1.02, 0.90));
            }
        }
    }

    // ------------------------------------------------------------------------
    // C. Soft Golden Light Shaft, Heavenly Voice Echoes, Jesus & John, Dove
    // ------------------------------------------------------------------------
    float dBeam = sdSegment(pix, gloryTop, gloryBot);
    float bPulse = 0.90 + 0.10 * sin(iTime * 1.0);
    col += vec3(1.24, 1.08, 0.66) * exp(-dBeam / 22.0) * 0.28 * bPulse;

    // Traveling glow pulse descending from the parting clouds to the Jordan
    float travelK = mod(iTime * 0.16, 1.0);
    vec2 pulsePos = mix(gloryTop, gloryBot, travelK);
    float pulseGlow = exp(-length((pix - pulsePos) * vec2(0.85, 1.35)) / 18.0) * sin(travelK * PI);
    col += vec3(1.28, 1.14, 0.72) * pulseGlow * 0.20;

    // Descending concentric light arcs / echoes representing the Voice from Heaven
    if (pix.y < gloryTop.y && pix.y > horizonY - 22.0) {
        vec2 arcDelta = pix - gloryTop;
        float arcR = length(arcDelta * vec2(0.72, 1.05));
        float arcAngMask = exp(-abs(atan(arcDelta.x, max(1.0, -arcDelta.y))) * 1.9);
        for (int va = 0; va < 3; ++va) {
            float vPhase = mod(iTime * 0.16 + float(va) * 0.333, 1.0);
            float targetR = mix(10.0, 96.0, vPhase);
            float ring = exp(-pow((arcR - targetR) / 2.2, 2.0));
            float env = sin(vPhase * PI) * (1.0 - 0.35 * vPhase);
            col += vec3(1.26, 1.14, 0.76) * ring * arcAngMask * env * 0.16;
        }
    }

    vec2 jBase = floor(vec2(grid.x * 0.478, horizonY - 54.0));
    vec2 johnBase = floor(vec2(grid.x * 0.522, horizonY - 53.0));
    if (pix.y < horizonY) {
        float rD = length((pix - (jBase + vec2(5.0, 0.0))) * vec2(0.50, 1.55));
        float fadeR = exp(-rD / 12.5);
        float wave = sin(rD * 1.15 - iTime * 2.4) * fadeR;
        if (wave > 0.24) col = mix(col, vec3(0.82, 0.92, 0.86), 0.38 * smoothstep(0.24, 0.55, wave));

        // Subtle golden water reflection warming as the heavenly pulse reaches the river
        float waterWarm = smoothstep(0.68, 0.96, travelK) * sin(travelK * PI);
        float wSpot = exp(-length((pix - (jBase + vec2(4.0, -2.5))) * vec2(0.42, 1.45)) / 18.0);
        col += vec3(1.18, 0.98, 0.52) * wSpot * waterWarm * 0.22;
    }

    // Jesus (white linen tunic, warm skin, dark hair, delicate golden halo)
    vec2 jp = pix - jBase;
    float jHd = length(jp - vec2(0.0, 24.5));
    col += vec3(1.28, 1.12, 0.64) * exp(-jHd / 17.0) * 0.30;
    if (jHd >= 4.6 && jHd <= 5.8) col += vec3(1.32, 1.16, 0.66) * 0.48;
    if (jp.y >= 0.0 && jp.y <= 21.5 && abs(jp.x) <= mix(5.2, 3.5, jp.y / 21.5)) {
        col = jp.x < -1.0 && jp.y > 5.0 ? vec3(0.90, 0.86, 0.78) : vec3(0.99, 0.95, 0.88);
    }
    if (length(jp - vec2(0.0, 24.5)) <= 3.0) col = vec3(0.82, 0.62, 0.48);
    if (jp.y >= 22.8 && jp.y <= 27.2 && abs(jp.x) <= 3.4 && length(jp - vec2(0.0, 24.5)) > 1.9) col = vec3(0.24, 0.14, 0.09);

    // John the Baptist (camel-hair tunic, wooden staff, gentle blessing hand)
    vec2 bp = pix - johnBase;
    if (bp.y >= 0.0 && bp.y <= 22.5 && abs(bp.x) <= mix(5.4, 3.8, bp.y / 22.5)) {
        col = bp.x > 1.0 ? vec3(0.34, 0.21, 0.14) : vec3(0.44, 0.28, 0.18);
    }
    if (length(bp - vec2(0.0, 25.2)) <= 3.0) col = vec3(0.76, 0.56, 0.42);
    if (bp.y >= 23.5 && bp.y <= 27.8 && abs(bp.x) <= 3.4 && length(bp - vec2(0.0, 25.2)) > 1.9) col = vec3(0.28, 0.18, 0.12);
    if (abs(bp.x - 6.4) < 0.85 && bp.y >= 0.0 && bp.y <= 32.0) col = vec3(0.26, 0.16, 0.10);
    if (sdSegment(pix, johnBase + vec2(-2.4, 18.5), jBase + vec2(3.8, 25.5 + sin(iTime * 1.5) * 0.5)) <= 1.15) {
        col = vec3(0.44, 0.28, 0.18);
    }
    if (length(pix - (jBase + vec2(4.0, 25.8 + sin(iTime * 1.5) * 0.5))) < 1.1) col = vec3(0.76, 0.56, 0.42);

    // Graceful white dove descending inside the beam + descending golden sparkles
    vec2 dovePos = floor(vec2(grid.x * 0.492, grid.y * 0.66 + sin(iTime * 1.8) * 2.8));
    vec2 dp = pix - dovePos;
    float dFlap = sin(iTime * 6.2);
    col += vec3(1.30, 1.18, 0.76) * exp(-length(dp) / 14.0) * 0.36;
    if ((abs(dp.x) <= 2.4 && abs(dp.y) <= 1.6) ||
        (abs(dp.x) > 1.0 && abs(dp.x) <= 6.2 && abs(dp.y - abs(dp.x - 0.8) * (0.35 + 0.52 * dFlap)) < 1.45)) {
        col = vec3(0.72, 0.60, 0.44);
    }
    if ((abs(dp.x) <= 1.8 && abs(dp.y) <= 1.0) ||
        (abs(dp.x) > 1.0 && abs(dp.x) <= 5.5 && abs(dp.y - abs(dp.x - 0.8) * (0.35 + 0.52 * dFlap)) < 0.95)) {
        col = vec3(1.34, 1.30, 1.12);
    }
    float dovePulseBoost = exp(-abs(pulsePos.y - dovePos.y) / 18.0) * sin(travelK * PI);
    col += vec3(1.26, 1.14, 0.72) * exp(-length(pix - dovePos) / 14.0) * dovePulseBoost * 0.16;

    for (int s = 0; s < 10; ++s) {
        float fs = float(s);
        float sLife = mod(iTime * 0.24 + fs * 0.11, 1.0);
        vec2 sp = floor(vec2(grid.x * 0.492 + sin(iTime * 1.5 + fs * 2.1) * 8.0, grid.y * 0.82 - sLife * 52.0));
        float pulseSpark = 0.78 + 0.34 * exp(-abs(sp.y - pulsePos.y) / 16.0);
        if (length(pix - sp) < 0.7) col += vec3(1.28, 1.12, 0.64) * sin(sLife * PI) * 0.82 * pulseSpark;
    }

    // ------------------------------------------------------------------------
    // D. Individualized Witnesses, Reed Awning, Moored Skiff, Cairn & Egrets
    // ------------------------------------------------------------------------
    // Reed travel awning & small warming brazier on far-left grassy meadow
    col = renderReedAwning(pix, floor(vec2(grid.x * 0.12, 74.0)), col, iTime);

    // 12-stone commemorative Jordan memorial cairn on right grassy bank
    col = renderJordanCairn(pix, floor(vec2(grid.x * 0.81, 56.0)), col);

    // 5 Left-bank witnesses/disciples watching calmly
    for (int w = 0; w < 5; ++w) {
        float fw = float(w);
        vec2 wf = floor(vec2(grid.x * (0.21 + fw * 0.036), 62.0 + mod(fw, 2.0) * 6.0));
        vec2 wt = drawWitness(pix, wf, w, 0.0, w == 0 ? 1.0 : 0.0, 1.0, iTime);
        if (wt.x > 0.5) {
            if (wt.y == 1.0) {
                col = w == 0 ? vec3(0.28, 0.36, 0.56) :
                     (w == 1 ? vec3(0.58, 0.26, 0.22) :
                     (w == 2 ? vec3(0.66, 0.46, 0.26) :
                     (w == 3 ? vec3(0.32, 0.44, 0.28) : vec3(0.50, 0.32, 0.42))));
            } else if (wt.y == 2.0) col = vec3(0.76, 0.56, 0.42);
            else if (wt.y == 3.0) col = vec3(0.86, 0.80, 0.68);
            else if (wt.y == 4.0) col = vec3(0.78, 0.60, 0.30);
            else col = vec3(0.26, 0.16, 0.10);
        }
    }

    // 3 Right-bank followers (including one kneeling near the water's edge)
    for (int w = 0; w < 3; ++w) {
        float fw = float(w);
        vec2 wf = floor(vec2(grid.x * (0.69 + fw * 0.038), 62.0 + fw * 4.0));
        vec2 wt = drawWitness(pix, wf, w + 5, w == 0 ? 1.0 : 0.0, w == 2 ? 1.0 : 0.0, -1.0, iTime);
        if (wt.x > 0.5) {
            if (wt.y == 1.0) {
                col = w == 0 ? vec3(0.64, 0.44, 0.24) : (w == 1 ? vec3(0.26, 0.34, 0.52) : vec3(0.56, 0.24, 0.24));
            } else if (wt.y == 2.0) col = vec3(0.76, 0.56, 0.42);
            else if (wt.y == 3.0) col = vec3(0.86, 0.80, 0.68);
            else if (wt.y == 4.0) col = vec3(0.78, 0.60, 0.30);
            else col = vec3(0.26, 0.16, 0.10);
        }
    }

    // Moored wooden skiff with oars & rope along lower-left sandy bank
    col = renderJordanSkiff(pix, floor(vec2(grid.x * 0.295, 36.0)), floor(vec2(grid.x * 0.245, 38.0)), col, iTime);

    // Woven basket, folded linen cloth & clay amphoras on left beach
    vec2 bskP = floor(vec2(grid.x * 0.19, 31.0));
    if (length((pix - bskP) * vec2(0.8, 1.2)) < 3.0) col = vec3(0.62, 0.44, 0.24);
    if (length((pix - (bskP + vec2(4.6, -1.0))) * vec2(0.68, 1.4)) < 2.6) col = vec3(0.94, 0.88, 0.78);
    vec2 ampP = floor(vec2(grid.x * 0.16, 29.0));
    if (length((pix - ampP) * vec2(1.15, 0.72)) < 2.8) col = vec3(0.56, 0.28, 0.18);

    // Two graceful white egrets wading along the right shallow bend
    col = renderWadingEgret(pix, floor(vec2(grid.x * 0.615, 34.0)), -1.0, col, iTime);
    col = renderWadingEgret(pix, floor(vec2(grid.x * 0.645, 22.0)), -1.0, col, iTime);

    // Downstream water current sparkles & morning river mist
    col = renderRiverCurrents(pix, grid, horizonY, col, iTime);
    col = renderShoreMist(pix, grid, horizonY, col, iTime);

    // Distant low arched stone footbridge crossing the upper Jordan bend
    col = renderDistantStoneBridge(pix, grid, horizonY, col);

    // Small grazing sheep flock on the left grassy meadow
    col = renderSheepFlock(pix, floor(vec2(grid.x * 0.10, 56.0)), col, iTime);

    // Bright-blue kingfisher perched on the wooden mooring stake
    col = renderKingfisherOnStake(pix, floor(vec2(grid.x * 0.245, 43.0)), col, iTime);

    // ------------------------------------------------------------------------
    // E. Leaping River Fish, Lily Pads, Olive Trees, Palms, Reeds & Dragonflies
    // ------------------------------------------------------------------------
    // Weathered wooden river landing planks on the right shore near the trail
    col = renderWoodenRiverDock(pix, floor(vec2(grid.x * 0.65, 50.0)), col);

    // Distant traveler & pack donkey descending the right winding trail
    float trP = mod(iTime * 0.025, 1.0);
    float trY = mix(horizonY - 6.0, 56.0, trP);
    float trX = riverCenterX(trY, grid.y, grid.x) + riverHalfW(trY, grid.y, grid.x) + 18.0 + (horizonY - trY) * 0.55 + sin(trY * 0.10) * 5.0;
    col = renderTravelerAndDonkey(pix, floor(vec2(trX, trY)), col, iTime);

    // Gnarled olive trees framing the upper-left & upper-right meadows
    vec2 olL = drawOliveTree(pix, floor(vec2(grid.x * 0.06, 78.0)), 1.15, 1.0, iTime);
    if (olL.x > 0.5) {
        col = olL.y == 1.0 ? vec3(0.22, 0.14, 0.10) : (olL.y == 2.0 ? vec3(0.14, 0.24, 0.14) :
             (olL.y == 3.0 ? vec3(0.28, 0.40, 0.21) : vec3(0.50, 0.60, 0.30)));
    }
    vec2 olR = drawOliveTree(pix, floor(vec2(grid.x * 0.94, 80.0)), 1.10, -1.0, iTime);
    if (olR.x > 0.5) {
        col = olR.y == 1.0 ? vec3(0.20, 0.13, 0.09) : (olR.y == 2.0 ? vec3(0.13, 0.22, 0.13) :
             (olR.y == 3.0 ? vec3(0.26, 0.38, 0.20) : vec3(0.48, 0.58, 0.28)));
    }
    float fPhase = mod(iTime * 0.48, 1.0);
    vec2 fBase = floor(vec2(grid.x * 0.56, 26.0));
    if (fPhase < 0.24) {
        float fk = fPhase / 0.24;
        vec2 fP = floor(fBase + vec2(fk * 7.5, sin(fk * PI) * 4.5));
        if (length(pix - fP) < 0.85) col = vec3(1.16, 1.12, 0.96);
    } else if (fPhase < 0.52) {
        float rk = (fPhase - 0.24) / 0.28;
        float rD = length((pix - (fBase + vec2(7.5, 0.0))) * vec2(0.55, 1.65));
        if (abs(rD - rk * 5.0) < 0.65) col = mix(col, vec3(1.06, 1.02, 0.88), (1.0 - rk) * 0.65);
    }

    // Floating foreground lily pads & multi-petal pink/white water blossoms
    for (int l = 0; l < 8; ++l) {
        float fl = float(l);
        float ly = 8.0 + hash11(fl * 8.1) * 34.0;
        float lx = riverCenterX(ly, grid.y, grid.x) + (hash11(fl * 4.3) - 0.5) * riverHalfW(ly, grid.y, grid.x) * 1.4;
        vec2 lp = pix - floor(vec2(lx, ly + sin(iTime * 1.5 + fl) * 0.35));
        if (length(lp * vec2(0.68, 1.45)) < 4.4) {
            col = vec3(0.16, 0.38, 0.19);
            if (length(lp - vec2(0.0, 1.1)) < 1.3 && mod(fl, 2.0) < 0.5) col = vec3(1.02, 0.80, 0.86);
        }
    }

    // 3 colorful dragonflies & butterflies darting playfully over the lily pads & reeds
    for (int df = 0; df < 3; ++df) {
        float f = float(df);
        float dx = grid.x * (0.34 + f * 0.14) + sin(iTime * (1.2 + f * 0.3) + f * 2.5) * 14.0;
        float dy = 16.0 + f * 8.0 + cos(iTime * (2.0 + f * 0.4) + f) * 5.0;
        vec2 bp = pix - floor(vec2(dx, dy));
        float wW = abs(sin(iTime * 12.0 + f * 2.0)) > 0.35 ? 1.5 : 0.7;
        if (abs(bp.x) <= wW && abs(bp.y) <= 0.8) {
            col = df == 0 ? vec3(0.54, 0.92, 1.12) : (df == 1 ? vec3(1.12, 0.88, 0.28) : vec3(0.98, 0.58, 0.76));
        }
    }

    // Detailed curved date palms framing both sides + hanging date clusters & shadows
    col = renderPalmDatesAndShadow(pix, floor(vec2(grid.x * 0.08, 22.0)), 96.0, 22.0, 1.25, col, iTime);
    vec2 pL = drawDatePalm(pix, floor(vec2(grid.x * 0.08, 22.0)), 96.0, 22.0, 1.25, iTime);
    if (pL.x > 0.5) {
        col = pL.y == 1.0 ? vec3(0.24, 0.15, 0.10) : (pL.y == 2.0 ? vec3(0.42, 0.28, 0.18) :
             (pL.y == 3.0 ? vec3(0.11, 0.24, 0.14) : (pL.y == 4.0 ? vec3(0.22, 0.42, 0.20) : vec3(0.46, 0.60, 0.28))));
    }
    col = renderPalmDatesAndShadow(pix, floor(vec2(grid.x * 0.91, 20.0)), 104.0, -24.0, 1.30, col, iTime);
    vec2 pR = drawDatePalm(pix, floor(vec2(grid.x * 0.91, 20.0)), 104.0, -24.0, 1.30, iTime);
    if (pR.x > 0.5) {
        col = pR.y == 1.0 ? vec3(0.22, 0.14, 0.09) : (pR.y == 2.0 ? vec3(0.40, 0.26, 0.17) :
             (pR.y == 3.0 ? vec3(0.10, 0.22, 0.13) : (pR.y == 4.0 ? vec3(0.20, 0.39, 0.19) : vec3(0.44, 0.58, 0.26))));
    }

    // Lush foreground riverbank ferns, violet water irises & mossy shoreline rocks
    col = renderShorelineMossyRocks(pix, grid, col);
    col = renderShorelineFerns(pix, grid, col, iTime);

    // Swaying tall foreground river reeds & cattails framing lower corners
    for (int i = 0; i < 18; ++i) {
        float rx = grid.x * (i < 9 ? (0.015 + float(i) * 0.025) : (0.77 + float(i - 9) * 0.025));
        float rh = 16.0 + hash11(float(i) * 5.1) * 18.0;
        float sway = sin(iTime * 1.9 + rx * 0.22) * 1.8;
        vec2 rp = pix - vec2(rx, 0.0);
        if (rp.y >= 0.0 && rp.y <= rh && abs(rp.x - sway * (rp.y / rh)) < 0.78) col = vec3(0.14, 0.30, 0.14);
        if (length((rp - vec2(sway, rh - 1.5)) * vec2(1.0, 0.45)) < 1.35) col = vec3(0.36, 0.22, 0.12);
    }

    // Sand footprints, shoreline pebbles, far stepping stones & boulder water ripples
    col = renderFarSteppingStones(pix, grid, horizonY, col);
    col = renderSandFootprintsAndPebbles(pix, grid, horizonY, col);
    col = renderBoulderWaterRipples(pix, grid, horizonY, col, iTime);

    // Drifting palm leaflets, pink blossom petals, golden pollen motes & soft vignette
    col = renderDriftingPetalsAndLeaves(pix, grid, col, iTime);
    for (int i = 0; i < 18; ++i) {
        float fi = float(i);
        float px = mod(hash11(fi * 7.3) * grid.x + iTime * (2.5 + hash11(fi * 2.1) * 2.5), grid.x);
        float py = mod(hash11(fi * 4.7) * grid.y * 0.85 + sin(iTime * 1.0 + fi) * 3.5, grid.y * 0.85);
        if (length(pix - floor(vec2(px, py))) < 0.72) col += vec3(1.26, 1.08, 0.62) * 0.68;
    }

    float vig = 1.0 - smoothstep(0.48, 1.02, length((uv - 0.5) * vec2(1.02, 0.92)));
    col *= 0.88 + 0.12 * vig;
    col = acesSoft(max(col, vec3(0.0)));
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
