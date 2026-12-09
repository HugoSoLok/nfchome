import { filterSpots } from "./search";
import { parseRoute, spotHash, spotUrl, type Route } from "./router";
import type { AuthService, SpotStore } from "./services";
import { LIMITS, normalizeSpotInput, validateSpotInput, type Spot, type SpotInput } from "./spot";

export interface AppOptions {
  origin: string;
  basePath: string;
  navigate: (hash: string) => void;
  getHash: () => string;
}

type Child = Node | string;

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> | null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

export function createApp(
  root: HTMLElement,
  auth: AuthService,
  store: SpotStore,
  opts: AppOptions,
): { start(): void } {
  type Session = "loading" | "signedOut" | "signedIn";
  type Access = "pending" | "granted" | "denied" | "error";

  let session: Session = "loading";
  let access: Access = "pending";
  let signInError: string | null = null;
  let signingIn = false;
  let spots: Spot[] = [];
  let query = "";
  let unsubscribe: (() => void) | null = null;
  let updateList: (() => void) | null = null;
  let token = 0;

  function handleStoreError(code: string): void {
    access = code === "permission-denied" ? "denied" : "error";
    spots = [];
    render();
  }

  function startSession(): void {
    unsubscribe = store.subscribe(
      (data) => {
        spots = [...data].sort((a, b) => a.name.localeCompare(b.name));
        if (access !== "granted") {
          access = "granted";
          // Avoid re-rendering other routes (e.g. a form being edited).
          if (parseRoute(opts.getHash()).name === "home") render();
        } else updateList?.();
      },
      handleStoreError,
    );
  }

  function endSession(): void {
    unsubscribe?.();
    unsubscribe = null;
    spots = [];
    query = "";
    access = "pending";
    updateList = null;
  }

  function onAuth(user: { uid: string } | null): void {
    endSession();
    if (user) {
      session = "signedIn";
      startSession();
    } else {
      session = "signedOut";
    }
    render();
  }

  function shell(...body: Child[]): HTMLElement {
    const header = h(
      "header",
      { class: "bar" },
      h("a", { href: "#/", class: "brand" }, "Household storage"),
    );
    if (session === "signedIn") {
      const out = h("button", { type: "button", class: "link" }, "Sign out");
      out.addEventListener("click", () => void auth.signOut());
      header.append(out);
    }
    return h("div", { class: "page" }, header, h("main", null, ...body));
  }

  function mount(node: HTMLElement): void {
    root.replaceChildren(node);
  }

  function signedOutView(): HTMLElement {
    const btn = h("button", { type: "button", class: "primary" }, signingIn ? "Signing in…" : "Sign in with Google");
    if (signingIn) btn.setAttribute("disabled", "");
    btn.addEventListener("click", () => {
      signInError = null;
      signingIn = true;
      render();
      auth
        .signIn()
        .catch((e: unknown) => {
          signInError = e instanceof Error ? e.message : "Sign-in failed. Try again.";
        })
        .finally(() => {
          signingIn = false;
          render();
        });
    });
    const body: Child[] = [h("h1", null, "Sign in"), h("p", null, "Sign in with a household Google account to continue.")];
    if (signInError) body.push(h("p", { role: "alert", class: "error" }, signInError));
    body.push(btn);
    return shell(...body);
  }

  function deniedView(): HTMLElement {
    return shell(
      h("h1", null, "Access denied"),
      h("p", { role: "alert" }, "This account is not part of the household. Sign out and use a household account."),
    );
  }

  function errorView(): HTMLElement {
    return shell(
      h("h1", null, "Something went wrong"),
      h("p", { role: "alert", class: "error" }, "The inventory could not be loaded. Check your connection and reload."),
    );
  }

  function loadingView(): HTMLElement {
    return shell(h("p", null, "Loading…"));
  }

  function unavailableView(): HTMLElement {
    return shell(
      h("h1", null, "Spot unavailable"),
      h("p", null, "This storage spot does not exist or has been removed."),
      h("a", { href: "#/" }, "Back to inventory"),
    );
  }

  function homeView(): HTMLElement {
    const input = h("input", {
      id: "search",
      type: "search",
      placeholder: "Search name, location, or note",
      autocomplete: "off",
    });
    input.value = query;
    const results = h("ul", { class: "spots" });
    const status = h("p", { class: "muted", "aria-live": "polite" });
    const clear = h("button", { type: "button", class: "link" }, "Clear search");

    updateList = () => {
      const found = filterSpots(spots, query);
      results.replaceChildren(
        ...found.map((s) =>
          h(
            "li",
            null,
            h("a", { href: spotHash(s.id) }, h("strong", null, s.name), h("span", { class: "muted" }, s.location)),
          ),
        ),
      );
      if (found.length === 0) {
        status.textContent = query.trim() === "" ? "No storage spots yet." : "No spots match your search.";
      } else status.textContent = "";
      clear.hidden = query === "";
    };
    input.addEventListener("input", () => {
      query = input.value;
      updateList?.();
    });
    clear.addEventListener("click", () => {
      query = "";
      input.value = "";
      updateList?.();
      input.focus();
    });
    updateList();

    return shell(
      h("div", { class: "row" }, h("h1", null, "Storage spots"), h("a", { href: "#/new", class: "button" }, "Add spot")),
      h("label", { for: "search", class: "sr-only" }, "Search"),
      input,
      clear,
      status,
      results,
    );
  }

  function field(
    id: string,
    label: string,
    control: HTMLInputElement | HTMLTextAreaElement,
  ): { wrap: HTMLElement; setError: (msg: string | undefined) => void } {
    const err = h("p", { class: "error", id: `${id}-err` });
    control.id = id;
    const wrap = h("div", { class: "field" }, h("label", { for: id }, label), control, err);
    return {
      wrap,
      setError(msg) {
        err.textContent = msg ?? "";
        if (msg) {
          control.setAttribute("aria-invalid", "true");
          control.setAttribute("aria-describedby", err.id);
        } else {
          control.removeAttribute("aria-invalid");
          control.removeAttribute("aria-describedby");
        }
      },
    };
  }

  function formView(title: string, initial: SpotInput, onSave: (v: SpotInput) => Promise<string>, cancelHash: string): HTMLElement {
    const name = h("input", { type: "text", maxlength: String(LIMITS.name) });
    const location = h("input", { type: "text", maxlength: String(LIMITS.location) });
    const note = h("textarea", { rows: "6", maxlength: String(LIMITS.note) });
    name.value = initial.name;
    location.value = initial.location;
    note.value = initial.note;
    const fName = field("name", "Name", name);
    const fLoc = field("location", "Location", location);
    const fNote = field("note", "Contents note", note);
    const formErr = h("p", { class: "error", role: "alert" });
    const save = h("button", { type: "submit", class: "primary" }, "Save");
    const form = h("form", { novalidate: "" }, fName.wrap, fLoc.wrap, fNote.wrap, formErr, save, h("a", { href: cancelHash }, "Cancel"));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr.textContent = "";
      const input: SpotInput = { name: name.value, location: location.value, note: note.value };
      const errors = validateSpotInput(input);
      fName.setError(errors.name);
      fLoc.setError(errors.location);
      fNote.setError(errors.note);
      if (errors.name) return void name.focus();
      if (errors.location) return void location.focus();
      if (errors.note) return void note.focus();
      save.setAttribute("disabled", "");
      onSave(normalizeSpotInput(input))
        .then((id) => opts.navigate(spotHash(id)))
        .catch((err: unknown) => {
          if ((err as { code?: string })?.code === "permission-denied") return handleStoreError("permission-denied");
          formErr.textContent = "Could not save. Your changes are still here; try again.";
          save.removeAttribute("disabled");
        });
    });

    return shell(h("h1", null, title), form);
  }

  function detailView(spot: Spot): HTMLElement {
    const url = spotUrl(spot.id, opts.origin, opts.basePath);
    const link = h("input", { type: "text", readonly: "", value: url, "aria-label": "Link for NFC tag" });
    const copy = h("button", { type: "button" }, "Copy link");
    const copied = h("span", { class: "muted", "aria-live": "polite" });
    copy.addEventListener("click", () => {
      link.select();
      const write = navigator.clipboard?.writeText(url);
      (write ?? Promise.reject(new Error("unsupported")))
        .then(() => (copied.textContent = "Copied"))
        .catch(() => (copied.textContent = "Press and hold the link to copy it."));
    });
    return shell(
      h("a", { href: "#/" }, "Back to inventory"),
      h("h1", null, spot.name),
      h("p", null, h("strong", null, "Location: "), spot.location),
      h("p", { class: "note" }, spot.note === "" ? "No contents note." : spot.note),
      h("a", { href: `${spotHash(spot.id)}/edit`, class: "button" }, "Edit"),
      h("h2", null, "NFC link"),
      h("div", { class: "row" }, link, copy, copied),
    );
  }

  async function renderSpotRoute(route: Extract<Route, { name: "spot" | "edit" }>, mine: number): Promise<void> {
    mount(loadingView());
    let spot: Spot | null;
    try {
      spot = await store.get(route.id);
    } catch (e) {
      if (mine !== token) return;
      return handleStoreError((e as { code?: string })?.code ?? "unknown");
    }
    if (mine !== token) return;
    if (!spot) return mount(unavailableView());
    if (route.name === "spot") return mount(detailView(spot));
    const id = spot.id;
    mount(
      formView(
        "Edit spot",
        { name: spot.name, location: spot.location, note: spot.note },
        async (v) => {
          await store.update(id, v);
          return id;
        },
        spotHash(id),
      ),
    );
  }

  function render(): void {
    const mine = ++token;
    updateList = null;
    if (session === "loading") return mount(loadingView());
    if (session === "signedOut") return mount(signedOutView());
    if (access === "denied") return mount(deniedView());
    if (access === "error") return mount(errorView());

    const route = parseRoute(opts.getHash());
    switch (route.name) {
      case "home":
        return mount(access === "granted" ? homeView() : loadingView());
      case "new":
        return mount(formView("Add spot", { name: "", location: "", note: "" }, (v) => store.create(v), "#/"));
      case "unavailable":
        return mount(unavailableView());
      default:
        void renderSpotRoute(route, mine);
    }
  }

  return {
    start() {
      auth.onChange(onAuth);
      window.addEventListener("hashchange", render);
      render();
    },
  };
}
