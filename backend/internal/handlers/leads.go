package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"

	"nets-logistics-backend/internal/database"
	"nets-logistics-backend/internal/models"
	"nets-logistics-backend/internal/response"
)

// OpenDealBondLookbackDays defines the maximum number of days an unclosed/ongoing deal
// retains affinity to its assigned sales closer. After this window, stale deals expire
// and subsequent requests from the customer enter round-robin rotation.
const OpenDealBondLookbackDays = 60

// InvalidLeadRetention is how long leads marked as invalid are retained before auto-deletion.
const InvalidLeadRetention = 6 * time.Hour

// IsLeadInvalidStatus returns true when either status or crmStatus indicates an invalid lead.
func IsLeadInvalidStatus(status, crmStatus string) bool {
	return strings.EqualFold(strings.TrimSpace(crmStatus), "invalid") ||
		strings.EqualFold(strings.TrimSpace(status), "invalid")
}

// IsLeadClosed checks if a lead represents a closed/finalized/won deal.
func IsLeadClosed(l *models.Lead) bool {
	if l == nil {
		return false
	}
	if l.ClosedAt != nil {
		return true
	}
	st := strings.ToLower(strings.TrimSpace(l.Status))
	crm := strings.ToLower(strings.TrimSpace(l.CrmStatus))
	return crm == "won & paid" || crm == "won" || crm == "converted" || crm == "paid & confirmed" || crm == "paid" ||
		st == "converted" || st == "won" || st == "paid" || st == "paid & confirmed"
}

// FindActiveDealCloser checks if a customer has an ongoing/open deal with an active sales closer.
// If the customer returns after days or weeks to close an open deal, they stay assigned to the same closer.
// Once a deal is won/closed (or expires past the lookback window), the bond is broken, and subsequent
// deals from the customer are rotated to the next sales closer via round-robin.
func FindActiveDealCloser(db *gorm.DB, customerEmail, customerPhone string) string {
	if db == nil {
		return ""
	}

	cleanEmail := strings.TrimSpace(strings.ToLower(customerEmail))
	cleanPhone := strings.TrimSpace(customerPhone)

	hasEmail := cleanEmail != "" && strings.Contains(cleanEmail, "@")
	hasPhone := len(cleanPhone) >= 7 && cleanPhone != "0000000" && !strings.EqualFold(cleanPhone, "n/a")

	if !hasEmail && !hasPhone {
		return ""
	}

	query := db.Model(&models.Lead{}).Where("assigned_to != '' AND assigned_to IS NOT NULL")
	if hasEmail && hasPhone {
		query = query.Where("LOWER(customer_email) = ? OR customer_phone = ?", cleanEmail, cleanPhone)
	} else if hasEmail {
		query = query.Where("LOWER(customer_email) = ?", cleanEmail)
	} else {
		query = query.Where("customer_phone = ?", cleanPhone)
	}

	var lastLead models.Lead
	if err := query.Order("created_at DESC").First(&lastLead).Error; err != nil {
		return ""
	}

	// 1. Bond broken: if the sales closer already closed/won the deal with the customer
	if IsLeadClosed(&lastLead) {
		return ""
	}

	// 2. Open deal bond lookback window (default 60 days) to prevent stale/abandoned leads from locking forever
	lookbackCutoff := time.Now().AddDate(0, 0, -OpenDealBondLookbackDays)
	if lastLead.CreatedAt.Before(lookbackCutoff) {
		return ""
	}

	// 3. Verify the assigned sales closer is still active
	var closer models.User
	if err := db.Where("id = ? AND status = ?", lastLead.AssignedTo, "active").First(&closer).Error; err != nil {
		return ""
	}

	return lastLead.AssignedTo
}

