"use strict";

const PegasusBridgeScenario = {
    create() {
        const { create, site, unit, arrival } = FixedScenario;
        return create({
            id: "pegasus_bridge", title: "Pegasus Bridge", boardName: "Caen Canal and River Orne",
            preamble: "Normandy, 6 June 1944. Just after midnight on D-Day, British glider troops landed near the Caen Canal and River Orne crossings. Taking both bridges intact gave the airborne troops a foothold on the eastern flank. British and French commandos later came up from the coast.",
            summary: "6 June 1944. British glider troops seize the approaches to the Caen Canal and River Orne crossings. Capture both bridge hexes and hold them at the end of round 7. British and French commandos arrive at the northern road in round 5 if it remains Allied-held. Each round represents two hours. The map and force strengths are schematic.",
            source: "https://musee.memorial-pegasus.com/en/pegasus-bridge/",
            startDate: "1944-06-06", startTime: "00:00", hoursPerTurn: 2, durationTurns: 7,
            width: 17, height: 15, seed: 19440606,
            terrain: (x, y) => (x < 4 && y > 6) || (x > 12 && y > 8) ? "forest" : "grass",
            sites: [
                site("Bénouville", 5, 8, "GERMAN"), site("Pegasus Bridge", 7, 7, "GERMAN"),
                site("Horsa Bridge", 10, 7, "GERMAN"), site("Ranville", 12, 8),
                site("Relief road", 5, 1, "AMERICAN"), site("Le Port", 6, 5, "AMERICAN")
            ],
            roads: [[[5,1],[6,5],[7,7],[10,7],[12,8]], [[5,8],[7,7]], [[12,8],[14,12]]],
            rivers: [[[7,0],[7,14]], [[10,0],[10,14]]],
            allied: [
                unit("PARATROOPERS", 8, 6, 7, "British", "Ox and Bucks glider infantry"),
                unit("PARATROOPERS", 7, 9, 6, "British", "Airborne infantry"),
                unit("ENGINEERS", 4, 6, 5, "British", "Airborne engineers")
            ],
            axis: [
                unit("INFANTRY", 3, 7, 7), unit("INFANTRY", 3, 10, 7),
                unit("INFANTRY", 6, 5, 10), unit("INFANTRY", 5, 14, 10),
                unit("LIGHT_TANK", 4, 13, 12)
            ],
            arrivals: [arrival("commando_relief", 5, "Commandos arrive", "Relief road", [
                unit("HEAVY_INFANTRY", 6, 0, 0, "British", "British commandos"),
                unit("INFANTRY", 4, 0, 0, "French", "Kieffer commandos")
            ])],
            objectiveSites: ["Pegasus Bridge", "Horsa Bridge"]
        });
    }
};
