const pages = {
	inicio: "O que estudar agora?",
	estudos: "Meus estudos",
	faculdade: "Faculdade",
	"planejamento/agenda": "Planejamento",
	"planejamento/calendario": "Planejamento",
	"planejamento/kanban": "Planejamento",
	"planejamento/metas": "Planejamento",
	progresso: "Meu progresso",
	perfil: "Perfil",
	"configuracoes/aparencia": "Configurações",
	"configuracoes/estudo": "Configurações",
	"configuracoes/dados": "Configurações",
	"configuracoes/sobre": "Configurações",
	foco: "Modo foco",
	"404": "Página não encontrada",
} as const;
export type Page = keyof typeof pages;
const legacy: Record<string, Page> = {
	inicio: "inicio",
	"meus-estudos": "estudos",
	recomendacoes: "inicio",
	calendario: "planejamento/calendario",
	kanban: "planejamento/kanban",
	metas: "planejamento/metas",
	estatisticas: "progresso",
	aparencia: "configuracoes/aparencia",
	dados: "configuracoes/dados",
};
export interface Route {
	page: Page;
	activity: string;
}
export function currentRoute(): Route {
	const hash = location.hash.slice(1);
	const path = hash.toLowerCase();
	const nested = /^\/(foco|estudos|faculdade)\/([0-9a-f-]{36})$/.exec(path);
	if (nested)
		return {
			page: nested[1] as "foco" | "estudos" | "faculdade",
			activity: nested[2],
		};
	const key = path.replace(/^\//, "");
	const page =
		!hash || hash === "conteudo"
			? "inicio"
			: path.startsWith("/") && Object.hasOwn(pages, key) && key !== "foco"
				? (key as Page)
				: !path.startsWith("/") && Object.hasOwn(legacy, path)
					? legacy[path]
					: "404";
	return { page, activity: "" };
}
export function go(page: Page, activity = "") {
	location.hash = `/${page}${activity ? `/${activity}` : ""}`;
}

const title = document.querySelector<HTMLHeadingElement>("#page-title");
const panels = document.querySelectorAll<HTMLElement>("[data-view]");
const nav = document.querySelectorAll<HTMLAnchorElement>("[data-nav]");
const sidebar = document.getElementById("sidebar");
const toggle = document.getElementById("nav-toggle");
const more = document.getElementById("more-nav");
const shell = document.querySelector(".shell");
const desktop = matchMedia("(min-width:64em)");
let desktopOpen = true;
let mobileOpen = false;

function updateMenu() {
	const open = desktop.matches ? desktopOpen : mobileOpen;
	if (sidebar) sidebar.hidden = !open;
	shell?.classList.toggle("nav-closed", !open);
	for (const control of [toggle, more])
		control?.setAttribute("aria-expanded", String(open));
}
function toggleMenu() {
	if (desktop.matches) desktopOpen = !desktopOpen;
	else mobileOpen = !mobileOpen;
	updateMenu();
}
export const routeEvent = "study:route";
function renderRoute(focusHeading: boolean) {
	const route = currentRoute();
	const group = route.page.split("/")[0];
	document.documentElement.dataset.page = group;
	for (const panel of panels) {
		const keys = panel.dataset.view?.split(" ") ?? [];
		panel.hidden = !keys.some((key) => key === route.page || key === group);
	}
	for (const link of nav) {
		if (link.dataset.nav === route.page || link.dataset.nav === group)
			link.setAttribute("aria-current", "page");
		else link.removeAttribute("aria-current");
	}
	if (title)
		title.textContent =
			route.page === "estudos" && !route.activity
				? "Meus estudos"
				: pages[route.page];
	document.title = `${pages[route.page]} · Caderno`;
	mobileOpen = false;
	updateMenu();
	if (focusHeading && !document.querySelector("dialog[open]")) {
		window.scrollTo(0, 0);
		title?.focus({ preventScroll: true });
	}
	window.dispatchEvent(new Event(routeEvent));
}
if (toggle) toggle.hidden = false;
toggle?.addEventListener("click", toggleMenu);
more?.addEventListener("click", () => {
	toggleMenu();
	if (mobileOpen) sidebar?.querySelector("a")?.focus();
});
desktop.addEventListener("change", updateMenu);
window.addEventListener("hashchange", () => {
	if (location.hash !== "#conteudo") renderRoute(true);
});
document.querySelector("a.skip")?.addEventListener("click", (event) => {
	event.preventDefault();
	document.getElementById("conteudo")?.focus();
});
renderRoute(false);

const presentation = document.querySelector<HTMLSelectElement>("#presentation");
if (presentation) {
	const key = "study.presentation";
	try {
		const saved = localStorage.getItem(key);
		if (
			saved &&
			[...presentation.options].some((option) => option.value === saved)
		)
			presentation.value = saved;
	} catch {}
	const apply = () => {
		document.documentElement.dataset.presentation = presentation.value;
	};
	presentation.addEventListener("change", () => {
		apply();
		try {
			localStorage.setItem(key, presentation.value);
		} catch {}
	});
	apply();
}
