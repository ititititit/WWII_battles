"use strict";

const DunkirkScenario = (() => {
    const SOURCE = "https://www.operationdynamo.navy/dunkirk-little-ships/collections/documents/ADM%20199%20792";
    const WIDTH = 23;
    const HEIGHT = 17;

    const places = [
        { name: "Dunkirk East Mole", x: 7, y: 4, capacity: 8,
            context: "The harbor breakwater served as an embarkation pier for larger ships." },
        { name: "Malo-les-Bains", x: 10, y: 3, capacity: 4 },
        { name: "Bray-Dunes", x: 16, y: 2, capacity: 3 },
        { name: "Gravelines", x: 3, y: 7 },
        { name: "Bergues", x: 8, y: 10 },
        { name: "Hondschoote", x: 14, y: 10 },
        { name: "Furnes", x: 19, y: 7 },
        { name: "Wormhout", x: 9, y: 14, german: true }
    ];

    function createBoard() {
        const coast = [7, 7, 7, 7, 6, 6, 5, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 1, 1];
        const tiles = Array.from({ length: WIDTH * HEIGHT }, (_, i) => {
            const x = i % WIDTH;
            const y = Math.floor(i / WIDTH);
            return {
                q: x - Math.floor(y / 2), r: y,
                type: y < coast[x] ? "ocean" : "grass",
                elevation: y < coast[x] ? 0.15 : 0.4,
                road: [], river: []
            };
        });

        const cities = places.map(({ x, y }) => {
            const tile = tiles[y * WIDTH + x];
            tile.type = "city";
            tile.elevation = 0.4;
            return { q: tile.q, r: tile.r };
        });

        const directions = typeof HEX_DIRS !== "undefined"
            ? HEX_DIRS
            : [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

        function route(field, points) {
            for (let i = 1; i < points.length; i++) {
                const [x, y] = points[i - 1];
                const [nextX, nextY] = points[i];
                const from = tiles[y * WIDTH + x];
                const to = tiles[nextY * WIDTH + nextX];
                let current = from;
                while (current !== to) {
                    const hexDist = tile => Math.max(
                        Math.abs(tile.q - to.q), Math.abs(tile.r - to.r),
                        Math.abs(tile.q + tile.r - to.q - to.r)
                    );
                    const direction = directions.findIndex(([dq, dr]) => {
                        const r = current.r + dr;
                        const nx = current.q + dq + Math.floor(r / 2);
                        const next = r >= 0 && r < HEIGHT && nx >= 0 && nx < WIDTH ? tiles[r * WIDTH + nx] : null;
                        return next && next.type !== "ocean" && hexDist(next) < hexDist(current);
                    });
                    if (direction === -1) throw new Error("Invalid Dunkirk route segment.");
                    const [dq, dr] = directions[direction];
                    const r = current.r + dr;
                    const next = tiles[r * WIDTH + current.q + dq + Math.floor(r / 2)];
                    if (!current[field].includes(direction)) current[field].push(direction);
                    const reverse = (direction + 3) % 6;
                    if (!next[field].includes(reverse)) next[field].push(reverse);
                    current = next;
                }
            }
        }

        route("road", [[3,7],[4,7],[4,6],[5,6],[6,5],[7,5],[7,4],
            [8,4],[9,4],[10,3],[11,3],[12,3],[13,3],[14,3],[15,3],[16,3],[16,2]]);
        route("road", [[7,4],[7,5],[8,6],[8,7],[8,8],[8,9],[8,10],
            [8,11],[9,12],[9,13],[9,14]]);
        route("road", [[8,10],[9,10],[10,10],[11,10],[12,10],[13,10],[14,10],
            [15,10],[16,10],[17,10],[17,9],[18,8],[18,7],[19,7]]);
        route("road", [[16,3],[17,4],[17,5],[18,6],[18,7]]);
        route("river", [[3,7],[4,8],[4,9],[5,10],[6,10],[7,10],[8,10],[9,10],
            [10,10],[11,10],[12,9],[13,9],[14,9],[15,8],[16,8],[17,8],[18,8],[18,7]]);

        return { version: 1, width: WIDTH, height: HEIGHT, seed: 19400526, tiles, cities };
    }

    function create() {
        const infantry = ARMY_UNIT.INFANTRY;
        const engineers = ARMY_UNIT.ENGINEERS;
        const group = (type, amount, x, y, nationality, label) => ({ type, amount, x, y, at: "field", nationality, label });
        const historicalEvent = (id, turn, title, historicalContext) => ({
            id, turn, phase: "startTurn", type: "message", title,
            message: title, historicalContext: historicalContext + "\n\nSource: " + SOURCE
        });

        return {
            id: "battle_of_dunkirk",
            header: {
                title: "Battle of Dunkirk",
                boardName: "Dunkirk perimeter and embarkation beaches",
                preamble: "Northern France, 26 May–4 June 1940. British and French troops fell back toward Dunkirk with the sea behind them. Operation Dynamo brought ships to the harbor and neighboring beaches while Allied troops held the perimeter. The aim was to save the trapped force by getting it across the Channel.",
                summary: "Operation Dynamo, 26 May–4 June 1940. Withdraw the Allied forces to the East Mole, Malo-les-Bains or Bray-Dunes. Select a group at an Allied-held embarkation point and click Evacuate. Get 34 of the 45 starting strength points out by the end of 4 June for an Allied victory. Embarkation capacity resets each morning. The map, capacities and counters are simplified for play.\n\nSource: " + SOURCE
            },
            startDate: "1940-05-26",
            durationTurns: 10,
            playerNation: "AMERICAN",
            evacuation: { forceID: "ALLIED", target: 34 },
            map: { type: "board", board: createBoard() },
            fixedSites: places.map(({ name, x, y, capacity, context, german }) => ({
                name, x, y, evacuationCapacity: capacity,
                owner: german ? "GERMAN" : "AMERICAN",
                industry: 0,
                historicalContext: context ?? (capacity
                    ? "Beach embarkation sector east of Dunkirk harbor. Small boats helped shuttle troops to larger vessels."
                    : "")
            })),
            armies: [
                { id: "ALLIED", nation: "AMERICAN", label: "Allied", name: "Allied Perimeter Forces", color: "#b6c183", useExistingArmy: true },
                { id: "GERMAN", nation: "GERMAN", label: "German", name: "German Forces", color: "#c1cbca",
                    deployments: [
                        group(infantry, 8, 4, 12), group(infantry, 8, 9, 14),
                        group(engineers, 4, 12, 13), group(infantry, 8, 18, 12),
                        group(infantry, 6, 21, 10)
                    ] }
            ],
            timeline: [
                { id: "dunkirk_opening", turn: 1, phase: "startTurn", type: "initialSetup",
                    nation: "AMERICAN", title: "26 May · Opening deployment",
                    deployments: [
                        group(infantry, 7, 7, 4, "British", "BEF infantry"),
                        group(infantry, 7, 10, 3, "British", "BEF infantry"),
                        group(engineers, 5, 3, 7, "French", "Engineers"),
                        group(infantry, 8, 8, 10, "British", "Perimeter infantry"),
                        group(infantry, 7, 14, 10, "French", "Perimeter infantry"),
                        group(infantry, 6, 19, 7, "British", "Perimeter infantry"),
                        group(infantry, 5, 11, 11, "French", "Rearguard infantry")
                    ] },
                historicalEvent("dynamo_starts", 1, "26 May · Operation Dynamo begins",
                    "The Royal Navy begins evacuating Allied troops from Dunkirk and nearby beaches."),
                historicalEvent("dynamo_ends", 10, "4 June · Final day of evacuation",
                    "Operation Dynamo concludes after the final departures from Dunkirk.")
            ]
        };
    }

    return Object.freeze({ create });
})();
