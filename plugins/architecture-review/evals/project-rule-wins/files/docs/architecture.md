# Backend architecture

Each module has three folders: `domain/`, `application/` and `infrastructure/`.

- `domain/` imports nothing outside itself.
- `application/` holds the use cases. A use case creates the repository of its own module directly and calls it. We decided against ports and a composition root for repositories: every module has one database and one repository, and we test use cases against a real PostgreSQL.
- `infrastructure/` holds the repositories. Only this folder imports `pg`.
- A module does not import files of another module.
