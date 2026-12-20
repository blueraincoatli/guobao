import { _ as e, f as t, l as n, n as r, o as i, p as a, r as o, s, t as c } from "./opening-hQVJx1ai.js";
// src/room.ts
var l = (e) => document.getElementById(e), u = class {
	view;
	publicView;
	client;
	pending = !1;
	configuring = null;
	panel = l("room-panel");
	button = l("room-action");
	info = l("room-info");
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
			this.number = /^([1-9]\d{5})-[a-f0-9]{32}$/.exec(t)?.[1] || "", l("room-heading").textContent = this.number ? "房间号 " + this.number : "在线双人对战", a().previews.then((e) => this.previews = e);
			let e = l("copy-invite");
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
				let e = l("setup");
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
			e === "reconnecting" && (this.pending = !1, this.configuring === "submitting" && (this.configuring = null), this.view && this.view.phase === "playing" && this.render?.(this.view), this.show("连接中断，正在恢复本席"));
		}), this.client.onerror(({ message: e }) => {
			this.pending = !1, this.configuring === "submitting" ? (this.configuring = null, this.show(e, "重新装配", () => this.update())) : (this.view && this.view.phase !== "lobby" && this.render?.(this.view), this.update(), this.info.textContent = e, this.view?.online && this.view.phase === "ended" ? l("rematch-status").textContent = e : this.panel.open || (l("status").textContent = e));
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
		let r = l("room-invite");
		r.value = n.href;
		let i = qrcode(0, "M");
		i.addData(n.href), i.make(), l("invite-qr").innerHTML = i.createSvgTag({
			cellSize: 4,
			margin: 16,
			scalable: !0
		}), l("copy-invite").onclick = async () => {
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
		let t = l("ending-again"), n = l("rematch-status"), r = e.rematch;
		if (t.hidden = !r, n.hidden = !r, !r) return;
		let i = r[e.seat], a = r[1 - e.seat], o = e.ranked && !e.ladder;
		t.disabled = !!o || !!e.paused && !i, t.textContent = i ? "取消等待" : a ? "接受再战" : "再来一局", n.textContent = e.paused ? "对手已离线，等待重连" : o ? "积分结算后可再战" : i ? "已邀请对手，等待回应" : a ? "对手想再来一局" : "再战轮换先手，沿用双方角色和牌组";
	}
	show(e, t, n) {
		this.info.textContent = e, this.button.hidden = !t, this.button.textContent = t || "", this.button.onclick = n || null, this.panel.open || this.panel.showModal();
	}
	update() {
		let e = this.view;
		if (e) {
			if (r(this.panel, e), this.panel.querySelector("fieldset")?.remove(), l("invite-field").hidden = e.phase !== "lobby" || this.player, l("copy-invite").hidden = e.phase !== "lobby" || this.player && !e.online, e.phase === "lobby") {
				let t = e.players || [], n = t.map((e, t) => (t ? "右席" : "左席") + (e.connected ? " " + e.name + " " : "") + (e.connected ? e.configured ? "已就绪" : "配置中" : "待加入")).join(" · ");
				this.player ? !t[e.seat]?.configured && !this.configuring ? (this.configuring = "editing", this.show(n), i(() => {}, (e, t) => {
					this.configuring = "submitting", this.show("正在提交出阵配置"), this.client.send({
						type: "configure",
						fighter: e.fighter,
						cards: e.cards,
						name: window.GuobaoProfile.playerName(0),
						ranked: t
					});
				}, e.seat, Promise.resolve(), !!e.online, this.number)) : this.configuring || this.show(n + (e.online ? " · 双方装配就绪后自动开赛" : " · 等待投影端开局")) : this.show(n, e.canStart ? "开始对局" : void 0, () => this.restart());
			} else if (e.paused && e.phase !== "ended") this.show("有设备暂时离线，重连后继续对局");
			else if (e.phase === "swap") {
				let t = this.player && !e.swapDone?.[e.seat] && !this.pending;
				t && this.button.before(c(e, (e) => {
					this.send(e) && this.update();
				}, this.previews)), this.show((e.online ? (e.ranked ? "天梯排位" : "友谊赛 · 不计排名") + " · " : "") + "双方确认出阵后开始行动", t ? "确认出阵" : void 0, () => {
					this.send({ type: "ready" }), this.update();
				});
			} else this.panel.close();
		}
	}
};
// src/entry.ts
async function d() {
	o();
	let t = new URLSearchParams(location.search), r = {
		teams: [],
		resume: null
	};
	if (!t.has("room") && t.has("continue") && (r.resume = n())) {
		let { mode: e, teams: t, encounter: n } = r.resume;
		Object.assign(r, {
			mode: e,
			teams: t,
			encounter: n
		});
	}
	if (!r.mode && !t.has("room") && !t.has("scenario") && !t.has("bay")) {
		let n = t.get("intro"), a = ![
			"edit",
			"menu",
			"ladder",
			"continue"
		].some((e) => t.has(e)), o = a && (n === "auto" || n === "play" || n === "1");
		if (o) {
			let e = new URL(location.href);
			e.searchParams.delete("intro"), history.replaceState({
				...history.state,
				threeSetup: null
			}, "", e);
		}
		let c = performance.getEntriesByType("navigation")[0]?.type, l = o || a && c !== "reload" && c !== "back_forward" && !history.state?.threeSetup?.route, u = !1, d = !1, f = !1, p = () => {
			u || (u = !0, import("./main-CeJd7z4x.js").catch(() => {}));
		}, m = () => {
			if (d) return;
			d = !0, p();
			let e = () => {
				f || document.hidden || import("./main-CeJd7z4x.js").then((e) => {
					if (!f) return e.preloadGraphics();
				}).catch(() => {});
			};
			window.requestIdleCallback ? window.requestIdleCallback(e, { timeout: 1200 }) : window.setTimeout(e, 150);
		}, h = l ? s(n === "1" ? "webgl" : n === "play" ? "play" : "auto", p, m) : Promise.resolve();
		e(), h.then(m), await new Promise((e) => i((t, n, i) => {
			Object.assign(r, {
				mode: t,
				teams: n,
				encounter: i
			}), e();
		}, void 0, 0, h, !1, "", (t) => {
			history.pushState(null, "", t), window.addEventListener("popstate", () => location.reload(), { once: !0 }), e();
		})), f = !0;
	}
	let a = new URLSearchParams(location.search);
	if (a.has("room")) {
		let e = r.room = new u(a);
		window.addEventListener("pagehide", () => e.client.close(), { once: !0 }), window.ThreeLab = {
			getView: () => e.view,
			getPublicView: () => e.publicView,
			ready: !1
		};
	}
	await (await import("./main-CeJd7z4x.js")).init(r);
}
d().catch((e) => {
	for (let e of document.querySelectorAll("dialog[open]")) e.close();
	t();
	let n = document.getElementById("reload-game");
	n.hidden = !1, n.onclick = () => location.reload(), document.getElementById("fallback-message").textContent = e.message || "此设备暂不能创建 WebGL2 画面。", document.getElementById("fallback").hidden = !1;
});
