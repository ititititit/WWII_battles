"use strict";

const ScenarioBriefing = (() => {
    const formatList = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

    function describe(scenario = {}, useScenarioMap = true) {
        const { header = {}, armies = [], controlObjective, evacuation, fleetObjective, durationTurns } = scenario;
        if (!useScenarioMap || armies.length < 2) {
            return {
                history: useScenarioMap ? (header.preamble || header.summary || "") : "",
                sides: [],
                timing: "This map runs as a single-force exercise with no scored win or loss."
            };
        }

        const sides = armies.map(army => ({
            id: army.id,
            label: army.label || (army.nation === "AMERICAN" ? "American" : army.nation === "JAPANESE" ? "Japanese" : "German")
        }));
        const setConditions = (side, win, lose) => Object.assign(side, { win, lose });
        let timing = "";

        if (fleetObjective) {
            for (const side of sides) {
                const goal = fleetObjective.goals.find(rule => rule.forceId === side.id);
                const opponentGoal = fleetObjective.goals.find(rule => rule.forceId !== side.id);
                const deadline = fleetObjective.deadlineWinner === side.id;
                const targetRule = rule => `Sink ${rule.required} of these targets — ${formatList.format(rule.targets)}.`;
                const win = goal ? targetRule(goal) : "";
                const hold = deadline ? "Win at the deadline if neither fleet has reached its sinking objective." : "";
                const lose = opponentGoal ? "Lose immediately if the other side reaches its sinking objective." : "";
                const timeout = deadline ? "" : "Lose if the final round ends before you reach your objective.";
                setConditions(side, [win, hold].filter(Boolean).join(" "), [lose, timeout].filter(Boolean).join(" "));
            }
            timing = `The deadline is the end of round ${durationTurns}, after both fleets have played. Launch carrier squadrons to strike at range, then land them at a friendly base for resupply.`;
        } else if (controlObjective && sides.some(s => s.id === controlObjective.forceId)) {
            const attacker = sides.find(side => side.id === controlObjective.forceId);
            const defender = sides.find(side => side.id !== attacker.id) ?? sides[0];
            const locations = formatList.format(controlObjective.sites);
            const secure = `Control all of these locations at the deadline — ${locations}.`;
            const deny = `Keep at least one of these locations out of ${attacker.label} control at the deadline — ${locations}.`;
            const withdrawal = evacuation?.forceID === defender.id;
            const exitNames = withdrawal
                ? formatList.format((scenario.fixedSites ?? []).filter(site => site.evacuationCapacity).map(site => site.name))
                : "";
            const exit = withdrawal ? ` Withdraw ${evacuation.target} strength through ${exitNames} to win immediately.` : "";
            setConditions(attacker, secure,
                `Finish the final round without controlling every objective.${withdrawal ? ` You also lose immediately if the ${defender.label} side withdraws ${evacuation.target} strength.` : ""}`);
            setConditions(defender, deny + exit,
                `The ${attacker.label} side controls every objective at the deadline.`);
            timing = `The deadline is the end of round ${durationTurns}, after both sides have played.`;
        } else if (evacuation && sides.some(s => s.id === evacuation.forceID)) {
            const evacuee = sides.find(side => side.id === evacuation.forceID);
            const opponent = sides.find(side => side.id !== evacuee.id) ?? sides[0];
            const ports = (scenario.fixedSites ?? []).filter(site => site.evacuationCapacity);
            const portNames = formatList.format(ports.map(site => site.name));
            setConditions(evacuee,
                `Evacuate ${evacuation.target} strength through friendly embarkation points at ${portNames}. You win as soon as you reach the target.`,
                `Evacuate fewer than ${evacuation.target} strength by the deadline.`);
            setConditions(opponent,
                `Keep the ${evacuee.label} evacuation total below ${evacuation.target} strength until the deadline.`,
                `The ${evacuee.label} side reaches ${evacuation.target} evacuated strength.`);
            timing = `The deadline is the end of round ${durationTurns}, after both sides have played. Daily capacity resets each round. ` +
                formatList.format(ports.map(site => `${site.name} can evacuate ${site.evacuationCapacity} strength`)) + ".";
        } else {
            for (const side of sides) {
                setConditions(side, "Destroy the opposing side’s last unit group.",
                    "Lose your last unit group.");
            }
            timing = "There is no turn limit. Timeline entries provide historical context.";
        }

        return { history: header.preamble || header.summary || "", sides, timing };
    }

    return Object.freeze({ describe });
})();
