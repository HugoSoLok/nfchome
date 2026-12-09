import { describe, expect, it } from "vitest";
import { filterSpots } from "../src/search";
import { isValidSpotId, parseRoute, spotUrl } from "../src/router";
import { validateSpotInput } from "../src/spot";

describe("filterSpots", () => {
  const spots = [
    { id: "1", name: "Hall Drawer", location: "Hallway", note: "spare HDMI cables" },
    { id: "2", name: "Garage box", location: "Top SHELF", note: "" },
    { id: "3", name: "Attic", location: "Roof", note: "Christmas lights" },
  ];

  it("matches case-insensitively in name, location, and note", () => {
    expect(filterSpots(spots, "hall drawer").map((s) => s.id)).toEqual(["1"]);
    expect(filterSpots(spots, "shelf").map((s) => s.id)).toEqual(["2"]);
    expect(filterSpots(spots, "hdmi").map((s) => s.id)).toEqual(["1"]);
    expect(filterSpots(spots, "LIGHTS").map((s) => s.id)).toEqual(["3"]);
  });

  it("returns no results and the full list for a cleared query", () => {
    expect(filterSpots(spots, "zzz")).toEqual([]);
    expect(filterSpots(spots, "  ")).toEqual(spots);
    expect(filterSpots(spots, "")).toEqual(spots);
  });
});

describe("validateSpotInput", () => {
  it("requires name and location, allows an empty note", () => {
    expect(validateSpotInput({ name: " ", location: "", note: "" })).toEqual({
      name: "Name is required.",
      location: "Location is required.",
    });
    expect(validateSpotInput({ name: "a", location: "b", note: "" })).toEqual({});
  });
});

describe("routing", () => {
  it("parses spot routes", () => {
    expect(parseRoute("")).toEqual({ name: "home" });
    expect(parseRoute("#/")).toEqual({ name: "home" });
    expect(parseRoute("#/new")).toEqual({ name: "new" });
    expect(parseRoute("#/spots/abc123")).toEqual({ name: "spot", id: "abc123" });
    expect(parseRoute("#/spots/abc123/edit")).toEqual({ name: "edit", id: "abc123" });
  });

  it("rejects malformed spot IDs and paths instead of trusting them", () => {
    for (const h of ["#/spots/", "#/spots/a b", "#/spots/../x", "#/spots/https://evil.test", "#/spots/a/b/c", "#/spots/a/delete"]) {
      expect(parseRoute(h)).toEqual({ name: "unavailable" });
    }
    expect(isValidSpotId("x".repeat(129))).toBe(false);
  });

  it("builds a stable project-base URL without the name or location", () => {
    expect(spotUrl("abc", "https://owner.github.io", "/nfchome/")).toBe("https://owner.github.io/nfchome/#/spots/abc");
    expect(spotUrl("abc", "https://owner.github.io", "/nfchome")).toBe("https://owner.github.io/nfchome/#/spots/abc");
  });
});
