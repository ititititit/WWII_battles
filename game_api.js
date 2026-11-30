"use strict";

// Commands use offset columns and rows, just like scenario deployments.
const HexFrontier = (() => {
    const listeners = new Set();
    const standingOrders = new WeakMap();
    const extraScenarios = [];
    let publishing = false;
    const cover = { city: 3, forest: 2, hills: 2, rough: 1, mountains: 2 };
    const finished = () => Boolean(evacuation?.result || battleResult);
    const findUnit = (id, army = playerArmy) =>
        army?.units.find(unit => unit.id === id && unit.amount > 0) ?? null;
    const unitTile = unit => {
        const { q, r } = unitHex(unit);
        return get(q, r);
    };
    const fail = (code, message) => ({ ok: false, code, message });
    const success = (message, details = {}) => ({ ok: true, message, ...details });

    function registerScenario(factory) {
        if (factory && typeof factory.create === "function") {
            extraScenarios.push(factory);
        }
    }

    function registeredScenarios() {
        return [...extraScenarios];
    }

    function stepCost(group, from, to) {
        const definition = UnitDefinitions.of(group);
        let cost = UnitDefinitions.movementCost(group, to.type);
        if (definition.movement.type === "air" || !Number.isFinite(cost)) return cost;

        const direction = HEX_DIRS.findIndex(([dq, dr]) => from.q + dq === to.q && from.r + dr === to.r);
        if (from.road.has(direction) && to.road.has((direction + 3) % 6)) cost = 1;
        if (to.river.size && !to.road.size) cost++;
        return cost;
    }

    const airfieldSlots = 4;

    function baseOccupants(army, base) {
        return army.units.filter(unit => unit.airBase?.key === base.key && unit.amount > 0);
    }

    function localAirBases(unit, army) {
        const tile = unitTile(unit);
        if (!tile) return [];
        const list = [];
        const site = siteAt(tile);
        if (site?.hasAirfield && site.owner === army.nation) {
            list.push({ key: `field:${unit.x},${unit.y}`, name: site.name, capacity: airfieldSlots, stock: site.supply });
        }
        if (UnitDefinitions.of(unit).carrierCapable) {
            for (const carrier of army.getUnitsAt(unit.x, unit.y)) {
                const capacity = UnitDefinitions.of(carrier).hangarSlots;
                if (carrier.amount > 0 && capacity) {
                    list.push({
                        key: "carrier:" + carrier.id, name: UnitDefinitions.displayName(carrier),
                        capacity, stock: carrier.flightStores
                    });
                }
            }
        }
        return list;
    }

    function parkAtAirfield(plane, army) {
        if (plane.airBase || UnitDefinitions.of(plane).movement.type !== "air") return;
        const base = localAirBases(plane, army).find(base =>
            base.key.startsWith("field:") && baseOccupants(army, base).length < base.capacity
        );
        if (base) plane.airBase = { key: base.key, name: base.name };
    }

    function initializeAirBases() {
        for (const { army } of scenarioArmies.values()) {
            for (const carrier of [...army.units]) {
                const slots = UnitDefinitions.of(carrier).hangarSlots;
                if (!slots || carrier.flightStores) continue;
                carrier.flightStores = { fuel: slots * 36, ammo: slots * 12 };
                const wing = slots === 1 ? ["NAVAL_BOMBER"] : ["NAVAL_FIGHTER", "NAVAL_BOMBER"];
                for (const type of wing) {
                    const label = (carrier.label || "Carrier " + carrier.id) +
                        (type === "NAVAL_FIGHTER" ? " fighter squadron" : " strike squadron");
                    const id = army.addUnit(type, 7, carrier.x, carrier.y, { label, nationality: carrier.nationality });
                    const plane = army.getUnit(id);
                    UnitDefinitions.initialize(plane, army.nation);
                    plane.airBase = { key: "carrier:" + carrier.id, name: UnitDefinitions.displayName(carrier) };
                }
            }
            for (const plane of army.units) parkAtAirfield(plane, army);
        }
    }

    function airOperations(unit) {
        const definition = UnitDefinitions.of(unit);
        if (definition.hangarSlots) {
            return {
                capacity: definition.hangarSlots,
                stores: { ...unit.flightStores },
                occupants: baseOccupants(playerArmy, { key: "carrier:" + unit.id })
                    .map(plane => ({ unitId: plane.id, name: UnitDefinitions.displayName(plane) }))
            };
        }
        if (definition.movement.type !== "air") return null;
        const bases = localAirBases(unit, playerArmy);
        return {
            basedAt: unit.airBase?.name ?? null,
            canLaunch: Boolean(unit.airBase && unit.movementLeft > 0 &&
                (!definition.maxFuel || unit.fuel > 0) && bases.some(base => base.key === unit.airBase.key)),
            landingSites: unit.airBase ? [] : bases.filter(base =>
                baseOccupants(playerArmy, base).length < base.capacity
            ).map(({ key, name }) => ({ key, name }))
        };
    }

    function launch(unit) {
        if (!airOperations(unit)?.canLaunch) {
            return fail("cannotLaunch", "Launch requires a ready squadron, fuel, and an operational friendly base.");
        }
        const name = unit.airBase.name;
        delete unit.airBase;
        return success(`${UnitDefinitions.displayName(unit)} launched from ${name}.`);
    }

    function land(unit, { baseKey }) {
        const options = airOperations(unit)?.landingSites;
        const base = options?.find(site => site.key === baseKey) ?? (!baseKey && options?.[0]);
        if (!base) return fail("cannotLand", "Fly to a friendly carrier or airstrip with room to land.");
        unit.airBase = base;
        unit.movementLeft = 0;
        unit.attacksLeft = 0;
        return success(`${UnitDefinitions.displayName(unit)} landed at ${base.name}.`);
    }

    function removeBasedAircraft(army, key) {
        for (const plane of baseOccupants(army, { key })) UnitDefinitions.takeLosses(plane, plane.amount);
        UnitDefinitions.removeDestroyed(army);
    }

    function findMovement(unit) {
        const routes = new Map();
        if (!unit || unit.airBase || finished()) return routes;
        const start = unitTile(unit);
        if (!start) return routes;
        const explored = forceExploration.get(activeForceID);
        const definition = UnitDefinitions.of(unit);
        const budget = Math.min(unit.movementLeft, definition.maxFuel ? unit.fuel : Infinity);
        const first = { tile: start, cost: 0, from: null };
        routes.set(index(start.q, start.r), first);

        const pending = new MinHeap(entry => entry.cost);
        pending.push(first);

        while (pending.length) {
            const current = pending.pop();
            if (routes.get(index(current.tile.q, current.tile.r)) !== current) continue;
            for (const next of neighbors(current.tile)) {
                const id = index(next.q, next.r);
                if (!explored?.has(id) || enemyAt(next)) continue;
                const cost = current.cost + stepCost(unit, current.tile, next);
                if (cost > budget || !Number.isFinite(cost) || cost >= (routes.get(id)?.cost ?? Infinity)) continue;
                const entry = { tile: next, cost, from: current };
                routes.set(id, entry);
                pending.push(entry);
            }
        }
        return routes;
    }

    function moveOptions(unitId) {
        return Array.from(findMovement(findUnit(unitId)).values())
            .filter(entry => entry.cost)
            .map(entry => {
                const path = [];
                for (let step = entry; step; step = step.from) path.push(armyPosition(step.tile));
                return { ...armyPosition(entry.tile), cost: entry.cost, path: path.reverse() };
            });
    }

    function moveUnit(unit, { x, y }) {
        const { q, r } = offsetToAxial(x, y);
        const destination = Number.isSafeInteger(x) && Number.isSafeInteger(y) ? get(q, r) : null;
        const entry = destination && findMovement(unit).get(index(destination.q, destination.r));
        if (!entry?.cost) return fail("unreachable", "Choose a reachable, charted destination.");

        const path = [];
        for (let step = entry; step.from; step = step.from) path.push(step.tile);
        const definition = UnitDefinitions.of(unit);
        const captured = [];
        for (const step of path.reverse()) {
            const cost = stepCost(unit, unitTile(unit), step);
            unit.movementLeft -= cost;
            if (definition.maxFuel) unit.fuel -= cost;
            const position = armyPosition(step);
            playerArmy.moveUnit(unit.id, position.x, position.y);
            if (definition.hangarSlots) {
                for (const plane of baseOccupants(playerArmy, { key: "carrier:" + unit.id })) {
                    playerArmy.moveUnit(plane.id, position.x, position.y);
                }
            }
            unit.entrenchment = 0;
            moves++;
            const site = siteAt(step);
            if (site && site.owner !== playerArmy.nation && definition.canCapture) {
                const previousOwner = site.owner;
                for (const { army } of scenarioArmies.values()) {
                    if (army.nation === previousOwner) removeBasedAircraft(army, `field:${position.x},${position.y}`);
                }
                site.owner = playerArmy.nation;
                recordOwnership(site);
                captured.push(site.name);
            }
            updateVisibility();
        }

        const site = siteAt(destination);
        return success(
            `${UnitDefinitions.displayName(unit)} moved${site ? " to " + site.name : ""}. ${unit.movementLeft} movement remaining.`,
            { x, y, cost: entry.cost, captured }
        );
    }

    function attackPreview(unit, target) {
        const tile = unitTile(target);
        if (unit.airBase || target.airBase || !tile?.inSight || !UnitDefinitions.canAttack(unit, target, distance(unitHex(unit), tile))) return 0;

        const attacker = UnitDefinitions.of(unit);
        const defender = UnitDefinitions.of(target);
        const rating = attacker.attack[defender.targetType];
        const fortification = attacker.ignoresEntrenchment ? 0 : target.entrenchment;
        const protection = ["aircraft", "ship"].includes(defender.targetType) ? 0 : (cover[tile.type] ?? 0) + fortification;
        const defense = attacker.movement.type === "air" ? defender.defense.air : defender.defense.ground;
        const losses = Math.round(unit.amount * rating / (2 * (rating + defense + protection)));
        return Math.min(target.amount, Math.max(1, losses));
    }

    function attackTargets(unitId) {
        const unit = findUnit(unitId);
        if (!unit || finished()) return [];
        const targets = [];
        for (const [forceId, force] of scenarioArmies) {
            if (forceId === activeForceID) continue;
            for (const target of force.army.units) {
                const losses = attackPreview(unit, target);
                if (!losses) continue;
                targets.push({
                    forceId, unitId: target.id, x: target.x, y: target.y,
                    name: UnitDefinitions.displayName(target), range: distance(unitHex(unit), unitHex(target)), losses
                });
            }
        }
        return targets;
    }

    function attack(unit, { targetForceId, targetUnitId }) {
        if (!unit.attacksLeft || !unit.ammo) {
            return fail("noAttackAvailable", "This group has no attacks or ammunition remaining.");
        }
        const army = targetForceId !== activeForceID && scenarioArmies.get(targetForceId)?.army;
        const target = army && findUnit(targetUnitId, army);
        const predicted = target && attackPreview(unit, target);
        if (!predicted) return fail("invalidTarget", "Choose an enemy group in sight and in range that this unit can attack.");

        UnitDefinitions.useAttack(unit, target, distance(unitHex(unit), unitHex(target)));
        const losses = UnitDefinitions.takeLosses(target, predicted);
        const destroyed = target.amount === 0;
        if (destroyed && UnitDefinitions.of(target).hangarSlots) {
            removeBasedAircraft(army, "carrier:" + target.id);
        } else if (destroyed) {
            UnitDefinitions.removeDestroyed(army);
        }

        const remainingForces = [...scenarioArmies.values()].filter(force => force.army.countUnits() > 0);
        if (fleetObjective) {
            resolveFleetObjective(remainingForces.length === 1);
        }
        if (!fleetObjective && !controlObjective && !evacuation && scenarioArmies.size > 1 && remainingForces.length === 1) {
            battleResult = {
                winnerForceId: remainingForces[0].id,
                message: `${remainingForces[0].label || remainingForces[0].id} victory · Opposing forces eliminated`
            };
        }
        const name = UnitDefinitions.displayName(target);
        return success(
            battleResult?.message || `${name} lost ${losses} strength${destroyed ? " and was destroyed" : ""}.`,
            { targetForceId, targetUnitId, losses, destroyed }
        );
    }

    function supplyAvailable(unit) {
        const definition = UnitDefinitions.of(unit);
        let source;
        if (definition.movement.type === "air") {
            if (!unit.airBase) return null;
            source = localAirBases(unit, playerArmy).find(base => base.key === unit.airBase.key);
        } else {
            const site = siteAt(unitTile(unit));
            if (site?.owner === playerArmy.nation) source = { name: site.name, stock: site.supply };
        }
        if (!source?.stock) return null;
        const fuel = Math.min(source.stock.fuel, definition.maxFuel - unit.fuel);
        const ammo = Math.min(source.stock.ammo, definition.maxAmmo - unit.ammo);
        return fuel || ammo ? { source, fuel, ammo } : null;
    }

    function resupply(unit) {
        const supply = supplyAvailable(unit);
        if (!supply) return fail("noSupply", "No usable supplies. Aircraft must land at a stocked friendly air base.");
        const { source, fuel, ammo } = supply;
        UnitDefinitions.resupply(unit, fuel, ammo);
        source.stock.fuel -= fuel;
        source.stock.ammo -= ammo;
        unit.movementLeft = 0;
        unit.attacksLeft = 0;
        return success(`${source.name} supplied ${fuel} fuel and ${ammo} ammunition. Group finished.`, { fuel, ammo });
    }

    function canEntrench(unit) {
        return UnitDefinitions.of(unit).canEntrench && unit.movementLeft > 0 && unit.entrenchment < 5;
    }

    function entrench(unit) {
        if (!UnitDefinitions.entrench(unit)) return fail("cannotEntrench", "This group cannot entrench this turn.");
        return success(`Entrenchment increased to ${unit.entrenchment}/5. Group finished.`, { level: unit.entrenchment });
    }

    function evacuationCapacity(unitId) {
        const unit = findUnit(unitId);
        if (!unit || !evacuation || finished() || activeForceID !== evacuation.forceID) return 0;
        const site = siteAt(unitTile(unit));
        if (site?.owner !== playerArmy.nation || !site.evacuationCapacity) return 0;
        return Math.min(unit.amount, site.evacuationCapacity - (evacuation.used.get(site) ?? 0));
    }

    function evacuate(unit) {
        const amount = evacuationCapacity(unit.id);
        if (!amount) return fail("cannotEvacuate", "Move to a friendly exit with capacity remaining.");
        const site = siteAt(unitTile(unit));
        playerArmy.removeUnit(unit.id, amount);
        evacuation.used.set(site, (evacuation.used.get(site) ?? 0) + amount);
        evacuation.embarked += amount;
        if (evacuation.embarked >= evacuation.target) {
            const label = currentForce().label || activeForceID;
            evacuation.result = `${label} victory · ${evacuation.verb === "Withdraw" ? "Withdrawal" : "Evacuation"} target reached`;
            evacuation.winnerForceId = evacuation.forceID;
        }
        return success(evacuation.result || `${amount} strength exited through ${site.name}.`, { amount });
    }

    function order(unitId) {
        const current = standingOrders.get(findUnit(unitId));
        if (!current) return null;
        return current.mode === "patrol"
            ? { ...current, waypoints: current.waypoints.map(point => ({ ...point })) }
            : { ...current };
    }

    function setOrder(unit, { mode, x, y }) {
        if (mode === "manual") {
            standingOrders.delete(unit);
            return success("Standing order cleared.");
        }

        if (mode === "patrol") {
            const { q, r } = offsetToAxial(x, y);
            const tile = Number.isSafeInteger(x) && Number.isSafeInteger(y) ? get(q, r) : null;
            if (!tile || (unit.x === x && unit.y === y) ||
                !forceExploration.get(activeForceID)?.has(index(tile.q, tile.r)) ||
                !Number.isFinite(UnitDefinitions.movementCost(unit, tile.type))) {
                return fail("invalidPatrol", "Choose a different charted hex this group can enter.");
            }
            standingOrders.set(unit, { mode, waypoints: [{ x: unit.x, y: unit.y }, { x, y }], next: 1 });
            return success(`Patrol set between (${unit.x}, ${unit.y}) and (${x}, ${y}).`);
        }

        if (mode !== "entrench" && mode !== "hold" && mode !== "resupply") {
            return fail("invalidOrder", "Choose a supported standing order.");
        }
        if (mode === "entrench" && !UnitDefinitions.of(unit).canEntrench) {
            return fail("cannotEntrench", "This group cannot entrench.");
        }

        standingOrders.set(unit, { mode });
        return success("Standing order set.");
    }

    function patrol(unit, current) {
        let target = current.waypoints[current.next];
        if (unit.x === target.x && unit.y === target.y) {
            current.next = 1 - current.next;
            target = current.waypoints[current.next];
        }
        if (unit.x === target.x && unit.y === target.y) return null;

        const { x, y } = target;
        const { q, r } = offsetToAxial(x, y);
        const destination = get(q, r);
        if (!destination || enemyAt(destination)) return null;
        const explored = forceExploration.get(activeForceID);
        const allowance = UnitDefinitions.of(unit).movement.points;
        const queue = [destination];
        const distanceToGoal = new Map([[index(destination.q, destination.r), 0]]);
        for (let i = 0; i < queue.length; i++) {
            const tile = queue[i];
            for (const previous of neighbors(tile)) {
                const id = index(previous.q, previous.r);
                if (distanceToGoal.has(id) || !explored?.has(id) || enemyAt(previous) ||
                    stepCost(unit, previous, tile) > allowance ||
                    !Number.isFinite(UnitDefinitions.movementCost(unit, previous.type))) continue;
                distanceToGoal.set(id, distanceToGoal.get(index(tile.q, tile.r)) + 1);
                queue.push(previous);
            }
        }

        const origin = unitTile(unit);
        let bestDistance = distanceToGoal.get(index(origin.q, origin.r)) ?? Infinity;
        let best = null;
        for (const move of moveOptions(unit.id)) {
            const axial = offsetToAxial(move.x, move.y);
            const remaining = distanceToGoal.get(index(axial.q, axial.r));
            if (remaining < bestDistance) {
                best = move;
                bestDistance = remaining;
            }
        }
        if (!best) return null;
        const result = moveUnit(unit, best);
        if (result.ok && unit.x === x && unit.y === y) current.next = 1 - current.next;
        return result;
    }

    function runStandingOrders() {
        const effects = [];
        for (const unit of [...playerArmy.units]) {
            if (finished()) break;
            const current = standingOrders.get(unit);
            if (!current) continue;
            const record = (type, effect) => {
                if (effect?.ok) effects.push({ unitId: unit.id, type, ...effect });
            };
            switch (current.mode) {
                case "patrol":
                    record("move", patrol(unit, current));
                    break;
                case "hold": {
                    const target = attackTargets(unit.id).sort((a, b) => b.losses - a.losses)[0];
                    if (target) record("attack", attack(unit, {
                        targetForceId: target.forceId, targetUnitId: target.unitId
                    }));
                    if (!finished()) record("entrench", entrench(unit));
                    break;
                }
                case "entrench":
                    record("entrench", entrench(unit));
                    break;
                case "resupply":
                    record("resupply", resupply(unit));
                    break;
            }
        }
        return effects;
    }

    function fleetGoals() {
        if (!fleetObjective) return null;
        return {
            deadlineTurn: activeScenario.durationTurns,
            deadlineWinner: fleetObjective.deadlineWinner,
            goals: fleetObjective.goals.map(goal => ({
                ...goal,
                sunk: goal.targets.filter(label => !scenarioArmies.get(goal.targetForceId).army.units.some(unit =>
                    unit.label === label && unit.amount > 0
                )).length
            }))
        };
    }

    function resolveFleetObjective(atDeadline = false) {
        const rules = fleetGoals();
        const winner = rules.goals.find(goal => goal.sunk >= goal.required);
        if (!winner && !atDeadline) return;
        const winnerForceId = winner?.forceId ?? rules.deadlineWinner;
        const label = scenarioArmies.get(winnerForceId).label;
        const reason = winner ? "Fleet objective achieved" : "Fleet objective denied at the deadline";
        battleResult = { winnerForceId, message: `${label} victory · ${reason}` };
    }

    function objective() {
        if (!controlObjective) return null;
        const nation = scenarioArmies.get(controlObjective.forceId).nation;
        return {
            forceId: controlObjective.forceId,
            deadlineTurn: activeScenario.durationTurns,
            sites: controlObjective.sites.map(name => {
                const site = sites.find(site => site.name === name);
                return { name, x: armyPosition(site).x, y: site.r, controlled: site.owner === nation };
            })
        };
    }

    function processTimelineEvents(phase) {
        const executed = [];
        for (const event of ScenarioTimeline.due(scenarioTimeline, turn, phase, playerArmy.nation)) {
            if (event.type === "initialSetup" || event.type === "message") continue;

            if (event.type === "withdrawal") {
                const unit = findUnit(event.unitID);
                if (!unit) {
                    ScenarioTimeline.record(scenarioTimeline, event.id, "cancelled", turn, "Unit already removed.");
                    continue;
                }
                const removed = playerArmy.removeUnit(unit.id, event.amount);
                if (unit.amount === 0 && UnitDefinitions.of(unit).hangarSlots) {
                    removeBasedAircraft(playerArmy, "carrier:" + unit.id);
                }
                ScenarioTimeline.record(scenarioTimeline, event.id, "completed", turn, event.message || `Withdrew ${removed} strength.`);
                executed.push(event.title || event.id);
                continue;
            }

            const site = event.location?.siteName
                ? sites.find(site => site.name === event.location.siteName)
                : null;
            const { x, y } = site ? armyPosition(site) : event.location;
            const axial = offsetToAxial(x, y);
            const tile = Number.isInteger(x) ? get(axial.q, axial.r) : null;
            const resolvedSite = site ?? (tile ? siteAt(tile) : null);

            if (event.type === "reinforcements" || event.type === "unitArrival") {
                const blocked = !tile || enemyAt(tile) ||
                    (event.requiresOwnership && resolvedSite?.owner !== playerArmy.nation) ||
                    (event.requiresAirfield && !resolvedSite?.hasAirfield) ||
                    event.units.some(unit => !Number.isFinite(UnitDefinitions.movementCost(
                        { type: unit.type, nation: playerArmy.nation }, tile.type
                    )));
                if (blocked) {
                    ScenarioTimeline.record(scenarioTimeline, event.id, event.onBlocked === "delay" ? "delayed" : "cancelled", turn, "Arrival hex blocked.");
                    continue;
                }
                for (const unit of event.units) {
                    const id = playerArmy.addUnit(unit.type, unit.amount, x, y, unit);
                    const reinforcement = playerArmy.getUnit(id);
                    UnitDefinitions.initialize(reinforcement, playerArmy.nation);
                    parkAtAirfield(reinforcement, playerArmy);
                }
                ScenarioTimeline.record(scenarioTimeline, event.id, "completed", turn, event.message);
                executed.push(event.title || event.id);
                continue;
            }

            if (!resolvedSite || (event.requiresOwnership && resolvedSite.owner !== playerArmy.nation)) {
                ScenarioTimeline.record(scenarioTimeline, event.id, event.onBlocked === "delay" ? "delayed" : "cancelled", turn, "Target site unavailable.");
                continue;
            }

            if (event.type === "supplies") {
                resolvedSite.supply.fuel = Math.min(500, resolvedSite.supply.fuel + event.fuel);
                resolvedSite.supply.ammo = Math.min(500, resolvedSite.supply.ammo + event.ammo);
            } else if (event.type === "industryChange") {
                resolvedSite.industry = event.industry;
            } else if (event.type === "airfieldChange") {
                resolvedSite.hasAirfield = event.enabled;
            } else if (event.type === "depotChange") {
                resolvedSite.hasMunitions = event.enabled;
            }
            ScenarioTimeline.record(scenarioTimeline, event.id, "completed", turn, event.message);
            executed.push(event.title || event.id);
        }
        return executed;
    }

    function endTurn() {
        if (activeUsesScenarioMap) processTimelineEvents("endTurn");
        const next = (forceTurnOrder.indexOf(activeForceID) + 1) % forceTurnOrder.length;
        if (next === 0) {
            if (fleetObjective && turn >= activeScenario.durationTurns) {
                resolveFleetObjective(true);
                return success(battleResult.message);
            }
            if (controlObjective && turn >= activeScenario.durationTurns) {
                const goal = objective();
                const met = goal.sites.every(site => site.controlled);
                const winnerForceId = met ? goal.forceId : forceTurnOrder.find(id => id !== goal.forceId);
                const label = scenarioArmies.get(winnerForceId).label || winnerForceId;
                battleResult = {
                    winnerForceId,
                    message: `${label} victory · ${met ? "Objectives secured" : "Deadline reached with objectives unsecured"}`
                };
                return success(battleResult.message);
            }
            if (evacuation && turn >= activeScenario.durationTurns) {
                const winnerForceId = forceTurnOrder.find(id => id !== evacuation.forceID);
                const label = scenarioArmies.get(winnerForceId)?.label || winnerForceId;
                evacuation.result = `${label} victory · Evacuation deadline reached`;
                evacuation.winnerForceId = winnerForceId;
                return success(evacuation.result);
            }
            evacuation?.used.clear();
            turn++;
            recordHistoricalMessages();
        }

        activeForceID = forceTurnOrder[next];
        playerArmy = currentForce().army;
        turnId++;

        // Opening deployments already have their first day's allowances.
        if (turn > 1) {
            for (const site of sites) {
                if (site.owner !== playerArmy.nation) continue;
                site.supply.fuel = Math.min(500, site.supply.fuel + site.industry * 3);
                site.supply.ammo = Math.min(500, site.supply.ammo + site.industry);
            }
            UnitDefinitions.startArmyTurn(playerArmy);
        }
        const arrivals = activeUsesScenarioMap ? processTimelineEvents("startTurn") : [];
        const message = `${currentForce().label || activeForceID} to play · Turn ${turn}.`;
        return success(arrivals.length ? message + " " + arrivals.join("; ") + "." : message, { arrivals });
    }

    function dispatch(command) {
        if (publishing) return fail("busy", "Wait until the current action finishes publishing.");
        if (!forceTurnOrder.length) return fail("noGame", "Start a scenario first.");
        if (!command || command.forceId !== activeForceID || command.turnId !== turnId) {
            return fail("wrongTurn", "This command does not belong to the current turn.");
        }
        if (finished()) return fail("gameOver", "This scenario has ended.");

        let result;
        if (command.type === "endTurn") {
            const orders = runStandingOrders();
            result = finished() ? success(battleResult.message) : endTurn();
            result.orders = orders;
            if (orders.length && !finished()) {
                result.message += ` Standing orders completed ${orders.length} action${orders.length === 1 ? "" : "s"}.`;
            }
        } else {
            const handler = unitCommands.get(command.type);
            if (!handler) return fail("unknownCommand", "Unknown command.");
            const unit = findUnit(command.unitId);
            if (!unit) return fail("invalidUnit", "Choose a unit from the active force.");
            result = handler(unit, command);
        }

        if (!result.ok) return result;
        updateVisibility();
        const change = Object.freeze({
            ...result, type: command.type, unitId: command.unitId,
            actingForceId: command.forceId, forceId: activeForceID, turn, turnId,
            winnerForceId: evacuation?.winnerForceId ?? battleResult?.winnerForceId ?? null
        });
        publishing = true;
        for (const listener of [...listeners]) {
            try {
                listener(change);
            } catch (error) {
                console.error("Hex Frontier change listener failed:", error);
            }
        }
        publishing = false;
        return change;
    }

    function unitSnapshot(unit, forceId) {
        return {
            ...unit, forceId, name: UnitDefinitions.displayName(unit),
            airBase: unit.airBase ? { ...unit.airBase } : null,
            flightStores: unit.flightStores ? { ...unit.flightStores } : null
        };
    }

    function state() {
        const explored = forceExploration.get(activeForceID);
        const units = playerArmy?.units.map(unit => ({ ...unitSnapshot(unit, activeForceID), order: order(unit.id) })) ?? [];
        const enemies = [];
        for (const [forceId, force] of scenarioArmies) {
            if (forceId === activeForceID) continue;
            for (const unit of force.army.units) {
                if (unit.amount > 0 && !unit.airBase && unitTile(unit)?.inSight) enemies.push(unitSnapshot(unit, forceId));
            }
        }
        const chartedTiles = tiles.filter(tile => explored?.has(index(tile.q, tile.r)));
        return {
            scenario: activeScenario?.header?.title ?? null,
            turn, turnId, forceId: activeForceID, date: scenarioDateLabel(),
            width: CONFIG.width, height: CONFIG.height,
            forces: [...scenarioArmies].map(([id, force]) => ({ id, label: force.label || id })),
            units, enemies,
            tiles: chartedTiles.map(tile => ({
                ...armyPosition(tile), terrain: tile.type, visible: tile.inSight,
                road: [...tile.road], river: [...tile.river]
            })),
            sites: sites.filter(site => explored?.has(index(site.q, site.r))).map(site => {
                const visible = get(site.q, site.r)?.inSight;
                return {
                    ...armyPosition(site), name: site.name, owner: visible ? site.owner : undefined,
                    hasAirfield: site.hasAirfield, evacuationCapacity: site.evacuationCapacity,
                    embarkationRemaining: evacuation && site.evacuationCapacity
                        ? site.evacuationCapacity - (evacuation.used.get(site) ?? 0)
                        : undefined,
                    supply: site.owner === playerArmy.nation ? { ...site.supply } : undefined
                };
            }),
            evacuation: evacuation ? {
                forceId: evacuation.forceID, embarked: evacuation.embarked,
                target: evacuation.target, deadlineTurn: activeScenario.durationTurns
            } : null,
            objective: objective(),
            fleetObjective: fleetGoals(),
            outcome: evacuation?.result || battleResult?.message || null,
            winnerForceId: evacuation?.winnerForceId ?? battleResult?.winnerForceId ?? null
        };
    }

    function actions(unitId) {
        const unit = findUnit(unitId);
        if (!unit || finished()) return null;
        const supply = supplyAvailable(unit);
        return {
            moves: moveOptions(unitId), attacks: attackTargets(unitId),
            canEntrench: canEntrench(unit),
            air: airOperations(unit),
            resupply: supply ? { fuel: supply.fuel, ammo: supply.ammo } : null,
            evacuate: evacuationCapacity(unitId)
        };
    }

    function subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
    }

    const unitCommands = new Map([["move", moveUnit], ["attack", attack], ["resupply", resupply],
        ["entrench", entrench], ["evacuate", evacuate], ["setOrder", setOrder], ["launch", launch], ["land", land]]);
    return Object.freeze({
        state, actions, dispatch, subscribe, order, objective, fleetGoals,
        registerScenario, registeredScenarios, initializeAirBases
    });
})();

globalThis.HexFrontier = HexFrontier;
