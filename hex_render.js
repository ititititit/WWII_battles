"use strict";

const TERRAIN_TILE_IDS = {
    ocean: HEX_TILE.OCEAN,
    grass: HEX_TILE.GRASS,
    forest: HEX_TILE.FOREST,
    rough: HEX_TILE.ROUGH,
    hills: HEX_TILE.HILLS,
    mountains: HEX_TILE.MOUNTAINS,
    city: HEX_TILE.CITY
};

const TERRAIN_PALETTE_IDS = {
    ocean: 2,
    grass: 1,
    forest: 3,
    rough: 4,
    hills: 5,
    mountains: 6,
    city: 7
};

function sprite(type) {
    const key = type + ":" + showGrid;

    if (tileCache.has(key)) {
        return tileCache.get(key);
    }

    const image = document.createElement("canvas");

    image.width = 64;
    image.height = 64;

    const g = image.getContext("2d");
    const x = 32;
    const y = 32;

    g.save();

    hexPath(g, x, y);
    g.clip();

    // Background prevents cracks along transparent pixel edges.
    g.fillStyle = TERRAIN[type].color;
    g.fillRect(0, 0, image.width, image.height);

    // Artwork spans rows 1 through 30.
    const scale = SIZE / 14.5;
    const renderedSize = HEX_TILE_SIZE * scale;

    drawHexTile(
        g,
        TERRAIN_TILE_IDS[type],
        x - 16.5 * scale,
        y - 15.5 * scale,
        renderedSize,
        renderedSize
    );

    // Subtle pixel-art shading/highlights per terrain type for crisp tabletop depth
    g.imageSmoothingEnabled = false;
    if (type === "ocean") {
        g.fillStyle = "#568fa444";
        g.fillRect(16, 20, 10, 2);
        g.fillRect(34, 28, 12, 2);
        g.fillRect(20, 40, 14, 2);
        g.fillStyle = "#193b4d55";
        g.fillRect(14, 22, 10, 1);
        g.fillRect(36, 30, 10, 1);
    } else if (type === "forest") {
        // Extra layered tree crowns
        const crowns = [[24, 20], [38, 22], [20, 32], [32, 30], [42, 34], [28, 42]];
        for (const [cx, cy] of crowns) {
            g.fillStyle = "#1d3327";
            g.fillRect(cx - 3, cy + 2, 7, 3);
            g.fillStyle = "#3f6e49";
            g.fillRect(cx - 3, cy - 2, 6, 5);
            g.fillStyle = "#6d9654";
            g.fillRect(cx - 2, cy - 2, 3, 2);
        }
    } else if (type === "mountains") {
        // Sharp ridges & snow caps
        g.fillStyle = "#48514a";
        g.beginPath();
        g.moveTo(16, 44);
        g.lineTo(27, 18);
        g.lineTo(36, 34);
        g.lineTo(42, 22);
        g.lineTo(50, 44);
        g.closePath();
        g.fill();

        g.fillStyle = "#9da39a";
        g.beginPath();
        g.moveTo(27, 18);
        g.lineTo(33, 32);
        g.lineTo(24, 34);
        g.closePath();
        g.fill();

        // Snow peaks
        g.fillStyle = "#ebe9d8";
        g.beginPath();
        g.moveTo(27, 18);
        g.lineTo(30, 24);
        g.lineTo(24, 24);
        g.closePath();
        g.fill();

        g.beginPath();
        g.moveTo(42, 22);
        g.lineTo(45, 27);
        g.lineTo(39, 27);
        g.closePath();
        g.fill();
    } else if (type === "hills") {
        // Rounded sunlit hill crests
        const hills = [[24, 24], [38, 28], [28, 39]];
        for (const [hx, hy] of hills) {
            g.fillStyle = "#7a774b";
            g.fillRect(hx - 6, hy + 1, 13, 3);
            g.fillStyle = "#b5b074";
            g.fillRect(hx - 5, hy - 2, 11, 4);
            g.fillStyle = "#cfc98a";
            g.fillRect(hx - 3, hy - 3, 6, 2);
        }
    } else if (type === "city") {
        // Dense port/town block rooftops
        const blocks = [
            [21, 21, 6, 5, "#c98b5b"],
            [29, 19, 7, 6, "#d9ccb0"],
            [38, 23, 5, 5, "#b87a4b"],
            [20, 29, 6, 6, "#d9ccb0"],
            [28, 28, 8, 7, "#c98b5b"],
            [38, 31, 6, 5, "#d9ccb0"],
            [25, 38, 7, 5, "#b87a4b"],
            [34, 38, 6, 5, "#d9ccb0"]
        ];
        for (const [bx, by, bw, bh, col] of blocks) {
            g.fillStyle = "#2b2823";
            g.fillRect(bx + 1, by + 1, bw, bh);
            g.fillStyle = col;
            g.fillRect(bx, by, bw, bh);
        }
    }

    g.restore();

    if (showGrid) {
        hexPath(g, x, y, SIZE - 0.5);

        g.strokeStyle = type === "ocean" ? "#3b768c55" : "#18292366";
        g.lineWidth = 1;
        g.stroke();
    }

    tileCache.set(key, image);

    return image;
}

