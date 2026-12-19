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

// A bottle holds BOTTLE_HEIGHT units, one per subdivision; heights are stored
// in units on the element and rendered as a fraction of the 20em bottle.
function get_subdivisions() {
    const value = parseInt(localStorage.getItem("water-subdivisions"))
    return value >= 1 ? Math.min(value, 40) : 4
}
let BOTTLE_HEIGHT = get_subdivisions()
const VISCOSITY = Math.max(Math.round(400 / BOTTLE_HEIGHT), 10) // ms per unit poured

function get_height(water) {
    return parseInt(water.dataset.h) || 0
}

function add_height(water, amount, transition) {
    const height = (get_height(water) || 0) + amount
    const initial_style = water.style.height || "0"
    water.dataset.h = height
    water.style.height = height * 20 / BOTTLE_HEIGHT + "em"
    if (transition && !(localStorage.getItem("water-disable-transitions") == "true")) {
        water.animate({height: [initial_style, water.style.height]}, Math.abs(amount * VISCOSITY))
    }
}

function get_bottle_space(bottle) {
    let bottle_space = BOTTLE_HEIGHT;
    for (const water of bottle.children) {
        bottle_space -= get_height(water)
    }
    return bottle_space
}

function add_water(bottle, color, amount, transition) {
    if (bottle.lastChild && bottle.lastChild.style.backgroundColor == color) {
        add_height(bottle.lastChild, amount, transition)
        return
    }
    let fluid = document.createElement("div")
    fluid.classList.add("water")
    fluid.style.backgroundColor = color
    add_height(fluid, amount, transition)
    bottle.appendChild(fluid)
}


function remove_water(bottle, amount, transition) {
    if (amount < get_height(bottle.lastChild)) {
        add_height(bottle.lastChild, -amount, transition)
    } else {
        const water = bottle.lastChild
        const rect = water.getBoundingClientRect()
        bottle.removeChild(water)
        if (transition && !(localStorage.getItem("water-disable-transitions") == "true")) {
            const game = document.getElementById("game")
            water.classList.add("detached")
            if (bottle.children.length == 0) {
                water.classList.add("bottom")
            }
            game.prepend(water)
            const game_rect = game.getBoundingClientRect()
            water.style.left = rect.x + "px"
            water.style.bottom = game_rect.y + game_rect.height - rect.y - rect.height + "px"
            water.animate({height: [water.style.height, 0]}, Math.abs(amount * VISCOSITY))
            water.animate({transform: ["translateY(0)", "translateY(2.04em)"], easing: "ease"}, 300)
            water.style.height = 0
            setTimeout(()=>{game.removeChild(water)}, Math.abs(amount * VISCOSITY))
        }
    }
}

function add_bottle(color) {
    const bottle = document.createElement("div")
    bottle.classList.add("bottle")
    bottle.addEventListener("click", select_bottle)
    if (color) {
        add_water(bottle, color, BOTTLE_HEIGHT)
    }
    return bottle
}
