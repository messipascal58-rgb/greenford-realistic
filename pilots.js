// The computer pilots: they chase, get on your tail, break away, climb, take turns and now and then get it wrong. Flown by whoever started the fight.
import * as THREE from 'three';
import { V3, clamp, damp, rnd, Y, FWD, RGT, S } from './flybits.js';
import { CRAFT } from './craft.js';
const D = new V3(), E = new V3(), G1 = new V3(), G2 = new V3(), O1 = new V3(), D1 = new V3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
// one row for each skill. turn: radians a second; hit: chance of one round; dmg: what it costs you; react: seconds until they see it; slip: how often they fly straight like a fool; cap: how many may go for the same person at once
export const LEVEL = [
  { hp: 135, turn: .52, hit: .75, dmg: 6, react: 1.2, slip: .5, slipT: 3, bored: 6, msl: 20, flare: .35, cap: 1, cone: .11, range: 480, speed: .9, burst: 1.1, rest: 1.4, away: .95, help: 1, big: .9 },
  { hp: 170, turn: .86, hit: .82, dmg: 7.2, react: .55, slip: .24, slipT: 1.8, bored: 9, msl: 13, flare: .65, cap: 1, cone: .15, range: 570, speed: 1, burst: 1.7, rest: .7, away: 1.12, help: .72, big: 1.1 },
  { hp: 180, turn: 1.08, hit: .74, dmg: 7.4, react: .3, slip: .1, slipT: 1.2, bored: 13, msl: 9, flare: .88, cap: 2, cone: .17, range: 620, speed: 1.04, burst: 2, rest: .45, away: 1.22, help: .5, big: 1.25 }];