// GetNextRoundRobinCloser selects the active sales closer who was assigned a lead least recently,
// guaranteeing a 100% fair and balanced rotation across all sales closers without streaks.
func GetNextRoundRobinCloser(db *gorm.DB) (string, error) {
	if db == nil {
		return "", fmt.Errorf("database unavailable")
	}

	var closers []models.User
	if err := db.Where("role = ? AND status = ?", "sales_closer", "active").Order("id ASC").Find(&closers).Error; err != nil || len(closers) == 0 {
		// Fallback to any user with role = 'sales_closer' if status is missing
		if err := db.Where("role = ?", "sales_closer").Order("id ASC").Find(&closers).Error; err != nil || len(closers) == 0 {
			return "", fmt.Errorf("no sales closers configured")
		}
	}

	var chosenID string
	var oldestTime *time.Time

	for _, c := range closers {
		var lastLead models.Lead
		err := db.Where("assigned_to = ?", c.ID).Order("created_at DESC").First(&lastLead).Error
		if err != nil {
			// This closer has never received a lead; prioritize immediately
			return c.ID, nil
		}

		if oldestTime == nil || lastLead.CreatedAt.Before(*oldestTime) {
			oldestTime = &lastLead.CreatedAt
			chosenID = c.ID
		}
	}

	if chosenID != "" {
		return chosenID, nil
	}
	return closers[0].ID, nil
}

type LeadHandler struct{}

func NewLeadHandler() *LeadHandler {
	return &LeadHandler{}
}

