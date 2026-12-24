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
