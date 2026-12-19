/*
 * my autosort version of the common water sorting puzzle game
 * Based on "watersort" by Gedas-S (https://github.com/Gedas-S/watersort).
 * Modified 2026 by Daniel D Gibson: autosort, configurable subdivisions,
 * level generation and UI changes, touch polish.
 * Copyright (C) the original authors and Daniel D Gibson.
 *
 * This program is free software: you can redistribute it and/or modify it
 * under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or (at your
 * option) any later version. It is distributed WITHOUT ANY WARRANTY; see the
 * GNU AGPL (LICENSE) for details.
 * Corresponding source: https://github.com/gibsondanield/gibsondanield.github.io/tree/main/watersort
 */

// Maximally distinct colors: evenly spaced OKLCH hues (perceptually uniform,
// unlike HSL), alternating lightness for extra separation between hue
// neighbors, chroma reduced per-color until the result fits in sRGB.

function oklch_to_rgb(lightness, chroma, hue_degrees) {
    const hue = hue_degrees * Math.PI / 180
    const a = chroma * Math.cos(hue)
    const b = chroma * Math.sin(hue)
    const l_ = lightness + 0.3963377774 * a + 0.2158037573 * b
    const m_ = lightness - 0.1055613458 * a - 0.0638541728 * b
    const s_ = lightness - 0.0894841775 * a - 1.2914855480 * b
    const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3
    const linear = [
        +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ]
    const srgb = linear.map(c => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)
    if (srgb.some(c => c < 0 || c > 1)) {
        return null
    }
    return srgb.map(c => Math.round(c * 255))
}

function generate_colors(count) {
    const colors = []
    for (let i = 0; i < count; i++) {
        const hue = i * 360 / count
        const lightness = i % 2 ? 0.63 : 0.76
        let chroma = 0.19
        let rgb = oklch_to_rgb(lightness, chroma, hue)
        while (!rgb && chroma > 0) {
            chroma -= 0.01
            rgb = oklch_to_rgb(lightness, chroma, hue)
        }
        colors.push("rgb(" + (rgb || [128, 128, 128]).join(",") + ")")
    }
    return colors
}

function clamp_color_count(value) {
    return Math.min(Math.max(parseInt(value) || 5, 2), 22)
}

let color_list = generate_colors(clamp_color_count(localStorage.getItem("water-color-count")))
