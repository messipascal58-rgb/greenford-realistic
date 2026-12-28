// Two wheels: leaning, wheelies, hops, pedalling, and the people who ride bikes in the traffic. Numbers for each bike are in vehicles.json, `sport`:
// leanMax (radians) and leanK (how quickly it tips in), wheel (how readily the front comes up, 0..1), hop (m/s upwards, on the Hop button), rough (at home on grass), road (hates grass).
import { ride, off } from './bike.js';
const { min, max, abs, sin, cos, sign, atan } = Math, clamp = (v, a, b) => max(a, min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// called when you get on anything: the hand brake button says what it does here
export function board(c) { const b = document.getElementById('bHand'); if (b) { b.dataset.was ||= b.textContent; b.textContent = c.hop ? 'Hop' : b.dataset.was; } c.wh = c.lift = c.air = c.vy = 0; }
// pedals go round only while you push them, and never faster than legs can
export function pedal(ph, info, v, push, dt) { return push && v > .25 ? (ph + min(11, v / (info.wheel_radius * info.crank.ratio)) * dt) % (Math.PI * 2) : ph; }
// one step of a bike being ridden: w = turning rate, a = push or braking in m/s2
export function bike(D, c, dt, thr, w, a) { const I = c.info, v = abs(c.v), q = clamp(atan(c.v * w / 9.8), -(c.leanMax || .8), c.leanMax || .8), S = D.sound; c.lean = damp(c.lean || 0, v < .6 ? .05 : q, c.leanK || 9, dt); c.roll = c.lean; c.gr = 0;
  // the front wheel comes up on a hard start, or for as long as you hold the thumb back with Go; hard braking lightens the back one
  const k = c.wheel || 0; let up = 0; if (k && !c.air) { if (D.pull && thr > .2 && v > 1.5) up = .78 * k; else if (thr > .9 && a > 0 && v > .5 && v < 8) up = .34 * k * (1 - v / 8) * min(1, a / 6); else if (thr < -.5 && c.v > 6 && k > .3 && abs(c.lean) < .3) up = -.15 * k; } c.wh = damp(c.wh || 0, up, up > (c.wh || 0) ? 4.6 : 6.5, dt); if (abs(c.wh) < .001) c.wh = 0;
  // hop
  if (c.hop && c.jump && !c.jumped && !(c.air > 0) && abs(c.lean) < .6) { c.vy = c.hop; c.air = .001; S?.thump?.(.12); } c.jumped = c.jump; if (c.air > 0) { c.vy -= 11.5 * dt; c.air += c.vy * dt; c.wh = damp(c.wh, clamp(c.vy * .05, -.12, .2), 6, dt); if (c.air <= 0) { c.air = 0; if (c.vy < -2) { S?.thump?.(min(.5, -c.vy / 10)); c.pv += .35; } c.vy = 0; } }
  c.lift = (c.air || 0) + (c.wh > 0 ? I.rear_axle_x * sin(c.wh) + c.R * (1 - cos(c.wh)) : abs(I.front_axle_x) * sin(-c.wh));
  // grass: knobbly tyres do not mind, racing ones slither
  if ((c.gt = (c.gt || 0) - dt) < 0) { c.gt = .25; c.soft = !c.rough && !c.hop && (D.surface?.(c.x, c.z) === 'grass'); } if (c.soft && v > 7) c.v -= sign(c.v) * (c.road ? 7 : 3.5) * dt;
  if (I.crank) { const go = thr > .05 && !c.brake; c.crank = pedal(c.crank || 0, I, c.v, go, dt); if (!go && v > 1.2 && !c.brake) { c.tk = (c.tk || 0) + v * dt; const gap = max(.16, v * .045); if (c.tk > gap) { c.tk = 0; S?.pawl?.(); } } } S?.roll?.(I.sound === 'cycle' || I.sound === 'whirr' ? v * 1.5 : v * .55); }
// people on the bikes in the traffic: one on a phone, two on a computer, sitting properly and leaning with the bend
export class Riders { constructor({ crowd, scene, cam, lite }) { Object.assign(this, { crowd, scene, cam, max: lite ? 1 : 2 }); this.n = 0; }
  room(L) { return this.ready && L.filter(c => c.info.type === 'bike').length < this.max; }
  start() { this.crowd.then(c => { this.C = c; this.ready = 1; }).catch(() => {}); return this; }
  turn(c, mode, lean = 0) { if (c.info.type !== 'bike') return; if (!mode) { c.gone1 = 1; c.man?.root.removeFromParent(); c.man = null; return; } if (mode === 1) { this.C?.spawn((this.n++ * 7 + 3) % 24).then(b => { if (c.gone1) return; c.man = b; b.root.traverse(q => { if (q.isMesh) q.castShadow = true; }); this.scene.add(b.root); b.play(c.info.stand ? 'idle_a' : 'sit', 0); }).catch(() => {}); return; }
    const b = c.man; if (!b) return; const p = this.cam.position, d = Math.hypot(c.x - p.x, c.z - p.z); b.root.visible = d < 130; if (!b.root.visible) return; b.setLod?.(d < 22 ? 0 : 1); off(b); b.mixer.update(.016); ride(b, c.info, c.x, c.y, c.z, c.h, lean, 0, c.steer); } }
