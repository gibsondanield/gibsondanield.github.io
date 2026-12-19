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

function setup_menu() {
    document.getElementById("reset-button").addEventListener("click", reset_level)
    document.getElementById("undo-button").addEventListener("click", perform_undo)
    document.getElementById("sort-button").addEventListener("click", sort_bottles)
    check_button_status()
}

function reset_level(event) {
    let level
    if (undo_history.length || localStorage.getItem("water-undo").length < 4) {
        level = make_level(parseInt(localStorage.getItem("water-level")))
        undo_history = []
        display("&nbsp;")
    } else {
        level = load_level()
        if (!level) {
            return
        }
        display("Restored")
    }
    transition_level(level)
    check_button_status()
    if (check_win()) {
        event.stopPropagation()
        display("Restored")
    }
}

function perform_undo() {
    const event = undo_history.pop()
    if (!event) {
        return
    }
    const bottles = document.getElementById("game").lastChild.children
    add_water(bottles[event.s], bottles[event.t].lastChild.style.backgroundColor, event.a, true)
    remove_water(bottles[event.t], event.a, true)
    cap_full_with_single_color(bottles[event.t])
    display("&nbsp;")
    check_button_status()
    save_level()
    autosort(localStorage.getItem("water-disable-transitions") == "true" ? 0 : event.a * VISCOSITY + 100)
}

function check_button_status() {
    const inactive = document.getElementById("undo-button").classList.contains("inactive")
    if (undo_history.length && inactive) {
        document.getElementById("undo-button").classList.remove("inactive")
    } else if (!undo_history.length && !inactive) {
        document.getElementById("undo-button").classList.add("inactive")
    }
}
