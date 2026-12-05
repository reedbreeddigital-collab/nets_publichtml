package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"nets-logistics-backend/internal/database"
	"nets-logistics-backend/internal/models"
	"nets-logistics-backend/internal/response"
)

type RouteSurveyHandler struct{}

func NewRouteSurveyHandler() *RouteSurveyHandler {
	return &RouteSurveyHandler{}
}

// ListBranches GET /api/v1/corporate-branches
func (h *RouteSurveyHandler) ListBranches(w http.ResponseWriter, r *http.Request) {
	if database.DB == nil {
		response.Error(w, http.StatusServiceUnavailable, "Database not connected")
		return
	}

	var branches []models.CorporateBranch
	if err := database.DB.Order("company_name asc, branch_name asc").Find(&branches).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to load corporate branches: "+err.Error())
		return
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"success":  true,
		"branches": branches,
	})
}

// CreateBranch POST /api/v1/corporate-branches
func (h *RouteSurveyHandler) CreateBranch(w http.ResponseWriter, r *http.Request) {
	if database.DB == nil {
		response.Error(w, http.StatusServiceUnavailable, "Database not connected")
		return
	}

	var req struct {
		CompanyName   string  `json:"companyName"`
		BranchName    string  `json:"branchName"`
		BranchAddress string  `json:"branchAddress"`
		BranchLat     float64 `json:"branchLat"`
		BranchLng     float64 `json:"branchLng"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	req.CompanyName = strings.TrimSpace(req.CompanyName)
	req.BranchName = strings.TrimSpace(req.BranchName)
	req.BranchAddress = strings.TrimSpace(req.BranchAddress)

	if req.CompanyName == "" || req.BranchAddress == "" {
		response.Error(w, http.StatusBadRequest, "companyName and branchAddress are required")
		return
	}
	if req.BranchName == "" {
		req.BranchName = "Head Office / Main Branch"
	}

	branch, err := upsertCorporateBranch(req.CompanyName, req.BranchName, req.BranchAddress, req.BranchLat, req.BranchLng)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to save corporate branch: "+err.Error())
		return
	}

	response.JSON(w, http.StatusCreated, map[string]interface{}{
		"success": true,
		"branch":  branch,
	})
}

// Index GET /api/v1/route-surveys
func (h *RouteSurveyHandler) Index(w http.ResponseWriter, r *http.Request) {
	if database.DB == nil {
		response.Error(w, http.StatusServiceUnavailable, "Database not connected")
		return
	}

	query := database.DB.Model(&models.StaffRouteSurvey{})

	if company := strings.TrimSpace(r.URL.Query().Get("company")); company != "" {
		query = query.Where("LOWER(company_name) = ?", strings.ToLower(company))
	}
	if search := strings.TrimSpace(r.URL.Query().Get("search")); search != "" {
		like := "%" + strings.ToLower(search) + "%"
		query = query.Where(
			"LOWER(company_name) LIKE ? OR LOWER(branch_name) LIKE ? OR LOWER(branch_address) LIKE ? OR LOWER(house_address) LIKE ? OR LOWER(staff_name) LIKE ?",
			like, like, like, like, like,
		)
	}

	var surveys []models.StaffRouteSurvey
	if err := query.Order("created_at desc").Find(&surveys).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch route surveys: "+err.Error())
		return
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"success": true,
		"surveys": surveys,
	})
}

// Store POST /api/v1/route-surveys
func (h *RouteSurveyHandler) Store(w http.ResponseWriter, r *http.Request) {
	if database.DB == nil {
		response.Error(w, http.StatusServiceUnavailable, "Database not connected")
		return
	}

	var req struct {
		CompanyName   string  `json:"companyName"`
		BranchName    string  `json:"branchName"`
		BranchAddress string  `json:"branchAddress"`
		BranchLat     float64 `json:"branchLat"`
		BranchLng     float64 `json:"branchLng"`
		HouseAddress  string  `json:"houseAddress"`
		HouseLat      float64 `json:"houseLat"`
		HouseLng      float64 `json:"houseLng"`
		StaffName     string  `json:"staffName"`
		StaffEmail    string  `json:"staffEmail"`
		StaffPhone    string  `json:"staffPhone"`
		Department    string  `json:"department"`
		ShiftWindow   string  `json:"shiftWindow"`
		ReturnTime    string  `json:"returnTime"`
		Notes         string  `json:"notes"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	req.CompanyName = strings.TrimSpace(req.CompanyName)
	req.BranchName = strings.TrimSpace(req.BranchName)
	req.BranchAddress = strings.TrimSpace(req.BranchAddress)
	req.HouseAddress = strings.TrimSpace(req.HouseAddress)
	req.StaffName = strings.TrimSpace(req.StaffName)

	if req.CompanyName == "" || req.BranchAddress == "" || req.HouseAddress == "" || req.StaffName == "" {
		response.Error(w, http.StatusBadRequest, "companyName, branchAddress, houseAddress, and staffName are required")
		return
	}
	if req.BranchName == "" {
		req.BranchName = "Main Branch"
	}

	// Ensure the company + branch is saved in the selectable directory for future staff
	_, _ = upsertCorporateBranch(req.CompanyName, req.BranchName, req.BranchAddress, req.BranchLat, req.BranchLng)

	surveyRef := fmt.Sprintf("NETS-RS-%d", time.Now().UnixNano()/1e6)
	survey := models.StaffRouteSurvey{
		SurveyRef:     surveyRef,
		CompanyName:   req.CompanyName,
		BranchName:    req.BranchName,
		BranchAddress: req.BranchAddress,
		BranchLat:     req.BranchLat,
		BranchLng:     req.BranchLng,
		HouseAddress:  req.HouseAddress,
		HouseLat:      req.HouseLat,
		HouseLng:      req.HouseLng,
		StaffName:     req.StaffName,
		StaffEmail:    strings.TrimSpace(req.StaffEmail),
		StaffPhone:    strings.TrimSpace(req.StaffPhone),
		Department:    strings.TrimSpace(req.Department),
		ShiftWindow:   strings.TrimSpace(req.ShiftWindow),
		ReturnTime:    strings.TrimSpace(req.ReturnTime),
		Notes:         strings.TrimSpace(req.Notes),
	}

	if err := database.DB.Create(&survey).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to save route survey: "+err.Error())
		return
	}

	response.JSON(w, http.StatusCreated, map[string]interface{}{
		"success": true,
		"survey":  survey,
	})
}

