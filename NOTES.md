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


# Smoothness round (27 Dec)

Warm (end of lean.js): prepares each kind of surface and nearby pictures before they are first seen, one new thing every 4 frames. Add nothing special for new models: anything in the scene is found. shops/stamp.py catches an error in animate() so the picture never freezes.

BUG HUNTER 1. bugs1/patch.py: python3 bugs1/patch.py <site folder>, applies cleanly to site_frozen. Run after police/buttons, before stamp.py.
Touches drive, police, roam, street, vehicles, walk (.js).
SERIOUS, FIXED
1 One failed/missing/stalled file (any car, roads.json, atlas, bus.json) = no traffic for the whole session. Test: bugs1/net.mjs once|gone|stall|furn.
2 Every parked car you got into held one of 38 parked places for ever and stayed a full model. 72 swaps: parked nearby 0 before, 38 after; full models 49 -> 3. Test: up/bu5.json, bu8.json.
3 First cars waited for all street furniture: 12 Mb/s, 5 cars 27 s -> 4.4 s.
4 Traffic thin or absent after a jump (Wadham 0 within 200 m for 10 s -> 8-10). Test: up/bu2.json, bugs1/six_places.jpg.
5 Failed police car download: no police cars again that session. Failed body download on getting in: car stuck without a body. Test: up/bu9.json.
6 Lost graphics: now a Reload button and the same place kept (10 min). Loss and saved place tested, not the reload itself.
SESSIONS: bugs1/monkey.js, random play.
NOT TESTED: real iPhone, real second player.


BUG HUNTER 2: phone, online, shops
Apply: python3 bugs2/patch.py SITE   (after shops/buttons.py, before shops/stamp.py; phone.css must sit beside patch.py). Applies cleanly to site_frozen.

NOT IN PATCH (police owner): police.js:120 "const H = this.hx, hv = ..." then "hv *= .3" when hidden. Throws every frame while wanted and on a train / in a shop / in the Tillermans lobby or lift. Nothing is drawn after it: frozen picture. 120 errors in 120 frames on a train at 1, 3 and 5 stars (train.mjs). Fix: "const" -> "let".

Tests: lay.mjs (17 states x 7 sizes, panels, menu), touch.mjs (real multi-touch), shops.mjs [slow|fail|hang|tex], places.mjs (moved out of 12 situations), mp.mjs (2 and 3 players), two.mjs, train.mjs. Run: SITE=site_x ./run.sh PORT file.mjs
Results: *_before / *_after, lay_final.txt. Pictures: ba_*.jpg (left before, right after), lay_b_390x780_callwant.jpg
Harness notes: "HIT gun covered by CANVAS" is intended (ammo label no longer takes touches upright). shops.mjs shop 0 "BAD" is the test placing you in the counter; two.mjs shows you can walk out.
Known, not fixed: Food shop f6 cannot be walked into (fruit display, wall at 1.4 m); its Go in button shows.


PHONE DRAWING COST (perf/)
Files: patch.py + one new module lean.js. Run on the site after shops/buttons, before stamp.py:  python3 perf/patch.py site_dir/
Edits walk.js, green.js, line.js, street.js; copies lean.js in. Everything is behind LITE; a computer is unchanged (green.js empty tree lists are hidden everywhere).

What it does
- Joins 161 plain-colour meshes of the station (static, inside, far, props, clutter, street furniture) into 56 vertex-colour chunks with distance cut-off and 3 coarser index lists. Runs once, a moment after Inside exists, so inside.js gut() has already cut the shop openings. New station meshes must be in STN.small / STN.big before that. t.lean().joined tells the result.
- Trains: one mesh per material; all doors are one mesh per material sliding by morph target (trainDoors). D['door_..'] no longer exists on phones. Coarser beyond 5 m and 34 m unless aboard.
- Shadows: lean replaces renderer.shadowMap.render on phones. Still things go in a kept map, redrawn in 4 to 14 slices when the player has moved 9 m or the scenery changed, then copied (blitFramebuffer) to the shown map; cars and people within about 27 m are drawn on top every 2nd frame. shadowMap.needsUpdate is ignored on phones. New moving things are found by themselves; new STILL groups should be added to lean.fixed in leanNow().
- Shadow lookup 9 reads (was 16). Sky light on rough things is 9 numbers worked out from the sky picture (was two sky lookups per pixel).
- Railway sleepers one instanced mesh per chunk; rails, ballast and sleepers hidden while the player is at street level; line trees have half the leaves, larger. Grass tufts in patches, cut at 46 m. Station gates hidden past 42 m. Cars go to the simplest shape at 17 m (was 24).
- Picture size: lean.pace steps .8 .9 1 1.12 1.25 1.4, on the median of 90 frames, both ways, and waits longer before retrying a size that failed.
Not done: people LOD, rooms and canal shaders, texture memory, pixel ratio on a real phone, moving shadows beyond 27 m.


