/**
 * Regression guard: `next/image` with `fill` requires a positioned parent.
 *
 * Production broke on `/curtains/classic-soft-fold`: the product photo filled
 * the viewport and the title/description were pushed under it. Cause: PR #28
 * replaced `<img className="h-full w-full object-cover">` with
 * `<MediaImage>` (fill mode) inside boxes such as
 * `<div class="aspect-square overflow-hidden">` — without `relative`.
 *
 * next/image renders a fill image as `position:absolute; inset:0`. An absolutely
 * positioned box is laid out against its nearest *positioned* ancestor, and
 * `overflow:hidden` on a `static` ancestor does not clip its descendants. With
 * no positioned ancestor the image is positioned against the page and covers
 * everything after it.
 *
 * Check real JSX ancestors, including multiline tags and custom CSS parents.
 */
import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";

const css = ["concierge", "collection"]
  .map((name) => readFileSync("src/app/concierge/" + name + ".css", "utf8"))
  .join("\n");
const positionedRules = [
  ...css.matchAll(
    /([^{}]+)\{[^{}]*?\bposition:\s*(relative|absolute|fixed|sticky)\b/g,
  ),
].flatMap((match) => match[1].split(",").map((s) => s.trim()));

function hasContainer(node: ts.Node) {
  let childTag = "";
  for (let p: ts.Node | undefined = node.parent; p; p = p.parent) {
    if (!ts.isJsxElement(p)) continue;
    const tag = p.openingElement;
    const classes =
      tag.attributes.properties
        .find((a) => ts.isJsxAttribute(a) && a.name.getText() === "className")
        ?.getText() ?? "";
    if (/\b(relative|absolute|fixed|sticky)\b/.test(classes)) return true;
    for (const name of classes.match(/\b(?:kc|ca)-[a-z-]+/g) ?? []) {
      const selector = "." + name;
      if (
        positionedRules.includes(selector) ||
        (childTag &&
          [selector + " > " + childTag, selector + " " + childTag].some(
            (rule) => positionedRules.includes(rule),
          ))
      )
        return true;
    }
    childTag = tag.tagName.getText();
  }
  return false;
}
for (const path of readdirSync("src", { recursive: true, encoding: "utf8" })) {
  if (!path.endsWith(".tsx")) continue;
  const file = "src/" + path,
    source = readFileSync(file, "utf8");
  if (!source.includes("<MediaImage")) continue;
  test(file + ": every MediaImage fill has a positioned ancestor", () => {
    const tree = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    function inspect(node: ts.Node) {
      if (
        (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
        node.tagName.getText() === "MediaImage" &&
        !/fill=\{false\}/.test(node.getText())
      ) {
        const where = tree.getLineAndCharacterOfPosition(node.getStart());
        expect(
          hasContainer(node),
          file + ":" + (where.line + 1) + " needs a positioned image container",
        ).toBe(true);
      }
      ts.forEachChild(node, inspect);
    }
    inspect(tree);
  });
}
