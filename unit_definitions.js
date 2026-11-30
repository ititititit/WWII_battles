"use strict";

/* =========================================================
   UNIT DEFINITIONS AND GROUP HELPERS

   Standalone classic browser script; no imports required.
   Load hex_unit_sprites.js before calling getSpriteID().

   Ratings are starting GAME BALANCE values, not historical
   measurements or copied Panzer General statistics.

   amount = remaining group strength. There is no health field.
   Hex distance, pathfinding, ownership and combat resolution
   remain the responsibility of the game.
========================================================= */

const UnitDefinitions = (() => {

    const definitions = {};
    const nations = Object.values(ARMY_NATION);

    function integer(value, label, minimum = 0) {
        if (!Number.isSafeInteger(value) || value < minimum) {
            throw new RangeError(label + " must be an integer >= " + minimum);
        }
        return value;
    }

    // Stats: move, infantry attack, armor attack, air attack,
    //        ground defense, air defense, range, spotting, fuel, ammo.
    function add(nation, type, name, movementType, stats, traits = {}) {
        const [move, soft, hard, air, ground, airDefense, range, spotting, fuel, ammo, ship = 0] = stats;
        const key = nation + "_" + type;
        const aircraft = movementType === "air";
        const naval = movementType === "naval";

        definitions[key] = Object.freeze({
            key, nation, type, name,
            spriteKey: key,
            targetType: aircraft ? "aircraft" : naval ? "ship" : movementType === "tracked" ? "armor" : "infantry",
            movement: Object.freeze({ type: movementType, points: move }),
            attack: Object.freeze({ infantry: soft, armor: hard, aircraft: air, ship }),
            defense: Object.freeze({ ground, air: airDefense }),
            range,
            spotting,
            maxFuel: fuel,
            maxAmmo: ammo,
            attacksPerTurn: soft + hard + air + ship > 0 ? 1 : 0,
            canCapture: false,
            canEntrench: !aircraft && !naval,
            canBuildBridge: false,
            canParadrop: false,
            ignoresEntrenchment: false,
            indirectFire: false,
            ...traits
        });
    }

    function pair(type, german, american, movement, germanStats, americanStats, traits) {
        add("GERMAN", type, german, movement, germanStats, traits);
        if (american) add("AMERICAN", type, american, movement, americanStats, traits);
    }

    const capture = { canCapture: true };
    const artillery = { indirectFire: true };

    //                                      MOVE SA HA AA GD AD RNG SPT FUEL AMMO
    pair("INFANTRY", "Wehrmacht Infantry", "US Infantry", "foot",
        [3, 6, 2, 0, 6, 3, 1, 2, 0, 6], [3, 6, 3, 0, 6, 3, 1, 2, 0, 6], capture);
    pair("HEAVY_INFANTRY", "Wehrmacht Heavy Weapons", "US Heavy Weapons Infantry", "foot",
        [2, 9, 4, 1, 8, 4, 1, 2, 0, 8], [2, 9, 4, 1, 8, 4, 1, 2, 0, 8], capture);
    pair("PARATROOPERS", "Fallschirmjaeger", "US Paratroopers", "foot",
        [3, 8, 3, 0, 7, 4, 1, 3, 0, 5], [3, 8, 3, 0, 7, 4, 1, 3, 0, 5],
        { canCapture: true, canParadrop: true });
    pair("ENGINEERS", "Pioniere", "US Engineers", "foot",
        [3, 8, 4, 0, 7, 3, 1, 2, 0, 6], [3, 8, 4, 0, 7, 3, 1, 2, 0, 6],
        { canCapture: true, ignoresEntrenchment: true });
    pair("BRIDGE_ENGINEERS", "German Bridge Engineers", "US Bridge Engineers", "foot",
        [2, 5, 2, 0, 5, 3, 1, 2, 0, 5], [2, 5, 2, 0, 5, 3, 1, 2, 0, 5],
        { canCapture: true, canBuildBridge: true });
    pair("LIGHT_TANK", "Panzer II", "M3 Stuart", "tracked",
        [6, 4, 3, 0, 4, 2, 1, 3, 40, 8], [6, 4, 5, 0, 5, 2, 1, 3, 40, 8], capture);
    pair("MEDIUM_TANK", "Panzer IV", "M4 Sherman", "tracked",
        [5, 6, 8, 0, 7, 3, 1, 2, 40, 8], [5, 7, 7, 1, 7, 3, 1, 2, 45, 9], capture);
    pair("ADVANCED_MEDIUM_TANK", "Panther", "Sherman 76mm", "tracked",
        [6, 6, 11, 0, 10, 3, 1, 3, 35, 8], [6, 6, 9, 1, 8, 3, 1, 3, 45, 8], capture);
    pair("HEAVY_TANK", "Tiger I", "M26 Pershing", "tracked",
        [4, 8, 12, 0, 12, 4, 1, 2, 30, 7], [5, 8, 11, 1, 11, 4, 1, 2, 35, 8], capture);
    pair("HEAVIEST_TANK", "Tiger II", null, "tracked",
        [3, 9, 14, 0, 14, 4, 1, 2, 25, 6], null, capture);
    pair("TANK_DESTROYER", "Marder II", "M10", "tracked",
        [5, 3, 9, 0, 4, 2, 1, 2, 35, 6], [6, 4, 9, 1, 6, 2, 1, 2, 40, 7], capture);
    pair("ADVANCED_TANK_DESTROYER", "Jagdpanther", "M36", "tracked",
        [5, 5, 14, 0, 11, 3, 1, 2, 35, 7], [5, 5, 12, 1, 7, 2, 1, 2, 40, 7], capture);
    pair("LIGHT_AT", "37mm PaK", "37mm AT gun", "towed",
        [1, 2, 5, 0, 4, 2, 1, 2, 0, 8], [1, 2, 5, 0, 4, 2, 1, 2, 0, 8]);
    pair("MEDIUM_AT", "50mm PaK", "57mm AT gun", "towed",
        [1, 2, 8, 0, 5, 2, 1, 2, 0, 8], [1, 2, 8, 0, 5, 2, 1, 2, 0, 8]);
    pair("HEAVY_AT", "75mm PaK", "3-inch AT gun", "towed",
        [1, 3, 11, 0, 6, 2, 1, 2, 0, 7], [1, 3, 10, 0, 6, 2, 1, 2, 0, 7]);
    pair("FIELD_ARTILLERY", "105mm Howitzer", "105mm Artillery", "towed",
        [1, 9, 4, 0, 3, 2, 3, 1, 0, 6], [1, 9, 4, 0, 3, 2, 3, 1, 0, 7], artillery);
    pair("HEAVY_ARTILLERY", "150mm Howitzer", "155mm Artillery", "towed",
        [1, 12, 6, 0, 3, 2, 4, 1, 0, 5], [1, 12, 6, 0, 3, 2, 4, 1, 0, 6], artillery);
    pair("SP_ARTILLERY", "Hummel", "M12", "tracked",
        [5, 11, 5, 0, 5, 2, 3, 1, 35, 5], [5, 12, 6, 0, 5, 2, 3, 1, 40, 5], artillery);
    pair("HEAVY_AA", "88mm FlaK", "90mm AA", "towed",
        [1, 4, 10, 12, 4, 6, 2, 3, 0, 8], [1, 4, 10, 12, 4, 6, 2, 3, 0, 8]);
    pair("TRUCK", "Opel Truck", "GM Truck", "wheeled",
        [8, 0, 0, 0, 2, 1, 0, 1, 60, 0], [8, 0, 0, 0, 2, 1, 0, 1, 65, 0]);
    pair("FIGHTER", "Bf 109", "P-51 Mustang", "air",
        [10, 2, 1, 12, 3, 9, 1, 4, 40, 6], [12, 2, 1, 13, 3, 10, 1, 4, 60, 6]);
    pair("TACTICAL_BOMBER", "Ju 87 Stuka", "A-26 Invader", "air",
        [8, 10, 9, 1, 3, 4, 1, 3, 40, 5], [10, 11, 8, 3, 4, 6, 1, 3, 50, 6]);
    pair("LEVEL_BOMBER", "He 111", "B-17", "air",
        [8, 9, 4, 2, 4, 5, 1, 3, 60, 5], [9, 12, 5, 4, 5, 8, 1, 3, 80, 6]);

    // Naval strength represents hull condition or, for aircraft, squadron strength.
    // Carriers host separate air groups. Their organic weapons are anti-air only.
    for (const nation of ["AMERICAN", "JAPANESE"]) {
        add(nation, "FLEET_CARRIER", "Fleet carrier", "naval", [4, 0, 0, 5, 7, 7, 2, 6, 0, 8], { hangarSlots: 2 });
        add(nation, "LIGHT_CARRIER", "Light carrier", "naval", [4, 0, 0, 4, 5, 5, 2, 5, 0, 7], { hangarSlots: 1 });
        add(nation, "BATTLESHIP", "Battleship", "naval", [3, 0, 0, 4, 11, 6, 3, 4, 0, 8, 14]);
        add(nation, "MOORED_BATTLESHIP", "Moored battleship", "naval", [0, 0, 0, 3, 8, 4, 2, 3, 0, 5, 9]);
        add(nation, "CRUISER", "Cruiser", "naval", [4, 0, 0, 5, 7, 6, 3, 4, 0, 7, 11]);
        add(nation, "DESTROYER", "Destroyer", "naval", [5, 0, 0, 4, 4, 5, 2, 5, 0, 6, 9]);
        add(nation, "TRANSPORT", "Transport group", "naval", [3, 0, 0, 0, 4, 3, 0, 2, 0, 0, 0]);
        add(nation, "NAVAL_FIGHTER", "Fighter squadron", "air", [7, 1, 0, 13, 4, 9, 2, 5, 20, 6, 3], { carrierCapable: true });
        add(nation, "NAVAL_BOMBER", "Strike squadron", "air", [6, 7, 4, 2, 3, 4, 2, 4, 18, 6, 16], { carrierCapable: true });
    }


    // Soviet Red Army & VVS definitions
    const sovietUnits = [
        ["INFANTRY", "Red Army Riflemen", "foot", [3, 6, 2, 0, 6, 3, 1, 2, 0, 6], capture],
        ["HEAVY_INFANTRY", "Soviet Guards Heavy Weapons", "foot", [2, 9, 4, 1, 8, 4, 1, 2, 0, 8], capture],
        ["PARATROOPERS", "VDV Airborne", "foot", [3, 8, 3, 0, 7, 4, 1, 3, 0, 5], { canCapture: true, canParadrop: true }],
        ["ENGINEERS", "Soviet Sappers", "foot", [3, 8, 4, 0, 7, 3, 1, 2, 0, 6], { canCapture: true, ignoresEntrenchment: true }],
        ["BRIDGE_ENGINEERS", "Soviet Pontoon Engineers", "foot", [2, 5, 2, 0, 5, 3, 1, 2, 0, 5], { canCapture: true, canBuildBridge: true }],
        ["LIGHT_TANK", "T-70", "tracked", [6, 4, 4, 0, 4, 2, 1, 3, 40, 8], capture],
        ["MEDIUM_TANK", "T-34/76", "tracked", [6, 7, 8, 0, 8, 3, 1, 2, 45, 8], capture],
        ["ADVANCED_MEDIUM_TANK", "T-34/85", "tracked", [6, 7, 10, 0, 9, 3, 1, 3, 45, 8], capture],
        ["HEAVY_TANK", "KV-1S", "tracked", [4, 8, 10, 0, 11, 3, 1, 2, 35, 7], capture],
        ["HEAVIEST_TANK", "IS-2", "tracked", [4, 11, 13, 0, 13, 4, 1, 2, 30, 6], capture],
        ["TANK_DESTROYER", "SU-76M", "tracked", [5, 5, 8, 0, 4, 2, 1, 2, 40, 7], capture],
        ["ADVANCED_TANK_DESTROYER", "SU-152", "tracked", [4, 10, 13, 0, 9, 3, 1, 2, 35, 6], capture],
        ["LIGHT_AT", "45mm M1937 AT gun", "towed", [1, 2, 5, 0, 4, 2, 1, 2, 0, 8], {}],
        ["MEDIUM_AT", "57mm ZiS-2 AT gun", "towed", [1, 2, 9, 0, 5, 2, 1, 2, 0, 8], {}],
        ["HEAVY_AT", "76mm ZiS-3 Divisional gun", "towed", [1, 6, 9, 0, 6, 2, 2, 2, 0, 8], {}],
        ["FIELD_ARTILLERY", "122mm M-30 Howitzer", "towed", [1, 10, 4, 0, 3, 2, 3, 1, 0, 6], artillery],
        ["HEAVY_ARTILLERY", "152mm ML-20 Gun-Howitzer", "towed", [1, 13, 6, 0, 3, 2, 4, 1, 0, 5], artillery],
        ["SP_ARTILLERY", "BM-13 Katyusha", "wheeled", [6, 12, 4, 0, 3, 1, 3, 1, 45, 5], artillery],
        ["HEAVY_AA", "85mm M1939 AA", "towed", [1, 4, 10, 12, 4, 6, 2, 3, 0, 8], {}],
        ["TRUCK", "GAZ-AA Truck", "wheeled", [8, 0, 0, 0, 2, 1, 0, 1, 65, 0], {}],
        ["FIGHTER", "Yak-9", "air", [11, 2, 1, 12, 3, 9, 1, 4, 45, 6], {}],
        ["TACTICAL_BOMBER", "Il-2 Sturmovik", "air", [9, 11, 10, 2, 5, 5, 1, 3, 45, 6], {}],
        ["LEVEL_BOMBER", "Pe-2", "air", [10, 10, 6, 3, 4, 6, 1, 3, 60, 6], {}]
    ];
    for (const [type, name, moveType, stats, traits] of sovietUnits) {
        add("SOVIET", type, name, moveType, stats, traits);
    }

    // British & Commonwealth forces definitions
    const britishUnits = [
        ["INFANTRY", "British Infantry", "foot", [3, 6, 3, 0, 6, 3, 1, 2, 0, 6], capture],
        ["HEAVY_INFANTRY", "British Heavy Weapons", "foot", [2, 9, 4, 1, 8, 4, 1, 2, 0, 8], capture],
        ["PARATROOPERS", "Red Devils Paratroopers", "foot", [3, 8, 3, 0, 7, 4, 1, 3, 0, 5], { canCapture: true, canParadrop: true }],
        ["ENGINEERS", "Royal Engineers", "foot", [3, 8, 4, 0, 7, 3, 1, 2, 0, 6], { canCapture: true, ignoresEntrenchment: true }],
        ["BRIDGE_ENGINEERS", "Bailey Bridge Engineers", "foot", [2, 5, 2, 0, 5, 3, 1, 2, 0, 5], { canCapture: true, canBuildBridge: true }],
        ["LIGHT_TANK", "Stuart Honey", "tracked", [6, 4, 5, 0, 5, 2, 1, 3, 40, 8], capture],
        ["MEDIUM_TANK", "Cromwell", "tracked", [6, 7, 7, 1, 7, 3, 1, 3, 45, 9], capture],
        ["ADVANCED_MEDIUM_TANK", "Sherman Firefly", "tracked", [5, 6, 11, 1, 8, 3, 1, 3, 45, 8], capture],
        ["HEAVY_TANK", "Churchill VII", "tracked", [3, 8, 9, 1, 13, 4, 1, 2, 35, 8], capture],
        ["TANK_DESTROYER", "Achilles", "tracked", [6, 4, 10, 1, 6, 2, 1, 2, 40, 7], capture],
        ["ADVANCED_TANK_DESTROYER", "Archer", "tracked", [5, 5, 11, 1, 6, 2, 1, 2, 40, 7], capture],
        ["LIGHT_AT", "2-pounder AT gun", "towed", [1, 2, 5, 0, 4, 2, 1, 2, 0, 8], {}],
        ["MEDIUM_AT", "6-pounder AT gun", "towed", [1, 2, 8, 0, 5, 2, 1, 2, 0, 8], {}],
        ["HEAVY_AT", "17-pounder AT gun", "towed", [1, 3, 12, 0, 6, 2, 1, 2, 0, 7], {}],
        ["FIELD_ARTILLERY", "25-pounder Gun-Howitzer", "towed", [1, 9, 4, 0, 3, 2, 3, 1, 0, 7], artillery],
        ["HEAVY_ARTILLERY", "BL 5.5-inch Medium Gun", "towed", [1, 12, 6, 0, 3, 2, 4, 1, 0, 6], artillery],
        ["SP_ARTILLERY", "Sexton", "tracked", [5, 11, 5, 0, 5, 2, 3, 1, 40, 5], artillery],
        ["HEAVY_AA", "3.7-inch AA gun", "towed", [1, 4, 10, 12, 4, 6, 2, 3, 0, 8], {}],
        ["TRUCK", "Bedford Truck", "wheeled", [8, 0, 0, 0, 2, 1, 0, 1, 65, 0], {}],
        ["FIGHTER", "Spitfire IX", "air", [12, 2, 1, 13, 3, 10, 1, 4, 55, 6], {}],
        ["TACTICAL_BOMBER", "Typhoon", "air", [10, 11, 9, 3, 4, 6, 1, 3, 50, 6], {}],
        ["LEVEL_BOMBER", "Lancaster", "air", [9, 12, 5, 4, 5, 8, 1, 3, 80, 6], {}]
    ];
    for (const [type, name, moveType, stats, traits] of britishUnits) {
        add("BRITISH", type, name, moveType, stats, traits);
    }


    // Imperial Japanese Army & IJAAF land/air unit definitions (for land/amphibious scenarios)
    const japaneseUnits = [
        ["INFANTRY", "IJA Infantry", "foot", [3, 6, 2, 0, 6, 3, 1, 2, 0, 6], capture],
        ["HEAVY_INFANTRY", "IJA Heavy Weapons", "foot", [2, 9, 4, 1, 8, 4, 1, 2, 0, 8], capture],
        ["PARATROOPERS", "Teishin Shudan", "foot", [3, 8, 3, 0, 7, 4, 1, 3, 0, 5], { canCapture: true, canParadrop: true }],
        ["ENGINEERS", "IJA Combat Engineers", "foot", [3, 8, 4, 0, 7, 3, 1, 2, 0, 6], { canCapture: true, ignoresEntrenchment: true }],
        ["BRIDGE_ENGINEERS", "IJA Bridge Engineers", "foot", [2, 5, 2, 0, 5, 3, 1, 2, 0, 5], { canCapture: true, canBuildBridge: true }],
        ["LIGHT_TANK", "Type 95 Ha-Go", "tracked", [6, 4, 3, 0, 4, 2, 1, 3, 40, 8], capture],
        ["MEDIUM_TANK", "Type 97 Chi-Ha", "tracked", [5, 6, 6, 0, 6, 3, 1, 2, 40, 8], capture],
        ["ADVANCED_MEDIUM_TANK", "Type 1 Chi-He", "tracked", [6, 6, 8, 0, 7, 3, 1, 3, 35, 8], capture],
        ["HEAVY_TANK", "Type 97 Shinhoto Chi-Ha", "tracked", [4, 7, 8, 0, 8, 3, 1, 2, 35, 7], capture],
        ["TANK_DESTROYER", "Type 1 Ho-Ni I", "tracked", [5, 7, 8, 0, 5, 2, 1, 2, 35, 7], capture],
        ["ADVANCED_TANK_DESTROYER", "Type 2 Ho-I", "tracked", [5, 8, 8, 0, 6, 2, 1, 2, 35, 7], capture],
        ["LIGHT_AT", "Type 94 37mm AT gun", "towed", [1, 2, 5, 0, 4, 2, 1, 2, 0, 8], {}],
        ["MEDIUM_AT", "Type 1 47mm AT gun", "towed", [1, 2, 8, 0, 5, 2, 1, 2, 0, 8], {}],
        ["HEAVY_AT", "Type 90 75mm Field/AT gun", "towed", [1, 4, 9, 0, 6, 2, 1, 2, 0, 7], {}],
        ["FIELD_ARTILLERY", "Type 91 105mm Howitzer", "towed", [1, 9, 4, 0, 3, 2, 3, 1, 0, 6], artillery],
        ["HEAVY_ARTILLERY", "Type 96 150mm Howitzer", "towed", [1, 12, 6, 0, 3, 2, 4, 1, 0, 5], artillery],
        ["SP_ARTILLERY", "Type 4 Ho-Ro", "tracked", [4, 11, 5, 0, 5, 2, 3, 1, 35, 5], artillery],
        ["HEAVY_AA", "Type 88 75mm AA", "towed", [1, 4, 9, 11, 4, 6, 2, 3, 0, 8], {}],
        ["TRUCK", "Isuzu TX40 Truck", "wheeled", [8, 0, 0, 0, 2, 1, 0, 1, 60, 0], {}],
        ["FIGHTER", "Ki-43 Hayabusa", "air", [11, 2, 1, 12, 3, 9, 1, 4, 40, 6], {}],
        ["TACTICAL_BOMBER", "Ki-51 Sonia", "air", [9, 9, 8, 1, 3, 4, 1, 3, 40, 5], {}],
        ["LEVEL_BOMBER", "Ki-21 Sally", "air", [8, 9, 4, 2, 4, 5, 1, 3, 60, 5], {}]
    ];
    for (const [type, name, moveType, stats, traits] of japaneseUnits) {
        add("JAPANESE", type, name, moveType, stats, traits);
    }

    Object.freeze(definitions);

    // Entry cost in movement points. Missing terrain is impassable.
    const terrainCosts = {
        foot:    { grass: 1, rough: 2, hills: 2, forest: 2, mountains: 3 },
        tracked: { grass: 1, rough: 2, hills: 2, forest: 3 },
        wheeled: { grass: 2, rough: 3, hills: 3, forest: 3 },
        towed:   { grass: 1, rough: 2, hills: 2, forest: 2 }
    };
    for (const costs of Object.values(terrainCosts)) {
        Object.assign(costs, { road: 1, bridge: 1, city: 1, base: 1, airfield: 1, munitions: 1 });
        Object.freeze(costs);
    }
    terrainCosts.naval = Object.freeze({ ocean: 1 });
    Object.freeze(terrainCosts);

    function get(nation, type) {
        const definition = definitions[nation + "_" + type];
        if (!definition) throw new RangeError("Unknown unit: " + nation + "_" + type);
        return definition;
    }

    function of(unit) {
        return get(unit.nation, unit.type);
    }

    function list(nation) {
        if (nation !== undefined && !nations.includes(nation)) {
            throw new RangeError("Unknown nation: " + nation);
        }
        return Object.values(definitions).filter(d => nation === undefined || d.nation === nation);
    }

    // Also upgrades the plain groups produced by the existing Army class.
    // Existing supplies and turn state are preserved and validated.
    function initialize(unit, nation = unit.nation) {
        const d = get(nation, unit.type);
        if (unit.nation !== undefined && unit.nation !== nation) {
            throw new Error("Cannot change a unit's nationality");
        }
        integer(unit.amount, "amount");
        integer(unit.x, "x");
        integer(unit.y, "y");
        const state = {
            fuel: unit.fuel ?? d.maxFuel,
            ammo: unit.ammo ?? d.maxAmmo,
            experience: unit.experience ?? 0,
            entrenchment: unit.entrenchment ?? 0,
            movementLeft: unit.movementLeft ?? (unit.amount ? d.movement.points : 0),
            attacksLeft: unit.attacksLeft ?? (unit.amount ? d.attacksPerTurn : 0)
        };
        for (const [key, value] of Object.entries(state)) integer(value, key);
        if (state.fuel > d.maxFuel || state.ammo > d.maxAmmo ||
            state.movementLeft > d.movement.points || state.attacksLeft > d.attacksPerTurn ||
            state.experience > 100 || state.entrenchment > 5 ||
            (!d.canEntrench && state.entrenchment !== 0) ||
            (unit.amount === 0 && (state.movementLeft || state.attacksLeft))) {
            throw new RangeError("Unit state exceeds its limits");
        }
        return Object.assign(unit, state, { nation });
    }

    function create(nation, type, amount, x, y, id = null) {
        integer(amount, "amount", 1);
        return initialize({ id, nation, type, amount, x, y });
    }

    function startTurn(unit) {
        const d = of(unit);
        unit.movementLeft = unit.amount > 0 ? d.movement.points : 0;
        unit.attacksLeft = unit.amount > 0 ? d.attacksPerTurn : 0;
        return unit;
    }

    function startArmyTurn(army) {
        for (const unit of army.units) {
            initialize(unit, army.nation);
            startTurn(unit);
        }
        return army;
    }

    function removeDestroyed(army) {
        const before = army.units.length;
        army.units = army.units.filter(unit => unit.amount > 0);
        return before - army.units.length;
    }

    function movementCost(unit, terrain) {
        const d = of(unit);
        if (typeof terrain !== "string") throw new TypeError("Terrain must be a name");
        if (d.movement.type === "air") return 1;
        return terrainCosts[d.movement.type][terrain.toLowerCase()] ?? Infinity;
    }

    function canMove(unit, cost) {
        const d = of(unit);
        return Number.isSafeInteger(cost) && cost > 0 && unit.amount > 0 &&
            cost <= unit.movementLeft && (d.maxFuel === 0 || unit.fuel >= cost);
    }

    // Call for each legal path step. Does not check adjacency or occupancy.
    function move(unit, x, y, terrain) {
        integer(x, "x");
        integer(y, "y");
        if (unit.x === x && unit.y === y) return false;
        const cost = movementCost(unit, terrain);
        if (!canMove(unit, cost)) return false;
        unit.movementLeft -= cost;
        if (of(unit).maxFuel > 0) unit.fuel -= cost;
        unit.x = x;
        unit.y = y;
        unit.entrenchment = 0;
        return true;
    }

    // distance is supplied by the game's hex-distance function.
    function canAttack(unit, target, distance) {
        const d = of(unit);
        const enemy = of(target);
        return Number.isSafeInteger(distance) && distance >= 0 && distance <= d.range &&
            unit.amount > 0 && target.amount > 0 && unit.nation !== target.nation &&
            unit.attacksLeft > 0 && unit.ammo > 0 && d.attack[enemy.targetType] > 0;
    }

    // Spends one attack and one ammunition. Damage is resolved by the game.
    function useAttack(unit, target, distance) {
        if (!canAttack(unit, target, distance)) return false;
        unit.attacksLeft--;
        unit.ammo--;
        return true;
    }

    function takeLosses(unit, amount) {
        integer(amount, "losses");
        const lost = Math.min(unit.amount, amount);
        unit.amount -= lost;
        if (unit.amount === 0) unit.movementLeft = unit.attacksLeft = 0;
        return lost;
    }

    // Returns actual supply used; caller deducts it from the depot.
    function resupply(unit, fuel, ammo) {
        integer(fuel, "fuel supplied");
        integer(ammo, "ammo supplied");
        const d = of(unit);
        if (unit.amount === 0) return { fuel: 0, ammo: 0 };
        const used = {
            fuel: Math.min(fuel, d.maxFuel - unit.fuel),
            ammo: Math.min(ammo, d.maxAmmo - unit.ammo)
        };
        unit.fuel += used.fuel;
        unit.ammo += used.ammo;
        return used;
    }

    function entrench(unit) {
        if (unit.amount === 0 || !of(unit).canEntrench || unit.movementLeft === 0 ||
            unit.entrenchment >= 5) return false;
        unit.entrenchment++;
        unit.movementLeft = 0;
        unit.attacksLeft = 0;
        return true;
    }

    function gainExperience(unit, points) {
        integer(points, "experience points");
        const gained = Math.min(points, 100 - unit.experience);
        unit.experience += gained;
        return gained;
    }

    function isNavalCounter(unit) {
        const d = of(unit);
        return d.movement.type === "naval" || unit.type.startsWith("NAVAL_");
    }

    function getSpriteID(unit) {
        const key = of(unit).spriteKey;
        if (typeof UNIT_SPRITE === "undefined" || UNIT_SPRITE[key] === undefined) {
            throw new Error("Missing unit sprite: " + key);
        }
        return UNIT_SPRITE[key];
    }

    function displayName(unit) {
        const label = unit.label || of(unit).name;
        return unit.nationality && !label.startsWith(unit.nationality + " ")
            ? unit.nationality + " · " + label
            : label;
    }

    return Object.freeze({
        displayName, definitions, terrainCosts, get, of, list, initialize, create,
        startTurn, startArmyTurn, removeDestroyed, movementCost, canMove, move, canAttack, useAttack,
        takeLosses, resupply, entrench, gainExperience, getSpriteID, isNavalCounter
    });
})();

const UNIT_DEFS = UnitDefinitions.definitions;
