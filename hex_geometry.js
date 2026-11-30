"use strict";

// East, northeast, northwest, west, southwest, southeast.
const HEX_DIRS = Object.freeze([
    [ 1,  0],
    [ 1, -1],
    [ 0, -1],
    [-1,  0],
    [-1,  1],
    [ 0,  1]
]);

function index(q, r, boardWidth = CONFIG.width) {
    const column = q + Math.floor(r / 2);
    return r * boardWidth + column;
}

function get(q, r) {
    const column = q + Math.floor(r / 2);

    if (
        column < 0 ||
        column >= CONFIG.width ||
        r < 0 ||
        r >= CONFIG.height
    ) {
        return null;
    }

    return tiles[index(q, r)];
}

function offsetToAxial(x, y) {
    return { q: x - Math.floor(y / 2), r: y };
}

function axialToOffset(q, r) {
    return { x: q + Math.floor(r / 2), y: r };
}

function center(q, r) {
    return {
        x: SIZE * SQRT3 * (q + r / 2),
        y: SIZE * 1.5 * r
    };
}

function distance(a, b) {
    const q = a.q - b.q;
    const r = a.r - b.r;

    return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
}

function neighbors(tile) {
    return HEX_DIRS
        .map(([dq, dr]) => get(tile.q + dq, tile.r + dr))
        .filter(Boolean);
}

function hexPath(context, x, y, size = SIZE) {
    context.beginPath();

    for (let i = 0; i < 6; i++) {
        const angle = (i * 60 - 30) * Math.PI / 180;
        const px = x + size * Math.cos(angle);
        const py = y + size * Math.sin(angle);

        if (i === 0) {
            context.moveTo(px, py);
        } else {
            context.lineTo(px, py);
        }
    }

    context.closePath();
}

function screen(tile) {
    const p = center(tile.q, tile.r);

    return {
        x: (p.x - camera.x) * zoom + width / 2,
        y: (p.y - camera.y) * zoom + height / 2
    };
}

function fromScreen(x, y) {
    const wx = (x - width / 2) / zoom + camera.x;
    const wy = (y - height / 2) / zoom + camera.y;

    const q = (SQRT3 / 3 * wx - wy / 3) / SIZE;
    const r = (2 / 3 * wy) / SIZE;

    const xx = q;
    const zz = r;
    const yy = -xx - zz;

    let rx = Math.round(xx);
    let ry = Math.round(yy);
    let rz = Math.round(zz);

    const dx = Math.abs(rx - xx);
    const dy = Math.abs(ry - yy);
    const dz = Math.abs(rz - zz);

    if (dx > dy && dx > dz) {
        rx = -ry - rz;
    } else if (dy > dz) {
        ry = -rx - rz;
    } else {
        rz = -rx - ry;
    }

    return get(rx, rz);
}

function armyPosition(tile) {
    return axialToOffset(tile.q, tile.r);
}

function unitHex(group) {
    return offsetToAxial(group.x, group.y);
}

function siteAt(tile) {
    return sites.find(site => site.q === tile.q && site.r === tile.r);
}

class MinHeap {
    constructor(scoreFn) {
        this.items = [];
        this.scoreFn = scoreFn;
    }

    get length() {
        return this.items.length;
    }

    push(value) {
        this.items.push(value);
        let i = this.items.length - 1;
        const score = this.scoreFn(value);

        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (this.scoreFn(this.items[parent]) <= score) break;
            this.items[i] = this.items[parent];
            i = parent;
        }
        this.items[i] = value;
    }

    pop() {
        if (!this.items.length) return undefined;
        const top = this.items[0];
        const tail = this.items.pop();

        if (this.items.length) {
            let i = 0;
            const tailScore = this.scoreFn(tail);
            while (i * 2 + 1 < this.items.length) {
                let child = i * 2 + 1;
                if (
                    child + 1 < this.items.length &&
                    this.scoreFn(this.items[child + 1]) < this.scoreFn(this.items[child])
                ) {
                    child++;
                }
                if (this.scoreFn(this.items[child]) >= tailScore) break;
                this.items[i] = this.items[child];
                i = child;
            }
            this.items[i] = tail;
        }
        return top;
    }
}
