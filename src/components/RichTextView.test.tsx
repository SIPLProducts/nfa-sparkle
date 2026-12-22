// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RichTextView } from "./RichTextView";

describe("saved Word description rendering", () => {
  it("retains safe spacing, alignment and numbering while sanitizing HTML", () => {
    const markup = renderToStaticMarkup(<RichTextView html={'<p style="text-align:center;margin-bottom:6pt;text-indent:12pt">Heading</p><ol start="8" style="list-style-type:decimal"><li value="8"><p>Item  one</p></li><li value="10"><p>Item ten</p></li></ol><script>alert(1)</script><img src="javascript:alert(1)" onerror="alert(1)">'} />);
    const doc = new DOMParser().parseFromString(markup, "text/html");
    expect(doc.querySelector("p")!.style.textAlign).toBe("center");
    expect(doc.querySelector("p")!.style.marginBottom).toBe("6pt");
    expect(doc.querySelector("p")!.style.textIndent).toBe("12pt");
    expect(doc.querySelector("ol")!.start).toBe(8);
    expect(doc.querySelectorAll("li")[1]!.value).toBe(10);
    expect(doc.querySelector("li p")!.textContent).toBe("Item  one");
    expect(doc.querySelector("script")).toBeNull();
    expect(doc.querySelector("img")!.hasAttribute("onerror")).toBe(false);
    expect(doc.querySelector("img")!.hasAttribute("src")).toBe(false);
  });
});
