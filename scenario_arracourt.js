"use strict";

/* =========================================================
   ARRACOURT SCENARIO

   Fixed 48 × 55 board.
   North is at the top.

   Historical narrative:
       Wikipedia articles listed in SOURCES.

   Map:
       Approximate interpretation of the supplied reference.
       Not a surveyed or geographically exact reconstruction.

   Game abstractions:
       Unit amounts, starting hexes, ownership, industry,
       population values and supplies are scenario settings.
       Population values are deliberately left unspecified.

   Timeline:
       One turn per day, 18–29 September 1944.
       Historical messages do not execute combat actions.
========================================================= */

const ArracourtScenario = (() => {

    const SOURCES = {
        battle:
            "https://en.wikipedia.org/wiki/Battle_of_Arracourt",

        arracourt:
            "https://en.wikipedia.org/wiki/Arracourt",

        luneville:
            "https://en.wikipedia.org/wiki/Lun%C3%A9ville",

        chateauSalins:
            "https://en.wikipedia.org/wiki/Ch%C3%A2teau-Salins"
    };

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
            seed: 19440918,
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
                throw new Error("Nonadjacent Arracourt route.");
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
                    throw new Error("Arracourt route outside board.");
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
                        throw new Error("Broken Arracourt route.");
                    }

                    connect(current, next, field);
                    current = next;
                }
            }
        }

        // Broad rolling ground. These are approximate areas,
        // not individual surveyed contour lines.
        patch(26, 16, 12, 7, "hills", 0.66);
        patch(30, 23, 10, 6, "hills", 0.64);
        patch(13, 24, 8, 6, "hills", 0.63);
        patch(36, 9, 9, 5, "hills", 0.65);
        patch(15, 46, 9, 6, "hills", 0.62);

        // Woodland blocks interpreted from the supplied image.
        // Bezange sector, west/northwest of Arracourt.
        patch(10, 12, 8, 7, "forest", 0.56);
        patch(7, 18, 5, 5, "forest", 0.53);
        patch(15, 9, 5, 4, "forest", 0.57);

        // Northeastern woodland.
        patch(35, 4, 11, 4, "forest", 0.55);
        patch(43, 14, 5, 8, "forest", 0.56);

        // Parroy sector, east of the central-southern corridor.
        patch(35, 32, 10, 7, "forest", 0.56);
        patch(40, 38, 7, 6, "forest", 0.54);

        // Southern and southwestern woodland.
        patch(7, 34, 6, 8, "forest", 0.54);
        patch(8, 47, 7, 6, "forest", 0.55);
        patch(32, 49, 9, 5, "forest", 0.53);

        // A few smaller wooded areas.
        patch(17, 29, 3, 3, "forest", 0.52);
        patch(28, 10, 3, 3, "forest", 0.54);
        patch(43, 48, 3, 4, "forest", 0.52);

        // Approximate waterways.
        // Seille corridor in the northern part of the board.
        route("river", [
            [0, 11], [8, 10], [16, 9],
            [23, 8], [31, 9], [39, 7], [47, 6]
        ]);

        // Sânon / canal corridor across the middle.
        // The existing engine uses one river overlay for both.
        route("river", [
            [0, 31], [8, 30], [16, 28],
            [24, 27], [32, 26], [40, 27], [47, 25]
        ]);

        // Meurthe corridor through the Lunéville sector.
        route("river", [
            [12, 54], [13, 49], [16, 44],
            [18, 40], [14, 37], [8, 36], [0, 37]
        ]);

        // Vezouze corridor toward Lunéville.
        route("river", [
            [47, 43], [40, 42], [32, 41],
            [25, 40], [18, 40]
        ]);

        // Fixed towns.
        const towns = [
            [22, 5],   // Château-Salins
            [23, 20],  // Arracourt
            [20, 40]   // Lunéville
        ];

        for (const [x, y] of towns) {
            const tile = at(x, y);

            tile.type = "city";

            board.cities.push({
                q: tile.q,
                r: tile.r
            });
        }

        // Approximate road corridors.
        route("road", [
            [22, 5], [21, 10], [22, 15], [23, 20]
        ]);

        route("road", [
            [23, 20], [22, 25], [21, 30],
            [21, 35], [20, 40]
        ]);

        route("road", [
            [0, 20], [10, 20], [17, 21],
            [23, 20], [32, 20], [40, 21], [47, 22]
        ]);

        route("road", [
            [0, 40], [10, 40], [20, 40],
            [30, 40], [39, 41], [47, 43]
        ]);

        route("road", [
            [23, 20], [28, 24], [33, 29],
            [37, 35], [39, 41]
        ]);

        route("road", [
            [22, 5], [31, 6], [39, 8], [47, 10]
        ]);

        return board;
    }

    /* =====================================================
       SCENARIO DATA
    ===================================================== */

    function create() {
        const locations = [
            {
                name: "Arracourt",
                x: 23,
                y: 20,
                owner: "AMERICAN",

                historicalContext: context(
                    "Arracourt is a commune in northeastern " +
                    "France. The nearby armored battle took " +
                    "place on 18–29 September 1944.\n\n" +
                    "Map note: its hex position is approximate.",
                    SOURCES.arracourt
                )
            },
            {
                name: "Lunéville",
                x: 20,
                y: 40,
                owner: "AMERICAN",

                historicalContext: context(
                    "Lunéville lies where the Vezouze meets " +
                    "the Meurthe. Its palace was a residence " +
                    "of the dukes of Lorraine.\n\n" +
                    "Map note: it anchors the southern part " +
                    "of this simplified board.",
                    SOURCES.luneville
                )
            },
            {
                name: "Château-Salins",
                x: 22,
                y: 5,
                owner: null,

                historicalContext: context(
                    "Château-Salins is a commune in Moselle. " +
                    "Its development was associated with " +
                    "salt extraction and a medieval castle.\n\n" +
                    "Map note: its starting ownership is left " +
                    "unassigned as a game abstraction.",
                    SOURCES.chateauSalins
                )
            }
        ];

        function historicalEvent(id, turn, title, body) {
            return {
                id,
                turn,
                phase: "startTurn",
                type: "message",
                title,
                message: title,
                historicalContext: context(body, SOURCES.battle)
            };
        }

        return {
            header: {
                title: "Battle of Arracourt",
                boardName: "Arracourt–Lunéville, Lorraine",

                preamble: "Lorraine, 18–29 September 1944. American armored forces had pushed into eastern France when the German Fifth Panzer Army counterattacked. Around Arracourt, combat commands of the U.S. 4th Armored Division fought to absorb that blow and keep their foothold in Lorraine.",
                summary: context(
                    "On 18–29 September 1944, U.S. armored " +
                    "forces resisted the German Fifth Panzer " +
                    "Army in Lorraine. Combat Command A of " +
                    "the 4th Armored Division played a central " +
                    "role. The battle ended in an American victory.\n\n" +
                    "SCENARIO NOTES\n" +
                    "One turn represents one day, beginning " +
                    "18 September. This is an educational board " +
                    "with approximate terrain and routes.\n\n" +
                    "Unit amounts, supplies, industry, ownership " +
                    "and deployment hexes are game abstractions. " +
                    "Population figures are unspecified. Historical " +
                    "events provide context rather than scripted " +
                    "combat results.",
                    SOURCES.battle
                )
            },

            startDate: "1944-09-18",
            durationTurns: 12,
            playerNation: "AMERICAN",

			armies: [
				{
					id: "AMERICAN",
					label: "American",
					name: "American Forces",
					nation: "AMERICAN",
					color: "#b6c183",
			
					// Already deployed by the existing initialSetup event.
					useExistingArmy: true
				},
			
				{
					id: "GERMAN",
					label: "German",
					name: "German Forces",
					nation: "GERMAN",
					color: "#c1cbca",
			
					// Illustrative starting forces, not a historical OOB.
					deployments: [
						{
							type: ARMY_UNIT.MEDIUM_TANK,
							amount: 8,
							x: 37,
							y: 20
						},
						{
							type: ARMY_UNIT.INFANTRY,
							amount: 8,
							x: 37,
							y: 20
						},
						{
							type: ARMY_UNIT.MEDIUM_TANK,
							amount: 6,
							x: 34,
							y: 24
						},
						{
							type: ARMY_UNIT.FIELD_ARTILLERY,
							amount: 4,
							x: 39,
							y: 23
						},
						{
							type: ARMY_UNIT.LIGHT_TANK,
							amount: 4,
							x: 32,
							y: 18
						},
						{
							type: ARMY_UNIT.TRUCK,
							amount: 4,
							x: 40,
							y: 21
						}
					]
				}
			],

            map: {
                type: "board",
                board: createBoard()
            },

            fixedSites: locations,

            // Compatibility with the existing random-board mode.
            city: {
                name: locations[0].name,
                population: 0,
                industry: 1,
                hasAirfield: false,
                fuel: 160,
                ammo: 100,
                historicalContext: locations[0].historicalContext
            },

            base: {
                name: locations[1].name,
                population: 0,
                industry: 2,
                hasAirfield: false,
                fuel: 220,
                ammo: 160,
                historicalContext: locations[1].historicalContext
            },

            timeline: [
                {
                    id: "initial_forces",
                    turn: 1,
                    phase: "startTurn",
                    type: "initialSetup",
                    nation: "AMERICAN",

                    title: "18 Sep — Opening deployment",

                    historicalContext: context(
                        "CCA defended the Arracourt salient " +
                        "with armor, infantry, engineers, " +
                        "artillery and tank destroyers.\n\n" +
                        "The units below are illustrative counters, " +
                        "not a verified order of battle. Amounts " +
                        "are game strength points, not vehicle " +
                        "or personnel counts.",
                        SOURCES.battle
                    ),

                    deployments: [
                        {
                            type: ARMY_UNIT.MEDIUM_TANK,
                            amount: 8,
                            at: "city",
                            x: 23,
                            y: 20
                        },
                        {
                            type: ARMY_UNIT.INFANTRY,
                            amount: 8,
                            at: "city",
                            x: 23,
                            y: 20
                        },
                        {
                            type: ARMY_UNIT.FIELD_ARTILLERY,
                            amount: 4,
                            at: "field",
                            x: 21,
                            y: 21
                        },
                        {
                            type: ARMY_UNIT.ENGINEERS,
                            amount: 3,
                            at: "field",
                            x: 25,
                            y: 21
                        },
                        {
                            type: ARMY_UNIT.LIGHT_TANK,
                            amount: 4,
                            at: "field",
                            x: 26,
                            y: 19
                        },
                        {
                            type: ARMY_UNIT.INFANTRY,
                            amount: 6,
                            at: "base",
                            x: 20,
                            y: 40
                        },
                        {
                            type: ARMY_UNIT.MEDIUM_TANK,
                            amount: 4,
                            at: "base",
                            x: 20,
                            y: 40
                        },
                        {
                            type: ARMY_UNIT.TRUCK,
                            amount: 4,
                            at: "base",
                            x: 20,
                            y: 40
                        }
                    ],

                    message: "Illustrative American forces deployed."
                },

                historicalEvent(
                    "luneville_attack",
                    1,
                    "18 Sep — Lunéville attacked",
                    "The 111th Panzer Brigade attacked U.S. " +
                    "forces at Lunéville; the defenders repelled it."
                ),

                historicalEvent(
                    "arracourt_attack",
                    2,
                    "19 Sep — Arracourt fighting",
                    "The 113th Panzer Brigade penetrated CCA's " +
                    "outposts east and south of Arracourt."
                ),

                historicalEvent(
                    "renewed_attacks",
                    3,
                    "20 Sep — Renewed pressure",
                    "Further German attacks threatened CCA's " +
                    "headquarters and support units."
                ),

                historicalEvent(
                    "air_support",
                    4,
                    "21 Sep — Air support",
                    "Clearing skies enabled P-47 attacks " +
                    "against German ground forces."
                ),

                historicalEvent(
                    "chateau_salins_fighting",
                    7,
                    "24 Sep — Château-Salins sector",
                    "The 559th Volksgrenadier Division attacked " +
                    "Combat Command B near Château-Salins."
                ),

                historicalEvent(
                    "consolidation",
                    8,
                    "25 Sep — Consolidation ordered",
                    "Third Army received orders to suspend " +
                    "offensive operations and consolidate."
                ),

                historicalEvent(
                    "defensive_positions",
                    9,
                    "26 Sep — Defensive positions",
                    "The 4th Armored Division adopted a defensive " +
                    "posture; CCA moved to more defensible ground."
                ),

                historicalEvent(
                    "historical_conclusion",
                    12,
                    "29 Sep — Historical conclusion",
                    "The German counteroffensive failed. This " +
                    "marks the scenario's final historical day."
                )
            ]
        };
    }

    return Object.freeze({ create });

})();
