# Banterlord

[Play Alder Ford in your browser](https://evermootllc.github.io/Banterlord/)

Lead the Vanguard across Alder Ford. Get two of three wagons to the south gate before the Iron Pact captures two or six minutes elapse.

- Choose **Intervene** to guard the caravan up close or **Fall back** to defend the crossing. Elian guides you through the training ground. Type each order or click its example, then press Tab to ride. **Skip training** goes straight to deployment.
- Use **Field names** for landmarks and unit names. Try `Where is the command tent?` in camp or `Retinue guard wagon 2` in battle. Orders execute without confirmation.
- Select a division and drag across open ground to set its width and facing. Drag a soldier to move the division.
- Try `Infantry escort, archers rise, cavalry screen` and press Enter.
- Press Tab to ride. Use WASD to steer and Q to switch weapons. Hold the left mouse button and release to strike. Hold the right button to guard.
- After the battle, select **Watch replay** to review the crossing. The latest completed battle stays in your browser.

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
