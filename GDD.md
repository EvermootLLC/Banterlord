# Banterlord · Living World

Game design document · 0.2

Lead a company, build a household and pursue your own ambitions in a world that acts without you. The test of the design is whether a player can invent a plan, persuade others to attempt it and live with the consequences when another character interferes.

## One history at three scales

The world map tracks roads, food, trade, armies and political control. Your household gives those changes personal stakes through trust, ambition, rivalries and succession. The battlefield resolves encounters through mounted combat, formation orders and delegation. A hungry company should appear hungry in all three views. A veteran lost in battle should be missing at the next muster.

The long-term player can be a mercenary, trader, vassal, rebel or ruler. Success is player-defined. No quest chain unlocks the map. Alder Ford offers an opportunity to intervene. Leaving it behind is a valid opening.

## Intelligence as gameplay

Give each important character a viewpoint. Elian values his soldiers. Veska wants an independent command. Each remembers observed events, tracks promises and weighs orders against personal aims. Separate a witnessed fact from a scout report or rumor. Knowledge travels with messengers and witnesses. A convincing lie can change a march, and discovery can permanently cost trust.

The target Evermoot AMP loop uses ARK for recall, MYNDSET for judgment and POE for plans. Give the language model relevant observations and available actions. Validate actors, resources, permissions and reachability before executing a plan through the simulation and behavior trees. Only confirmed results change the ledger. Let characters ask for missing details, explain a refusal or choose a different route when blocked.

For example, ask Elian to keep the campfires burning, move riders through Blackpine and wait for a scout's signal. This combines tending fires, movement, concealment, observation, communication and a conditional order. Veska can send a patrol to check for tracks. The player should be able to improvise another use for those same actions. A negotiated promise similarly needs parties, terms, a deadline and observable fulfillment or breach.

## Phase 1 · Playable rules

* World starts paused. Select a settlement on the chart or by name. March, stop, redirect, advance one day or run at either speed. Time pauses in hidden tabs and while fighting. A seed recreates 6,400 cells, eight regions and 24 sites. The central valley remains recognizable across seeds.
* Mountains, dunes and glaciers give 60% travel speed. Marsh, forests and tundra give 80%. Other cells allow full travel. Movement follows direct lines. Drawn roads indicate connections. Ownership changes at settlements within fixed geographic districts.
* Rivers yield fish, marshes medicine, woodland and pine timber, steppe horses, meadow and heath wool, farmland grain, mountains iron, glaciers stone, moors and dunes copper, salt flats salt, vineyards wine and tundra furs. Sites produce into a common store. Winter slows food-related output. Caravans move named cargo toward shortages. Guards, supplies and recruits draw on stores.
* Armies and patrols choose targets from distance, strength and need, fight each other, retreat and capture holdings. These decisions use simulation rules. The two AMP captains operate in tactical combat. Strategic language planning is a later milestone.
* Contact within three cells or entry to an enemy garrison interrupts time. Withdraw for a supply and four morale with four days of protection from field interception, or deploy. The nearest settlement determines defense or assault. Two reusable battlefield layouts represent these engagements. Troop counts, morale and provisions carry into combat. A win near a site takes it, defeat can surrender it. A depleted company receives levies up to 18. Travel to friendly stores for more.
* One browser-local world autosaves after orders, days and battle results. A reload during combat returns to the encounter. The legacy Valley campaign keeps a separate checkpoint. Captain histories use the existing local memory system.

Acceptance requires two divergent openings from one seed, repeatable simulation across reloads, a change of hands without player input and battle consequences that survive the return to the map.

## Roadmap

1. Living world — persistent geography, independent travel, trade and territorial encounters.
2. Independent captains — delegate troops and money, let officers recruit, scout and return with evidence.
3. Intent and delegation — compose actions, conditions, deadlines and fallback orders in ordinary language.
4. Economy — separate goods, prices, wages, workshops and supply contracts.
5. Social simulation — trust, secrets, rumors, diplomacy and enforceable promises.
6. Dynamic warfare — derive terrain, objectives, reinforcements and sight lines from the encounter.
7. Houses and kingdoms — land rights, family, inheritance, councils and rebellion.

The original battle specifications remain a reference for combat, onboarding and optional exercises. This direction supersedes any required campaign sequence.
