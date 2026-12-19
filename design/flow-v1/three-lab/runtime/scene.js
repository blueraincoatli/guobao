import { a as e, c as t, d as n, f as r, g as i, n as a, o, t as s } from "./opening-DIUVW6Nc.js";
// src/room.ts
var c = (e) => document.getElementById(e), l = class {
	view;
	publicView;
	client;
	pending = !1;
	configuring = null;
	panel = c("room-panel");
	button = c("room-action");
	info = c("room-info");
	assets = r().assets;
	previews;
	number = "";
	render;
	attach(e) {
		this.render = e, this.view && this.view.phase !== "lobby" && e(this.view);
	}
	constructor(e) {
		let t = e.get("room"), n = e.get("role") || "player", i = n === "host" ? JSON.parse(sessionStorage.getItem("guobao_three_host_" + t) || "null") : null, a = document.documentElement.hasAttribute("data-hosted");
		if (a) {
			this.number = /^([1-9]\d{5})-[a-f0-9]{32}$/.exec(t)?.[1] || "", c("room-heading").textContent = this.number ? "房间号 " + this.number : "在线双人对战", r().previews.then((e) => this.previews = e);
			let e = c("copy-invite");
			e.textContent = "复制邀请链接", e.onclick = async () => {
				try {
					await navigator.clipboard.writeText(location.href), this.info.textContent = "已复制邀请链接";
				} catch {
					this.info.textContent = "请把房间号告诉对手";
				}
			};
		}
		i && this.invite(t, i.joinCode), this.panel.oncancel = (e) => e.preventDefault(), this.show(a ? "正在入席…" : "正在连接客厅"), this.client = window.GuobaoRoom.connect({
			roomId: t,
			role: n,
			token: i?.hostToken,
			code: e.get("code") || ""
		}), this.client.onstate(({ view: e, motion: t }) => {
			if (this.view && e.id === this.view.id && e.revision === this.view.revision || (this.pending = !1), this.view = e, this.configuring && (e.phase !== "lobby" || e.players?.[e.seat]?.configured)) {
				this.configuring = null;
				let e = c("setup");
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
			this.pending = !1, this.configuring === "submitting" ? (this.configuring = null, this.show(e, "重新装配", () => this.update())) : (this.view && this.view.phase !== "lobby" && this.render?.(this.view), this.update(), this.info.textContent = e, this.view?.online && this.view.phase === "ended" ? c("rematch-status").textContent = e : this.panel.open || (c("status").textContent = e));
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
		let r = c("room-invite");
		r.value = n.href;
		let i = qrcode(0, "M");
		i.addData(n.href), i.make(), c("invite-qr").innerHTML = i.createSvgTag({
			cellSize: 4,
			margin: 16,
			scalable: !0
		}), c("copy-invite").onclick = async () => {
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
		let t = c("ending-again"), n = c("rematch-status"), r = e.rematch;
		if (t.hidden = !r, n.hidden = !r, !r) return;
		let i = r[e.seat], a = r[1 - e.seat], o = e.ranked && !e.ladder;
		t.disabled = !!o || !!e.paused && !i, t.textContent = i ? "取消等待" : a ? "接受再战" : "再来一局", n.textContent = e.paused ? "对手已离线，等待重连" : o ? "积分结算后可再战" : i ? "已邀请对手，等待回应" : a ? "对手想再来一局" : "沿用双方角色和牌组，重新发牌";
	}
	show(e, t, n) {
		this.info.textContent = e, this.button.hidden = !t, this.button.textContent = t || "", this.button.onclick = n || null, this.panel.open || this.panel.showModal();
	}
	update() {
		let t = this.view;
		if (t) {
			if (this.panel.querySelector("fieldset")?.remove(), c("invite-field").hidden = t.phase !== "lobby" || this.player, c("copy-invite").hidden = t.phase !== "lobby" || this.player && !t.online, t.phase === "lobby") {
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
				e && this.button.before(s(t, (e) => {
					this.send(e) && this.update();
				}, this.previews)), this.show((t.online ? (t.ranked ? "天梯排位" : "友谊赛 · 不计排名") + " · " : "") + "双方确认出阵后开始行动", e ? "确认出阵" : void 0, () => {
					this.send({ type: "ready" }), this.update();
				});
			} else this.panel.close();
		}
	}
};
// src/entry.ts
async function u() {
	a();
	let n = new URLSearchParams(location.search), r = {
		teams: [],
		resume: null
	};
	if (!n.has("room") && n.has("continue") && (r.resume = t())) {
		let { mode: e, teams: t, encounter: n } = r.resume;
		Object.assign(r, {
			mode: e,
			teams: t,
			encounter: n
		});
	}
	if (!r.mode && !n.has("room") && !n.has("scenario") && !n.has("bay")) {
		let t = n.get("intro"), a = ![
			"edit",
			"menu",
			"ladder",
			"continue"
		].some((e) => n.has(e)), s = a && (t === "auto" || t === "play" || t === "1");
		if (s) {
			let e = new URL(location.href);
			e.searchParams.delete("intro"), history.replaceState({
				...history.state,
				threeSetup: null
			}, "", e);
		}
		let c = performance.getEntriesByType("navigation")[0]?.type, l = s || a && c !== "reload" && c !== "back_forward" && !history.state?.threeSetup?.route, u = !1, d = !1, f = !1, p = () => {
			u || (u = !0, import("./main-W1WLke4p.js").catch(() => {}));
		}, m = () => {
			if (d) return;
			d = !0, p();
			let e = () => {
				f || document.hidden || import("./main-W1WLke4p.js").then((e) => {
					if (!f) return e.preloadGraphics();
				}).catch(() => {});
			};
			window.requestIdleCallback ? window.requestIdleCallback(e, { timeout: 1200 }) : window.setTimeout(e, 150);
		}, h = l ? o(t === "1" ? "webgl" : t === "play" ? "play" : "auto", p, m) : Promise.resolve();
		i(), h.then(m), await new Promise((t) => e((e, n, i) => {
			Object.assign(r, {
				mode: e,
				teams: n,
				encounter: i
			}), t();
		}, void 0, 0, h, !1, "", (e) => {
			history.pushState(null, "", e), window.addEventListener("popstate", () => location.reload(), { once: !0 }), t();
		})), f = !0;
	}
	let s = new URLSearchParams(location.search);
	if (s.has("room")) {
		let e = r.room = new l(s);
		window.addEventListener("pagehide", () => e.client.close(), { once: !0 }), window.ThreeLab = {
			getView: () => e.view,
			getPublicView: () => e.publicView,
			ready: !1
		};
	}
	await (await import("./main-W1WLke4p.js")).init(r);
}
u().catch((e) => {
	for (let e of document.querySelectorAll("dialog[open]")) e.close();
	n();
	let t = document.getElementById("reload-game");
	t.hidden = !1, t.onclick = () => location.reload(), document.getElementById("fallback-message").textContent = e.message || "此设备暂不能创建 WebGL2 画面。", document.getElementById("fallback").hidden = !1;
});
