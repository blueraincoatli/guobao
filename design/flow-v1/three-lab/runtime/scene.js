import { i as e, l as t, m as n, o as r, t as i, u as a } from "./opening-DlsYRXws.js";
// src/room.ts
var o = (e) => document.getElementById(e), s = class {
	view;
	publicView;
	client;
	pending = !1;
	configuring = null;
	panel = o("room-panel");
	button = o("room-action");
	info = o("room-info");
	assets = a().assets;
	previews;
	number = "";
	render;
	attach(e) {
		this.render = e, this.view && this.view.phase !== "lobby" && e(this.view);
	}
	constructor(e) {
		let t = e.get("room"), n = e.get("role") || "player", r = n === "host" ? JSON.parse(sessionStorage.getItem("guobao_three_host_" + t) || "null") : null, i = document.documentElement.hasAttribute("data-hosted");
		if (i) {
			this.number = /^([1-9]\d{5})-[a-f0-9]{32}$/.exec(t)?.[1] || "", o("room-heading").textContent = this.number ? "房间号 " + this.number : "在线双人对战", a().previews.then((e) => this.previews = e);
			let e = o("copy-invite");
			e.textContent = "复制邀请链接", e.onclick = async () => {
				try {
					await navigator.clipboard.writeText(location.href), this.info.textContent = "已复制邀请链接";
				} catch {
					this.info.textContent = "请把房间号告诉对手";
				}
			};
		}
		r && this.invite(t, r.joinCode), this.panel.oncancel = (e) => e.preventDefault(), this.show(i ? "正在入席…" : "正在连接客厅"), this.client = window.GuobaoRoom.connect({
			roomId: t,
			role: n,
			token: r?.hostToken,
			code: e.get("code") || ""
		}), this.client.onstate(({ view: e, motion: t }) => {
			if (this.view && e.id === this.view.id && e.revision === this.view.revision || (this.pending = !1), this.view = e, this.configuring && (e.phase !== "lobby" || e.players?.[e.seat]?.configured)) {
				this.configuring = null;
				let e = o("setup");
				e.open && (e.close(), e.replaceChildren());
			}
			let { hand: n, ...r } = e;
			this.publicView = {
				...r,
				seat: -1
			}, e.phase !== "lobby" && (this.render ? this.render(e, t) : this.assets.then((t) => {
				!this.render && this.view === e && t.request(e.hand || []);
			})), this.update();
		}), this.client.onstatus(({ status: e }) => {
			e === "reconnecting" && (this.pending = !1, this.configuring === "submitting" && (this.configuring = null), this.show("连接中断，正在恢复本席"));
		}), this.client.onerror(({ message: e }) => {
			this.pending = !1, this.configuring === "submitting" ? (this.configuring = null, this.show(e, "重新装配", () => this.update())) : (this.view && this.view.phase !== "lobby" && this.render?.(this.view), this.update(), this.info.textContent = e, this.view?.online && this.view.phase === "ended" ? o("rematch-status").textContent = e : this.panel.open || (o("status").textContent = e));
		});
	}
	async invite(e, t) {
		let n = new URL(location.href);
		try {
			let e = await (await fetch("/api/network")).json();
			if (e.publicUrl) {
				let t = new URL(e.publicUrl);
				n.protocol = t.protocol, n.host = t.host;
			} else ["localhost", "127.0.0.1"].includes(n.hostname) && e.addresses?.length && (n.hostname = e.addresses.find((e) => e.startsWith("192.168.")) || e.addresses[0]);
		} catch {}
		n.search = new URLSearchParams({
			room: e,
			role: "player",
			code: t
		}).toString(), n.hash = "";
		let r = o("room-invite");
		r.value = n.href;
		let i = qrcode(0, "M");
		i.addData(n.href), i.make(), o("invite-qr").innerHTML = i.createSvgTag({
			cellSize: 4,
			margin: 16,
			scalable: !0
		}), o("copy-invite").onclick = async () => {
			try {
				await navigator.clipboard.writeText(n.href), this.info.textContent = "邀请地址已复制";
			} catch {
				r.focus(), r.select(), this.info.textContent = document.execCommand("copy") ? "邀请地址已复制" : "已选中邀请地址，可长按复制";
			}
		};
	}
	get player() {
		return this.view?.seat === 0 || this.view?.seat === 1;
	}
	get connected() {
		return this.client.status === "connected" && !this.view?.paused && !this.pending;
	}
	send(e) {
		let t = this.view;
		return !t || !this.player || !this.connected ? !1 : (this.pending = this.client.send({
			type: "action",
			action: e,
			revision: t.revision,
			matchId: t.id,
			actionId: Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint32Array(4))).join("-")
		}), this.pending);
	}
	restart() {
		let e = this.view;
		!this.player && e?.canStart && this.client.send({ type: "start" }), this.player && e?.online && e.phase === "ended" && e.rematch && this.client.send({
			type: "rematch",
			matchId: e.id,
			ready: !e.rematch[e.seat]
		});
	}
	updateRematch(e) {
		let t = o("ending-again"), n = o("rematch-status"), r = e.rematch;
		if (t.hidden = !r, n.hidden = !r, !r) return;
		let i = r[e.seat], a = r[1 - e.seat], s = e.ranked && !e.ladder;
		t.disabled = !!s || !!e.paused && !i, t.textContent = i ? "取消等待" : a ? "接受再战" : "再来一局", n.textContent = e.paused ? "对手已离线，等待重连" : s ? "积分结算后可再战" : i ? "已邀请对手，等待回应" : a ? "对手想再来一局" : "沿用双方角色和牌组，重新发牌";
	}
	show(e, t, n) {
		this.info.textContent = e, this.button.hidden = !t, this.button.textContent = t || "", this.button.onclick = n || null, this.panel.open || this.panel.showModal();
	}
	update() {
		let t = this.view;
		if (t) {
			if (this.panel.querySelector("fieldset")?.remove(), o("invite-field").hidden = t.phase !== "lobby" || this.player, o("copy-invite").hidden = t.phase !== "lobby" || this.player && !t.online, t.phase === "lobby") {
				let n = t.players || [], r = n.map((e, t) => (t ? "右席" : "左席") + (e.connected ? " " + e.name + " " : "") + (e.connected ? e.configured ? "已就绪" : "配置中" : "待加入")).join(" · ");
				this.player ? !n[t.seat]?.configured && !this.configuring ? (this.configuring = "editing", this.show(r), e(() => {}, (e, t) => {
					this.configuring = "submitting", this.show("正在提交出阵配置"), this.client.send({
						type: "configure",
						fighter: e.fighter,
						cards: e.cards,
						name: window.GuobaoProfile.playerName(0),
						ranked: t
					});
				}, t.seat, Promise.resolve(), !!t.online, this.number)) : this.configuring || this.show(r + (t.online ? " · 双方装配就绪后自动开赛" : " · 等待投影端开局")) : this.show(r, t.canStart ? "开始对局" : void 0, () => this.restart());
			} else if (t.paused && t.phase !== "ended") this.show("有设备暂时离线，重连后继续对局");
			else if (t.phase === "swap") {
				let e = this.player && !t.swapDone?.[t.seat] && !this.pending;
				e && this.button.before(i(t, (e) => {
					this.send(e) && this.update();
				}, this.previews)), this.show((t.online ? (t.ranked ? "天梯排位" : "友谊赛 · 不计排名") + " · " : "") + "双方确认出阵后开始行动", e ? "确认出阵" : void 0, () => {
					this.send({ type: "ready" }), this.update();
				});
			} else this.panel.close();
		}
	}
};
// src/boot-cover.ts
async function c(e, t) {
	let n = document.documentElement.hasAttribute("data-hosted") && matchMedia("(pointer:coarse)").matches && (e === "machining.webp" || e === "foundry-radiance.webp") ? "compact/" + e : "three-lab/assets/boot/" + e, r = await fetch(n, { signal: t });
	if (!r.ok) throw Error("无法读取开场材质");
	return createImageBitmap(await r.blob(), {
		colorSpaceConversion: "none",
		premultiplyAlpha: "none",
		imageOrientation: e.endsWith(".jpg") ? "flipY" : "none"
	});
}
async function l(e, t, n) {
	delete document.documentElement.dataset.introPending;
	let r = matchMedia("(prefers-reduced-motion: reduce)");
	if (r.matches) return;
	try {
		if (JSON.parse(localStorage.getItem("guobao_three_display") || "{}")?.reducedMotion) return;
	} catch {}
	let i = document.createElement("dialog");
	i.className = "boot-cover", i.setAttribute("aria-label", "义体过保 · 开场"), i.innerHTML = "<canvas aria-hidden=\"true\"></canvas><div class=\"boot-loading\" role=\"status\">义体过保</div><button type=\"button\" autofocus>跳过开场</button>", document.body.append(i), i.showModal(), i.addEventListener("keydown", () => i.classList.add("keyboard"), { once: !0 });
	let a = i.querySelector("canvas"), o = i.querySelector(".boot-loading"), s, l, u, d = new AbortController(), f = 0, p = 0, m = "", h, g = window, _ = g.guobaoIntroClip || document.createElement("video");
	delete g.guobaoIntroClip;
	let v = !e && document.documentElement.hasAttribute("data-hosted") && !!_.canPlayType("video/mp4; codecs=\"avc1.42E01E\""), y = !1;
	function b() {
		o.hidden || (o.hidden = !0, performance.mark("guobao-intro-playing"), t());
	}
	function x(e) {
		!y && e >= 3.5 && (y = !0, n());
	}
	let S = !1, C = 0;
	try {
		await new Promise((e, t) => {
			let n = () => e();
			if (i.querySelector("button").onclick = n, i.oncancel = (e) => {
				e.preventDefault(), n();
			}, a.addEventListener("webglcontextlost", n, { once: !0 }), r.addEventListener("change", n, { once: !0 }), i.addEventListener("close", () => r.removeEventListener("change", n), { once: !0 }), v) {
				let e = matchMedia("(orientation:portrait)").matches ? "portrait" : "landscape";
				_.muted = !0, _.playsInline = !0, _.disablePictureInPicture = !0, _.setAttribute("aria-hidden", "true"), _.preload = "auto", a.replaceWith(_), _.src ||= "compact/intro-" + e + ".mp4";
				let t = (e) => {
					clearTimeout(f), f = window.setTimeout(n, e);
				}, r = () => {
					S || o.hidden || (clearTimeout(p), clearTimeout(f), d.abort(), b());
				}, i = !1;
				async function s() {
					if (!(S || o.hidden || i)) {
						i = !0;
						try {
							let t = await fetch("compact/intro-lite-" + e + ".mp4", { signal: d.signal });
							if (!t.ok) return;
							let n = await t.blob();
							if (S || o.hidden || _.currentTime > 0) return;
							m = URL.createObjectURL(n), _.src = m, l();
						} catch {}
					}
				}
				function c() {
					m || o.hidden ? n() : s();
				}
				function l() {
					let e = _.src;
					_.requestVideoFrameCallback?.(r), _.play().catch((t) => {
						if (S || e !== _.src) return;
						if (t.name !== "NotAllowedError") {
							c();
							return;
						}
						let n = document.createElement("button");
						n.type = "button", n.textContent = "点击播放开场", n.onclick = () => {
							n.disabled = !0, _.play().catch(c);
						}, o.replaceChildren(n);
					});
				}
				_.onplaying = () => {
					o.hidden && clearTimeout(f);
				}, _.onwaiting = () => {
					o.hidden && t(3500);
				}, _.ontimeupdate = () => {
					_.currentTime > 0 && _.videoWidth && r(), x(_.currentTime);
				}, _.onended = n, _.onerror = c;
				let u = () => {
					document.hidden || S || (document.removeEventListener("visibilitychange", u), t(5500), p = window.setTimeout(s, 2500), l());
				};
				document.addEventListener("visibilitychange", u, { signal: d.signal }), u();
				return;
			}
			f = window.setTimeout(n, 3500), h = Promise.all([
				"foundry-radiance.webp",
				"enclosure.webp",
				"machining.webp",
				"service-bay.jpg"
			].map((e) => c(e, d.signal).catch(() => null))), Promise.all([import("./boot-terminal-DaIW8IL7.js"), h]).then(([{ WebGLRenderer: e, bootTerminal: n, loadBootLook: r }, i]) => {
				if (S) return;
				performance.mark("guobao-intro-assets");
				let o = r(i);
				clearTimeout(f), u = o, C = requestAnimationFrame(() => {
					C = requestAnimationFrame(() => {
						try {
							s = new e({
								canvas: a,
								antialias: !1,
								alpha: !1,
								powerPreference: "low-power"
							}), l = n(s, o), performance.mark("guobao-intro-scene"), C = requestAnimationFrame(D);
						} catch (e) {
							t(e);
						}
					});
				});
			}).catch(t), document.fonts.load("60px Guobao", "义体过保析断接校核码失格").catch(() => {});
			let g, y = !1, w = 0, T = 0, E = -1;
			function D(e) {
				try {
					y && (g ??= e);
					let t = g === void 0 ? 0 : (e - g) / 1e3, r = Math.floor(t * 30);
					if (y && r === E) {
						C = requestAnimationFrame(D);
						return;
					}
					E = r;
					let a = i.clientWidth, o = i.clientHeight;
					if (a !== w || o !== T) {
						let e = matchMedia("(pointer:coarse)").matches ? 691200 : 921600;
						s.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(e / (a * o)))), s.setSize(a, o, !1), w = a, T = o;
					}
					l.render(t, a, o), y || b(), x(t), y = !0, t >= 7 ? n() : C = requestAnimationFrame(D);
				} catch {
					n();
				}
			}
		});
	} catch {} finally {
		S = !0, clearTimeout(f), clearTimeout(p), d.abort(), cancelAnimationFrame(C), v && (_.onplaying = _.onwaiting = _.ontimeupdate = _.onended = _.onerror = null, _.pause(), _.removeAttribute("src"), _.load(), m && URL.revokeObjectURL(m)), l?.dispose(), u ? u.dispose() : h?.then((e) => e.forEach((e) => e?.close())), s?.dispose(), s?.forceContextLoss(), i.close(), i.remove(), performance.mark("guobao-intro-closed");
	}
}
// src/entry.ts
async function u() {
	let t = new URLSearchParams(location.search), i = {
		teams: [],
		resume: null
	};
	if (!t.has("room") && t.has("continue") && (i.resume = r())) {
		let { mode: e, teams: t, encounter: n } = i.resume;
		Object.assign(i, {
			mode: e,
			teams: t,
			encounter: n
		});
	}
	if (!i.mode && !t.has("room") && !t.has("scenario") && !t.has("bay")) {
		let r = t.get("intro") === "1", a = performance.getEntriesByType("navigation")[0]?.type, o = r || a !== "reload" && a !== "back_forward" && ![
			"edit",
			"menu",
			"ladder",
			"continue"
		].some((e) => t.has(e)) && !history.state?.threeSetup?.route, s = !1, c = !1, u = !1, d = () => {
			s || (s = !0, import("./main-XcawDtGC.js").catch(() => {}));
		}, f = () => {
			if (c) return;
			c = !0, d();
			let e = () => {
				u || document.hidden || import("./main-XcawDtGC.js").then((e) => {
					if (!u) return e.preloadGraphics();
				}).catch(() => {});
			};
			window.requestIdleCallback ? window.requestIdleCallback(e, { timeout: 1200 }) : window.setTimeout(e, 150);
		}, p = o ? l(r, d, f) : Promise.resolve();
		n(), p.then(f), await new Promise((t) => e((e, n, r) => {
			Object.assign(i, {
				mode: e,
				teams: n,
				encounter: r
			}), t();
		}, void 0, 0, p, !1, "", (e) => {
			history.pushState(null, "", e), window.addEventListener("popstate", () => location.reload(), { once: !0 }), t();
		})), u = !0;
	}
	let a = new URLSearchParams(location.search);
	if (a.has("room")) {
		let e = i.room = new s(a);
		window.addEventListener("pagehide", () => e.client.close(), { once: !0 }), window.ThreeLab = {
			getView: () => e.view,
			getPublicView: () => e.publicView,
			ready: !1
		};
	}
	await (await import("./main-XcawDtGC.js")).init(i);
}
u().catch((e) => {
	for (let e of document.querySelectorAll("dialog[open]")) e.close();
	t();
	let n = document.getElementById("reload-game");
	n.hidden = !1, n.onclick = () => location.reload(), document.getElementById("fallback-message").textContent = e.message || "此设备暂不能创建 WebGL2 画面。", document.getElementById("fallback").hidden = !1;
});
