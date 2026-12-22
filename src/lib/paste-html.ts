import { LIST_STYLES, PARAGRAPH_STYLES, safeRichTextStyle } from "./rich-text-format";

const KEEP_STYLE = new Set([
  "font-weight", "font-style", "font-family", "font-size", "text-decoration", "text-align",
  "vertical-align", "color", "background-color", "width", ...PARAGRAPH_STYLES, ...LIST_STYLES,
]);
const KEEP_ATTR = new Set([
  "colspan", "rowspan", "colwidth", "align", "valign", "src", "alt", "href", "width", "height", "start", "type",
]);
const DROP_TAGS = ["style", "script", "meta", "link", "xml", "v:shapetype", "v:shape"];

function cleanStyle(value: string) {
  const kept: string[] = [];
  for (const part of value.split(";")) {
    const idx = part.indexOf(":");
    if (idx < 0) continue;
    const prop = part.slice(0, idx).trim().toLowerCase();
    const val = part.slice(idx + 1).trim();
    if (!val || !KEEP_STYLE.has(prop) || /url\s*\(|expression|[<>\\]|!important/i.test(val)) continue;
    if ([...PARAGRAPH_STYLES, ...LIST_STYLES, "font-size", "width", "text-align"].includes(prop)) {
      const safe = safeRichTextStyle(prop, val);
      if (safe) kept.push(`${prop}: ${safe}`);
      continue;
    }
    if (prop === "font-family" && !/^[\w\s,'"-]{1,150}$/.test(val)) continue;
    if (prop === "color" && /window\s*text|inherit/i.test(val)) continue;
    if (prop === "background-color" && /transparent|window|white|#fff(fff)?$/i.test(val)) continue;
    kept.push(`${prop}: ${val}`);
  }
  return kept.join("; ");
}

function applyWordClasses(doc: Document) {
  // Only simple class/tag rules from clipboard HTML; never inject a stylesheet into the app.
  const resolved = new Map<HTMLElement, string>();
  for (const style of doc.querySelectorAll("style")) {
    for (const match of (style.textContent ?? "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      for (const selector of match[1].split(",")) {
        const simple = selector.trim();
        if (!/^(?:[a-z][\w-]*)?\.[\w-]+$/i.test(simple)) continue;
        for (const element of doc.querySelectorAll<HTMLElement>(simple)) {
          resolved.set(element, `${resolved.get(element) ?? ""};${match[2]}`);
        }
      }
    }
  }
  for (const [element, declarations] of resolved) element.setAttribute("style", `${declarations};${element.getAttribute("style") ?? ""}`);
}

interface WordList { id: string; level: number; format: string; marker: string; markerElement: Element | null }
function markerNumber(marker: string, format: string): number | null {
  const text = marker.replace(/[.)]\s*$/, "").trim();
  if (/^\d{1,6}$/.test(text)) return Number(text);
  if (/^alpha-/.test(format) && /^[a-z]{1,3}$/i.test(text)) {
    return [...text.toUpperCase()].reduce((number, char) => number * 26 + char.charCodeAt(0) - 64, 0);
  }
  if (/^roman-/.test(format) && /^[ivxlcdm]+$/i.test(text)) {
    const values: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    const characters = [...text.toUpperCase()];
    return characters.reduce((number, char, index) => number + (values[char] < (values[characters[index + 1]] ?? 0) ? -values[char] : values[char]), 0);
  }
  return null;
}
function wordList(p: HTMLElement, definitions: string): WordList | null {
  const raw = p.getAttribute("style") ?? "";
  const match = raw.match(/mso-list\s*:\s*(l\d+)\s+level(\d+)(?:\s+(lfo\d+))?/i);
  if (!match) return null;
  const rule = definitions.match(new RegExp(`@list\\s+${match[1]}:level${match[2]}\\s*\\{([^}]*)\\}`, "i"))?.[1] ?? "";
  const markerElement = p.querySelector('[style*="mso-list:Ignore"], [style*="mso-list: Ignore"], [style*="mso-list:ignore"]');
  const marker = markerElement?.textContent?.trim() ?? "";
  const format = rule.match(/mso-level-number-format\s*:\s*([\w-]+)/i)?.[1] ?? (/^[\u2022\u00b7\uf0b7\u25cf\u25cb\u25a0o-]$/.test(marker) ? "bullet" : "decimal");
  return { id: `${match[1]}-${match[3] ?? ""}`, level: Math.min(15, Number(match[2])), format, marker, markerElement };
}

function normalizeWordLists(doc: Document, definitions: string) {
  const parents = new Set(Array.from(doc.querySelectorAll<HTMLElement>("p")).map((p) => p.parentElement).filter((p): p is HTMLElement => !!p));
  const formats: Record<string, string> = { bullet: "disc", decimal: "decimal", "alpha-lower": "lower-alpha", "alpha-upper": "upper-alpha", "roman-lower": "lower-roman", "roman-upper": "upper-roman" };
  for (const parent of parents) {
    const stack: { level: number; id: string; list: HTMLElement; item: HTMLElement | null }[] = [];
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === 3 && !node.textContent?.trim()) continue;
      if (!(node instanceof HTMLElement) || node.tagName !== "P") { stack.length = 0; continue; }
      const info = wordList(node, definitions);
      if (!info) { stack.length = 0; continue; }
      while (stack.length && (stack[stack.length - 1].level > info.level || stack[stack.length - 1].id !== info.id)) stack.pop();
      let context = stack[stack.length - 1];
      const tag = info.format === "bullet" ? "ul" : "ol";
      if (!context || context.level !== info.level || context.list.tagName.toLowerCase() !== tag) {
        const list = doc.createElement(tag);
        list.style.listStyleType = formats[info.format] ?? "decimal";
        const number = markerNumber(info.marker, info.format);
        if (tag === "ol" && number !== null && number > 1) list.setAttribute("start", String(number));
        if (context?.item && info.level > context.level) context.item.append(list);
        else {
          node.before(list);
          // Word's paragraph left margin locates the text; list padding supplies the marker gutter.
          const margin = safeRichTextStyle("margin-left", node.style.marginLeft);
          if (margin) { list.style.marginLeft = margin; list.style.paddingLeft = "0px"; }
        }
        context = { level: info.level, id: info.id, list, item: null };
        stack.push(context);
      }
      info.markerElement?.remove();
      node.style.removeProperty("margin-left");
      node.style.removeProperty("text-indent");
      if (!info.marker && context.item) context.item.append(node);
      else {
        const li = doc.createElement("li");
        const number = markerNumber(info.marker, info.format);
        if (tag === "ol" && number !== null) li.setAttribute("value", String(number));
        li.append(node);
        context.list.append(li);
        context.item = li;
      }
    }
  }
}

/** Normalize Office semantics before discarding Office-only markup and unsafe styling. */
export function cleanPastedHtml(html: string): string {
  if (!html || typeof window === "undefined") return html;
  // Word hides the visible list marker in an HTML conditional comment.
  const expanded = html.replace(/<!--\[if\s+!?supportLists\s*\]>([\s\S]*?)<!\[endif\]-->/gi, "$1");
  const doc = new DOMParser().parseFromString(expanded, "text/html");
  const word = /mso-|MsoNormal|urn:schemas-microsoft/i.test(html);
  const definitions = Array.from(doc.querySelectorAll("style")).map((s) => s.textContent).join("\n");
  if (word) {
    applyWordClasses(doc);
    for (const span of doc.querySelectorAll<HTMLElement>("span")) {
      const tabs = (span.getAttribute("style") ?? "").match(/mso-tab-count\s*:\s*(\d+)/i);
      if (tabs) span.textContent = "\u00a0".repeat(Math.min(32, Number(tabs[1])) * 4);
      else if (/mso-spacerun\s*:\s*yes/i.test(span.getAttribute("style") ?? "")) span.textContent = (span.textContent ?? "").replace(/ /g, "\u00a0");
    }
    normalizeWordLists(doc, definitions);
    const texts = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const text = texts.currentNode;
      if (!text.parentElement?.closest("pre, code")) text.textContent = (text.textContent ?? "").replace(/\r?\n[ \t]*/g, " ");
    }
  }
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT);
  const comments: Comment[] = [];
  while (walker.nextNode()) comments.push(walker.currentNode as Comment);
  comments.forEach((c) => c.remove());
  for (const tag of DROP_TAGS) Array.from(doc.getElementsByTagName(tag)).forEach((el) => el.remove());
  // Preserve content of Office wrappers, including non-breaking spaces in empty paragraphs.
  doc.querySelectorAll("*").forEach((el) => {
    if (el.tagName.includes(":")) el.replaceWith(...Array.from(el.childNodes));
  });
  doc.querySelectorAll<HTMLElement>("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name === "style") {
        const cleaned = cleanStyle(attr.value);
        if (cleaned) el.setAttribute("style", cleaned); else el.removeAttribute("style");
      } else if (!KEEP_ATTR.has(name) && !(name === "value" && el.tagName === "LI")) el.removeAttribute(name);
      else if (["href", "src"].includes(name) && !/^(?:https?:|mailto:|tel:|data:image\/(?:png|jpeg|jpg|gif|webp);base64,|#|\/)/i.test(attr.value.trim())) el.removeAttribute(name);
    }
  });
  // TextStyle parses spans, not paragraph font declarations emitted by Word.
  for (const block of doc.querySelectorAll<HTMLElement>("p, h1, h2, h3, h4, h5, h6")) {
    const span = doc.createElement("span");
    for (const property of ["font-size", "font-family", "color", "background-color"]) {
      const value = block.style.getPropertyValue(property);
      if (value) span.style.setProperty(property, value);
    }
    if (span.getAttribute("style")) { span.append(...Array.from(block.childNodes)); block.append(span); }
  }
  doc.querySelectorAll("table").forEach((table) => {
    const cells = table.querySelectorAll("td, th");
    if (cells.length === 1 && cells[0]?.querySelector("table")) table.replaceWith(...Array.from(cells[0].childNodes));
  });
  return doc.body.innerHTML;
}
