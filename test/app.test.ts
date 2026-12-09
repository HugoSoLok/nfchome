import { beforeEach, describe, expect, it } from "vitest";
import { click, FakeBackend, setup, submit, tick, typeInto } from "./helpers";

let backend: FakeBackend;

beforeEach(() => {
  backend = new FakeBackend();
  backend.members.add("member1");
  backend.members.add("member2");
});

async function signIn(s: ReturnType<typeof setup>) {
  await tick();
  click(s.root, "Sign in with Google");
  await tick();
  await tick();
}

describe("sign-in and sign-out", () => {
  it("keeps a usable retry after a blocked or canceled sign-in", async () => {
    const s = setup(backend);
    await tick();
    s.auth.signInError = "The sign-in window was blocked. Allow pop-ups for this site and try again.";
    click(s.root, "Sign in with Google");
    await tick();
    await tick();
    expect(s.root.querySelector("[role=alert]")?.textContent).toMatch(/blocked/);
    s.auth.signInError = null;
    click(s.root, "Sign in with Google");
    await tick();
    await tick();
    expect(s.root.textContent).toContain("Storage spots");
  });

  it("shows access denied without inventory to a signed-in nonmember", async () => {
    backend.add({ name: "Secret box", location: "Attic", note: "private" });
    const s = setup(backend, "stranger");
    await signIn(s);
    expect(s.root.textContent).toContain("Access denied");
    expect(s.root.textContent).not.toContain("Secret box");
    expect(s.root.textContent).not.toContain("Attic");
  });

  it("denies a nonmember who opens a spot link directly", async () => {
    const id = backend.add({ name: "Secret box", location: "Attic", note: "private" });
    const s = setup(backend, "stranger", `#/spots/${id}`);
    await signIn(s);
    await tick();
    expect(s.root.textContent).toContain("Access denied");
    expect(s.root.textContent).not.toContain("Secret box");
  });

  it("clears private inventory when signing out", async () => {
    backend.add({ name: "Hall drawer", location: "Hallway", note: "cables" });
    const s = setup(backend);
    await signIn(s);
    expect(s.root.textContent).toContain("Hall drawer");
    click(s.root, "Sign out");
    await tick();
    expect(s.root.textContent).not.toContain("Hall drawer");
    expect(s.root.textContent).not.toContain("Hallway");
    expect(s.root.textContent).toContain("Sign in with Google");
  });
});

describe("notebook", () => {
  it("lets one member save a note that the other member sees", async () => {
    const a = setup(backend, "member1", "#/new");
    await signIn(a);
    typeInto(a.root, "#name", "Box 1");
    typeInto(a.root, "#location", "Garage");
    typeInto(a.root, "#note", "tools");
    submit(a.root);
    await tick();
    await tick();
    expect(a.root.textContent).toContain("Box 1");

    const b = setup(backend, "member2");
    await signIn(b);
    expect(b.root.textContent).toContain("Box 1");
    expect(b.root.textContent).toContain("Garage");
    click(b.root, "Box 1Garage");
    await tick();
    await tick();
    expect(b.root.textContent).toContain("tools");

    click(b.root, "Edit");
    await tick();
    await tick();
    typeInto(b.root, "#note", "tools and ladder");
    submit(b.root);
    await tick();
    await tick();
    expect(b.root.textContent).toContain("tools and ladder");
  });

  it("rejects blank name or location without losing the other input", async () => {
    const s = setup(backend, "member1", "#/new");
    await signIn(s);
    typeInto(s.root, "#name", "  ");
    typeInto(s.root, "#location", "Attic");
    typeInto(s.root, "#note", "keep me");
    submit(s.root);
    await tick();
    expect(s.root.querySelector("#name-err")?.textContent).toBe("Name is required.");
    expect((s.root.querySelector("#location") as HTMLInputElement).value).toBe("Attic");
    expect((s.root.querySelector("#note") as HTMLTextAreaElement).value).toBe("keep me");
    expect(backend.spots.size).toBe(0);

    typeInto(s.root, "#name", "Box");
    typeInto(s.root, "#location", "");
    submit(s.root);
    expect(s.root.querySelector("#location-err")?.textContent).toBe("Location is required.");
    expect(backend.spots.size).toBe(0);
  });

  it("renders note content as text, not markup", async () => {
    const id = backend.add({ name: "X", location: "Y", note: "<img src=x onerror=alert(1)>" });
    const s = setup(backend, "member1", `#/spots/${id}`);
    await signIn(s);
    await tick();
    expect(s.root.querySelector("img")).toBeNull();
    expect(s.root.querySelector(".note")?.textContent).toBe("<img src=x onerror=alert(1)>");
  });
});

