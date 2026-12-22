// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle, FontSize, Color, BackgroundColor } from "@tiptap/extension-text-style";
import { WordFormatting } from "../components/rich-text/WordFormatting";
import { cleanPastedHtml } from "./paste-html";
import { safeRichTextStyle } from "./rich-text-format";

function documentOf(html: string) { return new DOMParser().parseFromString(html, "text/html"); }
function item(level: number, marker: string, text: string, id = "l0 lfo1") {
  const [list, instance] = id.split(" ");
  return `<p class="MsoListParagraph" style="margin-left:36pt;text-indent:-18pt;mso-list:${list} level${level} ${instance}"><!--[if !supportLists]><span style="mso-list:Ignore">${marker}<span>&nbsp;&nbsp;</span></span><![endif]-->${text}</p>`;
}
const definitions = `<style>@list l0:level1 {mso-level-number-format:decimal;} @list l0:level2 {mso-level-number-format:bullet;}</style>`;
function roundTrip(html: string) {
  const extensions = () => [StarterKit, TextStyle, FontSize, Color, BackgroundColor, TextAlign.configure({ types: ["paragraph", "heading"] }), WordFormatting];
  const editor = new Editor({ extensions: extensions(), content: cleanPastedHtml(html), parseOptions: { preserveWhitespace: "full" } });
  const first = editor.getHTML();
  editor.destroy();
  const reopened = new Editor({ extensions: extensions(), content: first, parseOptions: { preserveWhitespace: "full" } });
  expect(reopened.getHTML()).toBe(first);
  reopened.destroy();
  return documentOf(first);
}

