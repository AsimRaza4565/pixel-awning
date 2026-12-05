import { describe, expect, it } from "vitest";
import { closedNotice } from "../src/check/analyze";

const page = (body: string) => `<html><head><title>Joe's</title></head><body>${body}</body></html>`;

describe("closedNotice", () => {
  it.each([
    "<h1>We are permanently closed.</h1><p>Thank you for 22 wonderful years.</p>",
    "<p>After 15 years, Joe&#39;s has closed its doors.</p>",
    "<div>Sadly we have closed for good. Thanks, Birmingham!</div>",
    "<p>This location is out of business.</p>",
    "<p>The restaurant is no longer open.</p>",
  ])("spots a closure notice: %s", (body) => {
    expect(closedNotice(page(body))).toBe(true);
  });

  it.each([
    "<p>Closed on Mondays. Open Tue–Sun 11am–9pm.</p>",
    "<p>We are temporarily closed for renovations and will reopen in March.</p>",
    "<p>Our Main St shop is permanently closed — visit our new location on 5th Ave!</p>",
    "<p>Closed for Good Friday.</p>",
    "<p>We're closed today for the holiday.</p>",
    "<script>var s = 'permanently closed';</script><p>Welcome! Open daily.</p>",
  ])("leaves open businesses alone: %s", (body) => {
    expect(closedNotice(page(body))).toBe(false);
  });
});
