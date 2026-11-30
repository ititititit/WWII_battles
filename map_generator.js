"use strict";

function hashString(text) {
    let n = 2166136261;

    for (const character of text) {
        n = Math.imul(n ^ character.charCodeAt(0), 16777619);
    }

    return n >>> 0;
}

function noise(x, y, salt = 0) {
    let n =
        Math.imul(x + seed + salt, 374761393) ^
        Math.imul(y + salt, 668265263);

    n = Math.imul(n ^ (n >>> 13), 1274126177);

    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smooth(x, y, scale, salt) {
    const a = x / scale;
    const b = y / scale;

    const ix = Math.floor(a);
    const iy = Math.floor(b);

    let u = a - ix;
    let v = b - iy;

    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);

    const top =
        noise(ix, iy, salt) * (1 - u) +
        noise(ix + 1, iy, salt) * u;

    const bottom =
        noise(ix, iy + 1, salt) * (1 - u) +
        noise(ix + 1, iy + 1, salt) * u;

    return top * (1 - v) + bottom * v;
}

function generateMapTerrain(mapSeed) {
    Object.assign(CONFIG, DEFAULT_GRID);
    seed = hashString(mapSeed || "FRONTIER");

    tileCache.clear();

    tiles = [];
    cities = [];
    roads = [];
    rivers = [];

    moves = 0;
    hover = null;

    for (let r = 0; r < CONFIG.height; r++) {
        for (let column = 0; column < CONFIG.width; column++) {
            const q = column - Math.floor(r / 2);

            const elevation =
                0.75 * smooth(q, r, 9, 5) +
                0.25 * smooth(q, r, 4, 91);

            const woods = smooth(q, r, 5, 713);

            let type;

            if (elevation < 0.30) {
                type = "ocean";
            } else if (elevation > 0.73) {
                type = "mountains";
            } else if (elevation > 0.65) {
                type = "hills";
            } else if (woods > 0.59) {
                type = "forest";
            } else if (woods < 0.31) {
                type = "rough";
            } else {
                type = "grass";
            }

            tiles.push({
                q,
                r,
                type,
                elevation,
                seen: false,
                visible: false,
                road: new Set(),
                river: new Set()
            });
        }
    }

    // Place separated settlements.
    const candidates = tiles
        .filter(tile => TERRAIN[tile.type].passable)
        .sort(
            (a, b) =>
                noise(a.q, a.r, 33) -
                noise(b.q, b.r, 33)
        );

    for (const tile of candidates) {
        if (cities.every(city => distance(city, tile) > 10)) {
            tile.type = "city";
            cities.push(tile);
        }

        if (cities.length === 9) {
            break;
        }
    }

    // Connect cities using terrain-cost paths.
    const roadCosts = {
        grass: 1,
        city: 1,
        forest: 2,
        rough: 2,
        hills: 3
    };

    for (let i = 1; i < cities.length; i++) {
        const destination = cities.slice(0, i).reduce(
            (a, b) =>
                distance(cities[i], a) < distance(cities[i], b)
                    ? a
                    : b
        );

        const path = findPath(
            cities[i],
            destination,
            roadCosts
        );

        if (path.length) {
            roads.push(path);
            link(path, "road");
        }
    }

    // Route rivers from hills toward ocean.
    const sources = tiles
        .filter(tile => tile.type === "hills")
        .sort(
            (a, b) =>
                noise(a.q, a.r, 81) -
                noise(b.q, b.r, 81)
        );

    const water = tiles.filter(tile => tile.type === "ocean");

    const riverCosts = {
        grass: 1,
        city: 2,
        forest: 1.4,
        rough: 1.6,
        hills: 3,
        ocean: 1
    };

    for (const start of sources) {
        if (!water.length) {
            break;
        }

        if (rivers.some(path => distance(path[0], start) < 12)) {
            continue;
        }

        const end = water.reduce(
            (a, b) =>
                distance(start, a) < distance(start, b) ? a : b
        );

        if (distance(start, end) < 5) {
            continue;
        }

        const path = findPath(start, end, riverCosts, true);

        if (path.length) {
            rivers.push(path);
            link(path, "river");
        }

        if (rivers.length === 5) {
            break;
        }
    }

}

function loadScenarioMap(scenario) {
    const map = scenario.map;
    if (map?.type === "seed") {
        generateMapTerrain(map.seed);
        return;
    }

    const board = map?.board;
    if (map?.type !== "board" || !board ||
        !Number.isSafeInteger(board.width) || board.width < 1 ||
        !Number.isSafeInteger(board.height) || board.height < 1 ||
        board.tiles?.length !== board.width * board.height) {
        throw new Error("Invalid scenario board dimensions.");
    }

    const loadedTiles = board.tiles.map((tile, index) => {
        const row = Math.floor(index / board.width);
        const column = index % board.width;
        if (tile.q !== column - Math.floor(row / 2) || tile.r !== row || !TERRAIN[tile.type]) {
            throw new Error("Invalid terrain or hex coordinates in scenario board.");
        }
        return {
            ...tile,
            seen: false,
            visible: false,
            road: new Set(tile.road),
            river: new Set(tile.river)
        };
    });
    CONFIG.width = board.width;
    CONFIG.height = board.height;
    seed = board.seed;
    tiles = loadedTiles;
    cities = tiles.filter(tile => tile.type === "city");
    roads = [];
    rivers = [];
    tileCache.clear();
}
