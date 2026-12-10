import { describe, expect, it } from "vitest";
import { analyzeHtml } from "../src/check/analyze";

const analyze = (head: string, body = "<p>Welcome</p>") =>
  analyzeHtml(`<html><head>${head}</head><body>${body}</body></html>`, "https://joes.example/", 2026);

describe("analyzeHtml: phone numbers", () => {
  it.each(["Call us: (512) 555-0142", "512-555-0142", "512.555.0142", "+1 512 555 0142"])("sees a number shown on the page: %s", (text) => {
    expect(analyze("", `<p>${text}</p>`).phoneShown).toBe(true);
  });

  it("doesn't take other numbers, or numbers in scripts, for a phone number", () => {
    expect(analyze("", "<p>Open since 1998. Order #10422. Zip 78701.</p>").phoneShown).toBe(false);
    expect(analyze('<script>var tel = "512-555-0142";</script>').phoneShown).toBe(false);
  });
});

describe("analyzeHtml: signs of a very old site", () => {
  it("finds a modern page clean", () => {
    const f = analyze('<meta name="viewport" content="width=device-width"><meta name="generator" content="WordPress 6.7">');
    expect(f).toMatchObject({ viewport: true, flash: false, frames: false, oldBuilder: undefined });
  });

  it.each([
    '<object width="800" height="600"><param name="movie" value="intro.swf"></object>',
    '<embed src="/media/menu.swf" type="application/x-shockwave-flash">',
    '<script>swfobject.embedSWF("header.swf", "flash", "900", "200", "9");</script>',
  ])("spots Flash: %s", (body) => {
    expect(analyze("", body).flash).toBe(true);
  });

  it("doesn't mistake a video or map embed for Flash or frames", () => {
    const f = analyze("", '<iframe src="https://www.youtube.com/embed/x"></iframe><embed src="menu.pdf" type="application/pdf">');
    expect(f.flash).toBe(false);
    expect(f.frames).toBe(false);
  });

  it("spots a frameset page", () => {
    const html = '<html><head><title>Joe</title></head><frameset cols="20%,80%"><frame src="nav.htm"><frame src="main.htm"></frameset></html>';
    expect(analyzeHtml(html, "https://joes.example/", 2026).frames).toBe(true);
  });

  it.each([
    ['<meta name="GENERATOR" content="Microsoft FrontPage 4.0">', "Microsoft FrontPage"],
    ['<meta name="ProgId" content="FrontPage.Editor.Document">', "Microsoft FrontPage"],
    ['<meta name="Generator" content="iWeb 3.0.4">', "Apple iWeb"],
    ['<meta name="generator" content="Adobe GoLive 6">', "Adobe GoLive"],
    ['<script type="text/javascript" src="scripts/museutils.js?183364071"></script>', "Adobe Muse"],
  ])("names a discontinued builder: %s", (head, name) => {
    expect(analyze(head).oldBuilder).toBe(name);
  });

  it("leaves builders that are still around alone", () => {
    for (const g of ["Wix.com Website Builder", "Squarespace", "Adobe Dreamweaver CC", "Microsoft Word 15"]) {
      expect(analyze(`<meta name="generator" content="${g}">`).oldBuilder).toBeUndefined();
    }
  });
});
