# How the page works (for Emilio and his Claude)
Plain JavaScript modules and three.js, no build step. `walk.js` is the main file: it loads the world and runs every frame.

| File | What it does |
|---|---|
| `move.js` | Movement on foot: speeds, crouch, slide, jump, vault, climb, standing on cars, getting unstuck. `plan()` gives this frame's step, `after()` does gravity and the ground, `run()` plays a vault or climb. |
| `controls.js` | Keyboard, thumbs, controller and settings, read by both walking and driving. |
| `self.js` | Your character, which movement clip plays, the aiming twist, and the camera. |
| `combat.js` | The five guns (`GUNS`), shooting, hits, health, knockouts, flashes and marks. `hold()` puts a gun in a hand, `pose()` sets the arms from `arms.json`. |
| `life.js` | Police, teenagers, the dealer, robberies, spoken lines (`voices.mp3` cut up by `voices.json`), and people running from trouble. |
| `jobs.js` | Money (saved as `gf-save` in this browser), taxi work, finding the way along `roads.json`, arrows and light beams. |
| `wheel.js` | Changing gun: tap to swap, hold for the wheel. |
| `bike.js` | Puts a rider on a bike: hips, hands and feet are placed from the numbers in `vehicles.json`. |
| `map.js` | The little map. |
| `shop.js` | Gun shop, ammunition, armour, cash machines, and all the prices. |
| `quay.js` | Greenford Quay: shop fronts, square, car park, canal boats, and where people sit and stroll there. |
| `tower.js` | Tillermans at the Quay: lobby, lift, roof terrace, and the rifle that stays on the roof. `at(u, v)` turns a place along the wall into map x and z. |
| `match.js` | Blue against Orange: sides, score, computer players and how they think. |
| `online.js` | Rooms, seeing friends, shared cars and trains, voice. |
| `drive.js`, `roam.js`, `street.js`, `vehicles.js` | Driving, traffic, street furniture, vehicle models. |
| `district.js`, `tiles.json`, `roads.json` | The wider map in 200 m tiles, and the roads traffic uses. |

- Walls are lines: `[x1, z1, x2, z2, low, high]`. `tops.json` holds the measured height of every railing and low wall round the station, so they can be climbed.
- Movement clips are in `anims.json`. Walks, jogs and runs are recorded (Microsoft Rocketbox, MIT). Crouch, slide, jump, vault and climb were made for this project on the same skeleton.
- Phones fetch the `s_` pictures, which are smaller copies.
- Movement numbers: jog 3.7 m/s, sprint 6.3, slide starts at 7.6, crouch 1.75, aim 2.0. Jump about 1 m. Climb up to 2.25 m.

- Phase 2 rules: nobody bleeds. People who are shot or run over stay down until you leave, then someone new takes their place. Teenagers cannot be hurt (`safe`). The dealer only talks to the player and never sells anything. Shop and gun names are made up.
- Messages between friends: `shot` (seen and heard), `hit` (the person hit takes it off their own health), `ko`. Police, robbers and passers-by are separate on each person's screen.
- Parked cars can be nudged (`Drive.shunt`), so a car boxed in at the kerb can still get out.

- What gets built next, and why, is in `PLAN.md`.
- Fares are paid into the bank. Being knocked out or arrested only costs cash you are carrying.
- `drive.ram` decides what happens when a car hits someone. Teenagers and your own passenger are always moved clear, never hurt.
- `#top` in the page holds every message in one column, so nothing sits on top of anything else. Put new messages there.

- `Life.clear` makes people step out of the way of your car, and more of them when you sound the horn. Over 15 mph they can be hit; under that they are only pushed aside.
- `take()` in `walk.js` turns a car from the traffic into one you can drive. The traffic version is removed, so there is never a double.
- Bikes are ordinary vehicles with `type: 'bike'`. The e-bike is built by `ebike.py`, which is our own design.

- The lift is one car that moves between two sets of doors. Halfway through the ride `Tower.update` moves the car and you by 48 m; nothing outside can be seen, so it looks like one trip.
- A wall can carry a seventh number, its real height. Walking uses the sixth, bullets use the seventh, so you can shoot over houses from the roof. `Quay.covers` lists awnings and umbrellas that stop a shot from above.
- `Combat.lend([...])` gives guns for now without owning them (roof rifle, matches). `lend(null)` takes them back and restores the player's own rounds.
- Matches: whoever opened the room runs the computer players, the clock and the score. Messages: `m` (score, sides, who the computer players are, once a second), `bots` (where they are, ten times a second), `side` (a friend asks to swap). Computer players live in `online.bots` and are drawn by the same code as friends.
- While a match is on there are no passers-by, police or robberies (`Life.truce`).
- `Combat.help` is the aim help for thumbs and controllers. Level 2 locks on: the view turns exactly as fast as the person crosses in front of you, and lets go when the thumb pulls more than about 7 degrees away. Mouse aiming is never helped.
- `quayblocks.js` draws the tall Quay blocks (cream brick tower and wings, dark brown blocks). The pier spacing also lives in `tower.js`: change both together.
- `landscape.js` is the ground of the Quay: granite paving, canal path, seating steps, planting, water jets, steel screen, water. Every texture is drawn in code.
- Phones now build the near-detail version of the two closest map squares (`District.update`). It used to be computer only, so houses had no doors on a phone.
- `STN` in `walk.js`: the station, its small things and the trains are not drawn when you are far away.
- Puddles, cracks, tyre tracks, dirt and damp are in the `weather` shaders in `walk.js`. Phones get the shorter version.
- `plots.js`: the two building sites by the Quay. `District.windows()` draws the eight shop window pictures; `WINDOWS` says which kind of shop gets which.

- `jet.js` is the jetpack. `roofs.json` holds the height of every roof on a 1 m grid (quarter metre steps) and is only fetched the first time somebody flies or opens a match. If buildings change, it has to be made again. `tops(x, z)` reads it, `solid()` says what cannot be flown through, `wallTop()` tells bullets how high a wall really is.
- `mover.hi` means "you took off and are not back on ordinary ground yet": roofs from the map count as floor and ground-level walls are ignored above 2.5 m.
- Friends see the pack and flames through two more bits in `n`: 16 for the pack, 32 for flying. Fuel only runs down in matches (11 seconds, 4 to refill on the ground or a roof).
- One on one is a third kind of match (`mode: 'duel'`): two people, or one and the computer. `m` also carries `g` (all or snipe) and `j` (jetpacks). `Combat.only` keeps both players to snipers. Aim help is never above Light in a duel, so phones and computers are fair.
