import { fill, type Messages } from "../i18n/index.ts";
import type { ArtifactType } from "../indexer/types.ts";
import type { Filters } from "../search/engine.ts";
import type { Facets, PageState } from "../search/url-state.ts";
import { SHORT_GROUP } from "./filter-groups.ts";

export type FilterGroup = keyof Filters;

export interface FiltersForm {
  facets: Facets;
  /** Labels of the values in a state, as the user sees them. */
  labelOf(group: FilterGroup, value: string): string;
  /** Shows the state. `queryTypes` are the types in effect that were named in the query. */
  show(state: PageState, queryTypes: ArtifactType[]): void;
  /** Puts the selected values of the long groups first. Not for a click in the form: a value would jump away. */
  arrange(): void;
}

/** Connects the form made by Filters.astro. */
export function connectFilters(
  form: HTMLFormElement,
  messages: Messages,
  onChange: (group: FilterGroup, value: string, on: boolean) => void,
): FiltersForm {
  const inputs: Record<FilterGroup, HTMLInputElement[]> = { types: [], categories: [], tags: [] };
  const arrangers: (() => void)[] = [];

  for (const fieldset of form.querySelectorAll("fieldset")) {
    const group = fieldset.dataset.group as FilterGroup;
    inputs[group] = [...fieldset.querySelectorAll("input")];
    for (const input of inputs[group]) {
      input.addEventListener("change", () => onChange(group, input.value, input.checked));
    }
    const more = fieldset.querySelector("button");
    if (more) arrangers.push(connectLongGroup(more, inputs[group], messages));
  }
  form.addEventListener("submit", (event) => event.preventDefault());

  const valuesOf = (group: FilterGroup): string[] => inputs[group].map((input) => input.value);
  return {
    facets: { types: valuesOf("types") as ArtifactType[], categories: valuesOf("categories"), tags: valuesOf("tags") },
    labelOf: (group, value) => inputs[group].find((input) => input.value === value)?.dataset.label ?? value,
    show(state, queryTypes) {
      for (const [group, list] of Object.entries(inputs) as [FilterGroup, HTMLInputElement[]][]) {
        for (const input of list) {
          const fromQuery = group === "types" && queryTypes.includes(input.value as ArtifactType);
          input.checked = fromQuery || (state[group] as string[]).includes(input.value);
          const note = input.parentElement?.querySelector<HTMLElement>(".check-note");
          if (note) note.hidden = !fromQuery;
        }
      }
    },
    arrange: () => arrangers.forEach((arrange) => arrange()),
  };
}

function connectLongGroup(more: HTMLButtonElement, inputs: HTMLInputElement[], messages: Messages): () => void {
  const list = inputs[0]?.closest(".checks") as HTMLElement;
  let open = false;

  const arrange = (): void => {
    const selected = inputs.filter((input) => input.checked);
    const ordered = open ? inputs : [...selected, ...inputs.filter((input) => !input.checked)];
    const labels = ordered.map((input) => input.closest("label") as HTMLElement);
    labels.forEach((label, i) => {
      label.hidden = !open && i >= Math.max(SHORT_GROUP, selected.length);
    });
    list.append(...labels);
    more.setAttribute("aria-expanded", String(open));
    more.textContent = open ? messages.filters.showLess : fill(messages.filters.showAll, { count: inputs.length });
  };

  more.addEventListener("click", () => {
    open = !open;
    arrange();
  });
  return arrange;
}
