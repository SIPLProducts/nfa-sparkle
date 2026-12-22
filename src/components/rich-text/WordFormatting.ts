import { Extension } from "@tiptap/core";
import { DOMParser } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import { LIST_STYLES, PARAGRAPH_STYLES, safeRichTextStyle } from "@/lib/rich-text-format";

/** Explicit schema attributes keep safe Word layout through paste, save and reopen. */
export const WordFormatting = Extension.create({
  name: "wordFormatting",
  addGlobalAttributes() {
    const formatting = [
      { types: ["paragraph", "heading"], properties: PARAGRAPH_STYLES },
      { types: ["orderedList", "bulletList"], properties: LIST_STYLES },
      { types: ["textStyle"], properties: ["font-family"] },
    ].map(({ types, properties }) => ({
      types,
      attributes: Object.fromEntries(properties.map((property) => [property, {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const value = element.style.getPropertyValue(property);
          if (property === "font-family") return /^[\w\s,'"-]{1,150}$/.test(value) ? value : null;
          return safeRichTextStyle(property, value);
        },
        renderHTML: (attributes: Record<string, unknown>) => {
          const value = attributes[property];
          if (typeof value !== "string") return {};
          const safe = property === "font-family" ? (/^[\w\s,'"-]{1,150}$/.test(value) ? value : null) : safeRichTextStyle(property, value);
          return safe ? { style: `${property}: ${safe}` } : {};
        },
      }])),
    }));
    return [...formatting, {
      types: ["listItem"],
      attributes: {
        value: {
          default: null,
          parseHTML: (element: HTMLElement) => {
            const value = element.getAttribute("value");
            return value && /^\d{1,6}$/.test(value) ? Number(value) : null;
          },
          renderHTML: (attributes: Record<string, unknown>) =>
            typeof attributes["value"] === "number" ? { value: attributes["value"] } : {},
        },
      },
    }];
  },
  addProseMirrorPlugins() {
    const parser = DOMParser.fromSchema(this.editor.schema);
    return [new Plugin({ props: {
      clipboardParser: new DOMParser(this.editor.schema, parser.rules.map((rule) =>
        "node" in rule && ["paragraph", "heading"].includes(rule.node ?? "")
          ? { ...rule, preserveWhitespace: "full" as const } : rule,
      )),
    } })];
  },
});
