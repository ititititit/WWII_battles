"use strict";

const ARMY_NATION = Object.freeze({
    GERMAN: "GERMAN",
    JAPANESE: "JAPANESE",
    AMERICAN: "AMERICAN",
    SOVIET: "SOVIET",
    BRITISH: "BRITISH"
});

// These names match the suffixes in UNIT_SPRITE.
const ARMY_UNIT = Object.freeze({
    INFANTRY: "INFANTRY",
    HEAVY_INFANTRY: "HEAVY_INFANTRY",
    PARATROOPERS: "PARATROOPERS",
    ENGINEERS: "ENGINEERS",
    BRIDGE_ENGINEERS: "BRIDGE_ENGINEERS",
    LIGHT_TANK: "LIGHT_TANK",
    MEDIUM_TANK: "MEDIUM_TANK",
    ADVANCED_MEDIUM_TANK: "ADVANCED_MEDIUM_TANK",
    HEAVY_TANK: "HEAVY_TANK",
    HEAVIEST_TANK: "HEAVIEST_TANK",
    TANK_DESTROYER: "TANK_DESTROYER",
    ADVANCED_TANK_DESTROYER: "ADVANCED_TANK_DESTROYER",
    LIGHT_AT: "LIGHT_AT",
    MEDIUM_AT: "MEDIUM_AT",
    HEAVY_AT: "HEAVY_AT",
    FIELD_ARTILLERY: "FIELD_ARTILLERY",
    HEAVY_ARTILLERY: "HEAVY_ARTILLERY",
    SP_ARTILLERY: "SP_ARTILLERY",
    HEAVY_AA: "HEAVY_AA",
    TRUCK: "TRUCK",
    FIGHTER: "FIGHTER",
    TACTICAL_BOMBER: "TACTICAL_BOMBER",
    LEVEL_BOMBER: "LEVEL_BOMBER",
    FLEET_CARRIER: "FLEET_CARRIER",
    LIGHT_CARRIER: "LIGHT_CARRIER",
    BATTLESHIP: "BATTLESHIP",
    MOORED_BATTLESHIP: "MOORED_BATTLESHIP",
    CRUISER: "CRUISER",
    DESTROYER: "DESTROYER",
    TRANSPORT: "TRANSPORT",
    NAVAL_FIGHTER: "NAVAL_FIGHTER",
    NAVAL_BOMBER: "NAVAL_BOMBER"
});

const ARMY_SITE = Object.freeze({
    CITY: "cities",
    BASE: "bases",
    AIRFIELD: "airfields",
    MUNITIONS: "munitions"
});

class Army {

    constructor(nation, name = "") {

        if (!Object.values(ARMY_NATION).includes(nation)) {
            throw new RangeError("Unknown army nation");
        }

        Object.defineProperty(this, "nation", {
            value: nation,
            enumerable: true
        });

        this.name = name || nation;
        this.units = [];

        this.conquered = {
            cities: [],
            bases: [],
            airfields: [],
            munitions: []
        };

        this.nextUnitID = 1;
    }

    // Add a group, or increase the matching group at this hex.
    // Returns the group's ID.
    addUnit(type, amount, x, y, { nationality, label } = {}) {

        this.validateUnitType(type);
        this.validateAmount(amount);
        this.validateLocation(x, y);

        let unit = this.units.find(unit =>
            unit.type === type && unit.x === x && unit.y === y &&
            unit.nationality === nationality && unit.label === label
        );

        if (unit) {
            if (!Number.isSafeInteger(unit.amount + amount)) {
                throw new RangeError("Unit amount is too large");
            }
            unit.amount += amount;
        } else {
            unit = { id: this.nextUnitID++, type, amount, x, y };
            if (nationality) unit.nationality = nationality;
            if (label) unit.label = label;
            this.units.push(unit);
        }

        return unit.id;
    }

    getUnit(id) {

        const unit = this.units.find(unit => unit.id === id);

        if (!unit) {
            throw new RangeError("Unknown unit group: " + id);
        }

        return unit;
    }

    // Movement rules and terrain checks belong to the game.
    moveUnit(id, x, y) {

        this.validateLocation(x, y);

        const unit = this.getUnit(id);
        unit.x = x;
        unit.y = y;

        return unit;
    }

    // Omit amount to remove the entire group.
    removeUnit(id, amount) {

        const unit = this.getUnit(id);
        const removed = amount === undefined ? unit.amount : amount;

        this.validateAmount(removed);

        if (removed > unit.amount) {
            throw new RangeError("Cannot remove more units than the group contains");
        }

        unit.amount -= removed;

        if (unit.amount === 0) {
            this.units.splice(this.units.indexOf(unit), 1);
        }

        return removed;
    }

    getUnitsAt(x, y) {
        return this.units.filter(unit => unit.x === x && unit.y === y);
    }

    // Omit type to count all units, rather than groups.
    countUnits(type) {
        return this.units.reduce((total, unit) =>
            total + (type === undefined || unit.type === type ? unit.amount : 0),
            0
        );
    }

    // Returns an ID from the previously created UNIT_SPRITE enum.
    getSpriteID(type) {

        this.validateUnitType(type);

        if (typeof UNIT_SPRITE === "undefined") {
            throw new Error("Load hex_unit_sprites.js before drawing army units");
        }

        const key = this.nation + "_" + type;
        const spriteID = UNIT_SPRITE[key];

        if (spriteID === undefined) {
            throw new RangeError("Missing unit sprite: " + key);
        }

        return spriteID;
    }

    // Records ownership. Capturing an existing site updates its name.
    captureSite(kind, name, x, y) {

        const sites = this.getSites(kind);
        this.validateLocation(x, y);

        let site = sites.find(site => site.x === x && site.y === y);

        if (site) {
            site.name = name;
        } else {
            site = { name, x, y };
            sites.push(site);
        }

        return site;
    }

    // Call when a previously conquered location is lost.
    loseSite(kind, x, y) {

        const sites = this.getSites(kind);
        const index = sites.findIndex(site => site.x === x && site.y === y);

        if (index === -1) return false;

        sites.splice(index, 1);
        return true;
    }

    ownsSite(kind, x, y) {
        return this.getSites(kind).some(site => site.x === x && site.y === y);
    }

    getSites(kind) {

        if (!Object.values(ARMY_SITE).includes(kind)) {
            throw new RangeError("Unknown site type: " + kind);
        }

        return this.conquered[kind];
    }

    validateUnitType(type) {

        if (!Object.values(ARMY_UNIT).includes(type)) {
            throw new RangeError("Unknown unit type: " + type);
        }

        if (this.nation === ARMY_NATION.AMERICAN && type === ARMY_UNIT.HEAVIEST_TANK) {
            throw new RangeError("No American heaviest-tank counterpart is defined");
        }
    }

    validateAmount(amount) {
        if (!Number.isSafeInteger(amount) || amount < 1) {
            throw new RangeError("Amount must be a positive integer");
        }
    }

    validateLocation(x, y) {
        if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || x < 0 || y < 0) {
            throw new RangeError("Hex coordinates must be nonnegative integers");
        }
    }
}
