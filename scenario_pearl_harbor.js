"use strict";

const PearlHarborScenario = (() => {
    const WIDTH = 34;
    const HEIGHT = 26;

    const places = [
        {
            name: "Pearl Harbor Base",
            x: 19, y: 17,
            owner: "AMERICAN",
            industry: 2,
            hasAirfield: true,
            fuel: 180,
            ammo: 160,
            context: "Headquarters of the U.S. Pacific Fleet and Naval Air Station Ford Island on Oʻahu, overlooking the moored battleships of Task Force 1 in the harbor lagoon immediately south."
        },
        {
            name: "Hickam & Wheeler Fields",
            x: 21, y: 17,
            owner: "AMERICAN",
            industry: 1,
            hasAirfield: true,
            fuel: 110,
            ammo: 100,
            context: "Primary Hawaiian Air Force bomber (Hickam) and pursuit (Wheeler & Haleʻiwa) airfields on Oʻahu."
        },
        {
            name: "Kāneʻohe & Bellows",
            x: 22, y: 16,
            owner: "AMERICAN",
            industry: 0,
            hasAirfield: true,
            fuel: 80,
            ammo: 70,
            context: "Naval Air Station Kāneʻohe Bay (Patrol Wing 1 & 2 PBY Catalinas) and Bellows Field on windward Oʻahu."
        },
        {
            name: "Lahaina Roads",
            x: 26, y: 19,
            owner: "AMERICAN",
            industry: 0,
            hasAirfield: false,
            fuel: 40,
            ammo: 30,
            context: "Deep-water fleet anchorage off Maui; Japanese submarine I-72 and Tone's floatplane reconnoitered Lahaina Roads at dawn and confirmed the U.S. fleet was at Pearl Harbor."
        }
    ];

    function terrainAt(x, y) {
        // Niʻihau & Kauaʻi (WNW of Oʻahu across the 72-mile Kauaʻi Channel)
        if (x === 12 && y === 14) return "grass"; // Niʻihau
        if (x === 14 && y === 13) return "mountains"; // Kauaʻi — Mount Waiʻaleʻale
        if (x === 15 && y === 13) return "forest"; // Kauaʻi windward coast
        if ((x === 14 || x === 15) && y === 14) return "hills"; // Kauaʻi southern slopes

        // Oʻahu (compact island: cols 19..22, rows 15..18, with Pearl Harbor lagoon at 19,18 and 20,18)
        if ((x === 19 || x === 20) && y === 18) return "ocean"; // Pearl Harbor lagoon (Battleship Row)
        if (x === 20 && y === 16) return "mountains"; // Waiʻanae Range
        if (x === 21 && y === 16) return "forest"; // Koʻolau Range & windward jungle
        if (x === 20 && y === 15) return "hills"; // Schofield Plateau / North Shore
        if ((x === 19 && y === 17) || (x === 20 && y === 17) || (x === 21 && y === 17) || (x === 22 && y === 16) || (x === 22 && y === 17)) {
            return "grass";
        }

        // Molokaʻi, Lānaʻi, and Maui (Maui Nui group ESE of Oʻahu across Kaiwi Channel)
        if (x === 24 && y === 18) return "hills"; // West Molokaʻi
        if (x === 25 && y === 18) return "forest"; // East Molokaʻi
        if (x === 24 && y === 19) return "grass"; // Lānaʻi
        if (x === 26 && y === 19) return "grass"; // West Maui / Lahaina
        if (x === 27 && y === 19) return "forest"; // Hana / windward Maui
        if (x === 27 && y === 20) return "mountains"; // Haleakalā

        // Hawaiʻi / Big Island (far southeast across Alenuihāhā Channel)
        if (x === 29 && y === 22) return "hills"; // Kohala
        if (x === 30 && y === 22) return "forest"; // Hāmākua coast
        if (x === 30 && y === 23) return "mountains"; // Mauna Kea
        if (x === 31 && y === 23) return "mountains"; // Mauna Loa
        if (x === 31 && y === 22) return "forest"; // Hilo / Puna
        if ((x === 29 || x === 30 || x === 31) && y === 24) return "rough"; // Kaʻū / Kona lava fields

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
                elevation: { ocean: 0.1, grass: 0.4, forest: 0.5, rough: 0.55, hills: 0.65, mountains: 0.85 }[type] ?? 0.4,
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

        // Oʻahu military road network linking Pearl Harbor Base, Hickam/Wheeler, and Kāneʻohe/Bellows
        const linkFeature = (field, pairs) => {
            for (const [[x1, y1], [x2, y2]] of pairs) {
                const a = tiles[y1 * WIDTH + x1];
                const b = tiles[y2 * WIDTH + x2];
                const dir = HEX_DIRS.findIndex(([dq, dr]) => a.q + dq === b.q && a.r + dr === b.r);
                if (dir !== -1) {
                    if (!a[field].includes(dir)) a[field].push(dir);
                    const rev = (dir + 3) % 6;
                    if (!b[field].includes(rev)) b[field].push(rev);
                }
            }
        };

        linkFeature("road", [
            [[19, 17], [20, 17]],
            [[20, 17], [21, 17]],
            [[21, 17], [22, 16]]
        ]);

        // Waikele / Pearl River stream feeding into Pearl Harbor lagoon
        linkFeature("river", [
            [[20, 15], [20, 16]],
            [[20, 16], [20, 17]],
            [[20, 17], [20, 18]]
        ]);

        return { version: 1, width: WIDTH, height: HEIGHT, seed: 19411207, tiles, cities };
    }

    function create() {
        const { unit, history, fleetGoal } = FixedScenario;
        const battleships = [
            "USS Arizona", "USS Oklahoma", "USS West Virginia", "USS California",
            "USS Nevada", "USS Tennessee", "USS Maryland", "USS Pennsylvania"
        ];

        return {
            id: "pearl_harbor",
            firstForceId: "IJN",
            startDate: "1941-12-07",
            startTime: "06:10",
            hoursPerTurn: 1,
            durationTurns: 6,
            playerNation: "AMERICAN",
            header: {
                title: "Attack on Pearl Harbor",
                boardName: "Hawaiian Islands & North Pacific Approaches",
                preamble: "7 December 1941. Vice Admiral Chūichi Nagumo's 1st Air Fleet (Kidō Butai)—six fleet carriers screened by battleships Hiei and Kirishima—reached its launch point 200 nautical miles north of Oʻahu undetected. Launching 353 aircraft in two waves, Japan struck Battleship Row and Oʻahu's airfields while U.S. carriers Enterprise and Lexington were at sea.",
                summary: "7 December 1941. Undistorted Hawaiian theater (~13 nm/hex). Japan moves first. As the IJN, sink at least 4 of the 8 U.S. battleships in Pearl Harbor lagoon before the end of round 6. As the U.S., defend Battleship Row with Oʻahu pursuit squadrons, harbor cruisers/destroyers, and Vice Admiral Halsey's Task Force 8 (USS Enterprise) returning from the west.\n\nSource: https://en.wikipedia.org/wiki/Attack_on_Pearl_Harbor_order_of_battle"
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
                    label: "U.S. Pacific Fleet & USAAF",
                    name: "U.S. Forces Hawaii",
                    color: "#b6c183",
                    useExistingArmy: true
                },
                {
                    id: "IJN",
                    nation: "JAPANESE",
                    label: "IJN 1st Air Fleet (Kidō Butai)",
                    name: "Kidō Butai Striking Force",
                    color: "#e49c88",
                    deployments: [
                        // 1st Carrier Division (Nagumo): Akagi, Kaga
                        unit("FLEET_CARRIER", 10, 17, 2, "Japanese", "Akagi"),
                        unit("FLEET_CARRIER", 10, 19, 2, "Japanese", "Kaga"),
                        // 2nd Carrier Division (Yamaguchi): Sōryū, Hiryū
                        unit("FLEET_CARRIER", 9, 21, 2, "Japanese", "Sōryū"),
                        unit("FLEET_CARRIER", 9, 23, 2, "Japanese", "Hiryū"),
                        // 5th Carrier Division (Hara): Shōkaku, Zuikaku
                        unit("FLEET_CARRIER", 10, 25, 3, "Japanese", "Shōkaku"),
                        unit("FLEET_CARRIER", 10, 27, 3, "Japanese", "Zuikaku"),
                        // Support Force — 3rd Battleship Division (Mikawa): Hiei, Kirishima
                        unit("BATTLESHIP", 9, 18, 4, "Japanese", "Hiei"),
                        unit("BATTLESHIP", 9, 24, 4, "Japanese", "Kirishima"),
                        // 8th Cruiser Division (Abe): Tone, Chikuma
                        unit("CRUISER", 7, 20, 4, "Japanese", "Tone"),
                        unit("CRUISER", 7, 22, 4, "Japanese", "Chikuma"),
                        // 1st Destroyer Squadron (Ōmori): Abukuma & 9 destroyers
                        unit("DESTROYER", 7, 21, 5, "Japanese", "Abukuma & DesRon 1"),
                        // Advanced Expeditionary Force (6th Fleet Submarines off Oʻahu)
                        unit("DESTROYER", 5, 19, 20, "Japanese", "6th Fleet Midget & I-Boats"),
                        // Airborne First & Second Attack Waves + Zero Fighter Escort
                        unit("NAVAL_BOMBER", 11, 19, 10, "Japanese", "First Wave Strike (Fuchida)"),
                        unit("NAVAL_BOMBER", 10, 22, 9, "Japanese", "Second Wave Strike (Shimazaki)"),
                        unit("NAVAL_FIGHTER", 9, 20, 10, "Japanese", "Zero Fighter Escort (Itaya)")
                    ]
                }
            ],
            fleetObjective: {
                deadlineWinner: "US",
                goals: [
                    fleetGoal("IJN", "US", 4, battleships)
                ]
            },
            timeline: [
                {
                    id: "opening",
                    turn: 1,
                    phase: "startTurn",
                    type: "initialSetup",
                    nation: "AMERICAN",
                    title: "06:10 · Pacific Fleet at Pearl Harbor & TF 8 / TF 12 at sea",
                    deployments: [
                        // Task Force 1 — Battle Force (Vice Admiral Pye) moored in Pearl Harbor lagoon ocean hexes (19,18 & 20,18)
                        unit("MOORED_BATTLESHIP", 5, 19, 18, "American", "USS Arizona"),
                        unit("MOORED_BATTLESHIP", 5, 19, 18, "American", "USS Oklahoma"),
                        unit("MOORED_BATTLESHIP", 5, 19, 18, "American", "USS West Virginia"),
                        unit("MOORED_BATTLESHIP", 5, 19, 18, "American", "USS California"),
                        unit("MOORED_BATTLESHIP", 5, 20, 18, "American", "USS Nevada"),
                        unit("MOORED_BATTLESHIP", 5, 20, 18, "American", "USS Tennessee"),
                        unit("MOORED_BATTLESHIP", 5, 20, 18, "American", "USS Maryland"),
                        unit("MOORED_BATTLESHIP", 5, 20, 18, "American", "USS Pennsylvania"),
                        // Harbor & Channel Patrol Forces (Cruisers & Destroyers in open sea outside Pearl Harbor)
                        unit("CRUISER", 7, 18, 19, "American", "USS Honolulu, Helena & Raleigh"),
                        unit("CRUISER", 6, 21, 19, "American", "USS New Orleans & San Francisco"),
                        unit("DESTROYER", 6, 20, 20, "American", "USS Ward & DesFlot 1"),
                        // Hawaiian Air Force & Patrol Wing 2 on Oʻahu airfields
                        unit("NAVAL_FIGHTER", 8, 21, 17, "American", "14th Pursuit Wing (Wheeler/Haleʻiwa)"),
                        unit("NAVAL_BOMBER", 7, 22, 16, "American", "18th Bomb Wing & PatWing 2"),
                        // Task Force 8 (Vice Admiral Halsey) returning from Wake Island ~200 mi west of Oʻahu
                        unit("FLEET_CARRIER", 11, 5, 17, "American", "USS Enterprise"),
                        unit("CRUISER", 7, 6, 16, "American", "USS Northampton, Chester & Salt Lake City"),
                        unit("DESTROYER", 6, 6, 18, "American", "DesRon 6"),
                        // Task Force 12 (Rear Admiral Newton) delivering Marine aircraft toward Midway (NW)
                        unit("FLEET_CARRIER", 11, 3, 8, "American", "USS Lexington"),
                        unit("CRUISER", 7, 4, 9, "American", "USS Chicago, Portland & Astoria")
                    ]
                },
                history(
                    "kido_butai_launch",
                    1,
                    "06:10 · Kidō Butai launches First Wave",
                    "200 nautical miles north of Oʻahu, Nagumo turns into the wind and launches 183 aircraft—Kate torpedo/level bombers, Val dive bombers, and Zero fighters—commanded by Mitsuo Fuchida."
                ),
                history(
                    "uss_ward_and_opana",
                    2,
                    "06:37–07:02 · USS Ward & Opana Radar warning",
                    "Destroyer USS Ward sinks a Japanese midget submarine off the Pearl Harbor entrance at 06:37. At 07:02, Opana Point SCR-270 radar detects the incoming First Wave 136 miles north, but it is mistaken for B-17s arriving from California."
                ),
                history(
                    "first_wave_oahu",
                    3,
                    "07:48 · 'Tora! Tora! Tora!' — First Wave strikes",
                    "Fuchida's 183 aircraft achieve complete surprise across Oʻahu. Armor-piercing bombs detonate USS Arizona's forward magazine, torpedoes capsize USS Oklahoma and sink West Virginia and California, and strafing devastates Hickam, Wheeler, and Kāneʻohe."
                ),
                history(
                    "second_wave_oahu",
                    4,
                    "08:54 · Second Wave & Enterprise SBD scouts arrive",
                    "Lieutenant Commander Shigekazu Shimazaki leads 167 Second Wave aircraft into heavy anti-aircraft fire while USS Nevada attempts a sortie down the channel and Enterprise Dauntless scouts arrive over Pearl Harbor."
                ),
                history(
                    "possible_third_wave",
                    5,
                    "09:45 · Nagumo recovers aircraft & debates Third Wave",
                    "Fuchida and Genda urge a third strike against Pearl Harbor's drydocks, fuel tank farms, and returning U.S. carriers, while U.S. air and naval forces search northwest for Kidō Butai."
                ),
                history(
                    "kido_butai_withdrawal",
                    6,
                    "13:00 · Kidō Butai withdraws northwest",
                    "Having sunk or crippled the Pacific Fleet's battle line while losing 29 aircraft, Nagumo declines a third wave and retires toward Japan."
                )
            ]
        };
    }

    return Object.freeze({ create });
})();
