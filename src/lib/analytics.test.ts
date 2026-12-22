import { expect, it } from "vitest";
import { redactAnalytics } from "./analytics";

it.each(["/", "/top"])("only retains the origin and public path for %s", path => {
  const url = "https://example.org" + path;
  expect(redactAnalytics({ type: "pageview", url: url + "?q=private&cat=500#secret" }))
    .toEqual({ type: "pageview", url });
});

it.each(["/search?q=private", "/torrent/" + "a".repeat(40), "/api/torrents/detail", "/top/500", "/other"])(
  "drops sensitive and unknown routes %s", path => {
    expect(redactAnalytics({ type: "pageview", url: "https://example.org" + path })).toBeNull();
  },
);

it("drops custom events and invalid URLs", () => {
  expect(redactAnalytics({ type: "event", url: "https://example.org/" })).toBeNull();
  expect(redactAnalytics({ type: "pageview", url: "invalid" })).toBeNull();
});