function drawOverlay(tile, position, field) {
    const directions = [...tile[field]];

    if (!directions.length) {
        return;
    }

    const isRiver = field === "river";
    const riverBend = 0.48;

    const ends = directions.map(direction => {
        const next = screen({
            q: tile.q + HEX_DIRS[direction][0],
            r: tile.r + HEX_DIRS[direction][1]
        });

        // Both adjoining hexes use the same edge midpoint.
        return {
            x: (position.x + next.x) / 2,
            y: (position.y + next.y) / 2
        };
    });

    function riverCurve(start, end) {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.hypot(dx, dy);

        if (!length) {
            return;
        }

        const variation = noise(tile.q, tile.r, 513);
        const side = variation < 0.5 ? -1 : 1;

        const angle =
            Math.atan2(dy, dx) +
            side * (50 + variation * 25) * Math.PI / 180;

        const handle = SIZE * zoom * riverBend;

        const tangent = {
            x: Math.cos(angle) * handle,
            y: Math.sin(angle) * handle
        };

        const entry = {
            x: start.x + (position.x - start.x) * 0.48,
            y: start.y + (position.y - start.y) * 0.48
        };

        const exit = {
            x: end.x + (position.x - end.x) * 0.48,
            y: end.y + (position.y - end.y) * 0.48
        };

        ctx.moveTo(start.x, start.y);

        ctx.bezierCurveTo(
            entry.x,
            entry.y,
            position.x - tangent.x,
            position.y - tangent.y,
            position.x,
            position.y
        );

        ctx.bezierCurveTo(
            position.x + tangent.x,
            position.y + tangent.y,
            exit.x,
            exit.y,
            end.x,
            end.y
        );
    }

    function trace(color, lineWidth) {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth * zoom;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.beginPath();

        if (ends.length === 2) {
            if (isRiver) {
                riverCurve(ends[0], ends[1]);
            } else {
                ctx.moveTo(ends[0].x, ends[0].y);

                ctx.quadraticCurveTo(
                    position.x,
                    position.y,
                    ends[1].x,
                    ends[1].y
                );
            }
        } else {
            // Sources, mouths, tributaries, and junctions.
            for (let i = 0; i < ends.length; i++) {
                const end = ends[i];

                const dx = position.x - end.x;
                const dy = position.y - end.y;
                const length = Math.hypot(dx, dy) || 1;

                const bend = isRiver
                    ? (noise(tile.q, tile.r, 719 + i) - 0.5) *
                      SIZE * zoom * 0.5
                    : 0;

                ctx.moveTo(end.x, end.y);

                ctx.bezierCurveTo(
                    end.x + dx * 0.4,
                    end.y + dy * 0.4,
                    position.x - dx * 0.3 - dy / length * bend,
                    position.y - dy * 0.3 + dx / length * bend,
                    position.x,
                    position.y
                );
            }
        }

        ctx.stroke();
    }

    if (isRiver) {
        trace(TERRAIN.ocean.color, 8);

        trace(
            tile.type === "ocean"
                ? TERRAIN.ocean.color
                : "#356b7c",
            4
        );
    } else {
        trace("#514c3a", 5);
        trace("#d7be86", 2.5);
    }
}