const SAY = { six: ['On your six', 'Right behind you', 'Got you in my sights'], brk: ['Breaking off', 'You will not catch me', 'Whoa, close'], hit: ['I am hit', 'Losing smoke here', 'That was my good wing'], slip: ['Where did you go?', 'Sun in my eyes', 'Lost you'] };
export function freshBot(b, L) { Object.assign(b, { st: 'hunt', sT: 0, thr: 0, bore: 0, aim: 0, bur: 0, rst: rnd(.5, 1.5), side: Math.random() < .5 ? 1 : -1, up: rnd(-.3, .5), tkT: 0, tk: null, tok: 0, mt: rnd(.5, 1) * L.msl, fl: -9, fire: 0, hp: b.big || L.hp * (b.kind === 'heli' ? 2.1 : b.kind === 'star' ? 1.3 : 1), max: b.big || L.hp * (b.kind === 'heli' ? 2.1 : b.kind === 'star' ? 1.3 : 1) }); }
// everybody who can be fought over: { k, p, v, f, team, man }
function crowd(W) { const G = W.game, L = W.crowd_ ||= []; L.length = 0; if (W.on && !W.on.out) L.push({ k: G.me, p: W.on.p, v: W.on.vel, f: W.on.f, team: W.side(G.me), man: 1, soft: W.t < (W.safe || 0) }); for (const i of G.who) { if (i === G.me) continue; const a = W.online()?.peers.get(i)?.sky; if (a && !a.dead && !a.out) L.push({ k: i, p: a.p, v: a.vel, f: a.f, team: W.side(i), man: 1 }); } for (const b of W.bots.values()) if (!b.dead) L.push({ k: b.id, p: b.p, v: b.vel, f: b.f, team: b.team, bot: b }); return L; }
export function think(W, dt) { const G = W.game, C = crowd(W), men = C.filter(q => q.man), lo = W.C.y - W.lo, hi = W.C.y + W.hi, taken = new Map(); for (const b of W.bots.values()) if (!b.dead && b.tok && b.tk) taken.set(b.tk, (taken.get(b.tk) || 0) + 1);
  for (const b of W.bots.values()) { const L = LEVEL[b.lv ?? G.lv], s = S[b.kind], heli = b.kind === 'heli'; if (b.dead) { if ((b.dead -= dt) <= 0) W.botBack(b); continue; } b.fire = 0;
    if (b.route) { transport(W, b, dt); continue; }
    if (G.still) continue; if (G.cd > 0) { b.v = s.slow || 24; D.copy(b.f).setY(0).normalize(); fly(W, b, D, .5, dt, b.v); continue; }
    // whom to go for: the nearest free one, and keep at it for a while
    if ((b.tkT -= dt) < 0 || !C.some(q => q.k === b.tk)) { const was = b.tk; b.tkT = rnd(2.5, 5); let best = null, bs = 1e9; for (const q of C) { if (q.team === b.team || q.soft) continue; const n = (taken.get(q.k) || 0) - (q.k === was && b.tok ? 1 : 0), cap = q.man ? L.cap : 2, d = b.p.distanceTo(q.p) + (n >= cap ? 900 : 0) + (q.k === was ? -120 : 0) + (b.job === 'big' ? (q.bot?.big ? -900 : 0) : (q.bot?.big ? 500 : 0)); if (d < bs) bs = d, best = q; } if (b.tok && was) taken.set(was, (taken.get(was) || 1) - 1); b.tk = best?.k || null; b.tok = 0; if (best && (taken.get(best.k) || 0) < (best.man ? L.cap : 2)) { b.tok = 1; taken.set(best.k, (taken.get(best.k) || 0) + 1); } }
    const t = C.find(q => q.k === b.tk); let l = 1e9, ang = 9, close = 0; if (t) { E.copy(t.p).sub(b.p); l = E.length(); D1.copy(E).multiplyScalar(1 / l); ang = b.f.angleTo(D1); close = G1.copy(b.vel).sub(t.v).dot(D1); }
    // is somebody on my tail?
    let on = 0; for (const q of C) { if (q.team === b.team || q.bot?.big) continue; O1.copy(b.p).sub(q.p); const d = O1.length(); if (d < 620 && O1.dot(q.f) / d > .965 && O1.dot(b.f) / d > .2) { on = 1; b.from = q; } } b.thr = on ? b.thr + dt : Math.max(0, b.thr - dt * 2);
    b.sT -= dt; const go = (st, T) => { b.st = st; b.sT = T; b.side = Math.random() < .5 ? 1 : -1; b.up = rnd(-.25, .55); b.thr = 0; };
    if (b.st !== 'hunt' && b.sT <= 0) { if (b.st === 'brk' && Math.random() < L.slip) { go('slip', L.slipT * rnd(.7, 1.3)); W.radio(b, 'slip'); } else { b.st = 'hunt'; b.bore = 0; } }
    if (b.st !== 'brk' && b.thr > L.react * (b.st === 'slip' ? 2.2 : 1)) { go('brk', rnd(1.5, 3)); if (Math.random() < .5) W.radio(b, 'brk'); }
    let rate = L.turn, sp = s.go || s.max * .72; const max = s.max;
    if (b.st === 'brk') { D.copy(b.f).applyAxisAngle(Y, b.side * 1.2); D.y = b.up + Math.sin(W.t * 1.3 + b.side) * .15; rate = L.turn * 1.3; sp *= .94; }
    else if (b.st === 'slip') { D.copy(b.f).setY(.04).applyAxisAngle(Y, b.side * .09); sp *= .8; }
    else if (b.st === 'away') { D.copy(b.f).setY(b.up * .6).applyAxisAngle(Y, b.side * .12); sp *= L.away; }
    else if (!t) { D.copy(W.C).sub(b.p).setY(0).applyAxisAngle(Y, .9); }
    else if (!b.tok) { // waiting for a turn: wide circles in front of whoever is being hunted, so there is always somebody to chase
      const m = t; O1.copy(m.p).addScaledVector(G1.copy(m.f).setY(0).normalize(), 380); O1.y += 40 + b.k * 18; D.copy(O1).sub(b.p); const d = D.length(); D.normalize(); if (d < 420) D.applyAxisAngle(Y, b.side * 1.25); sp *= d > 700 ? 1.25 : 1; rate *= .95; }
    else { // get behind him, then lead the shot
      const behind = D1.dot(t.f) > .35; if (!behind && l > 260) O1.copy(t.p).addScaledVector(t.f, -Math.min(140, l * .3)).addScaledVector(t.v, Math.min(1.2, l / 700)); else O1.copy(t.p).addScaledVector(t.v, Math.min(.9, l / 800)); D.copy(O1).sub(b.p).normalize(); sp = l > 650 ? max * .9 : clamp(t.v.length() * 1.03 + (l - 230) * .12, s.slow || 14, max * .95) * (l < 400 ? L.speed : 1);
      b.bore += dt; if (b.fire0 && W.t - b.fire0 < 1) b.bore = Math.max(0, b.bore - dt * 1.5);
      // two planes that only circle each other: one of them gives up first, and it is always the computer
      if (b.bore > L.bored) { b.bore = 0; go(Math.random() < L.slip + .25 ? 'slip' : 'away', rnd(2.2, 3.4)); }
      else if (l < 95 && close > 0 || l < 170 && close > 90) { go('away', rnd(1.6, 2.8)); }
      // guns: only after a moment on target, in bursts
      const okay = ang < L.cone && l < L.range; b.aim = okay ? b.aim + dt : Math.max(0, b.aim - dt * 2); b.rst -= dt; if (b.bur > 0) { if ((b.bur -= dt) <= 0) b.rst = L.rest * rnd(.7, 1.4); } else if (okay && b.aim > L.react * .55 && b.rst < 0 && (G.lv || G.t > 14 || !t.man)) { b.bur = L.burst * rnd(.7, 1.3); if (t.man && Math.random() < .6) W.radio(b, 'six', t.k); }
      if (b.bur > 0 && ang < L.cone * 1.6 && l < L.range * 1.15) { b.fire = 1; b.fire0 = W.t; if ((b.gt = (b.gt || 0) - dt) < 0) { b.gt = 1 / 9; const c = b.c.guns.length ? b.c.guns[(b.gi = (b.gi || 0) + 1) % b.c.guns.length] : [-4, 1.5, 0]; O1.set(...c).sub(G1.set(...b.c.cg)).applyQuaternion(b.q).add(b.p); D1.copy(t.p).addScaledVector(t.v, l / 950).sub(O1).normalize(); const hit = Math.random() < L.hit * (1 - l / 1100) * (t.bot ? .8 : 1); D1.x += rnd(-1, 1) * (hit ? .002 : .016); D1.y += rnd(-1, 1) * (hit ? .002 : .016); W.fx2.shot(O1, D1, hit ? l : 760, W.place === 'space' ? 3 : 1); W.fx2.puff(O1, 1.1, .05, 5); if (hit) W.harm(t.k, t.bot ? (t.bot.big ? L.big * (G.n > 2 ? .68 : 1) : 3.2) : L.dmg, b); } } }
    // a missile now and then
    if ((b.mt -= dt) < 0 && t && b.tok && (G.lv || G.t > 22) && s.msl && l > 220 && l < 900 && ang < .25 && b.st === 'hunt') { b.mt = L.msl * rnd(.8, 1.4); O1.copy(b.p).addScaledVector(b.f, 7).addScaledVector(Y, -1); W.launch({ p: O1.clone(), d: b.f.clone(), k: t.k, by: b.id, bot: 1, n: b.name, v: b.v }); if (t.man && t.k !== G.me) W.tell2({ a: 'msl', to: t.k, p: W.pt(O1), d: W.pt(b.f, 100), bot: b.id, n: b.name }); }
    for (const o of W.miss) if (o.k === b.id && o.p.distanceTo(b.p) < 300 && !o.seen) { o.seen = 1; if (W.t - b.fl > 8 && Math.random() < L.flare) { b.fl = W.t; if (b.st !== 'brk') go('brk', 1.8); W.flares(b.p, b.f, b.vel); W.tell2({ a: 'bfl', b: b.id }); } }
    // keep near the people, off the ground, off each other, out of the rocks
    if (men.length) { let m = null, d = 1e9; for (const q of men) { const e = q.p.distanceTo(b.p); if (e < d) d = e, m = q; } if (d > 1000 && b.st !== 'hunt') { b.st = 'hunt'; b.bore = 0; } if (d > 1100) { D.copy(m.p).addScaledVector(m.v, 2).sub(b.p).normalize(); sp = max; rate = Math.max(rate, .8); } }
    if (b.p.distanceTo(W.C) > W.R) { D.copy(W.C).sub(b.p).normalize(); rate = Math.max(rate, .8); }
    D.normalize(); if (heli) D.y = clamp(D.y, -.35, .35); W.avoid(b, D); for (const q of W.bots.values()) if (q !== b && !q.dead) { O1.copy(b.p).sub(q.p); const d = O1.length(); if (d < 60 + (q.big ? 40 : 0) && d > .1) D.addScaledVector(O1, (1 - d / 100) * 1.2 / d); }
    if (b.p.y < lo + 40) D.y = Math.max(D.y, clamp((lo + 40 - b.p.y) / 60, .1, .6)); if (b.p.y > hi - 40) D.y = Math.min(D.y, -clamp((b.p.y - hi + 40) / 60, .1, .5)); D.y = clamp(D.y, -.72, .72);
    fly(W, b, D.normalize(), heli ? rate * 1.15 : rate, dt, sp); } }
