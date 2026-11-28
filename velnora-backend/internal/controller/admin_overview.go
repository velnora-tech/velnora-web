package controller

import (
	"net/http"

	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

// AdminOverview serves the projects and recent briefs used by the admin overview.
func AdminOverview(projects domain.ProjectService, briefs domain.CreativeRequestService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		projectList, err := projects.ListProjects(r.Context())
		if err != nil {
			respond.Internal(w, "AdminOverview projects", err)
			return
		}
		requestList, _, err := briefs.ListRequests(r.Context(), &domain.CreativeRequestFilter{Limit: 50})
		if err != nil {
			respond.Internal(w, "AdminOverview briefs", err)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		respond.OK(w, map[string]any{"projects": projectList, "requests": requestList})
	}
}