// Store POST /api/v1/leads
func (h *LeadHandler) Store(w http.ResponseWriter, r *http.Request) {
	var payload map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload provided.")
		return
	}

	// Generate Lead Reference
	randomBytes := make([]byte, 3)
	rand.Read(randomBytes)
	ref := fmt.Sprintf("NETS-LEAD-%s", strings.ToUpper(hex.EncodeToString(randomBytes)))
	if customRef, ok := payload["leadReference"].(string); ok && customRef != "" {
		ref = customRef
	} else if meta, ok := payload["leadMetadata"].(map[string]interface{}); ok {
		if mRef, ok := meta["quoteReferenceNumber"].(string); ok && mRef != "" {
			ref = mRef
		}
	}

	// Parse fields from payload
	cust, _ := payload["customerInformation"].(map[string]interface{})
	journey, _ := payload["journeyInformation"].(map[string]interface{})
	invest, _ := payload["estimatedInvestment"].(map[string]interface{})

	customerName, _ := cust["name"].(string)
	if customerName == "" {
		customerName = "Unknown"
	}
	customerEmail, _ := cust["email"].(string)
	customerPhone, _ := cust["phone"].(string)
	company, _ := cust["company"].(string)
	heardAboutUs, _ := cust["heardAboutUs"].(string)

	journeyType, _ := journey["journeyType"].(string)
	if journeyType == "" {
		journeyType = "One-Way"
	}

	origin, _ := journey["pickupLocation"].(string)
	if origin == "" {
		origin, _ = journey["pickupState"].(string)
	}
	if origin == "" {
		if pickupMap, ok := journey["pickup"].(map[string]interface{}); ok {
			origin, _ = pickupMap["address"].(string)
			if origin == "" {
				origin, _ = pickupMap["displayName"].(string)
			}
		} else if pStr, ok := journey["pickup"].(string); ok {
			origin = pStr
		}
	}
	if origin == "" {
		origin, _ = payload["origin"].(string)
	}

	destination, _ := journey["destinationLocation"].(string)
	if destination == "" {
		destination, _ = journey["destinationState"].(string)
	}
	if destination == "" {
		if destMap, ok := journey["destination"].(map[string]interface{}); ok {
			destination, _ = destMap["address"].(string)
			if destination == "" {
				destination, _ = destMap["displayName"].(string)
			}
		} else if dStr, ok := journey["destination"].(string); ok {
			destination = dStr
		}
	}
	if destination == "" {
		destination, _ = payload["destination"].(string)
	}

	var minEst, maxEst float64
	if v, ok := invest["minimumEstimate"].(float64); ok {
		minEst = v
	}
	if v, ok := invest["maximumEstimate"].(float64); ok {
		maxEst = v
	}
	if v, ok := invest["total"].(float64); ok {
		if minEst == 0 {
			minEst = v
		}
		if maxEst == 0 {
			maxEst = v
		}
	}
	if v, ok := invest["estimatedInvestment"].(float64); ok {
		if minEst == 0 {
			minEst = v
		}
		if maxEst == 0 {
			maxEst = v
		}
	}
	if minEst == 0 && maxEst == 0 {
		if v, ok := payload["estimatedInvestment"].(float64); ok {
			minEst = v
			maxEst = v
		}
	}
	if minEst == 0 && maxEst == 0 {
		if payInfo, ok := payload["paymentInformation"].(map[string]interface{}); ok {
			if v, ok := payInfo["amountPaid"].(float64); ok && v > 0 {
				minEst = v
				maxEst = v
			}
		}
	}

	payloadBytes, _ := json.Marshal(payload)

	status := "pending"
	crmStatus := "New Lead"
	if payInfo, ok := payload["paymentInformation"].(map[string]interface{}); ok {
		if s, ok := payInfo["status"].(string); ok && s != "" {
			status = s
			if s == "paid" || s == "converted" {
				crmStatus = "Won & Paid"
			}
		}
	}

	notes, _ := payload["notes"].(string)

	lead := models.Lead{
		LeadReference:          ref,
		CustomerName:           customerName,
		CustomerEmail:          customerEmail,
		CustomerPhone:          customerPhone,
		Company:                company,
		HeardAboutUs:           heardAboutUs,
		JourneyType:            journeyType,
		Origin:                 origin,
		Destination:            destination,
		EstimatedInvestmentMin: minEst,
		EstimatedInvestmentMax: maxEst,
		Status:                 status,
		CrmStatus:              crmStatus,
		Notes:                  notes,
		PayloadJSON:            string(payloadBytes),
	}

	db := database.DB
	if db != nil {
		// Deal-Cycle Sticky Routing:
		// Check if customer has an ongoing/open deal with an active closer.
		// If the deal was already closed/won (or expired past lookback window), the bond is broken
		// and the lead rotates fairly to the next sales closer via round-robin.
		assignedTo := FindActiveDealCloser(db, customerEmail, customerPhone)
		if assignedTo != "" {
			lead.AssignedTo = assignedTo
		} else {
			if closerID, err := GetNextRoundRobinCloser(db); err == nil && closerID != "" {
				lead.AssignedTo = closerID
			}
		}

		if lead.Status == "paid" || lead.Status == "converted" || lead.CrmStatus == "Won & Paid" {
			now := time.Now()
			lead.ClosedAt = &now
			zeroSec := int64(0)
			lead.CloseTimeSec = &zeroSec
		}
		if IsLeadInvalidStatus(lead.Status, lead.CrmStatus) {
			now := time.Now()
			lead.InvalidAt = &now
		}

		var existingRef models.Lead
		if err := db.Where("lead_reference = ?", ref).First(&existingRef).Error; err == nil {
			// Update existing lead record rather than failing on duplicate key
			existingRef.CustomerName = customerName
			existingRef.CustomerEmail = customerEmail
			existingRef.CustomerPhone = customerPhone
			if company != "" {
				existingRef.Company = company
			}
			if heardAboutUs != "" {
				existingRef.HeardAboutUs = heardAboutUs
			}
			if origin != "" {
				existingRef.Origin = origin
			}
			if destination != "" {
				existingRef.Destination = destination
			}
			if journeyType != "" {
				existingRef.JourneyType = journeyType
			}
			if minEst > 0 || maxEst > 0 {
				existingRef.EstimatedInvestmentMin = minEst
				existingRef.EstimatedInvestmentMax = maxEst
			}
			if status != "" && status != "pending" {
				existingRef.Status = status
			}
			if crmStatus != "" && crmStatus != "New Lead" {
				existingRef.CrmStatus = crmStatus
			}
			if notes != "" {
				existingRef.Notes = notes
			}
			existingRef.PayloadJSON = string(payloadBytes)

			if existingRef.AssignedTo == "" && lead.AssignedTo != "" {
				existingRef.AssignedTo = lead.AssignedTo
			}

			if existingRef.Status == "paid" || existingRef.Status == "converted" || existingRef.CrmStatus == "Won & Paid" {
				now := time.Now()
				existingRef.ClosedAt = &now
				zeroSec := int64(0)
				existingRef.CloseTimeSec = &zeroSec
			}
			if IsLeadInvalidStatus(existingRef.Status, existingRef.CrmStatus) {
				if existingRef.InvalidAt == nil {
					now := time.Now()
					existingRef.InvalidAt = &now
				}
			} else {
				existingRef.InvalidAt = nil
			}

			if err := db.Save(&existingRef).Error; err != nil {
				response.Error(w, http.StatusInternalServerError, fmt.Sprintf("Failed to update lead in DB: %v", err))
				return
			}
			lead = existingRef
		} else {
			if err := db.Create(&lead).Error; err != nil {
				response.Error(w, http.StatusInternalServerError, fmt.Sprintf("Failed to store lead in DB: %v", err))
				return
			}

			// Trigger notification if assigned
			if lead.AssignedTo != "" {
				var user models.User
				if err := db.Where("id = ?", lead.AssignedTo).First(&user).Error; err == nil && user.Email != "" {
					fmt.Printf("=================================================================\n")
					fmt.Printf("[EMAIL NOTIFICATION] To: %s (%s)\n", user.FullName, user.Email)
					fmt.Printf("Subject: New Lead Assigned: %s\n", lead.LeadReference)
					fmt.Printf("Body: Hello %s,\n\nYou have been assigned a new lead (%s) from %s.\nLog in to your dashboard to review it.\n", user.FullName, lead.LeadReference, lead.CustomerName)
					fmt.Printf("=================================================================\n")
				}
			}
		}

		// Auto-create booking if lead was created in won / paid / converted state
		if lead.Status == "paid" || lead.Status == "converted" || lead.CrmStatus == "Won & Paid" {
			var existingCount int64
			db.Model(&models.Booking{}).Where("quote_reference = ?", lead.LeadReference).Count(&existingCount)
			if existingCount == 0 {
				randomBytes := make([]byte, 3)
				rand.Read(randomBytes)
				bRef := fmt.Sprintf("NETS-BK-%s", strings.ToUpper(hex.EncodeToString(randomBytes)))
				totalAmt := lead.EstimatedInvestmentMax
				if totalAmt == 0 {
					totalAmt = lead.EstimatedInvestmentMin
				}
				booking := models.Booking{
					ID:                bRef,
					Reference:         bRef,
					QuoteReference:    lead.LeadReference,
					CustomerName:      lead.CustomerName,
					Pickup:            lead.Origin,
					Destination:       lead.Destination,
					TripType:          lead.JourneyType,
					TotalAmount:       totalAmt,
					PaymentStatus:     "paid",
					OperationalStatus: "confirmed",
					TravelDate:        time.Now(),
					CreatedAt:         time.Now(),
				}
				_ = db.Create(&booking).Error
			}
		}
	}

	leadData := map[string]interface{}{
		"id":            lead.ID,
		"leadId":        ref,
		"leadReference": ref,
		"status":        lead.Status,
		"crmStatus":     lead.CrmStatus,
		"customerName":  customerName,
		"customerEmail": customerEmail,
		"createdAt":     time.Now().Format(time.RFC3339),
	}

	response.JSON(w, http.StatusCreated, map[string]interface{}{
		"message": "Lead created successfully",
		"lead":    leadData,
	})
}