// nose towards D at a given rate, wings banked into the turn
function fly(W, b, to, rate, dt, sp) { const heli = b.kind === 'heli', ang = b.f.angleTo(to), side = G2.crossVectors(b.f, to).y; b.tr = damp(b.tr || 0, Math.min(rate, ang * 2.6), 4, dt); if (ang > 1e-4) { if (ang > 3) to.addScaledVector(G2.set(-b.f.z, 0, b.f.x), .1).normalize(); G1.crossVectors(b.f, to).normalize(); b.f.applyAxisAngle(G1, Math.min(ang, b.tr * dt)).normalize(); } const bank = clamp(-side * 3.2, -1, 1) * Math.min(1, ang * 3) * (heli ? .38 : 1.22); b.roll = damp(b.roll || 0, bank, 3.2, dt); b.h = Math.atan2(b.f.z, -b.f.x); const pit = Math.asin(clamp(b.f.y, -1, 1)); b.q.setFromAxisAngle(Y, b.h).multiply(QA.setFromAxisAngle(RGT, heli ? pit * .3 - .1 : pit)).multiply(QB.setFromAxisAngle(FWD, b.roll)); b.v = damp(b.v, sp, 1.1, dt); b.vel.copy(b.f).multiplyScalar(b.v); b.p.addScaledVector(b.vel, dt); b.u.copy(Y).applyQuaternion(b.q); b.r.copy(RGT).applyQuaternion(b.q); }
// the slow one you guard: a long round over the town
function transport(W, b, dt) { b.wa = (b.wa ?? 0) + b.v / b.route * dt; const x = W.C.x + Math.cos(b.wa) * b.route, z = W.C.z + Math.sin(b.wa) * b.route; D.set(x, b.y0 + Math.sin(b.wa * 3) * 18, z).sub(b.p).normalize(); fly(W, b, D, .5, dt, S.exec.slow + 4); }
export { SAY, fly };
