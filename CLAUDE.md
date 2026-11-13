# Claude Instructions

Read `AGENTS.md` before changing code. It is the canonical source for backend, frontend, hiring-workflow, Docker, Git and verification rules. This file only adds Claude-specific orientation; do not duplicate `AGENTS.md` rules here.

Follow this root layout:

```text
Fullstack-job-seeker-clone/
├── AGENTS.md
├── CLAUDE.md
├── README.md
├── .env
├── .env.example
├── .gitignore
├── .github/workflows/verify.yml
├── docker-compose.yml
├── docker-compose.dev.yml
├── docker-compose.verify.yml
├── contracts/
├── backend/
└── frontend/
```

Root files are only for repository-wide instructions, environment defaults, Docker orchestration, CI, and shared contracts. Put Angular-specific work in `frontend/` and Spring Boot-specific work in `backend/`.

The local database is PostgreSQL 17 managed by Docker. Keep database credentials in `.env` and mirror new variables in `.env.example`.

Default local services:

- Angular frontend: `http://localhost:4200`
- Spring Boot backend: `http://localhost:8080`
- PostgreSQL: `localhost:5432`
- pgAdmin: `http://localhost:5050`

Prefer small, focused changes. Update this file if the project-level layout changes, and update `AGENTS.md` if coding or workflow rules change.
