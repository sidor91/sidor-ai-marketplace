# Sources

## Architecture

- Jeffrey Palermo defines the inward direction, shows a vertical slice, and explains how to isolate infrastructure. [Onion Architecture, part 1](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/), [part 2](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-2/), [part 3](https://jeffreypalermo.com/2008/08/the-onion-architecture-part-3/), [four years later](https://jeffreypalermo.com/2013/08/onion-architecture-part-4-after-four-years/).
- Cockburn illustrates replaceable adapters and testing through ports. Martin explains how to cross a boundary with an inward dependency. Seemann describes where to assemble implementations. [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture), [The Dependency Rule](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html#the-dependency-rule), [Composition Root](https://blog.ploeh.dk/2011/07/28/CompositionRoot/).
- Netflix Engineering describes the effects of changing data adapters while keeping business rules stable. [Ready for Changes with Hexagonal Architecture](https://netflixtechblog.com/ready-for-changes-with-hexagonal-architecture-b315ec967749).

## Stack

| Area | References |
| --- | --- |
| Fastify 5 plugins and route boundaries | [Fastify encapsulation](https://fastify.dev/docs/v5.12.x/Reference/Encapsulation/), [validation and serialization](https://fastify.dev/docs/v5.12.x/Reference/Validation-and-Serialization/), [testing with inject](https://fastify.dev/docs/v5.12.x/Guides/Testing/), skill `engineering-paved-path:fastify-best-practices` |
| Zod 3 contracts and parsing | [Provider compatibility](https://github.com/turkerdev/fastify-type-provider-zod/blob/main/README.md#zod-compatibility), [Zod 3 documentation](https://github.com/colinhacks/zod/blob/main/packages/docs-v3/home.md), skill `engineering-paved-path:zod` |
| Drizzle, PostgreSQL and pgvector | [Transactions](https://orm.drizzle.team/docs/transactions), [migration generation](https://orm.drizzle.team/docs/drizzle-kit-generate), [vector search](https://orm.drizzle.team/docs/guides/vector-similarity-search), [PostgreSQL transaction semantics](https://www.postgresql.org/docs/16/tutorial-transactions.html), skills `engineering-paved-path:drizzle-orm-patterns` and `engineering-paved-path:postgresql-table-design` |
| TypeScript boundaries and static analysis | skill `engineering-paved-path:typescript-expert`, [dependency-cruiser 17 rules](https://github.com/sverweij/dependency-cruiser/blob/v17.4.3/doc/rules-reference.md), [analysis options](https://github.com/sverweij/dependency-cruiser/blob/v17.4.3/doc/options-reference.md) |

If the project documents its own architecture check, follow those instructions.
