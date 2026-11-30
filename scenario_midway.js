"use strict";

const MidwayScenario = (() => {
    const WIDTH = 32;
    const HEIGHT = 22;

    const places = [
        {
            name: "Midway Atoll",
            x: 10, y: 9,
            owner: "AMERICAN",
            industry: 2,
            hasAirfield: true,
            fuel: 150,
            ammo: 140,
            context: "Sand and Eastern Islands—strategic U.S. airfield and submarine base 1,300 miles northwest of Honolulu, codenamed 'AF' in Japanese naval dispatches."
        },
        {
            name: "French Frigate Shoals",
            x: 20, y: 12,
            owner: "AMERICAN",
            industry: 0,
            hasAirfield: false,
            fuel: 50,
            ammo: 40,
            context: "Atoll midpoint in the Hawaiian chain used by U.S. seaplane tenders to refuel PBY Catalina flying boats—denying Japan a planned Operation K reconnaissance anchorage."
        },
        {
            name: "Honolulu & Pearl Harbor",
            x: 28, y: 17,
            owner: "AMERICAN",
            industry: 2,
            hasAirfield: true,
            fuel: 160,
            ammo: 140,
            context: "Pacific Fleet headquarters under Admiral Chester W. Nimitz, where Station HYPO broke the Japanese JN-25b naval code."
        }
    ];

    function terrainAt(x, y) {
        // Midway Atoll (Sand & Eastern Islands)
        if ((x === 10 || x === 11) && y === 9) return "grass";
        // Lisianski & Laysan Islands
        if ((x === 14 && y === 11) || (x === 17 && y === 11)) return "grass";
        // Gardner Pinnacles & French Frigate Shoals
        if ((x === 20 && y === 12) || (x === 21 && y === 11)) return "grass";
        // Necker & Nihoa
        if ((x === 23 && y === 13) || (x === 25 && y === 14)) return "hills";
        // Kauaʻi, Niʻihau, Oʻahu (Honolulu), Maui, and Hawaiʻi (Big Island)
        if ((x === 26 && y === 16) || (x === 27 && y === 16)) return "hills";
        if ((x === 28 && y === 17) || (x === 29 && y === 18)) return "grass";
        if ((x === 30 && y === 19) || (x === 31 && y === 19) || (x === 31 && y === 20)) return "mountains";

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
                elevation: { ocean: 0.1, grass: 0.4, hills: 0.65, mountains: 0.85 }[type] ?? 0.4,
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

        return { version: 1, width: WIDTH, height: HEIGHT, seed: 19420604, tiles, cities };
    }

    function create() {
        const { unit, history, fleetGoal } = FixedScenario;
        return {
            id: "midway",
            startDate: "1942-06-03",
            startTime: "04:00",
            hoursPerTurn: 6,
            durationTurns: 8,
            playerNation: "AMERICAN",
            header: {
                title: "Battle of Midway",
                boardName: "Midway Atoll & Hawaiian Archipelago",
                preamble: "3–7 June 1942. Admiral Isoroku Yamamoto sent the Combined Fleet to capture Midway Atoll and draw out the U.S. Pacific Fleet. Forewarned by Station HYPO codebreakers, Admiral Nimitz ambushed Vice Admiral Nagumo's First Carrier Striking Force northeast of Midway with Task Forces 16 and 17 under Spruance and Fletcher.",
                summary: "3–7 June 1942. As the U.S., sink at least 3 of Nagumo's 4 fleet carriers (Akagi, Kaga, Sōryū, Hiryū) or hold Midway until the end of round 8. As the IJN, sink 2 U.S. fleet carriers (Enterprise, Hornet, Yorktown). Midway's airfields can launch and resupply land-based strike aircraft.\n\nSource: https://en.wikipedia.org/wiki/Battle_of_Midway_order_of_battle"
            },
            map: { type: "board", board: createBoard() },
            fixedSites: places.map(({ name, x, y, owner, industry, hasAirfield, fuel, ammo, context }) => ({
                name,
                x,
                y,
                owner: owner ?? null,
                industry: industry ?? 0,
                hasAirfield: hasAirfield ?? false,
                fuel: fuel ?? 80,
                ammo: ammo ?? 70,
                historicalContext: context ?? ""
            })),
            armies: [
                {
                    id: "US",
                    nation: "AMERICAN",
                    label: "U.S. Pacific Fleet (TF 16 & 17)",
                    name: "U.S. Task Forces & Midway Garrison",
                    color: "#b6c183",
                    useExistingArmy: true
                },
                {
                    id: "IJN",
                    nation: "JAPANESE",
                    label: "IJN Combined Fleet",
                    name: "IJN Operation MI Forces",
                    color: "#e49c88",
                    deployments: [
                        // First Carrier Striking Force (Nagumo) approaching from the northwest
                        unit("FLEET_CARRIER", 11, 5, 4, "Japanese", "Akagi"),
                        unit("FLEET_CARRIER", 11, 6, 4, "Japanese", "Kaga"),
                        unit("FLEET_CARRIER", 10, 5, 5, "Japanese", "Sōryū"),
                        unit("FLEET_CARRIER", 10, 6, 5, "Japanese", "Hiryū"),
                        unit("BATTLESHIP", 9, 4, 4, "Japanese", "Haruna & Kirishima"),
                        unit("CRUISER", 8, 7, 5, "Japanese", "Tone & Chikuma"),
                        unit("DESTROYER", 7, 6, 6, "Japanese", "Nagara & DesRon 10"),
                        // Second Fleet & Support Force (Kondō / Kurita) approaching from the west-southwest
                        unit("LIGHT_CARRIER", 7, 2, 10, "Japanese", "Zuihō"),
                        unit("BATTLESHIP", 9, 1, 9, "Japanese", "Kongō & Hiei"),
                        unit("CRUISER", 8, 3, 11, "Japanese", "Atago & Chōkai"),
                        unit("CRUISER", 8, 3, 12, "Japanese", "Mikuma & Mogami"),
                        // Midway Transport Group (Tanaka)
                        unit("TRANSPORT", 8, 2, 12, "Japanese", "Tanaka Invasion Transports"),
                        unit("DESTROYER", 6, 3, 13, "Japanese", "Jintsū & DesRon 2")
                    ]
                }
            ],
            fleetObjective: {
                deadlineWinner: "US",
                goals: [
                    fleetGoal("US", "IJN", 3, ["Akagi", "Kaga", "Sōryū", "Hiryū"]),
                    fleetGoal("IJN", "US", 2, ["USS Enterprise", "USS Hornet", "USS Yorktown"])
                ]
            },
            timeline: [
                {
                    id: "opening",
                    turn: 1,
                    phase: "startTurn",
                    type: "initialSetup",
                    nation: "AMERICAN",
                    title: "3 June 04:00 · Task Forces 16 & 17 at Point Luck",
                    deployments: [
                        // Task Force 16 (Rear Admiral Raymond A. Spruance) northeast of Midway
                        unit("FLEET_CARRIER", 12, 16, 7, "American", "USS Enterprise"),
                        unit("FLEET_CARRIER", 11, 17, 8, "American", "USS Hornet"),
                        unit("CRUISER", 8, 16, 8, "American", "Minneapolis & New Orleans"),
                        unit("CRUISER", 7, 17, 7, "American", "Northampton & Pensacola"),
                        unit("DESTROYER", 6, 15, 8, "American", "DesRon 1 & 6"),
                        // Task Force 17 (Rear Admiral Frank Jack Fletcher)
                        unit("FLEET_CARRIER", 11, 18, 6, "American", "USS Yorktown"),
                        unit("CRUISER", 8, 19, 6, "American", "Astoria & Portland"),
                        unit("DESTROYER", 6, 18, 7, "American", "USS Hammann & DesRon 2"),
                        // Midway Island Air Group (MAG-22, 7th AF B-17/B-26, Patrol Wing 1/2 PBYs)
                        unit("NAVAL_BOMBER", 9, 10, 9, "American", "Midway SBD / TBF / B-17 Strike"),
                        unit("NAVAL_FIGHTER", 8, 11, 9, "American", "VMF-221 Fighters & PBY Patrol")
                    ]
                },
                history(
                    "pby_search",
                    1,
                    "3 June 04:00 · PBY Catalinas launch search",
                    "Long-range PBY flying boats fan out west from Midway; at 09:00 Ensign Jack Reid sights Tanaka's Midway Transport Group 500 miles west-southwest."
                ),
                history(
                    "nagumo_midway_strike",
                    3,
                    "4 June 04:30 · Nagumo strikes Midway Atoll",
                    "108 Japanese aircraft bomb Midway's installations while Midway-based Avengers, B-26s, SBDs, and B-17s launch uncoordinated counterattacks against Kidō Butai."
                ),
                history(
                    "nagumo_dilemma",
                    4,
                    "4 June 07:40 · Tone floatplane sights U.S. fleet",
                    "Caught mid-rearming between land bombs and anti-ship torpedoes, Nagumo turns northeast just as Enterprise and Yorktown SBD Dauntlesses dive at 10:25, fatally striking Akagi, Kaga, and Sōryū."
                ),
                history(
                    "hiryu_counterstrike",
                    5,
                    "4 June 12:05 · Hiryū counterstrikes Yorktown",
                    "Rear Admiral Tamon Yamaguchi's lone surviving carrier Hiryū launches two waves that cripple USS Yorktown before Enterprise dive bombers fatally bomb Hiryū at 17:00."
                ),
                history(
                    "yamamoto_withdrawal",
                    7,
                    "5–7 June · Combined Fleet abandons invasion",
                    "With all four fleet carriers sunk and heavy cruiser Mikuma lost during the retreat, Yamamoto cancels the Midway invasion."
                )
            ]
        };
    }

    return Object.freeze({ create });
})();
