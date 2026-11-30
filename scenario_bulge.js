"use strict";

/* =========================================================
   BATTLE OF THE BULGE

   One file containing:
       Fixed board.
       Locations and context.
       American and German forces.
       Opening deployments.
       Historical timeline and source URLs.

   Compatible with the current Arracourt scenario loader.

   Board:
       48 × 55 hexes.
       North at the top.
       Approximate Ardennes reconstruction.

   Timeline:
       Turn 1  = 16 December 1944.
       Turn 41 = 25 January 1945.

   Important:
       Counters are illustrative game groups.
       Strengths are not historical personnel/vehicle counts.
       Events are historical notes, not scripted combat.
       No weather mechanics or British equipment are added.
========================================================= */

const BulgeScenario = (() => {

    const W = 48;
    const H = 55;

    const URL = {
        battle:
            "https://en.wikipedia.org/wiki/Battle_of_the_Bulge",

        bastogne:
            "https://en.wikipedia.org/wiki/Siege_of_Bastogne",

        stVith:
            "https://en.wikipedia.org/wiki/Battle_of_St._Vith",

        elsenborn:
            "https://en.wikipedia.org/wiki/Battle_of_Elsenborn_Ridge",

        malmedy:
            "https://en.wikipedia.org/wiki/Malmedy_massacre",

        dinant:
            "https://en.wikipedia.org/wiki/Dinant",

        liege:
            "https://en.wikipedia.org/wiki/Li%C3%A8ge",

        marche:
            "https://en.wikipedia.org/wiki/Marche-en-Famenne",

        houffalize:
            "https://en.wikipedia.org/wiki/Houffalize",

        luxembourg:
            "https://en.wikipedia.org/wiki/Luxembourg_City",

        prum:
            "https://en.wikipedia.org/wiki/Pr%C3%BCm",

        bitburg:
            "https://en.wikipedia.org/wiki/Bitburg"
    };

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
       LOCATIONS

       x/y are offset column/row coordinates.
       Ownership is a simplified opening arrangement.
    ===================================================== */

    function createLocations() {
        return [
            {
                name: "Liège",
                x: 18,
                y: 8,
                owner: "AMERICAN",
                industry: 3,
                fuel: 240,
                ammo: 180,

                historicalContext: context(
                    "Liège lies in eastern Belgium on the " +
                    "Meuse, where it meets the Ourthe. It is " +
                    "an important industrial center of Wallonia.\n\n" +
                    "Scenario role: northern rear-area supply " +
                    "location. Facilities and ownership are " +
                    "simplified game settings.",
                    URL.liege
                )
            },

            {
                name: "Dinant",
                x: 4,
                y: 23,
                owner: "AMERICAN",
                industry: 1,
                fuel: 100,
                ammo: 80,

                historicalContext: context(
                    "Dinant stands on the Meuse in Belgium. " +
                    "Its narrow valley and river crossing " +
                    "make it a useful western landmark.\n\n" +
                    "Scenario note: Allied bridge defenses, " +
                    "including British forces, are not modeled " +
                    "as a separate army in this version.",
                    URL.dinant
                )
            },

            {
                name: "Marche-en-Famenne",
                x: 13,
                y: 24,
                owner: "AMERICAN",
                industry: 1,
                fuel: 100,
                ammo: 80,

                historicalContext: context(
                    "Marche-en-Famenne is a town in the Belgian " +
                    "province of Luxembourg. It developed on " +
                    "the route between Namur and Luxembourg City.\n\n" +
                    "Scenario role: a western road junction.",
                    URL.marche
                )
            },

            {
                name: "Malmedy",
                x: 31,
                y: 15,
                owner: "AMERICAN",
                industry: 1,
                fuel: 80,
                ammo: 80,

                historicalContext: context(
                    "On 17 December 1944, Waffen-SS troops " +
                    "murdered 84 American prisoners of war " +
                    "at the Baugnez crossroads near Malmedy.\n\n" +
                    "The town marker represents Malmedy; it " +
                    "does not identify the exact massacre site.",
                    URL.malmedy
                )
            },

            {
                name: "St. Vith",
                x: 33,
                y: 22,
                owner: "AMERICAN",
                industry: 1,
                fuel: 100,
                ammo: 100,

                historicalContext: context(
                    "American resistance around St. Vith " +
                    "delayed the German advance. The town " +
                    "fell on 21 December 1944.\n\n" +
                    "Its road junction is a central feature " +
                    "of this scenario.",
                    URL.stVith
                )
            },

            {
                name: "Houffalize",
                x: 25,
                y: 29,
                owner: "AMERICAN",
                industry: 1,
                fuel: 60,
                ammo: 60,

                historicalContext: context(
                    "Houffalize was a strategic crossroads " +
                    "during the campaign. Heavy bombing on " +
                    "the night of 5–6 January 1945 devastated " +
                    "the town.\n\n" +
                    "Scenario role: a junction between the " +
                    "northern and southern road networks.",
                    URL.houffalize
                )
            },

            {
                name: "Bastogne",
                x: 22,
                y: 34,
                owner: "AMERICAN",
                industry: 1,
                fuel: 100,
                ammo: 140,

                historicalContext: context(
                    "Seven major roads converged on Bastogne. " +
                    "American defenders held the town during " +
                    "its encirclement, 20–26 December 1944.\n\n" +
                    "The historical defenders included the " +
                    "101st Airborne Division and armored, " +
                    "artillery and engineer elements.\n\n" +
                    "Opening game counters are generic; they " +
                    "do not place the 101st here prematurely.",
                    URL.bastogne
                )
            },

            {
                name: "Luxembourg City",
                x: 32,
                y: 48,
                owner: "AMERICAN",
                industry: 2,
                fuel: 240,
                ammo: 180,

                historicalContext: context(
                    "Luxembourg City is the capital of " +
                    "Luxembourg, at the meeting of the Alzette " +
                    "and Pétrusse rivers.\n\n" +
                    "Scenario role: southern rear-area anchor. " +
                    "Its supply function is a game abstraction.",
                    URL.luxembourg
                )
            },

            {
                name: "Prüm",
                x: 40,
                y: 25,
                owner: "GERMAN",
                industry: 1,
                fuel: 160,
                ammo: 140,

                historicalContext: context(
                    "Prüm lies on the river of the same name " +
                    "at the southeastern end of the Schneifel.\n\n" +
                    "Scenario role: an eastern approach and " +
                    "supply point. Its facilities are illustrative.",
                    URL.prum
                )
            },

            {
                name: "Bitburg",
                x: 42,
                y: 35,
                owner: "GERMAN",
                industry: 2,
                fuel: 220,
                ammo: 160,

                historicalContext: context(
                    "Bitburg is in Germany's Eifel region. " +
                    "Prewar military infrastructure in the " +
                    "area included barracks and works " +
                    "associated with the Siegfried Line.\n\n" +
                    "Scenario role: an eastern rear-area anchor.",
                    URL.bitburg
                )
            }
        ];
    }

    /* =====================================================
       FIXED MAP

       Terrain patches and routes are hand-authored.
       No random terrain generation is used.

       River overlays approximate:
           Meuse.
           Ourthe.
           Eastern Our/Sauer corridor.

       Exact riverbanks, bridges, contours and village
       positions are not reproduced.
    ===================================================== */

    function createBoard(locations) {
        const board = {
            version: 1,
            width: W,
            height: H,
            seed: 19441216,
            tiles: [],
            cities: []
        };

        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                board.tiles.push({
                    q: x - Math.floor(y / 2),
                    r: y,
                    type: "grass",
                    elevation: 0.42,
                    road: [],
                    river: []
                });
            }
        }

        function at(x, y) {
            if (
                !Number.isInteger(x) ||
                !Number.isInteger(y) ||
                x < 0 || x >= W ||
                y < 0 || y >= H
            ) {
                return null;
            }

            return board.tiles[y * W + x];
        }

        function axialAt(q, r) {
            return at(q + Math.floor(r / 2), r);
        }

        function hexDistance(a, b) {
            const q = a.q - b.q;
            const r = a.r - b.r;

            return (
                Math.abs(q) +
                Math.abs(r) +
                Math.abs(q + r)
            ) / 2;
        }

        function patch(cx, cy, rx, ry, type, elevation) {
            for (let y = 0; y < H; y++) {
                for (let x = 0; x < W; x++) {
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
                throw new Error("Invalid Bulge route connection.");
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
                    throw new Error("Bulge route outside board.");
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
                        throw new Error("Broken Bulge map route.");
                    }

                    connect(current, next, field);
                    current = next;
                }
            }
        }

        // Ardennes and Eifel uplands.
        patch(27, 23, 18, 17, "hills", 0.66);
        patch(39, 15, 9, 12, "hills", 0.69);
        patch(37, 37, 10, 12, "hills", 0.64);
        patch(16, 37, 10, 10, "hills", 0.62);

        // Broad wooded areas.
        patch(27, 8, 9, 6, "forest", 0.61);
        patch(34, 12, 8, 6, "forest", 0.65);
        patch(23, 17, 9, 6, "forest", 0.62);
        patch(36, 22, 7, 8, "forest", 0.65);
        patch(20, 25, 9, 6, "forest", 0.60);
        patch(29, 29, 7, 7, "forest", 0.62);
        patch(14, 32, 8, 7, "forest", 0.60);
        patch(26, 38, 8, 7, "forest", 0.58);
        patch(37, 42, 7, 8, "forest", 0.60);
        patch(16, 46, 8, 6, "forest", 0.55);

        // Smaller open areas around settlements.
        for (const site of locations) {
            patch(site.x, site.y, 2, 2, "grass", 0.48);
        }

        // A simplified ridge near the northern shoulder.
        patch(35, 13, 4, 2, "hills", 0.70);

        // Meuse: western/northwestern corridor.
        route("river", [
            [5, 54], [3, 43], [2, 32], [4, 23],
            [3, 17], [9, 13], [18, 8], [24, 0]
        ]);

        // Ourthe: central uplands toward Liège.
        route("river", [
            [25, 29], [21, 27], [19, 22],
            [20, 17], [18, 12], [18, 8]
        ]);

        // Eastern border waterway approximation.
        route("river", [
            [39, 20], [38, 26], [38, 32],
            [37, 38], [39, 43], [47, 46]
        ]);

        // Settlement tiles.
        for (const site of locations) {
            const tile = at(site.x, site.y);

            tile.type = "city";

            board.cities.push({
                q: tile.q,
                r: tile.r
            });
        }

        // Main simplified road corridors.
        route("road", [
            [18, 8], [25, 12], [31, 15], [33, 22]
        ]);

        route("road", [
            [33, 22], [29, 25], [25, 29], [22, 34]
        ]);

        route("road", [
            [22, 34], [26, 41], [32, 48]
        ]);

        route("road", [
            [4, 23], [13, 24], [19, 29], [22, 34]
        ]);

        route("road", [
            [13, 24], [18, 26], [25, 29]
        ]);

        route("road", [
            [13, 24], [16, 16], [18, 8]
        ]);

        route("road", [
            [33, 22], [40, 25], [42, 35]
        ]);

        route("road", [
            [22, 34], [31, 34], [42, 35]
        ]);

        route("road", [
            [31, 15], [39, 16], [47, 17]
        ]);

        route("road", [
            [32, 48], [39, 44], [42, 35]
        ]);

        // Western exit from Bastogne.
        route("road", [
            [22, 34], [14, 35], [6, 36], [0, 37]
        ]);

        // Open an illustrative northern German assembly hex.
        const assembly = at(39, 16);
        assembly.type = "grass";
        assembly.elevation = 0.52;

        return board;
    }

    /* =====================================================
       SCENARIO
    ===================================================== */

    function create() {
        const locations = createLocations();

        function deployment(type, amount, x, y, at = "field") {
            return { type, amount, x, y, at };
        }

        function note(id, turn, title, body, source = URL.battle) {
            return {
                id,
                turn,
                phase: "startTurn",
                type: "message",
                title,
                message: title,
                historicalContext: context(body, source)
            };
        }

        const americanDeployments = [
            deployment(ARMY_UNIT.INFANTRY, 8, 31, 15),
            deployment(ARMY_UNIT.FIELD_ARTILLERY, 4, 31, 15),

            deployment(ARMY_UNIT.INFANTRY, 8, 33, 22),
            deployment(ARMY_UNIT.LIGHT_TANK, 4, 33, 22),

            deployment(ARMY_UNIT.INFANTRY, 6, 22, 34, "city"),
            deployment(ARMY_UNIT.TRUCK, 4, 22, 34, "city"),

            deployment(ARMY_UNIT.MEDIUM_TANK, 6, 32, 48, "base"),
            deployment(ARMY_UNIT.INFANTRY, 6, 32, 48, "base"),
            deployment(ARMY_UNIT.ENGINEERS, 3, 32, 48, "base")
        ];

        const germanDeployments = [
            deployment(ARMY_UNIT.MEDIUM_TANK, 8, 39, 16),
            deployment(ARMY_UNIT.INFANTRY, 8, 39, 16),

            deployment(ARMY_UNIT.MEDIUM_TANK, 8, 40, 25),
            deployment(ARMY_UNIT.INFANTRY, 8, 40, 25),
            deployment(ARMY_UNIT.FIELD_ARTILLERY, 4, 40, 25),

            deployment(ARMY_UNIT.MEDIUM_TANK, 6, 42, 35),
            deployment(ARMY_UNIT.INFANTRY, 8, 42, 35),
            deployment(ARMY_UNIT.ENGINEERS, 3, 42, 35),
            deployment(ARMY_UNIT.TRUCK, 4, 42, 35)
        ];

        const bastogne = locations.find(
            site => site.name === "Bastogne"
        );

        const luxembourg = locations.find(
            site => site.name === "Luxembourg City"
        );

        return {
            version: 1,
            id: "battle_of_the_bulge",

            header: {
                title: "Battle of the Bulge",
                boardName: "Ardennes — December 1944",

                preamble: "Ardennes, 16 December 1944–25 January 1945. Germany launched a winter offensive through the Ardennes, aiming to split the Allied front and reach Antwerp. Forest roads and river crossings shaped the fighting as American defenders tried to contain the advance. The campaign ended in Allied victory.",
                summary: context(
                    "Germany launched an offensive through the " +
                    "Ardennes on 16 December 1944, seeking to " +
                    "split the Allied front and regain Antwerp. " +
                    "The campaign ended in Allied victory on " +
                    "25 January 1945.\n\n" +

                    "SCENARIO\n" +
                    "Explore the road network, forested uplands " +
                    "and river corridors shown approximately " +
                    "on this board. Read the historical entries " +
                    "using their ? buttons.\n\n" +

                    "One turn represents one day. Opening forces " +
                    "are illustrative groups, not a historical " +
                    "order of battle. Strength numbers are game " +
                    "points. Ownership, stocks and industry are " +
                    "simplified settings; populations are unspecified.\n\n" +

                    "British and other Allied participation is " +
                    "not represented by separate counters here. " +
                    "Weather, historical reinforcements and " +
                    "historical combat results are narrative only.\n\n" +

                    "Both sides play on each date. End turn passes " +
                    "control to the next side, and the date advances " +
                    "after both sides have played.",
                    URL.battle
                )
            },

            startDate: "1944-12-16",
            durationTurns: 41,
            playerNation: "AMERICAN",

            map: {
                type: "board",
                board: createBoard(locations)
            },

            fixedSites: locations,

            armies: [
                {
                    id: "AMERICAN",
                    label: "American",
                    name: "American Ardennes Forces",
                    nation: "AMERICAN",
                    color: "#b6c183",
                    useExistingArmy: true
                },
                {
                    id: "GERMAN",
                    label: "German",
                    name: "German Ardennes Forces",
                    nation: "GERMAN",
                    color: "#c1cbca",
                    deployments: germanDeployments
                }
            ],

            // Compatibility with random-board mode.
            city: {
                ...bastogne,
                population: 0,
                hasAirfield: false
            },

            base: {
                ...luxembourg,
                population: 0,
                hasAirfield: false
            },

            timeline: [
                {
                    id: "initial_forces",
                    turn: 1,
                    phase: "startTurn",
                    type: "initialSetup",
                    nation: "AMERICAN",
                    title: "16 Dec — Opening deployment",

                    deployments: americanDeployments,

                    message: "Illustrative American forces deployed.",

                    historicalContext:
                        "These are generic opening counters for " +
                        "testing movement and visibility. They " +
                        "do not reproduce historical formations " +
                        "or exact deployment locations. Later " +
                        "historical arrivals are described in " +
                        "the notes rather than executed."
                },

                note(
                    "offensive_begins",
                    1,
                    "16 Dec — German offensive",
                    "German forces attacked through the Ardennes " +
                    "under conditions that initially limited " +
                    "Allied air operations."
                ),

                note(
                    "northern_shoulder",
                    1,
                    "16 Dec — Northern shoulder",
                    "American resistance on Elsenborn Ridge " +
                    "blocked important northern routes during " +
                    "the German offensive.",
                    URL.elsenborn
                ),

                note(
                    "malmedy",
                    2,
                    "17 Dec — Malmedy massacre",
                    "Waffen-SS troops murdered American prisoners " +
                    "at Baugnez near Malmedy. This entry records " +
                    "a historical war crime, not a game action.",
                    URL.malmedy
                ),

                note(
                    "bastogne_encircled",
                    5,
                    "20 Dec — Bastogne isolated",
                    "German forces surrounded Bastogne. The " +
                    "101st Airborne Division and other American " +
                    "units defended its road junction.",
                    URL.bastogne
                ),

                note(
                    "st_vith_falls",
                    6,
                    "21 Dec — St. Vith falls",
                    "The defense of St. Vith delayed the German " +
                    "timetable before American troops withdrew " +
                    "from the town.",
                    URL.stVith
                ),

                note(
                    "surrender_rejected",
                    7,
                    "22 Dec — Surrender rejected",
                    "At Bastogne, Anthony McAuliffe rejected the " +
                    "German surrender demand with his famous " +
                    "reply: NUTS!",
                    URL.bastogne
                ),

                note(
                    "air_operations",
                    8,
                    "23 Dec — Weather improves",
                    "Improved weather enabled greater Allied " +
                    "air activity and aerial resupply of Bastogne."
                ),

                note(
                    "western_advance",
                    9,
                    "24 Dec — Advance toward the Meuse",
                    "German spearheads approached the Meuse " +
                    "near Dinant, but did not secure the " +
                    "intended breakthrough."
                ),

                note(
                    "bastogne_corridor",
                    11,
                    "26 Dec — Corridor to Bastogne",
                    "Elements of the 4th Armored Division opened " +
                    "a corridor to Bastogne. Fighting around " +
                    "the town continued afterward.",
                    URL.bastogne
                ),

                note(
                    "january_counterattack",
                    19,
                    "3 Jan — Northern counterattack",
                    "The northern Allied counterattack began, " +
                    "joining pressure from the south against " +
                    "the German salient."
                ),

                note(
                    "houffalize_linkup",
                    32,
                    "16 Jan — Houffalize linkup",
                    "American First and Third Army forces " +
                    "linked up in the Houffalize area."
                ),

                note(
                    "st_vith_recaptured",
                    39,
                    "23 Jan — St. Vith recaptured",
                    "American forces recaptured St. Vith " +
                    "during the reduction of the salient."
                ),

                note(
                    "campaign_end",
                    41,
                    "25 Jan — Campaign endpoint",
                    "This is the conventional end date of the " +
                    "Battle of the Bulge. Germany had failed " +
                    "to achieve its strategic objectives."
                )
            ],

            sources: Object.entries(URL).map(([id, url]) => ({
                id,
                url
            }))
        };
    }

    return Object.freeze({ create });

})();