// Index GET /api/v1/leads
func (h *LeadHandler) Index(w http.ResponseWriter, r *http.Request) {
	db := database.DB
	if db == nil {
		response.JSON(w, http.StatusOK, map[string]interface{}{"leads": []models.Lead{}})
		return
	}

	var leads []models.Lead
	query := db.Order("id desc")

	if limitStr := r.URL.Query().Get("limit"); limitStr != "" {
		if limit, err := strconv.Atoi(limitStr); err == nil && limit > 0 {
			query = query.Limit(limit)
		}
	}

	if err := query.Find(&leads).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, fmt.Sprintf("Failed to fetch leads: %v", err))
		return
	}

	for i := range leads {
		if leads[i].PayloadJSON != "" {
			var payloadData interface{}
			if json.Unmarshal([]byte(leads[i].PayloadJSON), &payloadData) == nil {
				leads[i].Payload = payloadData
			}
		}
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"count": len(leads),
		"leads": leads,
	})
}

// findLeadByIDOrRef looks up a lead by numeric primary key ID (only when idOrRef
// parses as an unsigned integer, preventing PostgreSQL SQLSTATE 22P02 type errors)
// or by lead_reference (exact match first, then case-insensitive fallback).
func findLeadByIDOrRef(db *gorm.DB, idOrRef string) (models.Lead, error) {
	var lead models.Lead
	clean := strings.Trim(strings.TrimSpace(idOrRef), "/")
	if db == nil || clean == "" {
		return lead, gorm.ErrRecordNotFound
	}

	if numericID, err := strconv.ParseUint(clean, 10, 64); err == nil {
		err = db.Where("id = ? OR lead_reference = ?", numericID, clean).First(&lead).Error
		return lead, err
	}

	if err := db.Where("lead_reference = ?", clean).First(&lead).Error; err == nil {
		return lead, nil
	}

	err := db.Where("LOWER(lead_reference) = LOWER(?)", clean).First(&lead).Error
	return lead, err
}