describe("Word clipboard formatting", () => {
  it("preserves paragraph alignment, indents and spacing", () => {
    const p = roundTrip('<p class="MsoNormal" style="text-align:justify;margin-left:36pt;margin-right:12pt;text-indent:-18pt;margin-top:6pt;margin-bottom:8pt;line-height:150%">Description</p>').querySelector("p")!;
    expect(p.style.textAlign).toBe("justify");
    expect(p.style.marginLeft).toBe("36pt"); expect(p.style.textIndent).toBe("-18pt");
    expect(p.style.marginRight).toBe("12pt"); expect(p.style.marginTop).toBe("6pt");
    expect(p.style.marginBottom).toBe("8pt"); expect(p.style.lineHeight).toBe("150%");
  });
  it.each(["left", "center", "right", "justify"])("preserves %s alignment", (alignment) => {
    expect(roundTrip(`<p style="text-align:${alignment}">Text</p>`).querySelector("p")!.style.textAlign).toBe(alignment);
  });
  it("resolves Word class styling before discarding the stylesheet", () => {
    const doc = roundTrip('<style>p.MsoNormal {margin-bottom:0pt;line-height:120%;text-align:center;} .MsoNormal {margin-left:24pt;}</style><p class="MsoNormal" style="text-align:right">Text</p>');
    const p = doc.querySelector("p")!;
    expect(p.style.textAlign).toBe("right"); expect(p.style.marginBottom).toBe("0pt"); expect(p.style.lineHeight).toBe("120%"); expect(p.style.marginLeft).toBe("24pt");
    expect(doc.querySelector("style")).toBeNull();
  });
  it("converts conditional-comment markers into ordered lists starting at eight", () => {
    const doc = roundTrip(definitions + item(1, "8.", "The report<br>shall display data") + item(1, "9.", "Next item"));
    expect(doc.querySelector("ol")?.getAttribute("start")).toBe("8");
    expect(doc.querySelectorAll("ol > li")).toHaveLength(2);
    expect(doc.querySelector("li")?.textContent).toBe("The reportshall display data");
    expect((doc.querySelector("li p") as HTMLElement).style.textIndent).toBe("");
    expect(doc.querySelector("br")).not.toBeNull();
  });
  it("retains nested bullets under numbered items", () => {
    const doc = roundTrip(definitions + item(1, "1.", "Parent") + item(2, "•", "Child") + item(2, "•", "Second child") + item(1, "2.", "Next parent"));
    expect(doc.querySelectorAll("body > ol > li")).toHaveLength(2);
    expect(doc.querySelectorAll("ol > li > ul > li")).toHaveLength(2);
    expect(doc.body.textContent).not.toContain("•");
  });
  it("keeps continuation paragraphs in their list item", () => {
    const continuation = '<p style="mso-list:l0 level1 lfo1;margin-left:36pt">Continuation</p>';
    const doc = roundTrip(definitions + item(1, "3.", "Item") + continuation + item(1, "4.", "Next"));
    expect(doc.querySelectorAll("ol > li")).toHaveLength(2);
    expect(doc.querySelectorAll("li:first-child > p")).toHaveLength(2);
  });
  it("retains alphabetic numbering and separate list identities", () => {
    const doc = roundTrip('<style>@list l0:level1 {mso-level-number-format:alpha-lower;}</style>' + item(1, "a.", "Alpha") + item(1, "b.", "Beta") + item(1, "1.", "New", "l1 lfo2"));
    expect(doc.querySelectorAll("body > ol")).toHaveLength(2);
    expect(doc.querySelector("ol")!.style.listStyleType).toBe("lower-alpha");
  });
  it("infers bullet markers when Word list definitions are absent", () => {
    const doc = roundTrip(item(1, "•", "First") + item(1, "•", "Second"));
    expect(doc.querySelectorAll("ul > li")).toHaveLength(2);
    expect(doc.body.textContent).toBe("FirstSecond");
  });
  it.each([["alpha-lower", "c.", 3], ["roman-upper", "IV.", 4]] as const)("preserves %s lists starting midway", (format, marker, number) => {
    const doc = roundTrip(`<style>@list l0:level1 {mso-level-number-format:${format};}</style>` + item(1, marker, "Item"));
    expect(doc.querySelector("ol")!.start).toBe(number);
    expect(doc.querySelector("li")!.value).toBe(number);
  });
  it("preserves font declarations on Word paragraphs", () => {
    const doc = roundTrip('<p class="MsoNormal" style="font-family:Calibri;font-size:11pt">Text</p>');
    expect(doc.querySelector("span")!.style.fontFamily).toBe("Calibri");
    expect(doc.querySelector("span")!.style.fontSize).toBe("11pt");
  });
  it("retains repeated spaces, tabs, empty paragraphs and font formatting", () => {
    const doc = roundTrip('<p class="MsoNormal"><span style="font-family:Arial;font-size:14pt;color:#123456;background-color:#ffeeaa">A  B<span style="mso-tab-count:1"> </span>C<span style="mso-spacerun:yes">   </span>D</span></p><p class="MsoNormal"><o:p>&nbsp;</o:p></p>');
    expect(doc.querySelector("p")!.textContent).toBe("A  B\u00a0\u00a0\u00a0\u00a0C\u00a0\u00a0\u00a0D");
    expect(doc.querySelectorAll("p")).toHaveLength(2);
    const span = doc.querySelector("span")!;
    expect(span.style.fontSize).toBe("14pt"); expect(span.style.fontFamily).toBe("Arial");
    expect(span.style.color).toBeTruthy(); expect(span.style.backgroundColor).toBeTruthy();
  });
  it("does not turn Word source-code newlines into extra blank lines", () => {
    expect(roundTrip('<p class="MsoNormal">The report\n  shall display data.</p>').querySelector("p")!.textContent).toBe("The report shall display data.");
  });
  it("preserves ordinary HTML tables, merged cells and safe links", () => {
    const doc = documentOf(cleanPastedHtml('<table><tr><td colspan="2"><strong>Bold</strong><a href="https://example.test">Link</a></td></tr></table>'));
    expect(doc.querySelector("td")?.getAttribute("colspan")).toBe("2"); expect(doc.querySelector("strong")!.textContent).toBe("Bold"); expect(doc.querySelector("a")!.getAttribute("href")).toBe("https://example.test");
  });
  it("removes scripts, event handlers, unsafe URLs and page-breaking styles", () => {
    const doc = documentOf(cleanPastedHtml('<script>alert(1)</script><p onclick="alert(1)" style="position:fixed;margin-left:9999px;text-indent:-9999px;background-image:url(https://example.test)"><a href="javascript:alert(1)">Link</a><img src="file:///private" onerror="alert(1)"></p>'));
    expect(doc.querySelector("script")).toBeNull(); expect(doc.querySelector("p")!.hasAttribute("onclick")).toBe(false); expect(doc.querySelector("p")!.hasAttribute("style")).toBe(false); expect(doc.querySelector("a")!.hasAttribute("href")).toBe(false); expect(doc.querySelector("img")!.hasAttribute("src")).toBe(false);
  });
  it("rejects unsafe or unbounded spacing values", () => {
    expect(safeRichTextStyle("margin-left", "999in")).toBeNull(); expect(safeRichTextStyle("line-height", "-2")).toBeNull(); expect(safeRichTextStyle("margin-left", "url(x)")).toBeNull(); expect(safeRichTextStyle("text-indent", "-18pt")).toBe("-18pt");
  });
});
