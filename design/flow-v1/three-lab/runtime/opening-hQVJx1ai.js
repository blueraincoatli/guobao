// src/card-art.ts
var e = {
	c01: "three-lab/assets/cards-v3/c01.webp",
	c02: "three-lab/assets/cards-v3/c02.webp",
	c03: "three-lab/assets/cards-v3/c03.webp",
	c04: "three-lab/assets/cards-v3/c04.webp",
	c05: "three-lab/assets/cards-v3/c05.webp",
	c06: "three-lab/assets/cards-v3/c06.webp",
	c07: "three-lab/assets/cards-v3/c07.webp",
	c08: "three-lab/assets/cards-v3/c08.webp",
	c09: "three-lab/assets/cards-v3/c09.webp",
	c10: "three-lab/assets/cards-v3/c10.webp",
	c11: "three-lab/assets/cards-v3/c11.webp",
	c12: "three-lab/assets/cards-v3/c12.webp",
	c13: "three-lab/assets/cards-v3/c13.webp",
	c14: "three-lab/assets/cards-v3/c14.webp",
	c15: "three-lab/assets/cards-v3/c15.webp",
	c16: "three-lab/assets/cards-v3/c16.webp",
	c17: "three-lab/assets/cards-v3/c17.webp",
	c18: "three-lab/assets/cards-v3/c18.webp",
	c19: "three-lab/assets/cards-v3/c19.webp",
	c20: "three-lab/assets/cards-v3/c20.webp",
	c21: "three-lab/assets/cards-v3/c21.webp",
	c22: "three-lab/assets/cards-v3/c22.webp",
	c23: "three-lab/assets/cards-v3/c23.webp",
	c24: "three-lab/assets/cards-v3/c24.webp",
	c25: "three-lab/assets/cards-v3/c25.webp",
	c26: "three-lab/assets/cards-v3/c26.webp",
	c27: "three-lab/assets/cards-v3/c27.webp",
	c28: "three-lab/assets/cards-v3/c28.webp",
	c29: "three-lab/assets/cards-v3/c29.webp",
	c30: "three-lab/assets/cards-v3/c30.webp",
	c31: "three-lab/assets/cards-v3/c31.webp",
	c32: "three-lab/assets/cards-v3/c32.webp",
	c33: "three-lab/assets/cards-v3/c33.webp",
	s01: "three-lab/assets/cards-v3/s01.webp",
	s02: "three-lab/assets/cards-v3/s02.webp",
	s03: "three-lab/assets/cards-v3/s03.webp",
	s04: "three-lab/assets/cards-v3/s04.webp",
	r01: "three-lab/assets/cards-v3/r01.webp",
	r02: "three-lab/assets/cards-v3/r02.webp",
	r03: "three-lab/assets/cards-v3/r03.webp",
	u01: "three-lab/assets/cards-v3/u01.webp",
	u02: "three-lab/assets/cards-v3/u02.webp",
	c34: "three-lab/assets/cards-v3/c34.webp",
	c35: "three-lab/assets/cards-v3/c35.webp",
	c36: "three-lab/assets/cards-v3/c36.webp",
	c37: "three-lab/assets/cards-v3/c37.webp",
	c38: "three-lab/assets/cards-v3/c38.webp",
	c39: "three-lab/assets/cards-v3/c39.webp"
};
// src/street.ts
function t(e, t) {
	let n = window.GuobaoStreet.resolve(e);
	return n && n.hero === t[0] && n.opponent.id === t[1] ? n : null;
}
var n = (e) => window.GuobaoStreet.machines.find((t) => t.id === e);
function r(e, t, r = "") {
	let i = n(e)?.mediaVersion || r;
	return i ? t + "?v=" + i : t;
}
var i = (e) => window.FlowData.fighters.find((t) => t.id === e) || n(e), a = (e) => e.replace(/^compact\/(fighter-[\w-]+\.webp)(?:\?.*)?$/, "assets/$1"), o = (e) => window.GuobaoEngine.abilities[e] || n(e)?.ability;
function s(e, t, n) {
	let r = document.getElementById("ending-story"), i = document.querySelector("#ending-edit"), a = document.getElementById("ending-again"), o = window.GuobaoStreet, { index: s, hero: c } = e, l = o.story(c), u = t.result?.winner === 0, d = u && s === o.count - 1, f = o.bout(c, s + 1), p = r.querySelector("strong"), m = r.querySelector("p");
	p.textContent = l.title + " · " + (d ? "尾声" : "第 " + (s + 1) + " 战　" + e.name), m.textContent = d ? l.ending : u && f ? "下一站 · " + f.name + "　对阵" + f.opponent.name : e.tip, r.hidden = !1, i.href = "three-lab/index.html?menu=challenge&hero=" + c, i.textContent = d ? "查看结局" : u && n === s + 1 ? "前往下一战" : "返回赛程", i.classList.toggle("street-next", u), a.textContent = u ? "重赛本场" : "再战本场", u && a.before(i);
}
// src/battle-loading.ts
var c = document.getElementById("battle-loading"), l = c.querySelector("progress");
function u(e) {
	l.value = e;
}
function d() {
	c.hidden = !0;
	let e = document.getElementById("lab");
	e.hidden = !1, e.inert = !1;
}
function f() {
	return new Promise((e) => requestAnimationFrame(() => requestAnimationFrame(() => e())));
}
async function p() {
	let e = await fetch("three-lab/assets/hand.bin", { signal: AbortSignal.timeout(5e3) });
	if (!e.ok) throw Error("卡图包暂不可用");
	let t = new DataView(await e.arrayBuffer()), n = {};
	for (let e = 0; e < t.byteLength;) {
		let r = String.fromCharCode(...new Uint8Array(t.buffer, e, 3)), i = t.getUint16(e + 3, !0);
		e += 5;
		let a = n[r] = new Image();
		a.src = URL.createObjectURL(new Blob([new Uint8Array(t.buffer, e, i)], { type: "image/webp" })), e += i;
	}
	return await Promise.all(Object.values(n).map((e) => e.decode())), performance.mark("guobao-hand-previews"), n;
}
async function m(e, t, n) {
	let r = new Image();
	r.src = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22128%22%20height%3D%22128%22%3E%3Crect%20width%3D%22128%22%20height%3D%22128%22%20fill%3D%22%231e2727%22%2F%3E%3Cpath%20d%3D%22M18%2042h30v22h32v22h30%22%20fill%3D%22none%22%20stroke%3D%22%23947e55%22%20stroke-width%3D%224%22%2F%3E%3C%2Fsvg%3E";
	let i = Promise.all([document.fonts.load("18px Guobao"), document.fonts.load("20px Doto")]).then(() => {
		performance.mark("guobao-battle-fonts");
	}).catch(() => {});
	await r.decode(), n || await i;
	let a = Object.fromEntries(Object.keys(e).map((e) => [e, r])), o = /* @__PURE__ */ new Set(), s = /* @__PURE__ */ new Set(), c = /* @__PURE__ */ new Set(), l = 0, u = [], d = document.querySelector("#retry-art");
	function f() {
		d.hidden = !u.some((e) => c.has(e)), l ||= requestAnimationFrame(() => {
			l = 0, t();
		});
	}
	n?.then((e) => {
		for (let [t, n] of Object.entries(e)) o.has(t) || (a[t] = n);
		u.length && f();
	});
	function p(e) {
		u = [...new Set(e)], d.hidden = !u.some((e) => c.has(e)), m(u);
	}
	function m(t, n = !1) {
		for (let r of t) {
			if (!e[r] || o.has(r) || s.has(r) || c.has(r)) continue;
			s.add(r);
			let t = new Image();
			t.fetchPriority = n ? "low" : "high", t.decoding = "async", t.onload = async () => {
				let e = performance.now();
				try {
					await t.decode(), performance.measure("guobao-card-decode:" + r, {
						start: e,
						end: performance.now()
					});
					let n = performance.getEntriesByName(t.src, "resource"), i = n[n.length - 1];
					i && performance.measure("guobao-card-fetch:" + r, {
						start: i.fetchStart,
						end: i.responseEnd
					}), o.add(r), a[r] = t;
				} catch {
					c.add(r);
				} finally {
					s.delete(r), u.includes(r) && f();
				}
			}, t.onerror = () => {
				c.add(r), s.delete(r), u.includes(r) && f();
			}, t.src = e[r];
		}
	}
	d.onclick = () => {
		u.forEach((e) => c.delete(e)), p(u);
	};
	function h(e) {
		return c.has(e) ? "failed" : a[e] === r ? "pending" : "ready";
	}
	return {
		images: a,
		request: p,
		status: h,
		setRefresh(e) {
			t = e;
		},
		warm: (e) => m(e, !0)
	};
}
var h;
function g() {
	let t = p().catch(() => ({}));
	return {
		previews: t,
		assets: m(e, () => {}, t)
	};
}
function _() {
	return h ??= g();
}
var v = /* @__PURE__ */ new Set();
function y(e) {
	if (v.has(e)) return;
	v.add(e);
	let t = new Image();
	t.fetchPriority = "low", t.decoding = "async", t.src = e, t.onerror = () => v.delete(e);
}
function b() {
	_();
	for (let e of window.FlowData.fighters) y(e.art);
}
var x = 0;
function S(e, t, n) {
	clearTimeout(x), x = window.setTimeout(() => {
		_().assets.then((t) => t.warm(e)), !n && !matchMedia("(prefers-reduced-motion:reduce)").matches && !navigator.connection?.saveData && window.FlowData.fighters.some((e) => e.id === t) && y(a(window.FlowData.fighters.find((e) => e.id === t).art));
	}, 180);
}
// src/match-log.ts
var C = "guobao_three_logs_v1", w = 10, T = window.GuobaoEngine, E = (e) => i(e)?.name || e, D = (e) => T.cards[e]?.name || e, O = (e) => "上中下"[Math.floor(e / 5)] + (e % 5 + 1), k = (e) => e === 0 ? "左" : e === 1 ? "右" : "中立", A = (e) => k(e.owner) + e.pawns + "级" + (e.reconnectGuard === void 0 ? "" : "护");
function j(e, t, n, r, i, a) {
	let s = [], c = [], l = a?.placement.cid, u = i.ti, d = (e) => E(t.fighters[e]), f = n.reconnectSpent, p = n.abilitySpent, m = i.type === "pass" ? "主动轮空" : i.type === "regroup" ? "战术重组" : "旧版行动";
	if (l) {
		let e = T.cards[l].type;
		m = (e === "spell" ? "施放" : e === "replace" ? "换装" : "部署") + D(l), i.wire && (m += i.wire === "up" ? " · 斜上飞线" : " · 斜下飞线");
	} else i.type === "ability" ? m = "绝技 · " + o(t.fighters[r]).name : i.type === "reconnect" && (m = "应急接入 · 已用 " + f[r] + "/" + T.reconnectLimit);
	let h = d(r) + " · " + (u === void 0 ? "" : O(u) + " ") + m, g = a?.preview.expanded || [];
	l && g.length && s.push("布线 " + g.map(O).join("、"));
	let _ = a?.preview.powerChanges || [], v = {
		deathGrow: "回收成长",
		grow: "被动成长",
		buff: "强化",
		damage: "减损",
		ability: "绝技"
	};
	for (let e of _) s.push(O(e.ti) + " " + (v[e.kind] || e.kind) + " " + (e.amount > 0 ? "+" : "") + e.amount);
	return n.board.forEach((e, n) => {
		let r = t.board[n], i = r.card, a = e.card;
		i && i.instance !== a?.instance && s.push(O(n) + " 移除 " + d(i.owner) + "的" + D(i.cid) + "（原威力 " + i.power + "）"), A(r) !== A(e) && s.push(O(n) + " 接口 " + A(r) + " → " + A(e));
	}), n.phase === "playing" && n.turn === r ? (c.push(+(r === 0)), s.push(d(c[0]) + "无可用行动，自动轮空")) : n.phase === "ended" && (i.type === "pass" ? n.turn === r ? s.push("双方连续轮空，结算") : (c.push(n.turn), s.push(d(n.turn) + "无可用行动，自动轮空后结算")) : (c.push(+(r === 0), r), s.push("双方均无可用行动，自动轮空后结算"))), {
		index: e,
		seat: r,
		title: h,
		events: s,
		cid: l,
		skipped: c,
		board: n.board,
		lanes: n.lanes,
		reconnectSpent: f,
		abilitySpent: p,
		expanded: g,
		powerChanges: _
	};
}
function M() {
	try {
		let e = JSON.parse(localStorage.getItem(C) || "[]");
		return Array.isArray(e) ? e.filter((e) => e?.version === 1 && e.teams?.length === 2 && e.steps?.length && e.result?.total) : [];
	} catch {
		return [];
	}
}
var N, P = !1;
function F(e, t, n) {
	let { id: r, mode: i, seed: a, teams: o, actions: s, art: c } = e;
	N = {
		version: 1,
		rulesVersion: n.rulesVersion,
		id: r,
		at: Date.now(),
		mode: i,
		seed: a,
		teams: o,
		actions: s,
		art: c,
		steps: t,
		result: n.result
	}, P = !1;
	let l = [N, ...M().filter((e) => e.id !== r)].slice(0, w);
	for (; l.length;) try {
		localStorage.setItem(C, JSON.stringify(l)), P = !0;
		break;
	} catch {
		l.pop();
	}
}
function I() {
	let e = M();
	if (N) {
		let t = e.findIndex((e) => e.id === N.id);
		t >= 0 && e.splice(t, 1), e.unshift(N);
	}
	let t = document.querySelector("#match-log"), n = t.querySelector("select"), r = t.querySelector("p"), i = t.querySelector("ol"), a = t.querySelector("[data-export]");
	n.replaceChildren(...e.map((e, t) => new Option(new Date(e.at).toLocaleString("zh-CN", {
		month: "numeric",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	}) + "  " + e.teams.map((e) => E(e.fighter)).join(" / ") + "  " + e.result.total.join(" ∶ "), String(t)))), n.hidden = a.disabled = !e.length;
	function o() {
		i.replaceChildren();
		let t = e[n.selectedIndex];
		if (!t) {
			r.textContent = "完成单人对战或街区征战后，这里会保留最近 10 局。";
			return;
		}
		let a = t.steps.at(-1), o = [0, 0], s = 0;
		t.steps.forEach((e, n) => {
			s = t.steps[n - 1]?.seat === e.seat ? s + 1 : 1, o[e.seat] = Math.max(o[e.seat], s);
		}), r.textContent = t === N && !P ? "本机保存失败，请现在导出。" : "", t.teams.forEach((e, t) => {
			let n = document.createElement("span");
			n.dataset.side = String(t), n.textContent = E(e.fighter) + "　应急接入 " + a.reconnectSpent[t] + "/" + T.reconnectLimit + "　绝技 " + Number(a.abilitySpent[t]) + "/1　最长连续行动 " + o[t] + " 次", r.append(n);
		});
		for (let e = t.steps.length - 1; e >= 0; e--) {
			let n = t.steps[e], r = document.createElement("li"), a = document.createElement("details"), o = document.createElement("summary");
			o.textContent = String(e + 1).padStart(2, "0") + "　" + n.title, a.dataset.side = String(n.seat);
			let s = [...n.events], c = t.art?.[n.index];
			c && c.start !== "ready" && s.push("卡图" + (c.end === "failed" ? "加载失败" : c.end === "ready" ? "在动画期间载入" : "尚未载入"));
			let l = document.createElement("div");
			l.textContent = s.join(" · ");
			let u = document.createElement("div");
			u.className = "log-board", n.board.forEach((e, t) => {
				let n = document.createElement("span"), r = e.card;
				n.dataset.side = String(r?.owner ?? e.owner), n.textContent = O(t) + "　" + (r ? String(r.power) : "") + "\n" + (r ? D(r.cid) : A(e)), u.append(n);
			}), a.open = e === t.steps.length - 1, a.append(o, u), r.append(a), a.after(l), i.append(r);
		}
		i.scrollTop = 0;
	}
	n.onchange = o, a.onclick = () => {
		let t = e[n.selectedIndex], r = document.createElement("a");
		r.href = URL.createObjectURL(new Blob([JSON.stringify(t, null, 2)], { type: "application/json" })), r.download = "过保对局-" + t.id + ".json", r.click(), setTimeout(() => URL.revokeObjectURL(r.href), 3e4);
	}, o(), t.showModal();
}
// src/solo-save.ts
var L = "guobao_three_active_v1";
function R() {
	try {
		let e = JSON.parse(localStorage.getItem(L) || "null");
		return e?.version !== 1 || !["solo", "challenge"].includes(e.mode) || !Number.isInteger(e.seed) || !/^gb-[a-z0-9-]+$/.test(e.id) || e.teams?.length !== 2 || !e.teams.every((e) => window.GuobaoEngine.validateDeck(e.cards).valid) || !Array.isArray(e.actions) || (e.encounter?.story ? e.mode !== "challenge" || !t(e.encounter, e.teams.map((e) => e.fighter)) : e.mode === "challenge" && !window.GuobaoChallenges[e.encounter?.npc]) ? null : e;
	} catch {
		return null;
	}
}
function z(e) {
	try {
		R()?.id === e && localStorage.removeItem(L);
	} catch {}
}
function B(e, n, r, i, a) {
	let o = a?.seed ?? crypto.getRandomValues(/* @__PURE__ */ new Uint32Array(1))[0], s = n.map((e) => e.fighter), c = e === "challenge" ? t(i, s) : null, l = window.GuobaoEngine.create({
		seed: o,
		street: !!c,
		matchId: a?.id,
		names: [window.GuobaoProfile.playerName(0), c?.name || "电脑"],
		fighters: s,
		decks: n.map((e) => e.cards)
	}), u = a ?? {
		version: 1,
		id: l.view(-1).id,
		seed: o,
		teams: n,
		mode: e,
		encounter: i,
		actions: []
	}, d = [], f = u.art ??= {}, p = !0, m, h = () => {
		try {
			localStorage.setItem(L, JSON.stringify(u));
		} catch {
			let e = document.querySelector("#save-status");
			e && (e.textContent = "本机无法保存本局进度");
		}
	};
	function g(e, t, n, i) {
		let a = l.view(-1), o = p ? l.restoreAction(t, n) : l.act(t, n, i);
		if (!o.ok) return o;
		p || u.actions.push([t, ["place", "ability"].includes(n.type) ? {
			...n,
			rulesVersion: a.rulesVersion
		} : n]);
		let s = o.motion?.preview.placement == null ? void 0 : o.motion.placement.cid;
		s && !p && (f[e] = { start: r(s) });
		let c = () => {
			s && !p && (f[e].end = r(s));
			let i = l.view(-1);
			a.phase === "playing" && d.push(j(e, a, i, t, n, o.motion)), i.phase === "ended" && F(u, d, i);
		};
		return o.motion ? m = c : c(), p || h(), o;
	}
	let _ = {
		...l,
		act: (e, t, n) => g(u.actions.length, e, t, n),
		finish() {
			let e = l.finish();
			return m?.(), m = void 0, p || h(), e;
		}
	};
	return u.actions.forEach(([e, t], n) => {
		let r = g(n, e, t);
		if (!r.ok) throw Error("无法恢复上局的行动记录");
		r.motion && _.finish();
	}), p = !1, h(), _;
}
// src/boot-cover.ts
async function V(e, t) {
	let n = document.documentElement.hasAttribute("data-hosted") && matchMedia("(pointer:coarse)").matches && (e === "machining.webp" || e === "foundry-radiance.webp") ? "compact/" + e : "three-lab/assets/boot/" + e, r = await fetch(n, { signal: t });
	if (!r.ok) throw Error("无法读取开场材质");
	return createImageBitmap(await r.blob(), {
		colorSpaceConversion: "none",
		premultiplyAlpha: "none",
		imageOrientation: e.endsWith(".jpg") ? "flipY" : "none"
	});
}
async function H(e, t, n) {
	delete document.documentElement.dataset.introPending;
	let r = matchMedia("(prefers-reduced-motion: reduce)");
	if (e === "auto") {
		let e = r.matches;
		try {
			e ||= !!JSON.parse(localStorage.getItem("guobao_three_display") || "{}")?.reducedMotion;
		} catch {}
		if (e) {
			performance.mark("guobao-intro-reduced");
			return;
		}
	}
	let i = document.createElement("dialog");
	i.className = "boot-cover", i.setAttribute("aria-label", "义体过保 · 开场"), i.innerHTML = "<canvas aria-hidden=\"true\"></canvas><div class=\"boot-loading\" role=\"status\">义体过保</div><button type=\"button\" autofocus>跳过开场</button>", document.body.append(i), i.showModal(), i.addEventListener("keydown", () => i.classList.add("keyboard"), { once: !0 });
	let a = i.querySelector("canvas"), o = i.querySelector(".boot-loading"), s, c, l, u = new AbortController(), d = 0, f = 0, p = "", m, h = window, g = h.guobaoIntroClip || document.createElement("video");
	delete h.guobaoIntroClip;
	let _ = e !== "webgl" && document.documentElement.hasAttribute("data-hosted") && !!g.canPlayType("video/mp4; codecs=\"avc1.42E01E\""), v = !1;
	function y() {
		o.hidden || (o.hidden = !0, performance.mark("guobao-intro-playing"), t());
	}
	function b(e) {
		!v && e >= 3.5 && (v = !0, n());
	}
	let x = !1, S = 0;
	try {
		await new Promise((e, t) => {
			let n = () => e();
			if (i.querySelector("button").onclick = n, i.oncancel = (e) => {
				e.preventDefault(), n();
			}, a.addEventListener("webglcontextlost", n, { once: !0 }), r.addEventListener("change", n, { once: !0 }), i.addEventListener("close", () => r.removeEventListener("change", n), { once: !0 }), _) {
				let e = matchMedia("(orientation:portrait)").matches ? "portrait" : "landscape";
				g.muted = !0, g.playsInline = !0, g.disablePictureInPicture = !0, g.setAttribute("aria-hidden", "true"), g.preload = "auto", a.replaceWith(g), g.src ||= "compact/intro-" + e + ".mp4";
				let t = (e) => {
					clearTimeout(d), d = window.setTimeout(() => {
						o.hidden ? n() : l();
					}, e);
				}, r = () => {
					x || o.hidden || g.paused || (clearTimeout(f), clearTimeout(d), u.abort(), y());
				}, i = !1;
				async function s() {
					if (!(x || o.hidden || i)) {
						i = !0;
						try {
							let t = await fetch("compact/intro-lite-" + e + ".mp4", { signal: u.signal });
							if (!t.ok) return;
							let n = await t.blob();
							if (x || o.hidden || g.currentTime > 0 || g.src.includes("intro-lite-")) return;
							p = URL.createObjectURL(n), g.src = p, h();
						} catch {}
					}
				}
				function c() {
					p && URL.revokeObjectURL(p), p = "", g.src = "compact/intro-lite-" + e + ".mp4", t(5500), h();
				}
				function l() {
					if (x || o.hidden) return;
					clearTimeout(d);
					let e = document.createElement("button");
					e.type = "button", e.textContent = "开场加载较慢，点击重试", e.onclick = () => {
						o.textContent = "义体过保", c();
					}, o.replaceChildren(e);
				}
				function m() {
					x || (o.hidden ? n() : p ? c() : g.src.includes("intro-lite-") ? l() : s());
				}
				function h() {
					let e = g.src;
					g.requestVideoFrameCallback?.(r), g.play().catch((n) => {
						if (x || e !== g.src) return;
						if (n.name !== "NotAllowedError") {
							m();
							return;
						}
						clearTimeout(f), clearTimeout(d);
						let r = document.createElement("button");
						r.type = "button", r.textContent = "点击播放开场", r.onclick = () => {
							r.disabled = !0, t(5500), f = window.setTimeout(s, 2500), h();
						}, o.replaceChildren(r);
					});
				}
				g.onplaying = () => {
					o.hidden && clearTimeout(d);
				}, g.onwaiting = () => {
					o.hidden && t(3500);
				}, g.ontimeupdate = () => {
					g.currentTime > 0 && g.videoWidth && r(), b(g.currentTime);
				}, g.onended = n, g.onerror = m;
				let _ = () => {
					document.hidden || x || (document.removeEventListener("visibilitychange", _), t(5500), f = window.setTimeout(s, 700), h());
				};
				document.addEventListener("visibilitychange", _, { signal: u.signal }), _();
				return;
			}
			d = window.setTimeout(n, 3500), m = Promise.all([
				"foundry-radiance.webp",
				"enclosure.webp",
				"machining.webp",
				"service-bay.jpg"
			].map((e) => V(e, u.signal).catch(() => null))), Promise.all([import("./boot-terminal-vbacsicc.js"), m]).then(([{ WebGLRenderer: e, bootTerminal: n, loadBootLook: r }, i]) => {
				if (x) return;
				performance.mark("guobao-intro-assets");
				let o = r(i);
				clearTimeout(d), l = o, S = requestAnimationFrame(() => {
					S = requestAnimationFrame(() => {
						try {
							s = new e({
								canvas: a,
								antialias: !1,
								alpha: !1,
								powerPreference: "low-power"
							}), c = n(s, o), performance.mark("guobao-intro-scene"), S = requestAnimationFrame(E);
						} catch (e) {
							t(e);
						}
					});
				});
			}).catch(t), document.fonts.load("60px Guobao", "义体过保析断接校核码失格").catch(() => {});
			let h, v = !1, C = 0, w = 0, T = -1;
			function E(e) {
				try {
					v && (h ??= e);
					let t = h === void 0 ? 0 : (e - h) / 1e3, r = Math.floor(t * 30);
					if (v && r === T) {
						S = requestAnimationFrame(E);
						return;
					}
					T = r;
					let a = i.clientWidth, o = i.clientHeight;
					if (a !== C || o !== w) {
						let e = matchMedia("(pointer:coarse)").matches ? 691200 : 921600;
						s.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(e / (a * o)))), s.setSize(a, o, !1), C = a, w = o;
					}
					c.render(t, a, o), v || y(), b(t), v = !0, t >= 7 ? n() : S = requestAnimationFrame(E);
				} catch {
					n();
				}
			}
		});
	} catch {} finally {
		x = !0, clearTimeout(d), clearTimeout(f), u.abort(), cancelAnimationFrame(S), _ && (g.onplaying = g.onwaiting = g.ontimeupdate = g.onended = g.onerror = null, g.pause(), g.removeAttribute("src"), g.load(), p && URL.revokeObjectURL(p)), c?.dispose(), l ? l.dispose() : m?.then((e) => e.forEach((e) => e?.close())), s?.dispose(), s?.forceContextLoss(), i.close(), i.remove(), performance.mark("guobao-intro-closed");
	}
}
// src/setup.ts
var U = [!0, !0], W = (e) => "guobao_three_lineup_" + e;
function G(e) {
	try {
		return JSON.parse(localStorage.getItem(e) || "null");
	} catch {
		return null;
	}
}
function K() {
	let e = document.querySelector("#motion"), t = "guobao_three_display";
	e.checked = G(t)?.reducedMotion === !0, e.addEventListener("change", () => {
		try {
			localStorage.setItem(t, JSON.stringify({
				background: "alley",
				...G(t),
				reducedMotion: e.checked
			}));
		} catch {}
	});
}
function q(e) {
	let t = {
		fighter: e ? "baici" : "linjin",
		cards: window.GuobaoCampaign.starter.slice(),
		deck: "starter",
		setupInitialized: !0,
		setupCustom: !1,
		setupDrafts: {},
		namedDecks: [
			,
			,
			,
			,
			,
			,
		].fill(null),
		activeDeck: null,
		soloOpponent: "baici"
	}, n = G(W(e)), r = (e) => Array.isArray(e) && e.length <= 15 && e.every((e) => typeof e == "string" && Object.hasOwn(window.GuobaoEngine.cards, e));
	if (!n || !window.FlowData.fighters.some((e) => e.id === n.fighter) || !r(n.cards)) return t;
	let i = {};
	for (let [e, t] of Object.entries(n.setupDrafts || {})) ["starter", "custom"].includes(e) && r(t) && (i[e] = t);
	let a = t.namedDecks.map((e, t) => {
		let i = n.namedDecks?.[t];
		return i && typeof i.name == "string" && r(i.cards) ? {
			name: i.name.slice(0, 24),
			cards: i.cards
		} : null;
	}), o = Number.isInteger(n.activeDeck) && a[n.activeDeck] ? n.activeDeck : null, s = window.FlowData.fighters.some((e) => e.id === n.soloOpponent) ? n.soloOpponent : t.soloOpponent;
	return {
		...t,
		fighter: n.fighter,
		cards: n.cards,
		setupCustom: n.setupCustom === !0,
		setupDrafts: i,
		namedDecks: a,
		activeDeck: o,
		soloOpponent: s
	};
}
function J(e) {
	let t = q(e);
	return {
		fighter: t.fighter,
		cards: window.GuobaoEngine.validateDeck(t.cards).valid ? t.cards : window.GuobaoCampaign.starter.slice()
	};
}
async function Y() {
	let e = await fetch("/api/rooms", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: "{}"
	}), t = await e.json();
	if (!e.ok) throw Error(t.error || "创建客厅失败");
	sessionStorage.setItem("guobao_three_host_" + t.roomId, JSON.stringify(t)), location.assign("three-lab/index.html?room=" + encodeURIComponent(t.roomId) + "&role=host");
}
function X(e, t, n = 0, r = Promise.resolve(), i = !1, a = "", o) {
	let s = document.querySelector("#setup"), c = document.createElement("iframe");
	c.title = t ? (n ? "右席" : "左席") + "赛前装配" : "后巷首页与赛前装配";
	let l = history.state?.threeSetup, u = new URLSearchParams(location.search), d = u.get("edit"), f = l?.route || u.get("menu"), p = t || d ? "setup" : [
		"setup",
		"challenge",
		"collection",
		"practice"
	].includes(f) ? f : "home", m = t ? "room" : (d || l?.mode) === "shared" ? "pvp" : "ai", h = G("guobao_three_display") || {
		background: "alley",
		reducedMotion: !1
	}, g = {
		showLogs: I,
		replayIntro: t ? void 0 : () => H("play", () => {}, () => {}),
		warmLineup(e, t, n) {
			S(e.slice(), t, n);
		},
		enterRoom: o && document.documentElement.hasAttribute("data-hosted") ? (e) => {
			e.origin === location.origin && e.pathname === "/three-lab/index.html" && e.searchParams.has("room") && (s.close(), c.remove(), o(e));
		} : void 0,
		ready() {
			_.remove(), performance.mark("guobao-menu-ready");
		},
		storyHero: p === "challenge" ? u.get("hero") : null,
		mode: m,
		playerSeat: n,
		online: i,
		roomNumber: a,
		ranked: !1,
		reviewHand: U,
		rewardCard: u.get("card"),
		canContinue: !!R(),
		continueGame: () => location.assign("three-lab/index.html?continue=1"),
		side: +(m === "pvp" && l?.side === 1),
		load: q,
		display: h,
		createRoom: Y,
		resume: p === "setup" && !t ? l?.encounter : null,
		remember(e, n, r, i) {
			t || history.replaceState({
				...history.state,
				threeSetup: {
					route: e,
					mode: n === "pvp" ? "shared" : "solo",
					side: r,
					encounter: i
				}
			}, "");
		},
		save(e, t, n) {
			try {
				return localStorage.setItem(W(e), JSON.stringify(t)), (h.background !== n.background || h.reducedMotion !== n.reducedMotion) && (localStorage.setItem("guobao_three_display", JSON.stringify(n)), Object.assign(h, n), window.GuobaoGlitch?.refresh()), !0;
			} catch {
				return !1;
			}
		},
		leave() {
			location.assign("three-lab/index.html?menu=home");
		},
		practice(e, t, n) {
			let r = window.GuobaoEngine.training.find((t) => t.id === e);
			if (!r) return;
			let i = new URLSearchParams({ scenario: e });
			r.kind === "map" && t && i.set("slot", t), n && i.set("fighter", n), location.assign("three-lab/index.html?" + i);
		},
		finish(n, r, i, a) {
			let o = r.map((e) => ({
				fighter: e.fighter,
				cards: [...e.cards]
			}));
			document.querySelector("#motion").checked = i.reducedMotion, document.querySelector("#background").value = i.background === "abstract" ? "industrial" : "alley", t ? t(o[0], g.ranked) : e(a && !a.solo ? "challenge" : n === "pvp" ? "shared" : "solo", o, a), s.close(), c.remove(), t || history.replaceState({
				...history.state,
				threeSetup: null
			}, "");
		}
	};
	Object.assign(c, { threeSetup: g }), c.src = (s.dataset.menuPage || "index.html") + "?ui=three#" + p;
	let _ = document.createElement("div");
	_.className = "loading-curtain", _.innerHTML = "<div class=\"loading-readout\"><progress aria-label=\"页面载入进度\"></progress></div>", c.addEventListener("load", () => {
		delete document.documentElement.dataset.introReduced, _.remove(), p === "home" && u.get("ladder") === "1" && c.contentDocument?.querySelector("[data-record-book]")?.click();
	}, { once: !0 }), s.replaceChildren(c, _), s.oncancel = (e) => e.preventDefault(), r.then(() => s.showModal());
}
// src/opening.ts
function Z(e, t) {
	let n = e.querySelector(".initiative"), r = t.initiative;
	if (!r || t.phase !== "swap") {
		n?.remove();
		return;
	}
	if (n?.dataset.match === t.id) return;
	n?.remove();
	let i = document.createElement("div");
	i.className = "initiative", i.dataset.match = t.id, i.dataset.first = String(r.first), i.setAttribute("role", "status");
	let a = document.createElement("span");
	a.textContent = r.rotated ? "再战轮换" : "首局抽签";
	let o = document.createElement("i");
	o.setAttribute("aria-hidden", "true");
	let s = document.createElement("strong"), c = r.first ? "右席" : "左席";
	s.textContent = t.seat === 0 || t.seat === 1 ? (t.seat === r.first ? "你先手" : "对手先手") + " · " + c : c + "先手", i.append(a, o, s), e.prepend(i);
	let l = document.querySelector("#motion")?.checked || matchMedia("(prefers-reduced-motion:reduce)").matches;
	r.rotated || l || t.revision !== 0 || t.paused || (i.classList.add("drawing"), window.GuobaoSound.play("tick"), o.addEventListener("animationend", () => {
		i.isConnected && e.matches("[open]") && window.GuobaoSound.play("up");
	}, { once: !0 }));
}
function Q(e, t, n) {
	let r = document.createElement("fieldset");
	r.className = "opening-cards";
	let i = document.createElement("legend");
	i.textContent = "你的起手牌", e.initiative && !e.players && (i.textContent += e.initiative.first === e.seat ? " · 先手" : " · 后手"), r.append(i);
	let a = document.createElement("p");
	a.textContent = "点击卡牌标记替换，可多选；不选则保留全部起手。", r.append(a);
	let o = document.createElement("div");
	o.className = "opening-hand", r.append(o);
	let s = /* @__PURE__ */ new Set();
	(e.hand || []).forEach((t, r) => {
		let i = window.GuobaoEngine.cards[t], a = document.createElement("button");
		a.type = "button", a.className = "opening-card", a.dataset.openingIndex = String(r), a.setAttribute("aria-label", i.name + "，点击选择替换"), a.setAttribute("aria-pressed", "false");
		let l = document.createElement("img");
		l.alt = i.name;
		let u = window.CardCopy.setupArt(i, e.online);
		if (n?.[t]) {
			l.src = n[t].src;
			let e = new Image();
			e.fetchPriority = "high", e.src = u, e.decode().then(() => {
				l.src = u;
			}).catch(() => {});
		} else l.fetchPriority = "high", l.src = u;
		let d = document.createElement("strong");
		d.textContent = i.name;
		let f = document.createElement("span");
		f.className = "opening-mark", f.textContent = "保留", a.append(l, d, f), o.append(a), a.onclick = () => {
			s.has(r) ? s.delete(r) : s.add(r), a.setAttribute("aria-pressed", String(s.has(r))), f.textContent = s.has(r) ? "将被替换" : "保留", c.disabled = !s.size, c.textContent = s.size ? "开牌替换 · " + s.size + " 张" : "选择要替换的牌";
		};
	});
	let c = document.createElement("button");
	return c.type = "button", c.className = "opening-swap", c.textContent = "选择要替换的牌", c.disabled = !0, c.onclick = () => {
		r.querySelectorAll("button").forEach((e) => e.disabled = !0), t({
			type: "swap",
			indices: [...s]
		});
	}, r.append(c), r;
}
export { s as C, t as S, b as _, U as a, i as b, z as c, I as d, d as f, m as g, f as h, J as i, R as l, u as m, Z as n, X as o, _ as p, K as r, H as s, Q as t, B as u, o as v, e as w, r as x, a as y };