describe("search", () => {
  beforeEach(() => {
    backend.add({ name: "Hall drawer", location: "Hallway", note: "spare HDMI cables" });
    backend.add({ name: "Garage box", location: "Top shelf", note: "" });
  });

  it("matches name, location, and note case-insensitively, then clears", async () => {
    const s = setup(backend);
    await signIn(s);
    const items = () => [...s.root.querySelectorAll(".spots li")].map((li) => li.textContent);
    expect(items()).toHaveLength(2);

    typeInto(s.root, "#search", "hdmi");
    expect(items()).toEqual(["Hall drawerHallway"]);
    typeInto(s.root, "#search", "TOP SHELF");
    expect(items()).toEqual(["Garage boxTop shelf"]);
    typeInto(s.root, "#search", "garage");
    expect(items()).toEqual(["Garage boxTop shelf"]);

    typeInto(s.root, "#search", "nothing");
    expect(items()).toEqual([]);
    expect(s.root.textContent).toContain("No spots match your search.");

    click(s.root, "Clear search");
    expect(items()).toHaveLength(2);
  });
});

describe("spot links", () => {
  it("resumes the scanned spot after sign-in", async () => {
    const id = backend.add({ name: "Hall drawer", location: "Hallway", note: "cables" });
    backend.add({ name: "Other", location: "Elsewhere", note: "" });
    const s = setup(backend, "member1", `#/spots/${id}`);
    await tick();
    expect(s.root.textContent).not.toContain("Hall drawer");
    click(s.root, "Sign in with Google");
    await tick();
    await tick();
    await tick();
    expect(s.root.querySelector("h1")?.textContent).toBe("Hall drawer");
  });

  it("shows an unavailable state with a way back for unknown or malformed spots", async () => {
    const s = setup(backend, "member1", "#/spots/missing");
    await signIn(s);
    await tick();
    expect(s.root.textContent).toContain("Spot unavailable");
    expect(s.root.querySelector('a[href="#/"]:not(.brand)')?.textContent).toBe("Back to inventory");

    window.location.hash = "#/spots/a%20b";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await tick();
    expect(s.root.textContent).toContain("Spot unavailable");
  });

  it("keeps the same link and shows the latest details after an edit", async () => {
    const id = backend.add({ name: "Hall drawer", location: "Hallway", note: "cables" });
    const s = setup(backend, "member1", `#/spots/${id}`);
    await signIn(s);
    await tick();
    const link = () => (s.root.querySelector('input[readonly]') as HTMLInputElement).value;
    const before = link();
    expect(before).toBe(`https://owner.github.io/nfchome/#/spots/${id}`);

    click(s.root, "Edit");
    await tick();
    await tick();
    typeInto(s.root, "#name", "Renamed");
    typeInto(s.root, "#location", "Moved");
    typeInto(s.root, "#note", "new");
    submit(s.root);
    await tick();
    await tick();
    expect(s.root.querySelector("h1")?.textContent).toBe("Renamed");
    expect(link()).toBe(before);
    expect(window.location.hash).toBe(`#/spots/${id}`);
  });
});
