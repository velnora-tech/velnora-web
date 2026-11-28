# Velnora Backend (MVP)

Agency management platform backend built with Go, PostgreSQL, and chi router.

## Architecture

**Domain-driven 4-layer pattern per domain:**
- **Model**: Struct definitions
- **Repository**: Database access (plain SQL with pgx)
- **Service**: Business logic
- **Handler**: HTTP endpoints

**Domains:**
1. **User**: Authentication (signup, login, JWT)
2. **CRM**: Lead management (create, list, update status)
3. **Project**: Project & task management (create on lead-won, list, tasks)
4. **Asset**: File uploads with status workflow (upload, list, approve/reject)

## Local Development

### Prerequisites
- Docker & Docker Compose
- Go 1.20+
- PostgreSQL 16

### API Documentation

**Swagger/OpenAPI Documentation (Auto-generated):**
- **Interactive UI**: http://localhost:8080/swagger/index.html (once server is running)
- **Spec File**: `docs/swagger.yaml` (auto-generated from code annotations)
- **JSON Version**: `docs/swagger.json` (same spec in JSON format)
- **Regenerate**: Run `swag init -g cmd/api/main.go --parseInternal` after adding route handler annotations

**Manual OpenAPI Specification:**
- **File**: `openapi.yaml` (comprehensive spec with all endpoints documented)
- **View online**: https://editor.swagger.io → File → Paste YAML → paste `openapi.yaml` content
- **Note**: This is the detailed reference spec with all request/response schemas

**Note**: To auto-generate complete endpoint documentation, add `// @Router` comments to handler functions. For now, use `openapi.yaml` as the authoritative spec, or view the interactive UI at `/swagger/index.html` after server starts.

### Setup

1. **Start database:**
```bash
docker-compose up -d
```

2. **Set environment variables:**
```bash
export DATABASE_URL="postgres://velnora:velnora@localhost:5432/velnora?sslmode=disable"
export JWT_SECRET="your-secret-key-here"
export PORT="8080"
export S3_BUCKET="velnora-assets"  # optional, for S3 stub
```

$env:DATABASE_URL="postgres://velnora:velnora@localhost:5432/velnora?sslmode=disable"
$env:JWT_SECRET="your-secret-key-here"
$env:PORT="8080"
$env:S3_BUCKET="velnora-assets"

3. **Apply migrations:**

We provide migration helper scripts to execute all SQL files sequentially:
*   **On Windows (PowerShell):**
    ```powershell
    .\run-migrations.ps1
    ```
*   **On macOS/Linux (Bash):**
    ```bash
    chmod +x run-migrations.sh
    ./run-migrations.sh
    ```

4. **Run API:**
```bash

go run ./cmd/api
```

Server starts on http://localhost:8080

## API Routes

### Health Check
```
GET /health
Response: 200 OK
{
  "status": "ok"
}
```

### User Domain - Authentication

**POST /auth/signup**
- Register a new user
- Status: 201 Created | 400 Bad Request | 500 Server Error
- Body: `{"email":"user@example.com","password":"secret","name":"John Doe","role":"team|client"}`
- Response: User object with ID, created_at

**POST /auth/login**
- Login and receive JWT token (24hr expiry)
- Status: 200 OK | 400 Bad Request | 401 Unauthorized | 500 Server Error
- Body: `{"email":"user@example.com","password":"secret"}`
- Response: `{"token":"eyJhbGc..."}`

**GET /me** *(Protected)*
- Get authenticated user profile
- Status: 200 OK | 401 Unauthorized | 404 Not Found
- Header: `Authorization: Bearer <token>`
- Response: User object

### CRM Domain - Lead Management

**GET /leads**
- List all leads (newest first)
- Status: 200 OK | 500 Server Error
- Response: Array of Lead objects

**POST /leads**
- Create a new lead
- Status: 201 Created | 400 Bad Request | 500 Server Error
- Body: `{"name":"Alice Smith","email":"alice@company.com","company":"Acme Inc"}`
- Response: Lead object with ID, created_at, status=new

**PATCH /leads/{id}/status**
- Update lead status (new → contacted → proposal → won/lost)
- Status: 200 OK | 400 Bad Request | 404 Not Found | 500 Server Error
- Body: `{"status":"won|lost|contacted|proposal"}`
- Response: 200 OK (no body)
- **Note**: Setting status to "won" auto-creates a project named "{company} - {lead_name}"

