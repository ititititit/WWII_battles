"use strict";

/* Timeline data and bookkeeping only. No game actions run automatically.
   turn = scheduled turn; nextTurn = next eligible attempt.
   Runtime progress is kept separate from the event definitions. */
const ScenarioTimeline = (() => {
    const TYPES = Object.freeze({
        INITIAL_SETUP: "initialSetup",
        REINFORCEMENTS: "reinforcements",
        UNIT_ARRIVAL: "unitArrival",
        SUPPLIES: "supplies",
        WITHDRAWAL: "withdrawal",
        INDUSTRY: "industryChange",
        AIRFIELD: "airfieldChange",
        DEPOT: "depotChange",
        MESSAGE: "message"
    });
    const PHASES = ["startTurn", "endTurn"];
    const STATUSES = ["pending", "delayed", "completed", "cancelled"];
    const allowedNations = () => typeof ARMY_NATION !== "undefined"
        ? Object.values(ARMY_NATION)
        : ["GERMAN", "AMERICAN", "JAPANESE"];

    const fail = message => { throw new Error("Invalid timeline: " + message); };
    function integer(n, label, minimum = 0) {
        if (!Number.isSafeInteger(n) || n < minimum) fail(label);
        return n;
    }
    function text(s, label, optional = false) {
        if (optional && s === undefined) return "";
        if (typeof s !== "string" || (!optional && !s.trim()) || s.length > 1000) fail(label);
        return s;
    }
    function eventDefinition(value) {
        if (!value || typeof value !== "object") fail("event definition");
        const event = JSON.parse(JSON.stringify(value));
        text(event.id, "event ID");
        integer(event.turn, "scheduled turn", 1);
        event.phase ??= "startTurn";
        event.onBlocked ??= "delay";
        event.retryTurns ??= 1;
        event.requiresOwnership ??= true;
        event.message = text(event.message, "message", true);
        if (!Object.values(TYPES).includes(event.type)) fail("event type");
        if (!PHASES.includes(event.phase)) fail("event phase");
        if (!["delay", "cancel"].includes(event.onBlocked)) fail("blocked policy");
        integer(event.retryTurns, "retry interval", 1);
        if (typeof event.requiresOwnership !== "boolean") fail("ownership condition");
        if (event.nation !== undefined && !allowedNations().includes(event.nation)) fail("nation");
        if (event.type !== TYPES.MESSAGE && !event.nation) fail("nation is required");
        if (event.location !== undefined) {
            const loc = event.location;
            if (!loc || typeof loc !== "object") fail("location");
            const byName = typeof loc.siteName === "string" && loc.siteName.trim();
            const byHex = loc.x !== undefined || loc.y !== undefined;
            if (Boolean(byName) === Boolean(byHex)) fail("choose a site name OR hex x/y");
            if (byName) text(loc.siteName, "site name");
            else { integer(loc.x, "hex column"); integer(loc.y, "hex row"); }
        }
        if (![TYPES.INITIAL_SETUP, TYPES.MESSAGE, TYPES.WITHDRAWAL].includes(event.type) && !event.location) fail("location is required");
        if (event.type === TYPES.INITIAL_SETUP) {
            if (event.turn !== 1 || event.phase !== "startTurn") fail("initial setup must be at the start of turn 1");
            if (!Array.isArray(event.deployments) || !event.deployments.length) fail("initial deployments");
            for (const deployment of event.deployments) {
                if (!deployment || !["city", "base", "field"].includes(deployment.at)) fail("deployment destination");
                text(deployment.type, "deployment unit type");
                integer(deployment.amount, "deployment amount", 1);
                if (typeof UnitDefinitions !== "undefined") UnitDefinitions.get(event.nation, deployment.type);
            }
        }
        if ([TYPES.REINFORCEMENTS, TYPES.UNIT_ARRIVAL].includes(event.type)) {
            if (!Array.isArray(event.units) || !event.units.length) fail("arrival units");
            for (const unit of event.units) {
                text(unit.type, "unit type");
                integer(unit.amount, "unit amount", 1);
                if (typeof UnitDefinitions !== "undefined") UnitDefinitions.get(event.nation, unit.type);
            }
            event.requiresAirfield ??= false;
            if (typeof event.requiresAirfield !== "boolean") fail("airfield condition");
        }
        if (event.type === TYPES.SUPPLIES) {
            event.fuel ??= 0; event.ammo ??= 0;
            integer(event.fuel, "fuel"); integer(event.ammo, "ammunition");
            if (!event.fuel && !event.ammo) fail("empty supply delivery");
        }
        if (event.type === TYPES.WITHDRAWAL) {
            integer(event.unitID, "withdrawal group ID", 1);
            if (event.amount !== undefined) integer(event.amount, "withdrawal amount", 1);
        }
        if (event.type === TYPES.INDUSTRY) integer(event.industry, "industry level");
        if ([TYPES.AIRFIELD, TYPES.DEPOT].includes(event.type) && typeof event.enabled !== "boolean") fail("facility enabled flag");
        return event;
    }

    function create(events = [], header = {}) {
        if (!Array.isArray(events) || events.length > 10000) fail("event list");
        const timeline = { version: 1, header: { ...header }, events: [], progress: {}, log: [] };
        for (const event of events) add(timeline, event);
        return timeline;
    }

    function add(timeline, definition) {
        const event = eventDefinition(definition);
        if (timeline.events.some(e => e.id === event.id)) fail("duplicate event ID: " + event.id);
        Object.defineProperty(timeline.progress, event.id, {
            value: { status: "pending", nextTurn: event.turn, actualTurn: null, attempts: 0 },
            enumerable: true, writable: true, configurable: true
        });
        timeline.events.push(event);
        return event;
    }

    function due(timeline, turn, phase = "startTurn", nation) {
        integer(turn, "current turn", 1);
        if (!PHASES.includes(phase)) fail("current phase");
        if (nation !== undefined && !allowedNations().includes(nation)) fail("current nation");
        return timeline.events.filter(event => {
            const state = timeline.progress[event.id];
            return ["pending", "delayed"].includes(state.status) && state.nextTurn <= turn &&
                event.phase === phase && (nation === undefined || !event.nation || event.nation === nation);
        }).sort((a, b) => a.turn - b.turn);
    }

    function record(timeline, id, status, turn, message = "") {
        const event = timeline.events.find(e => e.id === id);
        if (!event) fail("unknown event ID");
        if (!["delayed", "completed", "cancelled"].includes(status)) fail("outcome");
        integer(turn, "actual turn", 1);
        text(message, "outcome message", true);
        const state = timeline.progress[id];
        if (["completed", "cancelled"].includes(state.status)) fail("event already finished");
        if (turn < state.nextTurn) fail("event is not due yet");
        const nextTurn = status === "delayed" ? turn + event.retryTurns : null;
        if (nextTurn !== null) integer(nextTurn, "next attempt", 1);
        state.status = status;
        state.attempts++;
        state.nextTurn = nextTurn;
        state.actualTurn = status === "delayed" ? null : turn;
        timeline.log.push({ eventID: id, scheduledTurn: event.turn, actualTurn: turn, phase: event.phase, status, message });
        return state;
    }

    function restore(value) {
        if (!value || value.version !== 1 || !Array.isArray(value.log) || value.log.length > 100000 ||
            !value.progress || typeof value.progress !== "object") fail("saved timeline");
        const result = create(value.events);
        if (Object.keys(value.progress).length !== result.events.length) fail("progress count");
        for (const entry of value.log) {
            const event = result.events.find(e => e.id === entry.eventID);
            if (!event || entry.scheduledTurn !== event.turn || entry.phase !== event.phase) fail("log entry");
            record(result, entry.eventID, entry.status, entry.actualTurn, text(entry.message, "log message", true));
        }
        for (const event of result.events) {
            if (!Object.hasOwn(value.progress, event.id)) fail("missing progress");
            const saved = value.progress[event.id];
            const expected = result.progress[event.id];
            if (!saved || !STATUSES.includes(saved.status) ||
                Object.keys(expected).some(key => saved[key] !== expected[key])) fail("progress does not match event log");
        }
        return result;
    }

    function serialize(timeline) {
        return JSON.parse(JSON.stringify(restore(timeline)));
    }

    return Object.freeze({ TYPES, create, add, due, record, restore, serialize });
})();
