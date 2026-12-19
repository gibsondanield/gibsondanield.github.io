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

function load_menu() {
    const level_config = document.getElementById("level")
    level_config.value = parseInt(localStorage.getItem("water-level"))
    level_config.addEventListener(
        "input",
        () => {
            let value = parseInt(level_config.value)
            if (value >= 1) {
                localStorage.setItem("water-level", value)
            }
        }
    );

    const transition_config = document.getElementById("transitions")
    transition_config.checked = localStorage.getItem("water-disable-transitions") != "true"
    transition_config.addEventListener(
        "change",
        () => {localStorage.setItem("water-disable-transitions", !transition_config.checked)}
    );

    const slow_config = document.getElementById("slow")
    slow_config.checked = localStorage.getItem("water-slow-transitions") == "true"
    slow_config.addEventListener(
        "change",
        () => {localStorage.setItem("water-slow-transitions", slow_config.checked)}
    );

    const rainbow_config = document.getElementById("rainbow")
    rainbow_config.checked = !(localStorage.getItem("water-rainbow-unicorns") == "false")
    rainbow_config.addEventListener(
        "change",
        () => {localStorage.setItem("water-rainbow-unicorns", rainbow_config.checked)}
    );

    const dark_config = document.getElementById("dark")
    dark_config.checked = localStorage.getItem("water-dark-mode") != "false"
    dark_config.addEventListener(
        "change",
        () => {
            localStorage.setItem("water-dark-mode", dark_config.checked)
            document.body.style.transition = "color 1000ms, background-color 1000ms"
            document.body.classList.toggle("dark")
        }
    );
    if (localStorage.getItem("water-dark-mode") != "false") {
        document.body.classList.add("dark")
    }

    const small_config = document.getElementById("small")
    const tiny_config = document.getElementById("tiny")
    const tiny_value = localStorage.getItem("water-scaledown")
    small_config.checked = tiny_value == "1" || tiny_value == "2"
    tiny_config.checked = tiny_value == "2"
    const tiny_callback = () => {localStorage.setItem(
        "water-scaledown", 0 + small_config.checked + tiny_config.checked
    )}
    small_config.addEventListener("change", tiny_callback);
    tiny_config.addEventListener("change", tiny_callback);

    const gen_config = document.getElementById("gen")
    gen_config.value = localStorage.getItem("water-gen-old") || "false"
    gen_config.addEventListener(
        "change",
        () => {localStorage.setItem("water-gen-old", gen_config.value)}
    );

    const uniqorn_config = document.getElementById("uniqorn")
    uniqorn_config.checked = !(localStorage.getItem("water-uniqorn") == "false")
    uniqorn_config.addEventListener(
        "change",
        () => {localStorage.setItem("water-uniqorn", uniqorn_config.checked)}
    );

    const count_configs = [
        ["color-count", "water-color-count", 5],
        ["bottle-count", "water-bottle-count", 20],
        ["empty-count", "water-empty-count", 2],
        ["subdivisions", "water-subdivisions", 4],
    ]
    for (const [id, key, fallback] of count_configs) {
        const config = document.getElementById(id)
        // 0 is a valid value for bottle-count (auto), so test for NaN, not falsy
        const allow_zero = id == "bottle-count"
        const parse = v => { const n = parseInt(v); return isNaN(n) || (n == 0 && !allow_zero) ? fallback : n }
        config.value = parse(localStorage.getItem(key))
        config.addEventListener(
            "input",
            () => {localStorage.setItem(key, parse(config.value))}
        );
    }

    const sort_defaults = {y: "emptiness", x: "entropy"}
    for (const axis of ["y", "x"]) {
        const config = document.getElementById("sort-" + axis)
        config.value = localStorage.getItem("water-sort-" + axis) || sort_defaults[axis]
        config.addEventListener(
            "change",
            () => {localStorage.setItem("water-sort-" + axis, config.value)}
        );
    }

    const instant_new_level_config = document.getElementById("instant-new-level")
    instant_new_level_config.checked = !(localStorage.getItem("water-instant-new-level") == "false")
    instant_new_level_config.addEventListener(
        "change",
        () => {localStorage.setItem("water-instant-new-level", instant_new_level_config.checked)}
    );
}