### Project Domain - Project & Task Management

**GET /projects**
- List all projects (newest first)
- Status: 200 OK | 500 Server Error
- Response: Array of Project objects

**GET /projects/{id}**
- Get a specific project by ID
- Status: 200 OK | 400 Bad Request | 404 Not Found
- Response: Project object with phase=onboarding|strategy|execution|reporting, status=active|completed

**POST /projects/{id}/tasks**
- Add a task to a project
- Status: 201 Created | 400 Bad Request | 500 Server Error
- Body: `{"title":"Setup infrastructure"}`
- Response: Task object with ID, status=todo, created_at

**PATCH /tasks/{id}/status**
- Update task status (todo → in_progress → done)
- Status: 200 OK | 400 Bad Request | 500 Server Error
- Body: `{"status":"todo|in_progress|done"}`
- Response: 200 OK (no body)

### Asset Domain - File Management

**POST /projects/{projectID}/assets**
- Upload a file to a project
- Status: 201 Created | 400 Bad Request | 500 Server Error
- Body: multipart/form-data with field `file`
- Response: Asset object with ID, status=pending, created_at

**GET /projects/{projectID}/assets**
- List all assets for a project (newest first)
- Status: 200 OK | 500 Server Error
- Response: Array of Asset objects

**PATCH /assets/{id}/status**
- Update asset status (pending → approved|rejected)
- Status: 200 OK | 400 Bad Request | 500 Server Error
- Body: `{"status":"approved|rejected"}`
- Response: 200 OK (no body)
- **Note**: Status change triggers console notification

## Example Workflows

### 1. Create User & Login
```bash
# Signup
curl -X POST http://localhost:8080/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"pass123","name":"Bob","role":"team"}'

# Login
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"pass123"}'

# Get profile (with token from login response)
curl http://localhost:8080/me \
  -H "Authorization: Bearer <token>"
```

### 2. Manage Leads
```bash
# Create lead
curl -X POST http://localhost:8080/leads \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@acme.com","company":"Acme Inc"}'

# List leads
curl http://localhost:8080/leads

# Mark lead as won (auto-creates project)
curl -X PATCH http://localhost:8080/leads/1/status \
  -H "Content-Type: application/json" \
  -d '{"status":"won"}'
```

### 3. Manage Projects & Tasks
```bash
# List projects
curl http://localhost:8080/projects

# Get project details
curl http://localhost:8080/projects/1

# Add task to project
curl -X POST http://localhost:8080/projects/1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Implement auth"}'

# Update task status
curl -X PATCH http://localhost:8080/tasks/1/status \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress"}'
```

### 4. Upload & Approve Assets
```bash
# Upload file
curl -X POST http://localhost:8080/projects/1/assets \
  -F "file=@design.pdf"

# List assets
curl http://localhost:8080/projects/1/assets

# Approve asset
curl -X PATCH http://localhost:8080/assets/1/status \
  -H "Content-Type: application/json" \
  -d '{"status":"approved"}'
```

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | - | PostgreSQL connection string |
| `JWT_SECRET` | Yes | - | Secret key for JWT signing |
| `PORT` | No | 8080 | HTTP server port |
| `S3_BUCKET` | No | - | AWS S3 bucket name (for future S3 implementation) |
| `DISCORD_WORKFLOW_WEBHOOK_URL` | No | - | Secret URL for a Discord workflow channel |
| `SUPER_ADMIN_USER_ID` | No | - | Positive database ID of the admin who manages reporting lines and phase owners |

## Database Schema

### Migrations
- `0001_create_users.sql`: Users table
- `0002_create_clients.sql`: Clients table (for future use)
- `0003_create_leads.sql`: Leads table
- `0004_create_projects.sql`: Projects table
- `0005_create_tasks.sql`: Tasks table
- `0006_create_assets.sql`: Assets table

### Key Relationships
- Lead → Project (1:many, auto-created on "won")
- Project → Task (1:many)
- Project → Asset (1:many)

## Error Handling

All endpoints return standard HTTP status codes:
- **200 OK**: Successful read/update
- **201 Created**: Successful creation
- **400 Bad Request**: Invalid input/ID format
- **401 Unauthorized**: Missing/invalid JWT token
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Database/server error with details logged

Errors are logged with context at server startup/handlers.

## Storage Implementations

**Local Storage** (default):
- Files saved to `./uploads` directory
- Enabled by default

