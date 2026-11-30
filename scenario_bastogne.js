"use strict";

// Hex Frontier scenario. See header.summary for source and design notes.
const SiegeOfBastogneScenario = (() => {
    const SOURCE = "https://en.wikipedia.org/wiki/Siege_of_Bastogne";
    const WIDTH = 48;
    const HEIGHT = 55;

    const DIRECTIONS = [
        [ 1,  0],
        [ 1, -1],
        [ 0, -1],
        [-1,  0],
        [-1,  1],
        [ 0,  1]
    ];

    function context(body, source) {
        return body + "\n\nSource: " + source;
    }

    /* =====================================================
       FIXED BOARD

       Coordinates in the definitions below are offset
       column/row coordinates, matching army positions.
    ===================================================== */

    function createBoard() {
        const board = {
            version: 1,
            width: WIDTH,
            height: HEIGHT,
            seed: 19441219,
            tiles: [],
            cities: []
        };

        for (let y = 0; y < HEIGHT; y++) {
            for (let x = 0; x < WIDTH; x++) {
                board.tiles.push({
                    q: x - Math.floor(y / 2),
                    r: y,
                    type: "grass",
                    elevation: 0.45,
                    road: [],
                    river: []
                });
            }
        }

        function at(x, y) {
            if (
                !Number.isInteger(x) ||
                !Number.isInteger(y) ||
                x < 0 ||
                x >= WIDTH ||
                y < 0 ||
                y >= HEIGHT
            ) {
                return null;
            }

            return board.tiles[y * WIDTH + x];
        }

        function axialAt(q, r) {
            return at(q + Math.floor(r / 2), r);
        }

        function hexDistance(a, b) {
            const dq = a.q - b.q;
            const dr = a.r - b.r;

            return (
                Math.abs(dq) +
                Math.abs(dr) +
                Math.abs(dq + dr)
            ) / 2;
        }

        function patch(cx, cy, rx, ry, type, elevation) {
            for (let y = 0; y < HEIGHT; y++) {
                for (let x = 0; x < WIDTH; x++) {
                    const dx = (x - cx) / rx;
                    const dy = (y - cy) / ry;

                    if (dx * dx + dy * dy <= 1) {
                        const tile = at(x, y);

                        tile.type = type;
                        tile.elevation = elevation;
                    }
                }
            }
        }

        function connect(a, b, field) {
            const direction = DIRECTIONS.findIndex(
                ([dq, dr]) =>
                    a.q + dq === b.q &&
                    a.r + dr === b.r
            );

            if (direction < 0) {
                throw new Error("Nonadjacent Bastogne route.");
            }

            const opposite = (direction + 3) % 6;

            if (!a[field].includes(direction)) {
                a[field].push(direction);
            }

            if (!b[field].includes(opposite)) {
                b[field].push(opposite);
            }
        }

        function route(field, points) {
            for (let i = 1; i < points.length; i++) {
                let current = at(...points[i - 1]);
                const target = at(...points[i]);

                if (!current || !target) {
                    throw new Error("Bastogne route outside board.");
                }

                while (current !== target) {
                    const options = DIRECTIONS
                        .map(([dq, dr]) =>
                            axialAt(
                                current.q + dq,
                                current.r + dr
                            )
                        )
                        .filter(Boolean)
                        .filter(tile =>
                            hexDistance(tile, target) <
                            hexDistance(current, target)
                        )
                        .sort((a, b) =>
                            hexDistance(a, target) -
                            hexDistance(b, target)
                        );

                    const next = options[0];

                    if (!next) {
                        throw new Error("Broken Bastogne route.");
                    }

                    connect(current, next, field);
                    current = next;
                }
            }
        }

        const places = {
            "Bastogne": [24, 26], "Foy": [25, 18], "Noville": [27, 12],
            "Champs": [13, 23], "Hemroulle": [18, 25], "Marvie": [32, 32],
            "Assenois": [18, 37], "Sibret": [10, 36],
            "Neufchâteau": [3, 49], "Wardins": [38, 28]
        };
        for (const [cx, cy, rx, ry, terrain, elevation] of [
            [10, 12, 9, 7, "forest", 0.53], [34, 13, 10, 9, "forest", 0.54],
            [35, 22, 8, 5, "hills", 0.65], [12, 29, 8, 5, "hills", 0.62],
            [38, 38, 8, 9, "forest", 0.55], [20, 45, 8, 7, "forest", 0.54],
            [9, 43, 7, 5, "hills", 0.63]
        ]) patch(cx, cy, rx, ry, terrain, elevation);

        for (const [x, y] of Object.values(places)) {
            const tile = at(x, y);
            tile.type = "city";
            board.cities.push({ q: tile.q, r: tile.r });
        }

        // Seven schematic road approaches radiate from Bastogne.
        for (const points of [
            ["Bastogne", "Foy", "Noville", [27, 0]],
            ["Bastogne", [31, 22], [47, 17]],
            ["Bastogne", "Wardins", [47, 28]],
            ["Bastogne", "Marvie", [39, 42], [47, 48]],
            ["Bastogne", "Assenois", [11, 42], "Neufchâteau"],
            ["Bastogne", "Sibret", [0, 36]],
            ["Bastogne", "Hemroulle", "Champs", [0, 21]]
        ]) route("road", points.map(point => typeof point === "string" ? places[point] : point));
        return { board, places };
    }

    function create() {
        const { board, places } = createBoard();
        const descriptions = {
            Bastogne: "The road hub at the center of the American perimeter.",
            Foy: "Village between Bastogne and the northern outpost at Noville.",
            Noville: "Northern approach where American infantry and armor delayed the German advance.",
            Champs: "Village on the western perimeter.",
            Hemroulle: "Western sector reached by part of the Christmas Day attack.",
            Marvie: "Southeastern anchor of the American perimeter.",
            Assenois: "Approach used by the American relief column on 26 December.",
            Sibret: "Southwestern map landmark.",
            "Neufchâteau": "Southwestern staging point for this board.",
            Wardins: "Eastern map landmark."
        };
        const setup = [
            ["Bastogne", "city", ARMY_UNIT.INFANTRY, 8],
            ["Bastogne", "city", ARMY_UNIT.MEDIUM_TANK, 3],
            ["Foy", "field", ARMY_UNIT.INFANTRY, 4],
            ["Noville", "field", ARMY_UNIT.LIGHT_TANK, 3],
            ["Champs", "field", ARMY_UNIT.INFANTRY, 4],
            ["Hemroulle", "field", ARMY_UNIT.FIELD_ARTILLERY, 3],
            ["Marvie", "field", ARMY_UNIT.INFANTRY, 4],
            ["Bastogne", "city", ARMY_UNIT.ENGINEERS, 3]
        ];
        const historicalEvent = (id, turn, title, body) => ({
            id, turn, phase: "startTurn", type: "message", title,
            message: title, historicalContext: context(body, SOURCE)
        });
        return {
            header: {
                title: "Siege of Bastogne",
                boardName: "Bastogne and approaches, Belgian Ardennes",
                preamble: "Belgian Ardennes, 19–26 December 1944. Bastogne was a road hub in the path of the German winter offensive. American troops formed a perimeter around the town as German forces cut the roads in and out. A column of the U.S. 4th Armored Division reached the perimeter from Assenois on 26 December.",
                summary: context(
                    "19–26 December 1944. American forces held the Bastogne crossroads through the siege. The historical timeline ends when the 4th Armored Division reaches the perimeter from Assenois.\n\nOne turn represents one day. Terrain, road geometry, starting ownership, counter strengths and supplies are game abstractions. Historical messages do not place relief units or decide victory.",
                    SOURCE
                )
            },
            startDate: "1944-12-19",
            durationTurns: 8,
            playerNation: "AMERICAN",
            armies: [
                { id: "AMERICAN", label: "American", name: "American Forces", nation: "AMERICAN", color: "#b6c183", useExistingArmy: true },
                {
                    id: "GERMAN", label: "German", name: "German Forces", nation: "GERMAN", color: "#c1cbca",
                    deployments: [
                        { type: ARMY_UNIT.INFANTRY, amount: 7, x: 30, y: 13 },
                        { type: ARMY_UNIT.MEDIUM_TANK, amount: 6, x: 35, y: 20 },
                        { type: ARMY_UNIT.INFANTRY, amount: 6, x: 36, y: 29 },
                        { type: ARMY_UNIT.FIELD_ARTILLERY, amount: 3, x: 39, y: 27 },
                        { type: ARMY_UNIT.MEDIUM_TANK, amount: 4, x: 19, y: 32 },
                        { type: ARMY_UNIT.INFANTRY, amount: 4, x: 11, y: 25 }
                    ]
                }
            ],
            map: { type: "board", board },
            fixedSites: Object.entries(places).map(([name, [x, y]]) => ({
                name, x, y,
                owner: ["Bastogne", "Foy", "Noville", "Champs", "Hemroulle", "Marvie", "Neufchâteau"].includes(name)
                    ? "AMERICAN" : null,
                historicalContext: context(descriptions[name], SOURCE)
            })),
            city: { name: "Bastogne", population: 0, industry: 1, hasAirfield: false, fuel: 100, ammo: 120, historicalContext: context(descriptions.Bastogne, SOURCE) },
            base: { name: "Neufchâteau", population: 0, industry: 1, hasAirfield: false, fuel: 180, ammo: 140, historicalContext: context(descriptions["Neufchâteau"], SOURCE) },
            timeline: [
                {
                    id: "initial_forces", turn: 1, phase: "startTurn", type: "initialSetup",
                    nation: "AMERICAN", title: "19 Dec — Opening deployment",
                    deployments: setup.map(([site, at, type, amount]) => {
                        const [x, y] = places[site];
                        return { type, amount, at, x, y };
                    }),
                    message: "Illustrative American perimeter forces deployed."
                },
                historicalEvent("perimeter", 1, "19 Dec — Perimeter takes shape", "The 101st Airborne and attached armor organize the defense around Bastogne."),
                historicalEvent("noville", 2, "20 Dec — Northern outposts fall back", "American defenders withdraw from Noville toward the perimeter."),
                historicalEvent("encirclement", 3, "21 Dec — Roads cut", "German forces cut the road approaches and isolate the defenders."),
                historicalEvent("surrender_demand", 4, "22 Dec — Surrender demand rejected", "Acting division commander Anthony McAuliffe rejects the German demand."),
                historicalEvent("airlift", 5, "23 Dec — Weather clears", "Improved flying conditions allow Allied aircraft to bring supplies."),
                historicalEvent("western_attack", 7, "25 Dec — Western perimeter attacked", "German forces attack near Champs and Hemroulle."),
                historicalEvent("relief", 8, "26 Dec — Relief reaches Bastogne", "A 4th Armored Division spearhead makes contact from the direction of Assenois.")
            ]
        };
    }

    return Object.freeze({ create });
})();
