# Architecture

Every module in `src/modules/<name>/` has two layers.

- `domain/`: pure functions and types. It imports nothing from `application/` and nothing from other modules.
- `application/`: use cases. They may import the `domain/` of any module.
