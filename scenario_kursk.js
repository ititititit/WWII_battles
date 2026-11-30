"use strict";

const KurskScenario = (() => {
    const WIDTH = 26;
    const HEIGHT = 20;

    const places = [
        {
            name: "Prokhorovka",
            x: 21, y: 7,
            owner: "SOVIET",
            industry: 2,
            hasAirfield: true,
            fuel: 160,
            ammo: 150,
            context: "Vital rail junction southeast of Kursk where General Pavel Rotmistrov's 5th Guards Tank Army assembled to halt II SS Panzer Corps."
        },
        {
            name: "Komsomolets Farm",
            x: 15, y: 8,
            owner: "SOVIET",
            industry: 1,
            hasAirfield: false,
            fuel: 90,
            ammo: 90,
            context: "State farm and Hill 252.2 overlooking the narrow armored corridor between the Psel River and the Prokhorovka railway embankment."
        },
        {
            name: "Storozhevoye",
            x: 17, y: 11,
            owner: "SOVIET",
            industry: 0,
            hasAirfield: false,
            fuel: 70,
            ammo: 70,
            context: "Wooded village on the southern flank of the Prokhorovka corridor, defended by 2nd Guards Tank Corps against SS Das Reich."
        },
        {
            name: "Teterevino",
            x: 11, y: 12,
            owner: "GERMAN",
            industry: 1,
            hasAirfield: false,
            fuel: 110,
            ammo: 100,
            context: "Forward staging point of SS Leibstandarte and Das Reich along the Belgorod–Prokhorovka railway."
        },
        {
            name: "Yakovlevo",
            x: 5, y: 15,
            owner: "GERMAN",
            industry: 2,
            hasAirfield: true,
            fuel: 150,
            ammo: 140,
            context: "German southern salient breakthrough base and Luftwaffe forward airstrip for VIII Fliegerkorps."
        }
    ];

    function terrainAt(x, y) {
        // Psel River valley & northern bluffs (cols 6..18, rows 3..6)
        if ((x >= 8 && x <= 14 && y === 4) || (x === 16 && y === 5)) return "hills";
        // Balkas (steep anti-tank ravines) and rolling steppe ridges around Hill 252.2
        if ((x === 13 && y === 9) || (x === 14 && y === 10)) return "rough";
        // Woods around Storozhevoye & Vinogradovka
        if ((x >= 16 && x <= 18 && y === 12) || (x >= 19 && x <= 20 && y === 10)) return "forest";
        // Southern hills near Yakovlevo & Gostishchevo
        if ((x >= 4 && x <= 7 && y === 16) || (x === 12 && y === 15)) return "hills";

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
                elevation: { grass: 0.4, forest: 0.5, rough: 0.5, hills: 0.65 }[type] ?? 0.4,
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

        // Psel River winding across the northern flank (Totenkopf bridgehead sector)
        linkPolyline("river", [[4, 9], [7, 7], [11, 5], [15, 5], [19, 3], [23, 2]]);

        // Belgorod–Prokhorovka railway & highway corridor
        linkPolyline("road", [[5, 15], [11, 12], [15, 8], [21, 7]]);
        linkPolyline("road", [[11, 12], [17, 11], [21, 7]]);

        return { version: 1, width: WIDTH, height: HEIGHT, seed: 19430712, tiles, cities };
    }

    function create() {
        const { unit, history } = FixedScenario;
        const group = (type, amount, x, y, nationality, label) => ({
            type: ARMY_UNIT[type], amount, x, y, at: "field", nationality, label
        });

        return {
            id: "battle_of_kursk",
            startDate: "1943-07-11",
            startTime: "06:00",
            hoursPerTurn: 8,
            durationTurns: 7,
            playerNation: "SOVIET",
            controlObjective: {
                forceId: "SOVIET",
                sites: ["Prokhorovka", "Komsomolets Farm", "Teterevino"]
            },
            header: {
                title: "Battle of Kursk (Prokhorovka)",
                boardName: "Psel River & Prokhorovka Armored Corridor",
                preamble: "11–13 July 1943. At the climax of Operation Citadel on the southern Kursk salient, SS-Obergruppenführer Paul Hausser's II SS Panzer Corps (Leibstandarte, Das Reich, and Totenkopf) drove northeast toward Prokhorovka, colliding with General Pavel Rotmistrov's 5th Guards Tank Army in one of history's largest armored clashes.",
                summary: "11–13 July 1943. Hold Prokhorovka and Komsomolets Farm against II SS Panzer Corps and counterattack to retake Teterevino by the end of round 7. Each round represents eight hours.\n\nSource: https://en.wikipedia.org/wiki/Battle_of_Prokhorovka"
            },
            map: { type: "board", board: createBoard() },
            fixedSites: places.map(({ name, x, y, owner, industry, hasAirfield, fuel, ammo, context }) => ({
                name,
                x,
                y,
                owner: owner ?? null,
                industry: industry ?? 0,
                hasAirfield: hasAirfield ?? false,
                fuel: fuel ?? 100,
                ammo: ammo ?? 90,
                historicalContext: context ?? ""
            })),
            armies: [
                {
                    id: "SOVIET",
                    nation: "SOVIET",
                    label: "Red Army (5th Guards Tank Army & 5th Guards Army)",
                    name: "Voronezh Front Counterattack Force",
                    color: "#d66454",
                    useExistingArmy: true
                },
                {
                    id: "AXIS",
                    nation: "GERMAN",
                    label: "Wehrmacht (II SS Panzer Corps)",
                    name: "II SS Panzer Corps",
                    color: "#c1cbca",
                    deployments: [
                        // 3rd SS Panzergrenadier Division "Totenkopf" north of the Psel River
                        group("HEAVY_TANK", 6, 11, 5, "German", "Totenkopf Heavy Panzer Co (Tiger I)"),
                        group("MEDIUM_TANK", 8, 12, 6, "German", "3rd SS Panzer Regt (Totenkopf)"),
                        group("HEAVY_INFANTRY", 7, 10, 6, "German", "Totenkopf Panzergrenadiers"),
                        // 1st SS Panzergrenadier Division "Leibstandarte" in the center corridor
                        group("HEAVY_TANK", 6, 11, 12, "German", "13th Heavy Panzer Co (Wittmann Tiger I)"),
                        group("MEDIUM_TANK", 9, 12, 11, "German", "1st SS Panzer Regt (LSSAH)"),
                        group("TANK_DESTROYER", 6, 10, 11, "German", "LSSAH StuG / Marder Battalion"),
                        group("SP_ARTILLERY", 5, 9, 12, "German", "LSSAH Hummel / Wespe Artillery"),
                        // 2nd SS Panzergrenadier Division "Das Reich" on the southern railway flank
                        group("ADVANCED_MEDIUM_TANK", 7, 12, 14, "German", "2nd SS Panzer Regt (Das Reich)"),
                        group("HEAVY_INFANTRY", 7, 11, 14, "German", "Das Reich Panzergrenadiers"),
                        group("HEAVY_AA", 5, 8, 13, "German", "II SS Corps 88mm FlaK"),
                        // VIII Fliegerkorps air support
                        group("TACTICAL_BOMBER", 7, 5, 15, "German", "Ju 87G Kanonenvogel Stukas")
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
                    title: "11 July · 5th Guards Tank Army deploys before Prokhorovka",
                    deployments: [
                        // 18th & 29th Tank Corps (5th Guards Tank Army)
                        group("MEDIUM_TANK", 10, 18, 7, "Soviet", "18th Tank Corps (T-34/76)"),
                        group("MEDIUM_TANK", 10, 19, 8, "Soviet", "29th Tank Corps (T-34/76)"),
                        group("HEAVY_TANK", 6, 17, 7, "Soviet", "32nd Guards Tank Brigade (KV-1S)"),
                        // 2nd Guards Tank Corps (Burdeiny) near Storozhevoye
                        group("MEDIUM_TANK", 9, 17, 11, "Soviet", "2nd Guards Tank Corps"),
                        group("ADVANCED_TANK_DESTROYER", 5, 18, 10, "Soviet", "1529th Heavy Self-Propelled Regt (SU-152)"),
                        // 5th Guards Army (Zhadov) & Anti-Tank Strongpoints around Komsomolets Farm
                        group("HEAVY_INFANTRY", 8, 15, 8, "Soviet", "9th Guards Airborne Div (Hill 252.2)"),
                        group("HEAVY_AT", 6, 15, 9, "Soviet", "76mm ZiS-3 Anti-Tank Regt"),
                        group("INFANTRY", 7, 14, 6, "Soviet", "95th Guards Rifle Div (Psel Bend)"),
                        group("SP_ARTILLERY", 6, 20, 8, "Soviet", "Guards Katyusha Rocket Brigade"),
                        // 2nd Air Army
                        group("TACTICAL_BOMBER", 7, 21, 7, "Soviet", "Il-2 Sturmovik Tank-Busters")
                    ]
                },
                history(
                    "citadel_advance",
                    1,
                    "11 July · Leibstandarte reaches Hill 252.2 approaches",
                    "II SS Panzer Corps clears the outer defensive belts south of Prokhorovka while Rotmistrov's 5th Guards Tank Army completes a forced night march into assembly areas."
                ),
                history(
                    "prokhorovka_charge",
                    3,
                    "12 July 08:30 · 'Stal!' — Massed armored clash at Prokhorovka",
                    "Preceded by a Katyusha rocket barrage, 18th and 29th Tank Corps charge at high speed across the open steppe between the Psel River and the railway embankment to close inside the long-range 88mm guns of the Tiger Is."
                ),
                history(
                    "citadel_halted",
                    6,
                    "13 July · Operation Citadel halted",
                    "Exhausted by heavy tank losses on both sides and alarmed by the Allied landings in Sicily, Hitler cancels Operation Citadel, permanently ending German strategic offensives on the Eastern Front."
                )
            ]
        };
    }

    return Object.freeze({ create });
})();
