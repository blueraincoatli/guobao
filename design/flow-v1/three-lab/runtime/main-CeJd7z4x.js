import { $ as e, A as t, At as n, B as r, Ct as i, D as a, Dt as o, Et as s, Ft as c, G as l, I as u, J as d, K as f, L as p, Lt as m, M as h, Mt as g, N as _, Nt as v, O as y, Pt as b, Q as x, R as S, Rt as C, S as w, St as T, T as E, Tt as D, U as ee, V as te, W as ne, X as O, Y as k, Z as A, _ as j, _t as re, a as ie, at as ae, bt as oe, c as se, ct as M, dt as ce, et as N, f as le, ft as ue, g as de, h as fe, ht as pe, i as me, it as he, j as ge, jt as _e, k as ve, kt as ye, l as be, lt as xe, m as P, mt as Se, n as Ce, nt as we, o as Te, ot as Ee, p as De, pt as Oe, r as ke, rt as Ae, s as je, st as Me, t as Ne, ut as Pe, v as Fe, vt as Ie, w as F, wt as Le, x as I, xt as L, y as Re, z as ze, zt as Be } from "./BufferGeometryUtils-CPF_tl-3.js";
import { C as Ve, S as He, a as Ue, b as We, c as Ge, d as Ke, f as qe, g as Je, h as Ye, i as Xe, m as Ze, n as Qe, p as $e, t as et, u as tt, v as nt, w as rt, x as it, y as at } from "./opening-hQVJx1ai.js";
var ot = {
	jabA: [
		.08,
		.48,
		.037
	],
	jabB: [
		.64,
		.48,
		.037
	],
	hookA: [
		1.2,
		.48,
		.037
	],
	hookB: [
		1.76,
		.48,
		.037
	],
	crushA: [
		2.32,
		.73,
		.037
	],
	crushB: [
		3.13,
		.73,
		.037
	],
	kick: [
		3.94,
		.48,
		.037
	],
	drop: [
		4.5,
		.73,
		.037
	],
	hongling: [
		5.31,
		.48,
		.185
	],
	linghao: [
		5.87,
		.48,
		.185
	],
	armor: [
		6.43,
		.62,
		.034
	],
	swingA: [
		7.13,
		.5,
		.235
	],
	swingB: [
		7.71,
		.5,
		.235
	],
	swingC: [
		8.29,
		.5,
		.235
	],
	linjin0: [
		8.87,
		.58,
		0
	],
	linjin1: [
		9.53,
		.58,
		0
	],
	linjin2: [
		10.19,
		.58,
		0
	],
	linjin3: [
		10.85,
		.58,
		0
	],
	baici0: [
		11.51,
		.58,
		0
	],
	baici1: [
		12.17,
		.58,
		0
	],
	baici2: [
		12.83,
		.58,
		0
	],
	baici3: [
		13.49,
		.58,
		0
	],
	youzhun0: [
		14.15,
		.58,
		0
	],
	youzhun1: [
		14.81,
		.58,
		0
	],
	youzhun2: [
		15.47,
		.58,
		0
	],
	lishan0: [
		16.13,
		.58,
		0
	],
	lishan1: [
		16.79,
		.58,
		0
	],
	lishan2: [
		17.45,
		.58,
		0
	],
	arena: [
		.08,
		22,
		0
	],
	roar: [
		22.16,
		3.75,
		0
	],
	rally: [
		25.99,
		2.25,
		0
	],
	cheer: [
		28.32,
		4.35,
		0
	]
}, st = /* @__PURE__ */ new Map(), ct = /* @__PURE__ */ new Set(), lt = /* @__PURE__ */ new Map(), ut = /* @__PURE__ */ new Set(), dt = window.GuobaoSound, ft = !1, pt = null, mt = 0, ht, gt, _t, R;
function vt(e) {
	let t = e.context, n = (e) => {
		let n = t.createGain();
		return n.connect(e), n;
	}, r = n(e), i = n(e), a = n(e), o = n(r);
	return r.gain.value = i.gain.value = 0, {
		audio: t,
		score: r,
		crowd: i,
		cheers: a,
		duck: o,
		master: e
	};
}
function yt() {
	return !R && dt.master && (R = vt(dt.master)), R;
}
function bt(e) {
	let t = yt();
	!t || ct.has(e) || st.has(e) || performance.now() < (lt.get(e) ?? 0) || (ct.add(e), fetch("three-lab/assets/audio/" + e + ".mp3?v=1", { signal: AbortSignal.timeout(16e3) }).then((t) => {
		if (!t.ok) throw Error(e);
		return t.arrayBuffer();
	}).then((e) => t.audio.decodeAudioData(e)).then((t) => {
		st.set(e, t), Tt();
	}).catch(() => lt.set(e, performance.now() + 2e4)).finally(() => ct.delete(e)));
}
function xt(e) {
	e && (e.stop(), e.disconnect());
}
function St(e, t, n) {
	let r = st.get(e);
	if (!r) return;
	let i = t.context.createBufferSource();
	return i.buffer = r, i.loop = !0, i.loopStart = n?.[0] ?? 0, i.loopEnd = n ? n[0] + n[1] : r.duration, i.connect(t), i.start(0, i.loopStart), i;
}
function Ct(e, t) {
	e.gain.setTargetAtTime(t, e.context.currentTime, .075);
}
function wt() {
	R && (Ct(R.cheers, pt === "outro" ? 0 : 1), pt === "outro" ? (Ct(R.score, ft ? .145 : 0), Ct(R.crowd, ft ? .07 : 0)) : (Ct(R.score, pt === "scores" ? .074 : pt === "defeat" ? .046 : pt === "victory" ? .105 : .145), Ct(R.crowd, pt ? .049 : .07)));
}
function Tt() {
	if (document.hidden || !dt.volume || !ft && !pt) {
		xt(ht), xt(gt), xt(_t), ht = gt = _t = void 0, Ot();
		return;
	}
	let e = yt();
	e && (bt("ring"), dt.enabled.music ? (bt("overload"), ht ??= St("overload", e.duck)) : (xt(ht), ht = void 0), dt.enabled.crowd ? (bt("crowd"), gt ??= St("crowd", e.crowd, ot.arena)) : (xt(gt), xt(_t), gt = _t = void 0), wt());
}
function Et(e) {
	ft !== e && (ft = e, Tt());
}
function Dt(e) {
	pt !== e && (pt = e, e !== "outro" && (xt(_t), _t = void 0), Ot(), Tt());
}
function Ot() {
	for (let e of ut) xt(e);
	if (ut.clear(), !R) return;
	let e = R.audio.currentTime;
	R.duck.gain.cancelScheduledValues(e), R.duck.gain.setTargetAtTime(1, e, .065);
}
function kt(e, t, n, r, i, a = 0, o = 1) {
	let s = st.get(t);
	if (!s) return;
	let [c, l, u] = ot[n], d = e.context, f = r - u / o, p = Math.max(d.currentTime, f), m = (p - f) * o;
	if (m >= l - .003) return;
	let h = d.createBufferSource(), g = d.createGain();
	if (h.buffer = s, h.playbackRate.value = o, g.gain.value = i, h.connect(g), a && d.createStereoPanner) {
		let t = d.createStereoPanner();
		t.pan.value = a, g.connect(t).connect(e);
	} else g.connect(e);
	return h.onended = () => {
		ut.delete(h), h === _t && (_t = void 0), h.disconnect(), g.disconnect();
	}, h.start(p, c + m, l - m), t === "ring" && ut.add(h), h;
}
function At(e, t, n) {
	let r = R;
	r && dt.volume && dt.enabled.crowd && !document.hidden && (xt(_t), _t = kt(r.cheers, "crowd", e, t, n));
}
function jt(e) {
	let t = R;
	if (!t || !ht || e < t.audio.currentTime) return;
	let n = t.duck.gain;
	n.setTargetAtTime(.26, Math.max(t.audio.currentTime, e - .064), .017), n.setTargetAtTime(1, e + .105, .16);
}
function Mt(e) {
	let t = R;
	if (!t || !pt || !dt.volume || document.hidden) return;
	let n = t.audio.currentTime;
	e === "impact" ? (jt(n + .006), pt === "defeat" ? At("rally", n + .082, .136) : pt === "victory" && At("cheer", n + .068, .206)) : pt === "victory" && dt.enabled.music && Ct(t.score, .22);
}
function Nt(e, t) {
	let n = R;
	if (e < n.audio.currentTime) return;
	let r = n.audio.createOscillator(), i = n.audio.createGain();
	r.frequency.setValueAtTime(263, e), r.frequency.exponentialRampToValueAtTime(72, e + .095), r.type = "triangle", i.gain.setValueAtTime(0, e), i.gain.linearRampToValueAtTime(.41 * t, e + .002), i.gain.exponentialRampToValueAtTime(.001, e + .19), r.connect(i).connect(n.master), ut.add(r), r.onended = () => {
		ut.delete(r), r.disconnect(), i.disconnect();
	}, r.start(e), r.stop(e + .195);
}
var Pt = (e) => e === "hongling" || e === "linghao", Ft = {
	linjin: 1.02,
	baici: 1.06,
	youzhun: 1.1,
	lishan: .89,
	hongling: 1.08,
	linghao: .84
};
function It(e, t, n, r, i) {
	Ot();
	let a = yt();
	if (!a || !dt.volume || !e.events.length || document.hidden || pt) return;
	bt("ring");
	let o = e.id, s = t === 0 ? -.42 : .42, c = Ft[o] ?? 1, l = a.audio.currentTime - r / 60 / n;
	r || mt++;
	let u = (e, t, n, r, i = 1) => kt(a.master, "ring", e, t, n, r, i);
	for (let t of e.events) {
		let r = l + t.receive / 60 / n, d = l + t.when / 60 / n, f = t.i === 2, p = (mt + t.index) % 2 == 1, m = t.power;
		if (jt(r), !st.has("ring")) Nt(r, m);
		else {
			if (u(f ? "swingC" : p ? "swingB" : "swingA", d + .012, .225 * m, s, c), Pt(o)) u(o, d - .063, f ? .43 : .32, s, 1);
			else if (t.last) {
				let e = o === "linjin" || o === "baici" ? 3 : 2, n = t.i === 0 ? 0 : 1 + (mt + t.i) % e, i = t.i === 0 ? .17 : o === "lishan" ? .284 : .342;
				u(o + n, r - (t.i === 0 ? .157 : .22), i, s, p ? 1.021 : .982);
			}
			u(f ? t.target === "smash" ? "drop" : p ? "crushA" : "crushB" : t.target === "leg" ? "kick" : t.i === 1 ? p ? "hookA" : "hookB" : p ? "jabA" : "jabB", r, Math.min(.85, .76 * m), -s * .62, c * (p ? .994 : 1.012)), (Pt(i) || f && Pt(o)) && u("armor", r + .013, Pt(i) ? .294 : .185, -s, Ft[i] ?? 1), t.last && (f || e.events.length > 1) && r >= a.audio.currentTime && At(f ? "roar" : "rally", r + .092, f ? .165 : .1);
		}
	}
}
for (let e of [
	"guobao-mix",
	"guobao-volume",
	"guobao-audio-ready"
]) window.addEventListener(e, Tt);
document.addEventListener("visibilitychange", Tt), window.addEventListener("pagehide", () => {
	ft = !1, pt = null, Tt();
});
// src/wire-drag.ts
var Lt = (e, t) => Math.hypot(e.x - t.x, e.y - t.y);
function Rt(e, t) {
	let n = document.createElement("div");
	n.className = "wire-drag", n.hidden = !0, n.innerHTML = "<svg width=\"100%\" height=\"100%\" aria-hidden=\"true\"><path/></svg><button type=\"button\" class=\"wire-ghost\"></button>", document.body.append(n);
	let r = n.querySelector("path"), i = n.querySelector("button"), a = [], o = "", s = -1, c = null;
	function l() {
		if (n.hidden) return;
		let t = a.map((t) => e(t.index)), s = t[0], l = t[1], u = Math.abs(l.x - s.x), d = Math.abs(l.y - s.y), f = {
			x: s.x + (l.x - s.x) * .59,
			y: s.y + (l.y - s.y) * .42
		}, p = a.findIndex((e) => e.direction === o);
		if (c) {
			let e = c;
			p = t.findIndex((t) => Lt(e, t) < Math.min(u, d) * .51);
		}
		let m = p > 0 ? t[p] : c ? p === 0 ? s : c : f, h = Math.min(55, Lt(s, m) * .36);
		return r.setAttribute("d", "M" + s.x + " " + s.y + " Q" + (s.x + m.x) / 2 + " " + ((s.y + m.y) / 2 - h) + " " + m.x + " " + m.y), i.style.left = m.x + "px", i.style.top = m.y + "px", i.style.width = Math.max(44, Math.min(82, u * .68)) + "px", i.style.height = Math.max(48, Math.min(98, d * .68)) + "px", i.dataset.snap = String(p > 0), i.textContent = p > 0 ? (a[p].direction === "up" ? "斜上" : "斜下") + " −1" : c && p === 0 ? "不飞线" : "拖飞线", i.setAttribute("aria-label", i.textContent + "，按上下方向键选飞线，按空格恢复标准布线"), n.querySelectorAll(".wire-port").forEach((e, n) => {
			e.style.left = t[n + 1].x + "px", e.style.top = t[n + 1].y + "px", e.hidden = p === n + 1;
		}), p;
	}
	i.onpointerdown = (e) => {
		s === -1 && e.button === 0 && (e.preventDefault(), s = e.pointerId, i.setPointerCapture(s));
	}, i.onpointermove = (e) => {
		s === e.pointerId && (c = {
			x: e.clientX,
			y: e.clientY
		}, l());
	}, i.onpointerup = (e) => {
		if (s !== e.pointerId) return;
		let n = l();
		s = -1, c = null, n !== void 0 && n >= 0 ? t(a[n].direction) : l();
	}, i.onlostpointercapture = i.onpointercancel = () => {
		s = -1, c = null, l();
	}, i.onkeydown = (e) => {
		let n = e.key === "ArrowUp" ? "up" : e.key === "ArrowDown" ? "down" : e.key === " " ? "" : null;
		n !== null && (e.preventDefault(), e.stopPropagation(), a.some((e) => e.direction === n) && t(n));
	};
	function u(e, r) {
		s = -1, c = null, a = e, o = r, n.hidden = e.length < 2, n.querySelectorAll(".wire-port").forEach((e) => e.remove());
		for (let r of e.slice(1)) {
			let e = document.createElement("button");
			e.className = "wire-port", e.type = "button", e.setAttribute("aria-label", r.direction === "up" ? "斜上飞线" : "斜下飞线"), e.onclick = () => t(r.direction), n.append(e);
		}
		l();
	}
	return {
		show: u,
		layout: l
	};
}
// src/workshop-atmosphere.ts
var zt = class {
	group = new u();
	dustGeometry = new de();
	dustMaterial = new ce({
		color: "#ffd7a0",
		size: .013,
		transparent: !0,
		opacity: .11,
		depthWrite: !1,
		blending: 2
	});
	dust;
	constructor() {
		let e = [], t = 771, n = () => (t = Math.imul(t, 1664525) + 0x3c6ef35f >>> 0, t / 4294967296);
		for (let t = 0; t < 38; t++) {
			let t = .18 + n() * .68, r = n() * .6, i = n() * Math.PI * 2;
			e.push(-4 + 2 * t + Math.cos(i) * r, 6 - 6.2 * t, 1 - 1.4 * t + Math.sin(i) * r);
		}
		this.dustGeometry.setAttribute("position", new _(e, 3)), this.dust = new Pe(this.dustGeometry, this.dustMaterial), this.group.add(this.dust);
	}
	options(e, t, n) {
		this.group.visible = n && !e, this.dust.visible = n && !t;
	}
	update(e, t) {
		t || (this.dust.position.y = Math.sin(e * 12e-5) * .035);
	}
	dispose() {
		this.dustGeometry.dispose(), this.dustMaterial.dispose();
	}
}, Bt = class {
	capacity;
	points;
	geometry = new de();
	positions;
	colors;
	velocity;
	life;
	initial;
	head = 0;
	texture;
	material;
	constructor(e = 640) {
		this.capacity = e, this.positions = new Float32Array(e * 3), this.colors = new Float32Array(e * 3), this.velocity = new Float32Array(e * 3), this.life = new Float32Array(e), this.initial = new Float32Array(e);
		let t = document.createElement("canvas");
		t.width = t.height = 32;
		let n = t.getContext("2d"), r = n.createRadialGradient(16, 16, 0, 16, 16, 16);
		r.addColorStop(0, "white"), r.addColorStop(.22, "#ffffffcc"), r.addColorStop(1, "#ffffff00"), n.fillStyle = r, n.fillRect(0, 0, 32, 32), this.texture = new Fe(t), this.geometry.setAttribute("position", new fe(this.positions, 3)), this.geometry.setAttribute("color", new fe(this.colors, 3)), this.material = new ce({
			size: .115,
			map: this.texture,
			transparent: !0,
			opacity: .9,
			vertexColors: !0,
			blending: 2,
			depthWrite: !1
		}), this.points = new Pe(this.geometry, this.material), this.points.frustumCulled = !1;
	}
	emit(e, t, n, r, i = !1) {
		let a = r >>> 0, o = () => (a = Math.imul(a, 1664525) + 0x3c6ef35f >>> 0, a / 4294967296);
		for (let r = 0; r < n; r++) {
			let n = this.head++ % this.capacity, r = o() * Math.PI * 2, a = (i ? .35 : 1.3) * (.25 + o());
			this.positions.set([
				e.x,
				e.y + .15,
				e.z
			], n * 3), this.velocity.set([
				Math.cos(r) * a,
				(i ? .5 : 1.8) + o(),
				Math.sin(r) * a
			], n * 3), this.life[n] = this.initial[n] = .35 + o() * .75, this.colors.set([
				t.r,
				t.g,
				t.b
			], n * 3);
		}
	}
	update(e) {
		let t = 0;
		for (let n = 0; n < this.capacity; n++) if (this.life[n] > 0) {
			this.life[n] -= e, t++;
			for (let t = 0; t < 3; t++) this.positions[n * 3 + t] += this.velocity[n * 3 + t] * e;
			this.velocity[n * 3 + 1] -= e * 2.1;
			let r = Math.max(0, this.life[n] / this.initial[n]);
			for (let t = 0; t < 3; t++) this.colors[n * 3 + t] *= r ** (e * 3);
		} else this.positions[n * 3 + 1] = -100;
		return this.geometry.attributes.position.needsUpdate = !0, this.geometry.attributes.color.needsUpdate = !0, t;
	}
	clear() {
		this.life.fill(0), this.update(0);
	}
	dispose() {
		this.geometry.dispose(), this.material.dispose(), this.texture.dispose();
	}
}, Vt = (e, t = .15) => new C((e % 5 - 2) * 1.82, t, (Math.floor(e / 5) - 1) * 2.28), Ht = "\n  varying vec2 panel;\n  void main() {\n    panel = uv * 2.0 - 1.0;\n    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n  }\n", Ut = "\n  uniform vec3 tint;\n  uniform float progress, strength, impact, inward;\n  varying vec2 panel;\n  float stroke(float distanceToLine, float width) {\n    return 1.0 - smoothstep(width, width + fwidth(distanceToLine), abs(distanceToLine));\n  }\n  void main() {\n    vec2 q = abs(panel);\n    float rim = max(max(q.x, q.y), (q.x + q.y) / 1.78);\n    float travel = 1.0 - pow(1.0 - progress, 2.0);\n    float radius = mix(0.18, 0.94, mix(travel, 1.0 - travel, inward));\n    float delta = rim - radius;\n    float wave = stroke(delta, 0.016);\n    float halo = exp(-14.0 * abs(delta));\n\n    // 光沿四角点亮，在波前消失后短暂留在卡槽边缘。\n    float corner = smoothstep(0.34, 0.72, min(q.x, q.y));\n    float latch = stroke(rim - 0.93, 0.022) * corner * smoothstep(0.10, 0.36, progress);\n    // 拆除时从中心向外撕开径向光痕，核心破坏多一圈余波。\n    float angle = atan(panel.y, panel.x + 0.00001);\n    float ray = pow(max(0.0, cos(7.0 * angle + sin(rim * 12.0) * 0.45)), 12.0);\n    float fracture = ray * smoothstep(0.13, 0.32, rim) * (1.0 - smoothstep(radius - 0.16, radius, rim));\n    float echo = stroke(rim - radius + 0.16, 0.012) * step(1.5, impact);\n    float energy = wave + halo * 0.45 + latch + impact * fracture * 0.65 + echo;\n    float envelope = smoothstep(0.0, 0.08, progress) * (1.0 - smoothstep(0.36, 1.0, progress));\n    float alpha = clamp(energy * envelope * strength, 0.0, 1.0);\n    vec3 hot = mix(tint, vec3(1.0), 0.40 * clamp(wave + echo, 0.0, 1.0));\n    gl_FragColor = vec4(hot * 1.6, alpha);\n  }\n", Wt = class {
	cards;
	createDevice;
	group = new u();
	smoke = [];
	smokeCursor = 0;
	vapor;
	pulses = [];
	plates = [];
	pulseGeometry = new M(1.82, 2.28).rotateX(-Math.PI / 2);
	pulseCursor = 0;
	plateCursor = 0;
	constructor(e, t) {
		this.cards = e, this.createDevice = t;
		let n = document.createElement("canvas");
		n.width = n.height = 64;
		let r = n.getContext("2d");
		for (let [e, t, n] of [
			[
				24,
				37,
				22
			],
			[
				40,
				34,
				21
			],
			[
				31,
				21,
				17
			],
			[
				36,
				46,
				15
			]
		]) {
			let i = r.createRadialGradient(e, t, 0, e, t, n);
			i.addColorStop(0, "rgba(219,212,199,.80)"), i.addColorStop(.5, "rgba(180,180,174,.55)"), i.addColorStop(1, "rgba(156,160,159,0)"), r.fillStyle = i, r.fillRect(0, 0, 64, 64);
		}
		this.vapor = new Fe(n), this.vapor.colorSpace = Ie;
		for (let e = 0; e < 6; e++) {
			let e = new s(new o({
				map: this.vapor,
				transparent: !0,
				depthWrite: !1
			}));
			e.visible = !1, e.renderOrder = 6, this.group.add(e), this.smoke.push({
				sprite: e,
				start: 0,
				tile: 0
			});
		}
		for (let e = 0; e < 12; e++) {
			let e = new L({
				uniforms: {
					tint: { value: new I() },
					progress: { value: 0 },
					strength: { value: 0 },
					impact: { value: 0 },
					inward: { value: 0 }
				},
				vertexShader: Ht,
				fragmentShader: Ut,
				transparent: !0,
				depthWrite: !1,
				blending: 2
			}), t = new O(this.pulseGeometry, e);
			t.visible = !1, t.renderOrder = 5, this.group.add(t), this.pulses.push({
				mesh: t,
				start: 0,
				duration: 0
			});
		}
		for (let e = 0; e < 8; e++) {
			let e = new u();
			e.visible = !1, this.group.add(e), this.plates.push({
				mesh: e,
				device: null,
				start: 0,
				side: 0,
				origin: new C()
			});
		}
	}
	pulse(e, t, n) {
		let r = this.pulses[this.pulseCursor++ % this.pulses.length], i = r.mesh.material.uniforms;
		i.tint.value.set(t), i.impact.value = n === "core" ? 2 : +(n === "remove"), i.inward.value = +(n === "power"), r.duration = n === "core" ? 880 : n === "remove" ? 680 : 560, r.start = performance.now(), r.mesh.position.copy(Vt(e, .32)), r.mesh.visible = !0;
	}
	emit(e, t, n) {
		e.before.board.forEach((r, i) => {
			let a = r.card, o = e.after.board[i].card, s = a && o && a.instance === o.instance;
			if (a && !s) {
				let e = this.plates[this.plateCursor++ % (t ? 2 : 8)];
				e.device?.dispose(), e.device = this.createDevice(r), e.mesh.add(e.device.root), e.origin.copy(Vt(i, .14)), e.mesh.position.copy(e.origin), e.mesh.rotation.set(0, 0, 0), e.mesh.scale.setScalar(1), e.mesh.visible = !0, e.start = performance.now(), e.side = a.owner === 0 ? -1 : 1;
				let o = ["grow", "deathGrow"].includes(this.cards[a.cid].eff?.type || "");
				if (this.pulse(i, o ? "#ff633c" : "#ed8254", o ? "core" : "remove"), o && n) {
					let e = this.smoke[this.smokeCursor++ % this.smoke.length];
					e.tile = i, e.start = performance.now(), e.sprite.position.copy(Vt(i, .18)), e.sprite.material.opacity = 0, e.sprite.visible = !0;
				}
			}
			if (s && a.power !== o.power) {
				let e = o.power > a.power ? "#9aefab" : "#c391ff";
				this.pulse(i, e, "power");
			}
		}), this.pulse(e.placement.ti, e.preview.placement === null || e.placement.p === 1 ? "#83d8ed" : "#ffb356", "install");
	}
	update(e, t, n, r, i) {
		let a = 0;
		for (let n of this.smoke) {
			if (!n.sprite.visible) continue;
			let o = Math.max(0, (e - n.start) / 620), s = n.sprite;
			if (o >= 1 || t || !i || r <= 0) {
				s.visible = !1;
				continue;
			}
			let c = n.tile % 2 == 0 ? 1 : -1;
			s.position.set((n.tile % 5 - 2) * 1.82 + c * .13 * o, .18 + .62 * o, (Math.floor(n.tile / 5) - 1) * 2.28), s.scale.set(.27 + .47 * o, .32 + .6 * o, 1), s.material.rotation = c * (.28 * o - .1), s.material.opacity = Math.min(o / .12, 1) * (1 - o) ** 1.4 * .82 * r, a++;
		}
		for (let i of this.pulses) {
			if (!i.mesh.visible) continue;
			let o = Math.max(0, (e - i.start) / i.duration);
			o >= 1 || t || !n || r <= 0 ? i.mesh.visible = !1 : (i.mesh.material.uniforms.progress.value = o, i.mesh.material.uniforms.strength.value = r, a++);
		}
		for (let n of this.plates) {
			if (!n.mesh.visible) continue;
			let r = (e - n.start) / 560;
			r >= 1 || t ? (n.mesh.visible = !1, n.device?.dispose(), n.device = null) : (n.mesh.position.y = .14 + Math.sin(r * Math.PI / 2) * .75, n.mesh.position.x = n.origin.x + n.side * r * .08, n.mesh.rotation.x = -r * .5, n.mesh.rotation.z = n.side * r * .1, n.device?.setOpacity((1 - r) * .8), n.mesh.scale.setScalar(1 - r * .18), a++);
		}
		return a;
	}
	smokeTiles() {
		return this.smoke.filter((e) => e.sprite.visible).map((e) => e.tile);
	}
	reset() {
		for (let e of this.smoke) e.sprite.visible = !1;
		for (let e of this.pulses) e.mesh.visible = !1;
		for (let e of this.plates) e.mesh.visible = !1, e.device?.dispose(), e.device = null;
	}
	dispose() {
		this.reset(), this.vapor.dispose(), this.smoke.forEach((e) => e.sprite.material.dispose()), this.pulseGeometry.dispose(), this.pulses.forEach((e) => e.mesh.material.dispose());
	}
}, Gt = class e {
	textures = [];
	roughness;
	normal;
	static pixels;
	constructor() {
		let t = e.pixels ??= e.generatePixels(256);
		this.roughness = this.texture(t.rough, 256), this.normal = this.texture(t.normals, 256);
	}
	static generatePixels(e) {
		let t = new Float32Array(e * e), n = new Uint8Array(e * e * 4), r = 7319, i = () => (r = Math.imul(r, 1664525) + 0x3c6ef35f >>> 0, r / 4294967296);
		for (let r = 0; r < e; r++) for (let a = 0; a < e; a++) {
			let o = r * e + a, s = i();
			t[o] = s * .35 + Math.sin(r * 1.6) * .12 + Math.sin(a * .07 + r * .2) * .03;
			let c = Math.round(184 + s * 36 + Math.sin(r * 1.6) * 5);
			n.set([
				c,
				c,
				c,
				255
			], o * 4);
		}
		let a = new Uint8Array(e * e * 4);
		for (let n = 0; n < e; n++) for (let r = 0; r < e; r++) {
			let i = t[n * e + (r + 1) % e] - t[n * e + (r + e - 1) % e], o = t[(n + 1) % e * e + r] - t[(n + e - 1) % e * e + r], s = new C(-i, -o, 1).normalize();
			a.set([
				Math.round(s.x * 127 + 128),
				Math.round(s.y * 127 + 128),
				Math.round(s.z * 127 + 128),
				255
			], (n * e + r) * 4);
		}
		return {
			rough: n,
			normals: a
		};
	}
	texture(e, t) {
		let n = new E(e, t, t, Oe);
		return n.wrapS = n.wrapT = re, n.repeat.set(5, 5), n.magFilter = l, n.minFilter = f, n.generateMipmaps = !0, n.needsUpdate = !0, this.textures.push(n), n;
	}
	make(e = "#303234", t = .83, n) {
		let r = n === void 0 && t < .65, i = new I(e);
		return r && i.lerp(new I("#8c9297"), .65), new N({
			color: i,
			metalness: n ?? (r ? .87 : .12),
			roughness: t,
			roughnessMap: this.roughness,
			normalMap: this.normal,
			normalScale: new m(.085, .085)
		});
	}
	dispose() {
		this.textures.forEach((e) => e.dispose());
	}
}, Kt = class {
	group = new u();
	coveredTiles = [
		1,
		4,
		6,
		9,
		11,
		13
	];
	geometries = [];
	materials = [];
	cover;
	glass;
	lowGlass;
	constructor(t) {
		let n = (e) => (this.materials.push(e), e), r = n(t.make("#454749", .72)), a = n(t.make("#202224", .88, .65)), o = n(new N({
			color: "#101112",
			roughness: .86,
			metalness: .12
		})), s = n(t.make("#67696b", .6)), c = {}, l = (e, t, n, r, i = 0) => {
			(c[e] ||= []).push(new k().compose(new C(t, n, r), new ue().setFromAxisAngle(new C(0, 1, 0), i), new C(1, 1, 1)));
		};
		for (let e = 0; e < 15; e++) {
			let t = (e % 5 - 2) * 1.82 - .31, n = (Math.floor(e / 5) - 1) * 2.28 - .63;
			l("substrate", t, -.335, n), l("edge", t, -.36, n);
			for (let e of [-.25, .25]) for (let r of [-.16, .16]) l("stand", t + e, -.3, n + r), l("screw", t + e, -.18, n + r);
			for (let e = 0; e < 2; e++) {
				l("processor", t - .12 + e * .22, -.295, n);
				for (let r = 0; r < 6; r++) for (let i of [-1, 1]) l("lead", t - .187 + e * .22 + r * .025, -.3, n + i * .071);
			}
			for (let e = 0; e < 6; e++) l("resistor", t - .19 + e * .075, -.292, n - .11), l("trace", t - .19 + e * .075, -.315, n + .077), l("capacitor", t - .19 + e * .075, -.276, n + .12);
			this.coveredTiles.includes(e) ? l("cover", t, -.205, n) : (l("shieldBar", t - .02, -.24, n - .19), l("shieldBar", t - .02, -.24, n + .19));
		}
		let u = (e, t, n, r = .008) => {
			let a = new i(), o = Math.min(e, n) * .15;
			return a.moveTo(-e / 2 + o, -n / 2), a.lineTo(e / 2 - o, -n / 2), a.lineTo(e / 2, -n / 2 + o), a.lineTo(e / 2, n / 2 - o), a.lineTo(e / 2 - o, n / 2), a.lineTo(-e / 2 + o, n / 2), a.lineTo(-e / 2, n / 2 - o), a.lineTo(-e / 2, -n / 2 + o), a.closePath(), new h(a, {
				depth: t,
				bevelEnabled: !0,
				bevelSegments: 3,
				steps: 1,
				bevelSize: r,
				bevelThickness: r
			}).rotateX(-Math.PI / 2).translate(0, -t / 2, 0);
		};
		this.glass = n(new e({
			color: "#6b7073",
			metalness: 0,
			roughness: .24,
			transmission: .86,
			thickness: .025,
			ior: 1.46,
			transparent: !0,
			opacity: .68,
			clearcoat: .18,
			clearcoatRoughness: .32,
			envMapIntensity: .8
		})), this.lowGlass = n(new N({
			color: "#777b7e",
			metalness: .15,
			roughness: .45,
			transparent: !0,
			opacity: .28,
			depthWrite: !1
		}));
		let d = [
			[
				"substrate",
				u(.5, .018, .32, .004),
				a
			],
			[
				"edge",
				u(.56, .024, .38),
				r
			],
			[
				"stand",
				new F(.018, .018, .18, 8),
				r
			],
			[
				"screw",
				new F(.029, .029, .012, 12),
				s
			],
			[
				"processor",
				u(.16, .045, .12, .004),
				o
			],
			[
				"lead",
				new P(.012, .012, .035),
				s
			],
			[
				"resistor",
				new P(.04, .023, .019),
				o
			],
			[
				"trace",
				new P(.009, .002, .13),
				s
			],
			[
				"capacitor",
				new F(.014, .014, .07, 10),
				r
			],
			[
				"shieldBar",
				u(.43, .024, .026, .003),
				r
			],
			[
				"cover",
				u(.56, .032, .38, .018),
				this.glass
			]
		];
		for (let [e, t, n] of d) {
			this.geometries.push(t);
			let r = c[e], i = new ze(t, n, r.length);
			r.forEach((e, t) => i.setMatrixAt(t, e)), i.instanceMatrix.needsUpdate = !0, i.receiveShadow = !0, i.castShadow = e !== "cover", this.group.add(i), e === "cover" && (this.cover = i);
		}
		this.cover = this.group.children[this.group.children.length - 1];
	}
	setLow(e) {
		this.cover.material = e ? this.lowGlass : this.glass;
	}
	audit() {
		return {
			modules: 15,
			parts: this.group.children.reduce((e, t) => e + t.count, 0),
			coveredTiles: [...this.coveredTiles],
			bareModules: 15 - this.coveredTiles.length,
			transmission: this.glass.transmission,
			lowOpacity: this.lowGlass.opacity
		};
	}
	dispose() {
		this.geometries.forEach((e) => e.dispose()), this.materials.forEach((e) => e.dispose());
	}
}, qt = class {
	group = new u();
	geometries = [];
	materials = [];
	textures = [];
	loaded = 0;
	decals = [];
	constructor(e, t, n = () => {}) {
		let r = (e) => (this.geometries.push(e), e), i = (e) => (this.materials.push(e), e), a = (e) => {
			let t = document.documentElement.hasAttribute("data-hosted") ? "compact/" + e.replace(".png", ".webp") : "three-lab/marks/" + e, r = new ye().load(t, () => {
				this.loaded++, n();
			});
			return r.colorSpace = Ie, r.anisotropy = 4, this.textures.push(r), r;
		}, o = i(new N({
			map: a("frame-print.png"),
			transparent: !0,
			depthWrite: !1,
			roughness: .94,
			metalness: .08,
			polygonOffset: !0,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2
		})), s = i(new N({
			map: a("module-print.png"),
			transparent: !0,
			depthWrite: !1,
			roughness: .83,
			metalness: .12,
			polygonOffset: !0,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2
		})), c = i(new N({
			map: a("calligraphy-print.png"),
			transparent: !0,
			depthWrite: !1,
			roughness: .98,
			metalness: 0,
			polygonOffset: !0,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2
		})), l = i(new N({
			map: a("rim-wear.png"),
			transparent: !0,
			depthWrite: !1,
			roughness: .86,
			metalness: .5,
			polygonOffset: !0,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2
		})), u = i(new N({
			map: a("port-serials.png"),
			transparent: !0,
			depthWrite: !1,
			roughness: .95,
			metalness: 0,
			polygonOffset: !0,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2
		})), d = new O(r(new P(1.02, .018, .17)), i(e.make("#303234", .82)));
		d.position.set(0, .064, -3.64), this.group.add(d);
		let f = r(new M(.96, .14).rotateX(-Math.PI / 2)), p = f.getAttribute("uv");
		for (let e = 0; e < p.count; e++) p.setXY(e, .35 + p.getX(e) * .31, .45 + p.getY(e) * .36);
		let m = new O(f, o);
		m.position.set(0, .075, -3.64), this.group.add(m);
		let h = new O(r(new M(.4, .4)), c);
		h.rotation.y = Math.PI / 2, h.position.set(5.16, -.68, 1.1), this.group.add(h);
		let g = r(new Le(t)), _ = g.getAttribute("position"), v = g.getAttribute("uv");
		for (let e = 0; e < _.count; e++) v.setXY(e, (_.getX(e) + .83) / 1.66, (_.getY(e) + 1.04) / 2.08);
		g.rotateX(-Math.PI / 2);
		let y = r(new M(.44, .28).rotateX(-Math.PI / 2));
		for (let e = 0; e < 15; e++) {
			let t = (e % 5 - 2) * 1.82, n = (Math.floor(e / 5) - 1) * 2.28, a = {
				wear: i(l.clone()),
				serial: i(u.clone()),
				base: [
					.4,
					.6,
					.8
				][e * 7 % 3]
			};
			this.decals.push(a), a.wear.opacity = a.base;
			let o = new O(g, a.wear);
			o.rotation.y = e % 2 * Math.PI, o.position.set(t, .027, n), o.receiveShadow = !0, this.group.add(o);
			let d = r(new M(.27, .105).rotateX(-Math.PI / 2)), f = d.getAttribute("uv");
			for (let t = 0; t < f.count; t++) f.setXY(t, (f.getX(t) + e % 4) / 4, (f.getY(t) + 3 - Math.floor(e / 4)) / 4);
			let p = new O(d, a.serial);
			if (p.position.set(t + .28, .028, n + .958), p.receiveShadow = !0, this.group.add(p), [
				1,
				4,
				6,
				9,
				11,
				13
			].includes(e)) {
				let r = new O(y, e === 4 || e === 11 ? c : s);
				r.position.set(t - .31, -.17, n - .63), r.receiveShadow = !0, this.group.add(r);
			}
		}
	}
	dimNeutral(e, t) {
		let n = this.decals[e];
		n.wear.opacity = n.base * (t ? .44 : 1), n.serial.opacity = t ? .5 : 1;
	}
	audit() {
		return {
			textures: this.textures.length,
			loaded: this.loaded,
			frontPanels: 0,
			styles: ["technical-microcopy", "chinese-brush"],
			wear: [
				"edge-chips",
				"directional-scratches",
				"fastener-oxidation"
			],
			portSerials: 15
		};
	}
	dispose() {
		this.geometries.forEach((e) => e.dispose()), this.materials.forEach((e) => e.dispose()), this.textures.forEach((e) => e.dispose());
	}
}, Jt = {
	width: 1.4,
	height: 1.96
}, Yt = () => ({
	cards: 0,
	ordinaryPorts: 0,
	servicePorts: 0,
	ribbonRuns: 0,
	bolts: 0,
	glassPanes: 0,
	inspectionWindows: 0,
	housingLayers: 0
}), Xt = class {
	gunmetal = new Gt();
	group = new u();
	geometries = [];
	materials = [];
	temporaryMaterials = [];
	joints = [];
	state = Yt();
	buildLow = !1;
	templates = /* @__PURE__ */ new Map();
	live = /* @__PURE__ */ new Set();
	clipPlanes = null;
	brushedFinish = this.brushedMetal();
	artGeometry = this.geometry(new M(94, 94));
	nameGeometry = this.geometry(new M(73, 17));
	scoreGeometry = this.geometry(new M(16, 16));
	constructor() {
		this.graphite.map = this.steel.map = this.machined.map = this.brushedFinish;
	}
	brushedMetal() {
		let e = document.createElement("canvas");
		e.width = 384, e.height = 192;
		let t = e.getContext("2d");
		t.fillStyle = "#dbdcda", t.fillRect(0, 0, 384, 192);
		let n = 2978, r = () => (n = Math.imul(1664525, n) + 0x3c6ef35f >>> 0, n / 4294967296);
		for (let e = 0; e < 1800; e++) {
			let n = r() * 384, i = r() * 192;
			t.strokeStyle = e % 4 ? "rgba(24,31,38,.12)" : "rgba(255,255,249,.5)", t.lineWidth = e % 17 ? .8 : 1.8, t.beginPath(), t.moveTo(n, i), t.lineTo(n + 2 + r() * 45, i + r() * .8), t.stroke();
		}
		let i = new Fe(e);
		return i.colorSpace = Ie, i.anisotropy = 4, i;
	}
	shape(e, t, n = 7) {
		let r = new i();
		return r.moveTo(-e / 2 + n, -t / 2), r.lineTo(e / 2 - n, -t / 2), r.lineTo(e / 2, -t / 2 + n), r.lineTo(e / 2, t / 2 - n), r.lineTo(e / 2 - n, t / 2), r.lineTo(-e / 2 + n, t / 2), r.lineTo(-e / 2, t / 2 - n), r.lineTo(-e / 2, -t / 2 + n), r.closePath(), r;
	}
	geometry(e) {
		return this.geometries.push(e), e;
	}
	material(e) {
		return this.materials.push(e), e;
	}
	metal = this.material(this.gunmetal.make("#343b3e", .74));
	edge = this.material(this.gunmetal.make("#596368", .67));
	black = this.material(new N({
		color: "#0d1316",
		roughness: .9,
		metalness: .25
	}));
	wire = this.material(new N({
		color: "#24292d",
		roughness: .67,
		metalness: .1
	}));
	graphite = this.material(this.gunmetal.make("#252c32", .66, .12));
	machined = this.material(this.gunmetal.make("#909ba4", .35, .91));
	steel = this.material(this.gunmetal.make("#53606a", .56, .83));
	bronze = this.material(new N({
		color: "#b57039",
		metalness: .78,
		roughness: .32
	}));
	contact = this.material(new N({
		color: "#ffd18a",
		metalness: .62,
		roughness: .28,
		emissive: "#b97025",
		emissiveIntensity: .28
	}));
	enamel = this.material(new N({
		color: "#10181d",
		metalness: .15,
		roughness: .38
	}));
	pcb = this.material(new N({
		color: "#16382c",
		roughness: .78,
		metalness: .18
	}));
	box(e, t, n, r, i, a, o, s = this.group) {
		let c = new O(this.geometry(new P(e, t, n)), o);
		return c.position.set(r, i, a), c.castShadow = !0, c.receiveShadow = !0, s.add(c), c;
	}
	plate(e, t, n, r, i, a, o, s, c = this.group) {
		let l = this.shape(e, t, Math.min(9, e * .07, t * .17));
		if (s) {
			let e = new ae(this.shape(s.w, s.h, 5).getPoints().reverse().map((e) => e.add(new m(s.x || 0, s.y || 0))));
			l.holes.push(e);
		}
		let u = this.geometry(new h(l, {
			depth: n,
			bevelEnabled: !0,
			bevelSize: 1.1,
			bevelThickness: .7,
			bevelSegments: 2,
			steps: 1
		})), d = new O(u, o);
		return d.position.set(r, i, a), d.castShadow = !0, d.receiveShadow = !0, c.add(d), d;
	}
	bolt(e, t, n, r = this.group, i = 1.5) {
		let a = new O(this.geometry(new F(i, i, 1.2, 8).rotateX(Math.PI / 2)), this.edge);
		a.position.set(e, t, n), r.add(a), this.box(i * 1.15, .55, .2, e, t, n + .7, this.black, r), this.state.bolts++;
	}
	cable(e, t, n, r = this.group) {
		let i = new Re(e.map(([e, t, n]) => new C(e, t, n))), a = new O(this.geometry(new g(i, 14, t, 5, !1)), n);
		a.castShadow = !0, r.add(a);
	}
	displayGlass(t, n, r) {
		let i = this.buildLow, a = new e({
			color: "#dfece7",
			metalness: 0,
			roughness: .035,
			transmission: i ? 0 : .98,
			thickness: 1.25,
			ior: 1.46,
			transparent: !0,
			opacity: i ? .035 : .1,
			clearcoat: .8,
			clearcoatRoughness: .045,
			envMapIntensity: .55,
			depthWrite: !1
		});
		this.temporaryMaterials.push(a);
		let o = this.geometry(new h(this.shape(t, t, 1.2), {
			depth: 1.2,
			bevelEnabled: !0,
			bevelSize: .7,
			bevelThickness: .4,
			bevelSegments: 3,
			steps: 1
		})), s = new O(o, a);
		s.position.set(0, n, 2), r.add(s);
		let c = new L({
			transparent: !0,
			depthWrite: !1,
			toneMapped: !1,
			vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
			fragmentShader: "varying vec2 vUv;void main(){float d=min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y));float edge=pow(1.0-smoothstep(0.0,0.025,d),1.7);float glare=0.12+0.7*exp(-pow(vUv.y-0.8,2.0)/0.04)*(1.0-vUv.x)+0.6*exp(-pow(vUv.y-0.14,2.0)/0.025)*vUv.x;vec3 dispersion=mix(vec3(0.68,0.91,0.90),vec3(0.97,0.90,0.70),vUv.x);gl_FragColor=vec4(dispersion,edge*glare*0.58);}"
		});
		this.temporaryMaterials.push(c);
		let l = new O(this.geometry(new M(t + 1.2, t + 1.2)), c);
		return l.position.set(0, n, 4.2), r.add(l), this.state.glassPanes++, s;
	}
	turned(e, t, n, i, a, o, s = 32) {
		let c = new r(e.map(([e, t]) => new m(e, t)), s), l = new O(this.geometry(c.rotateX(Math.PI / 2)), a);
		l.position.set(t, n, i), l.castShadow = l.receiveShadow = !0, o.add(l);
	}
	stamping(e, t, n, r, a, o = .7) {
		let s = new i(e.map(([e, t]) => new m(e, t))), c = new h(s, {
			depth: n,
			steps: 1,
			bevelEnabled: !0,
			bevelSize: o,
			bevelThickness: o,
			bevelSegments: 3
		}), l = c.getAttribute("uv"), u = c.getAttribute("position");
		for (let e = 0; e < l.count; e++) l.setXY(e, (u.getX(e) + 55) / 108, (u.getY(e) + 25) / 50);
		let d = new O(this.geometry(c), r);
		d.position.z = t, d.castShadow = d.receiveShadow = !0, a.add(d);
	}
	rolledLip(e, t, n, i, a, o, s) {
		let c = e / 2, l = [
			[0, -c],
			[t * .62, -c],
			[t, -c + 1.6],
			[t, c - 1.6],
			[t * .62, c],
			[0, c]
		], u = new r(l.map(([e, t]) => new m(e, t)), 20), d = new O(this.geometry(u.rotateZ(Math.PI / 2)), o);
		d.position.set(n, i, a), d.castShadow = d.receiveShadow = !0, s.add(d);
	}
	connectorBank(e, t) {
		if (this.stamping([
			[-52, -16],
			[-49, -21],
			[-37, -21],
			[-33, -17],
			[-33, 16],
			[-38, 21],
			[-50, 21],
			[-53, 17]
		], 3.5, 3, this.steel, t, 1.6), this.stamping([
			[-51, -15],
			[-46, -19],
			[-39, -19],
			[-35, -14],
			[-35, 14],
			[-40, 19],
			[-47, 19],
			[-51, 15]
		], 6, 1.5, this.graphite, t), e < 2 && (this.bolt(-44, 15, 8.8, t, 1.6), this.bolt(-44, -15, 8.8, t, 1.6)), !e) {
			this.plate(16, 12, 2, -44, 0, 8, this.machined, void 0, t), this.box(12, 7, 1, -44, 0, 10.8, this.black, t);
			for (let e of [
				-3.5,
				0,
				3.5
			]) this.box(1.4, 3, 1, -44 + e, -1, 11.5, this.contact, t);
			this.state.servicePorts++;
			return;
		}
		let n = e === 3 ? 6.7 : e === 2 ? 8.6 : 10.7;
		for (let r = 0; r < e; r++) {
			let i = ((e - 1) / 2 - r) * (e === 3 ? 14 : 18);
			this.turned([
				[n + .45, -.4],
				[n + .8, 2],
				[n, 4],
				[n - 1.2, 4.8],
				[n - 2.1, 4.4],
				[n - 2.4, 1.2]
			], -44, i, 8, this.machined, t, 8), this.turned([
				[n - 1.8, 1.3],
				[n - 1.7, 4.1],
				[n - 2.3, 4.5],
				[n - 3.3, 3.4],
				[n - 3.6, .4]
			], -44, i, 8, this.bronze, t), this.turned([[n - 3, .2], [0, .2]], -44, i, 8, this.black, t);
			let a = (n - 3) * .48;
			for (let [e, n] of [
				[0, a],
				[-a, -a * .7],
				[a, -a * .7]
			]) this.turned([
				[1.05, 0],
				[1.05, 1.7],
				[.8, 2.1],
				[0, 2.1]
			], -44 + e, i + n, 8.4, this.contact, t, 10);
			this.box(1.5, 1.7, 1.2, -44, i + n - 1.2, 12.6, this.black, t), this.state.ordinaryPorts++;
		}
	}
	cartridge(e, t, n, r, i, a) {
		let o = t / 100, s = new u();
		s.position.set(0, -n / 2 + o * 26, 4), s.scale.setScalar(o), r.add(s);
		for (let e of [-1, 1]) {
			let t = e * 29 * o, n = a + 3.5 * o, c = this.box(12 * o, 9 * o, 1.6, t, n, .8, this.graphite, r), l = this.box(12 * o, 9 * o, 2.8, t, n, 5, this.steel, r);
			this.box(12 * o, 2 * o, 6.4, t, a - .7 - o, 3.2, this.graphite, r), this.joints.push({
				glass: i,
				housing: s,
				front: l,
				back: c
			});
		}
		this.stamping([
			[-48, 18],
			[-42, 22],
			[-24, 22],
			[-20, 19],
			[24, 19],
			[29, 22],
			[42, 22],
			[50, 13],
			[50, -13],
			[39, -22],
			[-24, -22],
			[-31, -18],
			[-45, -18]
		], 0, 5, this.graphite, s, 1.25), this.stamping([
			[-36, 17],
			[-31, 20],
			[33, 20],
			[48, 12],
			[48, -12],
			[40, -19],
			[-23, -19],
			[-32, -13]
		], 5, 2.3, this.steel, s), this.stamping([
			[-34, 20],
			[-28, 23],
			[-17, 23],
			[-14, 20],
			[23, 20],
			[27, 23],
			[40, 23],
			[47, 16],
			[43, 15],
			[-32, 16]
		], 7, 2.5, this.machined, s), this.stamping([
			[-32, 13],
			[-29, 16],
			[41, 16],
			[46, 12],
			[46, -.5],
			[41, -4],
			[-32, -4]
		], 8, 1.2, this.enamel, s, .4), this.box(65, .8, 1, 5, -4.4, 8.5, this.machined, s), this.rolledLip(46, 1.55, 4, 17.3, 9.6, this.machined, s), this.rolledLip(13, 2.2, -24, 20, 10.2, this.steel, s), this.rolledLip(11, 2.2, 34, 20, 10.2, this.steel, s), this.connectorBank(e.card.rank, s), this.stamping([
			[43, 14],
			[48, 10],
			[48, -9],
			[44, -13],
			[43, -10]
		], 7.6, 2, this.steel, s, .65);
		for (let e = 0; e < 3; e++) this.cable([
			[
				-45,
				-10 + e * 2,
				3
			],
			[
				-51,
				-17 + e,
				3
			],
			[
				-38,
				-20 + e * 1.8,
				4
			],
			[
				-31,
				-17 + e,
				6
			],
			[
				-23,
				-10 + e * 1.6,
				8
			],
			[
				-16,
				-10 + e * 1.6,
				8
			]
		], .82, e === 2 ? this.bronze : this.wire, s), this.state.ribbonRuns++;
		this.box(4, 8, 3, -18, -9, 8, this.graphite, s), this.stamping([
			[-15, -7],
			[-10, -6],
			[18, -6],
			[14, -17],
			[-17, -17]
		], 7.6, .8, this.black, s, .25), this.box(28, 6, .6, 0, -11, 8.8, this.pcb, s), this.rolledLip(36, 1.7, -.5, -17, 8.9, this.steel, s);
		for (let e = 0; e < 5; e++) {
			let t = this.box(2.4, 8, 2.6, -10 + e * 4.6, -11.5, 9.8, this.steel, s);
			t.rotation.z = -.34;
		}
		this.state.inspectionWindows++, this.turned([
			[11, 0],
			[11.5, 2],
			[10.7, 3.5],
			[9.3, 4],
			[8.7, 3.4],
			[8.7, 1.6]
		], 34, -11, 7.6, this.machined, s), this.turned([
			[9.3, 2],
			[9.2, 3.5],
			[8.6, 3.7],
			[8, 3.1],
			[8, 1.8]
		], 34, -11, 7.6, this.bronze, s), this.turned([
			[8.5, 2.4],
			[6, 2.95],
			[0, 3.1]
		], 34, -11, 7.6, this.enamel, s), this.bolt(-28, -13, 9.4, s, 1.75), this.bolt(43, 18, 10, s, 1.25), this.state.housingLayers += 4;
	}
	art(e) {
		let t = document.createElement("canvas");
		t.width = t.height = 400;
		let n = t.getContext("2d"), r = e.owner === 1, i = n.createLinearGradient(0, 0, 0, 400);
		i.addColorStop(0, r ? "#24566e" : "#70502d"), i.addColorStop(.55, r ? "#183b50" : "#4a331f"), i.addColorStop(1, r ? "#112633" : "#2b2118"), n.globalAlpha = e.owner === void 0 ? .45 : .4, n.fillStyle = i, n.fillRect(0, 0, 400, 400), n.globalAlpha = .95, n.drawImage(e.image, 20, 20, 360, 360), n.globalAlpha = 1;
		let a = e.wire, o = a ? [[a === "up" ? -1 : 1, 1]] : e.card.Y, s = e.card.R;
		for (let t = 0; t < 5; t++) for (let i = 0; i < 5; i++) {
			let a = i * 80, c = t * 80, l = t - 2, u = i - 2, d = o.some((t) => t[0] === l && t[1] * (e.facing || 1) === u), f = s.some((t) => t[0] === l && t[1] * (e.facing || 1) === u);
			if (n.lineWidth = 1, n.strokeStyle = r ? "#b8eaff38" : "#ffe2b038", n.setLineDash([5, 5]), n.strokeRect(a + 1, c + 1, 78, 78), n.setLineDash([]), d || f) {
				if (n.fillStyle = d && f ? "#79c95b66" : d ? "#e8ad4055" : "#69d7e866", n.fillRect(a + 1, c + 1, 78, 78), n.strokeStyle = d && f ? "#b8ff92" : d ? "#ffce77" : "#93edf0", n.lineWidth = 3, n.strokeRect(a + 2, c + 2, 76, 76), n.save(), n.beginPath(), n.rect(a + 2, c + 2, 76, 76), n.clip(), n.lineWidth = 1.5, n.strokeStyle = d && !f ? "#ffe4a36b" : "#e5ffef9c", d) for (let e = -80; e < 160; e += 14) n.beginPath(), n.moveTo(a + e, c + 80), n.lineTo(a + e + 80, c), n.stroke();
				if (f) for (let e = 8; e < 80; e += 12) for (let t = 8; t < 80; t += 12) n.fillStyle = "#ddfff6a0", n.fillRect(a + e, c + t, 2, 2);
				n.restore();
			}
		}
		let c = n.createLinearGradient(0, 174, 0, 226);
		return c.addColorStop(0, "#d9ceb4"), c.addColorStop(.55, "#7c878a"), c.addColorStop(1, "#40484a"), n.beginPath(), n.arc(200, 200, 27, 0, Math.PI * 2), n.fillStyle = c, n.fill(), n.beginPath(), n.arc(200, 200, 22, 0, Math.PI * 2), n.fillStyle = "#1b252a", n.fill(), n.beginPath(), n.moveTo(200, 185), n.lineTo(215, 200), n.lineTo(200, 215), n.lineTo(185, 200), n.closePath(), n.fillStyle = "#fff2cc", n.fill(), t;
	}
	key(e, t) {
		return [
			e.card.id,
			e.power ?? e.card.power - +!!e.wire,
			e.wire || "",
			e.facing || 1,
			e.owner ?? 0,
			t,
			e.image.src
		].join("|");
	}
	jointAudit() {
		let e = 1e400, t = 0, n = 0, r = new ue(), i = new De(), a = new De(), o = new De();
		for (let s of this.joints) n = Math.max(n, s.glass.getWorldQuaternion(r).angleTo(s.housing.getWorldQuaternion(new ue()))), i.setFromObject(s.glass), a.setFromObject(s.front), o.setFromObject(s.back), e = Math.min(e, a.max.y - i.min.y, o.max.y - i.min.y), t = Math.max(t, Math.abs(i.min.z - o.max.z), Math.abs(a.min.z - i.max.z));
		return {
			clamps: this.joints.length,
			minEngagement: this.joints.length ? e : 0,
			maxClearance: t,
			maxAngle: n
		};
	}
	template(e, t) {
		let n = e.card.rank + ":" + t, r = this.templates.get(n);
		if (r) return r;
		this.buildLow = t, this.state = Yt(), this.joints = [];
		let i = this.geometries.length, a = new u(), o = this.displayGlass(96, 22, a);
		this.cartridge(e, 100, 140, a, o, -26), a.updateMatrixWorld(!0);
		let s = this.jointAudit(), c = /* @__PURE__ */ new Map(), l = [], d = /* @__PURE__ */ new Set(), f = 0;
		a.traverse((e) => {
			if (!(e instanceof O)) return;
			f++;
			let t = e.material;
			if (t.transparent) {
				let n = new O(e.geometry, t);
				n.applyMatrix4(e.matrixWorld), l.push(n), d.add(e.geometry);
				return;
			}
			let n = e.geometry.index ? e.geometry.toNonIndexed() : e.geometry.clone();
			n.applyMatrix4(e.matrixWorld), c.has(t) || c.set(t, []), c.get(t).push(n);
		}), a.clear();
		let p = this.geometries.splice(i);
		for (let e of p) d.has(e) ? this.geometries.push(e) : e.dispose();
		for (let [e, t] of c) {
			let n = Ne(t, !1);
			if (t.forEach((e) => e.dispose()), !n) throw Error("卡牌硬件合批失败");
			let r = new O(this.geometry(n), e);
			r.castShadow = r.receiveShadow = !0, a.add(r);
		}
		a.add(...l), this.joints = [];
		let m = {
			root: a,
			counts: {
				...this.state,
				cards: 1
			},
			joint: s,
			sourceParts: f
		};
		return this.templates.set(n, m), m;
	}
	text(e, t) {
		let n = document.createElement("canvas"), r = t ? 16 : 73, i = t ? 16 : 17;
		n.width = r * 5, n.height = i * 5;
		let a = n.getContext("2d");
		return a.scale(5, 5), a.textAlign = t ? "center" : "left", a.textBaseline = "middle", a.font = t ? e.length > 1 ? "bold 10px Arial" : "bold 16px Arial" : "14px Guobao", a.fillStyle = t ? "#ffdc98" : "#f3eee2", a.fillText(e, t ? r / 2 : 0, i / 2 + .4), n;
	}
	hash(e) {
		let t = 0x811c9dc5;
		for (let n of e.getContext("2d").getImageData(0, 0, e.width, e.height).data) t = Math.imul(t ^ n, 16777619);
		return (t >>> 0).toString(16);
	}
	create(e, t, n = !0) {
		let r = this.template(e, t), i = r.root.clone(!0), a = [], o = [], s = e.power ?? e.card.power - +!!e.wire;
		this.clipPlanes && this.setClipping(this.clipPlanes);
		let c = this.art(e), l = this.text(e.card.name, !1), u = this.text(e.card.type === "spell" ? "I/O" : String(s), !0), d = (e, t, n, r, s) => {
			let c = new Fe(e);
			c.colorSpace = Ie, c.anisotropy = 4, a.push(c);
			let l = new A({
				map: c,
				transparent: !0,
				depthWrite: !1,
				toneMapped: !1,
				clippingPlanes: this.clipPlanes
			});
			o.push(l);
			let u = new O(t, l);
			u.position.set(n, r, s), i.add(u);
		};
		d(c, this.artGeometry, 0, 22, 1.5), n && (d(l, this.nameGeometry, 6.5, -37.8, 14.3), d(u, this.scoreGeometry, 34, -55, 15.7));
		let f = {
			model: "gb-card-device-v1",
			size: [100, 140],
			cardId: e.card.id,
			owner: e.owner ?? 0,
			power: s,
			wire: e.wire || "",
			facing: e.facing || 1,
			rank: e.card.rank,
			artHash: this.hash(c),
			nameHash: this.hash(l),
			scoreHash: this.hash(u),
			sourceParts: r.sourceParts,
			batches: i.children.length,
			counts: r.counts
		}, p = /* @__PURE__ */ new Map(), m = !1, h = !1, g = {
			root: i,
			key: this.key(e, t),
			counts: r.counts,
			joint: r.joint,
			audit: f,
			setOpacity: (e) => {
				m ||= (i.traverse((e) => {
					if (!(e instanceof O)) return;
					let t = e.material.clone();
					o.push(t), p.set(t, t.opacity), t.transparent = !0, t.depthWrite = !1, e.material = t;
				}), !0);
				for (let [t, n] of p) t.opacity = n * e;
			},
			dispose: () => {
				h || (h = !0, i.removeFromParent(), i.clear(), a.forEach((e) => e.dispose()), o.forEach((e) => e.dispose()), this.live.delete(g));
			}
		};
		return this.live.add(g), g;
	}
	setClipping(e) {
		this.clipPlanes = e;
		for (let t of [...this.materials, ...this.temporaryMaterials]) t.clippingPlanes = e, t.clipShadows = !1;
	}
	audit() {
		return {
			templates: this.templates.size,
			live: this.live.size,
			templateBatches: [...this.templates.values()].map((e) => e.root.children.length)
		};
	}
	dispose() {
		for (let e of [...this.live]) e.dispose();
		this.geometries.forEach((e) => e.dispose()), this.materials.forEach((e) => e.dispose()), this.temporaryMaterials.forEach((e) => e.dispose()), this.brushedFinish.dispose(), this.gunmetal.dispose(), this.templates.clear();
	}
};
// src/chassis.ts
function Zt() {
	let e = new i();
	[
		[-4.48, -3.75],
		[4.48, -3.75],
		[4.88, -3.35],
		[4.88, -1.44],
		[5.04, -1.26],
		[5.04, -.94],
		[4.88, -.76],
		[4.88, .76],
		[5.04, .94],
		[5.04, 1.26],
		[4.88, 1.44],
		[4.88, 3.35],
		[4.48, 3.75],
		[-4.48, 3.75],
		[-4.88, 3.35],
		[-4.88, 1.44],
		[-5.04, 1.26],
		[-5.04, .94],
		[-4.88, .76],
		[-4.88, -.76],
		[-5.04, -.94],
		[-5.04, -1.26],
		[-4.88, -1.44],
		[-4.88, -3.35]
	].forEach(([t, n], r) => r ? e.lineTo(t, n) : e.moveTo(t, n)), e.closePath();
	let t = new ae();
	return [
		[-4.37, -3.46],
		[-4.57, -3.26],
		[-4.57, 3.26],
		[-4.37, 3.46],
		[4.37, 3.46],
		[4.57, 3.26],
		[4.57, -3.26],
		[4.37, -3.46]
	].forEach(([e, n], r) => r ? t.lineTo(e, n) : t.moveTo(e, n)), t.closePath(), e.holes.push(t), e;
}
var Qt = class {
	group = new u();
	geometries = [];
	materials = [];
	constructor(e) {
		let t = (e) => (this.geometries.push(e), e), n = (e) => (this.materials.push(e), e), r = n(e.make("#293544", .5, .54)), a = n(e.make("#667586", .34, .87)), o = new O(t(new h(Zt(), {
			depth: .08,
			steps: 1,
			bevelEnabled: !0,
			bevelSegments: 3,
			bevelSize: .035,
			bevelThickness: .035
		}).rotateX(-Math.PI / 2)), a);
		o.scale.set(1.006, 1, 1.006), o.position.y = -.27, o.castShadow = o.receiveShadow = !0, this.group.add(o);
		let s = new O(t(new h(Zt(), {
			depth: .035,
			steps: 1,
			bevelEnabled: !0,
			bevelSegments: 3,
			bevelSize: .023,
			bevelThickness: .015
		}).rotateX(-Math.PI / 2)), r);
		s.position.y = .015, s.castShadow = s.receiveShadow = !0, this.group.add(s);
		let c = t(new P(1, .034, .105)), l = t(new P(1, .018, .043));
		for (let [e, t, r, i] of [[
			-2.8,
			-3.59,
			1.9,
			0xff427c
		], [
			3.05,
			3.59,
			1.22,
			5367807
		]]) {
			let o = new O(c, a);
			o.scale.x = r + .12, o.position.set(e, .079, t);
			let s = new O(l, n(new A({
				color: i,
				toneMapped: !1
			})));
			s.scale.x = r, s.position.set(e, .103, t), this.group.add(o, s);
		}
		let u = (e, t, n) => {
			let r = new i(), a = Math.min(e, n) * .22;
			return r.moveTo(-e / 2 + a, -n / 2), r.lineTo(e / 2 - a, -n / 2), r.lineTo(e / 2, -n / 2 + a), r.lineTo(e / 2, n / 2 - a), r.lineTo(e / 2 - a, n / 2), r.lineTo(-e / 2 + a, n / 2), r.lineTo(-e / 2, n / 2 - a), r.lineTo(-e / 2, -n / 2 + a), r.closePath(), new h(r, {
				depth: t,
				bevelEnabled: !0,
				bevelSize: .025,
				bevelThickness: .025,
				bevelSegments: 3,
				steps: 1
			}).rotateX(-Math.PI / 2).translate(0, -t / 2, 0);
		}, d = t(u(.68, .16, .2)), f = t(u(.28, .65, .64)), p = t(new P(.012, .025, .36)), m = n(new N({
			color: "#090a0b",
			roughness: .95
		}));
		for (let e of [-1, 1]) for (let t of [-1, 1]) {
			let n = new O(d, a);
			n.position.set(e * 4.68, -.12, t * 3.55), n.rotation.y = e * t * Math.PI / 4, n.castShadow = n.receiveShadow = !0, this.group.add(n);
			let i = new O(f, r);
			i.position.set(e * 4.99, -.65, t * 1.1), i.castShadow = i.receiveShadow = !0, this.group.add(i);
			for (let n = 0; n < 7; n++) {
				let r = new O(p, m);
				r.position.set(e * 5.158, -.45 - n * .055, t * 1.1), this.group.add(r);
			}
		}
	}
	audit() {
		return {
			cornerGuards: 4,
			sidePods: 4,
			openPerimeterLayers: 2
		};
	}
	dispose() {
		this.geometries.forEach((e) => e.dispose()), this.materials.forEach((e) => e.dispose());
	}
}, $t = class {
	group = new u();
	geometries = [];
	materials = [];
	leds = [];
	wiredTiles = [
		0,
		2,
		4,
		5,
		7,
		9,
		10,
		12,
		14
	];
	constructor() {
		let e = (e) => (this.geometries.push(e), e), t = (e) => (this.materials.push(e), e), n = e(new g(new Re([
			new C(.42, -.18, -.5),
			new C(.55, -.24, -.3),
			new C(.52, -.56, .1),
			new C(.44, -.62, .44),
			new C(.48, -.43, .52)
		]), 24, .014, 7, !1)), r = new ze(n, t(new N({
			color: "#ffffff",
			roughness: .73,
			metalness: .03
		})), this.wiredTiles.length * 2), i = [
			"#8b3933",
			"#326063",
			"#9a713e"
		];
		this.wiredTiles.forEach((e, t) => {
			for (let n = 0; n < 2; n++) {
				let a = t * 2 + n;
				r.setMatrixAt(a, new k().makeTranslation((e % 5 - 2) * 1.82 + n * .04, -n * .025, (Math.floor(e / 5) - 1) * 2.28)), r.setColorAt(a, new I(i[(t + n) % 3]));
			}
		}), r.castShadow = r.receiveShadow = !0, this.group.add(r);
		let a = new ze(e(new P(.12, .025, .065)), t(new N({
			color: "#111315",
			roughness: .8,
			metalness: .7
		})), 15);
		for (let e = 0; e < 15; e++) a.setMatrixAt(e, new k().makeTranslation((e % 5 - 2) * 1.82 + .4, -.14, (Math.floor(e / 5) - 1) * 2.28 - .5));
		this.group.add(a);
		let o = e(new P(.024, .01, .028));
		for (let [e, n] of [
			["#b99a53", [
				0,
				3,
				6,
				9,
				12
			]],
			["#56a6a3", [
				1,
				4,
				7,
				10,
				13
			]],
			["#73ad6c", [
				2,
				5,
				8,
				11,
				14
			]]
		]) {
			let r = t(new N({
				color: e,
				emissive: e,
				emissiveIntensity: 2,
				roughness: .3,
				metalness: .1
			}));
			this.leds.push(r);
			let i = new ze(o, r, n.length * 2);
			n.forEach((e, t) => {
				for (let n = 0; n < 2; n++) i.setMatrixAt(t * 2 + n, new k().makeTranslation((e % 5 - 2) * 1.82 + .37 + n * .05, -.122, (Math.floor(e / 5) - 1) * 2.28 - .5));
			}), this.group.add(i);
		}
	}
	lighting(e, t) {
		this.leds.forEach((n) => n.emissiveIntensity = e ? 1.2 + t * 1.2 : .05);
	}
	audit() {
		return {
			coloredWireRuns: this.wiredTiles.length * 2,
			ledLenses: 30,
			animated: !1
		};
	}
	dispose() {
		this.geometries.forEach((e) => e.dispose()), this.materials.forEach((e) => e.dispose());
	}
}, en = 45, tn = new I("#ff962e"), nn = new I("#32cfff"), rn = new I("#64686d"), an = new C(0, 1, 0);
function on() {
	let e = new i(), t = new ae();
	for (let t = 0; t < 8; t++) {
		let n = (t + .5) * Math.PI / 4, r = .29 * Math.cos(n), i = .29 * Math.sin(n);
		t ? e.lineTo(r, i) : e.moveTo(r, i);
	}
	return e.closePath(), t.absarc(0, 0, .192, 0, 2 * Math.PI, !0), e.holes.push(t), new h(e, {
		depth: .065,
		bevelEnabled: !0,
		bevelSegments: 2,
		bevelSize: .014,
		bevelThickness: .008
	}).rotateX(-Math.PI / 2);
}
var sn = class {
	group = new u();
	levels = /* @__PURE__ */ new Uint8Array(15);
	progress = new Float32Array(en);
	initialized = !1;
	board = [];
	batches = [];
	flange;
	bore;
	face;
	lip;
	lipGasket;
	ownershipRail;
	ownershipBezel;
	pins;
	arms;
	crown;
	pose = new Ae();
	constructor(e) {
		let n = (e, n, r = en) => {
			let i = new ze(e, n, r);
			return i.count = 0, i.castShadow = !0, i.receiveShadow = !0, i.frustumCulled = !1, i.instanceMatrix.setUsage(t), this.batches.push(i), this.group.add(i), i;
		};
		this.flange = n(on(), e.make("#838a8c", .46)), this.bore = n(new F(.194, .17, .25, 20, 1, !0), new N({
			color: "#292d31",
			roughness: .58,
			side: 2
		})), this.face = n(new F(.172, .172, .025, 20), e.make("#17191c", .88, .18)), this.lipGasket = n(new _e(.225, .045, 8, 32).rotateX(-Math.PI / 2), new A({ color: "#111519" })), this.lip = n(new _e(.225, .028, 8, 32).rotateX(-Math.PI / 2), new A({
			color: "#ffffff",
			toneMapped: !1
		})), this.ownershipBezel = n(new P(.66, .035, .11), new A({ color: "#111519" }), 15), this.ownershipRail = n(new P(.55, .018, .055), new A({
			color: "#ffffff",
			toneMapped: !1
		}), 15), this.pins = n(new F(.028, .032, .085, 10), new N({
			color: "#ead2a0",
			metalness: .64,
			roughness: .33
		}), 135), this.arms = n(new P(.072, .042, .1), e.make("#646c70", .52), 90), this.crown = n(new _e(.268, .018, 6, 10, Math.PI * .4).rotateX(-Math.PI / 2), e.make("#90969a", .43), 180), this.lip.castShadow = !1, this.lipGasket.castShadow = this.ownershipRail.castShadow = this.ownershipBezel.castShadow = !1;
	}
	sync(e, t) {
		this.board = e, e.forEach((e, n) => {
			if (this.levels[n] = d.clamp(e.pawns, 0, 3), !this.initialized || t) for (let e = 0; e < 3; e++) this.progress[n * 3 + e] = +(e < this.levels[n]);
		}), this.initialized = !0, this.writeMatrices();
	}
	isAnimating() {
		return this.progress.some((e, t) => e !== +(this.levels[Math.floor(t / 3)] > t % 3));
	}
	update(e, t) {
		let n = !1;
		for (let r = 0; r < 15; r++) for (let i = 0; i < 3; i++) {
			let a = r * 3 + i, o = this.progress[a], s = +(this.levels[r] > i);
			if (o === s || !t && (s && i > 0 && this.progress[a - 1] < .65 || !s && i < 2 && this.progress[a + 1] > .35)) continue;
			let c = t ? s : d.damp(o, s, 13, e);
			this.progress[a] = Math.abs(c - s) < .001 ? s : c, n = !0;
		}
		n && this.writeMatrices();
	}
	add(e, t, n, r, i = 0) {
		this.pose.position.set(t, n, r), this.pose.quaternion.setFromAxisAngle(an, i), this.pose.updateMatrix(), e.setMatrixAt(e.count++, this.pose.matrix);
	}
	writeMatrices() {
		for (let e of this.batches) e.count = 0;
		this.board.forEach((e, t) => {
			if (e.card) return;
			let n = t * 3, r = this.progress[n + 1], i = this.progress[n + 2], a = (t % 5 - 2) * 1.82, o = (Math.floor(t / 5) - 1) * 2.28, s = e.owner === 0 ? tn : e.owner === 1 ? nn : rn;
			if (e.owner === 0 || e.owner === 1) {
				let t = a + (e.owner === 0 ? -.39 : .39);
				this.add(this.ownershipBezel, t, .06, o + .97), this.ownershipRail.setColorAt(this.ownershipRail.count, s), this.add(this.ownershipRail, t, .087, o + .97);
			}
			for (let e = 0; e < 3; e++) {
				let t = this.progress[n + e];
				if (t < .025) continue;
				let c = a + (e === 0 ? -.34 * r : e === 1 ? .34 : 0), l = o + (e === 2 ? .37 : -.25 * i), u = -.56 + .46 * t;
				this.add(this.flange, c, u, l), this.add(this.bore, c, u - .055, l), this.add(this.face, c, u - .157, l), this.add(this.lipGasket, c, u + .072, l), this.lip.setColorAt(this.lip.count, s), this.add(this.lip, c, u + .09, l);
				for (let e = 0; e < 3; e++) {
					let t = (e * 2 / 3 - .5) * Math.PI;
					this.add(this.pins, c + .084 * Math.cos(t), u - .081, l + .084 * Math.sin(t));
				}
				if (r > .025) for (let e of [-1, 1]) this.add(this.arms, c + e * .25, u - .065 + .14 * r, l);
				if (i > .025) for (let e = 0; e < 4; e++) this.add(this.crown, c, u - .095 + .18 * i, l, e * Math.PI / 2 + .2 * i);
			}
		});
		for (let e of this.batches) e.instanceMatrix.needsUpdate = !0;
		this.lip.instanceColor && (this.lip.instanceColor.needsUpdate = !0), this.ownershipRail.instanceColor && (this.ownershipRail.instanceColor.needsUpdate = !0);
	}
	reset() {
		this.initialized = !1, this.board = [], this.levels.fill(0), this.progress.fill(0), this.writeMatrices();
	}
	audit() {
		let e = Array.from({ length: 15 }, () => []), t = new k();
		for (let n = 0; n < this.flange.count; n++) {
			this.flange.getMatrixAt(n, t);
			let r = t.elements[12], i = t.elements[14];
			e[(Math.round(i / 2.28) + 1) * 5 + Math.round(r / 1.82) + 2].push([r, i]);
		}
		let n = new I(), r = (e) => Array.from({ length: e.count }, (t, r) => (e.getColorAt(r, n), n.getHexString()));
		return {
			levels: Array.from(this.levels),
			progress: Array.from(this.progress),
			sockets: e,
			stages: [
				"inner-sleeve",
				"contact-arms",
				"outer-crown"
			],
			ownership: {
				rings: r(this.lip),
				rails: r(this.ownershipRail),
				unlit: this.lip.material instanceof A,
				railTiles: this.board.flatMap((e, t) => !e.card && (e.owner === 0 || e.owner === 1) ? [t] : [])
			}
		};
	}
	dispose() {
		for (let e of this.batches) e.geometry.dispose(), e.material.dispose(), e.dispose();
	}
}, cn = new I("#ffa353"), ln = new I("#57cdec"), un = 1.82, dn = 2.28, fn = -2.65, pn = 8, mn = -.14, hn = `
  vec2 baySpacing=vec2(${un},${dn});
  vec2 cell=floor(bayWorld.xz/baySpacing+0.5);
  vec2 localXZ=bayWorld.xz-cell*baySpacing;
  int bayIndex=int(clamp(cell.y+1.0,0.0,2.0))*5+int(clamp(cell.x+2.0,0.0,4.0));
  vec3 ink=bayColors[bayIndex]*(1.22*bayStrength);
  if(any(greaterThan(ink,vec3(0.0))) && abs(cell.x)<=2.0 && abs(cell.y)<=1.0 && bayWorld.y<${mn} && abs(localXZ.x)<.83 && abs(localXZ.y)<1.04){
    vec3 local=vec3(localXZ.x,bayWorld.y,localXZ.y);
    vec3 wallNormal=inverseTransformDirection(geometryNormal,viewMatrix);
    float vertical=1.0-smoothstep(.35,.92,abs(wallNormal.y));
    float inward=smoothstep(-.15,.65,dot(wallNormal.xz,-normalize(local.xz+vec2(.001))));
    float side=ink.r>ink.b?-1.0:1.0;
    vec3 ray=vec3(.18*side,${fn},-.20)-local;
    float d2=max(dot(ray,ray),.00001);
    float rise=exp(-1.6*max(0.0,local.y+1.24))*(1.0-smoothstep(-.46,${mn},local.y));
    float along=mix(.44,1.0,exp(-1.6*dot(ray.xz,ray.xz)));
    float energy=vertical*inward*along*rise*smoothstep(-2.50,-1.17,local.y);
    IncidentLight bayLight;
    bayLight.direction=normalize(mat3(viewMatrix)*ray);
    bayLight.color=ink*energy*6.0/(1.0+.35*d2);
    bayLight.visible=true;
    RE_Direct(bayLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    reflectedLight.indirectDiffuse+=ink*energy*(.13+.35*roughnessFactor);
  }
`, gn = class {
	colors = { value: Array.from({ length: 15 }, () => new I(0)) };
	matte = { value: /* @__PURE__ */ new Float32Array(15) };
	strength = { value: .7 };
	active = 0;
	shaftMaterial = new N({
		color: "#17191b",
		metalness: .55,
		roughness: .82
	});
	shafts;
	extendWalls(e, t) {
		this.shaftMaterial.customProgramCacheKey = () => "bay-open-shaft";
		let n = e.getPoints(), r = [], i = [];
		for (let e = 0; e < n.length - 1; e++) {
			let a = n[e], o = n[e + 1], s = r.length / 3;
			r.push(a.x, -t + .02, -a.y, o.x, -t + .02, -o.y, o.x, -8, -o.y, a.x, -8, -a.y), i.push(s, s + 2, s + 1, s, s + 3, s + 2);
		}
		let a = new de();
		a.setAttribute("position", new _(r, 3)), a.setIndex(i), a.computeVertexNormals();
		let o = new ze(a, this.shaftMaterial, 15), s = new k();
		for (let e = 0; e < 15; e++) o.setMatrixAt(e, s.makeTranslation((e % 5 - 2) * un, 0, (Math.floor(e / 5) - 1) * dn));
		return this.shafts = o, this.attach([o]), o;
	}
	attach(e) {
		let t = /* @__PURE__ */ new Set();
		for (let n of e) n.traverse((e) => {
			e instanceof O && e.material instanceof N && !e.material.transparent && t.add(e.material);
		});
		for (let e of t) e.onBeforeCompile = (t) => {
			t.uniforms.bayColors = this.colors, t.uniforms.bayStrength = this.strength, t.uniforms.bayMatte = this.matte, t.vertexShader = "varying vec3 bayWorld;\n" + t.vertexShader.replace("#include <project_vertex>", "\n        #include <project_vertex>\n        vec4 bayPosition=vec4(transformed,1.0);\n        #ifdef USE_INSTANCING\n          bayPosition=instanceMatrix*bayPosition;\n        #endif\n        bayWorld=(modelMatrix*bayPosition).xyz;\n      "), t.fragmentShader = "uniform vec3 bayColors[15];\nuniform float bayMatte[15];\nuniform float bayStrength;\nvarying vec3 bayWorld;\n" + t.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + hn + "\n        if(abs(cell.x)<=2.0 && abs(cell.y)<=1.0 && abs(localXZ.x)<.84 && abs(localXZ.y)<1.05){\n          float gloss=mix(1.0,.45,bayMatte[bayIndex]);\n          reflectedLight.directSpecular*=gloss;\n          reflectedLight.indirectSpecular*=gloss;\n          // 格口以下能看到的环境逐渐收窄，直接照进舱内的检修光仍然可见。\n          float skyAccess=mix(.43,1.0,smoothstep(-1.45,-.10,bayWorld.y));\n          reflectedLight.indirectDiffuse*=skyAccess;\n          reflectedLight.indirectSpecular*=skyAccess;\n        }\n      "), e === this.shaftMaterial && (t.fragmentShader = t.fragmentShader.replace("#include <clipping_planes_fragment>", `
          #include <clipping_planes_fragment>
          vec2 center=floor(bayWorld.xz/vec2(${un},${dn})+.5)*vec2(${un},${dn});
          vec3 eye=cameraPosition-bayWorld;
          vec2 aperture=abs(bayWorld.xz+eye.xz*(-bayWorld.y/eye.y)-center);
          if(aperture.x>.755||aperture.y>.96||aperture.x+aperture.y>1.668)discard;
        `).replace("#include <opaque_fragment>", "\n          outgoingLight*=smoothstep(-2.95,-1.54,bayWorld.y);\n          #include <opaque_fragment>\n        "));
		};
	}
	sync(e) {
		this.active = 0, e.forEach((e, t) => {
			let n = this.colors.value[t];
			e.card || e.owner !== 0 && e.owner !== 1 ? n.set(0) : (n.copy(e.owner === 0 ? cn : ln), this.active++);
		});
	}
	dimNeutral(e, t) {
		this.matte.value[e] = +!!t;
	}
	lighting(e, t) {
		this.strength.value = e ? t : 0;
	}
	audit() {
		let e = this.shafts?.geometry, t = e?.getAttribute("normal"), n = !1;
		if (t) {
			for (let e = 0; e < t.count; e++) if (Math.abs(t.getY(e)) > .01) {
				n = !0;
				break;
			}
		}
		return {
			colors: this.colors.value.map((e) => e.getHex()),
			strength: this.strength.value,
			matteTiles: Array.from(this.matte.value).flatMap((e, t) => e ? [t] : []),
			visibleLamps: this.strength.value > 0 ? this.active : 0,
			shaftDepth: pn,
			sourceDepth: fn,
			fadeEnd: mn,
			shaftFaces: (e?.index?.count ?? 0) / 6,
			hasCap: n
		};
	}
	dispose() {
		this.shafts?.dispose(), this.shafts?.geometry.dispose(), this.shaftMaterial.dispose();
	}
}, _n = "\n  varying vec2 field;\n  void main(){\n    field = uv * 2.0 - 1.0;\n    vec3 p = position;\n    p.z += .095 * (1.0-field.x*field.x) * (1.0-field.y*field.y);\n    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);\n  }\n", vn = "\n  varying vec2 field;\n  uniform float focus;\n  uniform float progress;\n  void main(){\n    vec2 corner = abs(field) - vec2(.79);\n    float d = length(max(corner,0.0)) + min(max(corner.x,corner.y),0.0) - .17;\n    float aa = max(.004,fwidth(d)*.62);\n    float rim = 1.0-smoothstep(.008,.014+aa,abs(d));\n    float fade = 1.0-smoothstep(-aa,aa,d);\n    float edge = exp(-max(-d,0.0)*5.5);\n    vec2 cell = vec2(1.0,1.73205);\n    vec2 p = field * 3.15;\n    vec2 a = mod(p+.5*cell,cell)-.5*cell;\n    vec2 b = mod(p,cell)-.5*cell;\n    vec2 q = abs(dot(a,a)<dot(b,b)?a:b);\n    float h = max(q.x,dot(q,vec2(.5,.866025)));\n    float grid = smoothstep(.464-max(.015,fwidth(h)*.7),.495,h);\n    float distanceToHit = length(field-vec2(0.0,-.26));\n    float wave = exp(-120.0*pow(abs(distanceToHit-progress*1.84),2.0))*(1.0-progress);\n    float strength = focus*.38 + wave;\n    float hexAlpha = grid*(.09+.31*edge+.32*strength);\n    float opacity = rim*(.69+.3*strength) + fade*(.023+.16*edge+hexAlpha+.32*strength);\n    vec3 rgb = mix(vec3(.02,.84,.68),vec3(.76,1.0,.98),clamp(rim*.68+wave,0.0,1.0));\n    gl_FragColor = vec4(rgb,clamp(opacity,0.0,1.0));\n    #include <colorspace_fragment>\n  }\n", yn = class {
	geometry = new M(Jt.width, 1.32, 12, 12);
	nodes = /* @__PURE__ */ new Map();
	hits = /* @__PURE__ */ new Map();
	sync(e, t, n, r) {
		let i = this.nodes.get(e);
		if (!n) i && (i.visible = !1, i.material.uniforms.progress.value = 1), this.hits.delete(e);
		else {
			if (!i) {
				let n = new L({
					uniforms: {
						focus: { value: 0 },
						progress: { value: 1 }
					},
					vertexShader: _n,
					fragmentShader: vn,
					transparent: !0,
					depthWrite: !1,
					toneMapped: !1
				});
				i = new O(this.geometry, n), i.rotation.x = -Math.PI / 2, i.position.set(0, .17, -.26), i.renderOrder = 8, t.add(i), this.nodes.set(e, i);
			}
			i.visible = !0, i.material.uniforms.focus.value = +!!r;
		}
	}
	motion(e) {
		let t = performance.now();
		for (let n of e.preview.blocked || []) this.hits.set(n.ti, t);
	}
	update(e, t) {
		for (let [n, r] of this.hits) {
			let i = t ? 1 : d.clamp((e - r) / 760, 0, 1), a = this.nodes.get(n);
			a && (a.material.uniforms.progress.value = i), i === 1 && this.hits.delete(n);
		}
		return this.hits.size > 0;
	}
	reset() {
		this.hits.clear();
		for (let e of this.nodes.values()) e.material.uniforms.progress.value = 1;
	}
	dispose() {
		for (let e of this.nodes.values()) e.removeFromParent(), e.material.dispose();
		this.geometry.dispose();
	}
};
// src/local-feedback.ts
function bn(e) {
	let t = [], n = (e) => t.push(new i(e.map(([e, t]) => new m(e, t))));
	for (let t of [-1, 1]) if (e === "expand") n([
		[-.49, t * 1.035],
		[.49, t * 1.035],
		[.4, t * .94],
		[-.4, t * .94]
	]);
	else for (let e of [-1, 1]) n([
		[.82, 1.02],
		[.82, .52],
		[.74, .52],
		[.74, .89],
		[.68, .95],
		[.51, .95],
		[.51, 1.035],
		[.75, 1.035]
	].map(([n, r]) => [n * e, r * t]));
	let r = new Le(t).rotateX(-Math.PI / 2), a = new A({
		color: e === "expand" ? "#ffd16f" : "#7beeff",
		side: 2,
		toneMapped: !1
	}), o = new ze(r, a, 15);
	return o.count = 0, o.frustumCulled = !1, o;
}
var xn = class {
	group = new u();
	strips;
	geometry = new P(.012, .035, 1.2);
	material = new A({ color: "#ffffff" });
	lights = [new xe("#ffffff", 0, 1.2, 2), new xe("#ffffff", 0, 1.2, 2)];
	preview = /* @__PURE__ */ new Map();
	pulse = /* @__PURE__ */ new Map();
	active = [];
	expansion = bn("expand");
	effect = bn("effect");
	rangeFill = new ze(new M(1.48, 1.91).rotateX(-Math.PI / 2), new A({
		transparent: !0,
		opacity: .24,
		depthWrite: !1,
		toneMapped: !1
	}), 15);
	constructor() {
		this.strips = new ze(this.geometry, this.material, 30), this.strips.instanceMatrix.setUsage(t), this.rangeFill.count = 0, this.rangeFill.frustumCulled = !1, this.group.add(this.strips, this.expansion, this.effect, this.rangeFill, ...this.lights), this.update(0, !1, !0, .7);
	}
	placeMarkers(e, t) {
		let n = new k();
		e.count = 0;
		for (let r of new Set(t)) e.setMatrixAt(e.count++, n.makeTranslation((r % 5 - 2) * 1.82, .2, (Math.floor(r / 5) - 1) * 2.28));
		e.instanceMatrix.needsUpdate = !0;
	}
	changes(e, t, n) {
		let r = /* @__PURE__ */ new Map();
		return t.forEach((t, n) => {
			let i = e.board[n];
			i.card && !t.card ? r.set(n, "#b66b51") : i.card && t.card && i.card.power !== t.card.power ? r.set(n, t.card.power > i.card.power ? "#6da181" : "#9575b1") : (i.pawns !== t.pawns || i.owner !== t.owner) && r.set(n, "#719ea8");
		}), n !== null && r.set(n, "#c69e61"), r;
	}
	sync(e, t) {
		let n = t?.expanded ?? [], r = new Set(t ? [
			...t.affected,
			...Object.keys(t.changed).map(Number),
			...t.removed
		] : []);
		this.placeMarkers(this.expansion, n), this.placeMarkers(this.effect, r);
		let i = [.../* @__PURE__ */ new Set([...n, ...r])];
		this.placeMarkers(this.rangeFill, i), i.forEach((e, t) => this.rangeFill.setColorAt(t, r.has(e) ? this.effect.material.color : this.expansion.material.color)), this.rangeFill.instanceColor && (this.rangeFill.instanceColor.needsUpdate = !0), this.preview = t ? this.changes(e, t.board, t.placement) : /* @__PURE__ */ new Map();
	}
	motion(e) {
		let t = performance.now() + 700;
		for (let [n, r] of this.changes(e.before, e.after.board, e.preview.placement)) this.pulse.set(n, {
			color: r,
			until: t
		});
	}
	update(e, t, n, r) {
		let i = new k(), a = new I();
		this.active = [];
		let o = 0;
		for (let s = 0; s < 15; s++) {
			let c = this.pulse.get(s);
			c && c.until <= e && this.pulse.delete(s);
			let l = this.pulse.get(s), u = this.preview.get(s) || l?.color, d = n && u ? (this.preview.has(s) ? 1 : l ? t ? .65 : Math.sin(Math.min(1, (l.until - e) / 700) * Math.PI) : .28) * r : 0, f = (s % 5 - 2) * 1.82, p = (Math.floor(s / 5) - 1) * 2.28;
			if (d > .01 && (this.active.push(s), a.set(u).multiplyScalar(.2 + d * .55), o < 2)) {
				let e = this.lights[o++];
				e.position.set(f, -.18, p + .08), e.color.set(u), e.intensity = .24 * d;
			}
			for (let e of [-1, 1]) {
				i.makeScale(1, +(d > .01), 1), i.setPosition(f + e * .735, -.23, p);
				let t = s * 2 + +(e === 1);
				this.strips.setMatrixAt(t, i), this.strips.setColorAt(t, d > .01 ? a : new I("#000000"));
			}
		}
		for (; o < 2; o++) this.lights[o].intensity = 0;
		this.strips.instanceMatrix.needsUpdate = !0, this.strips.instanceColor && (this.strips.instanceColor.needsUpdate = !0), this.strips.computeBoundingSphere();
	}
	isAnimating() {
		return this.pulse.size > 0;
	}
	reset() {
		this.rangeFill.count = this.expansion.count = this.effect.count = 0, this.preview.clear(), this.pulse.clear(), this.update(0, !1, !1, 0);
	}
	audit() {
		return {
			crossTileLinks: 0,
			travelingDots: 0,
			activeTiles: [...this.active],
			previewTiles: [...this.preview.keys()],
			lightPool: 2,
			activeLights: this.lights.filter((e) => e.intensity > 0).length
		};
	}
	dispose() {
		for (let e of [
			this.expansion,
			this.effect,
			this.rangeFill
		]) e.dispose(), e.geometry.dispose(), e.material.dispose();
		this.geometry.dispose(), this.material.dispose(), this.lights.forEach((e) => e.dispose());
	}
}, Sn = {
	name: "CopyShader",
	uniforms: {
		tDiffuse: { value: null },
		opacity: { value: 1 }
	},
	vertexShader: "\n\n		varying vec2 vUv;\n\n		void main() {\n\n			vUv = uv;\n			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n\n		}",
	fragmentShader: "\n\n		uniform float opacity;\n\n		uniform sampler2D tDiffuse;\n\n		varying vec2 vUv;\n\n		void main() {\n\n			vec4 texel = texture2D( tDiffuse, vUv );\n			gl_FragColor = opacity * texel;\n\n\n		}"
}, Cn = class {
	constructor() {
		this.isPass = !0, this.enabled = !0, this.needsSwap = !0, this.clear = !1, this.renderToScreen = !1;
	}
	setSize() {}
	render() {
		console.error("THREE.Pass: .render() must be implemented in derived pass.");
	}
	dispose() {}
}, wn = new he(-1, 1, 1, -1, 0, 1), Tn = new class extends de {
	constructor() {
		super(), this.setAttribute("position", new _([
			-1,
			3,
			0,
			-1,
			-1,
			0,
			3,
			-1,
			0
		], 3)), this.setAttribute("uv", new _([
			0,
			2,
			0,
			0,
			2,
			0
		], 2));
	}
}(), En = class {
	constructor(e) {
		this._mesh = new O(Tn, e);
	}
	dispose() {
		this._mesh.geometry.dispose();
	}
	render(e) {
		e.render(this._mesh, wn);
	}
	get material() {
		return this._mesh.material;
	}
	set material(e) {
		this._mesh.material = e;
	}
}, Dn = class extends Cn {
	constructor(e, t = "tDiffuse") {
		super(), this.textureID = t, this.uniforms = null, this.material = null, e instanceof L ? (this.uniforms = e.uniforms, this.material = e) : e && (this.uniforms = v.clone(e.uniforms), this.material = new L({
			name: e.name === void 0 ? "unspecified" : e.name,
			defines: Object.assign({}, e.defines),
			uniforms: this.uniforms,
			vertexShader: e.vertexShader,
			fragmentShader: e.fragmentShader
		})), this._fsQuad = new En(this.material);
	}
	render(e, t, n) {
		this.uniforms[this.textureID] && (this.uniforms[this.textureID].value = n.texture), this._fsQuad.material = this.material, this.renderToScreen ? (e.setRenderTarget(null), this._fsQuad.render(e)) : (e.setRenderTarget(t), this.clear && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil), this._fsQuad.render(e));
	}
	dispose() {
		this.material.dispose(), this._fsQuad.dispose();
	}
}, On = class extends Cn {
	constructor(e, t) {
		super(), this.scene = e, this.camera = t, this.clear = !0, this.needsSwap = !1, this.inverse = !1;
	}
	render(e, t, n) {
		let r = e.getContext(), i = e.state;
		i.buffers.color.setMask(!1), i.buffers.depth.setMask(!1), i.buffers.color.setLocked(!0), i.buffers.depth.setLocked(!0);
		let a, o;
		this.inverse ? (a = 0, o = 1) : (a = 1, o = 0), i.buffers.stencil.setTest(!0), i.buffers.stencil.setOp(r.REPLACE, r.REPLACE, r.REPLACE), i.buffers.stencil.setFunc(r.ALWAYS, a, 0xffffffff), i.buffers.stencil.setClear(o), i.buffers.stencil.setLocked(!0), e.setRenderTarget(n), this.clear && e.clear(), e.render(this.scene, this.camera), e.setRenderTarget(t), this.clear && e.clear(), e.render(this.scene, this.camera), i.buffers.color.setLocked(!1), i.buffers.depth.setLocked(!1), i.buffers.color.setMask(!0), i.buffers.depth.setMask(!0), i.buffers.stencil.setLocked(!1), i.buffers.stencil.setFunc(r.EQUAL, 1, 0xffffffff), i.buffers.stencil.setOp(r.KEEP, r.KEEP, r.KEEP), i.buffers.stencil.setLocked(!0);
	}
}, kn = class extends Cn {
	constructor() {
		super(), this.needsSwap = !1;
	}
	render(e) {
		e.state.buffers.stencil.setLocked(!1), e.state.buffers.stencil.setTest(!1);
	}
}, An = class {
	constructor(e, t) {
		if (this.renderer = e, this._pixelRatio = e.getPixelRatio(), t === void 0) {
			let n = e.getSize(new m());
			this._width = n.width, this._height = n.height, t = new Be(this._width * this._pixelRatio, this._height * this._pixelRatio, { type: p }), t.texture.name = "EffectComposer.rt1";
		} else this._width = t.width, this._height = t.height;
		this.renderTarget1 = t, this.renderTarget2 = t.clone(), this.renderTarget2.texture.name = "EffectComposer.rt2", this.writeBuffer = this.renderTarget1, this.readBuffer = this.renderTarget2, this.renderToScreen = !0, this.passes = [], this.copyPass = new Dn(Sn), this.copyPass.material.blending = 0, this.timer = new n();
	}
	swapBuffers() {
		let e = this.readBuffer;
		this.readBuffer = this.writeBuffer, this.writeBuffer = e;
	}
	addPass(e) {
		this.passes.push(e), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
	}
	insertPass(e, t) {
		this.passes.splice(t, 0, e), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
	}
	removePass(e) {
		let t = this.passes.indexOf(e);
		t !== -1 && this.passes.splice(t, 1);
	}
	isLastEnabledPass(e) {
		for (let t = e + 1; t < this.passes.length; t++) if (this.passes[t].enabled) return !1;
		return !0;
	}
	render(e) {
		this.timer.update(), e === void 0 && (e = this.timer.getDelta());
		let t = this.renderer.getRenderTarget(), n = !1;
		for (let t = 0, r = this.passes.length; t < r; t++) {
			let r = this.passes[t];
			if (r.enabled !== !1) {
				if (r.renderToScreen = this.renderToScreen && this.isLastEnabledPass(t), r.render(this.renderer, this.writeBuffer, this.readBuffer, e, n), r.needsSwap) {
					if (n) {
						let t = this.renderer.getContext(), n = this.renderer.state.buffers.stencil;
						n.setFunc(t.NOTEQUAL, 1, 0xffffffff), this.copyPass.render(this.renderer, this.writeBuffer, this.readBuffer, e), n.setFunc(t.EQUAL, 1, 0xffffffff);
					}
					this.swapBuffers();
				}
				On !== void 0 && (r instanceof On ? n = !0 : r instanceof kn && (n = !1));
			}
		}
		this.renderer.setRenderTarget(t);
	}
	reset(e) {
		if (e === void 0) {
			let t = this.renderer.getSize(new m());
			this._pixelRatio = this.renderer.getPixelRatio(), this._width = t.width, this._height = t.height, e = this.renderTarget1.clone(), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
		}
		this.renderTarget1.dispose(), this.renderTarget2.dispose(), this.renderTarget1 = e, this.renderTarget2 = e.clone(), this.writeBuffer = this.renderTarget1, this.readBuffer = this.renderTarget2;
	}
	setSize(e, t) {
		this._width = e, this._height = t;
		let n = this._width * this._pixelRatio, r = this._height * this._pixelRatio;
		this.renderTarget1.setSize(n, r), this.renderTarget2.setSize(n, r);
		for (let e = 0; e < this.passes.length; e++) this.passes[e].setSize(n, r);
	}
	setPixelRatio(e) {
		this._pixelRatio = e, this.setSize(this._width, this._height);
	}
	dispose() {
		this.renderTarget1.dispose(), this.renderTarget2.dispose(), this.copyPass.dispose();
	}
}, jn = class extends Cn {
	constructor(e, t, n = null, r = null, i = null) {
		super(), this.scene = e, this.camera = t, this.overrideMaterial = n, this.clearColor = r, this.clearAlpha = i, this.clear = !0, this.clearDepth = !1, this.needsSwap = !1, this.isRenderPass = !0, this._oldClearColor = new I();
	}
	render(e, t, n) {
		let r = e.autoClear;
		e.autoClear = !1;
		let i, a;
		this.overrideMaterial !== null && (a = this.scene.overrideMaterial, this.scene.overrideMaterial = this.overrideMaterial), this.clearColor !== null && (e.getClearColor(this._oldClearColor), e.setClearColor(this.clearColor, e.getClearAlpha())), this.clearAlpha !== null && (i = e.getClearAlpha(), e.setClearAlpha(this.clearAlpha)), this.clearDepth == 1 && e.clearDepth(), e.setRenderTarget(this.renderToScreen ? null : n), this.clear === !0 && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil), e.render(this.scene, this.camera), this.clearColor !== null && e.setClearColor(this._oldClearColor), this.clearAlpha !== null && e.setClearAlpha(i), this.overrideMaterial !== null && (this.scene.overrideMaterial = a), e.autoClear = r;
	}
}, Mn = {
	name: "GTAOShader",
	defines: {
		PERSPECTIVE_CAMERA: 1,
		SAMPLES: 16,
		NORMAL_VECTOR_TYPE: 1,
		SCREEN_SPACE_RADIUS: 0,
		SCREEN_SPACE_RADIUS_SCALE: 100,
		SCENE_CLIP_BOX: 0
	},
	uniforms: {
		tNormal: { value: null },
		tDepth: { value: null },
		tNoise: { value: null },
		resolution: { value: new m() },
		cameraNear: { value: null },
		cameraFar: { value: null },
		cameraProjectionMatrix: { value: new k() },
		cameraProjectionMatrixInverse: { value: new k() },
		cameraWorldMatrix: { value: new k() },
		radius: { value: .25 },
		distanceExponent: { value: 1 },
		thickness: { value: 1 },
		distanceFallOff: { value: 1 },
		scale: { value: 1 },
		sceneBoxMin: { value: new C(-1, -1, -1) },
		sceneBoxMax: { value: new C(1, 1, 1) }
	},
	vertexShader: "\n\n		varying vec2 vUv;\n\n		void main() {\n			vUv = uv;\n			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n		}",
	fragmentShader: "\n		varying vec2 vUv;\n		uniform highp sampler2D tNormal;\n		uniform highp sampler2D tDepth;\n		uniform sampler2D tNoise;\n		uniform vec2 resolution;\n		uniform float cameraNear;\n		uniform float cameraFar;\n		uniform mat4 cameraProjectionMatrix;\n		uniform mat4 cameraProjectionMatrixInverse;\n		uniform mat4 cameraWorldMatrix;\n		uniform float radius;\n		uniform float distanceExponent;\n		uniform float thickness;\n		uniform float distanceFallOff;\n		uniform float scale;\n		#if SCENE_CLIP_BOX == 1\n			uniform vec3 sceneBoxMin;\n			uniform vec3 sceneBoxMax;\n		#endif\n\n		#include <common>\n		#include <packing>\n\n		#ifndef FRAGMENT_OUTPUT\n		#define FRAGMENT_OUTPUT vec4(vec3(ao), 1.)\n		#endif\n\n		vec3 getViewPosition( const in vec2 screenPosition, const in float depth ) {\n			#ifdef USE_REVERSED_DEPTH_BUFFER\n				vec4 clipSpacePosition = vec4( vec2( screenPosition ) * 2.0 - 1.0, depth, 1.0 );\n			#else\n				vec4 clipSpacePosition = vec4( vec3( screenPosition, depth ) * 2.0 - 1.0, 1.0 );\n			#endif\n			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;\n			return viewSpacePosition.xyz / viewSpacePosition.w;\n		}\n\n		float getDepth(const vec2 uv) {\n			return textureLod(tDepth, uv.xy, 0.0).r;\n		}\n\n		float fetchDepth(const ivec2 uv) {\n			return texelFetch(tDepth, uv.xy, 0).r;\n		}\n\n		float getViewZ(const in float depth) {\n			#if PERSPECTIVE_CAMERA == 1\n				return perspectiveDepthToViewZ(depth, cameraNear, cameraFar);\n			#else\n				return orthographicDepthToViewZ(depth, cameraNear, cameraFar);\n			#endif\n		}\n\n		vec3 computeNormalFromDepth(const vec2 uv) {\n			vec2 size = vec2(textureSize(tDepth, 0));\n			ivec2 p = ivec2(uv * size);\n			float c0 = fetchDepth(p);\n			float l2 = fetchDepth(p - ivec2(2, 0));\n			float l1 = fetchDepth(p - ivec2(1, 0));\n			float r1 = fetchDepth(p + ivec2(1, 0));\n			float r2 = fetchDepth(p + ivec2(2, 0));\n			float b2 = fetchDepth(p - ivec2(0, 2));\n			float b1 = fetchDepth(p - ivec2(0, 1));\n			float t1 = fetchDepth(p + ivec2(0, 1));\n			float t2 = fetchDepth(p + ivec2(0, 2));\n			float dl = abs((2.0 * l1 - l2) - c0);\n			float dr = abs((2.0 * r1 - r2) - c0);\n			float db = abs((2.0 * b1 - b2) - c0);\n			float dt = abs((2.0 * t1 - t2) - c0);\n			vec3 ce = getViewPosition(uv, c0).xyz;\n			vec3 dpdx = (dl < dr) ? ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz : -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;\n			vec3 dpdy = (db < dt) ? ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz : -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;\n			return normalize(cross(dpdx, dpdy));\n		}\n\n		vec3 getViewNormal(const vec2 uv) {\n			#if NORMAL_VECTOR_TYPE == 2\n				return normalize(textureLod(tNormal, uv, 0.).rgb);\n			#elif NORMAL_VECTOR_TYPE == 1\n				return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);\n			#else\n				return computeNormalFromDepth(uv);\n			#endif\n		}\n\n		vec3 getSceneUvAndDepth(vec3 sampleViewPos) {\n			vec4 sampleClipPos = cameraProjectionMatrix * vec4(sampleViewPos, 1.);\n			vec2 sampleUv = sampleClipPos.xy / sampleClipPos.w * 0.5 + 0.5;\n			float sampleSceneDepth = getDepth(sampleUv);\n			return vec3(sampleUv, sampleSceneDepth);\n		}\n\n		void main() {\n			float depth = getDepth(vUv.xy);\n\n			#ifdef USE_REVERSED_DEPTH_BUFFER\n				if (depth <= 0.0) {\n					discard;\n					return;\n				}\n			#else\n				if (depth >= 1.0) {\n					discard;\n					return;\n				}\n			#endif\n			\n			vec3 viewPos = getViewPosition(vUv, depth);\n			vec3 viewNormal = getViewNormal(vUv);\n\n			float radiusToUse = radius;\n			float distanceFalloffToUse = thickness;\n			#if SCREEN_SPACE_RADIUS == 1\n				float radiusScale = getViewPosition(vec2(0.5 + float(SCREEN_SPACE_RADIUS_SCALE) / resolution.x, 0.0), depth).x;\n				radiusToUse *= radiusScale;\n				distanceFalloffToUse *= radiusScale;\n			#endif\n\n			#if SCENE_CLIP_BOX == 1\n				vec3 worldPos = (cameraWorldMatrix * vec4(viewPos, 1.0)).xyz;\n				float boxDistance = length(max(vec3(0.0), max(sceneBoxMin - worldPos, worldPos - sceneBoxMax)));\n				if (boxDistance > radiusToUse) {\n					discard;\n					return;\n				}\n			#endif\n\n			vec2 noiseResolution = vec2(textureSize(tNoise, 0));\n			vec2 noiseUv = vUv * resolution / noiseResolution;\n			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);\n			vec3 randomVec = noiseTexel.xyz * 2.0 - 1.0;\n			vec3 tangent = normalize(vec3(randomVec.xy, 0.));\n			vec3 bitangent = vec3(-tangent.y, tangent.x, 0.);\n			mat3 kernelMatrix = mat3(tangent, bitangent, vec3(0., 0., 1.));\n\n			const int DIRECTIONS = SAMPLES < 30 ? 3 : 5;\n			const int STEPS = (SAMPLES + DIRECTIONS - 1) / DIRECTIONS;\n			float ao = 0.0;\n			for (int i = 0; i < DIRECTIONS; ++i) {\n\n				float angle = float(i) / float(DIRECTIONS) * PI;\n				vec4 sampleDir = vec4(cos(angle), sin(angle), 0., 0.5 + 0.5 * noiseTexel.w);\n				sampleDir.xyz = normalize(kernelMatrix * sampleDir.xyz);\n\n				#if PERSPECTIVE_CAMERA == 1\n					vec3 viewDir = normalize(-viewPos.xyz);\n				#else\n					vec3 viewDir = vec3(0., 0., 1.);\n				#endif\n				vec3 sliceBitangent = normalize(cross(sampleDir.xyz, viewDir));\n				vec3 sliceTangent = cross(sliceBitangent, viewDir);\n				vec3 normalInSlice = normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent));\n\n				vec3 tangentToNormalInSlice = cross(normalInSlice, sliceBitangent);\n				vec2 cosHorizons = vec2(dot(viewDir, tangentToNormalInSlice), dot(viewDir, -tangentToNormalInSlice));\n\n				for (int j = 0; j < STEPS; ++j) {\n					vec3 sampleViewOffset = sampleDir.xyz * radiusToUse * sampleDir.w * pow(float(j + 1) / float(STEPS), distanceExponent);\n\n					vec3 sampleSceneUvDepth = getSceneUvAndDepth(viewPos + sampleViewOffset);\n					vec3 sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);\n					vec3 viewDelta = sampleSceneViewPos - viewPos;\n					if (abs(viewDelta.z) < thickness) {\n						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));\n						cosHorizons.x += max(0., (sampleCosHorizon - cosHorizons.x) * mix(1., 2. / float(j + 2), distanceFallOff));\n					}\n\n					sampleSceneUvDepth = getSceneUvAndDepth(viewPos - sampleViewOffset);\n					sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);\n					viewDelta = sampleSceneViewPos - viewPos;\n					if (abs(viewDelta.z) < thickness) {\n						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));\n						cosHorizons.y += max(0., (sampleCosHorizon - cosHorizons.y) * mix(1., 2. / float(j + 2), distanceFallOff));\n					}\n				}\n\n				vec2 sinHorizons = sqrt(1. - cosHorizons * cosHorizons);\n				float nx = dot(normalInSlice, sliceTangent);\n				float ny = dot(normalInSlice, viewDir);\n				float nxb = 1. / 2. * (acos(cosHorizons.y) - acos(cosHorizons.x) + sinHorizons.x * cosHorizons.x - sinHorizons.y * cosHorizons.y);\n				float nyb = 1. / 2. * (2. - cosHorizons.x * cosHorizons.x - cosHorizons.y * cosHorizons.y);\n				float occlusion = nx * nxb + ny * nyb;\n				ao += occlusion;\n			}\n\n			ao = clamp(ao / float(DIRECTIONS), 0., 1.);\n		#if SCENE_CLIP_BOX == 1\n			ao = mix(ao, 1., smoothstep(0., radiusToUse, boxDistance));\n		#endif\n			ao = pow(ao, scale);\n\n			gl_FragColor = FRAGMENT_OUTPUT;\n		}"
}, Nn = {
	name: "GTAODepthShader",
	defines: { PERSPECTIVE_CAMERA: 1 },
	uniforms: {
		tDepth: { value: null },
		cameraNear: { value: null },
		cameraFar: { value: null }
	},
	vertexShader: "\n		varying vec2 vUv;\n\n		void main() {\n			vUv = uv;\n			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n		}",
	fragmentShader: "\n		uniform sampler2D tDepth;\n		uniform float cameraNear;\n		uniform float cameraFar;\n		varying vec2 vUv;\n\n		#include <packing>\n\n		float getLinearDepth( const in vec2 screenPosition ) {\n			#if PERSPECTIVE_CAMERA == 1\n				float fragCoordZ = texture2D( tDepth, screenPosition ).x;\n				float viewZ = perspectiveDepthToViewZ( fragCoordZ, cameraNear, cameraFar );\n				return viewZToOrthographicDepth( viewZ, cameraNear, cameraFar );\n			#else\n				return texture2D( tDepth, screenPosition ).x;\n			#endif\n		}\n\n		void main() {\n			float depth = getLinearDepth( vUv );\n			gl_FragColor = vec4( vec3( 1.0 - depth ), 1.0 );\n\n		}"
}, Pn = {
	name: "GTAOBlendShader",
	uniforms: {
		tDiffuse: { value: null },
		intensity: { value: 1 }
	},
	vertexShader: "\n		varying vec2 vUv;\n\n		void main() {\n			vUv = uv;\n			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n		}",
	fragmentShader: "\n		uniform float intensity;\n		uniform sampler2D tDiffuse;\n		varying vec2 vUv;\n\n		void main() {\n			vec4 texel = texture2D( tDiffuse, vUv );\n			gl_FragColor = vec4(mix(vec3(1.), texel.rgb, intensity), texel.a);\n		}"
};
function Fn(e = 5) {
	let t = Math.floor(e) % 2 == 0 ? Math.floor(e) + 1 : Math.floor(e), n = In(t), r = n.length, i = new Uint8Array(r * 4);
	for (let e = 0; e < r; ++e) {
		let t = n[e], a = 2 * Math.PI * t / r, o = new C(Math.cos(a), Math.sin(a), 0).normalize();
		i[e * 4] = (o.x * .5 + .5) * 255, i[e * 4 + 1] = (o.y * .5 + .5) * 255, i[e * 4 + 2] = 127, i[e * 4 + 3] = 255;
	}
	let a = new E(i, t, t);
	return a.wrapS = re, a.wrapT = re, a.needsUpdate = !0, a;
}
function In(e) {
	let t = Math.floor(e) % 2 == 0 ? Math.floor(e) + 1 : Math.floor(e), n = t * t, r = Array(n).fill(0), i = Math.floor(t / 2), a = t - 1;
	for (let e = 1; e <= n;) i === -1 && a === t ? (a = t - 2, i = 0) : (a === t && (a = 0), i < 0 && (i = t - 1)), r[i * t + a] === 0 ? (r[i * t + a] = e++, a++, i--) : (a -= 2, i++);
	return r;
}
// node_modules/three/examples/jsm/shaders/PoissonDenoiseShader.js
var Ln = {
	name: "PoissonDenoiseShader",
	defines: {
		SAMPLES: 16,
		SAMPLE_VECTORS: Rn(16, 2, 1),
		NORMAL_VECTOR_TYPE: 1
	},
	uniforms: {
		tDiffuse: { value: null },
		tNormal: { value: null },
		tDepth: { value: null },
		tNoise: { value: null },
		resolution: { value: new m() },
		cameraProjectionMatrixInverse: { value: new k() },
		lumaPhi: { value: 5 },
		depthPhi: { value: 5 },
		normalPhi: { value: 5 },
		radius: { value: 4 },
		index: { value: 0 }
	},
	vertexShader: "\n\n		varying vec2 vUv;\n\n		void main() {\n			vUv = uv;\n			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n		}",
	fragmentShader: "\n\n		varying vec2 vUv;\n\n		uniform sampler2D tDiffuse;\n		uniform sampler2D tNormal;\n		uniform sampler2D tDepth;\n		uniform sampler2D tNoise;\n		uniform vec2 resolution;\n		uniform mat4 cameraProjectionMatrixInverse;\n		uniform float lumaPhi;\n		uniform float depthPhi;\n		uniform float normalPhi;\n		uniform float radius;\n		uniform int index;\n\n		#include <common>\n		#include <packing>\n\n		#ifndef SAMPLE_LUMINANCE\n		#define SAMPLE_LUMINANCE dot(vec3(0.2125, 0.7154, 0.0721), a)\n		#endif\n\n		#ifndef FRAGMENT_OUTPUT\n		#define FRAGMENT_OUTPUT vec4(denoised, 1.)\n		#endif\n\n		float getLuminance(const in vec3 a) {\n			return SAMPLE_LUMINANCE;\n		}\n\n		const vec3 poissonDisk[SAMPLES] = SAMPLE_VECTORS;\n\n		vec3 getViewPosition( const in vec2 screenPosition, const in float depth ) {\n			#ifdef USE_REVERSED_DEPTH_BUFFER\n				vec4 clipSpacePosition = vec4( vec2( screenPosition ) * 2.0 - 1.0, depth, 1.0 );\n			#else\n				vec4 clipSpacePosition = vec4( vec3( screenPosition, depth ) * 2.0 - 1.0, 1.0 );\n			#endif\n			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;\n			return viewSpacePosition.xyz / viewSpacePosition.w;\n		}\n\n		float getDepth(const vec2 uv) {\n			return textureLod(tDepth, uv.xy, 0.0).r;\n		}\n\n		float fetchDepth(const ivec2 uv) {\n			return texelFetch(tDepth, uv.xy, 0).r;\n		}\n\n		vec3 computeNormalFromDepth(const vec2 uv) {\n			vec2 size = vec2(textureSize(tDepth, 0));\n			ivec2 p = ivec2(uv * size);\n			float c0 = fetchDepth(p);\n			float l2 = fetchDepth(p - ivec2(2, 0));\n			float l1 = fetchDepth(p - ivec2(1, 0));\n			float r1 = fetchDepth(p + ivec2(1, 0));\n			float r2 = fetchDepth(p + ivec2(2, 0));\n			float b2 = fetchDepth(p - ivec2(0, 2));\n			float b1 = fetchDepth(p - ivec2(0, 1));\n			float t1 = fetchDepth(p + ivec2(0, 1));\n			float t2 = fetchDepth(p + ivec2(0, 2));\n			float dl = abs((2.0 * l1 - l2) - c0);\n			float dr = abs((2.0 * r1 - r2) - c0);\n			float db = abs((2.0 * b1 - b2) - c0);\n			float dt = abs((2.0 * t1 - t2) - c0);\n			vec3 ce = getViewPosition(uv, c0).xyz;\n			vec3 dpdx = (dl < dr) ?  ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz\n									: -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;\n			vec3 dpdy = (db < dt) ?  ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz\n									: -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;\n			return normalize(cross(dpdx, dpdy));\n		}\n\n		vec3 getViewNormal(const vec2 uv) {\n		#if NORMAL_VECTOR_TYPE == 2\n			return normalize(textureLod(tNormal, uv, 0.).rgb);\n		#elif NORMAL_VECTOR_TYPE == 1\n			return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);\n		#else\n			return computeNormalFromDepth(uv);\n		#endif\n		}\n\n		void denoiseSample(in vec3 center, in vec3 viewNormal, in vec3 viewPos, in vec2 sampleUv, inout vec3 denoised, inout float totalWeight) {\n			vec4 sampleTexel = textureLod(tDiffuse, sampleUv, 0.0);\n			float sampleDepth = getDepth(sampleUv);\n			vec3 sampleNormal = getViewNormal(sampleUv);\n			vec3 neighborColor = sampleTexel.rgb;\n			vec3 viewPosSample = getViewPosition(sampleUv, sampleDepth);\n\n			float normalDiff = dot(viewNormal, sampleNormal);\n			float normalSimilarity = pow(max(normalDiff, 0.), normalPhi);\n			float lumaDiff = abs(getLuminance(neighborColor) - getLuminance(center));\n			float lumaSimilarity = max(1.0 - lumaDiff / lumaPhi, 0.0);\n			float depthDiff = abs(dot(viewPos - viewPosSample, viewNormal));\n			float depthSimilarity = max(1. - depthDiff / depthPhi, 0.);\n			float w = lumaSimilarity * depthSimilarity * normalSimilarity;\n\n			denoised += w * neighborColor;\n			totalWeight += w;\n		}\n\n		void main() {\n			float depth = getDepth(vUv.xy);\n			vec3 viewNormal = getViewNormal(vUv);\n			if (depth == 1. || dot(viewNormal, viewNormal) == 0.) {\n				discard;\n				return;\n			}\n			vec4 texel = textureLod(tDiffuse, vUv, 0.0);\n			vec3 center = texel.rgb;\n			vec3 viewPos = getViewPosition(vUv, depth);\n\n			vec2 noiseResolution = vec2(textureSize(tNoise, 0));\n			vec2 noiseUv = vUv * resolution / noiseResolution;\n			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);\n      		vec2 noiseVec = vec2(sin(noiseTexel[index % 4] * 2. * PI), cos(noiseTexel[index % 4] * 2. * PI));\n    		mat2 rotationMatrix = mat2(noiseVec.x, -noiseVec.y, noiseVec.x, noiseVec.y);\n\n			float totalWeight = 1.0;\n			vec3 denoised = texel.rgb;\n			for (int i = 0; i < SAMPLES; i++) {\n				vec3 sampleDir = poissonDisk[i];\n				vec2 offset = rotationMatrix * (sampleDir.xy * (1. + sampleDir.z * (radius - 1.)) / resolution);\n				vec2 sampleUv = vUv + offset;\n				denoiseSample(center, viewNormal, viewPos, sampleUv, denoised, totalWeight);\n			}\n\n			if (totalWeight > 0.) {\n				denoised /= totalWeight;\n			}\n			gl_FragColor = FRAGMENT_OUTPUT;\n		}"
};
function Rn(e, t, n) {
	let r = zn(e, t, n), i = "vec3[SAMPLES](";
	for (let t = 0; t < e; t++) {
		let n = r[t];
		i += `vec3(${n.x}, ${n.y}, ${n.z})${t < e - 1 ? "," : ")"}`;
	}
	return i;
}
function zn(e, t, n) {
	let r = [];
	for (let i = 0; i < e; i++) {
		let a = 2 * Math.PI * t * i / e, o = (i / (e - 1)) ** n;
		r.push(new C(Math.cos(a), Math.sin(a), o));
	}
	return r;
}
// node_modules/three/examples/jsm/math/SimplexNoise.js
var Bn = class {
	constructor(e = Math) {
		this.grad3 = [
			[
				1,
				1,
				0
			],
			[
				-1,
				1,
				0
			],
			[
				1,
				-1,
				0
			],
			[
				-1,
				-1,
				0
			],
			[
				1,
				0,
				1
			],
			[
				-1,
				0,
				1
			],
			[
				1,
				0,
				-1
			],
			[
				-1,
				0,
				-1
			],
			[
				0,
				1,
				1
			],
			[
				0,
				-1,
				1
			],
			[
				0,
				1,
				-1
			],
			[
				0,
				-1,
				-1
			]
		], this.grad4 = [
			[
				0,
				1,
				1,
				1
			],
			[
				0,
				1,
				1,
				-1
			],
			[
				0,
				1,
				-1,
				1
			],
			[
				0,
				1,
				-1,
				-1
			],
			[
				0,
				-1,
				1,
				1
			],
			[
				0,
				-1,
				1,
				-1
			],
			[
				0,
				-1,
				-1,
				1
			],
			[
				0,
				-1,
				-1,
				-1
			],
			[
				1,
				0,
				1,
				1
			],
			[
				1,
				0,
				1,
				-1
			],
			[
				1,
				0,
				-1,
				1
			],
			[
				1,
				0,
				-1,
				-1
			],
			[
				-1,
				0,
				1,
				1
			],
			[
				-1,
				0,
				1,
				-1
			],
			[
				-1,
				0,
				-1,
				1
			],
			[
				-1,
				0,
				-1,
				-1
			],
			[
				1,
				1,
				0,
				1
			],
			[
				1,
				1,
				0,
				-1
			],
			[
				1,
				-1,
				0,
				1
			],
			[
				1,
				-1,
				0,
				-1
			],
			[
				-1,
				1,
				0,
				1
			],
			[
				-1,
				1,
				0,
				-1
			],
			[
				-1,
				-1,
				0,
				1
			],
			[
				-1,
				-1,
				0,
				-1
			],
			[
				1,
				1,
				1,
				0
			],
			[
				1,
				1,
				-1,
				0
			],
			[
				1,
				-1,
				1,
				0
			],
			[
				1,
				-1,
				-1,
				0
			],
			[
				-1,
				1,
				1,
				0
			],
			[
				-1,
				1,
				-1,
				0
			],
			[
				-1,
				-1,
				1,
				0
			],
			[
				-1,
				-1,
				-1,
				0
			]
		], this.p = [];
		for (let t = 0; t < 256; t++) this.p[t] = Math.floor(e.random() * 256);
		this.perm = [];
		for (let e = 0; e < 512; e++) this.perm[e] = this.p[e & 255];
		this.simplex = [
			[
				0,
				1,
				2,
				3
			],
			[
				0,
				1,
				3,
				2
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				2,
				3,
				1
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				1,
				2,
				3,
				0
			],
			[
				0,
				2,
				1,
				3
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				3,
				1,
				2
			],
			[
				0,
				3,
				2,
				1
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				1,
				3,
				2,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				1,
				2,
				0,
				3
			],
			[
				0,
				0,
				0,
				0
			],
			[
				1,
				3,
				0,
				2
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				2,
				3,
				0,
				1
			],
			[
				2,
				3,
				1,
				0
			],
			[
				1,
				0,
				2,
				3
			],
			[
				1,
				0,
				3,
				2
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				2,
				0,
				3,
				1
			],
			[
				0,
				0,
				0,
				0
			],
			[
				2,
				1,
				3,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				2,
				0,
				1,
				3
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				3,
				0,
				1,
				2
			],
			[
				3,
				0,
				2,
				1
			],
			[
				0,
				0,
				0,
				0
			],
			[
				3,
				1,
				2,
				0
			],
			[
				2,
				1,
				0,
				3
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				0,
				0,
				0,
				0
			],
			[
				3,
				1,
				0,
				2
			],
			[
				0,
				0,
				0,
				0
			],
			[
				3,
				2,
				0,
				1
			],
			[
				3,
				2,
				1,
				0
			]
		];
	}
	noise(e, t) {
		let n, r, i, a = .5 * (Math.sqrt(3) - 1), o = (e + t) * a, s = Math.floor(e + o), c = Math.floor(t + o), l = (3 - Math.sqrt(3)) / 6, u = (s + c) * l, d = s - u, f = c - u, p = e - d, m = t - f, h, g;
		p > m ? (h = 1, g = 0) : (h = 0, g = 1);
		let _ = p - h + l, v = m - g + l, y = p - 1 + 2 * l, b = m - 1 + 2 * l, x = s & 255, S = c & 255, C = this.perm[x + this.perm[S]] % 12, w = this.perm[x + h + this.perm[S + g]] % 12, T = this.perm[x + 1 + this.perm[S + 1]] % 12, E = .5 - p * p - m * m;
		E < 0 ? n = 0 : (E *= E, n = E * E * this._dot(this.grad3[C], p, m));
		let D = .5 - _ * _ - v * v;
		D < 0 ? r = 0 : (D *= D, r = D * D * this._dot(this.grad3[w], _, v));
		let ee = .5 - y * y - b * b;
		return ee < 0 ? i = 0 : (ee *= ee, i = ee * ee * this._dot(this.grad3[T], y, b)), 70 * (n + r + i);
	}
	noise3d(e, t, n) {
		let r, i, a, o, s = (e + t + n) * (1 / 3), c = Math.floor(e + s), l = Math.floor(t + s), u = Math.floor(n + s), d = 1 / 6, f = (c + l + u) * d, p = c - f, m = l - f, h = u - f, g = e - p, _ = t - m, v = n - h, y, b, x, S, C, w;
		g >= _ ? _ >= v ? (y = 1, b = 0, x = 0, S = 1, C = 1, w = 0) : g >= v ? (y = 1, b = 0, x = 0, S = 1, C = 0, w = 1) : (y = 0, b = 0, x = 1, S = 1, C = 0, w = 1) : _ < v ? (y = 0, b = 0, x = 1, S = 0, C = 1, w = 1) : g < v ? (y = 0, b = 1, x = 0, S = 0, C = 1, w = 1) : (y = 0, b = 1, x = 0, S = 1, C = 1, w = 0);
		let T = g - y + d, E = _ - b + d, D = v - x + d, ee = g - S + 2 * d, te = _ - C + 2 * d, ne = v - w + 2 * d, O = g - 1 + 3 * d, k = _ - 1 + 3 * d, A = v - 1 + 3 * d, j = c & 255, re = l & 255, ie = u & 255, ae = this.perm[j + this.perm[re + this.perm[ie]]] % 12, oe = this.perm[j + y + this.perm[re + b + this.perm[ie + x]]] % 12, se = this.perm[j + S + this.perm[re + C + this.perm[ie + w]]] % 12, M = this.perm[j + 1 + this.perm[re + 1 + this.perm[ie + 1]]] % 12, ce = .6 - g * g - _ * _ - v * v;
		ce < 0 ? r = 0 : (ce *= ce, r = ce * ce * this._dot3(this.grad3[ae], g, _, v));
		let N = .6 - T * T - E * E - D * D;
		N < 0 ? i = 0 : (N *= N, i = N * N * this._dot3(this.grad3[oe], T, E, D));
		let le = .6 - ee * ee - te * te - ne * ne;
		le < 0 ? a = 0 : (le *= le, a = le * le * this._dot3(this.grad3[se], ee, te, ne));
		let ue = .6 - O * O - k * k - A * A;
		return ue < 0 ? o = 0 : (ue *= ue, o = ue * ue * this._dot3(this.grad3[M], O, k, A)), 32 * (r + i + a + o);
	}
	noise4d(e, t, n, r) {
		let i = this.grad4, a = this.simplex, o = this.perm, s = (Math.sqrt(5) - 1) / 4, c = (5 - Math.sqrt(5)) / 20, l, u, d, f, p, m = (e + t + n + r) * s, h = Math.floor(e + m), g = Math.floor(t + m), _ = Math.floor(n + m), v = Math.floor(r + m), y = (h + g + _ + v) * c, b = h - y, x = g - y, S = _ - y, C = v - y, w = e - b, T = t - x, E = n - S, D = r - C, ee = w > T ? 32 : 0, te = w > E ? 16 : 0, ne = T > E ? 8 : 0, O = w > D ? 4 : 0, k = T > D ? 2 : 0, A = +(E > D), j = ee + te + ne + O + k + A, re = +(a[j][0] >= 3), ie = +(a[j][1] >= 3), ae = +(a[j][2] >= 3), oe = +(a[j][3] >= 3), se = +(a[j][0] >= 2), M = +(a[j][1] >= 2), ce = +(a[j][2] >= 2), N = +(a[j][3] >= 2), le = +(a[j][0] >= 1), ue = +(a[j][1] >= 1), de = +(a[j][2] >= 1), fe = +(a[j][3] >= 1), pe = w - re + c, me = T - ie + c, he = E - ae + c, ge = D - oe + c, _e = w - se + 2 * c, ve = T - M + 2 * c, ye = E - ce + 2 * c, be = D - N + 2 * c, xe = w - le + 3 * c, P = T - ue + 3 * c, Se = E - de + 3 * c, Ce = D - fe + 3 * c, we = w - 1 + 4 * c, Te = T - 1 + 4 * c, Ee = E - 1 + 4 * c, De = D - 1 + 4 * c, Oe = h & 255, ke = g & 255, Ae = _ & 255, je = v & 255, Me = o[Oe + o[ke + o[Ae + o[je]]]] % 32, Ne = o[Oe + re + o[ke + ie + o[Ae + ae + o[je + oe]]]] % 32, Pe = o[Oe + se + o[ke + M + o[Ae + ce + o[je + N]]]] % 32, Fe = o[Oe + le + o[ke + ue + o[Ae + de + o[je + fe]]]] % 32, Ie = o[Oe + 1 + o[ke + 1 + o[Ae + 1 + o[je + 1]]]] % 32, F = .6 - w * w - T * T - E * E - D * D;
		F < 0 ? l = 0 : (F *= F, l = F * F * this._dot4(i[Me], w, T, E, D));
		let Le = .6 - pe * pe - me * me - he * he - ge * ge;
		Le < 0 ? u = 0 : (Le *= Le, u = Le * Le * this._dot4(i[Ne], pe, me, he, ge));
		let I = .6 - _e * _e - ve * ve - ye * ye - be * be;
		I < 0 ? d = 0 : (I *= I, d = I * I * this._dot4(i[Pe], _e, ve, ye, be));
		let L = .6 - xe * xe - P * P - Se * Se - Ce * Ce;
		L < 0 ? f = 0 : (L *= L, f = L * L * this._dot4(i[Fe], xe, P, Se, Ce));
		let Re = .6 - we * we - Te * Te - Ee * Ee - De * De;
		return Re < 0 ? p = 0 : (Re *= Re, p = Re * Re * this._dot4(i[Ie], we, Te, Ee, De)), 27 * (l + u + d + f + p);
	}
	_dot(e, t, n) {
		return e[0] * t + e[1] * n;
	}
	_dot3(e, t, n, r) {
		return e[0] * t + e[1] * n + e[2] * r;
	}
	_dot4(e, t, n, r, i) {
		return e[0] * t + e[1] * n + e[2] * r + e[3] * i;
	}
}, Vn = class e extends Cn {
	constructor(e, t, n = 512, r = 512, i, a, o) {
		super(), this.width = n, this.height = r, this.clear = !0, this.camera = t, this.scene = e, this.output = 0, this._renderGBuffer = !0, this._visibilityCache = [], this.blendIntensity = 1, this.pdRings = 2, this.pdRadiusExponent = 2, this.pdSamples = 16, this.gtaoNoiseTexture = Fn(), this.pdNoiseTexture = this._generateNoise(), this.gtaoRenderTarget = new Be(this.width, this.height, {
			type: p,
			depthBuffer: !1
		}), this.pdRenderTarget = this.gtaoRenderTarget.clone(), this.gtaoMaterial = new L({
			defines: Object.assign({}, Mn.defines),
			uniforms: v.clone(Mn.uniforms),
			vertexShader: Mn.vertexShader,
			fragmentShader: Mn.fragmentShader,
			blending: 0,
			depthTest: !1,
			depthWrite: !1
		}), this.gtaoMaterial.defines.PERSPECTIVE_CAMERA = +!!this.camera.isPerspectiveCamera, this.gtaoMaterial.uniforms.tNoise.value = this.gtaoNoiseTexture, this.gtaoMaterial.uniforms.resolution.value.set(this.width, this.height), this.gtaoMaterial.uniforms.cameraNear.value = this.camera.near, this.gtaoMaterial.uniforms.cameraFar.value = this.camera.far, this.normalMaterial = new x(), this.normalMaterial.blending = 0, this.pdMaterial = new L({
			defines: Object.assign({}, Ln.defines),
			uniforms: v.clone(Ln.uniforms),
			vertexShader: Ln.vertexShader,
			fragmentShader: Ln.fragmentShader,
			depthTest: !1,
			depthWrite: !1
		}), this.pdMaterial.uniforms.tDiffuse.value = this.gtaoRenderTarget.texture, this.pdMaterial.uniforms.tNoise.value = this.pdNoiseTexture, this.pdMaterial.uniforms.resolution.value.set(this.width, this.height), this.pdMaterial.uniforms.lumaPhi.value = 10, this.pdMaterial.uniforms.depthPhi.value = 2, this.pdMaterial.uniforms.normalPhi.value = 3, this.pdMaterial.uniforms.radius.value = 8, this.depthRenderMaterial = new L({
			defines: Object.assign({}, Nn.defines),
			uniforms: v.clone(Nn.uniforms),
			vertexShader: Nn.vertexShader,
			fragmentShader: Nn.fragmentShader,
			blending: 0
		}), this.depthRenderMaterial.uniforms.cameraNear.value = this.camera.near, this.depthRenderMaterial.uniforms.cameraFar.value = this.camera.far, this.copyMaterial = new L({
			uniforms: v.clone(Sn.uniforms),
			vertexShader: Sn.vertexShader,
			fragmentShader: Sn.fragmentShader,
			transparent: !0,
			depthTest: !1,
			depthWrite: !1,
			blendSrc: 208,
			blendDst: 200,
			blendEquation: 100,
			blendSrcAlpha: 206,
			blendDstAlpha: 200,
			blendEquationAlpha: 100
		}), this.blendMaterial = new L({
			uniforms: v.clone(Pn.uniforms),
			vertexShader: Pn.vertexShader,
			fragmentShader: Pn.fragmentShader,
			transparent: !0,
			depthTest: !1,
			depthWrite: !1,
			blending: 5,
			blendSrc: 208,
			blendDst: 200,
			blendEquation: 100,
			blendSrcAlpha: 206,
			blendDstAlpha: 200,
			blendEquationAlpha: 100
		}), this._fsQuad = new En(null), this._originalClearColor = new I(), this.setGBuffer(i ? i.depthTexture : void 0, i ? i.normalTexture : void 0), a !== void 0 && this.updateGtaoMaterial(a), o !== void 0 && this.updatePdMaterial(o);
	}
	setSize(e, t) {
		this.width = e, this.height = t, this.gtaoRenderTarget.setSize(e, t), this.normalRenderTarget && this.normalRenderTarget.setSize(e, t), this.pdRenderTarget.setSize(e, t), this.gtaoMaterial.uniforms.resolution.value.set(e, t), this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix), this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse), this.pdMaterial.uniforms.resolution.value.set(e, t), this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse);
	}
	dispose() {
		this.gtaoNoiseTexture.dispose(), this.pdNoiseTexture.dispose(), this.normalRenderTarget && this.normalRenderTarget.dispose(), this.gtaoRenderTarget.dispose(), this.pdRenderTarget.dispose(), this.normalMaterial.dispose(), this.pdMaterial.dispose(), this.copyMaterial.dispose(), this.depthRenderMaterial.dispose(), this._fsQuad.dispose();
	}
	get gtaoMap() {
		return this.pdRenderTarget.texture;
	}
	setGBuffer(e, t) {
		if (e !== void 0) this.depthTexture = e, this.normalTexture = t, this._renderGBuffer = !1;
		else {
			if (this.normalRenderTarget === void 0) {
				let e = new y();
				e.format = a, e.type = c, this.normalRenderTarget = new Be(this.width, this.height, {
					minFilter: we,
					magFilter: we,
					type: p,
					depthTexture: e
				});
			}
			this.depthTexture = this.normalRenderTarget.depthTexture, this.normalTexture = this.normalRenderTarget.texture, this._renderGBuffer = !0;
		}
		let n = +!!this.normalTexture;
		this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE = n, this.gtaoMaterial.needsUpdate = !0, this.gtaoMaterial.uniforms.tNormal.value = this.normalTexture, this.gtaoMaterial.uniforms.tDepth.value = this.depthTexture, this.pdMaterial.defines.NORMAL_VECTOR_TYPE = n, this.pdMaterial.needsUpdate = !0, this.pdMaterial.uniforms.tNormal.value = this.normalTexture, this.pdMaterial.uniforms.tDepth.value = this.depthTexture, this.depthRenderMaterial.uniforms.tDepth.value = this.depthTexture;
	}
	setSceneClipBox(e) {
		e ? (this.gtaoMaterial.needsUpdate = this.gtaoMaterial.defines.SCENE_CLIP_BOX !== 1, this.gtaoMaterial.defines.SCENE_CLIP_BOX = 1, this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min), this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)) : (this.gtaoMaterial.needsUpdate = this.gtaoMaterial.defines.SCENE_CLIP_BOX === 0, this.gtaoMaterial.defines.SCENE_CLIP_BOX = 0);
	}
	updateGtaoMaterial(e) {
		e.radius !== void 0 && (this.gtaoMaterial.uniforms.radius.value = e.radius), e.distanceExponent !== void 0 && (this.gtaoMaterial.uniforms.distanceExponent.value = e.distanceExponent), e.thickness !== void 0 && (this.gtaoMaterial.uniforms.thickness.value = e.thickness), e.distanceFallOff !== void 0 && (this.gtaoMaterial.uniforms.distanceFallOff.value = e.distanceFallOff, this.gtaoMaterial.needsUpdate = !0), e.scale !== void 0 && (this.gtaoMaterial.uniforms.scale.value = e.scale), e.samples !== void 0 && e.samples !== this.gtaoMaterial.defines.SAMPLES && (this.gtaoMaterial.defines.SAMPLES = e.samples, this.gtaoMaterial.needsUpdate = !0), e.screenSpaceRadius !== void 0 && +!!e.screenSpaceRadius !== this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS && (this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS = +!!e.screenSpaceRadius, this.gtaoMaterial.needsUpdate = !0);
	}
	updatePdMaterial(e) {
		let t = !1;
		e.lumaPhi !== void 0 && (this.pdMaterial.uniforms.lumaPhi.value = e.lumaPhi), e.depthPhi !== void 0 && (this.pdMaterial.uniforms.depthPhi.value = e.depthPhi), e.normalPhi !== void 0 && (this.pdMaterial.uniforms.normalPhi.value = e.normalPhi), e.radius !== void 0 && e.radius !== this.radius && (this.pdMaterial.uniforms.radius.value = e.radius), e.radiusExponent !== void 0 && e.radiusExponent !== this.pdRadiusExponent && (this.pdRadiusExponent = e.radiusExponent, t = !0), e.rings !== void 0 && e.rings !== this.pdRings && (this.pdRings = e.rings, t = !0), e.samples !== void 0 && e.samples !== this.pdSamples && (this.pdSamples = e.samples, t = !0), t && (this.pdMaterial.defines.SAMPLES = this.pdSamples, this.pdMaterial.defines.SAMPLE_VECTORS = Rn(this.pdSamples, this.pdRings, this.pdRadiusExponent), this.pdMaterial.needsUpdate = !0);
	}
	render(t, n, r) {
		switch (this._renderGBuffer && (this._overrideVisibility(), this._renderOverride(t, this.normalMaterial, this.normalRenderTarget, 7829503, 1), this._restoreVisibility()), this.gtaoMaterial.uniforms.cameraNear.value = this.camera.near, this.gtaoMaterial.uniforms.cameraFar.value = this.camera.far, this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix), this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse), this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld), this._renderPass(t, this.gtaoMaterial, this.gtaoRenderTarget, 0xffffff, 1), this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse), this._renderPass(t, this.pdMaterial, this.pdRenderTarget, 0xffffff, 1), this.output) {
			case e.OUTPUT.Off: break;
			case e.OUTPUT.Diffuse:
				this.copyMaterial.uniforms.tDiffuse.value = r.texture, this.copyMaterial.blending = 0, this._renderPass(t, this.copyMaterial, this.renderToScreen ? null : n);
				break;
			case e.OUTPUT.AO:
				this.copyMaterial.uniforms.tDiffuse.value = this.gtaoRenderTarget.texture, this.copyMaterial.blending = 0, this._renderPass(t, this.copyMaterial, this.renderToScreen ? null : n);
				break;
			case e.OUTPUT.Denoise:
				this.copyMaterial.uniforms.tDiffuse.value = this.pdRenderTarget.texture, this.copyMaterial.blending = 0, this._renderPass(t, this.copyMaterial, this.renderToScreen ? null : n);
				break;
			case e.OUTPUT.Depth:
				this.depthRenderMaterial.uniforms.cameraNear.value = this.camera.near, this.depthRenderMaterial.uniforms.cameraFar.value = this.camera.far, this._renderPass(t, this.depthRenderMaterial, this.renderToScreen ? null : n);
				break;
			case e.OUTPUT.Normal:
				this.copyMaterial.uniforms.tDiffuse.value = this.normalTexture || null, this.copyMaterial.blending = 0, this._renderPass(t, this.copyMaterial, this.renderToScreen ? null : n);
				break;
			case e.OUTPUT.Default:
				this.copyMaterial.uniforms.tDiffuse.value = r.texture, this.copyMaterial.blending = 0, this._renderPass(t, this.copyMaterial, this.renderToScreen ? null : n), this.blendMaterial.uniforms.intensity.value = this.blendIntensity, this.blendMaterial.uniforms.tDiffuse.value = this.pdRenderTarget.texture, this._renderPass(t, this.blendMaterial, this.renderToScreen ? null : n);
				break;
			default: console.warn("THREE.GTAOPass: Unknown output type.");
		}
	}
	_renderPass(e, t, n, r, i) {
		e.getClearColor(this._originalClearColor);
		let a = e.getClearAlpha(), o = e.autoClear;
		e.setRenderTarget(n), e.autoClear = !1, r != null && (e.setClearColor(r), e.setClearAlpha(i || 0), e.clear()), this._fsQuad.material = t, this._fsQuad.render(e), e.autoClear = o, e.setClearColor(this._originalClearColor), e.setClearAlpha(a);
	}
	_renderOverride(e, t, n, r, i) {
		e.getClearColor(this._originalClearColor);
		let a = e.getClearAlpha(), o = e.autoClear;
		e.setRenderTarget(n), e.autoClear = !1, r = t.clearColor || r, i = t.clearAlpha || i, r != null && (e.setClearColor(r), e.setClearAlpha(i || 0), e.clear()), this.scene.overrideMaterial = t, e.render(this.scene, this.camera), this.scene.overrideMaterial = null, e.autoClear = o, e.setClearColor(this._originalClearColor), e.setClearAlpha(a);
	}
	_overrideVisibility() {
		let e = this.scene, t = this._visibilityCache;
		e.traverse(function(e) {
			(e.isPoints || e.isLine || e.isLine2) && e.visible && (e.visible = !1, t.push(e));
		});
	}
	_restoreVisibility() {
		let e = this._visibilityCache;
		for (let t = 0; t < e.length; t++) e[t].visible = !0;
		e.length = 0;
	}
	_generateNoise(e = 64) {
		let t = new Bn(), n = e * e * 4, r = new Uint8Array(n);
		for (let n = 0; n < e; n++) for (let i = 0; i < e; i++) {
			let a = n, o = i;
			r[(n * e + i) * 4] = (t.noise(a, o) * .5 + .5) * 255, r[(n * e + i) * 4 + 1] = (t.noise(a + e, o) * .5 + .5) * 255, r[(n * e + i) * 4 + 2] = (t.noise(a, o + e) * .5 + .5) * 255, r[(n * e + i) * 4 + 3] = (t.noise(a + e, o + e) * .5 + .5) * 255;
		}
		let i = new E(r, e, e, Oe, b);
		return i.wrapS = re, i.wrapT = re, i.needsUpdate = !0, i;
	}
};
Vn.OUTPUT = {
	Off: -1,
	Default: 0,
	Diffuse: 1,
	Depth: 2,
	Normal: 3,
	AO: 4,
	Denoise: 5
};
// node_modules/three/examples/jsm/shaders/OutputShader.js
var Hn = {
	name: "OutputShader",
	uniforms: {
		tDiffuse: { value: null },
		toneMappingExposure: { value: 1 }
	},
	vertexShader: "\n		precision highp float;\n\n		uniform mat4 modelViewMatrix;\n		uniform mat4 projectionMatrix;\n\n		attribute vec3 position;\n		attribute vec2 uv;\n\n		varying vec2 vUv;\n\n		void main() {\n\n			vUv = uv;\n			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n\n		}",
	fragmentShader: "\n\n		precision highp float;\n\n		uniform sampler2D tDiffuse;\n\n		#include <tonemapping_pars_fragment>\n		#include <colorspace_pars_fragment>\n\n		varying vec2 vUv;\n\n		void main() {\n\n			gl_FragColor = texture2D( tDiffuse, vUv );\n\n			// tone mapping\n\n			#ifdef LINEAR_TONE_MAPPING\n\n				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );\n\n			#elif defined( REINHARD_TONE_MAPPING )\n\n				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );\n\n			#elif defined( CINEON_TONE_MAPPING )\n\n				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );\n\n			#elif defined( ACES_FILMIC_TONE_MAPPING )\n\n				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );\n\n			#elif defined( AGX_TONE_MAPPING )\n\n				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );\n\n			#elif defined( NEUTRAL_TONE_MAPPING )\n\n				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );\n\n			#elif defined( CUSTOM_TONE_MAPPING )\n\n				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );\n\n			#endif\n\n			// color space\n\n			#ifdef SRGB_TRANSFER\n\n				gl_FragColor = sRGBTransferOETF( gl_FragColor );\n\n			#endif\n\n		}"
}, Un = class extends Cn {
	constructor() {
		super(), this.isOutputPass = !0, this.uniforms = v.clone(Hn.uniforms), this.material = new Se({
			name: Hn.name,
			uniforms: this.uniforms,
			vertexShader: Hn.vertexShader,
			fragmentShader: Hn.fragmentShader
		}), this._fsQuad = new En(this.material), this._outputColorSpace = null, this._toneMapping = null;
	}
	render(e, t, n) {
		this.uniforms.tDiffuse.value = n.texture, this.uniforms.toneMappingExposure.value = e.toneMappingExposure, (this._outputColorSpace !== e.outputColorSpace || this._toneMapping !== e.toneMapping) && (this._outputColorSpace = e.outputColorSpace, this._toneMapping = e.toneMapping, this.material.defines = {}, w.getTransfer(this._outputColorSpace) === "srgb" && (this.material.defines.SRGB_TRANSFER = ""), this._toneMapping === 1 ? this.material.defines.LINEAR_TONE_MAPPING = "" : this._toneMapping === 2 ? this.material.defines.REINHARD_TONE_MAPPING = "" : this._toneMapping === 3 ? this.material.defines.CINEON_TONE_MAPPING = "" : this._toneMapping === 4 ? this.material.defines.ACES_FILMIC_TONE_MAPPING = "" : this._toneMapping === 6 ? this.material.defines.AGX_TONE_MAPPING = "" : this._toneMapping === 7 ? this.material.defines.NEUTRAL_TONE_MAPPING = "" : this._toneMapping === 5 && (this.material.defines.CUSTOM_TONE_MAPPING = ""), this.material.needsUpdate = !0), this.renderToScreen === !0 ? (e.setRenderTarget(null), this._fsQuad.render(e)) : (e.setRenderTarget(t), this.clear && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil), this._fsQuad.render(e));
	}
	dispose() {
		this.material.dispose(), this._fsQuad.dispose();
	}
}, Wn = {
	name: "FXAAShader",
	uniforms: {
		tDiffuse: { value: null },
		resolution: { value: new m(1 / 1024, 1 / 512) }
	},
	vertexShader: "\n\n		varying vec2 vUv;\n\n		void main() {\n\n			vUv = uv;\n			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n\n		}",
	fragmentShader: "\n\n		uniform sampler2D tDiffuse;\n		uniform vec2 resolution;\n		varying vec2 vUv;\n\n		#define EDGE_STEP_COUNT 6\n		#define EDGE_GUESS 8.0\n		#define EDGE_STEPS 1.0, 1.5, 2.0, 2.0, 2.0, 4.0\n		const float edgeSteps[EDGE_STEP_COUNT] = float[EDGE_STEP_COUNT]( EDGE_STEPS );\n\n		float _ContrastThreshold = 0.0312;\n		float _RelativeThreshold = 0.063;\n		float _SubpixelBlending = 1.0;\n\n		vec4 Sample( sampler2D  tex2D, vec2 uv ) {\n\n			return texture( tex2D, uv );\n\n		}\n\n		float SampleLuminance( sampler2D tex2D, vec2 uv ) {\n\n			return dot( Sample( tex2D, uv ).rgb, vec3( 0.3, 0.59, 0.11 ) );\n\n		}\n\n		float SampleLuminance( sampler2D tex2D, vec2 texSize, vec2 uv, float uOffset, float vOffset ) {\n\n			uv += texSize * vec2(uOffset, vOffset);\n			return SampleLuminance(tex2D, uv);\n\n		}\n\n		struct LuminanceData {\n\n			float m, n, e, s, w;\n			float ne, nw, se, sw;\n			float highest, lowest, contrast;\n\n		};\n\n		LuminanceData SampleLuminanceNeighborhood( sampler2D tex2D, vec2 texSize, vec2 uv ) {\n\n			LuminanceData l;\n			l.m = SampleLuminance( tex2D, uv );\n			l.n = SampleLuminance( tex2D, texSize, uv,  0.0,  1.0 );\n			l.e = SampleLuminance( tex2D, texSize, uv,  1.0,  0.0 );\n			l.s = SampleLuminance( tex2D, texSize, uv,  0.0, -1.0 );\n			l.w = SampleLuminance( tex2D, texSize, uv, -1.0,  0.0 );\n\n			l.ne = SampleLuminance( tex2D, texSize, uv,  1.0,  1.0 );\n			l.nw = SampleLuminance( tex2D, texSize, uv, -1.0,  1.0 );\n			l.se = SampleLuminance( tex2D, texSize, uv,  1.0, -1.0 );\n			l.sw = SampleLuminance( tex2D, texSize, uv, -1.0, -1.0 );\n\n			l.highest = max( max( max( max( l.n, l.e ), l.s ), l.w ), l.m );\n			l.lowest = min( min( min( min( l.n, l.e ), l.s ), l.w ), l.m );\n			l.contrast = l.highest - l.lowest;\n			return l;\n\n		}\n\n		bool ShouldSkipPixel( LuminanceData l ) {\n\n			float threshold = max( _ContrastThreshold, _RelativeThreshold * l.highest );\n			return l.contrast < threshold;\n\n		}\n\n		float DeterminePixelBlendFactor( LuminanceData l ) {\n\n			float f = 2.0 * ( l.n + l.e + l.s + l.w );\n			f += l.ne + l.nw + l.se + l.sw;\n			f *= 1.0 / 12.0;\n			f = abs( f - l.m );\n			f = clamp( f / l.contrast, 0.0, 1.0 );\n\n			float blendFactor = smoothstep( 0.0, 1.0, f );\n			return blendFactor * blendFactor * _SubpixelBlending;\n\n		}\n\n		struct EdgeData {\n\n			bool isHorizontal;\n			float pixelStep;\n			float oppositeLuminance, gradient;\n\n		};\n\n		EdgeData DetermineEdge( vec2 texSize, LuminanceData l ) {\n\n			EdgeData e;\n			float horizontal =\n				abs( l.n + l.s - 2.0 * l.m ) * 2.0 +\n				abs( l.ne + l.se - 2.0 * l.e ) +\n				abs( l.nw + l.sw - 2.0 * l.w );\n			float vertical =\n				abs( l.e + l.w - 2.0 * l.m ) * 2.0 +\n				abs( l.ne + l.nw - 2.0 * l.n ) +\n				abs( l.se + l.sw - 2.0 * l.s );\n			e.isHorizontal = horizontal >= vertical;\n\n			float pLuminance = e.isHorizontal ? l.n : l.e;\n			float nLuminance = e.isHorizontal ? l.s : l.w;\n			float pGradient = abs( pLuminance - l.m );\n			float nGradient = abs( nLuminance - l.m );\n\n			e.pixelStep = e.isHorizontal ? texSize.y : texSize.x;\n\n			if (pGradient < nGradient) {\n\n				e.pixelStep = -e.pixelStep;\n				e.oppositeLuminance = nLuminance;\n				e.gradient = nGradient;\n\n			} else {\n\n				e.oppositeLuminance = pLuminance;\n				e.gradient = pGradient;\n\n			}\n\n			return e;\n\n		}\n\n		float DetermineEdgeBlendFactor( sampler2D  tex2D, vec2 texSize, LuminanceData l, EdgeData e, vec2 uv ) {\n\n			vec2 uvEdge = uv;\n			vec2 edgeStep;\n			if (e.isHorizontal) {\n\n				uvEdge.y += e.pixelStep * 0.5;\n				edgeStep = vec2( texSize.x, 0.0 );\n\n			} else {\n\n				uvEdge.x += e.pixelStep * 0.5;\n				edgeStep = vec2( 0.0, texSize.y );\n\n			}\n\n			float edgeLuminance = ( l.m + e.oppositeLuminance ) * 0.5;\n			float gradientThreshold = e.gradient * 0.25;\n\n			vec2 puv = uvEdge + edgeStep * edgeSteps[0];\n			float pLuminanceDelta = SampleLuminance( tex2D, puv ) - edgeLuminance;\n			bool pAtEnd = abs( pLuminanceDelta ) >= gradientThreshold;\n\n			for ( int i = 1; i < EDGE_STEP_COUNT && !pAtEnd; i++ ) {\n\n				puv += edgeStep * edgeSteps[i];\n				pLuminanceDelta = SampleLuminance( tex2D, puv ) - edgeLuminance;\n				pAtEnd = abs( pLuminanceDelta ) >= gradientThreshold;\n\n			}\n\n			if ( !pAtEnd ) {\n\n				puv += edgeStep * EDGE_GUESS;\n\n			}\n\n			vec2 nuv = uvEdge - edgeStep * edgeSteps[0];\n			float nLuminanceDelta = SampleLuminance( tex2D, nuv ) - edgeLuminance;\n			bool nAtEnd = abs( nLuminanceDelta ) >= gradientThreshold;\n\n			for ( int i = 1; i < EDGE_STEP_COUNT && !nAtEnd; i++ ) {\n\n				nuv -= edgeStep * edgeSteps[i];\n				nLuminanceDelta = SampleLuminance( tex2D, nuv ) - edgeLuminance;\n				nAtEnd = abs( nLuminanceDelta ) >= gradientThreshold;\n\n			}\n\n			if ( !nAtEnd ) {\n\n				nuv -= edgeStep * EDGE_GUESS;\n\n			}\n\n			float pDistance, nDistance;\n			if ( e.isHorizontal ) {\n\n				pDistance = puv.x - uv.x;\n				nDistance = uv.x - nuv.x;\n\n			} else {\n\n				pDistance = puv.y - uv.y;\n				nDistance = uv.y - nuv.y;\n\n			}\n\n			float shortestDistance;\n			bool deltaSign;\n			if ( pDistance <= nDistance ) {\n\n				shortestDistance = pDistance;\n				deltaSign = pLuminanceDelta >= 0.0;\n\n			} else {\n\n				shortestDistance = nDistance;\n				deltaSign = nLuminanceDelta >= 0.0;\n\n			}\n\n			if ( deltaSign == ( l.m - edgeLuminance >= 0.0 ) ) {\n\n				return 0.0;\n\n			}\n\n			return 0.5 - shortestDistance / ( pDistance + nDistance );\n\n		}\n\n		vec4 ApplyFXAA( sampler2D  tex2D, vec2 texSize, vec2 uv ) {\n\n			LuminanceData luminance = SampleLuminanceNeighborhood( tex2D, texSize, uv );\n			if ( ShouldSkipPixel( luminance ) ) {\n\n				return Sample( tex2D, uv );\n\n			}\n\n			float pixelBlend = DeterminePixelBlendFactor( luminance );\n			EdgeData edge = DetermineEdge( texSize, luminance );\n			float edgeBlend = DetermineEdgeBlendFactor( tex2D, texSize, luminance, edge, uv );\n			float finalBlend = max( pixelBlend, edgeBlend );\n\n			if (edge.isHorizontal) {\n\n				uv.y += edge.pixelStep * finalBlend;\n\n			} else {\n\n				uv.x += edge.pixelStep * finalBlend;\n\n			}\n\n			return Sample( tex2D, uv );\n\n		}\n\n		void main() {\n\n			gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );\n\n		}"
}, Gn = class {
	renderer;
	composer;
	pass;
	samples = 0;
	availableSamples = 0;
	width = 1;
	height = 1;
	constructor(e, t) {
		this.renderer = e, this.composer = t, this.pass = new Dn({
			...Wn,
			fragmentShader: Wn.fragmentShader.replace("float _SubpixelBlending = 1.0;", "float _SubpixelBlending = 0.45;")
		}), this.pass.material.blending = 0, this.composer.addPass(this.pass);
	}
	resize(e, t, n, r) {
		let i = this.renderer.getContext();
		if (i.isContextLost()) return;
		let a = i.getInternalformatParameter(i.RENDERBUFFER, i.RGBA16F, i.SAMPLES) || [];
		this.availableSamples = Math.max(0, ...Array.from(a)), this.samples = r ? 0 : Math.max(0, ...Array.from(a).filter((e) => e <= 4));
		for (let e of [this.composer.renderTarget1, this.composer.renderTarget2]) e.samples !== this.samples && (e.dispose(), e.samples = this.samples);
		this.composer.setPixelRatio(n), this.composer.setSize(e, t), this.width = Math.max(1, Math.floor(e * n)), this.height = Math.max(1, Math.floor(t * n)), this.pass.uniforms.resolution.value.set(1 / this.width, 1 / this.height);
	}
	audit() {
		return {
			fxaa: this.pass.enabled,
			samples: this.samples,
			availableSamples: this.availableSamples,
			width: this.width,
			height: this.height
		};
	}
	dispose() {
		this.pass.dispose();
	}
}, Kn = new I("#efad59"), qn = new I("#79d9f0"), Jn = new I("#434548"), Yn = new I("#ff962e"), Xn = new I("#32cfff"), Zn = 1.56, Qn = (e) => new C((e % 5 - 2) * 1.82, .12, (Math.floor(e / 5) - 1) * 2.28), $n = class {
	host;
	cards;
	art;
	renderer;
	scene = new oe();
	camera = new Ee(36, 1, .1, 80);
	fitZoom = 1;
	portraitZoom = 1;
	portraitPan = new m();
	viewportSize = new m();
	portraitHeader = 78;
	touches = /* @__PURE__ */ new Map();
	touchOrigin = new m();
	gestureCenter = new m();
	gestureDistance = 0;
	touchMoved = !1;
	tiles = [];
	seatMarks;
	markPose = new Ae();
	deviceFactory = new Xt();
	incoming = null;
	roots = [];
	raycaster = new pe();
	pickables = [];
	particles = new Bt(640);
	directional;
	glowTexture;
	geometries = [];
	materials = [];
	incomingBacking = new O(this.geometry(new M(95, 95)), this.material(new A({ color: "#132832" })));
	heldArt;
	mechanicalDraws = 0;
	observer;
	previousTime = 0;
	frame = 0;
	shadowDirty = !0;
	shadowUpdates = 0;
	scheduler = new ie((e, t) => this.tick(e, t), () => be(this.quality, this.host.clientWidth));
	reduced = !1;
	glow = !0;
	quality = "auto";
	paused = !1;
	disposed = !1;
	spawn = /* @__PURE__ */ new Map();
	flash = new xe("#ffd8a1", 0, 5, 2);
	flashUntil = 0;
	frames = [];
	active = 0;
	latest = null;
	contextExtension;
	inspection = null;
	locks;
	lockEtch;
	lockBolts;
	lockProgress = /* @__PURE__ */ new Float32Array(15);
	lockTargets = /* @__PURE__ */ new Uint8Array(15);
	fxStrength = .7;
	particlesEnabled = !0;
	pulsing = /* @__PURE__ */ new Map();
	impacts;
	activeEffects = 0;
	hemisphere;
	environment;
	edgeLights = [new xe(0xffffff, 0, 3.5, 2), new xe(0xffffff, 0, 3.5, 2)];
	sideLights = [new xe(0xffffff, 0, 5, 2), new xe(0xffffff, 0, 5, 2)];
	gunmetal = new Gt();
	composer;
	ao;
	renderPass;
	outputPass;
	antialias;
	serviceModules;
	surfaceDetails;
	chassis;
	circuitAccents;
	interfaceLevels;
	bayLighting = new gn();
	localFeedback = new xn();
	shields = new yn();
	taskLight;
	atmosphere = new zt();
	onPick = () => {};
	onFailure = () => {};
	onLayout = () => {};
	constructor(e, t, n) {
		this.host = e, this.cards = t, this.art = n, this.renderer = new le({
			antialias: !1,
			alpha: !0,
			powerPreference: je() ? "low-power" : "default"
		}), this.contextExtension = this.renderer.getContext().getExtension("WEBGL_lose_context"), this.renderer.setClearColor(0, 0), this.renderer.outputColorSpace = Ie, this.renderer.toneMapping = 4, this.renderer.toneMappingExposure = 1.2, this.renderer.shadowMap.type = 2, this.renderer.shadowMap.autoUpdate = !1, this.host.appendChild(this.renderer.domElement), this.impacts = new Wt(t, (e) => this.createBoardDevice(e)), this.scene.add(this.impacts.group), this.hemisphere = new S("#9bb6eb", "#342039", .38), this.scene.add(this.hemisphere), this.edgeLights.forEach((e, t) => {
			e.position.set(t === 0 ? -5.15 : 5.15, .42, .65), this.scene.add(e);
		}), this.environment = me(this.renderer), this.scene.environment = this.environment.texture, this.scene.environmentIntensity = .95, this.sideLights.forEach((e, t) => {
			e.position.set(t === 0 ? -5.3 : 5.3, 1.15, .5), this.scene.add(e);
		}), this.directional = new ve("#ffc392", 2.15), this.directional.position.set(-7, 5, -3.5), this.directional.castShadow = !0, this.directional.shadow.mapSize.set(2048, 2048), this.directional.shadow.camera.left = -8, this.directional.shadow.camera.right = 8, this.directional.shadow.camera.top = 6, this.directional.shadow.camera.bottom = -6, this.directional.shadow.bias = -15e-5, this.directional.shadow.normalBias = .018, this.scene.add(this.directional, this.flash, this.particles.points, this.localFeedback.group);
		let r = new ve("#20d9ff", 2.45);
		r.position.set(5, 2.4, -3), this.scene.add(r);
		let i = this.taskLight = new D("#ffce9b", 62, 18, .68, .88, 2);
		i.position.set(-4.8, 3.1, -3.7), i.target.position.set(-2.3, -.45, -1.1), i.castShadow = !0, i.shadow.mapSize.set(1024, 1024), i.shadow.camera.near = .5, i.shadow.camera.far = 18, i.shadow.bias = -3e-4, i.shadow.normalBias = .015, this.scene.add(i, i.target), this.scene.add(this.atmosphere.group), this.glowTexture = this.makeGlow(), this.makeBoard();
		let a = new O(this.geometry(new M(18, 13)), this.material(new T({
			opacity: .28,
			depthWrite: !1
		})));
		a.rotation.x = -Math.PI / 2, a.position.set(0, -1.64, 1.4), a.receiveShadow = !0, this.scene.add(a), this.chassis = new Qt(this.gunmetal), this.scene.add(this.chassis.group), this.serviceModules = new Kt(this.gunmetal), this.scene.add(this.serviceModules.group), this.circuitAccents = new $t(), this.scene.add(this.circuitAccents.group), this.interfaceLevels = new sn(this.gunmetal), this.scene.add(this.interfaceLevels.group), this.bayLighting.attach([
			...this.tiles.map((e) => e.plate),
			...this.roots,
			this.serviceModules.group,
			this.interfaceLevels.group
		]), this.renderer.transmissionResolutionScale = .5, this.composer = new An(this.renderer), this.renderPass = new jn(this.scene, this.camera), this.composer.addPass(this.renderPass), this.ao = new Vn(this.scene, this.camera, 512, 512), this.ao.updateGtaoMaterial({
			radius: .38,
			thickness: .8,
			distanceFallOff: 1,
			samples: 8
		}), this.ao.updatePdMaterial({
			radius: 5,
			samples: 8
		}), this.ao.blendIntensity = .85, this.composer.addPass(this.ao), this.outputPass = new Un(), this.composer.addPass(this.outputPass), this.antialias = new Gn(this.renderer, this.composer), this.renderer.info.autoReset = !1, this.renderer.domElement.addEventListener("pointerdown", this.touchDown), this.renderer.domElement.addEventListener("pointermove", this.touchMove), this.renderer.domElement.addEventListener("pointercancel", this.touchCancel), this.renderer.domElement.addEventListener("pointerup", this.pointer), this.renderer.domElement.addEventListener("webglcontextlost", this.lost), this.renderer.domElement.addEventListener("webglcontextrestored", this.restored), document.addEventListener("visibilitychange", this.visibility), this.observer = new ResizeObserver(() => this.resize()), this.observer.observe(e), this.resize(), this.scheduler.setPaused(document.hidden);
	}
	material(e) {
		return this.materials.push(e), e;
	}
	geometry(e) {
		return this.geometries.push(e), e;
	}
	makeGlow() {
		let e = document.createElement("canvas");
		e.width = e.height = 64;
		let t = e.getContext("2d"), n = t.createRadialGradient(32, 32, 0, 32, 32, 32);
		return n.addColorStop(0, "#ffffff99"), n.addColorStop(.25, "#ffffff44"), n.addColorStop(1, "#ffffff00"), t.fillStyle = n, t.fillRect(0, 0, 64, 64), new Fe(e);
	}
	makeBoard() {
		let e = Zt(), t = this.geometry(new h(e, {
			depth: .12,
			bevelEnabled: !0,
			bevelSegments: 4,
			steps: 1,
			bevelSize: .075,
			bevelThickness: .035
		}));
		t.rotateX(-Math.PI / 2);
		let n = new O(t, [this.material(this.gunmetal.make("#242628", .77)), this.material(this.gunmetal.make("#8b9297", .36, .89))]);
		n.position.y = -.16, n.castShadow = n.receiveShadow = !0, this.scene.add(n), this.roots.push(n);
		let r = new i(), a = .83, c = 1.04;
		r.moveTo(-.71, -1.04), r.lineTo(.71, -1.04), r.lineTo(a, -.92), r.lineTo(a, .92), r.lineTo(.71, c), r.lineTo(-.71, c), r.lineTo(-.83, .92), r.lineTo(-.83, -.92), r.closePath();
		let l = new ae();
		l.moveTo(-.71, -.96), l.lineTo(-.755, -.9), l.lineTo(-.755, .9), l.lineTo(-.71, .96), l.lineTo(.71, .96), l.lineTo(.755, .9), l.lineTo(.755, -.9), l.lineTo(.71, -.96), l.closePath(), r.holes.push(l), this.scene.add(this.bayLighting.extendWalls(l, Zn)), this.surfaceDetails = new qt(this.gunmetal, r, () => this.invalidate(!1)), this.scene.add(this.surfaceDetails.group);
		let d = this.geometry(new h(r, {
			depth: Zn,
			bevelEnabled: !0,
			bevelSegments: 3,
			steps: 1,
			bevelSize: .025,
			bevelThickness: .025
		}));
		d.rotateX(-Math.PI / 2);
		let f = this.geometry(new de());
		f.setAttribute("position", new _([
			0,
			0,
			-.14,
			.15,
			0,
			0,
			0,
			0,
			.14
		], 3)), this.seatMarks = new ze(f, this.material(new A({
			color: "#ffffff",
			side: 2,
			toneMapped: !1
		})), 15), this.seatMarks.count = 0, this.seatMarks.frustumCulled = !1, this.scene.add(this.seatMarks);
		let p = this.geometry(new ge(d)), m = this.geometry(new M(1.68, 2.1));
		m.rotateX(-Math.PI / 2);
		let g = this.material(new A({ visible: !1 })), v = new i(), y = .75, b = .99;
		v.moveTo(-.665, -.99), v.lineTo(.665, -.99), v.lineTo(y, -.905), v.lineTo(y, .905), v.lineTo(.665, b), v.lineTo(-.665, b), v.lineTo(-.75, .905), v.lineTo(-.75, -.905), v.closePath();
		let x = this.geometry(new h(v, {
			depth: .035,
			bevelEnabled: !0,
			bevelSize: .008,
			bevelThickness: .006,
			bevelSegments: 2,
			steps: 1
		}));
		x.rotateX(-Math.PI / 2);
		let S = this.material(new N({
			color: "#171c20",
			roughness: .94,
			metalness: .16
		}));
		for (let e = 0; e < 15; e++) {
			let t = Qn(e), n = new O(d, this.material(this.gunmetal.make("#2e3032", .77)));
			n.position.copy(t), n.position.y = -1.56, n.castShadow = n.receiveShadow = !0, n.userData.ti = e, this.scene.add(n);
			let r = new O(m, g);
			r.position.copy(t), r.position.y = .07, r.userData.ti = e, this.scene.add(r), this.pickables.push(r);
			let i = new ne(p, this.material(new ee({
				color: Jn,
				transparent: !0,
				opacity: .55,
				dashSize: .1,
				gapSize: 0
			})));
			e === 0 && i.computeLineDistances(), i.position.copy(n.position), this.scene.add(i);
			let a = new s(this.material(new o({
				map: this.glowTexture,
				color: Kn,
				transparent: !0,
				opacity: .5,
				blending: 2,
				depthWrite: !1
			})));
			a.position.copy(t), a.position.y = -.12, a.scale.set(.9, .9, 1), this.scene.add(a);
			let c = new u();
			c.position.copy(t), c.position.y = .09, c.visible = !1, this.scene.add(c);
			let l = new O(x, this.material(S.clone()));
			l.position.set(t.x, .045, t.z), l.visible = !1, l.receiveShadow = !0, l.castShadow = !0, this.scene.add(l), this.tiles.push({
				plate: n,
				rim: i,
				glow: a,
				card: c,
				cover: l,
				device: null,
				key: ""
			});
		}
		for (let e = 0; e < 3; e++) {
			let t = new O(this.geometry(new F(.025, .025, 9.3, 12)), this.material(this.gunmetal.make("#7b8389", .34, .87)));
			t.rotation.z = Math.PI / 2, t.position.set(0, .03, (e - 1) * 2.28 + 1.14), this.scene.add(t), this.roots.push(t);
		}
		this.makeMechanics();
		let C = new i();
		C.moveTo(-.065, -.14), C.lineTo(.065, -.14), C.lineTo(.09, -.115), C.lineTo(.09, .115), C.lineTo(.065, .14), C.lineTo(-.065, .14), C.lineTo(-.09, .115), C.lineTo(-.09, -.115), C.closePath();
		let w = this.geometry(new h(C, {
			depth: .045,
			bevelEnabled: !0,
			bevelSegments: 2,
			steps: 1,
			bevelSize: .008,
			bevelThickness: .005
		}));
		w.rotateX(-Math.PI / 2), w.scale(.78, 1, .86);
		let T = this.material(this.gunmetal.make("#424446", .76));
		this.locks = new ze(w, T, 60), this.locks.castShadow = !0, this.lockEtch = new ze(this.geometry(new P(.086, .003, .014)), this.material(new A({ color: "#090909" })), 60), this.lockBolts = new ze(this.geometry(new F(.017, .018, .008, 6)), this.material(this.gunmetal.make("#969b9e", .35, .9)), 120), this.scene.add(this.locks, this.lockEtch, this.lockBolts), this.updateLocks(0);
	}
	makeMechanics() {
		let e = this.material(this.gunmetal.make("#414345", .7)), t = this.material(this.gunmetal.make("#242628", .84)), n = this.material(this.gunmetal.make("#343638", .63)), r = this.material(this.gunmetal.make("#555759", .63)), i = this.material(new N({
			color: "#111213",
			metalness: .05,
			roughness: .94
		})), a = {}, o = (e, t, n, r, i = 0, o = 1, s = 1, c = 1) => {
			let l = new k().compose(new C(t, n, r), new ue().setFromAxisAngle(new C(0, 1, 0), i), new C(o, s, c));
			(a[e] ||= []).push(l);
		};
		for (let e = 0; e < 15; e++) {
			let t = Qn(e), n = t.x, r = t.z, i = r - .18;
			o("portMount", n - .47, -.62, i), o("portMount", n + .44, -.62, i);
			for (let e = 0; e < 3; e++) {
				let t = -.7 - e * .35;
				for (let i of [-1, 1]) o("underRail", n + i * .57, t - .1, r), o("crossMember", n, t - .11, r + (e % 2 ? -.65 : .68));
			}
			for (let [e, t] of [
				[-.792, -.86],
				[.792, -.86],
				[-.792, .86],
				[.792, .86]
			]) o("bolt", n + e, .065, r + t), o("screwSlot", n + e, .087, r + t, Math.PI / 4);
			for (let e = 0; e < 3; e++) o("connectorPin", n + (e - 1) * .09, -.17, r + .55);
			for (let e of [-1, 1]) {
				o("rail", n + e * .67, .095, r, 0, 1, 1, 1), o("rail", n + e * .56, .073, r - .13, 0, .55, .65, .82);
				for (let t = 0; t < 3; t++) o("clamp", n + e * .67, .105, r - .6 + t * .6);
				o("trace", n + e * .44, -.43, r + .47, e * .44, 1, 1, .6), o("trace", n + e * .3, -.58, r + .08, e * -.55, 1, 1, .5);
				for (let t = 0; t < 6; t++) {
					o("wallRib", n + e * .64, -.77, r - .67 + t * .27);
					for (let i = 0; i < 2; i++) o("wallFastener", n + e * .58, -.4 - i * .7, r - .67 + t * .27, 0);
				}
				o("piston", n + e * .48, -.63, r + .52), o("pistonShaft", n + e * .48, -.27, r + .52), o("servicePanel", n + e * .585, -.77, r - .05);
				for (let t = 0; t < 8; t++) o("panelSlot", n + e * .56, -.54 - t * .055, r - .12);
				for (let t = 0; t < 3; t++) {
					o("loom", n + e * (.44 + t * .055), -.88 - t * .055, r, e < 0 ? Math.PI : 0);
					for (let i of [-1, 1]) o("hoseCoupling", n + e * (.44 + t * .055), -.88 - t * .055, r + i * .71), o("hoseCrimp", n + e * (.44 + t * .055), -.88 - t * .055, r + i * .64);
				}
				for (let t = 0; t < 4; t++) o("loomClip", n + e * .49, -.88, r - .56 + t * .38);
			}
			o("actuator", n + .42, -.29, r - .5), o("actuatorCap", n + .42, -.17, r - .5);
			for (let e = 0; e < 6; e++) o("fin", n + .42, -.39 + e * .04, r - .5);
			o("connector", n, -.25, r + .55), o("label", n - .34, .06, r + .94);
			for (let e = 0; e < 4; e++) o("labelTick", n - .43 + e * .055, .066, r + .94);
			for (let e = 0; e < 8; e++) o("heatBank", n - .39 + e * .055, -.37 + e % 2 * .025, r + .47), o("backFin", n - .38 + e * .1, -.47, r - .69);
			for (let e = 0; e < 3; e++) {
				o("coilCore", n + .43, -.53, r + .18 - e * .31);
				for (let t = 0; t < 5; t++) o("coilRing", n + .43, -.65 + t * .06, r + .18 - e * .31);
			}
			for (let e = 0; e < 4; e++) o("cableBundle", n - .48 + e * .29, -1.18 + e % 2 * .12, r, 0, 1, 1, 1);
			o("brace", n - .3, -1.43, r, -.45), o("brace", n + .28, -1.48, r, .4), o("circuitCarrier", n + .02, -1.11, r + .64);
			for (let e = 0; e < 4; e++) {
				o("chip", n - .24 + e * .15, -1.075, r + .65);
				for (let t = 0; t < 4; t++) for (let i of [-1, 1]) o("chipLeg", n - .28 + e * .15 + t * .024, -1.055, r + .65 + i * .07);
				o("capacitor", n - .22 + e * .15, -.97, r + .78), o("terminal", n - .3 + e * .19, -.96, r - .69);
			}
		}
		[
			[
				"bolt",
				new F(.03, .032, .04, 6),
				e
			],
			[
				"screwSlot",
				new P(.04, .004, .008),
				i
			],
			[
				"connectorPin",
				new P(.035, .03, .06),
				r
			],
			[
				"rail",
				new P(.034, .025, 1.58),
				n
			],
			[
				"clamp",
				new P(.105, .05, .08),
				t
			],
			[
				"trace",
				new P(.014, .009, 1),
				n
			],
			[
				"actuator",
				new F(.095, .11, .105, 10),
				t
			],
			[
				"actuatorCap",
				new F(.058, .065, .032, 8),
				e
			],
			[
				"fin",
				new P(.24, .012, .19),
				e
			],
			[
				"connector",
				new P(.36, .025, .22),
				t
			],
			[
				"label",
				new P(.26, .008, .1),
				i
			],
			[
				"labelTick",
				new P(.012, .003, .048),
				r
			],
			[
				"wallRib",
				new P(.08, 1.46, .055),
				t
			],
			[
				"piston",
				new F(.09, .11, .7, 16),
				t
			],
			[
				"pistonShaft",
				new F(.038, .038, .5, 16),
				e
			],
			[
				"heatBank",
				new P(.028, .38, .61),
				t
			],
			[
				"backFin",
				new P(.05, .32, .23),
				e
			],
			[
				"coilCore",
				new F(.065, .065, .42, 10),
				i
			],
			[
				"coilRing",
				new _e(.085, .025, 6, 16).rotateX(Math.PI / 2),
				n
			],
			[
				"cableBundle",
				new g(new Re([
					new C(0, 0, -.75),
					new C(.11, -.13, -.35),
					new C(-.09, .08, .1),
					new C(.09, -.05, .45),
					new C(0, 0, .78)
				]), 18, .043, 7, !1),
				i
			],
			[
				"brace",
				new P(.075, .09, 1.75),
				e
			],
			[
				"underRail",
				new P(.05, .05, 1.65),
				n
			],
			[
				"crossMember",
				new P(1.1, .055, .065),
				t
			],
			[
				"servicePanel",
				new P(.025, .58, .57),
				n
			],
			[
				"panelSlot",
				new P(.029, .018, .3),
				i
			],
			[
				"wallFastener",
				new F(.025, .029, .03, 6).rotateZ(Math.PI / 2),
				e
			],
			[
				"loom",
				new g(new Re([
					new C(0, 0, -.71),
					new C(-.05, -.2, -.42),
					new C(-.08, -.27, .05),
					new C(-.03, -.12, .43),
					new C(0, 0, .71)
				]), 22, .022, 7, !1),
				i
			],
			[
				"hoseCoupling",
				new F(.043, .043, .09, 8).rotateX(Math.PI / 2),
				n
			],
			[
				"hoseCrimp",
				new _e(.028, .008, 5, 12),
				e
			],
			[
				"loomClip",
				new P(.19, .018, .035),
				e
			],
			[
				"circuitCarrier",
				new P(.77, .025, .27),
				t
			],
			[
				"chip",
				new P(.1, .045, .105),
				i
			],
			[
				"chipLeg",
				new P(.012, .01, .04),
				r
			],
			[
				"capacitor",
				new F(.028, .028, .12, 10),
				n
			],
			[
				"terminal",
				new P(.12, .06, .16),
				t
			],
			[
				"portMount",
				new P(.32, .06, .1),
				t
			]
		].forEach(([e, t, n]) => {
			this.geometry(t);
			let r = a[e], i = new ze(t, n, r.length);
			r.forEach((e, t) => i.setMatrixAt(t, e)), i.instanceMatrix.needsUpdate = !0, i.receiveShadow = !0, i.castShadow = !0, this.scene.add(i), this.roots.push(i), this.mechanicalDraws++;
		});
	}
	createBoardDevice(e) {
		let t = e.card, n = this.cards[t.cid], r = this.deviceFactory.create({
			card: n,
			image: this.art[n.id] || this.art[n.type] || this.art.unit,
			power: t.power,
			wire: t.wire || "",
			facing: t.owner === 1 ? -1 : 1,
			owner: t.owner
		}, this.isLow());
		return r.root.rotation.x = -Math.PI / 2, r.root.scale.setScalar(Jt.width / 100), r;
	}
	sync(e, t = null, n = []) {
		this.latest = {
			view: e,
			preview: t,
			legal: n
		};
		let r = t?.board || e.board;
		this.sideLights.forEach((t, n) => {
			t.color.copy(Ce(e.fighters[n])), t.intensity = this.glow ? 2.6 * this.fxStrength : 0;
		}), this.edgeLights.forEach((t, n) => {
			t.color.copy(Ce(e.fighters[n])), t.intensity = this.glow ? 1.8 * this.fxStrength : 0;
		}), this.interfaceLevels.sync(e.board, this.reduced), this.bayLighting.sync(e.board), this.seatMarks.count = 0, r.forEach((r, i) => {
			let a = e.board[i], o = a.card?.owner ?? a.owner;
			if (o === 0 || o === 1) {
				let e = o === 0, t = this.markPose, n = Qn(i);
				t.position.set(n.x + (e ? -.8 : .8), .085, n.z), t.rotation.y = e ? 0 : Math.PI, t.updateMatrix(), this.seatMarks.setColorAt(this.seatMarks.count, e ? Yn : Xn), this.seatMarks.setMatrixAt(this.seatMarks.count++, t.matrix);
			}
			let s = this.tiles[i], c = r.owner === 0 ? Kn : r.owner === 1 ? qn : Jn, l = n.includes(i), u = t?.placement === i, d = !r.card && r.owner < 0 && !l && !u;
			if (this.bayLighting.dimNeutral(i, d), this.surfaceDetails.dimNeutral(i, d), s.rim.material.gapSize = u ? .06 : 0, this.lockTargets[i] = +!!e.board[i].card, s.rim.material.color.copy(l || u ? Kn : Jn), s.rim.material.opacity = u ? .65 : l ? .4 : .035, r.card || l || u || a.owner !== 0 && a.owner !== 1 || (s.rim.material.color.copy(a.owner === 0 ? Yn : Xn), s.rim.material.opacity = .22), s.glow.visible = this.glow && !r.card && r.pawns > 0, s.glow.material.color.copy(c), s.glow.userData.baseOpacity = l || u ? .4 : .16, s.glow.material.opacity = s.glow.userData.baseOpacity, s.card.visible = !!r.card, this.shields.sync(i, s.card, !!r.card && this.cards[r.card.cid].eff?.type === "shield", !!t?.blocked?.some((e) => e.ti === i)), s.cover.visible = !!r.card && !u, r.card) {
				let e = s.cover.material, t = r.card.owner;
				e.color.set(t === 0 ? "#242320" : "#20272c"), e.emissive.set(t === 0 ? "#ff9a35" : "#36baff"), e.emissiveIntensity = this.glow ? .055 : 0, s.rim.material.color.copy(t === 0 ? Kn : qn), s.rim.material.opacity = u ? .65 : .34;
			}
			if (r.card) {
				let e = [
					r.card.cid,
					r.card.owner,
					r.card.power,
					r.card.wire || "",
					this.isLow(),
					this.art[r.card.cid]?.src,
					u ? "preview" : "solid"
				].join(":");
				s.key !== e && (s.device?.dispose(), s.device = this.createBoardDevice(r), u && s.device.setOpacity(.42), s.card.add(s.device.root), s.key = e);
			} else s.device && (s.device.dispose(), s.device = null, s.key = "");
		}), this.seatMarks.instanceMatrix.needsUpdate = !0, this.seatMarks.instanceColor && (this.seatMarks.instanceColor.needsUpdate = !0), this.localFeedback.sync(e, t), this.invalidate();
	}
	showIncoming(e, t, n, r, i) {
		let a = {
			card: this.cards[e],
			image: this.art[e],
			wire: t,
			owner: 1,
			facing: -1
		}, o = r === 1 && i === 0;
		if (o && this.heldArt === a.image) return;
		this.heldArt = o ? a.image : void 0;
		let s = this.isLow();
		this.incoming?.key !== this.deviceFactory.key(a, s) && (this.incoming?.dispose(), this.incoming = this.deviceFactory.create(a, s), this.incomingBacking.position.set(0, 22, 0), this.incoming.root.add(this.incomingBacking), this.scene.add(this.incoming.root));
		let c = this.incoming.root, l = Qn(n), u = 1 - r, d = 1 - i, f = Math.sin(i * Math.PI), p = n % 5 >= 3 ? -.72 : 1.92;
		l.y = a.card.type === "spell" ? .42 : .09, c.position.set(p + (4.15 - p) * u, 1.46 - .32 * u, .26 - .92 * u).lerp(l, i), c.position.y += .26 * f;
		let m = this.camera.rotation.x + Math.PI / 2;
		c.rotation.set(-Math.PI / 2 + m * .88 * d, .18 * u, -.12 * u - .045 * f), c.scale.setScalar(Jt.width / 100 * (1 + .55 * d - .68 * u)), this.invalidate();
	}
	clearIncoming() {
		this.incoming && (this.incoming.dispose(), this.incoming = null, this.heldArt = void 0, this.invalidate());
	}
	motion(e, t = !1) {
		this.localFeedback.motion(e), this.reduced || this.shields.motion(e), this.reduced || this.impacts.emit(e, this.isLow(), this.particlesEnabled);
		let n = ((e.after.presentationSeed || 0) ^ Math.imul(e.after.revision + 1, 1664525)) >>> 0, r = this.isLow(), i = this.reduced || !this.particlesEnabled ? 0 : Math.round((r ? 10 : 28) * this.fxStrength);
		e.before.board.forEach((t, r) => {
			let a = t.card, o = e.after.board[r].card, s = a && o && a.instance === o.instance;
			a && !s && this.particles.emit(Qn(r), new I(this.cards[a.cid].eff?.type === "deathGrow" ? "#ff965b" : "#fc6c4a"), i * 2, n + r), s && o.power !== a.power && this.particles.emit(Qn(r), new I(o.power > a.power ? "#9ff0b3" : "#c790f4"), i, n + r * 31, o.power > a.power), (t.owner !== e.after.board[r].owner || t.pawns !== e.after.board[r].pawns) && this.pulsing.set(r, performance.now());
		});
		let a = e.placement.p === 0 ? Kn : qn;
		e.preview.placement !== null && (t || this.spawn.set(e.placement.ti, performance.now()), this.particles.emit(Qn(e.placement.ti), a, i, n + 333)), this.reduced || (this.flash.color.copy(e.preview.placement === null ? qn : a), this.flash.position.copy(Qn(e.placement.ti)), this.flash.position.y = 1.4, this.flashUntil = performance.now() + 360), this.invalidate();
	}
	options(e, t, n) {
		this.quality = e, this.reduced = t, this.glow = n, t && (this.particles.clear(), this.spawn.clear(), this.tiles.forEach((e) => e.card.position.y = .09)), this.circuitAccents.lighting(n, this.fxStrength), this.bayLighting.lighting(n, this.fxStrength), this.resize(), this.latest && this.sync(this.latest.view, this.latest.preview, this.latest.legal);
	}
	lighting(e, t, n) {
		this.renderer.toneMappingExposure = e, this.fxStrength = t, this.particlesEnabled = n, this.atmosphere.options(this.isLow(), this.reduced, this.glow && n), this.circuitAccents.lighting(this.glow, t), this.bayLighting.lighting(this.glow, t), n || this.particles.clear(), this.invalidate(!1);
	}
	lightPreset(e) {
		let t = e === "industrial";
		this.directional.color.set(t ? "#d3dcff" : "#ffc392"), this.scene.environmentIntensity = t ? .9 : .95, this.invalidate(!1);
	}
	reset() {
		this.shields.reset(), this.localFeedback.reset(), this.interfaceLevels.reset(), this.particles.clear(), this.impacts.reset(), this.spawn.clear(), this.pulsing.clear(), this.flashUntil = 0, this.frames = [], this.lockProgress.fill(0), this.tiles.forEach((e) => e.card.position.y = .09), this.invalidate();
	}
	inspect(e) {
		this.inspection = e, this.resize();
	}
	invalidate(e = !0) {
		this.shadowDirty ||= e, this.scheduler.invalidate();
	}
	isLow() {
		return Te(this.quality, this.host.clientWidth);
	}
	resize() {
		this.heldArt = void 0;
		let e = Math.max(1, this.host.clientWidth), t = Math.max(1, this.host.clientHeight), n = e / t;
		this.renderer.setPixelRatio(se(this.quality, e)), this.renderer.setSize(e, t, !1), this.renderer.shadowMap.enabled = !0, this.taskLight.castShadow = !this.isLow();
		let r = this.isLow() ? 512 : 2048;
		if (this.directional.shadow.mapSize.x !== r && (this.directional.shadow.mapSize.set(r, r), this.directional.shadow.map?.dispose(), this.directional.shadow.map = null), this.serviceModules.setLow(this.isLow()), this.atmosphere.options(this.isLow(), this.reduced, this.glow && this.particlesEnabled), this.ao.enabled = !this.isLow(), this.antialias.resize(e, t, this.renderer.getPixelRatio(), this.isLow()), this.ao.setSize(Math.max(1, Math.round(e * this.renderer.getPixelRatio() * .65)), Math.max(1, Math.round(t * this.renderer.getPixelRatio() * .65))), e !== this.viewportSize.x || t !== this.viewportSize.y) {
			for (let e of this.touches.keys()) this.renderer.domElement.hasPointerCapture(e) && this.renderer.domElement.releasePointerCapture(e);
			this.touches.clear(), this.touchMoved = !0, this.portraitZoom = 1, this.portraitPan.set(0, 0), this.viewportSize.set(e, t);
		}
		this.camera.aspect = n, this.camera.zoom = 1, this.camera.clearViewOffset(), this.camera.up.set(0, 1, 0);
		let i = matchMedia("(orientation:portrait)").matches;
		if (this.inspection !== null) {
			let e = Qn(this.inspection);
			this.camera.position.copy(e).add(new C(1.2, 2.15, 3.35)), e.y = -.45, this.camera.lookAt(e);
		} else if (i) {
			this.camera.up.set(0, 0, -1), this.camera.position.set(0, 20, 0), this.camera.lookAt(0, 0, 0), this.camera.updateProjectionMatrix(), this.camera.updateMatrixWorld();
			let n = getComputedStyle(this.host), r = parseFloat(n.getPropertyValue("--portrait-header")) + document.querySelector(".lab-fighter").getBoundingClientRect().height + 8;
			this.host.style.setProperty("--board-content-top", r + "px");
			let i = parseFloat(getComputedStyle(document.querySelector(".lab-score")).getPropertyValue("--gauge-width")), a = matchMedia("(max-width:1024px)").matches, o = Math.max(.1, (t - r - 8) / t), s = 1e400, c = a ? 4.47 : 5.2, l = a ? 3.42 : 3.83;
			for (let t of [-c, c]) for (let n of [-l, l]) {
				let r = new C(t, .22, n).project(this.camera);
				s = Math.min(s, (1 - 12 / e) / Math.abs(r.x), o / Math.abs(r.y));
			}
			for (let t of [-4.47, 4.47]) {
				let n = new C(t, .07, 0).project(this.camera);
				s = Math.min(s, (1 - 2 * (i + (a ? 3 : 15)) / e) / Math.abs(n.x));
			}
			let u = new C(0, .22, l).project(this.camera), d = Math.abs(u.y) * s * t / 2, f = t - (a ? 3 : 8) - d;
			this.fitZoom = s, this.portraitHeader = 2 * f - t, this.applyPortraitView();
		} else {
			let n = e < 850 || t > e * .9, r = [];
			for (let e of [-5.2, 5.2]) for (let t of [-3.83, 3.83]) r.push(new C(e, -.25, t));
			for (let e of [-4.48, 4.48]) for (let t of [-3.32, 3.32]) for (let n of [-1.56, .22]) r.push(new C(e, n, t));
			for (let e of [-5.5, 5.5]) for (let t of [
				-2.28,
				0,
				2.28
			]) r.push(new C(e, .07, t));
			let i = 10, a = Math.min(84, t * .2), o = e <= 760 ? 23 : 48;
			for (let s = 0; s < 90 && (this.camera.position.set(0, i * (n ? .95 : .81), i * (n ? .31 : .59)), this.camera.lookAt(0, -.1, 0), this.camera.updateProjectionMatrix(), this.camera.updateMatrixWorld(), !r.every((n) => {
				let r = n.clone().project(this.camera);
				return Math.abs(r.x) < 1 - o * 2 / e && r.y < 1 - a * 2 / t && r.y > -.94;
			})); s++) i *= 1.015;
		}
		this.inspection === null && !i && (this.camera.zoom = .9), this.camera.updateProjectionMatrix(), this.camera.updateMatrixWorld(), this.host.dataset.zoomed = String(i && this.inspection === null && this.portraitZoom > 1.01), this.onLayout(), this.invalidate();
	}
	resetZoom() {
		this.portraitZoom = 1, this.portraitPan.set(0, 0), this.resize();
	}
	applyPortraitView() {
		let { x: e, y: t } = this.viewportSize, n = this.portraitZoom - 1;
		this.portraitPan.x = d.clamp(this.portraitPan.x, -e * n / 2, e * n / 2), this.portraitPan.y = d.clamp(this.portraitPan.y, -(t - this.portraitHeader) * n / 2, (t - this.portraitHeader) * n / 2), this.camera.zoom = this.fitZoom * this.portraitZoom, this.camera.setViewOffset(e, t, -this.portraitPan.x, -this.portraitHeader / 2 - this.portraitPan.y, e, t), this.camera.updateProjectionMatrix(), this.host.dataset.zoomed = String(this.portraitZoom > 1.01);
	}
	touchDown = (e) => {
		if (e.pointerType !== "touch" || this.inspection !== null || !matchMedia("(orientation:portrait)").matches) return;
		let t = new m(e.clientX, e.clientY);
		this.touches.size || (this.touchMoved = !1, this.touchOrigin.copy(t)), this.touches.set(e.pointerId, t), this.renderer.domElement.setPointerCapture(e.pointerId), this.measureGesture(), this.touches.size > 1 && (this.touchMoved = !0);
	};
	measureGesture() {
		let e = [...this.touches.values()];
		this.gestureCenter.set(0, 0), e.forEach((e) => this.gestureCenter.add(e)), e.length && this.gestureCenter.divideScalar(e.length), this.gestureDistance = e.length > 1 ? e[0].distanceTo(e[1]) : 0;
	}
	touchMove = (e) => {
		let t = this.touches.get(e.pointerId);
		if (!t) return;
		let n = this.gestureCenter.clone(), r = this.gestureDistance;
		if (t.set(e.clientX, e.clientY), this.measureGesture(), this.touches.size < 2 && this.portraitZoom <= 1.01) {
			t.distanceTo(this.touchOrigin) > 6 && (this.touchMoved = !0);
			return;
		}
		if (!this.touchMoved && t.distanceTo(this.touchOrigin) <= 6) return;
		this.touchMoved = !0;
		let i = r > 0 ? d.clamp(this.portraitZoom * this.gestureDistance / r, 1, 2.5) : this.portraitZoom, a = i / this.portraitZoom, o = this.host.getBoundingClientRect(), s = new m(o.left + o.width / 2, o.top + (o.height + this.portraitHeader) / 2);
		this.portraitPan.add(s).sub(n).multiplyScalar(a).add(this.gestureCenter).sub(s), this.portraitZoom = i, this.applyPortraitView(), this.onLayout(), this.invalidate(!1);
	};
	touchCancel = (e) => {
		this.touches.delete(e.pointerId), this.touchMoved = !0, this.measureGesture();
	};
	tick = (e, t) => {
		if (this.paused || this.disposed || !this.latest) return !1;
		let n = this.spawn.size > 0 || this.interfaceLevels.isAnimating() || this.lockProgress.some((e, t) => Math.abs(e - this.lockTargets[t]) > .001), r = this.previousTime ? e - this.previousTime : 0;
		this.previousTime = e, r > 0 && this.frames.push(r), this.frames.length > 90 && this.frames.shift(), this.spawn.forEach((t, n) => {
			let r = Math.min(1, (e - t) / 480);
			this.tiles[n].card.position.y = this.reduced ? .09 : .09 + (1 - r) ** 3 * .75, r === 1 && this.spawn.delete(n);
		}), this.pulsing.forEach((t, n) => {
			let r = Math.min(1, Math.max(0, e - t - 180) / 540), i = this.tiles[n].glow;
			i.material.opacity = i.userData.baseOpacity + (this.reduced ? 0 : Math.sin(r * Math.PI) * .35 * this.fxStrength), r === 1 && this.pulsing.delete(n);
		}), this.atmosphere.update(e, this.reduced), this.updateLocks(t), this.interfaceLevels.update(t, this.reduced);
		let i = this.shields.update(e, this.reduced);
		return this.localFeedback.update(e, this.reduced, this.glow, this.fxStrength), this.flash.intensity = this.glow && !this.reduced ? Math.max(0, (this.flashUntil - e) / 360) * 12 * this.fxStrength : 0, this.active = this.particles.update(this.reduced ? 10 : t), this.activeEffects = this.impacts.update(e, this.reduced, this.glow, this.fxStrength, this.particlesEnabled), this.renderer.info.reset(), this.renderer.shadowMap.needsUpdate = this.shadowDirty || n, this.renderer.shadowMap.needsUpdate && this.shadowUpdates++, this.shadowDirty = !1, this.composer.render(t), this.frame === 0 && performance.getEntriesByName("guobao-webgl-start", "mark").length && performance.measure("guobao-webgl-first-frame", "guobao-webgl-start"), this.frame++, i || this.spawn.size > 0 || this.pulsing.size > 0 || this.active > 0 || this.activeEffects > 0 || this.interfaceLevels.isAnimating() || this.localFeedback.isAnimating() || this.lockProgress.some((e, t) => Math.abs(e - this.lockTargets[t]) > .001);
	};
	updateLocks(e) {
		let t = new k();
		for (let n = 0; n < 15; n++) {
			let r = this.spawn.has(n) && performance.now() - this.spawn.get(n) < 340 ? 0 : this.lockTargets[n];
			this.lockProgress[n] = this.reduced ? r : d.damp(this.lockProgress[n], r, 14, e), Math.abs(this.lockProgress[n] - r) < .001 && (this.lockProgress[n] = r);
			let i = Qn(n);
			for (let e = 0; e < 4; e++) {
				let r = e < 2 ? -1 : 1, a = e % 2 ? .66 : -.66, o = i.x + r * (.81 - this.lockProgress[n] * .07);
				t.makeTranslation(o, .085, i.z + a), this.locks.setMatrixAt(n * 4 + e, t), t.makeTranslation(o, .138, i.z + a), this.lockEtch.setMatrixAt(n * 4 + e, t);
				for (let r = 0; r < 2; r++) t.makeTranslation(o, .139, i.z + a + (r === 0 ? -.075 : .075)), this.lockBolts.setMatrixAt((n * 4 + e) * 2 + r, t);
			}
		}
		this.locks.instanceMatrix.needsUpdate = !0, this.lockEtch.instanceMatrix.needsUpdate = !0, this.lockBolts.instanceMatrix.needsUpdate = !0;
	}
	pointer = (e) => {
		if (this.touches.delete(e.pointerId)) {
			let e = this.touchMoved;
			if (this.measureGesture(), e) return;
		}
		if (e.button !== 0 || this.paused) return;
		let t = this.renderer.domElement.getBoundingClientRect();
		this.raycaster.setFromCamera(new m((e.clientX - t.left) / t.width * 2 - 1, -(e.clientY - t.top) / t.height * 2 + 1), this.camera);
		let n = this.raycaster.intersectObjects(this.pickables, !1)[0];
		n && this.onPick(n.object.userData.ti);
	};
	lost = (e) => {
		e.preventDefault(), this.paused = !0, this.scheduler.setPaused(!0), this.onFailure("图形上下文已中断，规则状态保留。可恢复图形或返回正式试玩。");
	};
	restored = () => {
		this.disposed || (this.paused = document.hidden, this.previousTime = 0, this.environment.dispose(), this.environment = me(this.renderer), this.scene.environment = this.environment.texture, this.resize(), this.scheduler.setPaused(this.paused), this.host.dispatchEvent(new Event("lab-restored")));
	};
	visibility = () => {
		this.paused = document.hidden || this.renderer.getContext().isContextLost(), this.previousTime = 0, this.scheduler.setPaused(this.paused);
	};
	tileScreen(e) {
		let t = Qn(e);
		t.y = .07, t.project(this.camera);
		let n = this.host.getBoundingClientRect();
		return {
			x: n.left + (t.x + 1) * n.width / 2,
			y: n.top + (1 - t.y) * n.height / 2
		};
	}
	laneScreen(e, t, n) {
		let r = this.tileCorners(e * 5 + (t === 0 ? 0 : 4)), i = matchMedia("(max-width:1024px) and (orientation:portrait)").matches ? 2 : 9;
		return {
			x: t === 0 ? Math.min(...r.map((e) => e.x)) - n - i : Math.max(...r.map((e) => e.x)) + n + i,
			y: this.tileScreen(e * 5 + 2).y
		};
	}
	tileCorners(e) {
		let t = Qn(e), n = this.host.getBoundingClientRect();
		return [
			[-.83, -1.04],
			[.83, -1.04],
			[.83, 1.04],
			[-.83, 1.04]
		].map(([e, r]) => {
			let i = new C(t.x + e, .07, t.z + r).project(this.camera);
			return {
				x: n.left + (i.x + 1) * n.width / 2,
				y: n.top + (1 - i.y) * n.height / 2
			};
		});
	}
	geometryAudit() {
		let e = Jt;
		return {
			occupiedCovers: {
				tiles: this.tiles.flatMap((e, t) => e.cover.visible ? [t] : []),
				opaque: !0,
				top: .086,
				finish: "matte-gunmetal"
			},
			chassis: {
				...this.chassis.audit(),
				shellDepth: this.roots[0].geometry.parameters.options.depth,
				outlineSegments: this.roots[0].geometry.parameters.shapes.curves.length,
				bevelSize: this.roots[0].geometry.parameters.options.bevelSize
			},
			cardFace: {
				width: e.width,
				height: e.height,
				cellWidthRatio: e.width / 1.82
			},
			tiles: this.tiles.length,
			tileOpenings: this.tiles.map((e) => e.plate.geometry.parameters.shapes).map((e) => e.holes.length),
			shellOpenings: this.roots[0].geometry.parameters.shapes instanceof i ? this.roots[0].geometry.parameters.shapes.holes.length : 0,
			depth: this.tiles[0].plate.geometry.parameters.options.depth,
			fixedParts: this.roots.filter((e) => e instanceof ze).reduce((e, t) => e + t.count, 0)
		};
	}
	surfaceAudit() {
		return {
			finish: "neutral-gunmetal",
			depth: Zn,
			metalColors: this.materials.filter((e) => e instanceof N && e.normalMap).map((e) => e.color.getHexString()),
			microTextures: this.gunmetal.textures.length,
			serviceModules: this.serviceModules.audit(),
			markings: this.surfaceDetails.audit(),
			circuitAccents: this.circuitAccents.audit()
		};
	}
	interfaceAudit() {
		return this.interfaceLevels.audit();
	}
	cardDeviceAudit() {
		return {
			incoming: this.incoming && {
				...this.incoming.audit,
				position: this.incoming.root.position.toArray()
			},
			cache: this.deviceFactory.audit(),
			cards: this.tiles.flatMap((e, t) => {
				if (!e.device) return [];
				e.card.updateWorldMatrix(!0, !0);
				let n = new De().setFromObject(e.card);
				return [{
					ti: t,
					...e.device.audit,
					bounds: {
						min: n.min.toArray(),
						max: n.max.toArray()
					}
				}];
			})
		};
	}
	fighterStatus() {
		return (this.latest?.view.fighters || ["linjin", "baici"]).map((e, t) => {
			let n = document.querySelector(t === 0 ? ".lab-left img" : ".lab-right img");
			return {
				id: e,
				mode: "portrait",
				status: n?.complete && n.naturalWidth ? "ready" : "loading"
			};
		});
	}
	fighterAudit() {
		let e = this.host.getBoundingClientRect();
		return this.fighterStatus().map((t, n) => {
			let r = document.querySelector(n === 0 ? ".lab-left img" : ".lab-right img"), i = r.getBoundingClientRect(), a = Math.min(i.width / Math.max(1, r.naturalWidth), i.height / Math.max(1, r.naturalHeight)), o = r.naturalWidth * a, s = r.naturalHeight * a, c = i.left + (i.width - o) / 2, l = i.bottom - s;
			return {
				...t,
				source: r.getAttribute("src"),
				pixelBox: {
					x: c,
					y: l,
					width: o,
					height: s
				},
				screenBox: {
					min: [(c - e.left) / e.width * 2 - 1, 1 - (l + s - e.top) / e.height * 2],
					max: [(c + o - e.left) / e.width * 2 - 1, 1 - (l - e.top) / e.height * 2]
				}
			};
		});
	}
	feedbackAudit() {
		let e = 0;
		return this.scene.traverse((t) => {
			t instanceof te && !(t instanceof ne) && e++;
		}), {
			...this.localFeedback.audit(),
			smokeTiles: this.impacts.smokeTiles(),
			bayLighting: this.bayLighting.audit(),
			renderedCurves: e
		};
	}
	diagnostics() {
		return {
			frame: this.frame,
			averageMs: this.frames.reduce((e, t) => e + t, 0) / Math.max(1, this.frames.length),
			calls: this.renderer.info.render.calls,
			triangles: this.renderer.info.render.triangles,
			geometries: this.renderer.info.memory.geometries,
			textures: this.renderer.info.memory.textures,
			activeParticles: this.active,
			activeEffects: this.activeEffects,
			particleCapacity: 640,
			mechanicalInstances: 15,
			mechanicalDraws: this.mechanicalDraws,
			crossTileLinks: 0,
			travelingDots: 0,
			lowQuality: this.isLow(),
			ambientOcclusion: !this.isLow(),
			pixelRatio: this.renderer.getPixelRatio()
		};
	}
	context() {
		return this.contextExtension;
	}
	warmShaders() {
		let e = this.renderer.getContext();
		e.getExtension("KHR_parallel_shader_compile") && !e.isContextLost() && this.renderer.compileAsync(this.scene, this.camera).then(() => {
			performance.mark("guobao-shaders-prepared");
		}).catch(() => {});
	}
	get hasDrawn() {
		return this.frame > 0;
	}
	energyAudit() {
		return {
			frames: this.frame,
			pending: this.scheduler.pending,
			targetFps: be(this.quality, this.host.clientWidth),
			mobile: je(),
			lowQuality: this.isLow(),
			pixelRatio: this.renderer.getPixelRatio(),
			shadowUpdates: this.shadowUpdates,
			shadowSize: this.directional.shadow.mapSize.x,
			ambientOcclusion: !this.isLow(),
			paused: this.paused,
			antialias: this.antialias.audit()
		};
	}
	isContextLost() {
		return this.renderer.getContext().isContextLost();
	}
	dispose() {
		this.disposed = !0, this.scheduler.dispose(), this.observer.disconnect(), this.renderer.domElement.removeEventListener("pointerdown", this.touchDown), this.renderer.domElement.removeEventListener("pointermove", this.touchMove), this.renderer.domElement.removeEventListener("pointercancel", this.touchCancel), this.renderer.domElement.removeEventListener("pointerup", this.pointer), this.renderer.domElement.removeEventListener("webglcontextlost", this.lost), this.renderer.domElement.removeEventListener("webglcontextrestored", this.restored), document.removeEventListener("visibilitychange", this.visibility), this.atmosphere.dispose(), this.bayLighting.dispose(), this.seatMarks.dispose(), this.shields.dispose(), this.localFeedback.dispose(), this.impacts.dispose(), this.environment.dispose(), this.directional.shadow.dispose(), this.taskLight.shadow.dispose(), this.interfaceLevels.dispose(), this.circuitAccents.dispose(), this.chassis.dispose(), this.surfaceDetails.dispose(), this.serviceModules.dispose(), this.gunmetal.dispose(), this.ao.dispose(), this.ao.gtaoMaterial.dispose(), this.ao.blendMaterial.dispose(), this.renderPass.dispose(), this.outputPass.dispose(), this.antialias.dispose(), this.composer.dispose(), this.deviceFactory.dispose(), this.geometries.forEach((e) => e.dispose()), this.materials.forEach((e) => e.dispose()), this.glowTexture.dispose(), this.particles.dispose(), this.renderer.dispose(), this.renderer.domElement.remove();
	}
}, er = window.GuobaoEngine, tr = (e) => "上中下"[Math.floor(e / 5)] + "路第" + (e % 5 + 1) + "列", nr = (e) => e * e * (3 - 2 * e), rr = 360, ir = 950, ar = 560;
function or(e, t) {
	let { cid: n, ti: r, wire: i } = t, a = r === void 0 ? "" : tr(r), o = (t) => er.cards[e.board[t].card.cid].name;
	if (r !== void 0 && n) {
		let t = er.cards[n], s = er.previewView(e, 1, n, r, i), c = t.type === "spell" ? "施放" : t.type === "replace" ? "换装" : "部署", l = [];
		if (i && l.push(i === "up" ? "斜上飞线" : "斜下飞线"), s) {
			let n = s.board[r].card, i = Object.keys(s.changed).map(Number).filter((e) => e !== s.placement && !s.removed.includes(e)), a = s.expanded.filter((t) => e.board[t].owner !== s.board[t].owner || e.board[t].pawns !== s.board[t].pawns);
			if (t.type === "replace" && n) l.push("替换" + o(r) + "，新牌威力 " + n.power);
			else if (s.removed.length) l.push("移除" + s.removed.map(o).join("、"));
			else if (i.length) {
				let e = i[0], t = s.changed[e];
				l.push(o(e) + " 威力 " + (t > 0 ? "+" : "") + t + (i.length > 1 ? " 等 " + i.length + " 处变化" : ""));
			} else if (t.eff?.type === "draw") {
				let n = Math.min(e.deckCounts?.[1] ?? 0, 1 + (t.eff.amt ?? 0));
				l.push(n ? "共抽 " + n + " 张牌" : "牌库已空");
			} else if (t.eff?.type === "suppress") {
				let t = s.affected.filter((t) => s.board[t].pawns < e.board[t].pawns).length;
				t && l.push(t + " 个接口降级");
			}
			a.length && l.push(a.length <= 2 && !l.length ? "接通" + a.map(tr).join("、") : "接通 " + a.length + " 个接口"), l.length || l.push(s.placement !== null && n ? "部署威力 " + n.power : "未命中目标");
		}
		return {
			verb: c,
			name: t.name,
			location: a,
			detail: l.join(" · ")
		};
	}
	if (t.type === "ability" && r !== void 0) {
		let t = nt(e.fighters[1]), n = er.previewAbility(e, 1, r), i = e.board[r].card, s = n?.board[r], c = t.text;
		return s && (c = i ? o(r) + (s.card ? " 威力 " + i.power + " → " + s.card.power : " 被击破，接口归零") : s.owner === 1 ? "接通 " + s.pawns + " 级接口" : "拆除接口，恢复中立"), e.fighters[1] === "linghao" && n?.powerChanges?.some((e) => e.ti !== r) && (c += " · 同路前排 +2"), {
			verb: "绝技",
			name: t.name,
			location: a,
			detail: c
		};
	}
	return t.type === "reconnect" ? {
		verb: "使用",
		name: "应急接入",
		location: a,
		detail: "建立 " + er.reconnectLevel + " 级接口，保护至电脑下次行动结束"
	} : t.type === "regroup" ? {
		verb: "选择",
		name: "战术重组",
		location: a,
		detail: "替换手牌，结束本回合"
	} : {
		verb: "选择",
		name: "轮空",
		location: a,
		detail: "本回合不出牌"
	};
}
var sr = class {
	board;
	reduced;
	showBoard;
	panel = document.getElementById("ai-action");
	target = document.getElementById("ai-target");
	frame = 0;
	action;
	last;
	constructor(e, t, n) {
		this.board = e, this.reduced = t, this.showBoard = n;
	}
	play(e, t, n) {
		let r = or(e, t), { panel: i, board: a } = this, { cid: o, wire: s, ti: c } = t;
		this.action = t, i.dataset.kind = t.type, i.querySelector("span").textContent = "电脑" + r.verb, i.querySelector("strong").textContent = r.name, i.querySelector("b").textContent = r.location, i.querySelector("p").textContent = r.detail;
		let l = 0, u = 0, d = this.reduced(), f = (e) => {
			if (document.hidden || document.querySelector("#card-inspector[open], #lab-settings[open], #fallback:not([hidden]), #battle-loading:not([hidden])")) {
				u = 0, this.frame = requestAnimationFrame(f);
				return;
			}
			u ? l += Math.max(0, Math.min(100, e - u)) : (this.showBoard(), i.hidden && (i.hidden = !1, this.layout(), window.GuobaoSound.play("tick")), i.getBoundingClientRect().top < 0 && i.scrollIntoView({
				block: "nearest",
				behavior: "instant"
			})), u = e, d ||= this.reduced();
			let t = o && !d, p = l - (t ? ir : d ? 1050 : 1550) - (t ? rr : 0);
			if (p >= (t ? ar : 0)) {
				i.dataset.stage = "resolve", a.clearIncoming(), this.last = r, n();
				return;
			}
			let m = t && l < rr ? "reveal" : p > 0 ? "move" : "hover";
			if (o && c !== void 0) {
				let e = 1 - (1 - Math.min(1, l / rr)) ** 3;
				a.showIncoming(o, s || "", c, d ? 1 : e, nr(Math.max(0, p) / ar));
			}
			i.dataset.stage !== m && (i.dataset.stage = m), this.frame = requestAnimationFrame(f);
		};
		f(performance.now());
	}
	layout() {
		if (!this.action || this.panel.hidden) return;
		let e = this.panel.parentElement.getBoundingClientRect();
		((t, n) => {
			if (n === void 0) {
				t.removeAttribute("d"), delete t.dataset.ti;
				return;
			}
			let r = this.board.tileCorners(n);
			t.dataset.ti = String(n), t.setAttribute("d", r.map(({ x: t, y: n }, i) => {
				let a = (e) => [(r[e].x - t) * .22, (r[e].y - n) * .22], [o, s] = a((i + 3) % 4);
				return "M" + (t - e.left + o) + " " + (n - e.top + s) + "l" + -o + " " + -s + " " + a((i + 1) % 4).join(" ");
			}).join(" "));
		})(this.target, this.action.ti);
		let t = this.board.tileCorners(2)[0].y - e.top;
		this.panel.style.setProperty("--board-top", t + "px");
	}
	hide() {
		this.action && (cancelAnimationFrame(this.frame), this.board.clearIncoming(), this.action = void 0, this.panel.hidden = !0, delete this.panel.dataset.stage, this.target.removeAttribute("d"), delete this.target.dataset.ti);
	}
}, cr = -18, lr = class {
	host;
	renderer;
	composer;
	renderPass;
	outputPass;
	antialias;
	contextExtension;
	scene = new oe();
	camera = new he(-1, 1, 1, -1, .1, 2e3);
	group = new u();
	gunmetal = new Gt();
	geometries = [];
	textures = [];
	temporaryMaterials = [];
	materials = [];
	environment;
	brushedFinish = this.brushedMetal();
	sideLights = [new xe(0xffffff, 0, 550, 2), new xe(0xffffff, 0, 550, 2)];
	faceMap;
	faceMaterial;
	shadowLight;
	clipPlanes = [
		new Me(new C(1, 0, 0), 0),
		new Me(new C(-1, 0, 0), 0),
		new Me(new C(0, 1, 0), 0)
	];
	contactMap = this.makeContactMap();
	trayShadow = this.material(new A({
		map: this.contactMap,
		color: 0,
		transparent: !0,
		opacity: .72,
		depthWrite: !1,
		clippingPlanes: this.clipPlanes
	}));
	deviceFactory = new Xt();
	nativeLabels = je();
	devices = [];
	visibleDevices = [];
	observer;
	cards = [];
	options = {
		tone: "green",
		opacity: .86,
		quality: "auto",
		reduced: !1
	};
	signature = "";
	synced = !1;
	frames = 0;
	fasciaSettled = !1;
	presented = !1;
	lightDirty = !0;
	lightingKey = "";
	scheduler = new ie(() => this.draw(), () => be(this.options.quality, this.host.clientWidth));
	pointer = null;
	inspectionLight = new xe("#ffe5bc", 0, 126, 2);
	disposed = !1;
	selectionStrip = this.material(new A({
		color: "#ffd28a",
		toneMapped: !1
	}));
	selectedLight = new xe("#91dcac", 0, 170, 1.8);
	state = {
		cards: 0,
		ordinaryPorts: 0,
		servicePorts: 0,
		ribbonRuns: 0,
		bolts: 0,
		glassPanes: 0,
		inspectionWindows: 0,
		housingLayers: 0
	};
	cardRects = [];
	displayRect = {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	};
	keycaps = [];
	keyInput = new AbortController();
	keyPulse = null;
	onFailure = () => {};
	onRestored = () => {};
	constructor(e) {
		this.host = e, this.renderer = new le({
			alpha: !0,
			antialias: !1,
			powerPreference: je() ? "low-power" : "default"
		}), this.contextExtension = this.renderer.getContext().getExtension("WEBGL_lose_context"), this.renderer.setClearColor(0, 0), this.renderer.outputColorSpace = Ie, this.renderer.toneMapping = 4, this.renderer.toneMappingExposure = 1.15, this.renderer.shadowMap.enabled = !0, this.renderer.shadowMap.type = 2, this.renderer.shadowMap.autoUpdate = !1, this.renderer.info.autoReset = !1, this.renderer.localClippingEnabled = !0, this.composer = new An(this.renderer), this.renderPass = new jn(this.scene, this.camera), this.composer.addPass(this.renderPass), this.outputPass = new Un(), this.composer.addPass(this.outputPass), this.antialias = new Gn(this.renderer, this.composer);
		let t = this.renderer.domElement;
		t.className = "console-canvas", t.setAttribute("aria-hidden", "true"), e.prepend(t), this.scene.add(this.group, this.selectedLight, this.inspectionLight);
		let n = this.shadowLight = ke(this.scene);
		n.castShadow = !0, n.shadow.mapSize.set(1024, 512), n.shadow.camera.left = -900, n.shadow.camera.right = 900, n.shadow.camera.top = 350, n.shadow.camera.bottom = -350, n.shadow.camera.far = 1600, n.shadow.normalBias = .25, this.environment = this.makeEnvironment(), this.scene.environment = this.environment.texture, this.scene.environmentIntensity = .95, this.graphite.map = this.steel.map = this.machined.map = this.brushedFinish;
		for (let e of Object.values(this.keyFinishes)) e.map = this.brushedFinish;
		this.sideLights.forEach((e) => this.scene.add(e));
		let r = () => {
			this.fasciaSettled = !0, this.signature = "", this.invalidate();
		};
		this.faceMap = new ye().load("three-lab/assets/console-fascia.webp", r, void 0, r), this.faceMap.colorSpace = Ie, this.faceMap.anisotropy = 4, this.faceMaterial = this.material(this.gunmetal.make("#e0e6e8", .62, .32)), this.faceMaterial.map = this.faceMap, this.selectionStrip.clippingPlanes = this.clipPlanes, this.trayFinish.onBeforeCompile = (e) => {
			e.uniforms.trayHalfSize = { value: this.trayHalfSize }, e.vertexShader = "varying vec2 floorPoint;\n" + e.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nfloorPoint=position.xy;"), e.fragmentShader = "uniform vec2 trayHalfSize;\nvarying vec2 floorPoint;\n" + e.fragmentShader.replace("#include <opaque_fragment>", "\n        vec2 wallDistance=vec2(trayHalfSize.x+floorPoint.x,trayHalfSize.y-floorPoint.y);\n        float leftShade=smoothstep(2.0,24.0,wallDistance.x);\n        float topShade=smoothstep(2.0,19.0,wallDistance.y);\n        outgoingLight*=mix(.25,1.0,leftShade)*mix(.23,1.0,topShade);\n        #include <opaque_fragment>\n      ");
		}, this.observer = new ResizeObserver(this.invalidate), this.observer.observe(e);
		let i = e.querySelector("#hand");
		i.classList.toggle("native-card-labels", this.nativeLabels);
		let a = e.querySelector("#tactical-actions"), o = { signal: this.keyInput.signal };
		a.addEventListener("pointerdown", this.startKeyPress, o), a.addEventListener("keydown", this.startKeyPress, o);
		for (let e of [
			"pointerup",
			"pointercancel",
			"keyup",
			"blur"
		]) window.addEventListener(e, this.invalidate, o);
		i.addEventListener("scroll", this.invalidate, { passive: !0 }), i.addEventListener("pointermove", this.point, { passive: !0 }), i.addEventListener("pointerleave", this.unpoint), t.addEventListener("webglcontextlost", this.lost), t.addEventListener("webglcontextrestored", this.restored), document.addEventListener("visibilitychange", this.visibility), this.scheduler.setPaused(document.hidden);
	}
	sync(e, t) {
		this.synced = !0, this.cards = e, this.options = t, this.scheduler.invalidate(t.reduced ? 0 : 360);
	}
	makeEnvironment() {
		return me(this.renderer, !0);
	}
	makeContactMap() {
		let e = document.createElement("canvas");
		e.width = 128, e.height = 56;
		let t = e.getContext("2d");
		return t.shadowColor = "#000", t.shadowBlur = 7, t.beginPath(), t.roundRect(10, 9, 108, 38, 8), t.fill(), new Fe(e);
	}
	brushedMetal() {
		let e = document.createElement("canvas");
		e.width = 384, e.height = 192;
		let t = e.getContext("2d");
		t.fillStyle = "#dbdcda", t.fillRect(0, 0, 384, 192);
		let n = 2978, r = () => (n = Math.imul(1664525, n) + 0x3c6ef35f >>> 0, n / 4294967296);
		for (let e = 0; e < 1800; e++) {
			let n = r() * 384, i = r() * 192;
			t.strokeStyle = e % 4 ? "rgba(24,31,38,.12)" : "rgba(255,255,249,.5)", t.lineWidth = e % 17 ? .8 : 1.8, t.beginPath(), t.moveTo(n, i), t.lineTo(n + 2 + r() * 45, i + r() * .8), t.stroke();
		}
		let i = new Fe(e);
		return i.colorSpace = Ie, i.anisotropy = 4, i;
	}
	fighterLighting(e) {
		let t = e.join("|") + ":" + this.host.clientWidth;
		t !== this.lightingKey && (this.lightingKey = t, this.sideLights.forEach((t, n) => {
			t.color.copy(Ce(e[n])), t.intensity = 6500, t.position.set(n === 0 ? 0 : this.host.clientWidth, -70, 65);
		}), this.lightDirty = !0, this.invalidate());
	}
	invalidate = () => this.scheduler.invalidate();
	startKeyPress = (e) => {
		if (e instanceof KeyboardEvent && (e.repeat || ![" ", "Enter"].includes(e.key)) || e instanceof PointerEvent && e.button !== 0) return;
		let t = e.target.closest(".tactical-button");
		t && !t.disabled && (this.keyPulse = {
			button: t,
			until: performance.now() + (this.options.reduced ? 0 : 95)
		}, this.scheduler.invalidate(140));
	};
	point = (e) => {
		e.pointerType === "mouse" && !this.options.reduced && this.renderer.shadowMap.enabled && (this.pointer = {
			x: e.clientX,
			y: e.clientY
		}, this.requestLight());
	};
	unpoint = () => {
		this.pointer = null, this.requestLight();
	};
	requestLight() {
		!this.disposed && !this.renderer.getContext().isContextLost() && this.invalidate();
	}
	updateLight() {
		let e = this.inspectionLight, t = 0, n = 0, r = 0;
		if (this.pointer && !this.options.reduced && this.renderer.shadowMap.enabled) {
			let e = this.host.getBoundingClientRect();
			n = this.pointer.x - e.left, r = e.top - this.pointer.y, this.cardRects.some((e) => n >= e.x && n <= e.x + e.width && -r >= e.y && -r <= e.y + e.height) && (t = 2400);
		}
		return e.intensity === t && (!t || e.position.x === n - 12 && e.position.y === r + 10) ? !1 : (e.intensity = t, e.position.set(n - 12, r + 10, 53), !0);
	}
	shape(e, t, n = 7) {
		let r = new i();
		return r.moveTo(-e / 2 + n, -t / 2), r.lineTo(e / 2 - n, -t / 2), r.lineTo(e / 2, -t / 2 + n), r.lineTo(e / 2, t / 2 - n), r.lineTo(e / 2 - n, t / 2), r.lineTo(-e / 2 + n, t / 2), r.lineTo(-e / 2, t / 2 - n), r.lineTo(-e / 2, -t / 2 + n), r.closePath(), r;
	}
	geometry(e) {
		return this.geometries.push(e), e;
	}
	material(e) {
		return this.materials.push(e), e;
	}
	metal = this.material(this.gunmetal.make("#343b3e", .74));
	edge = this.material(this.gunmetal.make("#596368", .67));
	black = this.material(new N({
		color: "#0d1316",
		roughness: .9,
		metalness: .25
	}));
	trayFinish = this.material(this.gunmetal.make("#283642", .68, .23));
	trayHalfSize = new m();
	wire = this.material(new N({
		color: "#24292d",
		roughness: .67,
		metalness: .1
	}));
	graphite = this.material(this.gunmetal.make("#252c32", .66, .12));
	machined = this.material(this.gunmetal.make("#909ba4", .35, .91));
	steel = this.material(this.gunmetal.make("#53606a", .56, .83));
	bronze = this.material(new N({
		color: "#b57039",
		metalness: .78,
		roughness: .32
	}));
	contact = this.material(new N({
		color: "#ffd18a",
		metalness: .62,
		roughness: .28,
		emissive: "#b97025",
		emissiveIntensity: .28
	}));
	enamel = this.material(new N({
		color: "#10181d",
		metalness: .15,
		roughness: .38
	}));
	pcb = this.material(new N({
		color: "#16382c",
		roughness: .78,
		metalness: .18
	}));
	keyFinishes = {
		ability: this.material(this.gunmetal.make("#952b25", .43, .32)),
		reconnect: this.material(this.gunmetal.make("#276558", .5, .35)),
		pass: this.material(this.gunmetal.make("#44494a", .63, .38))
	};
	disabledKey = this.material(this.gunmetal.make("#41494c", .68, .18));
	liveLamp = this.material(new A({ color: "#edce8f" }));
	box(e, t, n, r, i, a, o, s = this.group) {
		let c = new O(this.geometry(new P(e, t, n)), o);
		return c.position.set(r, i, a), c.castShadow = !0, c.receiveShadow = !0, s.add(c), c;
	}
	plate(e, t, n, r, i, a, o, s, c = this.group) {
		let l = this.shape(e, t, Math.min(9, e * .07, t * .17));
		if (s) {
			let e = new ae(this.shape(s.w, s.h, 5).getPoints().reverse().map((e) => e.add(new m(s.x || 0, s.y || 0))));
			l.holes.push(e);
		}
		let u = this.geometry(new h(l, {
			depth: n,
			bevelEnabled: !0,
			bevelSize: 1.1,
			bevelThickness: .7,
			bevelSegments: 2,
			steps: 1
		})), d = new O(u, o);
		return d.position.set(r, i, a), d.castShadow = !0, d.receiveShadow = !0, c.add(d), d;
	}
	bolt(e, t, n, r = this.group, i = 1.5) {
		let a = new O(this.geometry(new F(i, i, 1.2, 8).rotateX(Math.PI / 2)), this.edge);
		a.position.set(e, t, n), r.add(a), this.box(i * 1.15, .55, .2, e, t, n + .7, this.black, r), this.state.bolts++;
	}
	cable(e, t, n, r = this.group) {
		let i = new Re(e.map(([e, t, n]) => new C(e, t, n))), a = new O(this.geometry(new g(i, 14, t, 5, !1)), n);
		a.castShadow = !0, r.add(a);
	}
	screen(t, n, r, i, a, o = this.group, s = this.options.tone) {
		let c = new I(s === "amber" ? "#49321c" : "#153b2c").convertSRGBToLinear(), l = new L({
			transparent: !0,
			depthWrite: !1,
			toneMapped: !1,
			uniforms: {
				ink: { value: c },
				alpha: { value: this.options.opacity },
				height: { value: n }
			},
			vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
			fragmentShader: "varying vec2 vUv;uniform vec3 ink;uniform float alpha;uniform float height;void main(){float line=step(0.9,mod(vUv.y*height,3.0));float edge=smoothstep(0.0,0.05,min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y)));gl_FragColor=vec4(ink*(0.83+0.17*line),alpha*(0.97+0.03*edge));}"
		});
		this.temporaryMaterials.push(l);
		let u = new O(this.geometry(new M(t, n)), l);
		u.position.set(r, i, a), o.add(u);
		let d = new e({
			color: "#bed8cf",
			transparent: !0,
			opacity: .025,
			roughness: .14,
			metalness: .03,
			clearcoat: 1,
			clearcoatRoughness: .1,
			depthWrite: !1
		});
		this.temporaryMaterials.push(d);
		let f = new O(this.geometry(new P(t, n, .8)), d);
		f.position.set(r, i, a + .5), o.add(f), this.state.glassPanes++;
	}
	handCard(e, t, n) {
		let { width: r, height: i } = t, a = new u(), o = Te(this.options.quality, this.host.clientWidth);
		a.position.set(t.x + r / 2, -t.y - i / 2, 12 + (e.selected ? 5 : 0)), this.group.add(a);
		let s = this.deviceFactory.key(e, o), c = this.devices[n];
		if (c && c.key === s || (c?.dispose(), c = this.deviceFactory.create(e, o, !this.nativeLabels), this.devices[n] = c), c.root.scale.setScalar(r / 100), a.add(c.root), this.visibleDevices.push({
			device: c,
			unit: r / 100
		}), o) {
			let e = new O(this.geometry(new M(r * 1.12, i * .43)), this.trayShadow);
			e.position.set(a.position.x + r * .025, a.position.y - i * .34, -17.85), this.group.add(e);
		}
		for (let e of Object.keys(this.state)) this.state[e] += c.counts[e];
		e.selected && (this.box(r * .42, 2, 1, 0, -i / 2 - 2, 0, this.selectionStrip, a), this.selectedLight.position.set(a.position.x, a.position.y, 65), this.selectedLight.intensity = 1800);
	}
	fascia(e, t, n) {
		let r = e.width, a = e.height, o = new i();
		[
			[0, 25],
			[18, 25],
			[38, 5],
			[r * .2, 5],
			[r * .2 + 19, 17],
			[r * .38, 17],
			[r * .38 + 18, 0],
			[r * .55, 0],
			[r * .55 + 22, 14],
			[r * .76, 14],
			[r * .76 + 18, 4],
			[r - 24, 4],
			[r, 28],
			[r, a - 24],
			[r - 24, a],
			[r * .83, a],
			[r * .83 - 18, a - 8],
			[r * .59, a - 8],
			[r * .59 - 18, a],
			[22, a],
			[0, a - 22]
		].forEach(([t, n], r) => r ? o.lineTo(e.x + t, -e.y - n) : o.moveTo(e.x + t, -e.y - n)), o.closePath();
		for (let e of t) {
			let t = e.x + e.width / 2, n = -e.y - e.height / 2;
			o.holes.push(new ae(this.shape(e.width, e.height, 6).getPoints().reverse().map((e) => e.add(new m(t, n)))));
		}
		let s = this.geometry(new h(o, {
			depth: 6,
			steps: 1,
			bevelEnabled: !0,
			bevelSize: 1.2,
			bevelThickness: .8,
			bevelSegments: 3
		})), c = s.getAttribute("position"), l = s.getAttribute("uv");
		for (let t = 0; t < c.count; t++) l.setXY(t, n[0] + (c.getX(t) - e.x) / r * (n[1] - n[0]), 1 - (-c.getY(t) - e.y) / a);
		let u = new O(s, [this.faceMaterial, this.machined]);
		u.position.z = -3, u.castShadow = u.receiveShadow = !0, this.group.add(u);
		for (let e of t) this.plate(e.width + 3, e.height + 3, 2, e.x + e.width / 2, -e.y - e.height / 2, -5, this.black, {
			w: e.width - 2,
			h: e.height - 2
		});
	}
	rect(e, t) {
		let n = e.getBoundingClientRect();
		return {
			x: n.x - t.x,
			y: n.y - t.y,
			width: n.width,
			height: n.height
		};
	}
	actionBank(e, t, n) {
		let r = e.x + e.width / 2, i = -e.y - e.height / 2, a = e.width > e.height;
		this.plate(e.width + 10, e.height + 4, 3, r, i, 5, this.graphite), this.plate(e.width + 8, e.height + 2, 2, r, i, 8, this.steel, {
			w: e.width - 4,
			h: e.height - 8
		});
		for (let t of [-1, 1]) {
			let n = r + t * (e.width / 2 + 1);
			for (let t of [-1, 1]) {
				let r = i + t * (e.height / 2 - (a ? 11 : 16));
				this.plate(6, a ? 10 : 15, 1, n, r, 10, this.machined), this.bolt(n, r, 12, this.group, 2);
			}
		}
		for (let e of t) {
			let t = this.rect(e, n);
			if (!t.width || !t.height) continue;
			let r = t.x + t.width / 2, i = -t.y - t.height / 2, a = t.width - 7, o = t.height - 7;
			this.plate(a + 5, o + 5, 2, r, i, 8, this.black);
			let s = new u();
			s.position.set(r, i, 11), s.rotation.x = e.id === "pass" ? .06 : .13, this.group.add(s), this.plate(a, o - 2, 3, 0, -1, 0, this.graphite, void 0, s);
			let c = this.geometry(new h(this.shape(a - 9, o - 11, Math.min(6, a * .075)), {
				depth: 2.2,
				bevelEnabled: !0,
				bevelSize: 3.6,
				bevelThickness: 2.7,
				bevelSegments: 2,
				steps: 1
			})), l = c.getAttribute("position"), d = c.getAttribute("uv");
			for (let e = 0; e < l.count; e++) d.setXY(e, l.getX(e) / a + .5, l.getY(e) / o + .5);
			let f = new O(c, e.disabled ? this.disabledKey : this.keyFinishes[e.id]);
			if (f.position.set(0, 1, 2), f.castShadow = f.receiveShadow = !0, s.add(f), this.box(a * .49, 1.3, .7, 0, -o / 2 + 2.1, 4.1, this.steel, s), e.id === "reconnect") for (let e of [-1, 1]) for (let t of [
				-4,
				0,
				4
			]) {
				let n = this.box(1.5, 3.6, 1.3, e * a * .28 + t, o / 2 - 6, 7, this.graphite, s);
				n.rotation.z = -.5;
			}
			if (e.id === "ability") for (let e of [-1, 1]) {
				let t = r + e * a / 2;
				this.plate(2.8, 13, 2.4, t, i + 5, 17, this.machined), this.box(1.3, 7, .8, t, i + 5, 20, this.graphite);
			}
			let p = this.box(Math.min(15, a * .22), 1.5, .7, 0, -o / 2 + 4.8, 7.4, this.liveLamp, s);
			this.keycaps.push({
				button: e,
				cap: s,
				lamp: p,
				y: i,
				travel: NaN
			});
		}
	}
	updateKeycaps() {
		let e = !1;
		for (let t of this.keycaps) {
			let n = t.button, r = !n.disabled && (n.matches(":active") || this.keyPulse?.button === n && performance.now() < this.keyPulse.until) ? 1 : n.getAttribute("aria-pressed") === "true" ? .65 : 0, i = n.disabled ? this.black : this.liveLamp;
			(t.travel !== r || t.lamp.material !== i) && (t.travel = r, t.lamp.material = i, t.cap.position.z = (n.id === "ability" ? 13 : n.id === "pass" ? 9.5 : 11) - r * 3, t.cap.rotation.x = (n.id === "pass" ? .06 : .13) - r * .13, t.cap.position.y = t.y - r * 1.5, n.style.setProperty("--legend-travel", r * 1.5 + "px"), e = !0);
		}
		return e;
	}
	clear() {
		this.keycaps = [], this.visibleDevices = [], this.group.clear(), this.geometries.forEach((e) => e.dispose()), this.geometries = [], this.textures.forEach((e) => e.dispose()), this.textures = [], this.temporaryMaterials.forEach((e) => e.dispose()), this.temporaryMaterials = [], this.state = {
			cards: 0,
			ordinaryPorts: 0,
			servicePorts: 0,
			ribbonRuns: 0,
			bolts: 0,
			glassPanes: 0,
			inspectionWindows: 0,
			housingLayers: 0
		}, this.selectedLight.intensity = 0;
	}
	draw() {
		if (!this.synced || this.disposed || this.renderer.getContext().isContextLost()) return;
		let e = this.host.getBoundingClientRect(), t = Math.max(1, e.width), n = Math.max(1, e.height), r = this.host.querySelector("#hand"), i = [...r.querySelectorAll(".lab-hand-card")].map((t) => this.rect(t, e)), a = this.rect(this.host.querySelector(".hand-bay"), e), o = this.rect(this.host.querySelector(".command-bay"), e), s = this.rect(this.host.querySelector(".command-screen"), e), c = [...this.host.querySelectorAll(".lab-controls button,.lab-controls select")].map((t) => [
			t.id,
			t.hidden,
			t.disabled,
			this.rect(t, e)
		]), l = this.rect(this.host.querySelector("#tactical-actions"), e), u = JSON.stringify({
			w: t,
			h: n,
			rects: i,
			left: a,
			right: o,
			display: s,
			bank: l,
			controlsState: c,
			cards: this.cards.map((e) => [
				e.card.id,
				e.selected,
				e.wire,
				e.owner,
				e.image.src
			]),
			options: this.options
		});
		if (u === this.signature) {
			let e = this.updateKeycaps();
			(this.updateLight() || this.lightDirty || e) && this.render(e);
			return;
		}
		this.signature = u;
		let d = Te(this.options.quality, t);
		this.renderer.setPixelRatio(se(this.options.quality, t)), this.renderer.setSize(t, n, !1), this.renderer.shadowMap.enabled = !d, this.antialias.resize(t, n, this.renderer.getPixelRatio(), d), this.camera.left = 0, this.camera.right = t, this.camera.top = 0, this.camera.bottom = -n, this.camera.position.set(0, 0, 1e3), this.camera.lookAt(0, 0, 0), this.camera.updateProjectionMatrix(), this.clear(), this.cardRects = i, this.displayRect = s, this.devices.forEach((e, t) => {
			e && (!this.cards[t] || e.key !== this.deviceFactory.key(this.cards[t], d)) && (e.dispose(), this.devices[t] = void 0);
		});
		let f = o.y > a.y + a.height * .5, p = this.rect(this.host.querySelector(".lab-controls"), e), m = this.rect(r, e), h = {
			x: a.x + 17,
			y: m.y,
			width: f ? a.width - 35 : Math.min(a.width - 35, t * .565 - 17),
			height: Math.max(1, r.clientHeight)
		}, g = {
			x: s.x - 4,
			y: s.y - 4,
			width: s.width + 8,
			height: Math.max(s.y + s.height, p.y + p.height) - s.y + 8
		};
		f ? (this.fascia(a, [h], [0, .58]), this.fascia(o, [g], [.62, 1])) : this.fascia({
			x: 0,
			y: 0,
			width: t,
			height: n
		}, [h, g], [0, 1]);
		let _ = h.x + h.width / 2, v = -h.y - h.height / 2;
		this.plate(h.width + 3, h.height + 3, 13, _, v, cr, this.graphite, {
			w: h.width - 5,
			h: Math.max(1, h.height - 5)
		}), this.trayHalfSize.set(h.width / 2, h.height / 2);
		let y = new O(this.geometry(new M(h.width, h.height)), this.trayFinish);
		y.position.set(_, v, cr), y.receiveShadow = !0, this.group.add(y), this.screen(g.width, g.height, g.x + g.width / 2, -g.y - g.height / 2, 4), l.width > 0 && l.height > 0 && (this.actionBank(l, Array.from(this.host.querySelectorAll(".tactical-button")), e), this.updateKeycaps()), this.host.querySelectorAll(".lab-controls button,.lab-controls select").forEach((t) => {
			if (t.hidden) return;
			let n = this.rect(t, e);
			this.plate(n.width - 2, n.height - 2, 3, n.x + n.width / 2, -n.y - n.height / 2, 7, t.disabled ? this.black : this.metal);
		});
		let b = r.getBoundingClientRect(), x = matchMedia("(max-width:1024px) and (orientation:portrait)").matches ? 0 : 12;
		this.clipPlanes[0].constant = -(b.left - e.left - x), this.clipPlanes[1].constant = b.right - e.left, this.clipPlanes[2].constant = h.y + h.height - 2.5, this.deviceFactory.setClipping(this.clipPlanes), this.cards.forEach((t, n) => {
			let a = i[n];
			a && a.x + a.width > r.getBoundingClientRect().left - e.left && a.x < r.getBoundingClientRect().right - e.left && this.handCard(t, a, n);
		}), this.updateLight(), this.render(!0);
	}
	render(e) {
		this.renderer.info.reset(), this.renderer.shadowMap.needsUpdate = e, this.composer.render(), this.presented = this.fasciaSettled, this.lightDirty = !1, this.frames++;
	}
	jointAudit() {
		let e = 0, t = 0, n = 1e400, r = 0;
		for (let { device: i, unit: a } of this.visibleDevices) {
			let o = i.joint;
			e += o.clamps, t = Math.max(t, o.maxAngle), n = Math.min(n, o.minEngagement * a), r = Math.max(r, o.maxClearance * a);
		}
		return {
			clamps: e,
			maxAngle: t,
			minEngagement: e ? n : 0,
			maxClearance: r
		};
	}
	audit() {
		return {
			backend: "three-mesh",
			deviceModels: this.visibleDevices.map(({ device: e }) => e.audit),
			deviceCache: this.deviceFactory.audit(),
			joint: this.jointAudit(),
			inspectionLight: this.inspectionLight.intensity,
			...this.state,
			totalHandCards: this.cards.length,
			finalFasciaPreserved: !0,
			faceTextureLoaded: !!this.faceMap.image?.width,
			transparentScreens: !0,
			handGlassMetalFrames: 0,
			handGlassIOR: 1.46,
			phosphor: this.options.tone,
			screenOpacity: this.options.opacity,
			lowQuality: !this.renderer.shadowMap.enabled,
			cardRects: this.cardRects,
			displayRect: this.displayRect,
			geometries: this.renderer.info.memory.geometries,
			textures: this.renderer.info.memory.textures,
			drawCalls: this.renderer.info.render.calls,
			contextLost: this.renderer.getContext().isContextLost()
		};
	}
	context() {
		return this.contextExtension;
	}
	energyAudit() {
		return {
			frames: this.frames,
			pending: this.scheduler.pending,
			targetFps: be(this.options.quality, this.host.clientWidth),
			lowQuality: Te(this.options.quality, this.host.clientWidth),
			pixelRatio: this.renderer.getPixelRatio(),
			shadows: this.renderer.shadowMap.enabled,
			antialias: this.antialias.audit()
		};
	}
	visibility = () => {
		this.lightDirty = !0, this.scheduler.setPaused(document.hidden || this.renderer.getContext().isContextLost());
	};
	lost = (e) => {
		e.preventDefault(), this.scheduler.setPaused(!0), this.onFailure();
	};
	restored = () => {
		this.environment.dispose(), this.environment = this.makeEnvironment(), this.scene.environment = this.environment.texture, this.signature = "", this.scheduler.setPaused(document.hidden), this.onRestored();
	};
	dispose() {
		this.keyInput.abort(), this.disposed = !0, this.scheduler.dispose(), this.observer.disconnect(), document.removeEventListener("visibilitychange", this.visibility);
		let e = this.host.querySelector("#hand");
		e.removeEventListener("scroll", this.invalidate), e.removeEventListener("pointermove", this.point), e.removeEventListener("pointerleave", this.unpoint);
		let t = this.renderer.domElement;
		t.removeEventListener("webglcontextlost", this.lost), t.removeEventListener("webglcontextrestored", this.restored), this.clear(), this.deviceFactory.dispose(), this.materials.forEach((e) => e.dispose()), this.gunmetal.dispose(), this.faceMap.dispose(), this.contactMap.dispose(), this.shadowLight.shadow.dispose(), this.brushedFinish.dispose(), this.environment.dispose(), this.renderPass.dispose(), this.outputPass.dispose(), this.antialias.dispose(), this.composer.dispose(), this.renderer.dispose(), t.remove();
	}
}, ur = {
	linjin: -9,
	baici: 203,
	youzhun: -5,
	lishan: 182,
	hongling: 184,
	linghao: 192
}, dr = {
	linjin: [
		1,
		.37,
		.065
	],
	lishan: [
		1,
		.55,
		.12
	],
	baici: [
		.19,
		.57,
		1
	],
	youzhun: [
		.08,
		.86,
		.82
	],
	hongling: [
		1,
		.23,
		.14
	],
	linghao: [
		.47,
		.87,
		1
	]
}, fr = () => new L({
	depthTest: !1,
	depthWrite: !1,
	transparent: !0,
	blending: 5,
	blendSrc: 201,
	blendDst: 201,
	uniforms: {
		uColor: { value: new C() },
		uDir: { value: new m() },
		uAge: { value: 0 },
		uPower: { value: 0 },
		uHit: { value: 0 }
	},
	vertexShader: "\n    varying vec2 local;\n    void main() { local = (uv - .5) * vec2(2., -2.); gl_Position = vec4(position.xy, 0., 1.); }\n  ",
	fragmentShader: "\n    varying vec2 local;\n    uniform vec3 uColor;\n    uniform vec2 uDir;\n    uniform float uAge, uPower, uHit;\n    float hash(vec2 p) {\n      vec3 h = fract(p.xyx * .1031);\n      h += dot(h, h.yzx + 33.33);\n      return fract((h.x + h.y) * h.z);\n    }\n    float noise2(vec2 p) {\n      vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);\n      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),\n                 mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);\n    }\n    float flow(vec2 p) {\n      return .56*noise2(p) + .29*noise2(p*2.07+11.) + .15*noise2(p*4.31-7.);\n    }\n    float embers(vec2 p, float t) {\n      float sum = 0.;\n      for (int i=0; i<8; i++) {\n        vec2 seed = vec2(float(i)+1., 17.);\n        float born = .32*hash(seed);\n        float life = (t-born)*1.4;\n        float angle = (hash(seed+2.)-.5)*mix(1.,6.28,uHit);\n        vec2 travel = vec2(cos(angle),sin(angle));\n        vec2 delta = p-travel*(.05+life*(.43+.42*hash(seed+4.)));\n        vec2 along = vec2(dot(delta,travel)/.035, dot(delta,vec2(-travel.y,travel.x))/.009);\n        sum += exp(-dot(along,along))*smoothstep(0.,.10,life)*(1.-smoothstep(.45,1.,life));\n      }\n      return sum;\n    }\n    void main() {\n      vec2 p = vec2(dot(local,uDir), dot(local,vec2(-uDir.y,uDir.x)));\n      float t = uAge, r = length(p), haze, threads, core;\n      if (uHit < .5) {\n        float x = max(0.,p.x);\n        float end = smoothstep(-.19,.03,p.x)*(1.-smoothstep(.30,.97,p.x));\n        vec2 advect = vec2(p.x*4.8-t*3.4,p.y*8.5+t*.7);\n        float n = flow(advect);\n        float bend = (flow(vec2(p.x*4.-t*2.6,2.+t))-.5)*(.13+.43*x);\n        float y = p.y-bend;\n        float w = .075+.16*x;\n        float plume = exp(-y*y/(w*w))*end;\n        float folds = abs(y/w + (n-.52)*2.7 + .34*sin(p.x*13.-t*4.));\n        float second = abs(y/w-.72 + (flow(advect*1.3+5.)-.5)*3.3);\n        threads = (exp(-5.5*folds)+.58*exp(-6.*second))*end*(.25+1.1*n);\n        haze = .64*plume*(.16+.94*n) + .27*exp(-12.*r*r);\n        core = .88*exp(-p.x*p.x/.013-p.y*p.y/.0032);\n      } else {\n        float n = flow(p*4.3 + vec2(-t*1.8,t*.8));\n        float radius = .13+.56*t;\n        float shell = r-radius-(n-.5)*.26;\n        float arc = smoothstep(.23,.64,flow(p*3.2 + vec2(.8,-t)));\n        float curl = shell+.08+.09*sin(p.y*11.+n*4.-t*5.);\n        threads = arc*(1.18*exp(-abs(shell)*38.)+.38*exp(-abs(curl)*35.));\n        float wake = exp(-shell*shell/.025)*(.15+.85*arc);\n        haze = .49*wake + exp(-r*r/(.055+.038*t))*(.14+.7*n);\n        core = .60*exp(-r*r/.006)*(1.-smoothstep(.1,.77,t));\n      }\n      // 发射光与宽光晕分开累计。仅峰值中心稍偏白，其余区域保留底图的明暗细节。\n      float edge = 1.-smoothstep(.86,1.,r);\n      vec3 radiance = uColor*(1.24*haze + 1.52*threads)\n                    + mix(uColor,vec3(1.),.60)*(core+.93*embers(p,t));\n      vec3 emission = 1.-exp(-radiance*uPower*edge*1.24);\n      float alpha = max(emission.r,max(emission.g,emission.b));\n      gl_FragColor = vec4(emission,alpha);\n    }\n  "
}), pr = class {
	viewport;
	gpu;
	failed = !1;
	field = fr();
	mesh = new O(new M(2, 2), this.field);
	camera = new j();
	cues = /* @__PURE__ */ new Map();
	frame = 0;
	lastDraw = 0;
	strength = .7;
	constructor(e) {
		this.viewport = e, this.mesh.frustumCulled = !1;
	}
	setViewport(e) {
		this.cues.clear(), this.viewport = e, this.gpu && (this.gpu.domElement.hidden = !0, e.after(this.gpu.domElement));
	}
	play(e) {
		this.cues.set(e.sprite, e), this.wake();
	}
	setStrength(e) {
		this.strength = e, !e && this.gpu && (this.gpu.domElement.hidden = !0), this.wake();
	}
	wake() {
		!this.failed && !this.frame && !document.hidden && this.strength && this.cues.size && (this.frame = requestAnimationFrame(this.draw));
	}
	draw = (e) => {
		this.frame = 0;
		for (let [e, t] of this.cues) (t.animation.playState === "idle" || t.animation.playState === "finished") && this.cues.delete(e);
		if (document.hidden || !this.strength || !this.cues.size) {
			this.gpu && (this.gpu.domElement.hidden = !0);
			return;
		}
		if (e - this.lastDraw < 31.25) {
			this.wake();
			return;
		}
		if (this.lastDraw = e, !this.gpu) {
			try {
				this.gpu = new le({
					alpha: !0,
					premultipliedAlpha: !0,
					antialias: !1,
					depth: !1,
					stencil: !1
				});
			} catch {
				this.failed = !0;
				return;
			}
			this.gpu.autoClear = !1, this.gpu.setClearColor(0, 0), this.gpu.domElement.className = "fighter-light-field", this.gpu.domElement.setAttribute("aria-hidden", "true"), this.viewport.after(this.gpu.domElement);
		}
		let t = this.gpu, n = t.domElement, r = this.viewport.getBoundingClientRect(), i = Math.min(1, 1152 / Math.max(1, r.width)), a = Math.max(1, Math.round(r.width * i)), o = Math.max(1, Math.round(r.height * i));
		(n.width !== a || n.height !== o) && t.setSize(a, o, !1), n.style.height = r.height + "px", t.clear();
		let s = !1;
		for (let e of this.cues.values()) {
			let n = Number(e.animation.currentTime) / e.frameMs - e.first, a = Math.floor(n), o = e.points[a];
			if (!o) continue;
			let c = e.sprite.getBoundingClientRect();
			if (!c.width) continue;
			let l = c.width * (e.kind === "hit" ? .63 : .94), u = c.left - r.left + c.width * (e.facing < 0 ? 100 - o[0] : o[0]) / 100, f = c.top - r.top + c.height * o[1] / 100, p = (ur[e.source] ?? 0) * Math.PI / 180, m = this.field.uniforms;
			m.uDir.value.set(Math.cos(p) * e.facing, Math.sin(p)), m.uColor.value.fromArray(dr[e.source] ?? dr.linjin), m.uAge.value = n / e.points.length, m.uPower.value = this.strength * d.lerp(o[2], e.points[a + 1]?.[2] ?? 0, n - a), m.uHit.value = +(e.kind === "hit"), t.setViewport((u - l / 2) * i, (r.height - f - l / 2) * i, l * i, l * i), t.render(this.mesh, this.camera), s = !0;
		}
		n.hidden = !s, this.wake();
	};
	dispose() {
		cancelAnimationFrame(this.frame), this.cues.clear(), this.mesh.geometry.dispose(), this.field.dispose(), this.gpu?.dispose(), this.gpu?.domElement.remove();
	}
}, mr = {
	size: 448,
	actors: /* @__PURE__ */ JSON.parse("{\"linjin\":{\"name\":\"林烬\",\"en\":\"LIN JIN\",\"tint\":\"#ff7438\",\"h\":0.936,\"dir\":1,\"order\":[\"base\",\"cross\",\"rise\"],\"names\":[\"直拳\",\"摆拳\",\"升拳\"],\"attacks\":{\"base\":{\"pose\":4,\"target\":\"head\",\"angle\":-3,\"at\":[0.513,-0.807]},\"cross\":{\"pose\":3,\"target\":\"body\",\"angle\":7,\"at\":[0.241,-0.643]},\"rise\":{\"pose\":4,\"target\":\"lift\",\"angle\":-72,\"at\":[0.169,-0.958]}},\"keys\":{\"idle\":{\"row\":0,\"poses\":[[177.1875,426.125,389.375,-0.273,0.274,-0.283,0.282,1.007],[177.1875,426.125,389.375,-0.273,0.272,-0.283,0.279,0.976],[177.1875,426.125,389.375,-0.273,0.274,-0.28,0.282,0.945],[177.1875,426.125,389.375,-0.273,0.274,-0.28,0.282,0.915],[177.1875,426.125,389.375,-0.273,0.274,-0.283,0.282,0.922],[177.1875,426.125,389.375,-0.273,0.272,-0.28,0.279,0.969],[177.1875,426.125,389.375,-0.273,0.272,-0.28,0.279,0.989],[177.1875,426.125,389.375,-0.273,0.272,-0.28,0.279,0.999]]},\"base\":{\"row\":1,\"poses\":[[177.1875,426.125,389.375,-0.268,0.269,-0.275,0.282,1.007],[177.1875,426.125,389.375,-0.293,0.313,-0.301,0.321,0.956],[177.1875,426.125,389.375,-0.288,0.336,-0.304,0.354,0.956],[177.1875,426.125,389.375,-0.27,0.344,-0.291,0.426,0.974],[177.1875,426.125,389.375,-0.288,0.372,-0.298,0.539,0.984],[177.1875,426.125,389.375,-0.309,0.357,-0.316,0.377,0.984],[177.1875,426.125,389.375,-0.306,0.326,-0.316,0.339,0.989],[177.1875,426.125,389.375,-0.28,0.279,-0.288,0.287,1.007]]},\"hit\":{\"row\":2,\"poses\":[[177.1875,426.125,389.375,-0.273,0.272,-0.28,0.282,1.007],[177.1875,426.125,389.375,-0.273,0.272,-0.28,0.282,0.994],[177.1875,426.125,389.375,-0.275,0.274,-0.334,0.285,1.012],[177.1875,426.125,389.375,-0.286,0.269,-0.37,0.282,0.969],[177.1875,426.125,389.375,-0.306,0.272,-0.373,0.282,0.976],[177.1875,426.125,389.375,-0.375,0.331,-0.391,0.339,0.884],[177.1875,426.125,389.375,-0.37,0.305,-0.386,0.315,0.709],[177.1875,426.125,389.375,-0.378,0.318,-0.386,0.328,0.581]]},\"win\":{\"row\":3,\"poses\":[[177.1875,426.125,389.375,-0.265,0.267,-0.273,0.274,1.007],[177.1875,426.125,389.375,-0.265,0.264,-0.273,0.274,1.01],[177.1875,426.125,389.375,-0.265,0.267,-0.273,0.274,1.004],[177.1875,426.125,389.375,-0.265,0.267,-0.273,0.274,1.017],[177.1875,426.125,389.375,-0.265,0.267,-0.273,0.274,1.012],[177.1875,426.125,389.375,-0.265,0.264,-0.275,0.274,1.002],[177.1875,426.125,389.375,-0.265,0.264,-0.273,0.282,1.004],[177.1875,426.125,389.375,-0.265,0.267,-0.273,0.274,1.04]]},\"cross\":{\"row\":4,\"poses\":[[224,415,378,-0.271,0.271,-0.278,0.281,1.005],[224,415,378,-0.306,0.306,-0.313,0.316,0.923],[224,415,378,-0.3,0.3,-0.336,0.31,0.995],[224,415,378,-0.292,0.292,-0.313,0.302,0.988],[224,415,378,-0.284,0.284,-0.319,0.293,0.991],[224,415,378,-0.308,0.308,-0.315,0.317,0.953],[224,415,378,-0.308,0.308,-0.315,0.317,0.986],[224,415,378,-0.27,0.27,-0.277,0.279,1.002]]},\"rise\":{\"row\":5,\"poses\":[[224,415,378,-0.259,0.259,-0.266,0.268,1.005],[224,415,378,-0.274,0.274,-0.281,0.284,0.887],[224,415,378,-0.275,0.275,-0.296,0.285,0.788],[224,415,378,-0.28,0.28,-0.287,0.289,0.939],[224,415,378,-0.289,0.289,-0.296,0.299,1.009],[224,415,378,-0.269,0.269,-0.286,0.3,1.026],[224,415,378,-0.271,0.271,-0.278,0.282,0.981],[224,415,378,-0.281,0.281,-0.288,0.291,0.998]]},\"react\":{\"row\":6,\"poses\":[[224,415,378,-0.287,0.287,-0.296,0.296,1.005],[224,415,378,-0.245,-0.103,-0.252,0.241,1],[224,415,378,-0.219,0.219,-0.226,0.264,0.974],[224,415,378,-0.291,0.291,-0.298,0.305,0.866],[224,415,378,-0.318,0.318,-0.328,0.342,0.785],[224,415,378,-0.308,0.308,-0.315,0.317,0.95],[224,415,378,-0.324,0.324,-0.334,0.334,1.002],[224,415,378,-0.292,0.292,-0.3,0.302,1.002]]}},\"guard\":{\"width\":288,\"left\":33,\"columns\":8,\"period\":192,\"min\":-0.2727,\"max\":0.2743,\"outlines\":[[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9891],[-0.2727,0.2743,0.9891],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9942],[-0.2727,0.2743,0.9942],[-0.2727,0.2743,0.9942],[-0.2727,0.2743,0.9968],[-0.2727,0.2743,0.9968],[-0.2727,0.2743,0.9968],[-0.2727,0.2743,0.9942],[-0.2727,0.2743,0.9942],[-0.2727,0.2743,0.9942],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9917],[-0.2727,0.2743,0.9891],[-0.2727,0.2743,0.9891],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9839],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9891],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9839],[-0.2727,0.2743,0.9839],[-0.2727,0.2743,0.9839],[-0.2727,0.2743,0.9839],[-0.2727,0.2743,0.9839],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9865],[-0.2727,0.2743,0.9891],[-0.2727,0.2743,0.9891],[-0.2727,0.2743,0.9891],[-0.2727,0.2743,0.9917]]}},\"baici\":{\"name\":\"白瓷\",\"en\":\"BAI CI\",\"tint\":\"#92e4ff\",\"h\":0.968,\"dir\":-1,\"order\":[\"cross\",\"base\",\"spin\"],\"names\":[\"后手直拳\",\"高踢\",\"回身蹬\"],\"attacks\":{\"base\":{\"pose\":4,\"target\":\"head\",\"angle\":-24,\"at\":[-0.555,-0.842]},\"cross\":{\"pose\":4,\"target\":\"head\",\"angle\":-3,\"at\":[-0.407,-0.833]},\"spin\":{\"pose\":4,\"target\":\"body\",\"angle\":4,\"at\":[-0.504,-0.689]}},\"keys\":{\"idle\":{\"row\":0,\"poses\":[[297.5,420,385,-0.204,0.206,-0.212,0.217,1.008],[297.5,420,385,-0.204,0.206,-0.212,0.214,0.987],[297.5,420,385,-0.201,0.206,-0.209,0.217,0.951],[297.5,420,385,-0.204,0.206,-0.212,0.214,0.917],[297.5,420,385,-0.201,0.206,-0.209,0.217,0.958],[297.5,420,385,-0.201,0.206,-0.212,0.214,0.987],[297.5,420,385,-0.201,0.206,-0.209,0.217,1.005],[297.5,420,385,-0.204,0.206,-0.212,0.214,1.008]]},\"base\":{\"row\":1,\"poses\":[[297.5,420,385,-0.212,0.212,-0.219,0.222,1.008],[297.5,420,385,-0.219,0.219,-0.23,0.256,0.987],[297.5,420,385,0.121,0.206,-0.144,0.3,0.987],[297.5,420,385,0.113,0.196,-0.284,0.386,0.984],[297.5,420,385,0.077,0.157,-0.583,0.386,0.974],[297.5,420,385,0.092,0.175,-0.183,0.386,0.995],[297.5,420,385,0.123,0.209,-0.162,0.321,1.003],[297.5,420,385,-0.212,0.212,-0.219,0.222,1.005]]},\"hit\":{\"row\":2,\"poses\":[[297.5,420,385,-0.199,0.204,-0.206,0.214,1.008],[297.5,420,385,-0.201,0.204,-0.212,0.212,0.992],[297.5,420,385,-0.201,0.204,-0.222,0.217,1.005],[297.5,420,385,-0.191,0.212,-0.232,0.287,0.984],[297.5,420,385,-0.258,0.297,-0.266,0.344,0.995],[297.5,420,385,-0.287,0.339,-0.295,0.347,0.883],[297.5,420,385,-0.256,0.323,-0.388,0.352,0.712],[297.5,420,385,-0.264,0.331,-0.297,0.368,0.584]]},\"win\":{\"row\":3,\"poses\":[[297.5,420,385,-0.206,0.209,-0.214,0.219,1.008],[297.5,420,385,-0.206,0.209,-0.214,0.219,1.008],[297.5,420,385,-0.206,0.209,-0.214,0.219,1.008],[297.5,420,385,-0.206,0.209,-0.214,0.219,1.005],[297.5,420,385,-0.206,0.209,-0.214,0.219,1.005],[297.5,420,385,-0.206,0.209,-0.214,0.219,1.005],[297.5,420,385,-0.206,0.206,-0.217,0.217,1.01],[297.5,420,385,-0.206,0.206,-0.243,0.217,1.016]]},\"cross\":{\"row\":4,\"poses\":[[224,415,378,-0.22,0.22,-0.23,0.232,1.005],[224,415,378,-0.246,0.246,-0.254,0.256,0.993],[224,415,378,-0.279,0.279,-0.286,0.288,0.986],[224,415,378,-0.273,0.273,-0.408,0.296,0.986],[224,415,378,-0.288,0.288,-0.455,0.305,1],[224,415,378,-0.289,0.289,-0.351,0.304,1.005],[224,415,378,-0.283,0.283,-0.29,0.293,1.007],[224,415,378,-0.255,0.255,-0.262,0.267,1.012]]},\"spin\":{\"row\":5,\"poses\":[[224,415,378,-0.241,0.241,-0.248,0.25,1.005],[224,415,378,-0.12,0.12,-0.156,0.175,0.991],[224,415,378,-0.067,0.124,-0.166,0.393,0.991],[224,415,378,0.02,0.126,-0.195,0.489,0.991],[224,415,378,0.013,0.166,-0.558,0.445,0.986],[224,415,378,0.008,0.143,-0.23,0.341,0.983],[224,415,378,-0.238,0.238,-0.248,0.264,0.988],[224,415,378,-0.257,0.257,-0.264,0.269,1]]},\"react\":{\"row\":6,\"poses\":[[224,415,378,-0.232,0.232,-0.239,0.242,1.005],[224,415,378,0.095,0.253,-0.116,0.286,0.988],[224,415,378,-0.239,0.239,-0.246,0.249,0.972],[224,415,378,-0.258,0.258,-0.265,0.27,0.9],[224,415,378,-0.319,0.319,-0.328,0.335,0.82],[224,415,378,-0.293,0.293,-0.303,0.303,0.942],[224,415,378,-0.29,0.29,-0.297,0.299,1.002],[224,415,378,-0.235,0.235,-0.244,0.244,1.005]]}},\"guard\":{\"width\":288,\"left\":154,\"columns\":8,\"period\":224,\"min\":-0.2039,\"max\":0.2091,\"outlines\":[[-0.2039,0.2091,0.9974],[-0.2039,0.2065,0.9974],[-0.2039,0.2065,0.9974],[-0.2039,0.2065,0.9974],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2065,1],[-0.2039,0.2091,1],[-0.2039,0.2091,1],[-0.2039,0.2091,1],[-0.2039,0.2091,0.9974],[-0.2039,0.2091,0.9974],[-0.2039,0.2091,0.9974],[-0.2039,0.2091,0.9974],[-0.2039,0.2091,0.9974],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9896],[-0.2039,0.2091,0.9896],[-0.2039,0.2091,0.9896],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9922],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9948],[-0.2039,0.2091,0.9974]]}},\"youzhun\":{\"name\":\"游隼\",\"en\":\"YOU ZHUN\",\"tint\":\"#33e2bd\",\"h\":1.01,\"dir\":1,\"order\":[\"base\",\"low\",\"spin\"],\"names\":[\"突进拳\",\"低扫\",\"转身鞭拳\"],\"attacks\":{\"base\":{\"pose\":4,\"target\":\"body\",\"angle\":-5,\"at\":[0.582,-0.743]},\"low\":{\"pose\":4,\"target\":\"leg\",\"angle\":19,\"at\":[0.482,-0.463]},\"spin\":{\"pose\":4,\"target\":\"side\",\"angle\":-7,\"at\":[0.468,-0.816]}},\"keys\":{\"idle\":{\"row\":0,\"poses\":[[177.625,433.125,407.75,-0.254,0.256,-0.261,0.266,1.008],[177.625,433.125,407.75,-0.254,0.256,-0.261,0.268,0.981],[177.625,433.125,407.75,-0.254,0.256,-0.261,0.266,0.947],[177.625,433.125,407.75,-0.254,0.256,-0.261,0.266,0.905],[177.625,433.125,407.75,-0.254,0.256,-0.264,0.266,0.94],[177.625,433.125,407.75,-0.254,0.256,-0.261,0.268,0.979],[177.625,433.125,407.75,-0.254,0.256,-0.261,0.266,1.001],[177.625,433.125,407.75,-0.254,0.256,-0.261,0.266,1.003]]},\"base\":{\"row\":1,\"poses\":[[177.625,433.125,407.75,-0.257,0.258,-0.264,0.266,1.008],[177.625,433.125,407.75,-0.254,0.268,-0.264,0.278,0.91],[177.625,433.125,407.75,-0.212,0.268,-0.237,0.369,0.903],[177.625,433.125,407.75,-0.252,0.366,-0.279,0.464,0.949],[177.625,433.125,407.75,-0.33,0.513,-0.338,0.609,0.93],[177.625,433.125,407.75,-0.269,0.381,-0.276,0.391,0.952],[177.625,433.125,407.75,-0.257,0.298,-0.266,0.307,0.994],[177.625,433.125,407.75,-0.269,0.273,-0.276,0.283,1.001]]},\"hit\":{\"row\":2,\"poses\":[[177.625,433.125,407.75,-0.293,0.295,-0.301,0.305,1.008],[177.625,433.125,407.75,-0.291,0.293,-0.298,0.3,0.984],[177.625,433.125,407.75,-0.288,0.293,-0.298,0.317,1.008],[177.625,433.125,407.75,-0.301,0.29,-0.374,0.3,0.971],[177.625,433.125,407.75,-0.308,0.276,-0.374,0.298,0.991],[177.625,433.125,407.75,-0.328,0.285,-0.36,0.339,0.864],[177.625,433.125,407.75,-0.338,0.283,-0.355,0.413,0.655],[177.625,433.125,407.75,-0.342,0.285,-0.355,0.312,0.579]]},\"win\":{\"row\":3,\"poses\":[[177.625,433.125,407.75,-0.261,0.263,-0.271,0.273,1.008],[177.625,433.125,407.75,-0.261,0.263,-0.269,0.273,1.003],[177.625,433.125,407.75,-0.261,0.263,-0.269,0.276,1.006],[177.625,433.125,407.75,-0.264,0.263,-0.271,0.273,1.006],[177.625,433.125,407.75,-0.261,0.263,-0.271,0.273,1.006],[177.625,433.125,407.75,-0.261,0.263,-0.269,0.273,1.006],[177.625,433.125,407.75,-0.261,0.263,-0.269,0.273,1.006],[177.625,433.125,407.75,-0.261,0.263,-0.269,0.418,1.006]]},\"low\":{\"row\":4,\"poses\":[[224,415,378,-0.288,0.288,-0.297,0.297,1.005],[224,415,378,-0.246,0.246,-0.263,0.356,0.938],[224,415,378,-0.148,0.033,-0.341,0.241,0.998],[224,415,378,-0.134,0.005,-0.36,0.532,0.99],[224,415,378,-0.172,-0.014,-0.444,0.554,0.981],[224,415,378,-0.192,-0.008,-0.407,0.462,0.979],[224,415,378,-0.186,0.014,-0.351,0.263,0.99],[224,415,378,-0.288,0.288,-0.302,0.3,1.005]]},\"spin\":{\"row\":5,\"poses\":[[224,415,378,-0.269,0.269,-0.276,0.279,1.005],[224,415,378,-0.227,0.227,-0.234,0.314,0.915],[224,415,378,-0.247,0.247,-0.304,0.259,0.984],[224,415,378,-0.318,0.318,-0.346,0.327,0.995],[224,415,378,-0.362,0.362,-0.372,0.513,1.002],[224,415,378,-0.28,0.28,-0.393,0.398,1.009],[224,415,378,-0.282,0.282,-0.365,0.292,1.002],[224,415,378,-0.292,0.292,-0.299,0.301,1.009]]},\"react\":{\"row\":6,\"poses\":[[224,415,378,-0.286,0.286,-0.293,0.296,1.005],[224,415,378,-0.253,-0.095,-0.267,0.189,1],[224,415,378,-0.192,0.192,-0.242,0.237,0.925],[224,415,378,-0.273,0.273,-0.283,0.318,0.843],[224,415,378,-0.332,0.332,-0.339,0.353,0.803],[224,415,378,-0.313,0.313,-0.323,0.323,0.932],[224,415,378,-0.285,0.285,-0.302,0.335,1.005],[224,415,378,-0.288,0.288,-0.297,0.297,1]]}},\"guard\":{\"width\":288,\"left\":34,\"columns\":8,\"period\":168,\"min\":-0.2541,\"max\":0.256,\"outlines\":[[-0.2541,0.256,0.996],[-0.2541,0.256,0.996],[-0.2541,0.256,0.996],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9911],[-0.2517,0.256,0.9911],[-0.2517,0.256,0.9911],[-0.2517,0.256,0.9911],[-0.2517,0.256,0.9911],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.996],[-0.2541,0.256,0.996],[-0.2541,0.256,0.9985],[-0.2541,0.256,0.9985],[-0.2541,0.256,0.996],[-0.2541,0.256,0.996],[-0.2541,0.256,0.996],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9862],[-0.2541,0.256,0.9862],[-0.2541,0.256,0.9862],[-0.2541,0.256,0.9862],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9862],[-0.2541,0.256,0.9862],[-0.2541,0.256,0.9862],[-0.2541,0.256,0.9862],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9887],[-0.2541,0.256,0.9911],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.9936],[-0.2541,0.256,0.996]]}},\"lishan\":{\"name\":\"砾山\",\"en\":\"LI SHAN\",\"tint\":\"#ffb32c\",\"h\":1.055,\"dir\":-1,\"order\":[\"body\",\"base\",\"slam\"],\"names\":[\"击腹拳\",\"重直拳\",\"下砸\"],\"attacks\":{\"base\":{\"pose\":4,\"target\":\"head\",\"angle\":-1,\"at\":[-0.543,-0.776]},\"body\":{\"pose\":4,\"target\":\"body\",\"angle\":5,\"at\":[-0.281,-0.573]},\"slam\":{\"pose\":4,\"target\":\"smash\",\"angle\":38,\"at\":[-0.546,-0.348]}},\"keys\":{\"idle\":{\"row\":0,\"poses\":[[270.8125,422.625,388.5,-0.231,0.232,-0.239,0.24,1.008],[270.8125,422.625,388.5,-0.231,0.232,-0.239,0.26,0.993],[270.8125,422.625,388.5,-0.231,0.232,-0.239,0.294,0.957],[270.8125,422.625,388.5,-0.231,0.232,-0.241,0.317,0.928],[270.8125,422.625,388.5,-0.231,0.232,-0.239,0.299,0.957],[270.8125,422.625,388.5,-0.231,0.232,-0.239,0.255,0.985],[270.8125,422.625,388.5,-0.231,0.232,-0.239,0.242,1.005],[270.8125,422.625,388.5,-0.231,0.23,-0.241,0.24,1.005]]},\"base\":{\"row\":1,\"poses\":[[270.8125,422.625,388.5,-0.229,0.23,-0.236,0.24,1.008],[270.8125,422.625,388.5,-0.262,0.248,-0.27,0.258,0.967],[270.8125,422.625,388.5,-0.303,0.276,-0.324,0.286,0.887],[270.8125,422.625,388.5,-0.435,0.379,-0.445,0.387,0.91],[270.8125,422.625,388.5,-0.476,0.376,-0.579,0.384,0.951],[270.8125,422.625,388.5,-0.414,0.353,-0.422,0.402,0.969],[270.8125,422.625,388.5,-0.298,0.284,-0.306,0.294,0.995],[270.8125,422.625,388.5,-0.229,0.23,-0.239,0.24,1.008]]},\"hit\":{\"row\":2,\"poses\":[[270.8125,422.625,388.5,-0.229,0.232,-0.239,0.242,1.008],[270.8125,422.625,388.5,-0.234,0.232,-0.249,0.24,0.987],[270.8125,422.625,388.5,-0.231,0.232,-0.267,0.242,1.013],[270.8125,422.625,388.5,-0.239,0.255,-0.262,0.358,0.962],[270.8125,422.625,388.5,-0.28,0.315,-0.288,0.438,0.931],[270.8125,422.625,388.5,-0.301,0.345,-0.308,0.389,0.838],[270.8125,422.625,388.5,-0.339,0.402,-0.36,0.412,0.707],[270.8125,422.625,388.5,-0.362,0.425,-0.37,0.438,0.64]]},\"win\":{\"row\":3,\"poses\":[[270.8125,422.625,388.5,-0.236,0.24,-0.247,0.25,1.008],[270.8125,422.625,388.5,-0.239,0.24,-0.247,0.25,1.008],[270.8125,422.625,388.5,-0.236,0.24,-0.244,0.25,1.008],[270.8125,422.625,388.5,-0.236,0.24,-0.244,0.253,1.005],[270.8125,422.625,388.5,-0.236,0.24,-0.247,0.253,1.011],[270.8125,422.625,388.5,-0.239,0.24,-0.247,0.25,1.008],[270.8125,422.625,388.5,-0.236,0.24,-0.247,0.25,1.011],[270.8125,422.625,388.5,-0.239,0.24,-0.247,0.25,1.005]]},\"body\":{\"row\":4,\"poses\":[[224,415,378,-0.251,0.251,-0.258,0.263,1.005],[224,415,378,-0.32,0.32,-0.327,0.332,0.969],[224,415,378,-0.342,0.342,-0.349,0.419,0.977],[224,415,378,-0.34,0.34,-0.347,0.451,0.974],[224,415,378,-0.356,0.356,-0.365,0.482,0.979],[224,415,378,-0.352,0.352,-0.359,0.455,0.977],[224,415,378,-0.345,0.345,-0.354,0.413,1],[224,415,378,-0.295,0.295,-0.302,0.306,1.007]]},\"slam\":{\"row\":5,\"poses\":[[224,415,378,-0.283,0.283,-0.29,0.293,1.005],[224,415,378,-0.306,0.306,-0.313,0.351,0.919],[224,415,378,-0.296,0.296,-0.306,0.354,1.029],[224,415,378,-0.01,0.129,-0.26,0.4,1.029],[229,415,378,-0.396,0.396,-0.599,0.432,0.843],[224,415,378,-0.467,0.467,-0.479,0.486,0.798],[224,415,378,-0.335,0.335,-0.344,0.435,0.902],[224,415,378,-0.288,0.288,-0.295,0.298,1.01]]},\"react\":{\"row\":6,\"poses\":[[224,415,378,-0.234,0.234,-0.241,0.246,1.005],[224,415,378,0.09,0.258,-0.239,0.396,1.005],[224,415,378,-0.294,0.294,-0.315,0.315,0.946],[224,415,378,-0.284,0.284,-0.291,0.422,0.875],[224,415,378,-0.351,0.351,-0.358,0.36,0.826],[224,415,378,-0.301,0.301,-0.308,0.327,0.96],[224,415,378,-0.318,0.318,-0.325,0.419,1.009],[224,415,378,-0.28,0.28,-0.287,0.289,1.002]]}},\"guard\":{\"width\":288,\"left\":127,\"columns\":8,\"period\":246,\"min\":-0.2312,\"max\":0.2321,\"outlines\":[[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.99],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9926],[-0.2312,0.2321,0.9952],[-0.2312,0.2321,0.9952]]}}}")
}, hr = {
	size: 448,
	actors: /* @__PURE__ */ JSON.parse("{\"hongling\":{\"name\":\"红绫\",\"h\":0.966,\"dir\":-1,\"tint\":\"#fa735e\",\"order\":[\"base\",\"second\",\"third\"],\"names\":[\"探针直拳\",\"剪线高踢\",\"俯冲钩拳\"],\"attacks\":{\"base\":{\"pose\":3,\"target\":\"head\",\"angle\":-4,\"at\":[-0.487,-0.685]},\"second\":{\"pose\":3,\"target\":\"head\",\"angle\":-28,\"at\":[-0.684,-0.838]},\"third\":{\"pose\":3,\"target\":\"body\",\"angle\":33,\"at\":[-0.422,-0.364]}},\"keys\":{\"idle\":{\"row\":0,\"poses\":[[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099]]},\"base\":{\"row\":1,\"poses\":[[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.9305,417,370,-0.356,0.356,-0.356,0.3593,1.0066],[223.9305,417,370,-0.356,0.356,-0.356,0.3593,1.0066],[223.7748,417,370,-0.3576,0.3576,-0.4934,0.3576,0.9801],[223.6424,417,370,-0.3444,0.3444,-0.3444,0.3444,1.0132],[223.6424,417,370,-0.3444,0.3444,-0.3444,0.3444,1.0132],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099]]},\"hit\":{\"row\":2,\"poses\":[[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[224.2185,417,370,-0.3675,0.3675,-0.3675,0.3675,0.8013],[223.606,417,370,-0.3659,0.3659,-0.3659,0.4818,0.8642],[223.606,417,370,-0.3659,0.3659,-0.3659,0.4818,0.8642],[224.2185,417,370,-0.3675,0.3675,-0.3675,0.3675,0.8013],[224.3907,417,370,-0.3113,0.3113,-0.3113,0.3113,0.7616],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099]]},\"win\":{\"row\":3,\"poses\":[[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[224.3907,417,370,-0.3113,0.3113,-0.3113,0.3113,0.7616],[224.1556,417,370,-0.3593,0.3593,-0.3593,0.3626,0.755],[224.3609,417,370,-0.4652,0.4652,-0.4652,0.4685,0.9305],[224.3609,417,370,-0.4652,0.4652,-0.4652,0.4685,0.9305],[224.0298,417,370,-0.3427,0.3427,-0.3427,0.3858,0.9636],[224.0298,417,370,-0.3427,0.3427,-0.3427,0.3858,0.9636],[224.0298,417,370,-0.3427,0.3427,-0.3427,0.3858,0.9636]]},\"second\":{\"row\":4,\"poses\":[[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[224.3907,417,370,-0.3113,0.3113,-0.3113,0.3113,0.7616],[224.1921,417,370,-0.106,0.106,-0.3377,0.2616,0.9503],[265.798,417,370,-0.1043,0.1043,-0.707,0.303,0.9735],[224.2914,417,370,-0.1093,0.1093,-0.3245,0.2947,0.9735],[224.3907,417,370,-0.3113,0.3113,-0.3113,0.3113,0.7616],[223.9305,417,370,-0.356,0.356,-0.356,0.3593,1.0066],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099]]},\"third\":{\"row\":5,\"poses\":[[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[224.1556,417,370,-0.3593,0.3593,-0.3593,0.3626,0.755],[224.3609,417,370,-0.4652,0.4652,-0.4652,0.4685,0.9305],[223.7848,417,370,-0.4123,0.4123,-0.4421,0.505,0.8444],[224.3444,417,370,-0.3808,0.3808,-0.3841,0.4934,0.755],[224.1556,417,370,-0.3593,0.3593,-0.3593,0.3626,0.755],[224.3907,417,370,-0.3113,0.3113,-0.3113,0.3113,0.7616],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099]]},\"react\":{\"row\":6,\"poses\":[[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[224.1556,417,370,-0.3593,0.3593,-0.3593,0.3626,0.755],[224.2185,417,370,-0.3675,0.3675,-0.3675,0.3675,0.8013],[224.2185,417,370,-0.3675,0.3675,-0.3675,0.3675,0.8013],[224.3907,417,370,-0.3113,0.3113,-0.3113,0.3113,0.7616],[223.8675,417,370,-0.3477,0.3477,-0.3477,0.3543,1.0099],[223.606,417,370,-0.3659,0.3659,-0.3659,0.4818,0.8642],[224.1556,417,370,-0.3593,0.3593,-0.3593,0.3626,0.755]]}},\"guard\":{\"width\":384,\"left\":32,\"columns\":8,\"period\":162,\"min\":-0.3456,\"max\":0.3706,\"outlines\":[[-0.3456,0.3517,1.0108],[-0.3456,0.349,1.0081],[-0.3456,0.349,1.0054],[-0.3456,0.349,1.0027],[-0.3456,0.349,1],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9946],[-0.3456,0.349,0.9919],[-0.3456,0.349,0.9919],[-0.3456,0.349,0.9919],[-0.3456,0.349,0.9919],[-0.3456,0.349,0.9946],[-0.3456,0.349,0.9946],[-0.3456,0.349,0.9973],[-0.3456,0.349,1.0027],[-0.3456,0.349,1.0054],[-0.3456,0.349,1.0081],[-0.3456,0.3544,1.0108],[-0.3456,0.3571,1.0108],[-0.3456,0.3571,1.0135],[-0.3456,0.3598,1.0135],[-0.3456,0.3598,1.0135],[-0.3456,0.3598,1.0135],[-0.3456,0.3598,1.0135],[-0.3456,0.3598,1.0108],[-0.3456,0.3571,1.0108],[-0.3456,0.3571,1.0081],[-0.3456,0.3544,1.0081],[-0.3456,0.3517,1.0081],[-0.3456,0.3517,1.0054],[-0.3456,0.349,1.0054],[-0.3456,0.349,1.0027],[-0.3456,0.349,1.0027],[-0.3456,0.349,1.0027],[-0.3456,0.349,1],[-0.3456,0.349,1],[-0.3456,0.349,1],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.349,0.9973],[-0.3456,0.3544,0.9973],[-0.3456,0.3571,1],[-0.3456,0.3598,1],[-0.3456,0.3625,1],[-0.3456,0.3652,1.0027],[-0.3456,0.3679,1.0054],[-0.3456,0.3706,1.0054],[-0.3456,0.3706,1.0081],[-0.3456,0.3679,1.0108],[-0.3456,0.3679,1.0108],[-0.3456,0.3625,1.0135],[-0.3456,0.3598,1.0135],[-0.3456,0.3571,1.0135]]}},\"linghao\":{\"name\":\"零号\",\"h\":1.077,\"dir\":-1,\"tint\":\"#9fdefb\",\"order\":[\"base\",\"second\",\"third\"],\"names\":[\"活塞重拳\",\"冲压上勾\",\"双锤落闸\"],\"attacks\":{\"base\":{\"pose\":3,\"target\":\"body\",\"angle\":-1,\"at\":[-0.603,-0.679]},\"second\":{\"pose\":3,\"target\":\"lift\",\"angle\":-44,\"at\":[-0.487,-0.945]},\"third\":{\"pose\":3,\"target\":\"smash\",\"angle\":54,\"at\":[-0.437,-0.089]}},\"keys\":{\"idle\":{\"row\":0,\"poses\":[[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037]]},\"base\":{\"row\":1,\"poses\":[[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[223.7306,417,370,-0.4446,0.4446,-0.5037,0.4631,1],[223.7306,417,370,-0.4446,0.4446,-0.5037,0.4631,1],[233.0554,417,370,-0.4705,0.4705,-0.6181,0.5074,0.9815],[224.4133,417,370,-0.4391,0.4391,-0.5055,0.4539,0.9889],[224.4133,417,370,-0.4391,0.4391,-0.5055,0.4539,0.9889],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037]]},\"hit\":{\"row\":2,\"poses\":[[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[223.6162,417,370,-0.4483,0.4483,-0.452,0.4483,0.8745],[223.8081,417,370,-0.4705,0.4705,-0.4742,0.5701,0.9151],[223.8081,417,370,-0.4705,0.4705,-0.4742,0.5701,0.9151],[223.6162,417,370,-0.4483,0.4483,-0.452,0.4483,0.8745],[223.6162,417,370,-0.4373,0.4373,-0.452,0.4373,0.9041],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037]]},\"win\":{\"row\":3,\"poses\":[[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[223.6162,417,370,-0.4373,0.4373,-0.452,0.4373,0.9041],[224.0295,417,370,-0.4613,0.4613,-0.4613,0.4613,0.845],[223.5683,417,370,-0.4465,0.4465,-0.4465,0.4465,1.0185],[223.5683,417,370,-0.4465,0.4465,-0.4465,0.4465,1.0185],[224.2989,417,370,-0.4539,0.4539,-0.4539,0.4797,1.0775],[224.2989,417,370,-0.4539,0.4539,-0.4539,0.4797,1.0775],[224.2989,417,370,-0.4539,0.4539,-0.4539,0.4797,1.0775]]},\"second\":{\"row\":4,\"poses\":[[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[223.6162,417,370,-0.4373,0.4373,-0.452,0.4373,0.9041],[224.2989,417,370,-0.4539,0.4539,-0.4539,0.476,0.8893],[223.7786,417,370,-0.4576,0.4576,-0.5092,0.4576,1.048],[224.203,417,370,-0.4207,0.4207,-0.4428,0.4207,0.9705],[223.6162,417,370,-0.4373,0.4373,-0.452,0.4373,0.9041],[223.7306,417,370,-0.4446,0.4446,-0.5037,0.4631,1],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037]]},\"third\":{\"row\":5,\"poses\":[[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.0295,417,370,-0.4613,0.4613,-0.4613,0.4613,0.845],[223.5683,417,370,-0.4465,0.4465,-0.4465,0.4465,1.0185],[224.4613,417,370,-0.5037,0.5037,-0.5111,0.5037,0.7565],[223.8081,417,370,-0.4742,0.4742,-0.4742,0.4742,0.8266],[224.0295,417,370,-0.4613,0.4613,-0.4613,0.4613,0.845],[223.6162,417,370,-0.4373,0.4373,-0.452,0.4373,0.9041],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037]]},\"react\":{\"row\":6,\"poses\":[[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[224.0295,417,370,-0.4613,0.4613,-0.4613,0.4613,0.845],[223.6162,417,370,-0.4483,0.4483,-0.452,0.4483,0.8745],[223.6162,417,370,-0.4483,0.4483,-0.452,0.4483,0.8745],[223.6162,417,370,-0.4373,0.4373,-0.452,0.4373,0.9041],[224.4723,417,370,-0.4022,0.4022,-0.4354,0.4022,1.0037],[223.8081,417,370,-0.4705,0.4705,-0.4742,0.5701,0.9151],[224.0295,417,370,-0.4613,0.4613,-0.4613,0.4613,0.845]]}},\"guard\":{\"width\":384,\"left\":32,\"columns\":8,\"period\":228,\"min\":-0.4499,\"max\":0.4122,\"outlines\":[[-0.4364,0.4041,1.0054],[-0.4364,0.4041,1.0054],[-0.4391,0.4041,1.0054],[-0.4418,0.4041,1.0054],[-0.4445,0.4041,1.0081],[-0.4445,0.4041,1.0081],[-0.4472,0.4041,1.0081],[-0.4472,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4499,0.4041,1.0081],[-0.4472,0.4041,1.0081],[-0.4472,0.4041,1.0081],[-0.4472,0.4041,1.0081],[-0.4472,0.4041,1.0081],[-0.4445,0.4041,1.0081],[-0.4445,0.4041,1.0081],[-0.4445,0.4041,1.0081],[-0.4418,0.4041,1.0081],[-0.4418,0.4041,1.0081],[-0.4418,0.4041,1.0081],[-0.4418,0.4041,1.0081],[-0.4418,0.4041,1.0081],[-0.4418,0.4041,1.0081],[-0.4418,0.4041,1.0054],[-0.4391,0.4041,1.0054],[-0.4391,0.4041,1.0054],[-0.4391,0.4041,1.0054],[-0.4391,0.4041,1.0054],[-0.4391,0.4041,1.0054],[-0.4391,0.4041,1.0054],[-0.4391,0.4041,1.0027],[-0.4391,0.4041,1.0027],[-0.4364,0.4041,1.0027],[-0.4364,0.4041,1.0027],[-0.4337,0.4041,1],[-0.4337,0.4041,1],[-0.4337,0.4041,1],[-0.431,0.4041,1],[-0.431,0.4068,1],[-0.4283,0.4068,0.9973],[-0.4256,0.4068,0.9973],[-0.4256,0.4095,0.9973],[-0.4256,0.4095,0.9973],[-0.4229,0.4095,0.9973],[-0.4229,0.4122,0.9973],[-0.4229,0.4122,0.9973],[-0.4229,0.4122,0.9973],[-0.4202,0.4122,0.9973],[-0.4229,0.4122,0.9973],[-0.4229,0.4122,0.9973],[-0.4229,0.4095,1],[-0.4229,0.4095,1],[-0.4256,0.4095,1],[-0.4283,0.4068,1],[-0.4283,0.4068,1.0027],[-0.431,0.4041,1.0027],[-0.4337,0.4041,1.0027]]}}}")
}, gr = 18, _r = "#version 300 es\nprecision highp float;\nlayout(location=0) in float depth;\nlayout(location=1) in uvec4 bone;\nlayout(location=2) in vec4 weight;\nuniform mat4 pose[18];\nuniform vec4 placement;\nuniform vec4 bounds;\nuniform int columns;\nout vec2 uv;\nvoid main(){\n  vec2 xy=vec2(float(gl_VertexID % columns),float(gl_VertexID / columns))*bounds.w;\n  xy.y=min(xy.y,bounds.y);\n  xy.x+=bounds.z;\n  vec4 v=vec4(xy,depth/64.0,1.0);\n  vec3 skinned=(pose[bone.x]*v*weight.x+pose[bone.y]*v*weight.y+\n                pose[bone.z]*v*weight.z+pose[bone.w]*v*weight.w).xyz;\n  gl_Position=vec4((skinned.x-bounds.z)*2.0/bounds.x-1.0,1.0-2.0*skinned.y/bounds.y,-skinned.z/512.0,1.0);\n  uv=(xy-placement.xy)/placement.zw;\n}", vr = "#version 300 es\nprecision highp float;\nuniform sampler2D portrait;\nin vec2 uv;\nout vec4 color;\nvoid main(){\n  color=texture(portrait,uv);\n  if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0)))||color.a<0.002)discard;\n}";
function yr(e) {
	let t = e.createProgram();
	for (let [n, r] of [[e.VERTEX_SHADER, _r], [e.FRAGMENT_SHADER, vr]]) {
		let i = e.createShader(n);
		e.shaderSource(i, r), e.compileShader(i), e.attachShader(t, i), e.deleteShader(i);
	}
	if (e.linkProgram(t), !e.getProgramParameter(t, e.LINK_STATUS)) throw Error("拳架着色器不可用");
	return t;
}
var br = class {
	gl;
	skins = /* @__PURE__ */ new Map();
	program;
	uniforms = {};
	canvas;
	constructor(e) {
		this.gl = e, this.canvas = e.canvas, this.program = yr(e), e.useProgram(this.program);
		for (let t of [
			"placement",
			"bounds",
			"columns",
			"pose[0]"
		]) this.uniforms[t] = e.getUniformLocation(this.program, t);
		e.enable(e.DEPTH_TEST), e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !0);
	}
	has(e) {
		return this.skins.has(e) && !this.gl.isContextLost();
	}
	retain(e) {
		let t = this.gl;
		for (let [n, r] of this.skins) if (!e.includes(n)) {
			t.deleteTexture(r.texture), t.deleteVertexArray(r.vao);
			for (let e of r.buffers) t.deleteBuffer(e);
			this.skins.delete(n);
		}
	}
	install(e, t, n) {
		if (this.has(e)) return;
		let r = this.gl, [i, a, o, s, c, l, u, d, f, p] = new Uint16Array(t, 0, 12), m = 40 + f * p * 64;
		if (i !== 17991 || a !== 1 || s !== 448 || !l || f !== 64 || p !== gr || u * d >= 65536 || t.byteLength !== m + 10 * u * d || r.isContextLost()) throw Error("拳架数据不可用");
		let h = new Float32Array(t, 40, f * p * 16), g = new Float32Array(t, 24, 4), _ = new Uint16Array((u - 1) * (d - 1) * 6);
		for (let e = 1, t = 0; e < d; e++) for (let n = 1; n < u; n++) {
			let r = e * u + n;
			_[t++] = r - u - 1, _[t++] = r - u, _[t++] = r, _[t++] = r - u - 1, _[t++] = r, _[t++] = r - 1;
		}
		let v = r.createVertexArray(), y = [r.createBuffer(), r.createBuffer()];
		r.bindVertexArray(v), r.bindBuffer(r.ARRAY_BUFFER, y[0]), r.bufferData(r.ARRAY_BUFFER, new Uint8Array(t, m), r.STATIC_DRAW);
		for (let e = 0; e < 3; e++) r.enableVertexAttribArray(e);
		r.vertexAttribPointer(0, 1, r.SHORT, !1, 10, 0), r.vertexAttribIPointer(1, 4, r.UNSIGNED_BYTE, 10, 2), r.vertexAttribPointer(2, 4, r.UNSIGNED_BYTE, !0, 10, 6), r.bindBuffer(r.ELEMENT_ARRAY_BUFFER, y[1]), r.bufferData(r.ELEMENT_ARRAY_BUFFER, _, r.STATIC_DRAW);
		let b = r.createTexture();
		if (r.bindTexture(r.TEXTURE_2D, b), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MIN_FILTER, r.LINEAR_MIPMAP_LINEAR), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_S, r.CLAMP_TO_EDGE), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_T, r.CLAMP_TO_EDGE), r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, r.RGBA, r.UNSIGNED_BYTE, n), r.generateMipmap(r.TEXTURE_2D), r.getError() !== r.NO_ERROR) throw r.deleteTexture(b), r.deleteVertexArray(v), y.forEach((e) => r.deleteBuffer(e)), Error("高清拳架载入失败");
		this.skins.set(e, {
			vao: v,
			buffers: y,
			texture: b,
			width: o,
			height: s,
			cols: u,
			left: c,
			stride: l,
			count: _.length,
			frames: h,
			rect: g
		});
	}
	paint(e, t, n, r, i) {
		let a = this.skins.get(t), o = this.gl;
		if (!a || o.isContextLost()) return !1;
		let { width: s, height: c, cols: l, left: u, stride: d, rect: f, frames: p } = a, m = e.getTransform(), h = Math.min(3.5, Math.abs(m.d)), g = Math.ceil(s * h), _ = Math.ceil(c * h);
		if (this.canvas.width < g && (this.canvas.width = Math.ceil(g / 128) * 128), this.canvas.height < _ && (this.canvas.height = Math.ceil(_ / 128) * 128), o.viewport(0, this.canvas.height - _, g, _), o.clear(o.COLOR_BUFFER_BIT | o.DEPTH_BUFFER_BIT), o.bindVertexArray(a.vao), o.bindTexture(o.TEXTURE_2D, a.texture), o.uniform4fv(this.uniforms.placement, f), o.uniform4f(this.uniforms.bounds, s, c, u, d), o.uniform1i(this.uniforms.columns, l), o.uniformMatrix4fv(this.uniforms["pose[0]"], !1, p, n * gr * 16, 288), o.drawElements(o.TRIANGLES, a.count, o.UNSIGNED_SHORT, 0), Math.abs(m.d) <= 3.5) {
			let t = Math.sign(m.a);
			e.save(), e.setTransform(t, 0, 0, 1, Math.round(m.e + (u - r) * m.a), Math.round(m.f - i * m.d)), e.drawImage(this.canvas, 0, 0, g, _, 0, 0, g, _), e.restore();
		} else e.drawImage(this.canvas, 0, 0, g, _, u - r, -i, s, c);
		return !0;
	}
}, xr;
function Sr(e) {
	if (xr === void 0) try {
		let t = document.createElement("canvas"), n = t.getContext("webgl2", {
			alpha: !0,
			antialias: !1,
			premultipliedAlpha: !0,
			powerPreference: "low-power"
		});
		xr = n ? new br(n) : null, t.addEventListener("webglcontextlost", () => {
			xr = null, e();
		}, { once: !0 });
	} catch {
		xr = null;
	}
	return xr;
}
function Cr(e, t, n, r, i) {
	return xr?.paint(e, t, n, r, i) ?? !1;
}
// src/fighter-duel.ts
var wr = {
	...mr.actors,
	...hr.actors
}, Tr = mr.size, Er = (e, t = 0, n = 1) => Math.max(t, Math.min(n, e)), Dr = (e, t, n) => e + (t - e) * n;
function Or(e, t, n) {
	let r = Er((n - e) / (t - e));
	return r * r * (3 - 2 * r);
}
var kr = (e, t, n, r, i) => Or(e, t, i) * (1 - Or(n, r, i)), Ar = (e) => {
	let t = Math.sin(e * 754.31 + 17.52) * 43291.78;
	return t - Math.floor(t);
}, jr = {
	first: [0],
	second: [1],
	third: [2],
	double: [0, 1],
	triple: [
		0,
		1,
		2
	],
	idle: [],
	taunt: []
}, Mr = {
	linjin: {
		contacts: [
			16,
			40,
			72
		],
		single: [
			22,
			25,
			30
		],
		tail: 39,
		stride: [
			.036,
			.064,
			.031
		]
	},
	baici: {
		contacts: [
			18,
			48,
			84
		],
		single: [
			24,
			29,
			34
		],
		tail: 40,
		stride: [
			.052,
			.06,
			.076
		]
	},
	youzhun: {
		contacts: [
			14,
			38,
			66
		],
		single: [
			20,
			24,
			25
		],
		tail: 35,
		stride: [
			.057,
			.066,
			.082
		]
	},
	hongling: {
		contacts: [
			14,
			41,
			72
		],
		single: [
			20,
			26,
			30
		],
		tail: 35,
		stride: [
			.052,
			.069,
			.074
		]
	},
	linghao: {
		contacts: [
			21,
			55,
			99
		],
		single: [
			25,
			33,
			39
		],
		tail: 47,
		stride: [
			.042,
			.056,
			.049
		]
	},
	lishan: {
		contacts: [
			20,
			53,
			93
		],
		single: [
			30,
			29,
			40
		],
		tail: 43,
		stride: [
			.084,
			.064,
			.076
		]
	}
}, Nr = /* @__PURE__ */ new Map();
function Pr(e, t = "triple") {
	let n = e + "-" + t, r = Nr.get(n);
	if (r) return r;
	let i = wr[e], a = Mr[e], o = jr[t];
	if (!i || !o) throw Error("未知拳手或动作 " + n);
	let s = o.map((t, n) => {
		let r = i.order[t], s = i.attacks[r], c = n === o.length - 1, l = o.length > 1 ? a.contacts[n] : a.single[t], u = c ? t === 2 ? 1.14 : t === 1 ? 1 : .86 : .63 + n * .15;
		return {
			id: e,
			i: t,
			index: n,
			key: r,
			last: c,
			name: i.names[t],
			when: l,
			receive: l + 2,
			start: 0,
			finish: 0,
			hold: 0,
			power: u * (e === "lishan" ? 1.08 : e === "youzhun" ? .94 : 1),
			stride: a.stride[t],
			...s
		};
	}), c = s.length ? s[s.length - 1].when + a.tail + (t === "double" ? 0 : t === "triple" ? 4 : 7) : t === "idle" ? i.guard.period - 1 : 183, l = [], u = [];
	function d(e, t, n, r) {
		e.push({
			t,
			key: n,
			n: r
		});
	}
	let f = {
		"linjin-rise": [
			[0, 1],
			[.31, 2],
			[.72, 3]
		],
		"linjin-cross": [[0, 1], [.57, 2]],
		"baici-cross": [
			[0, 1],
			[.44, 2],
			[.86, 3]
		],
		"baici-spin": [
			[0, 1],
			[.27, 2],
			[.64, 3]
		],
		"youzhun-low": [
			[0, 1],
			[.37, 2],
			[.78, 3]
		],
		"youzhun-spin": [
			[0, 1],
			[.31, 2],
			[.7, 3]
		],
		"lishan-slam": [[0, 1], [.34, 2]],
		"hongling-base": [[0, 1]],
		"hongling-second": [[0, 1], [.4, 2]],
		"hongling-third": [[0, 1], [.48, 2]],
		"linghao-base": [[0, 1]],
		"linghao-second": [[0, 1], [.44, 2]],
		"linghao-third": [[0, 1], [.38, 2]],
		"lishan-body": [
			[0, 1],
			[.38, 2],
			[.75, 3]
		]
	};
	for (let [t, n] of s.entries()) {
		let r = s[t - 1], i = s[t + 1], a = r ? r.when + Math.round((n.when - r.when) * .43) : 4, o = n.when, p = n.last ? n.i === 2 ? 7 : 5 : 3, m = i ? o + Math.round((i.when - o) * .43) : c - 5;
		n.start = a, n.finish = m, n.hold = p;
		let h = f[e + "-" + n.key] || [
			[0, 1],
			[.43, 2],
			[.79, 3]
		];
		for (let [e, t] of h) d(l, Math.round(Dr(a, o, e)), n.key, t);
		d(l, o, n.key, n.pose);
		let g = n.pose === 3 ? [
			4,
			5,
			6
		] : [5, 6];
		!n.last && e === "linjin" && n.key === "cross" && g.pop();
		let _ = o + p;
		g.forEach((e, t) => d(l, Math.round(Dr(_, m, t / (g.length + (n.last ? .55 : 0)))), n.key, e)), n.last && (d(l, Math.floor(Dr(_, m, .79)), n.key, 7), d(l, m, "idle", 0));
		let v = i ? i.when - 5 : c - 4, y = n.receive;
		d(u, o - 5, "react", n.target === "leg" ? 0 : 5);
		let b = {
			leg: [
				[
					0,
					"react",
					1
				],
				[
					.33,
					"react",
					2
				],
				[
					.72,
					"hit",
					1
				]
			],
			body: [
				[
					0,
					"react",
					3
				],
				[
					.21,
					"react",
					4
				],
				[
					.54,
					"react",
					3
				],
				[
					.78,
					"react",
					5
				]
			],
			head: e === "baici" && n.key === "cross" ? [
				[
					0,
					"react",
					5
				],
				[
					.19,
					"hit",
					2
				],
				[
					.49,
					"hit",
					3
				],
				[
					.77,
					"react",
					2
				]
			] : [
				[
					0,
					"hit",
					2
				],
				[
					.22,
					"hit",
					3
				],
				[
					.43,
					"hit",
					4
				],
				[
					.62,
					"hit",
					5
				],
				[
					.83,
					"react",
					5
				]
			],
			lift: [
				[
					0,
					"hit",
					2
				],
				[
					.2,
					"react",
					6
				],
				[
					.4,
					"hit",
					4
				],
				[
					.65,
					"hit",
					5
				],
				[
					.83,
					"react",
					5
				]
			],
			side: [
				[
					0,
					"hit",
					2
				],
				[
					.14,
					"react",
					6
				],
				[
					.44,
					"hit",
					4
				],
				[
					.66,
					"hit",
					5
				],
				[
					.84,
					"react",
					2
				]
			],
			smash: [
				[
					0,
					"react",
					5
				],
				[
					.11,
					"react",
					3
				],
				[
					.24,
					"react",
					4
				],
				[
					.48,
					"hit",
					5
				],
				[
					.77,
					"react",
					3
				],
				[
					.9,
					"react",
					2
				]
			]
		};
		for (let [e, t, r] of b[n.target]) d(u, Math.round(Dr(y, v, e)), t, r);
		n.last && d(u, v, "idle", 0);
	}
	let p = {
		id: e,
		kind: t,
		events: s,
		moves: l,
		react: u,
		end: c,
		seconds: c / 60
	};
	return Nr.set(n, p), p;
}
function Fr(e, t) {
	for (let n = e.length - 1; n >= 0; n--) if (e[n].t <= t) return e[n];
	return null;
}
function Ir(e, t) {
	let { period: n, outlines: r } = wr[e].guard;
	return {
		key: "idle",
		n: 0,
		guard: Math.floor((t % n + n) % n / n * r.length)
	};
}
function Lr(e, t, n) {
	let r = Fr(e.moves, n), i = Fr(e.react, n), a = 0, o = 0, s = null;
	for (let t of e.events) {
		n - t.when, n >= t.start && (s = t), a += t.stride * kr(t.start - 1, t.when, t.when + t.hold, t.finish + 2, n), a -= .009 * kr(t.start - 2, t.start + 1, t.start + 2, t.when, n);
		let e = t.power * (t.target === "body" ? .031 : t.target === "leg" ? .026 : .061);
		o += e * kr(t.receive - .5, t.receive + 4, t.receive + 6, t.receive + (t.last ? 29 : 16), n);
	}
	if ((n < 0 || n >= e.end) && (r = null, i = null, s = null, a = 0, o = 0), e.kind === "taunt") {
		let t = [
			0,
			1,
			2,
			3,
			4,
			5,
			6,
			7,
			7,
			7,
			7,
			7,
			7,
			6,
			5,
			4,
			2,
			1,
			0
		];
		r = {
			key: "win",
			n: t[Math.floor(Er(n / e.end, 0, .999) * t.length)]
		};
	}
	return {
		attacker: r || Ir(e.id, 0),
		defender: i || Ir(t, 0),
		drive: a,
		recoil: o,
		phase: s
	};
}
var Rr = /* @__PURE__ */ new Map(), zr = /* @__PURE__ */ new Map(), Br = 0, Vr = (e, t = !1) => it(e, "three-lab/assets/fighters-v2/" + (t ? "guard/" : "") + e + ".webp");
async function Hr(e) {
	let t = new Image();
	return t.src = e, await t.decode(), t;
}
async function Ur(e) {
	let t = "three-lab/assets/fighters-v2/motion2x/" + e;
	try {
		let [e, n] = await Promise.all([Hr(t + ".webp?v=1"), fetch(t + ".json?v=1", { signal: AbortSignal.timeout(8e3) }).then((e) => e.json())]), { width: r, height: i, frames: a } = n;
		if (r === e.naturalWidth && i === e.naturalHeight && Array.isArray(a) && a.length === 56 && a.every((e) => e.length === 8 && e.every((e) => Number.isInteger(e) && e >= 0) && e.slice(4).every((e) => e > 0) && e[0] + e[6] <= r && e[1] + e[7] <= i && e[2] + e[4] <= Tr && e[3] + e[5] <= Tr)) return {
			image: e,
			frames: a
		};
	} catch {}
	let n = await Hr(Vr(e));
	if (n.naturalWidth !== Tr * 8 || n.naturalHeight !== Tr * 7) throw Error("拳手图集损坏 " + e);
	return { image: n };
}
async function Wr(e, t) {
	let n = wr[e].guard, r = await Hr(Vr(e, !0)).catch(() => null);
	t === Br && r && r.naturalWidth === n.width * n.columns && r.naturalHeight === Tr * n.outlines.length / n.columns && zr.set(e, r);
}
async function Gr(e) {
	let t = ++Br;
	for (let t of [Rr, zr]) for (let n of t.keys()) e.includes(n) || t.delete(n);
	let n = Sr(() => {
		for (let e of Rr.keys()) zr.has(e) || Wr(e, Br);
	});
	n?.retain(e);
	async function r(e) {
		if (!(n?.has(e) || zr.has(e))) {
			if (n) try {
				let [r, i] = await Promise.all([fetch("three-lab/assets/fighters-v2/skin/" + e + ".bin?v=1", { signal: AbortSignal.timeout(8e3) }).then((e) => {
					if (!e.ok) throw Error("拳架载入失败");
					return e.arrayBuffer();
				}), Hr(at(We(e).art))]);
				t === Br && n.install(e, r, i);
				return;
			} catch {}
			await Wr(e, t);
		}
	}
	await Promise.all([...new Set(e)].map(async (e) => {
		if (!wr[e]?.guard) throw Error("未找到拳手 " + e);
		let [n] = await Promise.all([Rr.get(e) ?? Ur(e), r(e)]);
		t === Br && Rr.set(e, n);
	}));
}
function Kr(e, t, n = !1, r = 0) {
	return n ? {
		w: e,
		h: t,
		portrait: n,
		size: Math.min((t - r) * .9, e * .377),
		base: e * .34,
		floor: t - 3,
		edge: .76
	} : {
		w: e,
		h: t,
		portrait: n,
		size: Math.min(e * .301, (t - r) * .883, t * .71),
		base: e * .104,
		floor: t - Math.max(7, t * .036),
		edge: .306
	};
}
function qr(e, t, n, r, i = 0) {
	let a = wr[t], o = n === 0 ? 1 : -1, s = a.dir * o, c = a.keys[r.key], l = c.poses[r.n], u = e.size * a.h, [d, f, p, m, h] = l, g = r.guard === void 0 ? null : a.guard, [_, v, y] = g ? g.outlines[r.guard] : [
		l[5],
		l[6],
		l[7]
	], b = a.dir > 0 ? g?.min ?? _ : -(g?.max ?? v), x = a.dir > 0 ? g?.max ?? v : -(g?.min ?? _), S = g ? e.edge : e.portrait ? .76 : .306, C = Er(e.base + i * u, .006 * e.w - b * u, S * e.w - x * u), w = n ? e.w - C : C, T = e.floor, E = (e, t) => [w + e * u * s, T + t * u];
	return {
		id: t,
		pose: r,
		x: w,
		y: T,
		h: u,
		px: E,
		flip: s,
		side: n,
		mirror: o,
		anchor: C,
		left: Math.min(E(_, 0)[0], E(v, 0)[0]),
		right: Math.max(E(_, 0)[0], E(v, 0)[0]),
		top: T - y * u,
		shadow(e) {
			let t = E(m, 0)[0], n = E(h, 0)[0], r = Math.abs(t - n), i = (t, n, r, i) => {
				e.save(), e.translate(t, T + 1), e.scale(n, r);
				let a = e.createRadialGradient(0, 0, 0, 0, 0, 1);
				a.addColorStop(0, "rgba(2,4,5," + i + ")"), a.addColorStop(1, "rgba(2,4,5,0)"), e.fillStyle = a, e.fillRect(-1, -1, 2, 2), e.restore();
			};
			if (i((t + n) / 2, r * .63 + u * .085, u * .046, .64), r < u * .22) i((t + n) / 2, u * .135, u * .022, .93);
			else for (let e of [Dr(t, n, .1), Dr(n, t, .1)]) i(e, u * .145, u * .019, .92);
		},
		paint(e) {
			let n = Rr.get(t);
			if (!n) throw Error("缺失图集 " + t);
			let i = u / p;
			if (e.save(), e.translate(w, T), e.scale(s * i, i), r.guard !== void 0 && Cr(e, t, r.guard, d, f)) {
				e.restore();
				return;
			}
			let a = g && zr.get(t);
			if (a && g && r.guard !== void 0) {
				let { columns: t, width: n, left: i } = g;
				e.drawImage(a, r.guard % t * n, Math.floor(r.guard / t) * Tr, n, Tr, i - d, -f, n, Tr);
			} else if (n.frames) {
				let [t, i, a, o, s, l, u, p] = n.frames[c.row * 8 + r.n];
				e.drawImage(n.image, t, i, u, p, a - d, o - f, s, l);
			} else e.drawImage(n.image, r.n * Tr, c.row * Tr, Tr, Tr, -d, -f, Tr, Tr);
			e.restore();
		}
	};
}
function Jr(e, t, n, r, i, a = i) {
	let o = t.map((e, t) => Ir(e, a + t * 20)), s = [0, 0];
	if (r && i >= 0 && i < r.end) {
		let a = 1 - n, c = Lr(r, t[a], i);
		if (c.attacker.key !== "idle" && (o[n] = c.attacker), r.kind === "taunt" ? r.both && (o[a] = c.attacker) : c.defender.key !== "idle" && (o[a] = c.defender), s[n] = c.drive, s[a] = -c.recoil, e.portrait) {
			let o = e.size * wr[t[n]].h;
			for (let t of r.events) {
				let r = kr(t.start - 1, t.when, t.when + t.hold, t.finish, i), c = Math.abs(t.at[0]), l = (e.w - 2 * e.base) / o - c, u = Er(l - t.stride - .046, -.05, .42);
				s[n] += r * u, s[a] += r * Er(l - .5, 0, .115);
			}
		}
	}
	return t.map((t, n) => qr(e, t, n, o[n], s[n]));
}
function Yr(e, t, n, r, i, a) {
	if (a <= 0) return;
	e.save(), e.globalCompositeOperation = "lighter", e.globalAlpha = Er(a);
	let o = e.createRadialGradient(t, n, 0, t, n, r);
	o.addColorStop(0, i), o.addColorStop(.32, i + "6a"), o.addColorStop(1, i + "00"), e.fillStyle = o, e.fillRect(t - r, n - r, r * 2, r * 2), e.restore();
}
function Xr(e, t, n) {
	e.beginPath(), e.moveTo(t[0], t[1]);
	for (let n = 2; n < t.length; n += 2) e.lineTo(t[n], t[n + 1]);
	e.closePath(), e.fillStyle = n, e.fill();
}
function Zr(e, t, n, r, i, a) {
	let o = [];
	for (let e = 0; e < 26; e++) {
		let i = Dr(n, r, e / 25);
		o.push(Math.cos(i) * t, Math.sin(i) * t);
	}
	for (let e = 25; e >= 0; e--) {
		let a = e / 25, s = Dr(n, r, a), c = t - i * Math.sin(a * Math.PI) ** 1.3;
		o.push(Math.cos(s) * c, Math.sin(s) * c);
	}
	Xr(e, o, a);
}
function Qr(e, t, n, r, i, a, o, s, c, l, u) {
	if (o < -4 || o > 21) return;
	let d = Er(o / 21), f = 1 - (1 - d) ** 3, p = (1 - d) ** 2, m = s / 460 * c, h = Math.abs(a) * 17;
	e.save(), e.translate(t, n), e.scale(i * m, m), e.rotate(a * Math.PI / 180);
	let g = [
		"side",
		"lift",
		"smash",
		"leg"
	].includes(u);
	if (!l) {
		let t = Er((o + 4) / 7), n = kr(-4, 0, 1, 10, o);
		g && o < 12 && (e.save(), e.translate(-115, 36), e.scale(1, .53), e.globalAlpha = n * .88, Zr(e, 158, -2.83 + t * 1.1, .03 + t * .42, 21, r), Zr(e, 147, -2.4 + t, .26 + t * .18, 6, "#fffcda"), Zr(e, 175, -1.7 + t * .6, -.14 + t * .6, 4, r), e.restore());
		for (let i = 0; i < 10; i++) {
			let a = (Ar(i + 31) - .5) * 79, o = -6 + (t - .84) * 76 - Ar(i + 2) * 46, s = (42 + Ar(i + 311) * 99) * n;
			e.globalAlpha = n * (.43 + Ar(i + 134) * .52), Xr(e, [
				o,
				a,
				o - s,
				a * 1.17,
				o - s * .34,
				a + 1 + Ar(i + 17) * 5
			], i % 3 ? r : "#fff0cd");
		}
		if (e.globalAlpha = 1, Yr(e, 0, 0, 83, r, n * .76), o < 0) {
			e.restore();
			return;
		}
	}
	if (o < 0) {
		e.restore();
		return;
	}
	let _ = l ? 1 : .7;
	e.scale(_, _), Yr(e, 0, 0, 132 + f * 70, r, .66 * p), o < 9 && (e.globalAlpha = Er((9 - o) / 7), e.save(), e.rotate(-.21), e.scale(.57, 1), Zr(e, 29 + 83 * f, -2.7, .8, 11 * p, r), Zr(e, 35 + 83 * f, .8, 3, 4 * p, "#ffeed9"), Zr(e, 46 + 84 * f, -1.3, 1, 3 * p, r), e.restore());
	for (let t = 0; t < (l ? 29 : 16); t++) {
		let n = Ar(t + 23), i = t % 4 ? (Ar(t + h + 18) - .5) * 4.6 : Math.PI * 2 * Ar(t + 1), a = Math.cos(i), s = Math.sin(i), c = 17 + f * (43 + n * 158), l = a * c + o, u = s * c * .81 + d * d * 85, m = (.7 + 3.2 * Ar(t + 70)) * p, g = (9 + 59 * Ar(t + 4)) * p;
		e.globalAlpha = Er(1.7 * (1 - d - n * .32)), Xr(e, [
			l,
			u,
			l - a * g - s * m,
			u - s * g + a * m,
			l - a * g * 1.8,
			u - s * g * 1.8,
			l - a * g + s * m,
			u - s * g - a * m
		], t % 4 ? r : "#fff8dc");
	}
	if (o < 6) {
		e.globalAlpha = 1 - o / 6;
		for (let [t, n] of [[100, r], [68, "#fff5d4"]]) {
			let r = [];
			for (let e = 0; e < 28; e++) {
				let n = e / 14 * Math.PI + .08, i = (e % 2 ? .13 : Ar(e + 32) * .9 + .24) * t;
				r.push(Math.cos(n) * i, Math.sin(n) * i);
			}
			Xr(e, r, n);
		}
		Xr(e, [
			-81,
			-1,
			0,
			-5,
			122,
			1,
			0,
			5
		], "#fff9e6");
	}
	e.restore();
}
var $r = {
	head: [.01, -.819],
	body: [.032, -.581],
	lift: [.035, -.804],
	side: [.018, -.836],
	leg: [.07, -.49],
	smash: [.039, -.692]
};
function ei(e, t, n, r, i, a, { fx: o = 1, clock: s = a, acting: c } = {}) {
	let l = Jr(t, n, r, i, a, s), u = l[r], d = l[1 - r], f = i && i.events.length && a >= 0 && a < i.end, p = wr[u.id].tint;
	if (e.save(), e.imageSmoothingEnabled = !0, e.imageSmoothingQuality = "high", c !== void 0) {
		let { x: t, y: n, h: r } = l[c], i = c === 0 ? "#ffad46" : "#52ddff";
		e.save(), e.translate(t, n - .56 * r), e.scale(.68, 1), Yr(e, 0, 0, .64 * r, i, .55), e.restore(), e.save(), e.translate(t, n), e.scale(1, .11), Yr(e, 0, 0, .43 * r, i, .86), e.restore();
	}
	for (let t of l) t.shadow(e);
	let m = [];
	if (f && o) for (let s of i.events) {
		if (a < s.when - 5 || a > s.receive + 21) continue;
		let c = Jr(t, n, r, i, s.when), l = Jr(t, n, r, i, s.receive), f = c[r].px(...s.at), h = l[1 - r], g = s.target === "leg" ? [{
			linjin: .09,
			baici: .17,
			youzhun: .108,
			lishan: .044,
			hongling: .132,
			linghao: .104
		}[h.id], -.49] : $r[s.target], _ = [h.x + h.mirror * h.h * g[0], h.y + h.h * g[1]];
		m.push({
			e: s,
			origin: f,
			dest: _
		}), Yr(e, ...f, .29 * u.h, p, .39 * kr(-5, -1, 1, 13, a - s.when) * o), Yr(e, ..._, .32 * d.h, p, .38 * kr(-1, 1, 3, 15, a - s.receive) * o);
	}
	for (let t of [d, u]) e.save(), c !== void 0 && (typeof e.filter == "string" ? e.filter = t.side === c ? "brightness(1.12)" : "brightness(.67) saturate(.64)" : t.side !== c && (e.globalAlpha = .66)), t.paint(e), e.restore();
	if (f && o) for (let { e: s, origin: c, dest: l } of m) {
		let f = a - s.when, m = a - s.receive, h = s.target;
		if (e.save(), t.portrait || (e.beginPath(), e.rect(r ? t.w * .654 : 0, 0, t.w * .346, t.h), e.clip()), Qr(e, ...t.portrait && h === "smash" ? [c[0], c[1] - u.h * .1] : c, p, u.mirror, s.angle, f, u.h, s.power * o * (t.portrait ? .82 : 1), !1, h), h === "smash" && f > 2) {
			let a = Jr(t, n, r, i, s.when + s.hold)[r];
			Qr(e, a.x + a.mirror * a.h * .42, a.y - a.h * .018, p, u.mirror, 0, f - 7, a.h, s.power * .68 * o, !0, "body");
		}
		e.restore(), t.portrait || (e.save(), e.beginPath(), e.rect(r ? 0 : t.w * .654, 0, t.w * .346, t.h), e.clip(), Qr(e, ...l, p, u.mirror, s.angle, m, d.h, s.power * o, !0, h), e.restore());
	}
	return e.restore(), l;
}
function ti(e, t, n, r) {
	if (!Rr.has(t)) return !1;
	let { width: i, height: a } = e.canvas, o = {
		w: i,
		h: a,
		base: i * .5,
		portrait: !0,
		floor: a * .965,
		size: Math.min(i * .72, a * .89),
		edge: .96
	}, s = Math.min(7, Math.floor(r * 11)), c = qr(o, t, 0, {
		key: n ? "hit" : "win",
		n: s
	});
	return e.clearRect(0, 0, i, a), c.shadow(e), c.paint(e), !0;
}
// src/score-count.ts
function ni(e, t) {
	e.innerHTML = "<div class=\"score-names\"><span></span><span></span></div>" + t.lanes.map((e, t) => {
		let n = e[0] === e[1] ? -1 : e[0] > e[1] ? 0 : 1;
		return "<div class=\"score-row\" data-row=\"" + t + "\"><span class=\"score-route\">" + [
			"上路",
			"中路",
			"下路"
		][t] + "</span>" + e.map((e, t) => "<div class=\"score-side" + (n === t ? " is-won" : "") + "\"><b>" + e + "</b><small>计入 <em>+" + (n === t ? e : 0) + "</em></small></div>").join("<span class=\"score-versus\" aria-hidden=\"true\">/</span>") + (n < 0 ? "<span class=\"score-tie\">平路，双方计入 0</span>" : "") + "</div>";
	}).join("") + "<div class=\"score-total\"><span class=\"score-route\">总分</span><b data-total=\"0\">" + t.result.total[0] + "</b><span aria-hidden=\"true\">/</span><b data-total=\"1\">" + t.result.total[1] + "</b></div>", e.querySelectorAll(".score-names span").forEach((e, n) => {
		let r = We(t.fighters[n])?.name;
		if (e.textContent = r ?? t.names[n], t.names[n] && t.names[n] !== r) {
			let r = document.createElement("small");
			r.textContent = t.names[n], e.append(r);
		}
	});
}
var ri = class {
	root;
	next;
	constructor(e) {
		this.root = e;
	}
	async play(e) {
		this.cancel(), ni(this.root, e), this.root.classList.add("is-counting");
		let t = Array.from(this.root.querySelectorAll(".score-row")), n = Array.from(this.root.querySelectorAll("[data-total]"));
		t.forEach((e) => e.dataset.pending = "true"), n.forEach((e) => e.textContent = "0");
		let r = [0, 0];
		if (!await this.step(450)) return !1;
		for (let [i, a] of t.entries()) {
			if (a.dataset.pending = "false", a.dataset.active = "true", !await this.step(650)) return !1;
			let t = e.lanes[i], o = r.slice(), s = t[0] === t[1] ? -1 : t[0] > t[1] ? 0 : 1;
			if (s >= 0) {
				r[s] += t[s];
				try {
					window.GuobaoSound.play("up");
				} catch {}
			}
			if (a.classList.add("is-banked"), !await this.step(600, (e) => {
				n.forEach((t, n) => {
					t.textContent = String(Math.round(o[n] + (r[n] - o[n]) * e));
				});
			})) return !1;
			delete a.dataset.active;
		}
		return this.root.classList.add("is-totalled"), this.step(1350);
	}
	step(e, t) {
		return new Promise((n) => {
			let r = e, i = 0, a = 0, o = 0, s = () => {
				clearTimeout(a), cancelAnimationFrame(o);
			}, c = (e) => {
				s(), document.removeEventListener("visibilitychange", u), this.next = void 0, e && t?.(1), n(e);
			}, l = () => {
				let n = Math.max(0, r - (performance.now() - i));
				t?.(1 - (n / e) ** 3), n > 0 && (o = requestAnimationFrame(l));
			}, u = () => {
				s(), document.hidden ? r = Math.max(0, r - (performance.now() - i)) : (i = performance.now(), a = window.setTimeout(() => c(!0), r), t && (o = requestAnimationFrame(l)));
			};
			this.next = c, document.addEventListener("visibilitychange", u), document.hidden || u();
		});
	}
	cancel() {
		this.next?.(!1), this.next = void 0, this.root.classList.remove("is-totalled"), this.root.classList.remove("is-counting");
	}
}, ii = {
	linjin: [60, 62],
	baici: [57, 59],
	youzhun: [55, 53],
	lishan: [68, 75]
}, ai = 19 / 30, oi = {
	linjin: 38,
	baici: 35,
	youzhun: 31,
	lishan: 43,
	hongling: 19,
	linghao: 19
}, si = "three-lab/assets/knockout/";
function ci(e, t) {
	let n = navigator.connection;
	return n?.saveData || n?.effectiveType?.includes("2g") ? !1 : t || !!e.canPlayType("video/mp4; codecs=\"avc1.640032, mp4a.40.2\"");
}
var li = class {
	light;
	board;
	dialog = document.querySelector("#knockout");
	frame = this.dialog.querySelector(".ko-frame");
	videos = Array.from(this.frame.querySelectorAll("video"));
	caption = this.dialog.querySelector(".ko-caption");
	scoreStage = this.dialog.querySelector(".score-stage");
	stage = this.dialog.querySelector(".ko-stage");
	scoreCount = new ri(this.scoreStage.querySelector(".score-breakdown"));
	standin = this.frame.querySelector(".ko-standin");
	canvas = document.createElement("canvas");
	fallbackFrame = 0;
	completed;
	watchdog = 0;
	pulse;
	transition;
	constructor(e, t) {
		this.light = e, this.board = t, this.canvas.width = 896, this.canvas.height = 896, this.standin.append(this.canvas), this.dialog.querySelector("button").onclick = () => this.finish(), this.dialog.oncancel = (e) => {
			e.preventDefault(), this.finish();
		};
	}
	play(e, t, n = !1) {
		this.cancel(), this.completed = t;
		let { fighters: r } = e, { winner: i } = e.result;
		this.caption.hidden = !0, this.scoreStage.hidden = !1, this.stage.hidden = !0, this.dialog.dataset.phase = "scores", Dt("scores"), this.dialog.showModal();
		let a = matchMedia("(orientation:portrait)").matches;
		this.stage.dataset.framing = a ? "portrait" : "landscape", i >= 0 && this.videos.forEach((e, t) => {
			e.hidden = t !== 0;
			try {
				e.volume = window.GuobaoSound.volume / 100;
			} catch {}
			delete e.dataset.autoplayMuted, e.muted = !window.GuobaoSound.volume || document.hidden;
			let n = t === 0 ? "defeat" : "victory", o = r[t === 0 ? 1 - i : i], s = (a ? "portrait/" : "") + o + "-" + n + ".mp4?v=ring1", c = ci(e, a);
			e.dataset.fallback = c ? si + s : "", e.src = si + (c ? "hd/" : "") + s, e.load();
		});
		let o = () => {
			this.scoreStage.hidden = !0, this.stage.hidden = !1, this.dialog.dataset.phase = "films", this.light.setViewport(this.frame), this.playClip(e, 0);
		};
		n && i >= 0 ? o() : this.scoreCount.play(e).catch((e) => (console.warn("计分演出中断，继续显示比赛结果", e), !0)).then((e) => {
			if (!e || this.completed !== t) return;
			if (i < 0) {
				this.finish();
				return;
			}
			let n = this.dialog.querySelector(".ko-flash");
			this.transition = n.animate([{ opacity: 0 }, { opacity: .7 }], {
				duration: 160,
				fill: "forwards"
			}), this.watchdog = window.setTimeout(() => {
				this.completed === t && (this.transition?.cancel(), this.transition = n.animate([{ opacity: .7 }, { opacity: 0 }], {
					duration: 350,
					fill: "forwards"
				}), o());
			}, 160);
		});
	}
	playClip(e, t) {
		let n = this.completed, r = e.result.winner, i = t === 0, a = i ? 1 - r : r, o = We(e.fighters[a]), s = this.videos[t];
		this.stage.dataset.role = i ? "defeat" : "victory", Dt(i ? "defeat" : "victory"), this.caption.hidden = !0, this.caption.querySelector("strong").textContent = i ? "DEFEAT" : "WINNER";
		let c = e.online ? e.seat === a ? "你" : "对手" : a === 0 ? "左席" : "右席";
		this.caption.querySelector("span").textContent = c + " · " + o.name + (i ? " 落败" : " 胜出"), this.videos.forEach((e) => e.hidden = e !== s);
		let l = !1, u = () => this.completed === n && !l, d = (e, t) => {
			clearTimeout(this.watchdog), this.watchdog = window.setTimeout(() => {
				this.completed === n && t();
			}, e);
		}, f = () => {
			this.resetStandin(), this.standin.hidden = !0, i ? this.playClip(e, 1) : (Dt("outro"), this.transition = this.dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
				duration: 400,
				fill: "forwards"
			}), d(400, () => this.finish()));
		}, p = (e) => {
			u() && (l = !0, this.caption.hidden = !1, e && (s.pause(), s.hidden = !0, this.standin.hidden = !1, this.standin.querySelector("img").src = at(o.art), this.playStandin(o.id, i)), d(e ? 1800 : i ? 350 : 1100, f));
		};
		s.onended = () => p(!1), s.onplaying = () => {
			u() && d(6200, () => p(!0));
		};
		let m = (ii[o.id]?.[t] ?? 60) / 30, h = i ? ai : (oi[o.id] ?? 19) / 30, g = !1, _ = (t) => {
			u() && (!g && t + .001 >= h && (g = !0, Mt("impact")), this.caption.hidden && t + .001 >= m && (this.caption.hidden = !1, Mt("reveal")), i && t + .001 >= ai && !this.pulse && (this.pulse = this.frame.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 360 }), this.light.play({
				sprite: this.frame,
				animation: this.pulse,
				source: e.fighters[r],
				kind: "hit",
				facing: 1,
				frameMs: 60,
				first: 0,
				points: [
					[
						50,
						40,
						.44
					],
					[
						50,
						40,
						.55
					],
					[
						50,
						40,
						.33
					],
					[
						50,
						40,
						.18
					],
					[
						50,
						40,
						.09
					],
					[
						50,
						40,
						0
					]
				]
			})));
		};
		if (s.ontimeupdate = () => _(s.currentTime), typeof s.requestVideoFrameCallback == "function") {
			let e = (t, n) => {
				u() && (_(n.mediaTime), n.mediaTime < m && s.requestVideoFrameCallback(e));
			};
			s.requestVideoFrameCallback(e);
		}
		let v = 0, y = () => {
			if (!u()) return;
			let e = s.dataset.fallback;
			!e || s.currentTime > 0 ? p(!0) : (s.dataset.fallback = "", s.src = e, s.load(), b());
		}, b = () => {
			let e = ++v;
			d(4e3, y), s.play().catch((t) => {
				u() && e === v && (t.name === "NotAllowedError" ? (s.muted = !0, s.dataset.autoplayMuted = "", s.play().catch(() => {
					e === v && y();
				})) : y());
			});
		};
		s.onerror = y, s.error ? y() : b();
	}
	resetStandin() {
		cancelAnimationFrame(this.fallbackFrame), delete this.standin.dataset.move, this.canvas.hidden = !0;
	}
	playStandin(e, t) {
		this.resetStandin();
		let n = this.canvas.getContext("2d");
		if (!n || !ti(n, e, t, 0)) return;
		this.standin.dataset.move = t ? "hit" : "taunt", this.canvas.hidden = !1;
		let r = performance.now(), i = (a) => {
			let o = Math.max(0, (a - r) / 1500);
			ti(n, e, t, o), o < 1 && (this.fallbackFrame = requestAnimationFrame(i));
		};
		this.fallbackFrame = requestAnimationFrame(i);
	}
	finish() {
		let e = this.completed;
		this.cancel(), e?.();
	}
	cancel() {
		if (this.completed) {
			this.completed = void 0, Dt(null), this.scoreCount.cancel(), this.resetStandin(), this.standin.hidden = !0, clearTimeout(this.watchdog), this.pulse?.cancel(), this.pulse = void 0, this.transition?.cancel(), this.transition = void 0, this.stage.getAnimations().forEach((e) => e.cancel()), this.dialog.querySelector(".ko-flash").getAnimations().forEach((e) => e.cancel());
			for (let e of this.videos) e.onerror = e.onplaying = e.ontimeupdate = e.onended = null, e.pause(), e.removeAttribute("src"), e.load();
			this.light.setViewport(this.board), this.dialog.close();
		}
	}
}, ui = {
	linjin: {
		left: [
			.276,
			.266,
			.254,
			.236,
			.203,
			.204,
			.214,
			.217,
			.188,
			.193,
			.187,
			.121
		],
		right: [
			.275,
			.19,
			.18,
			.18,
			.167,
			.229,
			.229,
			.195,
			.226,
			.226,
			.208,
			.082
		]
	},
	baici: {
		left: [
			.204,
			.145,
			.163,
			.171,
			.168,
			.129,
			.1,
			.132,
			.145,
			.145,
			.145,
			.1
		],
		right: [
			.21,
			.184,
			.16,
			.158,
			.116,
			.137,
			.134,
			.168,
			.158,
			.137,
			.093,
			.09
		]
	},
	youzhun: {
		left: [
			.258,
			.258,
			.203,
			.192,
			.159,
			.137,
			.184,
			.203,
			.226,
			.201,
			.147,
			.045
		],
		right: [
			.261,
			.198,
			.232,
			.254,
			.252,
			.207,
			.185,
			.21,
			.215,
			.215,
			.2,
			.136
		]
	},
	lishan: {
		left: [
			.234,
			.193,
			.191,
			.234,
			.227,
			.194,
			.165,
			.203,
			.211,
			.206,
			.154,
			.095
		],
		right: [
			.238,
			.204,
			.204,
			.297,
			.31,
			.256,
			.209,
			.194,
			.207,
			.204,
			.179,
			.076
		]
	}
}, di = {
	linjin: [[18.16, 99.09], [78.91, 99.15]],
	baici: [[24.12, 98.7], [71.88, 98.37]],
	youzhun: [[21.39, 98.5], [76.07, 98.57]],
	lishan: [[21.68, 98.96], [76.76, 98.96]]
};
ui.hongling = {
	left: [
		.3,
		.222,
		.186,
		.17,
		.191,
		.146,
		.168,
		.206,
		.209,
		.186,
		.162,
		0
	],
	right: [
		.281,
		.271,
		.209,
		.191,
		.147,
		.107,
		.114,
		.144,
		.218,
		.318,
		.331,
		.314
	]
}, ui.linghao = {
	left: [
		.386,
		.369,
		.303,
		.308,
		.301,
		.353,
		.386,
		.391,
		.388,
		.347,
		.271,
		.21
	],
	right: [
		.384,
		.367,
		.301,
		.291,
		.245,
		.275,
		.348,
		.355,
		.37,
		.379,
		.353,
		.239
	]
}, di.hongling = [[19, 97.5], [78, 98]], di.linghao = [[18.4, 97.7], [74, 97.7]];
var fi = (e) => document.getElementById(e), pi = [
	"first",
	"double",
	"second",
	"third",
	"triple"
], mi = class {
	viewport = fi("viewport");
	lab = fi("lab");
	figures = Array.from(this.viewport.querySelectorAll(".lab-fighter"));
	stage = document.createElement("canvas");
	context = this.stage.getContext("2d");
	view;
	observer = new ResizeObserver(() => this.resize());
	ids = [];
	version = 0;
	ticket = 0;
	load;
	ready = !1;
	reduced = !1;
	acting;
	turns = [0, 0];
	clock = 0;
	previous = 0;
	pose = "";
	request = 0;
	plan = null;
	done;
	side = 0;
	at = 0;
	speed = 1;
	constructor() {
		this.stage.id = "impact-stage", this.stage.hidden = !0, this.stage.setAttribute("aria-hidden", "true"), this.viewport.after(this.stage), this.observer.observe(this.viewport), this.observer.observe(this.figures[0]), window.addEventListener("resize", this.resize), document.addEventListener("visibilitychange", this.visibility);
	}
	sync(e, t, n) {
		document.querySelectorAll("[data-impact-option]").forEach((e) => e.disabled = t);
		let r = this.acting !== n;
		if (this.acting = n, e.join() === this.ids.join() && t === this.reduced) {
			r && this.paint();
			return;
		}
		let i = ++this.version;
		this.reset(!0), this.ids = e.slice(), this.ready = !1, this.reduced = t, this.stage.hidden = !0, this.lab.classList.remove("impact-on"), this.setMoves(), !t && this.context && e.length === 2 && (this.load = Gr(e).then(() => {
			this.version === i && (this.ready = !0, this.stage.hidden = !1, this.lab.classList.add("impact-on"), this.resize(), this.setMoves(), this.schedule());
		}).catch(() => {}));
	}
	resize = () => {
		if (!this.ready || !this.context) return;
		let e = this.viewport.getBoundingClientRect(), t = matchMedia("(orientation:portrait)").matches, n = this.figures[0].getBoundingClientRect(), r = e.width, i = e.height;
		if (t ? i = n.bottom - e.top + 2 : innerWidth > 760 && (i = Math.min(i, innerHeight)), r < 1 || i < 1) return;
		let a = Math.min(3, devicePixelRatio || 1, 4096 / r, 4096 / i, Math.sqrt(8388608 / (r * i))), o = Math.round(r * a), s = Math.round(i * a);
		(o !== this.stage.width || s !== this.stage.height) && (this.stage.width = o, this.stage.height = s), Object.assign(this.stage.style, {
			top: this.viewport.offsetTop + "px",
			left: this.viewport.offsetLeft + "px",
			width: r + "px",
			height: i + "px"
		}), this.context.setTransform(o / r, 0, 0, s / i, 0, 0), this.view = Kr(r, i, t, t ? n.top - e.top : Math.min(i * .24, 113));
		let c = this.ids[1];
		if (!t && (c === "hongling" || c === "linghao")) {
			let t = Array.from(document.querySelectorAll("#scores [data-row][data-side=\"1\"]")), n = Math.min(...t.map((t) => e.right - t.getBoundingClientRect().right - 6), r * .206), i = Math.max(.13 * r, n);
			this.view.size = Math.min(this.view.size, (i - r * .009) / (c === "linghao" ? .895 : .653)), this.view.base = Math.min(this.view.base, i * .5), this.view.edge = i / r;
		}
		this.paint();
	};
	setMoves() {
		this.figures.forEach((e, t) => {
			!this.ready || this.reduced ? delete e.dataset.move : !this.plan || this.plan.kind === "idle" ? e.dataset.move = "idle" : this.plan.kind === "taunt" ? e.dataset.move = this.plan.both || t === this.side ? "taunt" : "idle" : e.dataset.move = t === this.side ? "attack" : "hit";
		});
	}
	paint() {
		if (!this.ready || !this.view || !this.context) return;
		let { w: e, h: t } = this.view;
		this.context.clearRect(0, 0, e, t);
		let n = fi("particles").checked ? Math.sqrt(fi("fx-strength").value / 100) : 0;
		ei(this.context, this.view, this.ids, this.side, this.plan, this.at, {
			fx: n,
			clock: this.clock,
			acting: this.acting
		});
	}
	schedule() {
		this.ready && !this.request && !document.hidden && (this.request = requestAnimationFrame(this.tick));
	}
	tick = (e) => {
		if (this.request = 0, !this.ready || document.hidden) return;
		let t = this.previous ? Math.max(0, e - this.previous) * .06 : 0;
		if (this.previous = e, this.clock += t, this.plan) this.at += t * this.speed, this.at >= this.plan.end && this.stop(!0), this.paint();
		else {
			let e = this.ids.map((e, t) => Ir(e, this.clock + 20 * t).guard).join(",");
			e !== this.pose && (this.pose = e, this.paint());
		}
		this.schedule();
	};
	playSound = () => {
		this.plan && It(this.plan, this.side, this.speed, this.at, this.ids[1 - this.side]);
	};
	visibility = () => {
		this.previous = 0, document.hidden ? (Ot(), cancelAnimationFrame(this.request), this.request = 0) : (this.schedule(), this.playSound());
	};
	stop(e = !1) {
		this.done?.(e), this.done = void 0, this.plan = null, this.pose = "", this.setMoves(), Ot();
	}
	reset(e = !1) {
		this.ticket++, this.stop(), e && (this.turns = [0, 0], this.clock = 0, this.previous = 0), this.paint();
	}
	async play(e, t, n = !1, r = !1) {
		if (this.reduced || this.ids.length !== 2) return !1;
		let i = ++this.ticket;
		return this.ready || await this.load, !this.ready || i !== this.ticket ? !1 : (this.stop(), this.side = e, this.at = 0, this.plan = {
			...Pr(this.ids[e], t),
			both: r
		}, this.speed = n ? this.plan.seconds / 1.3 : 1, this.setMoves(), this.paint(), this.playSound(), this.previous = performance.now(), this.schedule(), new Promise((e) => {
			this.done = e;
		}));
	}
	attack(e, t) {
		let n = t === "core-break" ? "triple" : t === "remove" ? "double" : pi[this.turns[e]++ % pi.length];
		return this.play(e, n, !0);
	}
	dispose() {
		this.reset(), this.version++, this.ready = !1, cancelAnimationFrame(this.request), this.observer.disconnect(), window.removeEventListener("resize", this.resize), document.removeEventListener("visibilitychange", this.visibility), Et(!1);
	}
}, z = window.GuobaoEngine, B = (e) => document.getElementById(e), hi = (e) => String(e ?? "").replace(/[&<>"']/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[e]), gi = {
	unit: "assets/parts-step.png",
	spell: "assets/parts-boost.png",
	replace: "assets/parts-replace.png",
	summon: "assets/parts-overdrive.png"
}, _i = Object.fromEntries(window.FlowData.cards.map((e) => [e.id, rt[e.id] || e.art || gi[e.type]])), vi, yi = Rt((e) => H.tileScreen(e), (e) => {
	!Xi() || G < 0 || (Si.value = e, Si.dispatchEvent(new Event("change")));
}), bi = B("hand"), xi = B("status"), Si = B("wire"), V = B("scenario"), Ci = B("confirm"), wi = B("cancel"), H, U, W, Ti = -1, G = -1, Ei = null, Di = "", Oi = 0, ki = 0, K = "card", Ai = 0, ji = {}, Mi = !1, Ni = -1, Pi = null, Fi = 0, Ii, Li = null;
function Ri(e, t = !1) {
	Li = e.preview.blocked?.length ? e : null, window.GuobaoSound.motion(e, Hi() ? .1 : .31), H.motion(e, t), ga(e), clearTimeout(Fi), Pi = Hi() ? null : e, Pi && (Fi = window.setTimeout(() => {
		if (Pi = null, Q().id === e.after.id && Q().revision === e.after.revision) for (let t of B("scores").querySelectorAll("[data-row]")) {
			let n = Number(t.dataset.row), r = Number(t.dataset.side);
			if (e.before.lanes[n][r] === e.after.lanes[n][r]) continue;
			let i = t.querySelector(".lane-number");
			i.textContent = String(e.after.lanes[n][r]), i.toggleAttribute("data-long", i.textContent.length > 2), t.classList.add("settled");
		}
	}, 310));
}
var q = null, zi = null, Bi = "", Vi = [], Hi = () => B("motion").checked || matchMedia("(prefers-reduced-motion:reduce)").matches, Ui = new pr(B("viewport")), Wi = new li(Ui, B("viewport")), Gi = new mi();
document.addEventListener("visibilitychange", () => Ui.wake());
var Ki = null, J = "scenario", qi = [], Ji, Y = 0, Yi = !1, X, Z = () => X?.view || zi || W.view(Yi ? -1 : Y), Q = () => X?.publicView || zi || W.view(-1), Xi = () => {
	let e = Z();
	return !Yi && !q && (!X || X.player && X.connected) && e.phase === "playing" && e.turn === Y;
};
function Zi(e) {
	return e.paused || X && X.client.status !== "connected" ? "等待重连" : e.phase === "swap" ? "等待出阵" : Yi ? "交接中" : X && !X.connected ? "提交中" : X && !X.player ? (e.turn ? "右席" : "左席") + " · " + e.names[e.turn] + "行动" : J === "shared" ? (e.turn ? "右席" : "左席") + "行动" : e.turn === Y ? "你的回合" : X ? "对手回合" : "电脑回合";
}
function Qi(e) {
	return e.phase === "playing" && !q && !Yi && !e.paused && (!X || X.connected) ? e.turn : void 0;
}
function $i(e, t = "", n = 1) {
	let r = z.cards[e], i = t ? [[t === "up" ? -1 : 1, 1]] : r.Y, a = r.R;
	return "<span class=\"hand-range\" aria-hidden=\"true\">" + Array.from({ length: 25 }, (e, t) => {
		let r = Math.floor(t / 5) - 2, o = t % 5 - 2, s = i.some((e) => e[0] === r && e[1] * n === o), c = a.some((e) => e[0] === r && e[1] * n === o);
		return "<i class=\"" + (t === 12 ? "origin" : s && c ? "both" : s ? "extend" : c ? "effect" : "") + "\"></i>";
	}).join("") + "</span>";
}
function ea() {
	if (!Xi()) return [];
	let e = Z();
	if (K === "ability") return z.abilityOptions(e, Y);
	if (K === "reconnect") return z.reconnectOptions(e, Y);
	let t = e.hand?.[Ti];
	return t ? e.board.map((e, t) => t).filter((n) => z.legal(e, Y, t, n)) : [];
}
function ta() {
	Ni = Ti = G = -1, B("board-cursor").hidden = !0, Ei = null, K = "card", Di = "", Si.value = "";
}
function $() {
	let e = Z(), t = Ei?.lanes || e.lanes, n = Xi(), r = B("card-inspector");
	r.open && r.dataset.snapshot !== e.id + ":" + e.revision && r.close(), B("scores").innerHTML = "<svg class=\"score-spines\" aria-hidden=\"true\"><path/><path/></svg>" + t.map((t, n) => t.map((r, i) => {
		let a = e.lanes[n][i], o = r - a, s = r === t[1 - i] ? "平分" : r > t[1 - i] ? "领先" : "落后", c = Pi?.after.id === e.id && Pi.after.revision === e.revision ? Pi.before.lanes[n][i] : a;
		return "<b class=\"lane-value " + (i === 0 ? "warm" : "cool") + (a > e.lanes[n][1 - i] ? " winning" : "") + (o ? " projected" : "") + "\" data-row=\"" + n + "\" data-side=\"" + i + "\" data-value=\"" + r + "\" data-base=\"" + a + "\" aria-label=\"" + (i === 0 ? "左" : "右") + "方第" + (n + 1) + "路威力" + r + "，" + s + (o ? "，当前" + a + "，预演" + (o > 0 ? "增加" : "减少") + Math.abs(o) : "") + "\"><span class=\"lane-number\"" + (String(c).length > 2 ? " data-long" : "") + ">" + c + "</span><i class=\"lane-indicator\" aria-hidden=\"true\"></i></b>";
	}).join("")).join("");
	let i = Qi(e), a = B("lab"), o = B("lab-phase"), s = q ? "公开回放" : e.phase === "ended" ? "终局" : e.phase === "animating" ? "结算中" : Zi(e);
	o.textContent !== s && (o.textContent = s);
	let c = i === void 0 ? "" : Ei ? "预演" : e.lesson ? "训练" : "";
	c ? o.dataset.context = c : delete o.dataset.context, i === void 0 ? delete a.dataset.turn : a.dataset.turn = String(i), a.dataset.preview = String(!!Ei);
	let l = Ei ? Ei.blocked : Li?.after.id === e.id && Li.after.revision === e.revision ? Li.preview.blocked : void 0;
	B("protected-interfaces").innerHTML = (Ei?.board || e.board).map((e, t) => e.reconnectGuard === void 0 ? "" : "<span class=\"interface-guard\" data-guard-tile=\"" + t + "\" aria-label=\"应急接口保护\">护</span>").join("") + (l || []).map((e) => {
		let t = e.kind === "destroy" ? "免疫摧毁" : "抵挡 " + e.amount, n = Ei ? "preview" : "commit";
		return "<span class=\"shield-block\" data-block-tile=\"" + e.ti + "\" data-phase=\"" + n + "\" aria-label=\"" + "上中下"[Math.floor(e.ti / 5)] + "路屏蔽生效，" + t + "\"><svg viewBox=\"0 0 20 22\" aria-hidden=\"true\"><path d=\"M10 1 18 4V10Q18 16 10 21Q2 16 2 10V4Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"M10 5 14 6.5V10Q14 14 10 16Z\" fill=\"currentColor\"/></svg>" + t + "</span>";
	}).join(""), vi.request([...e.hand || [], ...(Ei?.board || e.board).flatMap((e) => e.card ? [e.card.cid] : [])]), H.sync(Q(), Ei, ea()), ha(Q()), ra(), bi.innerHTML = (e.hand || []).map((e, t) => {
		let r = z.cards[e], i = t === Ti, a = i ? Di : "", o = a ? r.power - 1 : r.power, s = r.type === "spell" ? "I/O" : String(o);
		return `<button class="lab-hand-card${i ? " is-selected" : ""}" data-hi="${t}" aria-pressed="${i}"
      ${n ? "" : "disabled"} title="${hi(window.CardCopy.text(r))}">
      <span class="lab-hand-art"><img src="${hi(_i[e] || gi[r.type])}" alt="">${$i(e, a, Y ? -1 : 1)}</span>
      <strong style="--name-length:${r.name.length}">${hi(r.name)}</strong>
      <span class="hand-gauge" aria-hidden="true" style="--gauge-length:${s.length}">${hi(s)}</span>
      <small>接口 ${r.rank} · 威力 ${o}</small></button>`;
	}).join("");
	let u = e.hand?.[Ti], d = n && K === "card" && !!u && ["c04", "c08"].includes(u);
	Si.hidden = !d || G >= 0;
	let f = d && G >= 0 ? [{
		index: G,
		direction: ""
	}] : [];
	if (f.length && u) for (let t of ["up", "down"]) {
		let n = z.previewView(e, Y, u, G, t)?.expanded[0];
		n !== void 0 && f.push({
			index: n,
			direction: t
		});
	}
	yi.show(f, Di), Ci.disabled = !n || G < 0, wi.disabled = K === "card" && Ti < 0;
	let p = nt(e.fighters[Y]), m = z.reconnectLimit - (e.reconnectSpent?.[Y] ?? 0), h = n && z.abilityOptions(e, Y).length > 0, g = n && z.reconnectOptions(e, Y).length > 0, _ = (t, r, i, a) => t ? "本局已用尽" : e.phase === "ended" ? "对局结束" : q ? "回放中" : n ? i ? "选择目标 · 再点取消" : r ? "点击选择目标" : a : "等待己方回合";
	B("tactical-actions").hidden = !!e.lesson, B("tactical-owner").textContent = (window.FlowData.fighters.find((t) => t.id === e.fighters[Y])?.name ?? "己方") + " · 回合操作";
	let v = !!X && !X.player;
	document.body.classList.toggle("public-projection", v);
	for (let [t, n] of ["fighter-name-left", "fighter-name-right"].entries()) {
		let r = B(n).parentElement.querySelector("small"), a = !!X || J !== "scenario";
		r.classList.toggle("player-badge", a), r.title = r.textContent = a ? e.names[t] : t ? "02" : "01", B(n).parentElement.classList.toggle("acting-seat", i === t);
	}
	B("spectator-skills").hidden = !v, B("tactical-actions").querySelector(".tactical-buttons").hidden = v, v && (B("tactical-owner").textContent = "公共观战屏", B("spectator-skills").replaceChildren(...e.fighters.map((t, n) => {
		let r = document.createElement("div"), i = We(t).name;
		return r.textContent = (n ? "右席 " : "左席 ") + i + " · " + nt(t).name + (e.abilitySpent?.[n] ? " 0/1" : " 1/1") + " · 接入 " + (z.reconnectLimit - (e.reconnectSpent?.[n] || 0)) + "/" + z.reconnectLimit, r;
	})));
	let y = B("reconnect");
	y.hidden = !!e.lesson, y.disabled = !g;
	let b = m + "/" + z.reconnectLimit, x = _(m <= 0, g, K === "reconnect", "无部署落点时可用");
	y.dataset.spent = String(m <= 0), y.setAttribute("aria-pressed", String(K === "reconnect")), y.title = "剩余 " + b + " · " + x + "。有己方在场牌及部署手牌，但无合法部署或换装落点时可用；空接口等级不足也可用。可选中立或敌方未受保护的空格，建立己方二级接口。占一回合，不抽牌。", Ci.textContent = K === "ability" ? "确认绝技" : K === "reconnect" ? "确认接入" : "确认部署", B("ability").hidden = !!e.lesson, B("pass").hidden = !!e.lesson, B("ability").disabled = !h, B("pass").disabled = !n;
	let S = e.abilitySpent?.[Y] ? "0/1" : "1/1", C = _(!!e.abilitySpent?.[Y], h, K === "ability", "暂无可用目标");
	if (B("ability").textContent = p.name, B("ability").dataset.spent = String(!!e.abilitySpent?.[Y]), B("ability").title = "绝技剩余 " + S + " · " + C + "。" + p.text + " 占一回合，不抽牌。", B("ability").setAttribute("aria-pressed", String(K === "ability")), q) xi.textContent = "公开动作回放 · " + q.title + " · 可从场景设置重播";
	else if (e.lesson?.completed) xi.textContent = e.lesson.success ? "训练完成" : "再试一次";
	else if (e.phase === "ended") xi.textContent = "终局 " + e.result?.total.join(" : ") + (J === "challenge" ? " · 街区对战" : "");
	else if (e.phase === "animating") xi.textContent = "结算中";
	else if (!n) xi.textContent = Zi(e);
	else if (G >= 0 && l?.length) {
		let t = l[0], n = z.cards[e.board[t.ti].card.cid].name;
		xi.textContent = l.length > 1 ? l.length + " 张牌触发屏蔽，威力不变" : "上中下"[Math.floor(t.ti / 5)] + "路" + n + (t.kind === "destroy" ? "免疫摧毁" : "抵挡 " + t.amount + " 点伤害");
	} else xi.textContent = G >= 0 ? "预演" : K === "ability" ? "选择绝技目标 · 占整回合，不抽牌" : K === "reconnect" ? "选择空格预演接入 · 占一回合，不抽牌" : Ti < 0 && !y.disabled ? "已无部署落点，可使用应急接入" : e.lesson?.prompt || e.trainingMap && e.trainingMap.title + " · 你的回合" || "选牌，再点棋盘预演 · 再点当前格确认";
	B("selected-name").textContent = u ? z.cards[u].name : K === "ability" ? p.name : K === "reconnect" ? "应急接入" : q ? "公开动作回放" : e.phase === "ended" ? "对局结束" : "待选部件", B("selected-stats").textContent = u ? "接口 " + z.cards[u].rank + " / 威力 " + (Di ? z.cards[u].power - 1 : z.cards[u].power) : K === "ability" ? "剩余 " + S : K === "reconnect" ? "剩余 " + b : "", B("card-effect").textContent = u ? window.CardCopy.text(z.cards[u]) : K === "ability" ? p.text : K === "reconnect" ? "恢复己方 " + z.reconnectLevel + " 级接口，保护至你下次行动结束。" : q ? q.title : e.phase === "ended" ? "三路威力已结算，可再来一局或从设置切换局面。" : "选中左侧手牌，查看部件功能与作用范围。";
	let w = n && !u && K === "card" ? Ii.last : void 0;
	if (B("selected-name").classList.toggle("last-action", !!w), w && (B("selected-name").textContent = "电脑" + w.verb + " · " + w.name, B("selected-stats").textContent = w.location, B("card-effect").textContent = w.detail), na(), !q && e.phase === "ended" && (e.result || e.lesson?.completed) && Bi !== e.id && _a(e), Et(!e.paused && (e.phase === "playing" || e.phase === "animating")), e.online && e.phase === "ended") {
		X?.updateRematch(e);
		let t = B("ending-record"), n = e.ladder?.ranks?.[e.seat];
		t.hidden = !1, t.textContent = n ? "在线天梯 · " + n.score + " 分（" + (n.delta > 0 ? "+" : "") + n.delta + "）" : e.ladder?.message || (e.ranked ? "天梯结算中…" : "友谊赛 · 不计排名");
	}
}
function na() {
	if (!U || !W && !zi && !X?.publicView) return;
	U.fighterLighting(Q().fighters);
	let e = B("screen-tone").value;
	document.body.dataset.screenTone = e, U.sync((Z().hand || []).map((e, t) => ({
		card: z.cards[e],
		owner: Y,
		facing: Y ? -1 : 1,
		image: ji[e] || ji[z.cards[e].type],
		selected: t === Ti,
		wire: t === Ti ? Di : ""
	})), {
		tone: e,
		opacity: Number(B("screen-opacity").value) / 100,
		quality: B("quality").value,
		reduced: Hi()
	});
}
function ra() {
	yi.layout(), Ii.layout();
	let e = B("lab").getBoundingClientRect(), t = [[], []], n = B("scores"), r = B("protected-interfaces").parentElement, i = B("viewport").dataset.zoomed === "true";
	B("board-reset-zoom").hidden = !i;
	let a = B("viewport").getBoundingClientRect(), o = document.querySelector(".lab-fighter").getBoundingClientRect();
	r.style.clipPath = i ? "inset(" + Math.max(0, o.bottom - e.top + 4) + "px 0 " + Math.max(0, e.bottom - a.bottom) + "px 0)" : "";
	let s = getComputedStyle(r);
	r.querySelectorAll("[data-block-tile]").forEach((t) => {
		let n = Number(t.dataset.blockTile), r = H.tileScreen(n), [i, a, , o] = H.tileCorners(n);
		t.style.left = r.x - e.left + "px", t.style.top = r.y - e.top - (o.y - i.y) * .16 + "px", t.style.fontSize = Math.max(10, Math.min(18, (a.x - i.x) * .15)) + "px";
	});
	let c = parseFloat(s.getPropertyValue("--gauge-width")) / 2, l = parseFloat(s.getPropertyValue("--gauge-height")) / 2;
	if (B("protected-interfaces").querySelectorAll("[data-guard-tile]").forEach((t) => {
		let n = H.tileScreen(Number(t.dataset.guardTile));
		t.style.left = n.x - e.left + "px", t.style.top = n.y - e.top + "px";
	}), n.querySelectorAll("[data-row]").forEach((n) => {
		let r = Number(n.dataset.row), i = Number(n.dataset.side), a = H.laneScreen(r, i, c), o = a.x - e.left, s = a.y - e.top;
		n.style.left = o + "px", n.style.top = s + "px", t[i][r] = [o, s];
	}), B("scores").querySelectorAll("path").forEach((n, r) => {
		let i = t[r];
		if (i.length !== 3) return;
		let a = "M " + i.map(([e, t]) => e + " " + t).join(" L ");
		i.forEach(([t, n], i) => {
			let o = H.tileScreen(i * 5 + (r === 0 ? 0 : 4)), s = H.tileScreen(i * 5 + (r === 0 ? 1 : 3)), c = o.x + (o.x - s.x) * .68;
			a += " M " + t + " " + n + " L " + (c - e.left) + " " + n;
		}), n.setAttribute("d", a);
	}), document.querySelectorAll(".lab-fighter").forEach((n, r) => {
		if (!t[r].length || !n.clientHeight) return;
		if (matchMedia("(orientation:portrait)").matches) {
			n.style.removeProperty("--fighter-width-limit"), n.style.removeProperty("left"), n.style.removeProperty("right");
			return;
		}
		let i = n.getBoundingClientRect(), a = i.bottom - e.top, o = ui[n.dataset.fighter || "linjin"], s = n.querySelector("img").style.getPropertyValue("--facing") !== "-1", u = r === 0 === s ? o.right : o.left, d = r === 0 === s ? o.left : o.right, f = Math.max(...d), p = t[r].map(([t, n]) => ({
			edge: (r === 0 ? t : e.width - t) - c - 4,
			top: n - l,
			bottom: n + l
		})), m = (t) => Math.min(...p.map(({ edge: n, top: r, bottom: i }) => {
			let o = 0;
			return u.forEach((e, n) => {
				let s = n / u.length, c = n === u.length - 1 ? 1.04 : (n + 1) / u.length;
				a - c * t < i && a - s * t > r && (o = Math.max(o, e));
			}), o ? n - o * t : e.width;
		})), h = Math.min(i.height, ...p.map(({ edge: e, bottom: t }) => Math.max((e - 8) / .44, (a - t - 4) / 1.04)));
		for (; h > 1 && f * h + 8 > m(h);) h--;
		let g = h >= i.height ? e.width : Math.max(1, Math.floor(h / 1.5));
		n.style.setProperty("--fighter-width-limit", g + "px");
		let _ = n.getBoundingClientRect().width, v = Math.min(_ * 1.5, i.height), y = Math.max(f * v + 8, Math.min(_ / 2, m(v)));
		n.style.setProperty(r === 0 ? "left" : "right", y - _ / 2 + "px");
	}), !matchMedia("(orientation:portrait)").matches) {
		let e = Array.from(document.querySelectorAll(".lab-fighter")), t = e.find((e) => e.dataset.fighter === "baici"), n = e.find((e) => e !== t);
		if (t && n && n.dataset.fighter !== "baici") {
			let e = t.getBoundingClientRect(), r = n.getBoundingClientRect(), i = Math.min(e.width * 1.5, e.height), a = Math.min(r.width * 1.5, r.height) * .92;
			if (i > a + 2) {
				t.style.setProperty("--fighter-width-limit", a / 1.5 + "px");
				let n = t.classList.contains("lab-left") ? "left" : "right", r = t.getBoundingClientRect().width;
				t.style.setProperty(n, parseFloat(t.style.getPropertyValue(n)) + (e.width - r) / 2 + "px");
			}
		}
	}
	ia();
}
function ia() {
	let e = di;
	document.querySelectorAll(".lab-fighter").forEach((t) => {
		let n = t.querySelector("img"), r = e[t.dataset.fighter || "linjin"];
		if (!n.naturalWidth || !t.clientWidth) return;
		let i = Math.min(t.clientWidth / n.naturalWidth, t.clientHeight / n.naturalHeight) * (Number.parseFloat(getComputedStyle(n).scale) || 1), a = n.naturalWidth * i, o = n.naturalHeight * i, s = n.style.getPropertyValue("--facing") === "-1";
		r.forEach((e, n) => {
			let r = t.querySelector("[data-foot=\"" + n + "\"]");
			r || (r = document.createElement("i"), r.className = "lab-foot", r.dataset.foot = String(n), t.appendChild(r)), r.style.left = (t.clientWidth - a) / 2 + (s ? 100 - e[0] : e[0]) / 100 * a + "px", r.style.top = t.clientHeight - o + e[1] / 100 * o + "px", r.style.width = a * .17 + "px", r.style.height = Math.max(6, a * .035) + "px";
		});
	});
}
function aa() {
	clearTimeout(Oi);
	let e = ki, t = Q();
	if (t.phase === "animating") Oi = window.setTimeout(() => {
		e === ki && (Ii.hide(), W.finish(), la(), $(), aa());
	}, Hi() ? 150 : 950);
	else if (J !== "shared" && t.phase === "playing" && t.turn === 1) {
		let n = J === "challenge" ? He(Ji, t.fighters) : null, r = n ? window.GuobaoStreet.choose(W, n.index) : W.chooseAction(1);
		r.cid && vi.warm([r.cid]), Oi = window.setTimeout(() => {
			e === ki && Ii.play(t, r, () => {
				if (e !== ki) return;
				let n = W.act(1, r, t.revision);
				n.motion || Ii.hide(), n.ok ? (n.motion && Ri(n.motion, r.type === "place"), $(), aa()) : xi.textContent = n.error || "行动未完成";
			});
		}, Hi() ? 300 : 600);
	}
}
function oa() {
	let e = B("local-opening"), t = (t) => {
		W.act(Y, t).ok && (e.close(), e.replaceChildren(), t.type === "ready" ? sa() : ($(), oa()));
	};
	e.replaceChildren(et(Z(), t));
	let n = document.createElement("button");
	n.textContent = "确认出阵", n.onclick = () => t({ type: "ready" }), e.append(n), e.oncancel = (e) => e.preventDefault(), e.showModal();
}
function sa(e = !1) {
	let t = Q();
	if (t.phase !== "swap") {
		la(), $(), aa();
		return;
	}
	let n = t.initiative?.first ?? 0, r = t.swapDone?.[n] ? +(n === 0) : n;
	J === "shared" && (r !== Y || e) ? (Y = r, ca()) : (Y = r, $(), oa());
}
function ca() {
	Yi = !0, ta(), Qe(B("handover"), Q()), B("handover-name").textContent = "交给" + (Y ? "右席" : "左席") + " · " + window.FlowData.fighters.find((e) => e.id === Q().fighters[Y]).name, B("handover").showModal(), $();
}
function la() {
	if (J !== "shared") return;
	let e = Q();
	e.phase === "ended" ? Yi = !1 : e.phase === "playing" && e.turn !== Y && (Yi = !0, Y = e.turn, Qe(B("handover"), e), ta(), B("handover-name").textContent = "交给" + (Y ? "右席" : "左席") + " · " + window.FlowData.fighters.find((t) => t.id === e.fighters[Y]).name, B("handover").showModal());
}
function ua(e) {
	if (!Xi()) return !1;
	if (X) return X.send(e) ? (ta(), $(), !0) : !1;
	let t = W.act(Y, e, Z().revision);
	return t.ok ? (ta(), t.motion && Ri(t.motion), la(), $(), aa(), !0) : (xi.textContent = t.error || "此操作不可用", !1);
}
function da(e) {
	let t = Q().board[e];
	return [
		"上",
		"中",
		"下"
	][Math.floor(e / 5)] + "路第" + (e % 5 + 1) + "列，" + (t.owner < 0 ? "中立" : t.owner ? "右方" : "左方") + "接口" + t.pawns + "级，" + (t.card ? z.cards[t.card.cid].name + "威力" + t.card.power : "空格");
}
function fa(e) {
	if (!ea().includes(e)) {
		let t = Q(), n = t.board[e];
		if (n?.card) {
			let e = z.cards[n.card.cid];
			B("inspector-title").textContent = e.name, B("inspector-body").innerHTML = "<div class=\"lab-hand-art inspector-art\"><img src=\"" + hi(_i[e.id] || gi[e.type]) + "\" alt=\"\">" + $i(e.id, n.card.wire || "", n.card.owner === 0 ? 1 : -1) + "</div><p>牌主：" + (n.card.owner === 0 ? "左方" : "右方") + " · 威力 " + n.card.power + (e.eff?.type === "grow" ? " · 被动成长 +" + (n.card.growth || 0) : "") + "</p><p>接口：" + (n.owner < 0 ? "中立" : n.owner === 0 ? "左方" : "右方") + " " + n.pawns + "级</p><p>" + hi(window.CardCopy.text(e)) + "</p><a href=\"help.html#card-" + e.id + "\" target=\"_blank\">完整规则</a>";
			let r = B("card-inspector");
			r.dataset.snapshot = t.id + ":" + t.revision, r.showModal();
		}
		return !1;
	}
	return G === e ? pa() : (Di && !z.previewView(Z(), Y, Z().hand[Ti], e, Di)?.expanded.length && (Di = Si.value = ""), G = e, Ei = K === "ability" ? z.previewAbility(Z(), Y, e) : K === "reconnect" ? z.previewReconnect(Z(), Y, e) : z.previewView(Z(), Y, Z().hand[Ti], e, Di), B("board-announcement").textContent = da(e) + "。预演：" + (Ei?.lanes.flatMap((e, t) => e.flatMap((e, n) => e === Z().lanes[t][n] ? [] : [(n ? "右" : "左") + "方" + [
		"上",
		"中",
		"下"
	][t] + "路威力" + Z().lanes[t][n] + "变为" + e])).join("，") || "已选择目标"), $(), !0);
}
function pa() {
	return G < 0 ? !1 : ua(K === "card" ? {
		type: "place",
		hi: Ti,
		ti: G,
		wire: Di
	} : {
		type: K,
		ti: G
	});
}
function ma(e) {
	if (!Xi() || !Number.isInteger(e) || e < 0 || e >= Z().hand.length) return !1;
	window.GuobaoSound.play("tick"), ta(), Ti = e, $();
	let t = bi.querySelector(".is-selected");
	if (t) {
		let e = bi.getBoundingClientRect(), n = t.getBoundingClientRect();
		n.left < e.left ? bi.scrollLeft += n.left - e.left : n.right > e.right && (bi.scrollLeft += n.right - e.right);
	}
	return B("viewport").focus({ preventScroll: !0 }), !0;
}
function ha(e) {
	let t = {
		linjin: 1,
		baici: -1,
		youzhun: 1,
		lishan: -1,
		hongling: -1,
		linghao: -1
	}, n = window.GuobaoPresentation.installed(e, z.cards);
	[".lab-left", ".lab-right"].forEach((r, i) => {
		let a = document.querySelector(r), o = We(e.fighters[i]) || window.FlowData.fighters[i], s = a.querySelector("img"), c = at(o.art);
		s.getAttribute("src") !== c && (s.onload = ia, s.src = c);
		let l = (i === 0 ? 1 : -1) === t[o.id] ? 1 : -1;
		s.style.setProperty("--facing", String(l)), B(i === 0 ? "fighter-name-left" : "fighter-name-right").textContent = o.name, a.dataset.fighter = o.id, a.dataset.model = "portrait", a.style.setProperty("--recoil", (i === 0 ? -5 : 5) + "px"), a.style.setProperty("--strike", (i === 0 ? 4 : -4) + "px");
		let u = document.getElementById("fighter-rig-" + i);
		u || (u = document.createElement("span"), u.id = "fighter-rig-" + i, u.className = "avatar-rig", u.setAttribute("aria-hidden", "true"), B(i === 0 ? "fighter-name-left" : "fighter-name-right").parentElement.appendChild(u)), u.innerHTML = n[i].lanes.map((e) => "<i class=\"" + (e ? "lit" : "") + "\" style=\"--installed:" + e + "\"></i>").join("") + "<b class=\"" + (n[i].cores ? "lit" : "") + "\"></b>";
	}), ia(), Gi.sync(e.fighters, Hi(), Qi(e));
}
function ga(e) {
	let t = e.placement.p, n = window.GuobaoPresentation.reactions(e, z.cards)[1 - t], r = [
		"hit",
		"remove",
		"core-break"
	].includes(n), i = ki;
	if (Vi.forEach(clearTimeout), Vi = [], document.querySelectorAll(".lab-fighter").forEach((e, i) => {
		e.dataset.action = r ? i === t ? "strike" : n : "idle", Vi.push(window.setTimeout(() => {
			delete e.dataset.action;
		}, 900));
	}), !r) return;
	let a = Gi.attack(t, n);
	n === "core-break" && a.then((e) => {
		if (!e || i !== ki) return;
		let n = Q().phase;
		(n === "playing" || q && n !== "ended") && Gi.play(t, "taunt");
	});
}
function _a(e) {
	Bi = e.id;
	let t = B("ending-edit"), n = B("ending-again"), r = B("ending"), i = B("ending-record"), a = J === "challenge" && !!Ji, o = a ? He(Ji, e.fighters) : null;
	B("ending-story").hidden = !0, t.classList.remove("street-next"), B("ending-home").after(t);
	let s = e.lesson;
	if (B("ending-replay").hidden = !!s || !e.result || e.result.winner < 0, B("ending-log").hidden = !(J === "solo" || a), t.href = "three-lab/index.html?" + (s ? "menu=practice" : a ? "menu=challenge" : "edit=" + (J === "shared" ? "shared" : "solo")), t.textContent = s ? "返回训练场" : a ? "返回街区征战" : "调整牌组", n.hidden = !!X && X.player && !e.online, e.online && (t.href = "/online.html", t.textContent = "返回双人房间"), n.textContent = s ? s.kind === "map" ? "再战此图" : s.kind === "puzzle" ? "重试残局" : "重试本课" : "再来一局", B("ending-score").hidden = B("ending-breakdown").hidden = !e.result, i.hidden = !0, B("ending-collection").hidden = !0, s) {
		let t = s.success ? window.GuobaoProfile.finishTraining(s.id) : "";
		B("ending-title").textContent = s.title + " · " + (s.success ? "练习完成" : e.result?.winner === -1 ? "平局" : "再试一次"), e.result && (B("ending-score").textContent = e.result.total.join(" : "), ni(B("ending-breakdown"), e));
		let n = s.kind === "map" ? "地图挑战不计入战绩和段位。" : s.explain || s.prompt;
		i.textContent = t ? t + "。 " + n : n, i.hidden = !1, r.hidden = !1;
		return;
	}
	if (J === "solo" || a) {
		let t = a ? Ji.npc : window.GuobaoChallenges.findIndex((t) => t.fighter === e.fighters[1]);
		try {
			let n = !!Ji?.campaign && (J === "solo" || a), r = window.GuobaoCampaign, { tx: s, rank: c, progress: l } = window.GuobaoProfile.updateCampaign((i) => ({
				tx: r.recordSolo(i, e.id, t, e.result, n, o || void 0),
				rank: n ? r.rankText(r.soloRank(i, e.id)) : "",
				progress: o ? window.GuobaoStreet.progress(i, o.hero) : 0
			})), u = B("ending-collection");
			u.hidden = !s.cards.length, s.cards.length && (u.href = "three-lab/index.html?menu=collection&card=" + encodeURIComponent(s.cards[0])), Ge(e.id), o && Ve(o, e, l);
			let d = s.cards.map((e) => z.cards[e]?.name || e);
			i.textContent = n ? c + " · 信用点 +" + s.dust + (d.length ? " · 解锁 " + d.join("、") : "") : "已记入战绩册";
		} catch (e) {
			i.textContent = "战绩保存失败：" + (e instanceof Error ? e.message : String(e));
		}
		i.hidden = !1;
	}
	let c = window.GuobaoPresentation.finale(e), { winner: l, total: u } = e.result;
	r.dataset.variant = String(c.variant), B("ending-score").textContent = u.join(" : "), B("ending-title").textContent = l < 0 ? "不分胜负" : (We(e.fighters[l])?.name || e.names[l]) + "胜出", e.online && l >= 0 && (B("ending-title").textContent = l === e.seat ? "你赢了" : "惜败"), ni(B("ending-breakdown"), e), document.querySelectorAll(".lab-fighter").forEach((e, t) => e.dataset.finale = c.poses[t]), Gi.reset(), Hi() || e.lesson || e.rematch?.[e.seat] ? r.hidden = !1 : Wi.play(e, () => {
		r.hidden = !1, (t.classList.contains("street-next") ? t : n.hidden ? r.querySelector("a") : n).focus({ preventScroll: !0 });
	});
}
function va(e) {
	Mi = e !== null, document.body.classList.toggle("inspecting", Mi), H.inspect(e), B("inspect").textContent = Mi ? "返回全盘" : "近看接口";
}
function ya() {
	Ii.hide(), Ii.last = void 0, window.GuobaoSound.reset(), clearTimeout(Fi), Pi = null, Wi.cancel(), Mi && va(null), ki++, clearTimeout(Oi), H.reset(), ta(), Gi.reset(!0), Vi.forEach(clearTimeout), Vi = [], Bi = "", B("ending").hidden = !0, document.querySelectorAll(".lab-fighter").forEach((e) => {
		delete e.dataset.action, delete e.dataset.finale;
	}), q = null, zi = null, Li = null, B("handover").close(), B("local-opening").close(), Yi = !1, Y = 0;
}
function ba(e = V.value) {
	if (X) return;
	let t = e === "shared" && J === "shared" && W ? W.view(-1) : void 0;
	ya();
	let n = e === "solo" || e === "shared" || e === "challenge" && !!Ji;
	J = n ? e : "scenario", document.body.classList.toggle("seat-mode", J === "shared");
	for (let e of ["fighter-left", "fighter-right"]) B(e).closest("label").hidden = n;
	if (e.startsWith("replay:") && (q = window.ThreeLabReplays.find((t) => t.id === e.slice(7)) || null, q)) {
		let t = q, n = ki;
		V.value = e, zi = JSON.parse(JSON.stringify(t.motion.before)), $(), Oi = window.setTimeout(() => {
			n === ki && (zi = JSON.parse(JSON.stringify(t.motion.after)), Ri(t.motion), $());
		}, 350);
		return;
	}
	V.value = e;
	let r = e === "hand-ports", i = e === "reconnect", a = e === "ai" || r || i;
	if (n) {
		let n = qi[0] || Xe(0), r = qi[1] || (e === "shared" || e === "challenge" ? Xe(1) : {
			fighter: "baici",
			cards: window.GuobaoChallenges.find((e) => e.fighter === "baici").deck
		});
		if (B("fighter-left").value = n.fighter, B("fighter-right").value = r.fighter, [...V.options].some((t) => t.value === e) || V.add(new Option(e === "challenge" ? "街区对战" : e === "shared" ? "双人同屏" : "单人对电脑", e)), V.value = e, J === "shared") {
			let e = t && t.phase !== "ended" ? t.initiative : z.nextInitiative(t);
			W = z.create({
				initiative: e,
				names: [0, 1].map((e) => window.GuobaoProfile.playerName(e)),
				fighters: [n.fighter, r.fighter],
				decks: [n.cards, r.cards]
			});
		} else W = tt(e === "challenge" ? "challenge" : "solo", [n, r], vi.status, Ji, Ki || void 0), vi.warm(r.cards);
		if (Ki) {
			if (Ki = null, Q().phase === "swap") {
				Q().swapDone?.[1] || W.act(1, { type: "ready" }), sa();
				return;
			}
			$(), aa();
			return;
		}
		for (let e of [0, 1]) (!Ue[e] || e === 1 && J !== "shared") && W.act(e, { type: "ready" });
		if (Q().phase === "swap") {
			sa(!0);
			return;
		}
		$(), aa();
		return;
	}
	let o = i || r ? [[
		"c01",
		"c01",
		"c02",
		"c34",
		"c03",
		"c39",
		"c14",
		"c09",
		"c04",
		"c06",
		"c13",
		"c38",
		"c24",
		"s02",
		"c18"
	], [
		"c01",
		"c04",
		"c04",
		"c03",
		"c03",
		"c25",
		"c05",
		"c05",
		"c11",
		"c12",
		"c09",
		"c06",
		"c13",
		"s02",
		"s01"
	]] : void 0, s = new URLSearchParams(location.search), c = z.training.some((t) => t.id === e && t.kind === "map"), l = c ? window.GuobaoProfile.trainingDeck(s.get("slot")) : null;
	if (W = z.create(a ? {
		decks: o,
		seed: i ? 3 : r ? 740 : 731,
		fighters: [B("fighter-left").value, B("fighter-right").value]
	} : {
		practice: e,
		seed: c ? void 0 : 731,
		...l ? {
			decks: [l.cards, window.GuobaoCampaign.starter],
			names: [window.GuobaoProfile.playerName(0), "电脑"],
			fighters: [s.get("fighter") || Xe(0).fighter, "baici"]
		} : {}
	}), a && (W.act(0, { type: "ready" }), W.act(1, { type: "ready" })), i) for (let [e, t, n] of [
		["c14", 0],
		["c25", 4],
		["c02", 5],
		[
			"c04",
			3,
			"down"
		],
		["c09", 10],
		["c05", 7]
	]) {
		let r = Q().turn, i = W.view(r).hand.indexOf(e), a = W.act(r, {
			type: "place",
			hi: i,
			ti: t,
			wire: n
		});
		if (!a.ok) throw Error("封锁局面初始化失败：" + a.error);
		W.finish();
	}
	r && ma(Z().hand?.findIndex((e) => z.cards[e].rank === 3) ?? -1) || $(), aa();
}
function xa() {
	Hi() && (Wi.finish(), Pi && (clearTimeout(Fi), Pi = null, $())), document.body.classList.toggle("reduce-motion", Hi()), (W || zi || X?.publicView) && ha(Q()), B("preview-move").disabled = Hi(), H.options(B("quality").value, Hi(), B("glow").checked);
	let e = Number(B("fx-strength").value) / 100, t = B("particles").checked;
	Ui.setStrength(t && !Hi() ? Math.sqrt(e) : 0), H.lighting(Number(B("exposure").value) / 100, e, t);
	let n = B("background").value;
	document.body.dataset.background = n, H.lightPreset(n), na(), B("performance").hidden = !B("diagnostics").checked;
}
function Sa(e) {
	qe(), B("reload-game").hidden = !1, B("reload-game").onclick = () => location.reload(), B("fallback-message").textContent = e, B("fallback").hidden = !1, B("restore-graphics").hidden = !(H?.isContextLost() || U?.audit().contextLost);
}
var Ca;
async function wa(e) {
	B("lab").hidden = !1, vi = await e, vi.setRefresh(() => {
		H && (W || X?.publicView || zi) && (H.sync(Q(), Ei, ea()), na());
	}), ji = vi.images, Ze(1), await Ye(), performance.mark("guobao-webgl-start"), H = new $n(B("viewport"), z.cards, ji), Ze(2), await Ye(), U = new lr(document.querySelector(".lab-dock")), Ze(3), await Ye();
}
async function Ta() {
	if (!Ca) {
		Ca = wa($e().assets);
		try {
			await Ca, performance.mark("guobao-graphics-prepared"), H.warmShaders();
		} catch (e) {
			throw H?.dispose(), U?.dispose(), Ca = void 0, e;
		}
	}
}
async function Ea(e) {
	let t = new URLSearchParams(location.search), n = e.mode;
	qi = e.teams, Ji = e.encounter, Ki = e.resume, performance.mark("guobao-battle-start"), await (Ca ??= wa(e.room?.assets || (n ? $e().assets : Je(_i, () => {})))), Ii = new sr(H, Hi, () => {
		Mi && va(null), B("viewport").dataset.zoomed === "true" && H.resetZoom();
	}), H.onPick = fa, H.onFailure = Sa, H.onLayout = ra, U.onFailure = () => Sa("控制台图形中断，可恢复图形继续当前对局。"), U.onRestored = () => {
		B("fallback").hidden = !0, na();
	}, B("viewport").addEventListener("lab-restored", () => {
		B("fallback").hidden = !0, $();
	}), bi.addEventListener("click", (e) => {
		let t = e.target.closest("[data-hi]");
		t && ma(Number(t.dataset.hi));
	}), B("board-reset-zoom").onclick = () => H.resetZoom(), Ci.onclick = pa, wi.onclick = () => {
		ta(), $();
	}, Si.onchange = () => {
		Di = Si.value;
		let e = G;
		G = -1, e >= 0 ? fa(e) : $();
	}, B("toggle-effect").onclick = () => {
		let e = B("toggle-effect");
		e.setAttribute("aria-expanded", String(e.getAttribute("aria-expanded") !== "true")), na();
	};
	let r = "", i = (e) => {
		!q && W && Z().phase !== "ended" && !confirm("离开当前对局并重新开始？") ? V.value = r : (ba(e), r = V.value);
	};
	V.onchange = () => i(V.value), B("restart").onclick = () => i(J === "scenario" ? V.value : J);
	let a = B("handover");
	a.oncancel = (e) => e.preventDefault(), B("take-seat").onclick = () => {
		Yi = !1, a.close(), $(), Q().phase === "swap" && oa();
	};
	let o = B("lab-settings"), s = B("quick-settings");
	for (let e of o.querySelectorAll(".settings-section")) {
		let t = B(e.getAttribute("aria-controls"));
		e.onclick = () => {
			t.hidden = !t.hidden, e.setAttribute("aria-expanded", String(!t.hidden));
		};
	}
	s.onclick = () => {
		o.open = !o.open, o.open && o.querySelector("summary").focus();
	}, o.ontoggle = () => s.setAttribute("aria-expanded", String(o.open)), ["fighter-left", "fighter-right"].forEach((e) => B(e).onchange = () => {
		i("ai"), W && (B(e).value = Z().fighters[e === "fighter-left" ? 0 : 1]);
	}), B("ending-replay").onclick = () => {
		let e = Z();
		e.phase === "ended" && e.result && e.result.winner >= 0 && Wi.play(e, () => B("ending-replay").focus({ preventScroll: !0 }), !0);
	}, B("ending-again").onclick = () => X ? X.restart() : ba(Z().lesson?.id || (J === "scenario" ? "ai" : J)), B("ending-log").onclick = Ke, B("preview-move").onclick = () => {
		let e = B("sample-move").value;
		o.open = !1, e === "taunt" ? Gi.play(0, "taunt", !1, !0) : Gi.play(e === "0" ? 0 : 1, B("impact-mode").value);
	};
	for (let e of [0, 1]) B("impact-end-" + e).onclick = () => {
		Hi() || (o.open = !1, Gi.reset(), Wi.play({
			...Q(),
			result: {
				winner: e,
				total: [0, 0]
			}
		}, () => {}, !0));
	};
	B("inspect").onclick = () => {
		if (Mi) {
			va(null);
			return;
		}
		let e = Ei?.board ?? Q().board, t = 12, n = 0;
		e.forEach((e, r) => {
			!e.card && e.pawns > n && (t = r, n = e.pawns);
		}), va(G >= 0 ? G : t);
	}, [
		"quality",
		"motion",
		"glow",
		"diagnostics",
		"exposure",
		"fx-strength",
		"particles",
		"background",
		"screen-tone",
		"screen-opacity"
	].forEach((e) => B(e).onchange = xa), [
		"exposure",
		"fx-strength",
		"screen-opacity"
	].forEach((e) => B(e).oninput = xa);
	for (let e of ["ability", "reconnect"]) B(e).onclick = () => {
		let t = K === e;
		ta(), t || (K = e), $();
	};
	B("pass").onclick = () => {
		if (!Xi()) return;
		let e = Z();
		window.openRegroup(e, (t) => {
			Z().id === e.id && Z().revision === e.revision && ua(t);
		});
	}, B("inspector-close").onclick = () => B("card-inspector").close(), B("restore-graphics").onclick = () => {
		H.isContextLost() && H.context()?.restoreContext(), U?.audit().contextLost && U.context()?.restoreContext();
	}, document.addEventListener("keydown", (e) => {
		if (e.target.matches("input,select") || !B("fallback").hidden || document.querySelector("dialog[open]") || !W && !X?.view && !zi || (e.key === "Escape" && (ta(), $()), document.activeElement !== B("viewport"))) return;
		if (e.key === "Enter") {
			e.preventDefault(), Ni >= 0 && Ni !== G ? fa(Ni) : pa();
			return;
		}
		let t = {
			ArrowUp: [-1, 0],
			ArrowDown: [1, 0],
			ArrowLeft: [0, -1],
			ArrowRight: [0, 1]
		};
		if (!t[e.key]) return;
		e.preventDefault();
		let [n, r] = t[e.key], i = Q();
		Ni = Ni < 0 ? G >= 0 ? G : ea()[0] ?? 0 : Math.max(0, Math.min(2, Math.floor(Ni / 5) + n)) * 5 + Math.max(0, Math.min(4, Ni % 5 + r)), G !== Ni && (Ei = null, G = -1, $());
		let a = i.board[Ni], o = H.tileScreen(Ni), s = B("board-cursor");
		s.hidden = !1, s.style.left = o.x + "px", s.style.top = o.y + "px", B("board-announcement").textContent = da(Ni) + (ea().includes(Ni) ? "，可预演" : a.card ? "，可查看" : "");
	}), matchMedia("(prefers-reduced-motion:reduce)").addEventListener("change", xa), Ai = window.setInterval(() => {
		if (!B("performance").hidden) {
			let e = H.diagnostics(), t = performance.getEntriesByType("measure"), n = (e) => {
				let n = t.filter((t) => t.name.startsWith(e)).map((e) => e.duration);
				return n.length ? Math.max(...n).toFixed(1) + "ms" : "—";
			};
			B("performance").textContent = "卡图最慢请求 " + n("guobao-card-fetch:") + " · 载入后解码等待 " + n("guobao-card-decode:") + " · 棋盘首帧提交 " + n("guobao-webgl-first-frame") + " · 帧间隔 " + e.averageMs.toFixed(1) + "ms · draw " + e.calls + " · 粒子 " + e.activeParticles + "/640 · DPR " + e.pixelRatio;
		}
	}, 250), window.ThreeLab = {
		getView: () => X ? X.view : Z(),
		getPublicView: () => X ? X.publicView : Q(),
		getPreview: () => Ei,
		select: ma,
		pick: fa,
		commit: pa,
		start: ba,
		cancel: () => {
			ta(), $();
		},
		tileScreen: (e) => H.tileScreen(e),
		tileCorners: (e) => H.tileCorners(e),
		diagnostics: () => H.diagnostics(),
		geometryAudit: () => H.geometryAudit(),
		surfaceAudit: () => H.surfaceAudit(),
		interfaceAudit: () => H.interfaceAudit(),
		feedbackAudit: () => H.feedbackAudit(),
		consoleAudit: () => U.audit(),
		fighterAudit: () => H.fighterAudit(),
		loseConsoleContext: () => U.context()?.loseContext(),
		loseContext: () => H.context()?.loseContext(),
		restoreContext: () => H.context()?.restoreContext(),
		get ready() {
			return H.surfaceAudit().markings.loaded === 5 && U.audit().faceTextureLoaded && (U.audit().glassPanes > 0 || !!X?.publicView && !X.player || !!q);
		}
	};
	for (let e of z.training) e.kind !== "basic" && V.add(new Option((e.kind === "map" ? "地图 · " : "残局 · ") + e.title, e.id));
	let c = t.get("scenario");
	if (window.ThreeLab.energyAudit = () => ({
		board: H.energyAudit(),
		console: U.energyAudit()
	}), window.ThreeLab.cardDeviceAudit = () => H.cardDeviceAudit(), c && [...V.options].some((e) => e.value === c) && (V.value = c), xa(), t.has("room")) {
		document.body.classList.add("seat-mode", "network-mode");
		for (let e of [
			"scenario",
			"fighter-left",
			"fighter-right"
		]) B(e).closest("label").hidden = !0;
		B("restart").hidden = !0;
		let t = "", n = -1;
		X = e.room, X.attach((e, r) => {
			e.id !== t && (ya(), t = e.id), (e.revision !== n || e.paused) && ta(), n = e.revision, Y = +(e.seat === 1), r && Ri(r), $();
		});
	} else ba(n || V.value);
	r = V.value;
	let l = t.get("bay");
	if (l !== null && /^(?:[0-9]|1[0-4])$/.test(l) && va(Number(l)), !X) for (; B("fallback").hidden && (!H.hasDrawn || !U.presented);) await Ye();
	performance.mark("guobao-battle-interactive"), Ze(4), qe();
}
window.addEventListener("pagehide", () => {
	clearTimeout(Fi), Wi.cancel(), ki++, clearTimeout(Oi), Ii?.hide(), Vi.forEach(clearTimeout), clearInterval(Ai), Gi.dispose(), Ui.dispose(), H?.dispose(), U?.dispose();
});
export { Ea as init, Ta as preloadGraphics };