function drawNavalCounter(unit, point, color, context = ctx, scale = zoom) {
    const isIJN = unit.nation === "JAPANESE";
    const isAir = UnitDefinitions.of(unit).movement.type === "air";

    context.save();
    context.translate(point.x, point.y);
    context.scale(scale, scale);

    // Classic wargame counter tile (Avalon Hill Midway / Coral Sea style)
    context.fillStyle = isIJN ? "#1e2e38" : "#182b3a";
    context.fillRect(-16, -13, 32, 24);
    context.strokeStyle = color;
    context.lineWidth = 1.4;
    context.strokeRect(-16, -13, 32, 24);

    if (isAir) {
        // Top-down WWII aircraft silhouette
        const fuselage = isIJN
            ? (unit.type === "NAVAL_FIGHTER" ? "#2f5d3a" : "#4b693c")
            : "#275a8a";
        context.fillStyle = fuselage;
        context.strokeStyle = "#0e151a";
        context.lineWidth = 0.9;

        if (unit.type === "NAVAL_FIGHTER") {
            // Fighter (Zero / Wildcat)
            context.beginPath();
            context.moveTo(0, -10);
            context.lineTo(2, -4);
            context.lineTo(13, -2);
            context.lineTo(13, 1);
            context.lineTo(2, 2);
            context.lineTo(1, 8);
            context.lineTo(5, 10);
            context.lineTo(-5, 10);
            context.lineTo(-1, 8);
            context.lineTo(-2, 2);
            context.lineTo(-13, 1);
            context.lineTo(-13, -2);
            context.lineTo(-2, -4);
            context.closePath();
            context.fill();
            context.stroke();
        } else {
            // Strike/Torpedo/Dive Bomber (Val/Kate/Betty or Dauntless/Devastator)
            context.beginPath();
            context.moveTo(0, -11);
            context.lineTo(2.5, -4);
            context.lineTo(14, -1.5);
            context.lineTo(13, 2);
            context.lineTo(2.5, 2.5);
            context.lineTo(1.5, 9);
            context.lineTo(6, 11);
            context.lineTo(-6, 11);
            context.lineTo(-1.5, 9);
            context.lineTo(-2.5, 2.5);
            context.lineTo(-13, 2);
            context.lineTo(-14, -1.5);
            context.lineTo(-2.5, -4);
            context.closePath();
            context.fill();
            context.stroke();
        }

        // Wing national markings
        if (isIJN) {
            context.fillStyle = "#d9362b";
            context.beginPath();
            context.arc(-8.5, -0.5, 2.1, 0, Math.PI * 2);
            context.arc(8.5, -0.5, 2.1, 0, Math.PI * 2);
            context.fill();
        } else {
            context.fillStyle = "#f2f4f7";
            context.fillRect(-10.5, -1.3, 4.5, 1.8);
            context.fillRect(6, -1.3, 4.5, 1.8);
        }
    } else if (unit.type.endsWith("CARRIER")) {
        // Top-down aircraft carrier flight deck
        const deckColor = isIJN ? "#cfa349" : "#7e8b94";
        context.fillStyle = deckColor;
        context.strokeStyle = "#10171c";
        context.lineWidth = 1;

        context.beginPath();
        context.moveTo(-13, -4);
        context.lineTo(11, -4);
        context.lineTo(14, -1);
        context.lineTo(11, 3);
        context.lineTo(-13, 3);
        context.closePath();
        context.fill();
        context.stroke();

        // Centerline & deck stripes
        context.strokeStyle = "#f4efe1aa";
        context.lineWidth = 0.8;
        context.beginPath();
        context.moveTo(-11, -0.5);
        context.lineTo(10, -0.5);
        context.stroke();

        // Island superstructure
        context.fillStyle = "#2b353b";
        context.fillRect(-2, isIJN ? 2 : -6, 5, 2.5);

        // Bow deck identification
        if (isIJN) {
            context.fillStyle = "#d9362b";
            context.beginPath();
            context.arc(7.5, -0.5, 2.2, 0, Math.PI * 2);
            context.fill();
        } else {
            context.fillStyle = "#f2f4f7";
            context.fillRect(7.5, -2, 2.5, 3);
        }
    } else if (unit.type === "DESTROYER") {
        // Pair of offset destroyer hulls (classic Avalon Hill DD counter)
        const hull = isIJN ? "#b9b49f" : "#9ba7b0";
        for (const [ox, oy] of [[-4, -4], [4, 3]]) {
            context.fillStyle = hull;
            context.strokeStyle = "#10171c";
            context.lineWidth = 0.9;
            context.beginPath();
            context.moveTo(-10 + ox, oy);
            context.lineTo(7 + ox, oy - 1.8);
            context.lineTo(11 + ox, oy);
            context.lineTo(7 + ox, oy + 1.8);
            context.lineTo(-10 + ox, oy + 1.5);
            context.closePath();
            context.fill();
            context.stroke();
        }
    } else if (unit.type === "TRANSPORT") {
        // Wide merchant / amphibious transport hull
        context.fillStyle = isIJN ? "#e4decb" : "#b8c0c4";
        context.strokeStyle = "#10171c";
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(-12, -3);
        context.lineTo(8, -3);
        context.lineTo(13, 0);
        context.lineTo(8, 3);
        context.lineTo(-12, 3);
        context.closePath();
        context.fill();
        context.stroke();

        context.fillStyle = "#4b555c";
        context.fillRect(-7, -2, 4, 4);
        context.fillRect(1, -2, 4, 4);
    } else {
        // Top-down Battleship / Cruiser silhouette with fore & aft turrets
        const hull = isIJN ? "#b5ad94" : "#9aa6b0";
        context.fillStyle = hull;
        context.strokeStyle = "#10171c";
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(-13, -2);
        context.lineTo(-6, -3.5);
        context.lineTo(7, -3.5);
        context.lineTo(14, 0);
        context.lineTo(7, 3.5);
        context.lineTo(-6, 3.5);
        context.lineTo(-13, 2);
        context.closePath();
        context.fill();
        context.stroke();

        // Superstructure & gun turrets
        context.fillStyle = "#263036";
        context.fillRect(-3, -2, 6, 4);
        context.fillRect(6, -1.5, 3, 3);
        context.fillRect(-9, -1.5, 3, 3);
        if (unit.type.includes("BATTLESHIP")) {
            context.fillRect(9.5, -1.2, 2, 2.4);
        }
    }

    context.restore();
}