MOTION: even frames, camera, vehicles, JavaScript spikes
Apply: python3 motion/patch.py <site>/  after police, shops, bugs1, bugs2 and perf patches, before shops/stamp.py. No new files. Checked on site_frozen alone and on frozen+bugs1+bugs2+perf (motion/site_all).
Build and test: motion/build.sh; motion/m.sh <site> <port> <job> <out>. Jobs: m1 evenness, prof JS time and garbage, heap CPU+heap sampling, reg regressions, land, s2 shops, fr friend path, mp5.mjs two players. compare.txt = before/after of m1 (cam: mean speed, rms %, worst % away from neighbours). The harness clock now keeps running inside a frame; runs made before that overstated map-slice spikes (before1, prof_before, prof_after1/2, heap_*).

Causes and fixes
- Time over 50 ms was thrown away: now up to 100 ms, walked through in steps of 34 ms or less. Frame time counts whole refreshes (Pace in move.js); no time lost.
- Third person camera snapped in and out at walls: spring (ease), side feelers, .2 s hold before going back out.
- Car camera moved in .35 m steps and reacted to posts and low walls: exact distance, spring, own height spring.
- Jetpack bumped to a halt on 1 m roof cells: slides, hops ledges, no .7 m snap on to roofs.
- Boat camera dropped at bridges: eased.
- Stick jumped from 0 to 12%: rescaled; steering gentler in the middle; look thumb spread over about a frame (80/s).
- Friends: sender's time stamp (state field j) and a curve. Old copies of the page still work, without the time stamp.
- Garbage: every wall test looped over ~1600 walls with destructuring. near() in move.js keeps 8 m squares.
- 460 m or more from the station, people there re-made a whole map square every frame. Fixed in npc.js, and ground plans are kept 9 s after last use.
- Map squares, wall lists, railway pieces and quay blocks are built in slices ahead of time; trees keep their numbers; labels update 10 times a second; models decode in pieces.

Left out, not proven: a lock to an even 30 fps when the phone swings between 30 and 60; 30 fps physics with interpolation; splitting the GLTF parse and big mesh arrays.


# Quicker opening (27 Dec)

- Shapes in the .json files are packed by shops/pack.py ("ops" says how; spread() in walk.js undoes it). Files without "ops" still work.
- The page asks for everything a phone needs to open at once (list in shops/first.json; make it again with load.mjs if start-up files change).
- sw.js keeps files between visits, only those asked for by fingerprint (?v=).
- Phones use one shine number per surface (SHINE in walk.js) and never load the *_r.jpg pictures.
- Trains load just after the game opens (trainsP).
- Settings > Test this phone times the picture with one thing left out at a time (speedTest in lean.js).


# Flicker fix (27 Dec)

Phone shadows (lean.js): cars and people are drawn into the shadow picture EVERY frame, also while the still shadows are being redrawn (that now happens in a spare picture, swapped in when whole). Do not go back to every second frame: at speed the light on the player and the car then flickers, which looks like shaking. Picture size (lean.pace) now steps down when more than 14% of frames are late, and stops trying for a minute if that did not help.


# The Job (27 Dec)

job/job.js (class Heist, made in extras() of walk.js as jobs.heist). Every lorry in traffic has goods (c.load). Pull over: c.halt (roam.js brakes it at the kerb), c.edge = still moving to the left lane, c.keep = traffic must not remove it. On foot behind it: spot() gives the yellow button. Goods go in the nearest car (load on the drive car), on your back (sack), or stay in the lorry you take. Sold at index.a40.yard.drop once the police have lost you. Jobs: lorry, tills, van. Friends: messages {t:'job'} on, s (every second), till, end; everyone gets the same money. The filling station shop is a room like any other (id fuel).

