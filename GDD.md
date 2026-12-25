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
* Rivers yield fish, marshes medicine, woodland and pine timber, steppe horses, meadow and heath wool, farmland grain, mountains iron, glaciers stone, moors and dunes copper, salt flats salt, vineyards wine and tundra furs. Phase 4 tracks separate goods and ready military stores. Winter slows food-related output. Caravans move named cargo toward shortages. Guards, supplies and recruits draw on stores.
* Armies and patrols choose targets from distance, strength and need, fight each other, retreat and capture holdings. Ordinary parties use simulation rules. Phase 2 adds AMP planning for the two captains.
* Contact within three cells or entry to an enemy garrison interrupts time. Withdraw for a supply and four morale with four days of protection from field interception, or deploy. The nearest settlement determines defense or assault. Phase 6 generates a field from the encounter tile. Troop counts, morale and provisions carry into combat. A win near a site takes it, defeat can surrender it. A depleted company receives levies up to 18. Travel to friendly stores for more.
* One browser-local world autosaves after orders, days and battle results. A reload during combat returns to the encounter. The legacy Valley campaign keeps a separate checkpoint. Captain histories use the existing local memory system.

Acceptance requires two divergent openings from one seed, repeatable simulation across reloads, a change of hands without player input and battle consequences that survive the return to the map.

## Phase 2 · Independent captains

Elian leads the Greybank Guard. Your company stays under your control. Select a place to draft an order or type one below the map. Dispatch immediately replaces the previous mission. Run the clock or step a day at a time. Open Elian’s dispatches for his last twelve reports.

* “Scout Westmere for two days, avoid battle, then return to Greybank.”
* “Raid northern supply lines, then fall back to Greybank before winter.”
* “Recruit at Greybank and guard it for five days.”
* “Capture Highwatch.” A garrison may defeat the expedition.

Durations count time on site. Travel takes additional days. Return without a destination means the settlement nearest Elian when dispatched. Recall targets the settlement nearest you when ordered. A missed deadline or rout can interrupt the plan. After finishing he holds for orders. His troop count, stores, route and reports persist alongside the world.

Before orders, Elian screens threatened Crown settlements and seeks supplies. Veska chooses between pressing a crossing, reinforcing threatened holdings, exploiting vulnerable sites and regrouping. She responds to observed positions and strengths without reading your orders.

The hosted build runs AMP in a browser worker. The interpreter maps English to scout, guard, raid, capture, recruit, resupply and return actions. A local semantic model can help classify unclear requests. The simulation checks the resulting plan. Phase 3 adds mounted detachments and timed operations. Local rules keep the simulation running if the worker fails.

## Phase 3 · Conditional operations

“Take 40 riders and intercept reinforcements from Rookfen when I attack Highwatch.”

Dispatch the mission, march to Highwatch and check Elian’s position before committing. The Intercept shortcut drafts a route for the selected enemy settlement using available Pact garrisons. New worlds start with Rookfen under Pact control. Older worlds retain their borders.

* One signal starts the plan. Try “On day 8, guard Greybank for two days” or “When I reach Greybank, scout Westmere”. Interception requires an attack signal. Further steps can follow the first objective.
* Elian initially has up to 48 riders within the Guard. Detached riders travel ahead while the other troops count as reserves. Reassignment or completion recombines surviving strength. A stand-by order keeps the detachment still. An interception sends it to the named origin to watch the road.
* Arriving at the target opens contact. Choosing Attack commits the player, resolves relief once and saves the result. The battle briefing reports the source, casualties and reinforcements added to the tactical roster. Early attacks can miss the interception. Relief is a pre-battle calculation, with no additional playable skirmish.
* Veska remembers up to twelve observed interceptions. She may sweep the road for six days and choose another route or a heavier escort in response to interceptions within 90 days. She does not receive the player's mission text in her decision inputs.

## Phase 4 · Living economy

Open Market to compare goods. Click a Crown bid to inspect that settlement and Show on map to plan travel. Prices can change during the trip. Trades require a friendly settlement and a company on site. The Guild routes overlay shows caravan journeys in teal and shortages in orange.

Each market keeps separate inventories of sixteen commodities. A mill turns two grain into two flour. A bakery needs two flour to bake three loaves. Forges combine timber and iron into tools that boost extraction. Looms weave wool into cloth. Food becomes ready stores for local armies. Five stores or fewer signals shortage. Harvest, winter, household demand, production inputs and remaining inventory affect prices.

Guild caravans choose routes by expected margin and distance. They pay for cargo on departure and receive the prevailing bid on arrival, retaining unsold goods. Low treasury balances recover through local taxes. Trade with either faction is open to the Guild. The player carries up to 40 units and can issue bread for up to two supplies each. Bids show one unit. Larger lots reprice after each unit.

Your company starts with 300 gold. Pay one gold per fifteen troops or part thereof each day. Three days of arrears can cause desertion, with a minimum remaining strength of 18. Sales or victory bounties can cover unpaid wages. Elian's separate Guard is outside your payroll.

Elian considers inbound deliveries and threatened provisions while screening Crown territory. Veska weighs a depot's inventory, incoming cargo and Pact food shortages against immediate military threats. Both consider stocked friendly bases when rebuilding. Explicit missions still take precedence for Elian.

