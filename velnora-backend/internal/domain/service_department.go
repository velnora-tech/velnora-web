package domain

type ServiceDepartment struct {
	ID           int64    `json:"id"`
	Name         string   `json:"name"`
	Pillar       string   `json:"pillar"`
	Scope        string   `json:"scope"`
	Deliverables []string `json:"deliverables"`
	Fulfillment  string   `json:"fulfillment"`
	Icon         string   `json:"icon"`
	SortOrder    int32    `json:"sort_order"`
	Published    bool     `json:"published"`
}