// Delete DELETE /api/v1/route-surveys/{id}
func (h *RouteSurveyHandler) Delete(w http.ResponseWriter, r *http.Request) {
	if database.DB == nil {
		response.Error(w, http.StatusServiceUnavailable, "Database not connected")
		return
	}

	parts := strings.Split(strings.TrimSuffix(r.URL.Path, "/"), "/")
	idStr := parts[len(parts)-1]
	id, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid survey ID")
		return
	}

	if err := database.DB.Delete(&models.StaffRouteSurvey{}, id).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to delete route survey: "+err.Error())
		return
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"success": true,
	})
}

func upsertCorporateBranch(companyName, branchName, branchAddress string, lat, lng float64) (*models.CorporateBranch, error) {
	var existing models.CorporateBranch
	err := database.DB.Where(
		"LOWER(company_name) = ? AND (LOWER(branch_name) = ? OR LOWER(branch_address) = ?)",
		strings.ToLower(companyName),
		strings.ToLower(branchName),
		strings.ToLower(branchAddress),
	).First(&existing).Error

	if err == nil {
		return &existing, nil
	}

	branch := models.CorporateBranch{
		CompanyName:   companyName,
		BranchName:    branchName,
		BranchAddress: branchAddress,
		BranchLat:     lat,
		BranchLng:     lng,
	}
	if err := database.DB.Create(&branch).Error; err != nil {
		return nil, err
	}
	return &branch, nil
}
