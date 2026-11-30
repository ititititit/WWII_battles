# Hex Frontier

> **Early development build. Some features and scenarios may be incomplete.** The current build supports local two-player matches, but full browser playthroughs and scenario balance are still unverified. Expect bugs and changes as development continues.

Hex Frontier is a browser-based, two-player World War II strategy game. Take turns on the same computer as you move across a hex map, manage supplies, and fight for the objectives in each scenario. The 14 included battles cover land campaigns and Pacific naval engagements.

## Play

1. Download and extract the release ZIP.
2. Open `index.html` in a web browser. Keep the JavaScript files beside it.
3. Choose a battle, click **Preview briefing** to see the objectives, then click **Start scenario**.
4. Select a unit and hover over the map to preview its movement or attack. Click **End turn** to hand over the game. The next player clicks **Begin turn** to reveal their side’s map.

Both sides are human-controlled. The bundled scenarios run locally without a build step.

## Scenarios

| Theater | Battles |
| --- | --- |
| Western Europe | Arras Counterattack, Dunkirk, Pegasus Bridge, Operation Dragoon, Arracourt, Battle of the Bulge, Siege of Bastogne, Colmar Pocket |
| Eastern Front | Stalingrad (Operation Uranus), Kursk (Prokhorovka) |
| Pacific | Pearl Harbor, Coral Sea, Midway, Guadalcanal (Ironbottom Sound) |

## Field guide

- **Briefing** explains the historical setting, each side’s win and loss conditions, and the event timeline.
- **Turn bar** shows the active side, round, objective progress, and latest completed event.
- **Unit panel** shows strength, movement, ammunition, and available actions. Issue standing orders for patrol, entrenchment, holding position, or resupply.
- **Aircraft operations** let you house, launch, recover, refuel, and rearm squadrons. Aircraft aboard a carrier travel with it and are lost if it sinks.
- **Setup** contains map generation and sight controls.

## Project layout

| File | Role |
| --- | --- |
| `index.html` | Game interface and scenario menu |
| `game_api.js` | Turn management, movement, combat, and aircraft operations |
| `scenario_*.js` | Battle maps, forces, objectives, and timelines |
| `hex_render.js`, `hex_tiles.js`, `hex_unit_sprites.js` | Battlefield and unit rendering |
| `unit_definitions.js` | Unit types, capabilities, and ratings |

## Historical references

The scenario briefings link to historical background, including Naval History and Heritage Command material for the Pacific battles. Maps, unit strengths, and victory conditions are abstractions for play.
