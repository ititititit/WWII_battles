"use strict";

const ArrasScenario = {
    create() {
        const { create, site, unit, arrival } = FixedScenario;
        return create({
            id: "arras_counterattack", title: "Arras Counterattack", boardName: "Arras and approaches, northern France",
            preamble: "Northern France, May 1940. German armored columns had pushed past the Allied front. British infantry and Matilda tanks struck south of Arras on 21 May, hoping to disrupt that advance. This scenario extends the fighting into a second day so a French detachment can join.",
            summary: "21–22 May 1940. Lead British infantry and Matildas out of Arras and seize the Agny and Wailly road junctions by the end of round 8. A French detachment can join on the second day in this extended scenario. The map, force strengths and French arrival are gameplay abstractions.",
            source: "https://www.britishmilitaryhistory.co.uk/wp-content/uploads/sites/124/2026/03/Arras-Garrison-and-Counter-Attack.pdf",
            startDate: "1940-05-21", startTime: "08:00", hoursPerTurn: 4, durationTurns: 8,
            width: 21, height: 17, seed: 19400521,
            terrain: (x, y) => (x < 5 && y > 6) || (x > 15 && y > 8) ? "forest" : y > 12 && x < 12 ? "hills" : "grass",
            sites: [
                site("Arras", 10, 4, "AMERICAN"), site("Dainville", 6, 6, "AMERICAN"),
                site("Agny junction", 10, 9, "GERMAN"), site("Wailly junction", 6, 11, "GERMAN"),
                site("Beaurains", 14, 8, "GERMAN"), site("French approach", 3, 5, "AMERICAN")
            ],
            roads: [[[3,5],[6,6],[10,4],[14,8]], [[6,6],[6,11],[10,9],[14,8]], [[10,4],[10,9],[11,15]]],
            allied: [
                unit("INFANTRY", 9, 10, 4, "British", "50th Division infantry"),
                unit("HEAVY_TANK", 6, 8, 5, "British", "Matilda tanks"),
                unit("HEAVY_TANK", 5, 6, 6, "British", "Matilda tanks"),
                unit("INFANTRY", 8, 7, 7, "British", "British infantry"),
                unit("FIELD_ARTILLERY", 5, 10, 5, "British", "Field artillery")
            ],
            axis: [
                unit("INFANTRY", 4, 6, 11), unit("INFANTRY", 5, 10, 9),
                unit("LIGHT_TANK", 5, 12, 11, "German", "Panzer column"),
                unit("MEDIUM_AT", 4, 11, 10), unit("INFANTRY", 6, 14, 8)
            ],
            arrivals: [arrival("french_detachment", 5, "French detachment arrives", "French approach", [
                unit("MEDIUM_TANK", 5, 0, 0, "French", "French armored detachment"),
                unit("INFANTRY", 5, 0, 0, "French", "French infantry")
            ])],
            objectiveSites: ["Agny junction", "Wailly junction"]
        });
    }
};
