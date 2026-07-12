# Swagger/OpenAPI Setup Guide

## Files Overview

### Auto-Generated (from code annotations)
- `docs/docs.go` - Generated code that embeds swagger specs
- `docs/swagger.yaml` - OpenAPI 2.0 spec (auto-generated)
- `docs/swagger.json` - JSON version of above
- **Served at**: http://localhost:8080/swagger/index.html

### Manual Reference
- `openapi.yaml` - OpenAPI 3.0 comprehensive spec (manually created)
- Can be viewed at https://editor.swagger.io

## Quick Start

### 1. Start the Server
```powershell
$env:DATABASE_URL="postgres://velnora:velnora@localhost:5432/velnora?sslmode=disable"
$env:JWT_SECRET="testing"
$env:PORT="8080"
go run ./cmd/api
```

### 2. Access Swagger UI
**Interactive Documentation**: http://localhost:8080/swagger/index.html

### 3. Regenerate Docs After Code Changes
```bash
swag init -g cmd/api/main.go --parseInternal
```
*(Note: You can safely ignore any `warning: failed to get package name in dir` warning. To run completely warning-free, you can specify directories explicitly: `swag init -g main.go -d cmd/api,internal/user,internal/crm,internal/project,internal/asset --parseInternal`)*

## Adding Route Documentation

To document handlers with Swagger comments:

```go
// @Summary      Update lead status
// @Description  Update a lead's status (triggers auto-project creation if "won")
// @Tags         CRM
// @Accept       json
// @Produce      json
// @Param        id    path      int64                      true  "Lead ID"
// @Param        body  body      UpdateLeadStatusRequest    true  "Status update"
// @Success      200
// @Failure      400   {object}  Error  "Invalid ID or status"
// @Failure      500   {object}  Error  "Server error"
// @Router       /leads/{id}/status [patch]
func updateLeadStatusHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        // implementation
    }
}
```

## Swagger Annotation Reference

### Function-level annotations
```
// @Summary      Brief description
// @Description  Longer description
// @Tags         DomainName
// @Accept       json|xml|form
// @Produce      json|xml
```

### Parameters
```
// @Param id         path    int64   true   "User ID"
// @Param email      query   string  false  "Search email"
// @Param request    body    Model   true   "Request body"
```

### Responses
```
// @Success 200 {object} User              "Success response"
// @Failure 400 {object} Error             "Bad request"
// @Failure 401                            "Unauthorized"
// @Failure 500 {object} Error             "Server error"
```

### Routes
```
// @Router /users/{id} [get]
// @Router /users [post]
// @Router /users/{id} [patch]
// @Router /users/{id} [delete]
```

### Security
```
// @Security Bearer
```

## Swagger Tool Commands

### Install swag
```bash
go install github.com/swaggo/swag/cmd/swag@latest
```

### Generate documentation
```bash
# From repo root
swag init -g cmd/api/main.go --parseInternal
```
*(Note: If you get a warning about `failed to get package name in dir: ./`, it is because there are no Go files directly in the root directory. This warning is completely harmless and the documentation is still generated successfully. For a warning-free command, use: `swag init -g main.go -d cmd/api,internal/user,internal/crm,internal/project,internal/asset --parseInternal`)*

### Validate OpenAPI spec
```bash
swag fmt
```

## View Generated Files

- **swagger.yaml**: `cat docs/swagger.yaml`
- **swagger.json**: `cat docs/swagger.json`
- Both are OpenAPI 2.0 (Swagger) format

## Integration with router

The docs are served via `http-swagger` package:

```go
import httpSwagger "github.com/swaggo/http-swagger"
import _ "github.com/velnora/velnora-backend/docs"

// In router setup:
r.Get("/swagger/*", httpSwagger.WrapHandler)
```

## Manual OpenAPI 3.0 Reference

For a more comprehensive specification in OpenAPI 3.0 format, see `openapi.yaml`:

- Full schema definitions
- All status codes documented
- Example values
- Security schemes
- Can be imported into API clients (Postman, Insomnia, etc.)

View online: https://editor.swagger.io → Paste content from `openapi.yaml`

## Next Steps

1. Add `@Summary`, `@Description`, `@Tags` to all handlers
2. Add `@Param` for all path/query/body parameters
3. Add `@Success` and `@Failure` for all response codes
4. Run `swag init -g cmd/api/main.go --parseInternal`
5. Check http://localhost:8080/swagger/index.html to preview
6. Commit updated `docs/` folder

## Resources

- Swag Docs: https://github.com/swaggo/swag
- OpenAPI 2.0 Spec: https://swagger.io/specification/v2/
- OpenAPI 3.0 Spec: https://spec.openapis.org/oas/v3.0.3
- Swagger UI: https://swagger.io/tools/swagger-ui/
