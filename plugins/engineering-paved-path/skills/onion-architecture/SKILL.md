---
name: onion-architecture
description: Apply and review Onion Architecture when designing or changing TypeScript backend modules. Use for domain rules, use cases, persistence, HTTP and provider adapters, and dependency wiring. Examples use Fastify, Zod, Drizzle and PostgreSQL.
---

# Onion Architecture

Keep source dependencies pointing inward. The use case owns each port it needs. Fastify, Drizzle, PostgreSQL, provider SDKs, and the composition root stay outside the domain and use cases.

| Layer | Owns | Allowed dependencies for new code |
| --- | --- | --- |
| Domain | Business invariants, domain types, and pure decisions | Domain code |
| Application | Use cases, input and result types, and ports for I/O | Domain, application, and adapter contracts that several packages already share, when that module holds only port types |
| HTTP | Fastify routes and plugins, Zod wire schemas, status mapping, and SSE delivery | Domain, application, shared contracts, HTTP helpers, and Fastify/Zod |
| Infrastructure | Repository implementations, SQL and migrations, external SDKs, and runtime adapters | Domain, application ports, shared contracts, and infrastructure |
| Composition | Creation and injection of implementations | All layers |

Apply the same dependency direction to `import type` and re-exports. Use a public entry point only when its exports respect the importing layer's boundary. A package barrel that also exports wire schemas or a concrete adapter does not: let the inner layer own the type, or import the narrower module if the project already has one. Do not create a types-only file next to an adapter to make an outward import look allowed: the port belongs to the use case.

The project's own architecture documents and directory names take precedence over the names used here. The direction of dependencies does not change with the names.

## Apply to a change

1. Trace the entry point through the use case to each I/O operation. Keep existing module ownership and put feature code in the module that owns the feature. Put new core logic in the module's `domain/` or `application/` and its adapters in `http/` or `infrastructure/`, or in the directories the project already uses for these layers. Use the same layers in every backend package, including one that holds only core logic.
2. Validate and map wire input in the Fastify plugin. Pass typed input and the resolved tenant or workspace ID to the use case. Have the domain enforce business invariants and the HTTP adapter map success and error results to the existing response contract.
3. Put only the I/O operations the scenario needs in its ports. Have the adapter import the port and implement it. Do not keep a second copy of the interface or type next to the adapter. Inject the implementations at the composition root: the function that builds the app, the dependency container, or a module's `composition.ts`. Keep Drizzle row and transaction types inside infrastructure: a repository declares domain or application types as its return types and translates rows to them. A row type that happens to have the same shape is not a substitute, because the table schema then still defines what the use case receives. When a scenario needs atomicity, give its port an atomic operation and implement the transaction in the adapter.
4. For a flow that calls an LLM or another external provider, reuse the project's existing provider port. Keep SDK calls and provider-format handling in provider adapters. Keep the checks and scoring applied to the provider's answer in the core.
5. If the project has an import check, such as dependency-cruiser, ESLint import rules, or its own script, run it with the command from the project's instructions. Fix new violations at the import boundary. If the check has a baseline of known violations, remove entries when their violations are fixed and add none. Without a check, trace the imports of the changed files by hand.
6. Test use-case decisions with stub ports, HTTP behavior with `app.inject()`, and database behavior with the project's integration tests against a real PostgreSQL when those behaviors change.

For review, report violating imports and ownership problems with file and line evidence.

Read [examples.md](examples.md) when working on an HTTP-to-database use case or a provider flow. Use [references.md](references.md) for stack-specific guidance and source material.
