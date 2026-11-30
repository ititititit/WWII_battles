"use strict";

const ColmarScenario = {
    create() {
        const { create, site, unit } = FixedScenario;
        return create({
            id: "colmar_pocket", title: "Colmar Pocket", boardName: "Alsace and the Rhine crossing",
            preamble: "Alsace, January–February 1945. German troops still held a pocket west of the Rhine as French and American forces prepared to push east. The Allies pressed from the north and south in winter conditions, while the Rhine crossing offered the German defenders a way out.",
            summary: "20 January–9 February 1945. French and American formations close from the north and south. Allies win by holding Colmar, Rouffach and the Rhine exit at the end of round 21. Axis wins early by withdrawing 16 strength through the Rhine exit, or at the deadline if Allied objectives remain unsecured. The board and counter strengths are schematic.",
            source: "https://www.dafhistory.af.mil/Portals/16/documents/HOH/Koontz-Christopher2024.pdf",
            startDate: "1945-01-20", durationTurns: 21,
            width: 25, height: 22, seed: 19450120,
            terrain: (x, y) => x < 5 ? "hills" : x < 9 && y % 7 < 4 ? "forest" : "grass",
            sites: [
                site("Colmar", 10, 10, "GERMAN"), site("Rouffach", 9, 15, "GERMAN"),
                { ...site("Rhine exit", 22, 12, "GERMAN"), evacuationCapacity: 4 },
                site("Neuf-Brisach", 18, 12, "GERMAN"),
                site("Kaysersberg", 7, 6, "AMERICAN"), site("Illhaeusern", 14, 4, "AMERICAN"),
                site("Cernay", 8, 19, "AMERICAN")
            ],
            roads: [[[7,6],[10,10],[9,15],[8,19]], [[14,4],[10,10],[18,12],[22,12]], [[9,15],[18,12]]],
            rivers: [[[21,0],[21,21]]],
            allied: [
                unit("INFANTRY", 10, 7, 6, "American", "U.S. infantry"),
                unit("MEDIUM_TANK", 8, 12, 5, "American", "U.S. armor"),
                unit("FIELD_ARTILLERY", 6, 14, 4, "French", "French field artillery"),
                unit("MEDIUM_TANK", 8, 8, 19, "French", "French armor"),
                unit("INFANTRY", 10, 9, 19, "French", "First French Army infantry"),
                unit("ENGINEERS", 5, 9, 18, "French", "French engineers")
            ],
            axis: [
                unit("INFANTRY", 7, 10, 10), unit("INFANTRY", 6, 9, 15),
                unit("MEDIUM_TANK", 7, 12, 12), unit("INFANTRY", 6, 15, 10),
                unit("FIELD_ARTILLERY", 5, 18, 12), unit("INFANTRY", 7, 16, 14)
            ],
            evacuation: { forceID: "AXIS", target: 16, verb: "Withdraw" },
            objectiveSites: ["Colmar", "Rouffach", "Rhine exit"]
        });
    }
};
