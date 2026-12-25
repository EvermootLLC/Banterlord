# Banterlord

[Play the Living World](https://evermootllc.github.io/Banterlord/) · [Game design document](GDD.md)

Select a settlement and march or run the clock to meet Veska. The world saves in this browser.

## [Optional Alder Ford campaign](https://evermootllc.github.io/Banterlord/#ford)

Lead the Vanguard across Alder Ford. Get two of three wagons to the south gate before the Iron Pact captures two or six minutes elapse.

- Choose **Intervene** to guard the caravan up close or **Fall back** to defend the crossing. Elian guides you through the training ground. Type each order or click its example, then press Tab to ride. **Skip training** goes straight to deployment.
- Use **Field names** for landmarks and unit names. Try `Where is the command tent?` in camp or `Retinue guard wagon 2` in battle. Orders execute without confirmation.
- Select a division and drag across open ground to set its width and facing. Drag a soldier to move the division.
- Try `Infantry escort, archers rise, cavalry screen` and press Enter.
- Press Tab to ride. Use WASD to steer and Q to switch weapons. Hold the left mouse button and release to strike. Hold the right button to guard.
- After the battle, select **Watch replay** to review the crossing. The latest completed battle stays in your browser.

## Valley campaign

Alder Ford opens a three-battle run. Success and defeat both advance the story. Each completed battle saves a checkpoint in this browser. Reloading during a battle restarts that leg. Choose **Restart campaign** between battles to return to the ford. Starting a new campaign keeps captain memories.

1. **Alder Ford** — Get two grain wagons through to Greybank. Each delivery adds two supplies to your starting two.
2. **Rookfen** — Protect the field hospital for 80 seconds. The Pact takes it at 16 seconds of control. Victory earns three supplies.
3. **Highwatch** — Take the gate standard for 12 seconds before time runs out at 125 seconds. This final battle decides control of the road.

The larger steady force inside the gold ring gains control. Defenders drain capture progress at half speed. Eliminating the other force also wins. Click **Secure** or type “Infantry secure the hospital”. Click the objective tracker to center the camera.

Both sides keep their surviving soldiers, injuries and division morale. Victory rallies the company and brings a limited number of allied recruits. A badly depleted company can receive relief troops. The Pact draws limited local reinforcements. The intermission shows all additions. The commander can ride again after falling.

Each march uses two supplies. Short rations reduce morale, healing and arrows. Spend two more supplies for treatment, or keep them for the next march. The two captains retain their own memories across the valley.

## Captain memory

Complete an Alder Ford battle, then start another in the same browser. Select either captain’s report to inspect what they remember. Ask Elian “What happened last battle?” or “How can we improve?” His advice weighs repeated orders, losses, wagon safety and wins. Veska prepares for patterns in her own sightings. Current contact and urgent threats take priority over her predictions.

The game keeps summaries of up to 12 completed battles in this browser. Restarting partway through a fight and watching a replay add no lessons. Elian’s report has a **Forget past battles** control for both captains. The separate replay is unaffected. No account, chat transcript or remote training is required.

The browser implementation follows the Evermoot Ecosystem’s AMP decision flow and Aion Observer Memory design. Each captain’s ARK world restores only that captain’s witnessed outcomes. A recency-weighted summary informs MYNDSET motivations and POE maneuver scores. The game retains control of unit orders and saves.

## AMP captains

Select **Ask Elian** after training or type a question in the order bar. Ask “What’s happening?”, “What changed?”, “How are our archers?” or “What do you recommend?” Reports use the current battle and confirmed sightings. Questions leave orders alone. Try “Why?”, “Another option?”, “Do it”, then “Send them to wagon 2”. A recommendation lasts 30 battle seconds. Executing it gives you direct control of that division. Use **Give back to Elian** to resume automatic command. **History** shows up to 40 exchanges in this battle.

Elian also speaks up during battle. His field alerts flag exposed or contested wagons, approaching riders, broken ranks and deliveries. He explains changes to his orders and suggests actions. **Issue order** sends a suggestion immediately. You can keep riding or ignore it. Select Elian’s report to catch up or mute the alerts. The earlier reports stay in the battle record.

Veska uses successive sightings to anticipate cavalry flanks, attacks on her archers, advancing shield walls and crossing attempts. Watch her report to see which counter she chose. Breaking line of sight cuts off her movement forecast.

Both captains run on your device. Choose a division or **All troops**, then type an English mission after training. Try “Divert their attention so we can slip through”, “Keep our bowmen safe” or “If their cavalry approaches, stop their riders”. Elian acts without confirmation. Select either captain's report for their orders. Drag a division to take manual control.

The browser edition uses Evermoot AMP (ARK, MYNDSET, POE and Interpreter) with a MiniLM sentence encoder for paraphrases. The first request that needs the model downloads about 35 MB from this site. English missions are mapped to supported tactics. Ambiguous orders may need rephrasing. No player text goes to a remote model. Browsers need WebGL 2, WebAssembly and module workers. [Runtime and model notices](amp/NOTICE.txt).

The standalone game includes Three.js and its MIT license notice.
