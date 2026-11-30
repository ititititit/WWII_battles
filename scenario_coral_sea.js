"use strict";

const CoralSeaScenario = (() => {
    const WIDTH = 30;
    const HEIGHT = 22;

    const places = [
        {
            name: "Port Moresby",
            x: 3, y: 10,
            owner: "AMERICAN",
            industry: 2,
            hasAirfield: true,
            fuel: 140,
            ammo: 120,
            context: "Allied headquarters and primary airbase on the southern coast of New Guinea, main objective of the Japanese Operation MO invasion."
        },
        {
            name: "Milne Bay",
            x: 7, y: 11,
            owner: "AMERICAN",
            industry: 1,
            hasAirfield: true,
            fuel: 80,
            ammo: 60,
            context: "Eastern tip of New Guinea guarding the Jomard Passage and the approaches from the Solomon Sea into the Coral Sea."
        },
        {
            name: "Tulagi",
            x: 24, y: 6,
            owner: "JAPANESE",
            industry: 1,
            hasAirfield: true,
            fuel: 90,
            ammo: 80,
            context: "Seized by Japanese forces on 3 May 1942 to establish a seaplane base covering the eastern flank of the Coral Sea."
        },
        {
            name: "Guadalcanal",
            x: 23, y: 8,
            owner: null,
            industry: 0,
            hasAirfield: false,
            context: "Large mountainous island across Ironbottom Sound from Tulagi."
        }
    ];

    function terrainAt(x, y) {
        // New Guinea mainland (west): Owen Stanley spine + coastal jungle/grass
        if (x <= 1 && y >= 4 && y <= 11) return "mountains";
        if (x === 2 && y >= 5 && y <= 11) return y <= 8 ? "mountains" : "hills";
        if (x === 3 && y >= 6 && y <= 10) return "grass";
        if (x >= 4 && x <= 7 && y >= 8 && y <= 11) {
            if (x === 5 && y === 9) return "hills";
            return "grass";
        }
        // D'Entrecasteaux & Trobriand islands north of Milne Bay
        if ((x === 6 && y === 7) || (x === 7 && y === 8)) return "forest";

        // Louisiade Archipelago (Misima, Tagula, Rossel) extending SE from New Guinea
        if ((x === 10 && y === 11) || (x === 12 && y === 12) || (x === 14 && y === 13)) {
            return "hills";
        }

        // Solomon Islands chain (northeast / east): New Georgia, Santa Isabel, Guadalcanal, Malaita, San Cristobal
        if (x >= 18 && x <= 20 && y >= 1 && y <= 3) return "forest"; // New Georgia
        if (x >= 22 && x <= 24 && y >= 1 && y <= 2) return "forest"; // Santa Isabel
        if ((x === 22 || x === 23) && (y === 8 || y === 9)) return "mountains"; // Guadalcanal
        if (x === 24 && y === 6) return "grass"; // Tulagi / Florida Island
        if (x >= 26 && x <= 27 && y >= 4 && y <= 7) return "forest"; // Malaita
        if (x >= 27 && x <= 29 && y >= 9 && y <= 10) return "hills"; // San Cristobal
        if ((x === 24 || x === 25) && y === 13) return "forest"; // Rennell Island

        return "ocean";
    }

    function createBoard() {
        const tiles = Array.from({ length: WIDTH * HEIGHT }, (_, i) => {
            const x = i % WIDTH;
            const y = Math.floor(i / WIDTH);
            const type = terrainAt(x, y);
            return {
                q: x - Math.floor(y / 2),
                r: y,
                type,
                elevation: { ocean: 0.1, grass: 0.4, forest: 0.5, hills: 0.65, mountains: 0.85 }[type] ?? 0.4,
                road: [],
                river: []
            };
        });

        const cities = places.map(({ x, y }) => {
            const tile = tiles[y * WIDTH + x];
            tile.type = "city";
            tile.elevation = 0.4;
            return { q: tile.q, r: tile.r };
        });

        // Coastal road linking Port Moresby and Milne Bay along southern Papua
        const roadPairs = [
            [[3, 10], [4, 10]],
            [[4, 10], [5, 11]],
            [[5, 11], [6, 11]],
            [[6, 11], [7, 11]]
        ];
        for (const [[x1, y1], [x2, y2]] of roadPairs) {
            const a = tiles[y1 * WIDTH + x1];
            const b = tiles[y2 * WIDTH + x2];
            const dir = HEX_DIRS.findIndex(([dq, dr]) => a.q + dq === b.q && a.r + dr === b.r);
            if (dir !== -1) {
                a.road.push(dir);
                b.road.push((dir + 3) % 6);
            }
        }

        return { version: 1, width: WIDTH, height: HEIGHT, seed: 19420504, tiles, cities };
    }

    function create() {
        const { unit, history, fleetGoal } = FixedScenario;
        return {
            id: "coral_sea",
            startDate: "1942-05-04",
            durationTurns: 6,
            playerNation: "AMERICAN",
            header: {
                title: "Battle of the Coral Sea",
                boardName: "Coral Sea, Solomon Sea & New Guinea",
                preamble: "4–8 May 1942. Japan launched Operation MO to seize Tulagi and Port Moresby, covered by light carrier Shōhō and fleet carriers Shōkaku and Zuikaku. Admiral Fletcher's Task Forces 17, 11, and 44—centered on USS Yorktown and USS Lexington—moved to intercept in the first naval battle fought entirely beyond visual range.",
                summary: "4–8 May 1942. Sink the Japanese Port Moresby Invasion Transports (2 groups) or defend Port Moresby until the end of round 6. Land-based bombers at Port Moresby can strike ships in range and resupply at Allied airfields. Fleet positions and strengths are abstracted for play.\n\nSource: https://www.history.navy.mil/our-collections/photography/wars-and-events/world-war-ii/battle-of-the-coral-sea/battle-of-the-coral-sea--events-of-8-may-1942.html"
            },
            map: { type: "board", board: createBoard() },
            fixedSites: places.map(({ name, x, y, owner, industry, hasAirfield, fuel, ammo, context }) => ({
                name,
                x,
                y,
                owner: owner ?? null,
                industry: industry ?? 0,
                hasAirfield: hasAirfield ?? false,
                fuel: fuel ?? 60,
                ammo: ammo ?? 50,
                historicalContext: context ?? ""
            })),
            armies: [
                {
                    id: "US",
                    nation: "AMERICAN",
                    label: "Allied Task Forces",
                    name: "Allied Naval & Air Forces",
                    color: "#b6c183",
                    useExistingArmy: true
                },
                {
                    id: "IJN",
                    nation: "JAPANESE",
                    label: "Imperial Japanese Navy",
                    name: "IJN Operation MO Forces",
                    color: "#e49c88",
                    deployments: [
                        // MO Carrier Striking Force (Takagi / Hara) sweeping east of the Solomons
                        unit("FLEET_CARRIER", 11, 25, 2, "Japanese", "Shōkaku"),
                        unit("FLEET_CARRIER", 11, 27, 3, "Japanese", "Zuikaku"),
                        unit("CRUISER", 7, 25, 3, "Japanese", "Myōkō"),
                        unit("CRUISER", 7, 26, 2, "Japanese", "Haguro"),
                        unit("DESTROYER", 6, 24, 3, "Japanese", "Ariake"),
                        // Port Moresby Invasion & Close Cover Group (Goto) descending from Rabaul through Solomon Sea
                        unit("LIGHT_CARRIER", 7, 11, 5, "Japanese", "Shōhō"),
                        unit("CRUISER", 7, 12, 6, "Japanese", "Aoba"),
                        unit("CRUISER", 6, 10, 6, "Japanese", "Kinugasa"),
                        unit("DESTROYER", 6, 9, 5, "Japanese", "Sazanami"),
                        unit("TRANSPORT", 8, 9, 3, "Japanese", "MO Invasion Transports West"),
                        unit("TRANSPORT", 8, 11, 3, "Japanese", "MO Invasion Transports East"),
                        // Rabaul / Tulagi land-based air groups
                        unit("NAVAL_BOMBER", 8, 13, 2, "Japanese", "Rabaul Betty Strike Group"),
                        unit("NAVAL_FIGHTER", 7, 24, 6, "Japanese", "Tulagi Seaplane Fighters")
                    ]
                }
            ],
            fleetObjective: {
                deadlineWinner: "US",
                goals: [
                    fleetGoal("US", "IJN", 2, ["MO Invasion Transports West", "MO Invasion Transports East"]),
                    fleetGoal("IJN", "US", 2, ["USS Lexington", "USS Yorktown"])
                ]
            },
            timeline: [
                {
                    id: "opening",
                    turn: 1,
                    phase: "startTurn",
                    type: "initialSetup",
                    nation: "AMERICAN",
                    title: "4 May · Allied task forces converge",
                    deployments: [
                        // TF 17 (Yorktown)
                        unit("FLEET_CARRIER", 11, 21, 14, "American", "USS Yorktown"),
                        unit("CRUISER", 7, 20, 13, "American", "USS Astoria"),
                        unit("CRUISER", 7, 22, 14, "American", "USS Portland"),
                        unit("DESTROYER", 6, 20, 15, "American", "USS Sims"),
                        // TF 11 (Lexington)
                        unit("FLEET_CARRIER", 12, 16, 16, "American", "USS Lexington"),
                        unit("CRUISER", 8, 15, 15, "American", "USS Minneapolis"),
                        unit("CRUISER", 7, 17, 16, "American", "USS New Orleans"),
                        unit("DESTROYER", 6, 15, 17, "American", "USS Phelps"),
                        // TF 44 (Crace's ANZAC Support Group)
                        unit("CRUISER", 7, 11, 15, "Australian", "HMAS Australia"),
                        unit("CRUISER", 7, 12, 16, "American", "USS Chicago"),
                        // SWPA Land-Based Air at Port Moresby & Milne Bay
                        unit("NAVAL_BOMBER", 8, 3, 10, "American", "SWPA B-17 / B-26 Group"),
                        unit("NAVAL_FIGHTER", 7, 7, 11, "American", "Milne Bay Fighter Squadron")
                    ]
                },
                history(
                    "tulagi_raid",
                    1,
                    "4 May · Yorktown strikes Tulagi",
                    "Carrier aircraft from USS Yorktown raid Japanese landing forces and seaplanes at Tulagi."
                ),
                history(
                    "shoho_action",
                    3,
                    "7 May · Scratch one flattop!",
                    "Allied carrier aircraft locate and sink the light carrier Shōhō near Misima in the Louisiade Archipelago."
                ),
                history(
                    "carrier_duel",
                    5,
                    "8 May · First carrier-vs-carrier duel",
                    "Shōkaku is heavily damaged and retires, while USS Lexington is fatally stricken and USS Yorktown damaged. Japan abandons the Port Moresby seaborne invasion."
                )
            ]
        };
    }

    return Object.freeze({ create });
})();