THE A40 (Western Avenue) - how it works
Apply: python3 a40/patch.py <site>, after streets/patch.py (tested in that order). mksite.sh makes a fresh site_t.
Rebuild the data: bash a40/all.sh (gen/mk.py makes A40 variants of the old r4 map generators; gen/a40geo.py = all lines, widths, lanes, lay-bys, fuel, yard; gen/marks40.py = paint; build40.py = road graph + index.a40 -> data40.json, which patch.py merges). roofs.json (jetpack roof heights, now x -800..660, z -1990..900) came from make.js run in the page, old area kept exactly; canopy, shop and shed added by hand.
Ground level (tarmac, verges, paint, houses, trees) = ordinary tiles, rows 3 and 4 (z 600-1000), columns -5..3, plus -4_2 and 2_2. The three old tiles -3_3, -2_3, -1_3 are replaced.
a40.js = everything with height, in 200 m pieces with 2 levels of detail, built in slices: flyover, barriers, lamps, signs (one 512 canvas), sound fences, fuel, yard, far houses beyond the map.
Flyover: tables in index.a40.geo give z of the four carriageway edges every 10 m of x; H(x) is the height (6.4 m, open between x 168 and 282, solid ramps from -28 and to 440). a40.deck(x,z,from) is asked first by ground() in walk.js; from > H-1.5 = you are on top. a40.lid stops the jetpack going up through it. a40.up(x,z,y) = on the deck. While driving on the deck `feet` is now the car's height, elsewhere still 0.
Walls: a40.near() is added to district.walls().
Limits of the world: hold() / EDGE in a40.js, used by walk, drive and jet.
Roads (roads.json): trunk 1 = Western Avenue and slip roads (E.e.trunk); L = lane lines, left first (E.Q; E.q = middle lane; car.lane); fly = over the roundabout; slip; ring; quiet = never used by passing traffic (gaps in the middle at x -770 and 632 for turning round, the yard road); go = the line really driven where it differs.
Lanes: left lane of three always leaves at the slip road, the other two go over the flyover; joining traffic gets its own lane. So nobody has to merge. roam.shift() changes lane, roam.joinable() gives way at the roundabout, roam.lorry() asks for lorries. No taxi fares or parcels start on trunk/ring roads; no walkers on them.
For the robbery: tiles.json index.a40 = lay (4; h = heading for a lorry facing the right way), fuel (door), yard (gate, drop inside the shed), spot. roam.cars with /lorry/.test(c.kind) && c.E.e.trunk; c.E.Q ? c.lane; roam.shift(c, 0) moves it left if there is room (not in the last 150 m of an edge). takeable() now works at any height.
On a phone the finest house detail is switched off while you are on the carriageway (a40.out).
Tests: t2 t2e t3 (150 s of traffic each), t5 t5b (drives), t11 (deck, jet, lorry, yard), t12 (police, map, menu), t9 (budget scan), t16 (edges, air).
Invented: Birch Wood Fuel, Lagoon Storage, Depot Road, lay-bys, gaps in the middle. The real roundabout has lights; here cars give way.


STREETS, 27 Dec. python3 patch.py <site folder>, before a40/patch.py (tried together: both apply, all squares build).
Files: src/homes.js (new, copied into the site), extra.json (merged into tiles.json), patch.py. t/ = test tools.

WHY THE WALLS WERE BLANK. Each 200 m map square has three levels: 0 closest, 1 middle, 2 far. Level 2 drew houses as plain
boxes with no windows, doors or gardens. On a phone every square starts at level 2 after a jump or drive, and is upgraded one
at a time, 2 ms a frame, after ALL far squares were in. So you stood among level 2 boxes for many seconds. Nothing missing in the map.

WHAT CHANGED
- homes.js draws levels 1 and 2 (far) with the same random numbers as houseNear in district.js (level 0). If you change a
  colour rule, bay, porch or gable in houseNear, change look()/far() too, or houses will change as you walk up.
- One canvas picture 'front' (512 px on phones, 1024 on computers) holds windows, doors, garage doors, gates; CELL lists places.
  winPic picks lights/curtains/frame. On phones Fr.win uses it at level 0 also (Bag.pic), which saves about a quarter of level 0.
- Every distance: side walls with landing window, side door, bathroom window, pipes; flats, schools, shops, garages with windows/doors.
- Order of building (District.update): bare squares under 100 m, then other near things, middle level before closest.
  5 ms slices for 4 s after a jump, 2 ms otherwise. Middle level reaches 120 m on phones (70 m at the station).
- tiles.json: house[13] = [unit, metres*10 to kerb, metres*10 to pavement, ...], house[14], [15] = side gate width*10 left/right;
  tile.tp = lamp numbers with a telegraph pole; tile.pb = marked bays [x*10, z*10, angle*1000, length*10, side].
  Made by t/extra.mjs from the game's own ground plan (copy it to gw/ and run: node extra.mjs site_base2). New squares without them work.
- Side gates are solid (plots()). t/gate.mjs: 1552 gates, none crosses a road centre line or touches a parked car.
TESTS (from gw/): bash streets/t/go.sh rebuilds site_s and counts triangles; t/jobs.py, close.py, spots.py write job files for sL.mjs.
