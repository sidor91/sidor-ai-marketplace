import { ICONS, type IconName } from "./icons.ts";

type Child = Node | string | undefined;

/**
 * Creates an element. Strings become text nodes, never HTML: names and
 * descriptions come from plugins, and the query from the URL.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children.filter((child) => child !== undefined));
  return element;
}

export function button(className: string, onClick: () => void, ...children: Child[]): HTMLButtonElement {
  const element = h("button", { type: "button", class: className }, ...children);
  element.addEventListener("click", onClick);
  return element;
}

export function icon(name: IconName, size: number): SVGSVGElement {
  const [box, line, path] = ICONS[name];
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute("d", path);
  const attributes = {
    class: "icon",
    width: size,
    height: size,
    viewBox: `0 0 ${box} ${box}`,
    "stroke-width": line,
    "aria-hidden": "true",
  };
  for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, String(value));
  svg.append(shape);
  return svg;
}

/** An element that the page is known to have. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The page has no #${id}`);
  return element as T;
}
