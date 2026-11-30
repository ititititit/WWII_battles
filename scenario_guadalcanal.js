"use strict";

const GuadalcanalScenario = (() => {
    const WIDTH = 26;
    const HEIGHT = 20;

    const places = [
        {
            name: "Henderson Field",
            x: 13, y: 14,
            owner: "AMERICAN",
            industry: 2,
            hasAirfield: true,
            fuel: 160,
            ammo: 150,
            context: "Allied airfield on Lunga Point, Guadalcanal—base of the Cactus Air Force (Marine, Navy, and USAAF dive bombers and Wildcat fighters) whose daytime air superiority forced Japan to run night 'Tokyo Express' missions."
        },
        {
            name: "Lunga Perimeter",
            x: 11, y: 14,
            owner: "AMERICAN",
            industry: 1,
            hasAirfield: false,
            fuel: 110,
            ammo: 100,
            context: "1st Marine Division & Americal Division defensive perimeter guarding the Matanikau River and Lunga anchorage."
        },
        {
            name: "Tulagi Harbor",
            x: 15, y: 6,
            owner: "AMERICAN",
            industry: 1,
            hasAirfield: true,
            fuel: 100,
            ammo: 90,
            context: "Allied PT-boat and seaplane base across Ironbottom Sound on Florida Island."
        },
        {
            name: "Tassafaronga",
            x: 7, y: 13,
            owner: "JAPANESE",
            industry: 1,
            hasAirfield: false,
            fuel: 90,
            ammo: 80,
            context: "Japanese landing beaches west of Point Cruz where the 38th Infantry Division and Tokyo Express destroyers unloaded supplies."
        }
    ];

    function terrainAt(x, y) {
        // Savo Island in the middle of Ironbottom Sound
        if (x === 9 && y === 9) return "hills";

        // Florida Island & Tulagi (north side of Ironbottom Sound)
        if ((x === 14 || x === 15 || x === 16) && y === 5) return "forest";
        if ((x === 15 || x === 16) && y === 6) return "grass";

        // Guadalcanal (south side of Ironbottom Sound: cols 5..21, rows 13..18)
        if (x >= 5 && x <= 7 && y === 13) return "grass"; // Cape Esperance & Tassafaronga coast
        if (x >= 8 && x <= 10 && y === 14) return "forest"; // Point Cruz & Matanikau jungle
        if (x >= 11 && x <= 16 && y === 14) return "grass"; // Lunga coastal plain & Henderson Field
        if (x >= 17 && x <= 20 && y === 15) return "forest"; // Koli Point
        if (x >= 6 && x <= 19 && y >= 15 && y <= 17) {
            if ((x >= 10 && x <= 14 && y === 16) || y === 17) return "mountains"; // Kavo Range & Mount Austen
            return "hills"; // Bloody Ridge & interior foothills
        }

        return "ocean"; // Ironbottom Sound & Sealark Channel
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

        const linkPolyline = (field, points) => {
            for (let i = 1; i < points.length; i++) {
                let [cx, cy] = points[i - 1];
                const [gx, gy] = points[i];
                const goal = tiles[gy * WIDTH + gx];
                while (cx !== gx || cy !== gy) {
                    const curr = tiles[cy * WIDTH + cx];
                    const dir = HEX_DIRS.findIndex(([dq, dr]) => {
                        const nr = curr.r + dr;
                        const nx = curr.q + dq + Math.floor(nr / 2);
                        if (nx < 0 || nx >= WIDTH || nr < 0 || nr >= HEIGHT) return false;
                        const next = tiles[nr * WIDTH + nx];
                        return distance(next, goal) < distance(curr, goal);
                    });
                    if (dir === -1) break;
                    const [dq, dr] = HEX_DIRS[dir];
                    const nr = curr.r + dr;
                    const nx = curr.q + dq + Math.floor(nr / 2);
                    const next = tiles[nr * WIDTH + nx];
                    if (!curr[field].includes(dir)) curr[field].push(dir);
                    const rev = (dir + 3) % 6;
                    if (!next[field].includes(rev)) next[field].push(rev);
                    cx = nx;
                    cy = nr;
                }
            }
        };

        // Guadalcanal coastal track & Lunga/Matanikau rivers
        linkPolyline("road", [[7, 13], [11, 14], [13, 14], [16, 14]]);
        linkPolyline("river", [[10, 16], [10, 14], [10, 13]]);
        linkPolyline("river", [[13, 16], [13, 14], [13, 13]]);

        return { version: 1, width: WIDTH, height: HEIGHT, seed: 19421112, tiles, cities };
    }

    function create() {
        const { unit, history, fleetGoal } = FixedScenario;
        return {
            id: "battle_of_guadalcanal",
            startDate: "1942-11-12",
            startTime: "22:00",
            hoursPerTurn: 12,
            durationTurns: 6,
            playerNation: "AMERICAN",
            header: {
                title: "Battle of Guadalcanal (Ironbottom Sound)",
                boardName: "Ironbottom Sound, Savo Island & Guadalcanal",
                preamble: "12–15 November 1942. In a decisive four-day air-sea struggle for Henderson Field, Admiral Hiroaki Abe and Admiral Nobutake Kondō led Japanese battleship bombardment groups down 'The Slot' past Savo Island to shell Henderson Field and cover Tanaka's troop transports, colliding head-on with U.S. cruisers under Callaghan and Scott and battleships USS Washington and South Dakota.",
                summary: "12–15 November 1942. Sink at least 3 key Japanese ships (Hiei, Kirishima, Kinugasa, or Tanaka's Reinforcement Transports) to break the Japanese bombardment and reinforcement effort before the end of round 6. Henderson Field can rearm Cactus Air Force squadrons.\n\nSource: https://en.wikipedia.org/wiki/Naval_Battle_of_Guadalcanal"
            },
            map: { type: "board", board: createBoard() },
            fixedSites: places.map(({ name, x, y, owner, industry, hasAirfield, fuel, ammo, context }) => ({
                name,
                x,
                y,
                owner: owner ?? null,
                industry: industry ?? 0,
                hasAirfield: hasAirfield ?? false,
                fuel: fuel ?? 90,
                ammo: ammo ?? 80,
                historicalContext: context ?? ""
            })),
            armies: [
                {
                    id: "US",
                    nation: "AMERICAN",
                    label: "U.S. Task Forces 67 & 64 + Cactus Air Force",
                    name: "Allied Guadalcanal Forces",
                    color: "#b6c183",
                    useExistingArmy: true
                },
                {
                    id: "IJN",
                    nation: "JAPANESE",
                    label: "IJN Volunteer Attack Force & Tokyo Express",
                    name: "IJN Guadalcanal Naval & Ground Forces",
                    color: "#e49c88",
                    deployments: [
                        // Abe & Kondō Bombardment Force descending past Savo Island
                        unit("BATTLESHIP", 10, 6, 6, "Japanese", "Hiei"),
                        unit("BATTLESHIP", 10, 7, 5, "Japanese", "Kirishima"),
                        unit("CRUISER", 8, 5, 7, "Japanese", "Kinugasa"),
                        unit("CRUISER", 7, 8, 7, "Japanese", "Nagara & Sendai"),
                        unit("DESTROYER", 7, 7, 8, "Japanese", "Akatsuki & Yūdachi"),
                        // Tanaka's Reinforcement Convoy approaching Tassafaronga
                        unit("TRANSPORT", 8, 3, 9, "Japanese", "Tanaka Reinforcement Transports"),
                        unit("DESTROYER", 6, 4, 10, "Japanese", "DesRon 2 Screen"),
                        // Japanese 17th Army (Hyakutake) west of the Matanikau
                        unit("INFANTRY", 7, 7, 13, "Japanese", "38th Infantry Division"),
                        unit("HEAVY_INFANTRY", 6, 8, 14, "Japanese", "2nd Sendai Division Remnants")
                    ]
                }
            ],
            fleetObjective: {
                deadlineWinner: "US",
                goals: [
                    fleetGoal("US", "IJN", 3, ["Hiei", "Kirishima", "Kinugasa", "Tanaka Reinforcement Transports"]),
                    fleetGoal("IJN", "US", 3, ["USS San Francisco", "USS Washington", "USS South Dakota", "USS Atlanta"])
                ]
            },
            timeline: [
                {
                    id: "opening",
                    turn: 1,
                    phase: "startTurn",
                    type: "initialSetup",
                    nation: "AMERICAN",
                    title: "12 November · Task Force 67 & Cactus Air Force defend Lunga",
                    deployments: [
                        // Task Force 67 (Rear Admirals Callaghan & Scott) off Lunga Point
                        unit("CRUISER", 8, 12, 11, "American", "USS San Francisco"),
                        unit("CRUISER", 8, 13, 10, "American", "USS Portland"),
                        unit("CRUISER", 7, 11, 10, "American", "USS Helena & Juneau"),
                        unit("CRUISER", 6, 12, 9, "American", "USS Atlanta"),
                        unit("DESTROYER", 6, 10, 10, "American", "USS Cushing & Laffey"),
                        // Task Force 64 (Rear Admiral Willis A. Lee) entering Ironbottom Sound from the east
                        unit("BATTLESHIP", 12, 21, 11, "American", "USS Washington"),
                        unit("BATTLESHIP", 11, 22, 12, "American", "USS South Dakota"),
                        unit("DESTROYER", 6, 20, 12, "American", "DesRon 4 Screen"),
                        // Cactus Air Force at Henderson Field
                        unit("NAVAL_BOMBER", 9, 13, 14, "American", "Cactus SBD Dauntless & TBF Group"),
                        unit("NAVAL_FIGHTER", 8, 15, 6, "American", "VMF-121 & VMF-112 Wildcats"),
                        // 1st Marine & Americal Divisions holding Lunga Perimeter
                        unit("HEAVY_INFANTRY", 8, 11, 14, "American", "1st Marine Division"),
                        unit("INFANTRY", 7, 10, 14, "American", "164th Infantry Regt (Matanikau)")
                    ]
                },
                history(
                    "friday_13th_clash",
                    1,
                    "13 November 01:48 · Point-blank night battle off Savo Island",
                    "In a chaotic 40-minute melee at close range, Callaghan and Scott's cruisers cripple battleship Hiei and sink destroyers Akatsuki and Yūdachi at the cost of USS Atlanta and heavy damage to San Francisco."
                ),
                history(
                    "cactus_finishes_hiei",
                    2,
                    "13 November · Cactus Air Force sinks Hiei & Kinugasa",
                    "SBD Dauntlesses from Henderson Field and carrier Enterprise pound the crippled battleship Hiei north of Savo Island until she scuttles, and sink heavy cruiser Kinugasa the next morning."
                ),
                history(
                    "battleship_duel",
                    4,
                    "14–15 November · USS Washington & South Dakota duel Kirishima",
                    "Admiral Willis Lee's radar-directed battleships intercept Kondō's bombardment force west of Savo Island; USS Washington's 16-inch radar-guided salvos fatally wreck battleship Kirishima."
                )
            ]
        };
    }

    return Object.freeze({ create });
})();
