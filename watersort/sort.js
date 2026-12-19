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

// Canonical bottle ordering and 2D grid layout.
//
// The y-axis metric buckets bottles into rows (equal values share a row, rows
// ascending); the x-axis metric orders bottles within a row. Both are
// configurable ("water-sort-y" / "water-sort-x"). Ties fall back to the full
// canonical key (-emptiness, transitions, top color, -top run, contents) so
// the layout is a total, canonical ordering.
//
// Each .water div is one same-color run, so transitions = children - 1.

function normalize_color(color) {
    return color.replace(/\s/g, "")
}

const sort_metrics = {
    emptiness: bottle => -get_bottle_space(bottle),
    entropy: bottle => Math.max(bottle.children.length - 1, 0),
    topcolor: bottle => bottle.lastChild
        ? color_list.indexOf(normalize_color(bottle.lastChild.style.backgroundColor)) : -1,
    toprun: bottle => bottle.lastChild ? -get_height(bottle.lastChild) : 0,
    none: bottle => 0,
}

function get_metric(axis, fallback) {
    return sort_metrics[localStorage.getItem("water-sort-" + axis)] || sort_metrics[fallback]
}

// Scale the board so the current grid fits the viewport.
let grid_dims = {rows: 1, columns: 1}

function scale_game() {
    const container = document.getElementById("game-container")
    if (!container) {
        return
    }
    // bottle footprint in em: 3 wide + 2 margin + 0.5 border; 20 tall + 4 margin + 0.25 border
    const width_em = grid_dims.columns * 5.6
    const height_em = grid_dims.rows * 24.5
    const top = container.getBoundingClientRect().top
    const size = Math.min(
        window.innerWidth / width_em,
        (window.innerHeight - Math.max(top, 0) - 10) / height_em,
        16
    )
    container.style.fontSize = Math.max(size, 1) + "px"
}
window.addEventListener("resize", scale_game)

function bottle_sort_key(bottle) {
    const emptiness = get_bottle_space(bottle)
    const transitions = Math.max(bottle.children.length - 1, 0)
    const top = bottle.lastChild
    const top_color = top ? color_list.indexOf(normalize_color(top.style.backgroundColor)) : -1
    const top_run = top ? get_height(top) : 0
    const contents = Array.from(bottle.children).map(
        water => color_list.indexOf(normalize_color(water.style.backgroundColor)) + ":" + get_height(water)
    ).join(",")
    return [-emptiness, transitions, top_color, -top_run, contents]
}

function compare_keys(a, b) {
    for (let i = 0; i < a.length; i++) {
        if (a[i] < b[i]) return -1
        if (a[i] > b[i]) return 1
    }
    return 0
}

// Assign grid positions in true 2D: the row is the rank of the bottle's
// y-value among all distinct y-values, the column band is the rank of its
// x-value among all distinct x-values. A bottle with no tie in either
// dimension sits alone on its own row AND its own column (diagonal-ish
// scatter); bottles tying in both dimensions share a cell, and each column
// band is widened to its fullest cell so nothing overlaps.
// Vanished bottles keep their DOM presence at the end so undo/save indices
// stay valid. Returns a Map of old index -> new index, or null if the order
// did not change.
function layout_level(level) {
    const bottles = Array.from(level.children)
    const visible = []
    const vanished = []
    bottles.forEach((bottle, index) => {
        (bottle.classList.contains("vanished") ? vanished : visible).push({bottle, index})
    })

    const y_metric = get_metric("y", "emptiness")
    const x_metric = get_metric("x", "entropy")
    for (const entry of visible) {
        entry.y = y_metric(entry.bottle)
        entry.x = x_metric(entry.bottle)
        entry.key = bottle_sort_key(entry.bottle)
    }

    const y_values = [...new Set(visible.map(entry => entry.y))].sort((a, b) => a - b)
    const x_values = [...new Set(visible.map(entry => entry.x))].sort((a, b) => a - b)
    const row_of = new Map(y_values.map((value, rank) => [value, rank]))
    const band_of = new Map(x_values.map((value, rank) => [value, rank]))
    for (const entry of visible) {
        entry.row = row_of.get(entry.y)
        entry.band = band_of.get(entry.x)
    }
    visible.sort((a, b) => (a.row - b.row) || (a.band - b.band) || compare_keys(a.key, b.key))

    // position within the (row, band) cell; each band spans its fullest cell
    const band_widths = new Array(x_values.length).fill(0)
    let cell_fill = 0, previous = null
    for (const entry of visible) {
        cell_fill = previous && previous.row == entry.row && previous.band == entry.band ? cell_fill + 1 : 0
        entry.within = cell_fill
        band_widths[entry.band] = Math.max(band_widths[entry.band], cell_fill + 1)
        previous = entry
    }
    const band_offsets = []
    let total_columns = 0
    for (const width of band_widths) {
        band_offsets.push(total_columns)
        total_columns += width
    }

    for (const entry of visible) {
        entry.bottle.style.gridRowStart = entry.row + 1
        entry.bottle.style.gridColumnStart = band_offsets[entry.band] + entry.within + 1
    }
    level.style.setProperty("--columns", total_columns || 1)
    grid_dims = {rows: y_values.length || 1, columns: total_columns || 1}
    scale_game()

    const ordered = visible.concat(vanished)
    if (ordered.every((entry, position) => entry.index == position)) {
        return null
    }
    level.replaceChildren(...ordered.map(entry => entry.bottle))
    return new Map(ordered.map((entry, position) => [entry.index, position]))
}