// Show GET /api/v1/leads/{id}
func (h *LeadHandler) Show(w http.ResponseWriter, r *http.Request) {
	idStr := strings.Trim(strings.TrimPrefix(r.URL.Path, "/api/v1/leads/"), "/")

	db := database.DB
	if db == nil || idStr == "" {
		response.Error(w, http.StatusNotFound, "Lead not found.")
		return
	}

	lead, err := findLeadByIDOrRef(db, idStr)
	if err != nil {
		response.Error(w, http.StatusNotFound, "Lead not found.")
		return
	}

	if lead.PayloadJSON != "" {
		var payloadData interface{}
		if json.Unmarshal([]byte(lead.PayloadJSON), &payloadData) == nil {
			lead.Payload = payloadData
		}
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"lead": lead,
	})
}

// Update PUT /api/v1/leads/{id}
func (h *LeadHandler) Update(w http.ResponseWriter, r *http.Request) {
	idStr := strings.Trim(strings.TrimPrefix(r.URL.Path, "/api/v1/leads/"), "/")

	db := database.DB
	if db == nil || idStr == "" {
		response.Error(w, http.StatusNotFound, "Lead not found.")
		return
	}

	var body struct {
		Status                 string   `json:"status"`
		CrmStatus              string   `json:"crmStatus"`
		AssignedTo             *string  `json:"assignedTo"`
		Notes                  *string  `json:"notes"`
		CustomerName           *string  `json:"customerName"`
		CustomerEmail          *string  `json:"customerEmail"`
		CustomerPhone          *string  `json:"customerPhone"`
		Origin                 *string  `json:"origin"`
		Destination            *string  `json:"destination"`
		JourneyType            *string  `json:"journeyType"`
		EstimatedInvestmentMin *float64 `json:"estimatedInvestmentMin"`
		EstimatedInvestmentMax *float64 `json:"estimatedInvestmentMax"`
		EstimatedInvestment    *float64 `json:"estimatedInvestment"`
		VehicleName            *string  `json:"vehicleName"`
		Payload                any      `json:"payload"`
		ChangedBy              *string  `json:"changedBy"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	lead, err := findLeadByIDOrRef(db, idStr)
	if err != nil {
		response.Error(w, http.StatusNotFound, "Lead not found.")
		return
	}

	updates := make(map[string]interface{})
	if body.Status != "" {
		lead.Status = body.Status
		updates["status"] = body.Status
	}
	if body.CrmStatus != "" {
		lead.CrmStatus = body.CrmStatus
		updates["crm_status"] = body.CrmStatus
	}

	// 1. Response Time: Record when a sales closer first reaches out (moves status away from 'New Lead')
	if body.CrmStatus != "" && !strings.EqualFold(body.CrmStatus, "New Lead") && lead.FirstContactedAt == nil {
		now := time.Now()
		lead.FirstContactedAt = &now
		updates["first_contacted_at"] = now

		diffSec := int64(now.Sub(lead.CreatedAt).Seconds())
		if diffSec < 0 {
			diffSec = 0
		}
		lead.ResponseTimeSec = &diffSec
		updates["response_time_sec"] = diffSec

		if body.ChangedBy != nil && *body.ChangedBy != "" {
			lead.FirstContactedBy = *body.ChangedBy
			updates["first_contacted_by"] = *body.ChangedBy
			// Auto-assign to the closer taking action if lead was unassigned
			if lead.AssignedTo == "" {
				lead.AssignedTo = *body.ChangedBy
				updates["assigned_to"] = *body.ChangedBy
			}
		}
	}

	// Bi-directional synchronization between CRM Status and Lead Status
	crmWon := strings.EqualFold(body.CrmStatus, "Won & Paid") ||
		strings.EqualFold(body.CrmStatus, "won") ||
		strings.EqualFold(body.CrmStatus, "converted")

	statusWon := strings.EqualFold(body.Status, "converted") ||
		strings.EqualFold(body.Status, "won") ||
		strings.EqualFold(body.Status, "paid")

	// 2. Close Time: Record when the deal is won / converted
	if (crmWon || statusWon) && lead.ClosedAt == nil {
		now := time.Now()
		lead.ClosedAt = &now
		updates["closed_at"] = now

		closeSec := int64(now.Sub(lead.CreatedAt).Seconds())
		if closeSec < 0 {
			closeSec = 0
		}
		lead.CloseTimeSec = &closeSec
		updates["close_time_sec"] = closeSec
	}

	if crmWon && body.Status == "" {
		lead.Status = "converted"
		updates["status"] = "converted"
	}
	if statusWon && body.CrmStatus == "" {
		lead.CrmStatus = "Won & Paid"
		updates["crm_status"] = "Won & Paid"
	}

	// Track when a lead is marked invalid (for 6-hour auto-deletion) and clear if restored.
	if IsLeadInvalidStatus(lead.Status, lead.CrmStatus) {
		if lead.InvalidAt == nil {
			now := time.Now()
			lead.InvalidAt = &now
			updates["invalid_at"] = now
		}
	} else if lead.InvalidAt != nil {
		lead.InvalidAt = nil
		updates["invalid_at"] = gorm.Expr("NULL")
	}

	if body.AssignedTo != nil {
		targetCloser := *body.AssignedTo
		if targetCloser == "auto" || targetCloser == "round-robin" {
			if bondedCloser := FindActiveDealCloser(db, lead.CustomerEmail, lead.CustomerPhone); bondedCloser != "" {
				targetCloser = bondedCloser
			} else if nextCloser, err := GetNextRoundRobinCloser(db); err == nil && nextCloser != "" {
				targetCloser = nextCloser
			}
		}
		lead.AssignedTo = targetCloser
		updates["assigned_to"] = targetCloser
	}
	if body.Notes != nil {
		lead.Notes = *body.Notes
		updates["notes"] = *body.Notes
	}

	if body.EstimatedInvestment != nil {
		price := *body.EstimatedInvestment
		lead.EstimatedInvestmentMin = price
		lead.EstimatedInvestmentMax = price
		updates["estimated_investment_min"] = price
		updates["estimated_investment_max"] = price
	}
	if body.EstimatedInvestmentMin != nil {
		lead.EstimatedInvestmentMin = *body.EstimatedInvestmentMin
		updates["estimated_investment_min"] = *body.EstimatedInvestmentMin
	}
	if body.EstimatedInvestmentMax != nil {
		lead.EstimatedInvestmentMax = *body.EstimatedInvestmentMax
		updates["estimated_investment_max"] = *body.EstimatedInvestmentMax
	}
	if body.CustomerName != nil {
		lead.CustomerName = *body.CustomerName
		updates["customer_name"] = *body.CustomerName
	}
	if body.CustomerEmail != nil {
		lead.CustomerEmail = *body.CustomerEmail
		updates["customer_email"] = *body.CustomerEmail
	}
	if body.CustomerPhone != nil {
		lead.CustomerPhone = *body.CustomerPhone
		updates["customer_phone"] = *body.CustomerPhone
	}
	if body.Origin != nil {
		lead.Origin = *body.Origin
		updates["origin"] = *body.Origin
	}
	if body.Destination != nil {
		lead.Destination = *body.Destination
		updates["destination"] = *body.Destination
	}
	if body.JourneyType != nil {
		lead.JourneyType = *body.JourneyType
		updates["journey_type"] = *body.JourneyType
	}

	// Synchronize PayloadJSON so customer checkout reads new pricing & vehicle
	if body.Payload != nil {
		if b, err := json.Marshal(body.Payload); err == nil {
			lead.PayloadJSON = string(b)
			updates["payload_json"] = string(b)
		}
	} else if body.EstimatedInvestment != nil || body.EstimatedInvestmentMax != nil || body.VehicleName != nil {
		var currentPayload map[string]interface{}
		if lead.PayloadJSON != "" {
			_ = json.Unmarshal([]byte(lead.PayloadJSON), &currentPayload)
		}
		if currentPayload == nil {
			currentPayload = make(map[string]interface{})
		}
		invest, _ := currentPayload["estimatedInvestment"].(map[string]interface{})
		if invest == nil {
			invest = make(map[string]interface{})
		}
		price := lead.EstimatedInvestmentMax
		if price == 0 {
			price = lead.EstimatedInvestmentMin
		}
		invest["total"] = price
		invest["minimumEstimate"] = price
		invest["maximumEstimate"] = price
		if body.VehicleName != nil {
			invest["vehicleName"] = *body.VehicleName
		}
		currentPayload["estimatedInvestment"] = invest
		if b, err := json.Marshal(currentPayload); err == nil {
			lead.PayloadJSON = string(b)
			updates["payload_json"] = string(b)
		}
	}

	if len(updates) > 0 {
		db.Model(&lead).Updates(updates)
	}

	// Auto-create booking when converted or won
	isConverted := strings.EqualFold(lead.Status, "converted") ||
		strings.EqualFold(lead.Status, "won") ||
		strings.EqualFold(lead.Status, "paid") ||
		strings.EqualFold(lead.CrmStatus, "Won & Paid") ||
		strings.EqualFold(lead.CrmStatus, "won") ||
		strings.EqualFold(lead.CrmStatus, "converted")

	if isConverted {
		var existingCount int64
		db.Model(&models.Booking{}).Where("quote_reference = ?", lead.LeadReference).Count(&existingCount)

		if existingCount == 0 {
			randomBytes := make([]byte, 3)
			rand.Read(randomBytes)
			ref := fmt.Sprintf("NETS-BK-%s", strings.ToUpper(hex.EncodeToString(randomBytes)))

			totalAmt := lead.EstimatedInvestmentMax
			if totalAmt == 0 {
				totalAmt = lead.EstimatedInvestmentMin
			}

			paymentStatus := "pending"
			if strings.EqualFold(lead.CrmStatus, "won & paid") || strings.EqualFold(lead.Status, "paid") || strings.EqualFold(lead.Status, "converted") {
				paymentStatus = "paid"
			}

			booking := models.Booking{
				ID:                ref,
				Reference:         ref,
				QuoteReference:    lead.LeadReference,
				CustomerName:      lead.CustomerName,
				Pickup:            lead.Origin,
				Destination:       lead.Destination,
				TripType:          lead.JourneyType,
				TotalAmount:       totalAmt,
				PaymentStatus:     paymentStatus,
				OperationalStatus: "confirmed",
				TravelDate:        time.Now(),
				CreatedAt:         time.Now(),
			}

			if err := db.Create(&booking).Error; err != nil {
				fmt.Printf("Failed to auto-create booking from converted lead: %v\n", err)
			} else {
				fmt.Printf("Successfully created booking %s from lead %s\n", ref, lead.LeadReference)
			}
		}
	}

	// Trigger email notification if a lead was assigned
	if body.AssignedTo != nil && *body.AssignedTo != "" {
		var user models.User
		if err := db.Where("id = ?", *body.AssignedTo).First(&user).Error; err == nil && user.Email != "" {
			// In production, this would use a real SMTP service (e.g. SendGrid, Mailgun, or net/smtp)
			// For now, we simulate sending the email to the console to fulfill the ground rule
			fmt.Printf("=================================================================\n")
			fmt.Printf("[EMAIL NOTIFICATION] To: %s (%s)\n", user.FullName, user.Email)
			fmt.Printf("Subject: New Lead Assigned: %s\n", lead.LeadReference)
			fmt.Printf("Body: Hello %s,\n\nYou have been assigned a new lead (%s) from %s.\nLog in to your dashboard to review it.\n", user.FullName, lead.LeadReference, lead.CustomerName)
			fmt.Printf("=================================================================\n")
		}
	}

	if lead.PayloadJSON != "" {
		var p interface{}
		if json.Unmarshal([]byte(lead.PayloadJSON), &p) == nil {
			lead.Payload = p
		}
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"message": "Lead status updated successfully",
		"lead":    lead,
	})
}

// Delete DELETE /api/v1/leads/{id}
func (h *LeadHandler) Delete(w http.ResponseWriter, r *http.Request) {
	idStr := strings.Trim(strings.TrimPrefix(r.URL.Path, "/api/v1/leads/"), "/")

	db := database.DB
	if db == nil || idStr == "" {
		response.Error(w, http.StatusNotFound, "Lead not found.")
		return
	}

	lead, err := findLeadByIDOrRef(db, idStr)
	if err != nil {
		response.Error(w, http.StatusNotFound, "Lead not found.")
		return
	}

	if err := db.Delete(&lead).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to delete lead")
		return
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"message": "Lead deleted successfully",
	})
}

// AutoAssignUnassigned POST /api/v1/leads/auto-assign
func (h *LeadHandler) AutoAssignUnassigned(w http.ResponseWriter, r *http.Request) {
	db := database.DB
	if db == nil {
		response.Error(w, http.StatusInternalServerError, "Database connection unavailable")
		return
	}

	var unassignedLeads []models.Lead
	if err := db.Where("assigned_to = '' OR assigned_to IS NULL").Order("id ASC").Find(&unassignedLeads).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, fmt.Sprintf("Failed to query unassigned leads: %v", err))
		return
	}

	assignedCount := 0
	for _, l := range unassignedLeads {
		targetCloser := FindActiveDealCloser(db, l.CustomerEmail, l.CustomerPhone)
		if targetCloser == "" {
			if closerID, err := GetNextRoundRobinCloser(db); err == nil && closerID != "" {
				targetCloser = closerID
			}
		}
		if targetCloser != "" {
			db.Model(&l).Update("assigned_to", targetCloser)
			assignedCount++
		}
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"message":       fmt.Sprintf("Successfully auto-assigned %d leads", assignedCount),
		"assignedCount": assignedCount,
	})
}

// CleanupInvalidLeads permanently deletes leads marked invalid whose invalidation
// timestamp (falling back to updated_at for legacy records) is at least maxAge old.
func CleanupInvalidLeads(db *gorm.DB, maxAge time.Duration) (int64, error) {
	if db == nil {
		return 0, fmt.Errorf("database unavailable")
	}

	cutoff := time.Now().Add(-maxAge)
	res := db.Where(
		"(LOWER(crm_status) = ? OR LOWER(status) = ?) AND COALESCE(invalid_at, updated_at) <= ?",
		"invalid", "invalid", cutoff,
	).Delete(&models.Lead{})
	return res.RowsAffected, res.Error
}

// CleanupInvalid POST /api/v1/leads/cleanup-invalid
func (h *LeadHandler) CleanupInvalid(w http.ResponseWriter, r *http.Request) {
	db := database.DB
	if db == nil {
		response.Error(w, http.StatusInternalServerError, "Database connection unavailable")
		return
	}

	deleted, err := CleanupInvalidLeads(db, InvalidLeadRetention)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, fmt.Sprintf("Failed to cleanup invalid leads: %v", err))
		return
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"message":      fmt.Sprintf("Deleted %d expired invalid lead(s)", deleted),
		"deletedCount": deleted,
	})
}

