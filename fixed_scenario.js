"use strict";

// Build schematic scenario boards from named sites and short route lists.
const FixedScenario = (() => {
    function makeBoard({ width, height, terrain, sites, roads = [], rivers = [], seed }) {
        const tiles = Array.from({ length: width * height }, (_, i) => {
            const x = i % width;
            const y = Math.floor(i / width);
            const type = terrain(x, y);
            return {
                q: x - Math.floor(y / 2), r: y, type,
                elevation: { ocean: 0.1, forest: 0.55, hills: 0.65 }[type] ?? 0.4,
                road: [], river: []
            };
        });
        const at = (x, y) => (x >= 0 && x < width && y >= 0 && y < height) ? tiles[y * width + x] : null;
        const cities = sites.map(({ x, y }) => {
            const tile = at(x, y);
            if (!tile) throw new Error(`Site (${x}, ${y}) is out of bounds for ${width}x${height} board.`);
            tile.type = "city";
            return { q: tile.q, r: tile.r };
        });

        const axialSteps = typeof HEX_DIRS !== "undefined"
            ? HEX_DIRS
            : [[1,0], [1,-1], [0,-1], [-1,0], [-1,1], [0,1]];
        const hexDist = typeof distance === "function"
            ? distance
            : (a, b) => Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.q + a.r - b.q - b.r));

        function trace(field, points) {
            for (let i = 1; i < points.length; i++) {
                const start = at(...points[i - 1]);
                const goal = at(...points[i]);
                if (!start || !goal) throw new Error("Scenario route waypoint is out of bounds.");
                if (start === goal) continue;

                // Use A* pathfinding so routes can naturally curve around bays/obstacles.
                const open = typeof MinHeap === "function"
                    ? new MinHeap(item => item.f)
                    : { items: [], push(v) { this.items.push(v); this.items.sort((a, b) => b.f - a.f); }, pop() { return this.items.pop(); }, get length() { return this.items.length; } };

                open.push({ tile: start, g: 0, f: hexDist(start, goal) });
                const gScore = new Map([[start, 0]]);
                const cameFrom = new Map();

                let found = false;
                while (open.length) {
                    const { tile, g } = open.pop();
                    if (g !== gScore.get(tile)) continue;
                    if (tile === goal) {
                        found = true;
                        break;
                    }
                    for (let dir = 0; dir < axialSteps.length; dir++) {
                        const [dq, dr] = axialSteps[dir];
                        const nr = tile.r + dr;
                        const nx = tile.q + dq + Math.floor(nr / 2);
                        const next = at(nx, nr);
                        if (!next) continue;
                        if (field !== "river" && next.type === "ocean" && next !== goal) continue;
                        const stepCost = next.type === "mountains" ? 5 : 1;
                        const tentative = g + stepCost;
                        if (tentative < (gScore.get(next) ?? Infinity)) {
                            gScore.set(next, tentative);
                            cameFrom.set(next, { prev: tile, dir });
                            open.push({ tile: next, g: tentative, f: tentative + hexDist(next, goal) });
                        }
                    }
                }

                if (!found) throw new Error("Scenario route cannot reach its waypoint.");

                let curr = goal;
                while (curr !== start) {
                    const { prev, dir } = cameFrom.get(curr);
                    if (!prev[field].includes(dir)) prev[field].push(dir);
                    const reverse = (dir + 3) % 6;
                    if (!curr[field].includes(reverse)) curr[field].push(reverse);
                    curr = prev;
                }
            }
        }
        for (const path of roads) trace("road", path);
        for (const path of rivers) trace("river", path);
        return { version: 1, width, height, seed, tiles, cities };
    }

    function create(config) {
        const { id, title, boardName, preamble, summary, source, startDate, durationTurns, sites,
            allied, axis, arrivals = [], objectiveSites, evacuation, startTime, hoursPerTurn } = config;
        return {
            id, startDate, startTime, hoursPerTurn, durationTurns, evacuation,
            header: { title, boardName, preamble, summary: summary + "\n\nSource: " + source },
            playerNation: "AMERICAN",
            controlObjective: { forceId: "ALLIED", sites: objectiveSites },
            map: { type: "board", board: makeBoard(config) },
            fixedSites: sites,
            armies: [
                { id: "ALLIED", nation: "AMERICAN", label: "Allied", name: "Allied forces", color: "#b6c183", useExistingArmy: true },
                { id: "AXIS", nation: "GERMAN", label: "Axis", name: "Axis forces", color: "#c1cbca", deployments: axis }
            ],
            timeline: [{
                id: "opening", turn: 1, phase: "startTurn", type: "initialSetup",
                nation: "AMERICAN", title: "Opening deployment", deployments: allied
            }, ...arrivals]
        };
    }

    const site = (name, x, y, owner = null) => ({ name, x, y, owner, industry: 0 });
    const unit = (type, amount, x = 0, y = 0, nationality, label) => ({
        type: ARMY_UNIT[type], amount, x, y, at: "field", nationality, label
    });
    const arrival = (id, turn, title, siteName, units, nation = "AMERICAN") => ({
        id, turn, title, type: "reinforcements", nation, location: { siteName }, units, message: title
    });

    function naval(config) {
        const { id, title, boardName, preamble, source, allied, japanese, timeline,
            startDate, startTime, durationTurns, hoursPerTurn, fleetObjective, firstForceId } = config;
        return {
            id, startDate, startTime, durationTurns, hoursPerTurn, fleetObjective, firstForceId,
            header: { title, boardName, preamble, summary: "Fleet positions, durations and strengths are scenario abstractions. Carriers launch separate fighter and strike squadrons. Source: " + source },
            playerNation: "AMERICAN",
            map: { type: "board", board: makeBoard({ ...config, sites: [] }) },
            fixedSites: [],
            armies: [
                { id: "US", nation: "AMERICAN", label: "U.S. Navy", color: "#b6c183", useExistingArmy: true },
                { id: "IJN", nation: "JAPANESE", label: "Imperial Japanese Navy", color: "#e49c88", deployments: japanese }
            ],
            timeline: [{
                id: "opening", turn: 1, type: "initialSetup", title: "Fleet deployment",
                nation: "AMERICAN", deployments: allied
            }, ...timeline]
        };
    }

    const history = (id, turn, title, historicalContext) => ({
        id, turn, title, type: "message", message: title, historicalContext
    });
    const fleetGoal = (forceId, targetForceId, required, targets) => ({ forceId, targetForceId, required, targets });

    return Object.freeze({ create, site, unit, arrival, naval, history, fleetGoal });
})();