## Phase 5 · Social simulation

Open Diplomacy on the world map. Each captain remembers the promises you made to them in this world. Individual trust and public reputation influence price, duration and willingness to offer favorable terms. Elian becomes cautious on errands when he distrusts the player. Veska watches nearby approaches after betrayal.

* Offer Elian up to ten supplies for gold. Try “I’ll deliver four supplies within three days for 20 gold.” Sign his terms, then send the supplies by courier before the end of the due day. A missed deadline counts as a broken pledge. Payment covers outstanding wages first.
* Ask Veska for a truce. Try “I’ll pay 50 gold for five days of safe passage.” Payment is immediate. Pact forces allow your company and Elian to pass. Signing ends pending offensive missions. The other armies continue the war. Reneging inside a Pact settlement brings the garrison into play.
* Breaking an agreement costs 25 trust, 12 reputation and five morale. Keeping one earns ten trust and four reputation. Elian’s troops respond to the success or failure of supply pledges. Markets and traveling parties carry news to the other captain.
* Plant a false report of an attack on a Pact settlement. Rumors can fade, reach Veska and divert her, or be exposed. Exposure hurts trust and reputation. Contacts need twelve days between false reports.

The hosted AMP worker negotiates these two kinds of agreements from English proposals. The simulation validates signed terms, transfers resources and records outcomes. Only the terms and consequences persist in the world save. These agreements do not affect the separate legacy campaign.

## Phase 6 · Dynamic warfare

The player’s map cell, four neighboring biomes, location type, world seed and day determine the battlefield. Map forecasts change by region every two days. The briefing lists current conditions, the objective and expected reinforcements. The minimap marks rough ground and river crossings. Scenery is procedural, with level fighting surfaces and a marked patch of difficult terrain.

* A ford becomes a bridgehead. Towns and markets center on a market square, fortresses on a gate standard, and camps on a command post. The larger steady force controls the ring. Defenders reverse capture at half speed.
* A raid on a village, farm or mine puts up to eight stores at stake. Wilderness and abbey encounters use a signal beacon. Both sides accumulate control time independently. Reach 25 seconds or lead at the deadline. The Pact wins ties.
* Bow ranges are 32 m in clear weather, 25 m in rain, 23 m in snow and 18 m in fog. Rain and snow slow movement. Rough ground costs cavalry more speed than infantry.
* Nearby garrisons can lend troops when the company has room. Surviving auxiliaries return to their garrison. Large forces can arrive in two groups. Pact relief that survives the strategic interception enters from the map edge after a delay based on travel and weather. Each side has a 120-soldier roster limit.
* AMP commanders account for the weather, objective, ground and reinforcement schedule. Player instructions still take priority. Replays preserve the arrival timeline and require a matching battlefield.

## Phase 7 · Characters and interactions

Choose Visit Greybank, then March to Greybank. Travel consumes normal world time and wages. Resolve hostile contacts en route. Enter Greybank while the Crown holds it. During visits, the world clock pauses and the captains attend a gathering under safe conduct. This scene does not move their strategic parties.

Walk with WASD or click the ground. Drag to turn, use Shift to run and press E to speak. Click a character or choose someone in People to approach them. Explore the streets around the hall, forge, chapel, market, barracks and tavern.

Elian and Veska bring their existing trust and pledge records. Edric disinherited Isolde. Mara finances the valley's trade. Oswin raised Rowan at the abbey. Sera is Rowan's sister and a source for Veska. Bram supplies weapons to Garrick. Every character has a personal aim, relationships, trust, respect, affection and individual memories.

Each turn uses AMP to weigh the speaker's attitude and intent. Try “My name is Rose”, “Give 5 gold”, “Do me a favor”, “Introduce me to Rowan” with Oswin, or “Buy 1 bread” with Mara. Only validated interactions change accounts, inventories or relationships. Generated speech by itself cannot create a promise or transfer goods.

Enable local LLM in a conversation for open dialogue. This opt-in downloads the quantized [SmolLM2 360M Instruct model](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) from Hugging Face and the Transformers.js runtime from jsDelivr. The model file is about 365 MB. Browser cache availability varies. Each turn uses the speaker's profile, current state and up to two recent exchanges. Dialogue can invent details. The simulation's confirmed action receipts are authoritative. Browser storage keeps up to ten exchanges per person in this world. No server receives the conversation text.

## Roadmap

1. Living world — persistent geography, independent travel, trade and territorial encounters.
2. Independent captains — delegate troops and money, let officers recruit, scout and return with evidence.
3. Intent and delegation — compose actions, conditions, deadlines and fallback orders in ordinary language.
4. Economy — separate goods, prices, wages, workshops and supply contracts.
5. Social simulation — trust, secrets, rumors, diplomacy and enforceable promises.
6. Dynamic warfare — derive terrain, objectives, reinforcements and sight lines from the encounter.
7. Characters and interactions — Greybank encounters, personal ties and local dialogue.
8. Houses and kingdoms — land rights, family, inheritance, councils and rebellion.

The original battle specifications remain a reference for combat, onboarding and optional exercises. This direction supersedes any required campaign sequence.
