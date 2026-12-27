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

- Map squares are built in slices (`District.making`, `work`): a few milliseconds a frame, worked out about three seconds ahead of where you are going, and handed to the graphics chip one piece per frame. Anything slow added to a square needs a `yield`.
- `inside.js`: every open shop can be entered. The room is built in place, only while you are in it, from `rooms3d.json`. That file and the window pictures (`rooms.webp`, `rooms_depth.png`, `s_rooms.webp`) are made together from one description of each shop, so the view through the glass matches the inside. Shops in the parades come from `District.shopsOf`.
- While you are inside, walking and the camera use only that room's walls (`Inside.segs`) and `ground()` gives the shop floor. A wanted player gets followed in after 11 seconds.
- Pointing a gun at whoever is on the till gets you the takings, once per shop every ten minutes, and the police.
- Voice: `Online.call()` switches your microphone on and rings the others (`call` message). Phones refuse to play sound without a tap, so `letOut` tries the ordinary player, then the game's own sound, and swaps back on the next tap. Dropped lines are tried again every few seconds.

- `canal.js` is the canal: one strip of water from end to end (`LINE`, `BANKA`, `BANKB`, made from the map by `water/bake.py`), swimming, and eight narrowboats. The water shader works out reflections from the sky picture and the height of what stands on each bank, so nothing is drawn twice. Ponds use the same material.
- `canal.level()` makes the canal 2 m deep in `ground()`, except from above on a bridge. Bank walls carry `bank = 1`: they still stop passers-by, police and the computer players, but not you, your car, the camera or bullets.
- Swimming starts when your feet drop below the water. `way()` finds the nearest free spot of bank or deck, and looks further along if the first is blocked, so there is always a way out. A car that goes in sinks for two seconds and goes back to where you got into it.
- Boats are not in `drive.cars`. `Canal.hook()` wraps `Drive.near/enter/step/leave/camera` so the same button and controls work. Every player has the same eight boats (`boat0` to `boat7`), so a friend's boat just moves yours. You can ride on the roof while somebody else steers.
- New bit in the online `n`: 64 means swimming. `y` may now go down to -3.

Roads and pavements (roads/patch.py, runs after shops/smooth.py; changes walk.js and district.js only, no new files)
- The tarmac picture is laid twice, the second time at world size and turned 37 degrees, so cracks do not repeat along a road (ROAD in walk.js).
- Painted ground things live in the plain "blocks" mesh and are told apart in the shader by their exact red value (PAINT in walk.js): KERB .3111 gets a joint every 0.915 m, LINE / YLINE .6211 are worn, BLIS .4321 has crossing blisters. Keep those numbers the same in district.js and walk.js, and do not use them for anything else.
- Kerb tops have normals leaning slightly to the road. That tells the shader which way the stone runs.
- `District.slow` paints SLOW in a lane, only where the pavement is on the driver's left.
- Trees standing in paving get a soil pit; signals get blister paving; grit bins are the right size.
- Everything stays in meshes that existed before, so draw calls do not go up.
- `police.js` is the wanted system. Five stars: 1 officers on foot, 2 a police car, 3 two cars, roadblocks and guns, 4 a helicopter, 5 a marksman in it and a spotter plane. `crime(x, z, kind, who)` adds up in `p` (0 to 5.95); stars are the whole number. `life.heat` still means "wanted, above 0"; setting it to 0 from anywhere clears the stars. Also `life.stars`, `life.cool(n)` and `life.forget()`.
- Police are separate on each player's screen, and off during matches, on trains and while knocked out.
- Losing them: nobody sees you for 3 seconds, stars flash, then drop one at a time (about 11 to 16 seconds each), slower inside the blue circle on the map, slower still if you are high in the air. Sight lines use `roofs.json`, so buildings, bridges and shops hide you. Changing cars out of sight drops a star and hides you until they get close. A respray (two bays, `BAYS`), a barber, new clothes or paying the fine at a cash machine clears everything, but not while they are watching.
- Police cars are ordinary estate cars from the fleet with stripes and lamps added in two draws. They use `Jobs.way` for the route and `Drive.solve` for bumps; `law: 1` stops them knocking people over.
- The helicopter stays above every roof under and ahead of it, never above 92 m. About fifteen pistol shots drive it off for 40 seconds.
