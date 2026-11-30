"use strict";

function selectedUnit() {
    return playerArmy?.units.find(group => group.id === selectedUnitID) ?? null;
}

function unitsAt(tile) {
    return visibleUnitsAt(tile)
        .filter(entry => entry.forceID === activeForceID)
        .map(entry => entry.unit);
}

function refreshReachable() {
    selectedActions = HexFrontier.actions(selectedUnitID);
    reachable = (selectedActions?.moves ?? []).map(({ x, y, cost, path }) => {
        const { q, r } = offsetToAxial(x, y);
        return { tile: get(q, r), cost, path };
    }).filter(entry => entry.tile);
    attackable = selectedActions?.attacks ?? [];
}

function selectUnit(id, recenter = false) {
    if (!playerArmy?.units.some(group => group.id === id)) return;
    selectedUnitID = id;
    patrolPicking = false;
    moveMode = false;
    refreshReachable();
    updateArmyUI();
    if (recenter) centerUnit();
    dirty = true;
}

function moveSelectedTo(tile) {
    if (!selectedUnit() || !tile) return;
    issueCommand("move", { unitId: selectedUnitID, ...armyPosition(tile) });
}

function move(direction) {
    if (patrolPicking) return;
    const group = selectedUnit();
    if (!group) return;
    const h = unitHex(group);
    const [dq, dr] = HEX_DIRS[direction];
    const tile = get(h.q + dq, h.r + dr);
    if (!tile) return notice("Map boundary reached.");
    moveSelectedTo(tile);
}
