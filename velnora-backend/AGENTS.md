# ⚙️ Velnora Backend — Agent & Architecture Manual

> **Scope**: `c:\Velnora\velnora-backend`  
> **Tech Stack**: Go 1.24/1.25, Chi Router (`github.com/go-chi/chi/v5`), pgx PostgreSQL Driver (`github.com/jackc/pgx/v5`), Swagger OpenAPI 3.0, Docker Compose.

---

## 🏛️ Layered Clean Architecture

The backend follows clean separation of concerns:

```
velnora-backend/
├── cmd/
│   ├── api/main.go            # Entry point, dependency wiring, HTTP server & graceful shutdown
│   └── migrate/main.go        # CLI tool to run SQL schema migrations
│
├── internal/
│   ├── controller/            # HTTP Transport Layer (Parses requests, calls service, serializes JSON)
│   │   ├── auth_ctrl.go       # Registration, Login, Token Refresh, Password Reset
│   │   ├── project_ctrl.go    # Workspaces, Project Briefs, Deliverables, Statuses
│   │   ├── creative_request_ctrl.go # Design Sprints, Task Assignees, Proofing Revisions
│   │   ├── crm_ctrl.go        # Leads Intake, Conversion to Client Accounts, Status Board
│   │   ├── invoice_ctrl.go    # Billing Invoices, Payment Tracking, PDF Summaries
│   │   ├── employee_ctrl.go   # Team Directory, Task Allocations, Clock-in Attendance
│   │   └── pricing_ctrl.go    # Agency Packages, Single Deliverables & Monthly Retainers
│   │
│   ├── service/               # Business Logic & Validation Layer
│   │   ├── auth_svc.go        # Bcrypt password hashing, JWT generation & role verification
│   │   ├── project_svc.go     # Workspace lifecycle, multi-tenant isolation rules
│   │   ├── crm_svc.go         # Lead qualification & automatic project provisioning
│   │   └── ...
│   │
│   ├── repository/            # Data Access Layer (pgx/v5 connection pool, SQL queries)
│   │   ├── migrations/        # Sequential SQL migration files (0001_init.sql ... 0011_*.sql)
│   │   ├── user_repo.go       # User & role queries
│   │   ├── project_repo.go    # Workspace & task queries
│   │   └── ...
│   │
│   ├── domain/                # Core Entities, Request/Response Structs & Interface Contracts
│   │   └── user.go            # Domain models (User, Project, CreativeRequest, Lead, Invoice, Task)
│   │
│   └── platform/              # Cross-Cutting Infrastructure
│       ├── httpserver/router.go # Chi routes, middleware registration, Swagger documentation
│       └── middleware/        # JWT Auth, RBAC context injection, CORS, structured JSON logger
│
├── api.exe                    # Compiled server binary (Windows)
├── go.mod / go.sum
└── AGENTS.md                  # This manual
```

---

## 🛡️ Multi-Tenant Client Isolation Rules

### Strict Workspace Isolation Rule
- **Client Queries (`GET /projects`)**:
  - The controller inspects `middleware.UserIDFromContext(ctx)` and `middleware.RoleFromContext(ctx)`.
  - When `role == "client"`, the controller **strictly** returns only projects where `p.ClientID != nil && *p.ClientID == uid`.
  - Under no circumstance should `p.ClientID == nil` (unassigned) or other clients' projects be leaked to a client user.
- **Admin Queries**:
  - When `role == "admin"`, all agency projects, leads, and staff metrics are visible.
- **Employee Queries**:
  - When `role == "employee"`, only projects where the staff member is assigned (`p.AssigneeID == uid` or assigned to a child task/brief) are returned.

---

## 🔑 Authentication & Role-Based Access Control (RBAC)

### User Roles:
1. `admin`: Full administrative access to leads, CRM, billing, pricing edits, and team management.
2. `client`: Access restricted to client-owned workspaces, creative brief submissions, and asset reviews.
3. `employee`: Access restricted to assigned tasks, brief execution, asset uploads, and attendance.

### JWT Context Helpers:
- `middleware.UserIDFromContext(r.Context())` &rarr; Returns authenticated `userID` (int64).
- `middleware.RoleFromContext(r.Context())` &rarr; Returns authenticated `role` (string).
- `middleware.EmailFromContext(r.Context())` &rarr; Returns authenticated `email` (string).

---

## 🗄️ Database & Migration Workflow

- All schema modifications **must** be written as sequential SQL files inside `internal/repository/migrations/`.
- To apply migrations:
  ```bash
  go run cmd/migrate/main.go "postgres://velnora:velnora@localhost:5432/velnora?sslmode=disable"
  ```
- Connection pool configured via `pgxpool.New(ctx, databaseURL)` with automatic health-check pings.

---

## 🚫 Crucial Rules for AI Agents

1. **Compilation Validation**:
   - Always run `go build -o api.exe ./cmd/api/main.go` after editing Go code to verify syntax and type safety.
2. **Graceful Error Handling**:
   - Never panic in HTTP handlers. Use `respond.Internal(w, "ContextName", err)` or `respond.BadRequest(w, "error message")`.
3. **Structured Logging**:
   - Use `slog` with JSON output. Do not use raw `fmt.Println` for production error tracking.
4. **SQL Parameterization**:
   - Always use parameterized queries (`$1, $2, $3`) with pgx to prevent SQL injection vulnerabilities.
