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


FIVE PERFORMANCE CARS AND THE STATION CAR PARK, 27 Dec. Apply: python3 cars/patch.py <site>, on site_base3 (after job/patch.py, before shops/pack.py). mksite.sh makes a fresh test site (site_c).

CARS (all invented): car_wedge Torvane V12, car_hyper Merovar Longtail, car_coupe Kestane T6, car_lux Ardenhall Grand 4x4, car_track Skerry R.
- src/five.py = the five designs; src/sk.py = the car builder with hooks (carve = real scoops and hips in the body, parts = wing, splitter, pipes for each level,
  door_axis = doors that lift). The other src files are copies of r4/vehicles/src with small additions; r4 itself is untouched. bash mk.sh [wedge hyper coupe lux track] rebuilds out/*.glb
  and out/manifest.json. bash sheet.sh wedge orange draws eight views (pics/s_wedge.jpg).
- Same file format, joints, lamps and shared pictures as the other cars; no new pictures. Scissor doors work through a tilted joint, so vehicles.js needed no change except new colours.
- info.sport in vehicles.json is copied onto the car by Drive.adopt: a (pull), max, brakes, grip (tyres: bends at speed), gear (m/s per gear, for the sound), cam [distance, height].
  Any other vehicle can have one. Without it the old figures apply.
- info.sound: v12, six, v8, v8soft, race4 = lines in drive.js enter(): [pitch, loudness, brightness, strength of the three tones, their pitch ratios]. ride.js engine() reads the last three if given.
- driver_eye has an optional fourth value: how much lower the seated person sits than the camera, so no head comes through a low roof (self.js inSeat, jobs.js).
- drive.js also: steps of at most 0.4 m in the wall test at speed; ground followed more closely above 25 m/s; running into the back of traffic leaves you at about its speed.
- online.js: speeds up to 130 m/s and longer jumps between messages are now accepted as smooth movement.

CAR PARK (tiles.json index.cars: spot, bays, rect, kiosk)
- lot.py works out the ground (cuts the grass, adds tarmac, kerbs, bay lines, drops the kerb of Oldfield Lane North) into lot.json for squares 0_0 and -1_0. patch.py merges it.
  It replaces the g, k, r and m lists of those two squares whole: if another patch changes them first, run lot.py on that newer tiles.json (path at its top).
- carpark.js = fence, lamps, kiosk, barrier, signs: 2 draws, built on first approach. near() gives its walls to district.walls().
- The cars are ordinary parked.json entries with a sixth value, the colour. Those keep their kind (no random swaps).
- A bay fills again when you are over 90 m away, nobody is looking and nothing stands in it (roam.js putAway). The new car stands 10 cm along, because a car's name for friends comes from its place.
- Menu 'Car park' comes from SPOTS in walk.js; the blue P on the small map from index.cars.

TESTS (from gw/): bash cars/go.sh t2.json XX (get in each, flat out on the A40), t3 (pictures), t4 (walls, refill, steering), t7 (drive out to the A40), t8 (budgets), t9 (traffic hits), node cars/mpc.mjs (two players).


GREENFORD AIRFIELD AND THE WORLD FROM ABOVE, 27 Dec
Apply: python3 air/patch.py <site>, after cars/patch.py, before craft and fly2 (it restarts itself with /home/claude/v/bin/python for shapely). Fresh test copy: bash air/mksite.sh (site_w). All patches of the round together plus the style check: bash air/chain.sh /tmp/x

WHERE THINGS ARE
geo.py      the layout. Everything is in runway metres: s = from the north end, t = to the west of the centre line. Move A or B and the lot follows;
            patch.py stops if a fence would cross the strip (s -20..LEN+20, |t| < 20) or any tarmac.
patch.py    cuts the airfield out of the map squares (roads, grass, trees, lamps, one sports pavilion at -344,621), adds the way in (Birkbeck Avenue, node
            split there, 'Airfield Road', quiet = no passing traffic), five parked cars, roof heights (roofs.json), index.air, and the small edits to the game.
            New ground layer 'h' in a square = mown grass at height exactly 0 (ordinary grass is .06).
airfield.js class Airfield (walk.js: field). Paint, lamps, hangars (the third is open), tower, windsock, fuel, fence, gate, walls. Two levels of detail, built in slices.
            field.inside(x,z), field.runway(x,z), field.W(s,t), field.st(x,z), field.wind (direction the sock blows).
            Lamps beside both ends: 2 red + 2 white = right slope (about 5.5 degrees), more red = too low.
sky.js      class Below (walk.js: below). below.json = compact map (164 KB), fetched when you come within 330 m of the runway or go above 25 m.
src/mk_sky.py makes below.json. OSM data in osm.json only reaches about x -3100..2700, z -2600..1500, so 62 of 85 square km (mostly the south, from about
            z 1000 on, and the corners) are INVENTED streets, parks and works. With a bigger osm.json, run it again and the invented part shrinks by itself.

BELOW: how it is drawn
Four 1024 pictures painted on the device (4.3 m a dot) on one flat ground; houses = one draw call, trees = one draw call (squares in view are copied when you move
or turn); big buildings and roads joined per 400 m (200 m where the detailed map is). In squares of the detailed map the houses come from the same tiles.json.
A square that the detailed map is showing is left out here (masked()), so nothing is drawn twice. Haze ring and fog hide the end. It owns cam.near, cam.far and scene.fog while on.
API: on (true = always, false = automatic above 25 m), update(x, y, z, dt, speed) (walk.js calls it), height(x, z), limit, load(), ready, solid (height() works), near (camera near plane or null).
district.fly (set by Below): 0 on foot; 1 = middle/far levels within 420 m; 3 = faster than 45 m/s or above 160 m: keep what is there, build nothing.
air (walk.js): speed (measured), high (above 120 m), thin (faster than 45 m/s and off the ground, or above 90 m). thin: traffic, people, small station things, shadows, trains' insides,
canal mirror rest. high: quay, A40 furniture, railway rest too. Things put on camera layer 1 are the resting ones.
line.max: while in the air the old West Ruislip scenery ends at x -670, sky.js draws that country instead.
Jetpack ceiling 150 m (was 75). It still stops at the edges of the walking map: beyond them there are no walls or pavements to land on.

TESTS (bash air/run.sh air/x.json): f3/f4 flights with budgets, f1 pictures, g1 walls, route, drive in, g2 real jetpack, d1 computer (DESK=1 ... 960x540), r1 station spots.


THE AIRCRAFT (craft.js) - how it works
Apply: python3 craft/patch.py <site>  (copies craft.js, touches nothing else). No model files or pictures: everything is built in code, 92 KB (30 KB zipped).
Names (ours): Nightjar (jet), Zipwing (stunt), Brackwing (heli), Merivale (exec).

USE
 await loadCraft('jet', { weather, lite, packed })   weather() from walk.js is needed; about 0.3-1 s of small steps, then kept. Call it early (near the airfield), import('./craft.js') only then.
 const c = makeCraft('jet', { scheme: 'blue' }); scene.add(c.root); each frame c.set({ ... }, dt); c.far(0|1|2); c.dispose()
 set() keeps old values for what you leave out. Stick, flaps, brake, burner, throttle, gun, vapour and smoke are eased here; gear, canopy, rotor, damage, missiles go in as given, so move those yourself.
 Signs: pitch + = nose up, roll + = right wing down, yaw + = nose right. Left wing = +Z. gunYaw turns about +y, gunPitch + = the barrel dips (radians). Extra: wheels = turned angle (jet and exec), c.bones = every moving part by name.
 heading as for cars: forward = local -X. root.rotation.order 'YXZ': y = heading, z = pitch (negative = nose up), x = bank (negative = right wing down).
 canopy: jet and stunt lift the canopy, heli opens the left front door, exec lets down the stairs. The right door of the heli does not open.
 pilot: false hides the pilot (and the second one in exec): needed for a camera at spec.eye. heli.guns is for gunYaw = gunPitch = 0; turn it about (-3.1, .7, 0).
 damage: soot from 0, black smoke from about .36. rotor over .85: blades give way to the blur disc.
 smoke is a 9 m plume fixed to the aircraft, vapour 7 m. A trail that stays in the air has to be made by the flying code.
 makeMissile() -> { root, set({ burn }, dt), dispose }, front -X, 2.7 m. makeChute(colour) -> { root, set(open, dt), dispose }, origin at the shoulders. Both need loadCraft(any) first (for weather). The chute is one shared shape: the first colour asked for stays.

INSIDE
 Fus = fuselage: section table along x with humps melted on. Wing = straight sections, real aerofoil, surfaces cut at the hinge. Build.grid notes a job; run() does the jobs in small steps. Because of that, read B.mir / B.b before a closure, not inside it.
 One skinned mesh for all opaque parts (each part a bone), one for glass, one for flames/smoke/blur discs. Far levels: one skinned mesh.
 Shared 512 picture: a quarter each; red/green = distance to panel lines, blue/alpha = distance to the colour areas (ART), so edges stay sharp. Colours in PAINTS. Colour, shine, metal, varnish, glow are per corner (pc, rm).
 Bones scaled to almost nothing = hidden (missiles, pilot, wheels, blades).
 Keep pow() in the effects shader away from negative numbers: that once blacked out the whole picture through the bloom.

NUMBERS (test browser, phone setting)
 triangles near/mid/far: jet 17.0k/3.4k/522, stunt 10.9k/2.0k/246, heli 9.6k/1.6k/244, exec 15.5k/2.8k/490 (a near one is drawn once more for its shadow).
 draw calls near: 4 at most on the ground with shadow; mid and far 3 or fewer with shadow and effects. set(): under .03 ms. makeCraft: under 1 ms. 12 made and thrown away: nothing left behind.
 longest single building step 4 to 18 ms on this busy 2-core machine without a GPU; aim was 6.
 Suggested levels: 0 for your own and within about 25 m, 1 to 90 m, 2 beyond.
 Not measured on a real iPhone. First makeCraft of a session compiles one shader: show it once at the airfield before flying.

TESTS: craft/mksite.sh makes site_k; craft/t/jobs.py + t/go.sh (MOB=1 = phone). cp craft.js t/craft.mjs && node t/count.mjs counts triangles. Pictures: pics/.


FLYING AND SKY FIGHTS, 27 Dec. fly.js (class Sky, `sky` in walk.js), put in by fly2/patch.py after cars, air, craft.
- sky.on = the aircraft you are in: p (middle), q (facing), f/u/r (forward, up, right), v, gnd, hp, thr, msl, lk (missile lock 0..1). S at the top = speeds, turn, guns.
- Everything is assisted: levels itself, pulls up before the ground (save), turns you round at the edge, line() = guided way in to the runway while Brake is held, open ground only otherwise (clear()).
- walk.js step(): sky.step() / sky.fall() (parachute) instead of walking; draw(): sky.camera(). Buttons: classes m-air and m-chute.
- Friends: state m 4, f = [quaternion, flags, health, kind, colours]. Messages {t:'air', a:...}: go, stop, bye, hit, msl, flr, ko, bs (computer pilots, 10 a second from whoever started), bko.
- The one who is hit decides about damage; whoever started flies the computer pilots. First to WIN (5).
- In init() of walk.js there is a local picture called sky, which hides the flying one: use skyNow() there.
- Tests: f1/f5 (flight, fight, parachute, with sound), f2 (landing, helicopter), f4 (buttons), f7 (seats), mpk.mjs (two players).


space/ : Greenford Space Centre, the rocket, Greenford Station in orbit, the Moon base (27 Dec evening)
APPLY  python3 space/patch.py <site>   last of all (after cars, air, craft, fly2; before pack and stamp). Adds 5 files, small hooks in walk.js, one word in self.js (walls with .see let the camera look through glass), roof heights, a credit line.
FILES  space.js  class Space: what you are doing (st), flight, cameras, buttons, sound, friends, going away and coming back
       site.js   the ground site (Oldfield Recreation Ground, x 33..157 z 124..253), booster, ship, tower, control room, its walls and heights
       hull.js   Geo (shape builder), hull() = the one material with its own light, glass(), flame(), Smoke
       orbit.js  Heavens (stars, sun, Earth, Moon), Station, Moon, pod, buggy, helmet. Loaded with import('./orbit.js') when you come within 75 m of the centre (or join a friend up there)
       orbitpics.js  four small pictures inside the code (40 KB), made by src/bake.py. Coasts: Natural Earth, public domain
PLACES station (6000,400,0), Moon base (6000,300,6000); the Moon you fly to is a drawn ball at BALL. y over 120 also makes walk.js rest the town (air.high).
STATES st: lift, seat, count, climb, high, fly, dock, undock, toMoon, mland, lunar, home, down, pod, buggy; null = on foot. Each has a step s_<name>. on = seated, away (area = station | moon) = off the Earth.
AWAY   enter() keeps fog, sky, light and lens and hides all of Greenford; leave() puts it back. getOut() in walk.js calls leave(), so every menu place, match, sky fight or train brings you home properly. Being knocked out up there puts you back in the station.
REST   hooks() wraps update() of life, police, jobs, job, map, below, and sound.run, so nothing else had to be patched. If one of those is made again later, wrap it again.
FRIENDS on foot: the ordinary message. In a seat: m 5, k 0 rocket 1 ship 2 pod 3 buggy, r g w = turns (half turns for g and w), v = fire.
TESTS  bash space/go.sh (builds site_sp), bash space/run.sh space/t/f.json (whole tour), t/p.json portrait, t/h.json cost, t/d2.json desktop (DESK=1), node space/mp.mjs (two players, sound on).
TO DO  seat view has no cockpit round it; friends cannot sit in the same rocket; people up there stand still.


EASY DRIVING, 27 Dec. ease.js (class Ease, drive.ease), put in by ease/patch.py after cars. Follows roads.json (roam.E), slows for bends, passes traffic and parked cars, takes the next turning the thumb points to; full thumb with no turning near = by hand; thumb right up = no speed help. Setting sEasy (gf-easy). lot = the line out of the car park. Tests e2 e3 e4 e5.



(round 4, replaces the earlier text on this) THE BATTLE (fly2/battle.js + this folder)
Apply: fly2/patch_battle.py after fly2/patch.py; it copies pilots.js, skyfx.js, starfighter.js from here into the site and adds the card, signs, buttons and css.
battle.js  class Battle (Sky extends it). fx() wraps a few Sky methods on the instance (step, model, ground, floor, edge, camera, friend, sky3, trail, out) so fly.js needs no changes for fights.
pilots.js  LEVEL = one row of numbers for each skill (tune here). think(): states hunt, brk (break), slip (mistake), away; tok = has a turn to attack. help = how strong the player's soft pull is.
skyfx.js   smoke+fire+flares one draw, tracers one, pieces one, three rings, gunLoop = gun sound made once.
starfighter.js  kind 'star' (Halcyon), Rocks. Space needs spc.arena()/arenaOff() from space/.
MATCH  start(mode dog|vs|waves|guard|team, n, level, kind, sky|space, with|vs). 'with' and 'against' still work as old names. G.pts: T0/T1 for sides, ids for vs. Whoever starts is host: pilots, score, clock. If he leaves, the next in G.order takes over (takeOver).
MESSAGES t 'air': go, inv (once a second to people not in it), join, who, bs (pilots 10/s), sc (score 1/s), bko, ko, up, hit, msl, flr, bfl, rad, end, bye.
TESTS  t/sim.mjs = whole matches in node without pictures (node sim.mjs 8 dog 0 jet sky 1,2,4), t/idle.mjs = somebody who does nothing, t/mk.py + t/r.sh = pictures, t/mpb.mjs and t/mps.mjs = two players (copy to gw/ to run).


(round 4, replaces the earlier text on this) THE AIRCRAFT (craft.js) - how it works
Apply: python3 craft/patch.py <site>  (copies craft.js, touches nothing else). No model files or pictures: everything is built in code, 92 KB (30 KB zipped).
Names (ours): Nightjar (jet), Zipwing (stunt), Brackwing (heli), Merivale (exec).

USE
 await loadCraft('jet', { weather, lite, packed })   weather() from walk.js is needed; about 0.3-1 s of small steps, then kept. Call it early (near the airfield), import('./craft.js') only then.
 const c = makeCraft('jet', { scheme: 'blue' }); scene.add(c.root); each frame c.set({ ... }, dt); c.far(0|1|2); c.dispose()
 set() keeps old values for what you leave out. Stick, flaps, brake, burner, throttle, gun, vapour and smoke are eased here; gear, canopy, rotor, damage, missiles go in as given, so move those yourself.
 Signs: pitch + = nose up, roll + = right wing down, yaw + = nose right. Left wing = +Z. gunYaw turns about +y, gunPitch + = the barrel dips (radians). Extra: wheels = turned angle (jet and exec), c.bones = every moving part by name.
 heading as for cars: forward = local -X. root.rotation.order 'YXZ': y = heading, z = pitch (negative = nose up), x = bank (negative = right wing down).
 canopy: jet and stunt lift the canopy, heli opens the left front door, exec lets down the stairs. The right door of the heli does not open.
 pilot: false hides the pilot (and the second one in exec): needed for a camera at spec.eye. heli.guns is for gunYaw = gunPitch = 0; turn it about (-3.1, .7, 0).
 damage: soot from 0, black smoke from about .36. rotor over .85: blades give way to the blur disc.
 smoke is a 9 m plume fixed to the aircraft, vapour 7 m. A trail that stays in the air has to be made by the flying code.
 makeMissile() -> { root, set({ burn }, dt), dispose }, front -X, 2.7 m. makeChute(colour) -> { root, set(open, dt), dispose }, origin at the shoulders. Both need loadCraft(any) first (for weather). The chute is one shared shape: the first colour asked for stays.

INSIDE
 Fus = fuselage: section table along x with humps melted on. Wing = straight sections, real aerofoil, surfaces cut at the hinge. Build.grid notes a job; run() does the jobs in small steps. Because of that, read B.mir / B.b before a closure, not inside it.
 One skinned mesh for all opaque parts (each part a bone), one for glass, one for flames/smoke/blur discs. Far levels: one skinned mesh.
 Shared 512 picture: a quarter each; red/green = distance to panel lines, blue/alpha = distance to the colour areas (ART), so edges stay sharp. Colours in PAINTS. Colour, shine, metal, varnish, glow are per corner (pc, rm).
 Bones scaled to almost nothing = hidden (missiles, pilot, wheels, blades).
 Keep pow() in the effects shader away from negative numbers: that once blacked out the whole picture through the bloom.

NUMBERS (test browser, phone setting)
 triangles near/mid/far: jet 17.0k/3.4k/522, stunt 10.9k/2.0k/246, heli 9.6k/1.6k/244, exec 15.5k/2.8k/490 (a near one is drawn once more for its shadow).
 draw calls near: 4 at most on the ground with shadow; mid and far 3 or fewer with shadow and effects. set(): under .03 ms. makeCraft: under 1 ms. 12 made and thrown away: nothing left behind.
 longest single building step 4 to 18 ms on this busy 2-core machine without a GPU; aim was 6.
 Suggested levels: 0 for your own and within about 25 m, 1 to 90 m, 2 beyond.
 Not measured on a real iPhone. First makeCraft of a session compiles one shader: show it once at the airfield before flying.

TESTS: craft/mksite.sh makes site_k; craft/t/jobs.py + t/go.sh (MOB=1 = phone). cp craft.js t/craft.mjs && node t/count.mjs counts triangles. Pictures: pics/.

ROUND 4: FLYING (27 Dec evening)
fly2/fly.js class Sky: how it flies, camera, sound calls, messages. craft/airfx.js: Trails, Clouds, Wind, Hum (engines). craft/airplay.js class Play: lesson, rings (COURSES), crates (DROPS), landing and low flying scores, the small plane on its circuit. fly2/patch.py copies both from ../craft and holds all buttons and CSS.
Feel: per kind in flybits S: rr/pr = how fast roll and pitch answer, grip = how soon the path follows the nose, lag/tilt = camera, trick = speed of a roll (flick the thumb twice sideways). feel() = small visible movements only (A.vq, A.hv). The camera carries its own 'up' round with the nose, so loops never snap.
Go from a stand rolls to the runway by itself (toRunway); any real thumb movement takes over. Brake held about a second leads to the runway from up to 4 km (approach, line); low and slow over open ground it lands there instead.
Seat view: instruments are one mesh (makeCraft().gauges); the camera's near plane is .3 there (below.near).
Friend rides along: Sky.enter with s.pas; sent as f[7] = 9. f[4] bits: 1 fire 2 burner 4 gear 8 wing vapour, 16-64 smoke colour.
New aircraft 'prop' (Hobnail). Pictures of five aircraft and more need a second 512 picture (picture(kind)); a sixth to eighth fit in it.
In shaders that draw see-through things: tone map the colour first, multiply by alpha after (airfx END), or everything thin turns white on the phone.
Tests: craft/t/fl.sh f1|f3|f4|f5|f8|fa [844x390|393x712] on site_4f; craft/t/mp.sh two players. window.fly(sec) runs flying and camera only, very fast; 'smooth' in f8 gives the largest change between two frames.

SECOND PASS: play.ease() = slows by itself for a tight ring; A.auto = seconds landed by the helper (costs points); walk.js: street furniture and small station materials rest while air.thin (added in fly2/patch.py). Gold times = COURSES.gold.


(round 4, replaces the earlier text on this) space/ : Greenford Space Centre, the rocket, Greenford Station in orbit, the Moon base (27 Dec evening)
APPLY  python3 space/patch.py <site>   last of all (after cars, air, craft, fly2; before pack and stamp). Adds 5 files, small hooks in walk.js, one word in self.js (walls with .see let the camera look through glass), roof heights, a credit line.
FILES  space.js  class Space: what you are doing (st), flight, cameras, buttons, sound, friends, going away and coming back
       site.js   the ground site (Oldfield Recreation Ground, x 33..157 z 124..253), booster, ship, tower, control room, its walls and heights
       hull.js   Geo (shape builder), hull() = the one material with its own light, glass(), flame(), Smoke
       orbit.js  Heavens (stars, sun, Earth, Moon), Station, Moon, pod, buggy, helmet. Loaded with import('./orbit.js') when you come within 75 m of the centre (or join a friend up there)
       orbitpics.js  four small pictures inside the code (40 KB), made by src/bake.py. Coasts: Natural Earth, public domain
PLACES station (6000,400,0), Moon base (6000,300,6000); the Moon you fly to is a drawn ball at BALL. y over 120 also makes walk.js rest the town (air.high).
STATES st: lift, seat, count, climb, high, fly, dock, undock, toMoon, mland, lunar, home, down, pod, buggy; null = on foot. Each has a step s_<name>. on = seated, away (area = station | moon) = off the Earth.
AWAY   enter() keeps fog, sky, light and lens and hides all of Greenford; leave() puts it back. getOut() in walk.js calls leave(), so every menu place, match, sky fight or train brings you home properly. Being knocked out up there puts you back in the station.
REST   hooks() wraps update() of life, police, jobs, job, map, below, and sound.run, so nothing else had to be patched. If one of those is made again later, wrap it again.
FRIENDS on foot: the ordinary message. In a seat: m 5, k 0 rocket 1 ship 2 pod 3 buggy, r g w = turns (half turns for g and w), v = fire.
TESTS  bash space/go.sh (builds site_sp), bash space/run.sh space/t/f.json (whole tour), t/p.json portrait, t/h.json cost, t/d2.json desktop (DESK=1), node space/mp.mjs (two players, sound on).

ROUND 4
FILES  play.js  class Centre extends Space (walk.js imports this one): screens, launch to watch (demo), crew, shared rocket, rings, race, rocks, suits, spacewalk, thinning.   far.js  shape of the Moon ground, cave, crater, lander, garage, gates, ramps, jump pads, asteroids and rings.
STATES new: eva (outside with the pack), float (no-gravity room). late(dt) runs after me.update: put the body there, not in step().
FRIENDS own message t 'spc', a: ride | off | in | demo | lap (online.got is wrapped). Get in while the pilot sits or in the first 3.4 s of the count. If the pilot goes, the rider flies on.
DEMO   an empty rocket goes up by itself 75 s after you come, then every 290 s, or from the prompt at the viewing place.
COST   slim(1|2) puts small parts of the town on layer 1 while you ride; rebuilt every 90 frames because more comes in late. mute() takes clouds, wind and late trees off all layers while away (others switch them on again each frame).
MOON   gravity hook in space.js (M.vy): walk.js takes 13.5 going up and 18 going down; the hook gives back all but a sixth without ever holding vy at 0.
ARENA  arena() / arenaOff(), text in READY.txt.
TESTS  space/t4/*.json with run.sh (PRE=, DESK=1), sheet.py puts pictures together, node space/mp4.mjs two players.
WEAK   landing about 195 draws (town seen from the air needs about 95 of them); nobody but you and friends wears the suit outside.
       node space/ui.mjs = the real frame loop, no forced classes: buttons before, in and after a space fight and a trip (pictures w_ui_*.jpg)

ROUND 5 (27 Dec night), replaces earlier text on these:
THE AIRCRAFT (craft.js) - how it works
Apply: python3 craft/patch.py <site>  (copies craft.js, touches nothing else). No model files or pictures: everything is built in code, 92 KB (30 KB zipped).
Names (ours): Nightjar (jet), Zipwing (stunt), Brackwing (heli), Merivale (exec).

USE
 await loadCraft('jet', { weather, lite, packed })   weather() from walk.js is needed; about 0.3-1 s of small steps, then kept. Call it early (near the airfield), import('./craft.js') only then.
 const c = makeCraft('jet', { scheme: 'blue' }); scene.add(c.root); each frame c.set({ ... }, dt); c.far(0|1|2); c.dispose()
 set() keeps old values for what you leave out. Stick, flaps, brake, burner, throttle, gun, vapour and smoke are eased here; gear, canopy, rotor, damage, missiles go in as given, so move those yourself.
 Signs: pitch + = nose up, roll + = right wing down, yaw + = nose right. Left wing = +Z. gunYaw turns about +y, gunPitch + = the barrel dips (radians). Extra: wheels = turned angle (jet and exec), c.bones = every moving part by name.
 heading as for cars: forward = local -X. root.rotation.order 'YXZ': y = heading, z = pitch (negative = nose up), x = bank (negative = right wing down).
 canopy: jet and stunt lift the canopy, heli opens the left front door, exec lets down the stairs. The right door of the heli does not open.
 pilot: false hides the pilot (and the second one in exec): needed for a camera at spec.eye. heli.guns is for gunYaw = gunPitch = 0; turn it about (-3.1, .7, 0).
 damage: soot from 0, black smoke from about .36. rotor over .85: blades give way to the blur disc.
 smoke is a 9 m plume fixed to the aircraft, vapour 7 m. A trail that stays in the air has to be made by the flying code.
 makeMissile() -> { root, set({ burn }, dt), dispose }, front -X, 2.7 m. makeChute(colour) -> { root, set(open, dt), dispose }, origin at the shoulders. Both need loadCraft(any) first (for weather). The chute is one shared shape: the first colour asked for stays.

INSIDE
 Fus = fuselage: section table along x with humps melted on. Wing = straight sections, real aerofoil, surfaces cut at the hinge. Build.grid notes a job; run() does the jobs in small steps. Because of that, read B.mir / B.b before a closure, not inside it.
 One skinned mesh for all opaque parts (each part a bone), one for glass, one for flames/smoke/blur discs. Far levels: one skinned mesh.
 Shared 512 picture: a quarter each; red/green = distance to panel lines, blue/alpha = distance to the colour areas (ART), so edges stay sharp. Colours in PAINTS. Colour, shine, metal, varnish, glow are per corner (pc, rm).
 Bones scaled to almost nothing = hidden (missiles, pilot, wheels, blades).
 Keep pow() in the effects shader away from negative numbers: that once blacked out the whole picture through the bloom.

NUMBERS (test browser, phone setting)
 triangles near/mid/far: jet 17.0k/3.4k/522, stunt 10.9k/2.0k/246, heli 9.6k/1.6k/244, exec 15.5k/2.8k/490 (a near one is drawn once more for its shadow).
 draw calls near: 4 at most on the ground with shadow; mid and far 3 or fewer with shadow and effects. set(): under .03 ms. makeCraft: under 1 ms. 12 made and thrown away: nothing left behind.
 longest single building step 4 to 18 ms on this busy 2-core machine without a GPU; aim was 6.
 Suggested levels: 0 for your own and within about 25 m, 1 to 90 m, 2 beyond.
 Not measured on a real iPhone. First makeCraft of a session compiles one shader: show it once at the airfield before flying.

TESTS: craft/mksite.sh makes site_k; craft/t/jobs.py + t/go.sh (MOB=1 = phone). cp craft.js t/craft.mjs && node t/count.mjs counts triangles. Pictures: pics/.

ROUND 4: FLYING (27 Dec evening)
fly2/fly.js class Sky: how it flies, camera, sound calls, messages. craft/airfx.js: Trails, Clouds, Wind, Hum (engines). craft/airplay.js class Play: lesson, rings (COURSES), crates (DROPS), landing and low flying scores, the small plane on its circuit. fly2/patch.py copies both from ../craft and holds all buttons and CSS.
Feel: per kind in flybits S: rr/pr = how fast roll and pitch answer, grip = how soon the path follows the nose, lag/tilt = camera, trick = speed of a roll (flick the thumb twice sideways). feel() = small visible movements only (A.vq, A.hv). The camera carries its own 'up' round with the nose, so loops never snap.
Go from a stand rolls to the runway by itself (toRunway); any real thumb movement takes over. Brake held about a second leads to the runway from up to 4 km (approach, line); low and slow over open ground it lands there instead.
Seat view: instruments are one mesh (makeCraft().gauges); the camera's near plane is .3 there (below.near).
Friend rides along: Sky.enter with s.pas; sent as f[7] = 9. f[4] bits: 1 fire 2 burner 4 gear 8 wing vapour, 16-64 smoke colour.
New aircraft 'prop' (Hobnail). Pictures of five aircraft and more need a second 512 picture (picture(kind)); a sixth to eighth fit in it.
In shaders that draw see-through things: tone map the colour first, multiply by alpha after (airfx END), or everything thin turns white on the phone.
Tests: craft/t/fl.sh f1|f3|f4|f5|f8|fa [844x390|393x712] on site_4f; craft/t/mp.sh two players. window.fly(sec) runs flying and camera only, very fast; 'smooth' in f8 gives the largest change between two frames.

SECOND PASS: play.ease() = slows by itself for a tight ring; A.auto = seconds landed by the helper (costs points); walk.js: street furniture and small station materials rest while air.thin (added in fly2/patch.py). Gold times = COURSES.gold.

ROUND 5: skin.js = stencils, wear, HUD glass. EXTRA[kind] = close-up parts (level 0 only). LAMPS = lights. New kind 'space' (Perihelion): rocket(), hand(), back() in fly2/fly.js; High (black sky, stars, Earth curve) in airfx.js.
Sea = cloud sea at 640 m, Glare, Cone + boomNow. airplay.js gate() = guided flight under the flyover, trick() = loop and roll money. Tests: craft/t/go5.sh b2 b3 b4 c1 g1 g3 k1 z2 sp1 (one browser, /tmp/heavy.lock).
fly2/battle.js was changed in two wraps in fx() (sky3, trail): no trails in space.

space/ : Greenford Space Centre, the rocket, Greenford Station in orbit, the Moon base (27 Dec evening)
APPLY  python3 space/patch.py <site>   last of all (after cars, air, craft, fly2; before pack and stamp). Adds 5 files, small hooks in walk.js, one word in self.js (walls with .see let the camera look through glass), roof heights, a credit line.
FILES  space.js  class Space: what you are doing (st), flight, cameras, buttons, sound, friends, going away and coming back
       site.js   the ground site (Oldfield Recreation Ground, x 33..157 z 124..253), booster, ship, tower, control room, its walls and heights
       hull.js   Geo (shape builder), hull() = the one material with its own light, glass(), flame(), Smoke
       orbit.js  Heavens (stars, sun, Earth, Moon), Station, Moon, pod, buggy, helmet. Loaded with import('./orbit.js') when you come within 75 m of the centre (or join a friend up there)
       orbitpics.js  four small pictures inside the code (40 KB), made by src/bake.py. Coasts: Natural Earth, public domain
PLACES station (6000,400,0), Moon base (6000,300,6000); the Moon you fly to is a drawn ball at BALL. y over 120 also makes walk.js rest the town (air.high).
STATES st: lift, seat, count, climb, high, fly, dock, undock, toMoon, mland, lunar, home, down, pod, buggy; null = on foot. Each has a step s_<name>. on = seated, away (area = station | moon) = off the Earth.
AWAY   enter() keeps fog, sky, light and lens and hides all of Greenford; leave() puts it back. getOut() in walk.js calls leave(), so every menu place, match, sky fight or train brings you home properly. Being knocked out up there puts you back in the station.
REST   hooks() wraps update() of life, police, jobs, job, map, below, and sound.run, so nothing else had to be patched. If one of those is made again later, wrap it again.
FRIENDS on foot: the ordinary message. In a seat: m 5, k 0 rocket 1 ship 2 pod 3 buggy, r g w = turns (half turns for g and w), v = fire.
TESTS  bash space/go.sh (builds site_sp), bash space/run.sh space/t/f.json (whole tour), t/p.json portrait, t/h.json cost, t/d2.json desktop (DESK=1), node space/mp.mjs (two players, sound on).

ROUND 4
FILES  play.js  class Centre extends Space (walk.js imports this one): screens, launch to watch (demo), crew, shared rocket, rings, race, rocks, suits, spacewalk, thinning.   far.js  shape of the Moon ground, cave, crater, lander, garage, gates, ramps, jump pads, asteroids and rings.
STATES new: eva (outside with the pack), float (no-gravity room). late(dt) runs after me.update: put the body there, not in step().
FRIENDS own message t 'spc', a: ride | off | in | demo | lap (online.got is wrapped). Get in while the pilot sits or in the first 3.4 s of the count. If the pilot goes, the rider flies on.
DEMO   an empty rocket goes up by itself 75 s after you come, then every 290 s, or from the prompt at the viewing place.
COST   slim(1|2) puts small parts of the town on layer 1 while you ride; rebuilt every 90 frames because more comes in late. mute() takes clouds, wind and late trees off all layers while away (others switch them on again each frame).
MOON   gravity hook in space.js (M.vy): walk.js takes 13.5 going up and 18 going down; the hook gives back all but a sixth without ever holding vy at 0.
ARENA  arena() / arenaOff(), text in READY.txt.
TESTS  space/t4/*.json with run.sh (PRE=, DESK=1), sheet.py puts pictures together, node space/mp4.mjs two players.
WEAK   landing about 195 draws (town seen from the air needs about 95 of them); nobody but you and friends wears the suit outside.
       node space/ui.mjs = the real frame loop, no forced classes: buttons before, in and after a space fight and a trip (pictures w_ui_*.jpg)

ROUND 5
FILES  pilot.js  class Pilot extends Centre: flying the rocket by hand, capsule, steered way home, landing by hand, the spaceplane (catch).
       colony.js the town in orbit: geometry, painted ground, signs, walls, trams, outside view. Built after the station, in slices (longest about 30 ms here).
       town.js   class Colony extends Pilot (walk.js imports this one): shops, jobs, carts, tram, flat, football, building fund, Moon homes, friends there.
       clash.py  space/clash.py space.js play.js pilot.js town.js lists names a later class shares with an earlier one. RUN IT after adding fields (all four are one object).
RING   everything is FLAT: x = C0.x + u (0..440, round), z = C0.z + v. hull(), glass() and water() roll it up in the shader (hull.js BEND, U.bend = middle x, ground y, radius, on). Ordinary bodies are rolled by bend(). The middle is always you, so walking, walls and driving stay flat. Walls are laid out three times so the seam does not matter; hold() moves you back by one lap.
SKY    the town turns: heavens() turns stars, Earth and Moon by where you are plus time. The Earth has its own sun (sunE).
STATES solo (pad to clouds), orb (to orbit), lost, caps (parachute), land, cart, tram. alias() lends them the old states' camera, sound and network form.
HELP   the first two flights help more (gf-solo); after that it can go wrong: strain, line, late stage, overspeed -> capsule.
SAVED  gf-colony parts built, gf-suit, gf-suits, gf-cartup, gf-solo, gf-town. Each part pays 15 every town morning (10 minutes: 7 day, 3 night).
ONLINE k 6 = cart (n 4 = on the tram, not drawn); ride messages carry e = first stage gone. Friends see each other in the town; parts built, ball and other carts are each player's own.
SIGNS  sheet cells: s_<name> is the sign, <name> the picture in the window.
TESTS  space/t5/*.json (a climb, b capsule+landing, c d n q town, e jobs, m Moon, p spaceplane), ui2.mjs real touches, trip.json + ui3.mjs the whole spaceplane trip, mp5.mjs two players.


28 Dec, replaces earlier text on cars:
FIVE PERFORMANCE CARS AND THE STATION CAR PARK, 27 Dec. Apply: python3 cars/patch.py <site>, on site_base3 (after job/patch.py, before shops/pack.py). mksite.sh makes a fresh test site (site_c).

CARS (all invented): car_wedge Torvane V12, car_hyper Merovar Longtail, car_coupe Kestane T6, car_lux Ardenhall Grand 4x4, car_track Skerry R.
- src/five.py = the five designs; src/sk.py = the car builder with hooks (carve = real scoops and hips in the body, parts = wing, splitter, pipes for each level,
  door_axis = doors that lift). The other src files are copies of r4/vehicles/src with small additions; r4 itself is untouched. bash mk.sh [wedge hyper coupe lux track] rebuilds out/*.glb
  and out/manifest.json. bash sheet.sh wedge orange draws eight views (pics/s_wedge.jpg).
- Same file format, joints, lamps and shared pictures as the other cars; no new pictures. Scissor doors work through a tilted joint, so vehicles.js needed no change except new colours.
- info.sport in vehicles.json is copied onto the car by Drive.adopt: a (pull), max, brakes, grip (tyres: bends at speed), gear (m/s per gear, for the sound), cam [distance, height].
  Any other vehicle can have one. Without it the old figures apply.
- info.sound: v12, six, v8, v8soft, race4 = lines in drive.js enter(): [pitch, loudness, brightness, strength of the three tones, their pitch ratios]. ride.js engine() reads the last three if given.
- driver_eye has an optional fourth value: how much lower the seated person sits than the camera, so no head comes through a low roof (self.js inSeat, jobs.js).
- drive.js also: steps of at most 0.4 m in the wall test at speed; ground followed more closely above 25 m/s; running into the back of traffic leaves you at about its speed.
- online.js: speeds up to 130 m/s and longer jumps between messages are now accepted as smooth movement.

CAR PARK (tiles.json index.cars: spot, bays, rect, kiosk)
- lot.py works out the ground (cuts the grass, adds tarmac, kerbs, bay lines, drops the kerb of Oldfield Lane North) into lot.json for squares 0_0 and -1_0. patch.py merges it.
  It replaces the g, k, r and m lists of those two squares whole: if another patch changes them first, run lot.py on that newer tiles.json (path at its top).
- carpark.js = fence, lamps, kiosk, barrier, signs: 2 draws, built on first approach. near() gives its walls to district.walls().
- The cars are ordinary parked.json entries with a sixth value, the colour. Those keep their kind (no random swaps).
- A bay fills again when you are over 90 m away, nobody is looking and nothing stands in it (roam.js putAway). The new car stands 10 cm along, because a car's name for friends comes from its place.
- Menu 'Car park' comes from SPOTS in walk.js; the blue P on the small map from index.cars.

TESTS (from gw/): bash cars/go.sh t2.json XX (get in each, flat out on the A40), t3 (pictures), t4 (walls, refill, steering), t7 (drive out to the A40), t8 (budgets), t9 (traffic hits), node cars/mpc.mjs (two players).

MOTORBIKES, BICYCLES AND E-SCOOTERS, 28 Dec (all invented)
- src/two.py (8 motorbikes, shared parts, out()) and src/pedal.py (4 bicycles, 3 scooters). Rebuild: cd src; python two.py [cruiser tourer super sport street adv cafe dirt road mtb bmx city dual slim fat]; then python3 ../manifest.py. Pictures: bash two.sh name kind:colour ...
  Kinds: bike_* motorbikes, pbike_* bicycles, sbike_* scooters. The names must contain "bike": roam.js looks for that.
- riding.js: bike() = one step of a ridden bike (lean, wheelie, light stoppie, hop, grass, pedals), board() renames the Drift button to Hop, Riders = people on traffic bikes.
  sport in vehicles.json: leanMax, leanK, wheel (0..1), hop (m/s up), rough / road (grass), plus the car ones. Wheelie = Go with the thumb pulled back, or W + Q. Hop = Drift button / Space.
- c.wh (front wheel up, radians), c.lift (whole bike up, so the back tyre stays on the road), c.air (hop) are drawn and sent to friends as part of y and g; c.y stays on the ground.
- vehicles.json for bikes: rider_hips, hands, feet, torso_lean_deg, stand (rider stands), crank {x, y, r, z, ratio}. Joints cranks, pedal_l, pedal_r. bike.js puts feet on the pedals from the crank angle and lifts the head.
- Sounds: sixth entry of a sound line = [beat, depth], the separate firing of big cylinders. ride.js roll() tyres and wind, pawl() freewheel, bell().
- Car park: lot.py lays the bays; carpark.js the hoops, rail, shelter (no back wall on purpose: the camera must see through) and signs. index.cars has bikes, cycles, scoots.
- roam.js: car park models are fetched only within 75 m, three at a time. bikeKind() puts a rider in traffic (one on phones, two on computers), only with models already here.
Tests (site_4c, from gw/): bash cars/go.sh u2.json XX 480x600 (all fifteen, side on), u3 (tricks), u4 (easy driving, traffic rider), u6 (grass, police, first person), u8 (scooters), t8 (budgets). node cars/chk.js file checks a job file. node cars/mpc.mjs = two players.
cap/patch.py: lean.pace() notices when a device saving battery holds the page at 30 a second, and puts the sharp picture back.

## Big map and faster easy driving (28 Dec)
- `bigmap.js` (class BigMap): click or tap `#map`, or press M, opens a full-screen map (sound is now the button only). Drag, pinch, wheel, + and -. Tap a place or a spot: Show me the way (purple line on both maps, `jobs.way`) or Go there now (named places).
- `ease.route` / `ease.toGo` are set from it: with the thumb still the car takes the turnings of the way shown and slows near the end.
- Easy driving no longer has a top speed: only bends, traffic and tight gaps slow the car. Tight bends use less grip (`.72`).

## Space looks (28 Dec)
ROUND 6 (28 Dec): LOOKS
surface.js  three shared pictures worked out in code (plate, grain, puff, 512/512/128) and three small mirrors (ground, orbit, town). About 100 ms in 164 slices, started within 170 m of the site, or on the way up. skinOn = 0 until they are there, and if anything fails: then everything looks as in round 5. NEVER call a file skin.js: craft/ has one and the site folder is flat.
            wear() in the hull shader: roughness under .62 = painted sheets, over .76 = concrete or plaster, metal over .85 and golden = foil. Off beyond 75 m, except on the rockets. uniforms craft (1 first stage, 2 ship, 3 capsule; frost; soot), skin (scale, strength), scrA/scrB (cells of the sheet that move: control room).
blaze.js    flame (cone + sheet that faces you, diamonds), Smoke (bumps, sun side and fire side, sorted), Sparks (embers, ice), lamps (all glows of a place in one draw), pool (light on the grass), yard (concrete out of doors on the game's own block material, real shadows kept).
fireP       U.fireP: where the fire is and how strong. blast() sets it, update() lets it fade. Lights rocket, tower, concrete and smoke.
orbitSun    the sun goes round once in 600 s near the station (sunT, starts at 38 when you leave the Earth): night for sunT about 150 to 260. Not in space fights, the town or on the Moon.
shops()     rooms behind shop windows are worked out in one flat pane each. woods()/lean() = leafy trees and bushes of Greenford, the nearest 11 and 9 on the phone; the rest are lumps.
Pictures    space/shots/before_*.jpg and after_*.jpg (same places, t5/look.json). Cost by part: t5/ab.json.

ROUND 7
planet.js   Earth and Moon painted once on the GPU, in tiles (land, slopes + city lights, clouds, Moon ball, Moon soil). If it fails the old balls stay. New after a lost graphics context: old ones stay.
fittings.js what is inside the hall (deck, wall bays, cafe, corridor), on the hull (bulk, BULK = solid boxes, tugs, workers) and round the Moon base (yard, lamps, stones, prints, tracks, longShade, soil).
U.room      flat mirror of the hall for the shiny floor. MSUN = low sun used only on the Moon.
seal()      play.js: inside the control room only what the window and the door let you see is drawn (layers.mask 0, given back by unseal() on the way out and in leave()).
s_buggy     slides round a boulder instead of stopping on it.
Tests       t5/v1.json v2.json (v2_ pictures), p5.json control room, fail2.json planets fail, walks.json spacewalk, walk2.json buggy against boulders. ba.py = old beside new.
