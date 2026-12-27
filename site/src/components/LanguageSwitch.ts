/** Keeps the query, the bundle and the place on the page when the user changes the language. */
export function connectLanguageSwitch(): void {
  addEventListener("hashchange", keepAddress);
  addEventListener("popstate", keepAddress);
  keepAddress();
}

/** Call it after `history.pushState` or `replaceState`: they send no event. */
export function keepAddress(): void {
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-language]")) {
    link.search = location.search;
    link.hash = location.hash;
  }
}
