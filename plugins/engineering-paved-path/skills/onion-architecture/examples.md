# Examples

The examples use a product catalog. Every price change is recorded in a price history.

## Update a product

A route handles `PUT /products/:id`. It validates the body with Zod, resolves the workspace, and calls `ProductsService.update`. That service receives the whole dependency container and constructs `ProductsRepository` itself. For a change that extracts this use case, keep the request schema, workspace scope, response mapping, and price history behavior at their respective boundaries.

| File | Responsibility |
| --- | --- |
| `http/routes.ts` | Convert the validated patch and workspace context to a command. Map the result to the Product DTO or the existing 404. |
| `application/update-product.ts` | Own the update command and the persistence port. Use domain rules to distinguish a price change from a visibility-only update. |
| `infrastructure/product-store.ts` | Apply the workspace-scoped change and write the history entry when the version changes. When implementing an atomic update, use the same Drizzle transaction for the update and the history entry. Translate rows to the application result. |
| `composition.ts` | Construct the Drizzle adapter and inject it into the update use case. |

The following application contract shows the port shape for a small patch. Extend it with the supported fields when applying it to the full route.

```ts
interface UpdateProductCommand {
  workspaceId: string;
  productId: string;
  patch: { priceCents?: number; visible?: boolean };
}

type UpdateProductResult =
  | { kind: 'not-found' }
  | { kind: 'updated'; productId: string; priceCents: number; visible: boolean; version: number };

interface ProductStore {
  updateProduct(command: UpdateProductCommand): Promise<UpdateProductResult>;
}
```

Import this port from the Drizzle adapter. Keep the database client type, inferred rows, and Zod HTTP contracts outside the application file. Unit-test the use case with a stub store. Cover workspace isolation and the version/history pair in the database integration test.

## Call an LLM provider

A use case `describeProduct(input)` receives an injected `LLMProvider` port through `input.llm`. The composition root selects the provider. Preserve the existing port for a new provider, exercise the use case with a stub, and keep SDK calls within the adapter that implements the port. If a package's public barrel exports a concrete provider next to its core functions, use that export only from a provider adapter or the composition root.