**S3 Storage** (stub):
- Interface implemented, functionality not yet implemented
- Can be enabled by configuration

## Notifications

**Console Notifier** (default):
- Logs notifications to stdout
- Triggered on asset upload and status changes
- Format: `[NOTIFICATION] to: email, subject: ..., body: ...`

### Discord workflow updates

1. In Discord, open the staff channel's settings and choose **Integrations → Webhooks → New Webhook**.
2. Set `DISCORD_WORKFLOW_WEBHOOK_URL` in the backend environment. On Render, use **velnora-backend → Environment**, then deploy this backend version. For local development, use the ignored backend `.env` and restart the API.
3. Save a project phase change or creative brief progress update in the admin console and confirm that the event appears in the channel.

Authenticated admin actions can post project creation, assignments, status, phase and delivery date changes, task creation and status changes, creative brief creation, assignment, progress, status or deletion, and asset review status changes. Creative briefs can move through Designing, In development, In review, and Completed. Messages include record IDs, changed workflow values, and a link to the admin console. Brief contents, client names and contact details, budgets, and files stay in VELNORA.

The backend queues new changes in PostgreSQL when the webhook is configured. Pending events survive restarts and are retried after delivery errors. A retry can occasionally duplicate a message if Discord received it before the backend could confirm delivery. Existing history is left in the admin console.
- Slack integration

## Testing the API

Use PowerShell with `Invoke-RestMethod` or curl:

```powershell
# PowerShell examples
$body = @{email="test@example.com"; password="secret"; name="Test"; role="team"} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:8080/auth/signup -ContentType 'application/json' -Body $body

# With token
$token = "your-jwt-token"
Invoke-RestMethod -Uri http://localhost:8080/me -Headers @{Authorization="Bearer $token"}
```

## Development Notes

- **Database Queries**: All via plain SQL with pgx (no ORM)
- **Context**: All service/repo methods use context.Context for cancellation
- **Error Wrapping**: All errors wrapped with fmt.Errorf for context
- **JSON**: Struct tags define database (db) and JSON (json) field names
- **Auth**: JWT with 24-hour expiry, role-based (team/client)
- **NULL Handling**: Nullable foreign keys use `*int64` pointers

### Updating Swagger Documentation

To add route-specific documentation to auto-generated swagger docs:

```go
// Add comments above handler functions:
// @Summary Create a new lead
// @Description Create a new lead in the CRM
// @Tags CRM
// @Accept json
// @Produce json
// @Param request body CreateLeadRequest true "Lead details"
// @Success 201 {object} Lead
// @Failure 400 {object} Error
// @Router /leads [post]
func createLeadHandler(svc *Service) http.HandlerFunc {
    // handler implementation
}
```

Then regenerate docs:
```bash
swag init -g cmd/api/main.go --parseInternal
```

This updates `docs/swagger.yaml` and `docs/swagger.json` which are automatically served at `/swagger/index.html`.

## Future Enhancements

- [ ] S3 asset storage implementation
- [ ] Email notifications
- [ ] Webhook notifications
- [ ] Rate limiting
- [ ] Request validation middleware
- [ ] CORS middleware
- [ ] Comprehensive logging (structured)
- [ ] Database transaction support
- [ ] Pagination for list endpoints
- [ ] Search/filter capabilities
- [ ] API versioning


### Staff hierarchy and assignment workflow

1. Use an active database-backed admin for the owner. If the only current admin is the legacy environment login (user ID 0), create a staff account through HR, then have the database operator promote that specific account to the admin role. Set the backend's SUPER_ADMIN_USER_ID to that account's positive users.id and sign in with its own credentials.
2. In **Admin → Staff hierarchy**, set the founder as top level, the co-founder under the founder, and department heads under the co-founder. Set each employee's manager to their department head. Titles and reporting lines can be edited later. Grant admin access from the same screen. A promoted user signs in again to refresh their role.
3. Assign an active owner to each phase. In **Assignment workflow**, an admin starts an eligible brief in Client contact. The phase owner completes the current phase to move the same brief to the next owner. During Design, the client must approve the submitted design in their Creative briefs workspace before the design owner can hand it off.
4. Employee workspaces show managed briefs assigned to them or their reporting team. Managers can see their branch, and phase owners can allocate briefs within theirs. The original brief, attachments, discussions, and history follow the assignment. Progress starts at zero for the incoming phase.
