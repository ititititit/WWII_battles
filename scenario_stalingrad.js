"use strict";

const StalingradScenario = (() => {
    const WIDTH = 26;
    const HEIGHT = 22;

    const places = [
        {
            name: "Stalingrad Center",
            x: 22, y: 11,
            owner: "GERMAN",
            industry: 2,
            hasAirfield: false,
            fuel: 100,
            ammo: 90,
            context: "Ruined industrial city along the west bank of the Volga, contested block-by-block between Chuikov's 62nd Army and Paulus's 6th Army."
        },
        {
            name: "Factory District",
            x: 22, y: 9,
            owner: "SOVIET",
            industry: 2,
            hasAirfield: false,
            fuel: 110,
            ammo: 100,
            context: "Red October, Barrikady, and Dzerzhinsky Tractor Works on the northern Volga bluffs—held by Soviet bridgeheads."
        },
        {
            name: "Pitomnik Airfield",
            x: 17, y: 11,
            owner: "GERMAN",
            industry: 1,
            hasAirfield: true,
            fuel: 120,
            ammo: 110,
            context: "Primary Luftwaffe airfield inside the Don-Volga corridor supplying German 6th Army."
        },
        {
            name: "Kalach-on-Don",
            x: 11, y: 12,
            owner: "GERMAN",
            industry: 1,
            hasAirfield: false,
            fuel: 90,
            ammo: 80,
            context: "Vital Don River crossing and supply railhead west of Stalingrad—the operational objective where Soviet northern and southern pincers linked up on 23 November 1942."
        },
        {
            name: "Kletskaya",
            x: 7, y: 4,
            owner: "SOVIET",
            industry: 1,
            hasAirfield: true,
            fuel: 140,
            ammo: 130,
            context: "Soviet bridgehead south of the Don River from which Vatutin's Southwestern Front launched the northern encirclement breakthrough."
        },
        {
            name: "Serafimovich",
            x: 3, y: 3,
            owner: "SOVIET",
            industry: 1,
            hasAirfield: true,
            fuel: 140,
            ammo: 130,
            context: "Western jump-off bridgehead on the Don for Romanenko's 5th Tank Army."
        },
        {
            name: "Beketovka",
            x: 21, y: 15,
            owner: "SOVIET",
            industry: 1,
            hasAirfield: true,
            fuel: 140,
            ammo: 130,
            context: "Soviet-held Volga enclave south of Stalingrad, staging area for Yeremenko's southern pincer."
        },
        {
            name: "Kotelnikovo",
            x: 5, y: 20,
            owner: "GERMAN",
            industry: 1,
            hasAirfield: true,
            fuel: 110,
            ammo: 100,
            context: "Southern railhead on the Aksai Steppe where German relief forces gathered."
        }
    ];

    function terrainAt(x, y) {
        // East bank of the Volga River (far east edge)
        if (x >= 24 && y >= 6 && y <= 18) return "forest";
        // Volga River floodplain / channel at col 23 (from y=5 to y=19)
        if (x === 23 && y >= 5 && y <= 19) return "ocean";

        // Balkas (ravines) and Don River heights around Kletskaya & Kalach
        if ((x >= 6 && x <= 10 && y === 5) || (x === 10 && y >= 9 && y <= 13)) return "hills";
        if ((x === 19 || x === 20) && (y === 8 || y === 10)) return "rough"; // Rubble & Mamayev Kurgan approaches
        if (x >= 13 && x <= 16 && y >= 15 && y <= 17) return "rough"; // Salt lakes & steppe ravines (Sarpa / Tsatsa)
        if (x <= 3 && y >= 10 && y <= 14) return "hills"; // Chir River heights

        return "grass";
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
                elevation: { ocean: 0.1, grass: 0.4, forest: 0.5, rough: 0.5, hills: 0.65 }[type] ?? 0.4,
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

        // Don River bending from NW (Serafimovich/Kletskaya) east toward Kalach, then SW
        linkPolyline("river", [[1, 2], [3, 3], [7, 4], [11, 7], [12, 10], [11, 12], [9, 15], [6, 18], [2, 21]]);

        // Main supply rail & road corridors
        linkPolyline("road", [[3, 3], [7, 4], [11, 12], [17, 11], [22, 11]]);
        linkPolyline("road", [[21, 15], [16, 15], [11, 12]]);
        linkPolyline("road", [[5, 20], [11, 16], [17, 11]]);

        return { version: 1, width: WIDTH, height: HEIGHT, seed: 19421119, tiles, cities };
    }

    function create() {
        const { unit, history } = FixedScenario;
        const group = (type, amount, x, y, nationality, label) => ({
            type: ARMY_UNIT[type], amount, x, y, at: "field", nationality, label
        });

        return {
            id: "battle_of_stalingrad",
            startDate: "1942-11-19",
            durationTurns: 8,
            playerNation: "SOVIET",
            controlObjective: {
                forceId: "SOVIET",
                sites: ["Kalach-on-Don", "Pitomnik Airfield", "Stalingrad Center"]
            },
            header: {
                title: "Battle of Stalingrad (Operation Uranus)",
                boardName: "Don–Volga Bend & Stalingrad Kessel",
                preamble: "19 November 1942. While General Friedrich Paulus's German 6th Army was locked in brutal urban combat inside Stalingrad along the Volga, the Red Army launched Operation Uranus—a massive double envelopment from bridgeheads on the Don in the north and the Volga lakes in the south to encircle Axis forces at Kalach-on-Don.",
                summary: "19–26 November 1942. Drive south from Serafimovich/Kletskaya and northwest from Beketovka to capture Kalach-on-Don, Pitomnik Airfield, and Stalingrad Center by the end of round 8. Each round represents one day.\n\nSource: https://en.wikipedia.org/wiki/Operation_Uranus"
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
                    id: "SOVIET",
                    nation: "SOVIET",
                    label: "Red Army (Southwestern, Don & Stalingrad Fronts)",
                    name: "Soviet Operation Uranus Forces",
                    color: "#d66454",
                    useExistingArmy: true
                },
                {
                    id: "AXIS",
                    nation: "GERMAN",
                    label: "Axis Army Group B (6th Army & Romanian 3rd/4th Armies)",
                    name: "Axis Stalingrad & Don Front",
                    color: "#c1cbca",
                    deployments: [
                        // Romanian 3rd Army screening the northern Don flank
                        group("INFANTRY", 6, 4, 5, "Romanian", "Romanian 3rd Army (West)"),
                        group("INFANTRY", 6, 8, 6, "Romanian", "Romanian 3rd Army (Kletskaya)"),
                        group("LIGHT_AT", 4, 6, 6, "Romanian", "Romanian 37mm AT Screen"),
                        // XXXXVIII Panzer Corps mobile reserve behind the Don
                        group("MEDIUM_TANK", 5, 7, 9, "German", "22nd Panzer Division"),
                        group("LIGHT_TANK", 4, 5, 9, "Romanian", "1st Romanian Armored Div"),
                        // Kalach-on-Don & Pitomnik Kessel Rear Area
                        group("INFANTRY", 5, 11, 12, "German", "Kalach Bridge Detachment"),
                        group("HEAVY_AA", 4, 17, 11, "German", "9th Flak Division (Pitomnik)"),
                        // German 6th Army inside Stalingrad & Northern Corridor
                        group("HEAVY_INFANTRY", 8, 22, 11, "German", "LI Corps (Stalingrad Center)"),
                        group("MEDIUM_TANK", 7, 20, 10, "German", "16th & 24th Panzer Divisions"),
                        group("INFANTRY", 7, 18, 8, "German", "VIII & XI Corps (North Flank)"),
                        group("FIELD_ARTILLERY", 5, 19, 11, "German", "6th Army Artillery"),
                        // Romanian 4th Army screening the southern Sarpa lakes
                        group("INFANTRY", 6, 18, 16, "Romanian", "Romanian VI Corps"),
                        group("INFANTRY", 5, 14, 17, "Romanian", "Romanian VII Corps"),
                        // Luftflotte 4 air support
                        group("TACTICAL_BOMBER", 6, 17, 11, "German", "VIII Fliegerkorps Stukas")
                    ]
                }
            ],
            timeline: [
                {
                    id: "opening",
                    turn: 1,
                    phase: "startTurn",
                    type: "initialSetup",
                    nation: "SOVIET",
                    title: "19 November · Northern Pincer opens Operation Uranus",
                    deployments: [
                        // Southwestern Front (Vatutin) — 5th Tank Army & 21st Army
                        group("MEDIUM_TANK", 9, 3, 3, "Soviet", "1st & 26th Tank Corps (5th Tank Army)"),
                        group("MEDIUM_TANK", 8, 7, 4, "Soviet", "4th Tank Corps (21st Army)"),
                        group("INFANTRY", 8, 5, 3, "Soviet", "5th Tank Army Rifle Divs"),
                        group("INFANTRY", 8, 9, 4, "Soviet", "65th Army Rifle Divs"),
                        group("SP_ARTILLERY", 6, 6, 3, "Soviet", "Guards Katyusha Mortar Regt"),
                        // Stalingrad Front (Yeremenko) — Southern Pincer at Beketovka
                        group("MEDIUM_TANK", 8, 21, 15, "Soviet", "4th Mechanized Corps (51st Army)"),
                        group("INFANTRY", 8, 20, 14, "Soviet", "57th Army Rifle Divs"),
                        group("INFANTRY", 7, 21, 17, "Soviet", "51st Army Southern Shock Group"),
                        // 62nd Army (Chuikov) holding the Volga Factory District inside Stalingrad
                        group("HEAVY_INFANTRY", 8, 22, 9, "Soviet", "13th & 37th Guards Rifle Divs"),
                        // VVS 16th & 8th Air Armies
                        group("TACTICAL_BOMBER", 7, 7, 4, "Soviet", "Il-2 Sturmovik Attack Group")
                    ]
                },
                history(
                    "uranus_barrage",
                    1,
                    "19 November 07:20 · 3,500 guns open Operation Uranus",
                    "In heavy snow and fog, Soviet artillery shatters Romanian 3rd Army positions at Serafimovich and Kletskaya as 1st and 26th Tank Corps drive south toward Kalach."
                ),
                history(
                    "southern_pincer",
                    2,
                    "20 November · Stalingrad Front strikes in the south",
                    "General Yeremenko's 51st and 57th Armies break through the Romanian 4th Army south of Beketovka, sending Volsky's 4th Mechanized Corps racing northwest toward Sovetsky."
                ),
                history(
                    "kalach_linkup",
                    5,
                    "23 November · Pincers meet at Kalach-on-Don",
                    "Advanced detachments of 26th Tank Corps seize the Don bridge at Kalach and link up with 4th Mechanized Corps at Sovetsky, trapping over 250,000 Axis troops in the Stalingrad pocket."
                )
            ]
        };
    }

    return Object.freeze({ create });
})();