function drawArmyLayers(size) {
    // Highlight every reachable charted destination, including friendly stacks.
    for (const entry of reachable.values()) {
        if (!entry.cost) continue;
        const p = screen(entry.tile);
        hexPath(ctx, p.x, p.y, size - 2 * zoom);
        ctx.fillStyle = "#cde18516";
        ctx.fill();
        ctx.strokeStyle = "#d1df8780";
        ctx.lineWidth = Math.max(1, zoom);
        ctx.stroke();
    }
    const patrolOrder = HexFrontier.order(selectedUnitID);
    if (patrolOrder?.mode === "patrol") {
        for (const [i, point] of patrolOrder.waypoints.entries()) {
            const p = screen(offsetToAxial(point.x, point.y));
            ctx.beginPath();
            ctx.arc(p.x, p.y, size - 4 * zoom, 0, Math.PI * 2);
            ctx.strokeStyle = i === patrolOrder.next ? "#79d5ee" : "#79d5ee88";
            ctx.lineWidth = Math.max(2, zoom * 2);
            ctx.stroke();
        }
    }
    const targetHexes = new Set(attackable.map(target => target.y * CONFIG.width + target.x));
    for (const id of targetHexes) {
        const tile = tiles[id];
        if (!tile) continue;
        const p = screen(tile);
        hexPath(ctx, p.x, p.y, size - 2 * zoom);
        ctx.strokeStyle = "#ff7866";
        ctx.lineWidth = Math.max(2, 2 * zoom);
        ctx.stroke();
    }
    for (const site of sites) {
        const tile = get(site.q, site.r);
        if (!tile?.seen) continue;
        const p = screen(site);
        if (p.x < -100 || p.x > width + 100 || p.y < -50 || p.y > height + 50) continue;
        ctx.globalAlpha = tile.visible ? 1 : 0.5;
        // Flag marks owned locations; small runway and factory distinguish facilities.
        if (site.owner) {
            ctx.fillStyle = site.owner === "AMERICAN" ? "#b6c183" : site.owner === "JAPANESE" ? "#e49c88" : "#c1cbca";
            ctx.fillRect(p.x - 17 * zoom, p.y - 10 * zoom, 2 * zoom, 14 * zoom);
            ctx.fillRect(p.x - 15 * zoom, p.y - 10 * zoom, 6 * zoom, 4 * zoom);
        }
        ctx.fillStyle = "#eee2b6";
        if (site.hasAirfield) {
            ctx.fillRect(p.x + 14 * zoom, p.y - 10 * zoom, 3 * zoom, 12 * zoom);
            ctx.fillStyle = "#343e36";
            for (let i = 0; i < 3; i++) ctx.fillRect(p.x + 15 * zoom, p.y + (-9 + i * 4) * zoom, zoom, 2 * zoom);
        }
        if (site.industry >= 2) {
            ctx.fillStyle = "#e0bf7f";
            ctx.fillRect(p.x - 5 * zoom, p.y + 12 * zoom, 9 * zoom, 5 * zoom);
            ctx.fillRect(p.x + zoom, p.y + 8 * zoom, 2 * zoom, 6 * zoom);
        }
        ctx.globalAlpha = 1;
    }
    const stacks = new Map();
    for (const { unit: u, force } of visibleUnitEntries()) {
        const key = force.id + ":" + u.x + "," + u.y;
        if (!stacks.has(key)) stacks.set(key, { forceId: force.id, units: [] });
        stacks.get(key).units.push(u);
    }
    for (const { forceId, units: stack } of stacks.values()) {
        const selection = forceId === activeForceID
            ? stack.find(u => u.id === selectedUnitID)
            : null;
        const top = selection ?? stack[0];
        const p = screen(unitHex(top));
        if (p.x < -size || p.y < -size || p.x > width + size || p.y > height + size) continue;
        const selected = top === selection;
        if (selected) {
            hexPath(ctx, p.x, p.y, size - zoom);
            ctx.strokeStyle = "#ffe29b";
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        const scale = SIZE / 14.5 * zoom;
        if (UnitDefinitions.isNavalCounter(top)) {
            drawNavalCounter(top, p, scenarioArmies.get(forceId).color);
        } else {
            drawHexUnit(ctx, UnitDefinitions.getSpriteID(top), p.x - 16.5 * scale, p.y - 15.5 * scale, 32 * scale);
        }
        const label = String(top.amount) + (stack.length > 1 ? " · +" + (stack.length - 1) : "");
        ctx.font = `bold ${Math.max(9, 10 * zoom)}px system-ui`;
        ctx.textAlign = "center";
        const labelWidth = ctx.measureText(label).width + 8;
        ctx.fillStyle = selected ? "#e8ce87" : "#17252c";
        ctx.fillRect(p.x - labelWidth / 2, p.y + 15 * zoom, labelWidth, 13);
        ctx.fillStyle = selected ? "#17252c" : "#f0e4c1";
        ctx.fillText(label, p.x, p.y + 15 * zoom + 10);
    }
    for (const site of sites) {
        const tile = get(site.q, site.r);
        if (!tile?.seen) continue;
        const p = screen(site);
        if (p.x < -140 || p.x > width + 140 || p.y < -60 || p.y > height + 60) continue;
        ctx.globalAlpha = tile.visible ? 1 : 0.5;
        ctx.font = `600 ${Math.max(10, 11 * zoom)}px system-ui`;
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#0c151c";
        ctx.strokeText(site.name, p.x, p.y - 22 * zoom);
        ctx.fillStyle = site.owner ? "#f3d386" : "#d9e1ce";
        ctx.fillText(site.name, p.x, p.y - 22 * zoom);
    }
    ctx.globalAlpha = 1;
}