function sort_bottles(quiet) {
    const level = document.getElementById("game").lastChild
    const bottles = Array.from(level.children)
    const animate = !(localStorage.getItem("water-disable-transitions") == "true")
    const old_rects = animate ? new Map(bottles.map(bottle => [bottle, bottle.getBoundingClientRect()])) : null

    const permutation = layout_level(level)
    if (!permutation) {
        if (!quiet) {
            display("Already sorted")
        }
        return
    }

    if (animate) {
        for (const bottle of level.children) {
            const old_rect = old_rects.get(bottle)
            const new_rect = bottle.getBoundingClientRect()
            if (!old_rect.width || !new_rect.width) {
                continue
            }
            const dx = old_rect.x - new_rect.x
            const dy = old_rect.y - new_rect.y
            if (dx || dy) {
                bottle.animate(
                    {transform: ["translate(" + dx + "px, " + dy + "px)", "translate(0, 0)"]},
                    {duration: 400, easing: "ease"}
                )
            }
        }
    }

    // Undo entries store bottle indices, so route them through the permutation.
    undo_history = undo_history.map(
        event => ({s: permutation.get(event.s), t: permutation.get(event.t), a: event.a})
    )
    save_level()
    if (!quiet) {
        display("Sorted")
    }
}

// Re-sort once the pour animation has finished. Skips if the level was
// replaced in the meantime (e.g. a winning pour advanced to the next level).
function autosort(delay) {
    const level = document.getElementById("game").lastChild
    setTimeout(() => {
        if (document.getElementById("game").lastChild == level) {
            sort_bottles(true)
        }
    }, delay)
}

// Solved (capped) bottles shrink out of the grid. They keep their DOM slot,
// hidden, so undo and save indices stay valid; undo brings them back.
function schedule_vanish(bottle) {
    if (bottle._vanish_timer) {
        return
    }
    bottle._vanish_timer = setTimeout(() => {
        bottle._vanish_timer = null
        const done = () => {
            if (!bottle.classList.contains("capped")) {
                return
            }
            bottle.classList.add("vanished")
            if (bottle.isConnected) {
                sort_bottles(true)
            }
        }
        if (localStorage.getItem("water-disable-transitions") == "true" || !bottle.isConnected) {
            done()
        } else {
            bottle.animate(
                {transform: ["scale(1)", "scale(0)"], opacity: [1, 0]},
                {duration: 300, easing: "ease-in"}
            ).onfinish = done
        }
    }, 500)
}

function cancel_vanish(bottle) {
    if (bottle._vanish_timer) {
        clearTimeout(bottle._vanish_timer)
        bottle._vanish_timer = null
    }
    bottle.classList.remove("vanished")
}
