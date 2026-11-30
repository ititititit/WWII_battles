"use strict";

const DragoonScenario = {
    create() {
        const { create, site, unit, arrival } = FixedScenario;
        return create({
            id: "operation_dragoon", title: "Operation Dragoon", boardName: "French Riviera and the southern ports",
            preamble: "Southern France, August 1944. Operation Dragoon opened a second landing front in France. U.S. troops landed on the Riviera, followed by French formations. Toulon and Marseille mattered because their ports could support the Allied advance inland.",
            summary: "15–28 August 1944. Start with Allied forces ashore. Secure Toulon and Marseille by the end of round 14. French Armée B elements join at Saint-Tropez in round 2 if the beachhead is open. The coastline and force strengths are schematic.",
            source: "https://www.lineofdeparture.army.mil/Journals/Army-History/Archive/Summer-2025-Issue/Liberation-in-the-Littorals/",
            startDate: "1944-08-15", durationTurns: 14,
            width: 28, height: 18, seed: 19440815,
            terrain: (x, y) => y > 14 - Math.floor(x / 6) ? "ocean" : y < 5 ? "hills" : y < 9 && x % 8 < 4 ? "forest" : "grass",
            sites: [
                site("Marseille", 4, 13, "GERMAN"), site("Toulon", 12, 12, "GERMAN"),
                site("Aubagne", 8, 9, "GERMAN"), site("Hyères", 16, 10, "GERMAN"),
                site("Saint-Tropez", 22, 10, "AMERICAN"), site("Le Muy", 23, 6, "AMERICAN"),
                site("Brignoles", 13, 6, "GERMAN")
            ],
            roads: [[[4,13],[8,9],[12,12],[16,10],[22,10],[23,6]], [[8,9],[13,6],[23,6]], [[13,6],[16,10]]],
            allied: [
                unit("INFANTRY", 12, 21, 10, "American", "U.S. landing infantry"),
                unit("MEDIUM_TANK", 8, 22, 9, "American", "U.S. armor"),
                unit("PARATROOPERS", 8, 23, 6, "American", "Airborne infantry"),
                unit("FIELD_ARTILLERY", 7, 21, 9, "American", "U.S. field artillery"),
                unit("INFANTRY", 7, 22, 10, "French", "French landing infantry")
            ],
            axis: [
                unit("INFANTRY", 8, 4, 13), unit("INFANTRY", 8, 12, 12),
                unit("INFANTRY", 6, 16, 10), unit("MEDIUM_TANK", 5, 13, 6),
                unit("INFANTRY", 6, 8, 9), unit("FIELD_ARTILLERY", 4, 13, 10)
            ],
            arrivals: [arrival("armee_b", 2, "Armée B arrives", "Saint-Tropez", [
                unit("MEDIUM_TANK", 9, 0, 0, "French", "Armée B armor"),
                unit("HEAVY_INFANTRY", 10, 0, 0, "French", "Armée B infantry")
            ])],
            objectiveSites: ["Toulon", "Marseille"]
        });
    }
};
