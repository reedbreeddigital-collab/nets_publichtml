package handlers

import (
	"bytes"
	"crypto/rand"
	"crypto/sha1"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"strconv"
	"strings"
	"time"

	"nets-logistics-backend/internal/config"
	"nets-logistics-backend/internal/database"
	"nets-logistics-backend/internal/models"
	"nets-logistics-backend/internal/response"
)

type BlogHandler struct {
	cfg *config.Config
}

func NewBlogHandler(cfg *config.Config) *BlogHandler {
	return &BlogHandler{cfg: cfg}
}

func generateID(prefix string) string {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	return prefix + "_" + hex.EncodeToString(b)
}

// ----------------------------------------------------------------------------
// POSTS
// ----------------------------------------------------------------------------

func (h *BlogHandler) GetPosts(w http.ResponseWriter, r *http.Request) {
	var posts []models.BlogPost
	if err := database.DB.Preload("Comments").Order("created_at desc").Find(&posts).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch posts")
		return
	}

	// Fetch categories to resolve category names
	var categories []models.BlogCategory
	catMap := make(map[string]string)
	if err := database.DB.Find(&categories).Error; err == nil {
		for _, c := range categories {
			catMap[c.ID] = c.Name
		}
	}

	for i := range posts {
		if posts[i].CategoryID != nil {
			if name, ok := catMap[*posts[i].CategoryID]; ok {
				posts[i].Category = name
			}
		}

		var tagNames []string
		database.DB.Raw("SELECT t.name FROM blog_tags t JOIN blog_post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = ?", posts[i].ID).Scan(&tagNames)
		posts[i].Tags = strings.Join(tagNames, ", ")
	}

	response.JSON(w, http.StatusOK, posts)
}

func (h *BlogHandler) GetPostBySlug(w http.ResponseWriter, r *http.Request, slug string) {
	var post models.BlogPost
	if err := database.DB.Preload("Comments").Where("slug = ? OR id = ?", slug, slug).First(&post).Error; err != nil {
		response.Error(w, http.StatusNotFound, "Post not found")
		return
	}

	if post.CategoryID != nil {
		var cat models.BlogCategory
		if err := database.DB.Where("id = ?", *post.CategoryID).First(&cat).Error; err == nil {
			post.Category = cat.Name
		}
	}

	var tagNames []string
	database.DB.Raw("SELECT t.name FROM blog_tags t JOIN blog_post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = ?", post.ID).Scan(&tagNames)
	post.Tags = strings.Join(tagNames, ", ")

	response.JSON(w, http.StatusOK, post)
}

func (h *BlogHandler) CreatePost(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Title      string  `json:"title"`
		Slug       string  `json:"slug"`
		Excerpt    string  `json:"excerpt"`
		Content    string  `json:"content"`
		CoverImage *string `json:"cover_image"`
		AuthorID   string  `json:"author_id"`
		Author     string  `json:"author"`
		CategoryID *string `json:"category_id"`
		Status     string  `json:"status"`
		Tags       string  `json:"tags"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if input.Title == "" {
		response.Error(w, http.StatusBadRequest, "Title is required")
		return
	}

	if input.Slug == "" {
		cleaned := strings.ToLower(input.Title)
		cleaned = strings.ReplaceAll(cleaned, " ", "-")
		cleaned = strings.Map(func(r rune) rune {
			if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '-' {
				return r
			}
			return -1
		}, cleaned)
		input.Slug = cleaned + "-" + generateID("")[1:]
	}

	authorName := input.Author
	if authorName == "" {
		authorName = "NETS Team"
	}

	status := input.Status
	if status == "" {
		status = "PUBLISHED"
	}

	post := models.BlogPost{
		ID:         generateID("post"),
		Title:      input.Title,
		Slug:       input.Slug,
		Excerpt:    input.Excerpt,
		Content:    input.Content,
		CoverImage: input.CoverImage,
		AuthorID:   input.AuthorID,
		Author:     authorName,
		CategoryID: input.CategoryID,
		Status:     status,
		CreatedAt:  time.Now(),
		UpdatedAt:  time.Now(),
	}

	if post.Status == "PUBLISHED" {
		now := time.Now()
		post.PublishedAt = &now
	}

	if err := database.DB.Create(&post).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to create post: "+err.Error())
		return
	}

	syncTags(post.ID, input.Tags)
	post.Tags = input.Tags

	response.JSON(w, http.StatusCreated, post)
}

func (h *BlogHandler) UpdatePost(w http.ResponseWriter, r *http.Request) {
	var input struct {
		ID         string  `json:"id"`
		Title      string  `json:"title"`
		Slug       string  `json:"slug"`
		Excerpt    string  `json:"excerpt"`
		Content    string  `json:"content"`
		CoverImage *string `json:"cover_image"`
		AuthorID   string  `json:"author_id"`
		Author     string  `json:"author"`
		CategoryID *string `json:"category_id"`
		Status     string  `json:"status"`
		Tags       string  `json:"tags"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if input.ID == "" {
		response.Error(w, http.StatusBadRequest, "Post ID is required")
		return
	}

	var post models.BlogPost
	if err := database.DB.First(&post, "id = ?", input.ID).Error; err != nil {
		response.Error(w, http.StatusNotFound, "Post not found")
		return
	}

	if input.Title != "" {
		post.Title = input.Title
	}
	if input.Slug != "" {
		post.Slug = input.Slug
	}
	post.Excerpt = input.Excerpt
	post.Content = input.Content
	post.CoverImage = input.CoverImage
	if input.Author != "" {
		post.Author = input.Author
	}
	if input.AuthorID != "" {
		post.AuthorID = input.AuthorID
	}
	post.CategoryID = input.CategoryID
	if input.Status != "" {
		if post.Status != "PUBLISHED" && input.Status == "PUBLISHED" && post.PublishedAt == nil {
			now := time.Now()
			post.PublishedAt = &now
		}
		post.Status = input.Status
	}
	post.UpdatedAt = time.Now()

	if err := database.DB.Save(&post).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to update post")
		return
	}

	syncTags(post.ID, input.Tags)
	post.Tags = input.Tags

	response.JSON(w, http.StatusOK, post)
}

func (h *BlogHandler) DeletePost(w http.ResponseWriter, r *http.Request, id string) {
	if id == "" {
		response.Error(w, http.StatusBadRequest, "ID is required")
		return
	}
	database.DB.Exec("DELETE FROM blog_post_tags WHERE post_id = ?", id)
	database.DB.Exec("DELETE FROM blog_comments WHERE post_id = ?", id)
	if err := database.DB.Where("id = ?", id).Delete(&models.BlogPost{}).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to delete post")
		return
	}
	response.JSON(w, http.StatusOK, map[string]string{"message": "Post deleted successfully"})
}

// ----------------------------------------------------------------------------
// CATEGORIES
// ----------------------------------------------------------------------------

func (h *BlogHandler) GetCategories(w http.ResponseWriter, r *http.Request) {
	var categories []models.BlogCategory
	if err := database.DB.Order("name asc").Find(&categories).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch categories")
		return
	}
	response.JSON(w, http.StatusOK, categories)
}

func (h *BlogHandler) CreateCategory(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Name string `json:"name"`
		Slug string `json:"slug"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if input.Name == "" {
		response.Error(w, http.StatusBadRequest, "Category name is required")
		return
	}

	if input.Slug == "" {
		input.Slug = strings.ToLower(strings.ReplaceAll(input.Name, " ", "-"))
	}

	category := models.BlogCategory{
		ID:        generateID("cat"),
		Name:      input.Name,
		Slug:      input.Slug,
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	if err := database.DB.Create(&category).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to create category (slug may already exist)")
		return
	}

	response.JSON(w, http.StatusCreated, category)
}

func (h *BlogHandler) DeleteCategory(w http.ResponseWriter, r *http.Request, id string) {
	if id == "" {
		response.Error(w, http.StatusBadRequest, "ID is required")
		return
	}
	if err := database.DB.Where("id = ?", id).Delete(&models.BlogCategory{}).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to delete category")
		return
	}
	response.JSON(w, http.StatusOK, map[string]string{"message": "Category deleted successfully"})
}

// ----------------------------------------------------------------------------
// TAGS
// ----------------------------------------------------------------------------

func (h *BlogHandler) GetTags(w http.ResponseWriter, r *http.Request) {
	var tags []models.BlogTag
	if err := database.DB.Order("name asc").Find(&tags).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch tags")
		return
	}
	response.JSON(w, http.StatusOK, tags)
}

func (h *BlogHandler) CreateTag(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Name string `json:"name"`
		Slug string `json:"slug"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if input.Name == "" {
		response.Error(w, http.StatusBadRequest, "Tag name is required")
		return
	}

	if input.Slug == "" {
		input.Slug = strings.ToLower(strings.ReplaceAll(input.Name, " ", "-"))
	}

	tag := models.BlogTag{
		ID:        generateID("tag"),
		Name:      input.Name,
		Slug:      input.Slug,
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	if err := database.DB.Create(&tag).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to create tag (slug may already exist)")
		return
	}

	response.JSON(w, http.StatusCreated, tag)
}

func (h *BlogHandler) DeleteTag(w http.ResponseWriter, r *http.Request, id string) {
	if id == "" {
		response.Error(w, http.StatusBadRequest, "ID is required")
		return
	}
	database.DB.Exec("DELETE FROM blog_post_tags WHERE tag_id = ?", id)
	if err := database.DB.Where("id = ?", id).Delete(&models.BlogTag{}).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to delete tag")
		return
	}
	response.JSON(w, http.StatusOK, map[string]string{"message": "Tag deleted successfully"})
}

// ----------------------------------------------------------------------------
// COMMENTS
// ----------------------------------------------------------------------------

func (h *BlogHandler) GetComments(w http.ResponseWriter, r *http.Request) {
	var comments []models.BlogComment
	if err := database.DB.Order("created_at desc").Find(&comments).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch comments")
		return
	}
	response.JSON(w, http.StatusOK, comments)
}

func (h *BlogHandler) CreateComment(w http.ResponseWriter, r *http.Request) {
	var input struct {
		PostID   string  `json:"post_id"`
		Content  string  `json:"content"`
		Name     string  `json:"name"`
		Email    string  `json:"email"`
		ParentID *string `json:"parent_id"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if input.PostID == "" || strings.TrimSpace(input.Content) == "" || strings.TrimSpace(input.Name) == "" {
		response.Error(w, http.StatusBadRequest, "Post ID, Name, and Content are required")
		return
	}

	comment := models.BlogComment{
		ID:        generateID("cmt"),
		PostID:    input.PostID,
		UserName:  input.Name,
		UserEmail: input.Email,
		Content:   input.Content,
		Status:    "APPROVED",
		ParentID:  input.ParentID,
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	if err := database.DB.Create(&comment).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to save comment")
		return
	}

	response.JSON(w, http.StatusCreated, comment)
}

func (h *BlogHandler) UpdateCommentStatus(w http.ResponseWriter, r *http.Request) {
	var input struct {
		ID     string `json:"id"`
		Status string `json:"status"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if input.ID == "" || input.Status == "" {
		response.Error(w, http.StatusBadRequest, "ID and Status are required")
		return
	}

	if err := database.DB.Model(&models.BlogComment{}).Where("id = ?", input.ID).Update("status", input.Status).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to update comment status")
		return
	}

	response.JSON(w, http.StatusOK, map[string]string{"message": "Comment status updated"})
}

func (h *BlogHandler) DeleteComment(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Query().Get("id")
	if id == "" {
		response.Error(w, http.StatusBadRequest, "ID is required")
		return
	}

	if err := database.DB.Where("id = ? OR parent_id = ?", id, id).Delete(&models.BlogComment{}).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to delete comment")
		return
	}

	response.JSON(w, http.StatusOK, map[string]string{"message": "Comment deleted"})
}

// ----------------------------------------------------------------------------
// SUBSCRIBERS
// ----------------------------------------------------------------------------

func (h *BlogHandler) GetSubscribers(w http.ResponseWriter, r *http.Request) {
	var subs []models.NewsletterSubscriber
	if err := database.DB.Order("created_at desc").Find(&subs).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch subscribers")
		return
	}
	response.JSON(w, http.StatusOK, subs)
}

func (h *BlogHandler) SubscribeNewsletter(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email string `json:"email"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	email := strings.TrimSpace(strings.ToLower(input.Email))
	if email == "" || !strings.Contains(email, "@") {
		response.Error(w, http.StatusBadRequest, "Valid email is required")
		return
	}

	var existing models.NewsletterSubscriber
	if err := database.DB.Where("email = ?", email).First(&existing).Error; err == nil {
		response.JSON(w, http.StatusOK, map[string]string{"message": "Already subscribed"})
		return
	}

	sub := models.NewsletterSubscriber{
		ID:        generateID("sub"),
		Email:     email,
		Status:    "ACTIVE",
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	if err := database.DB.Create(&sub).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to subscribe")
		return
	}

	response.JSON(w, http.StatusCreated, sub)
}

func (h *BlogHandler) DeleteSubscriber(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Query().Get("id")
	if id == "" {
		response.Error(w, http.StatusBadRequest, "ID is required")
		return
	}

	if err := database.DB.Where("id = ?", id).Delete(&models.NewsletterSubscriber{}).Error; err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to delete subscriber")
		return
	}

	response.JSON(w, http.StatusOK, map[string]string{"message": "Subscriber deleted"})
}

// ----------------------------------------------------------------------------
// HELPERS
// ----------------------------------------------------------------------------

func syncTags(postID string, tagsStr string) {
	database.DB.Exec("DELETE FROM blog_post_tags WHERE post_id = ?", postID)
	if tagsStr == "" {
		return
	}

	tags := strings.Split(tagsStr, ",")
	for _, t := range tags {
		t = strings.TrimSpace(t)
		if t == "" {
			continue
		}
		slug := strings.ToLower(strings.ReplaceAll(t, " ", "-"))
		var tag models.BlogTag
		if err := database.DB.Where("slug = ?", slug).First(&tag).Error; err != nil {
			tag = models.BlogTag{
				ID:        generateID("tag"),
				Name:      t,
				Slug:      slug,
				CreatedAt: time.Now(),
				UpdatedAt: time.Now(),
			}
			database.DB.Create(&tag)
		}
		database.DB.Exec("INSERT INTO blog_post_tags (post_id, tag_id) VALUES (?, ?)", postID, tag.ID)
	}
}

// ----------------------------------------------------------------------------
// CLOUDINARY MEDIA
// ----------------------------------------------------------------------------

func (h *BlogHandler) signCloudinary(toSign string) string {
	hsh := sha1.New()
	hsh.Write([]byte(toSign))
	return hex.EncodeToString(hsh.Sum(nil))
}

func (h *BlogHandler) UploadImage(w http.ResponseWriter, r *http.Request) {
	if h.cfg == nil || h.cfg.CloudinaryCloud == "" {
		response.Error(w, http.StatusInternalServerError, "Cloudinary configuration missing")
		return
	}

	cloudName := h.cfg.CloudinaryCloud
	apiKey := h.cfg.CloudinaryKey
	apiSecret := h.cfg.CloudinarySecret
	timestamp := strconv.FormatInt(time.Now().Unix(), 10)
	folder := "nets_blog"

	contentType := r.Header.Get("Content-Type")
	var uploadFile io.ReadCloser
	var uploadFilename string
	var jsonFileValue string

	if strings.Contains(contentType, "multipart/form-data") {
		err := r.ParseMultipartForm(32 << 20)
		if err != nil {
			response.Error(w, http.StatusBadRequest, "Failed to parse form: "+err.Error())
			return
		}
		if reqFolder := strings.TrimSpace(r.FormValue("folder")); reqFolder != "" {
			folder = strings.Trim(reqFolder, "/")
		}
		file, header, err := r.FormFile("file")
		if err != nil {
			file, header, err = r.FormFile("image")
		}
		if err != nil {
			response.Error(w, http.StatusBadRequest, "No file found in request under 'file' or 'image'")
			return
		}
		defer file.Close()
		uploadFile = file
		uploadFilename = header.Filename
	} else {
		var jsonBody struct {
			File   string `json:"file"`
			Folder string `json:"folder"`
		}
		if err := json.NewDecoder(r.Body).Decode(&jsonBody); err != nil || jsonBody.File == "" {
			response.Error(w, http.StatusBadRequest, "Expected multipart/form-data with 'file' or JSON with 'file' string")
			return
		}
		if reqFolder := strings.TrimSpace(jsonBody.Folder); reqFolder != "" {
			folder = strings.Trim(reqFolder, "/")
		}
		jsonFileValue = jsonBody.File
	}

	// Sign: folder=<folder>&timestamp=<ts><apiSecret>
	signature := h.signCloudinary(fmt.Sprintf("folder=%s&timestamp=%s%s", folder, timestamp, apiSecret))

	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)
	_ = writer.WriteField("api_key", apiKey)
	_ = writer.WriteField("timestamp", timestamp)
	_ = writer.WriteField("folder", folder)
	_ = writer.WriteField("signature", signature)

	if uploadFile != nil {
		part, err := writer.CreateFormFile("file", uploadFilename)
		if err != nil {
			response.Error(w, http.StatusInternalServerError, "Failed to create form file: "+err.Error())
			return
		}
		if _, err = io.Copy(part, uploadFile); err != nil {
			response.Error(w, http.StatusInternalServerError, "Failed to copy file data: "+err.Error())
			return
		}
	} else {
		_ = writer.WriteField("file", jsonFileValue)
	}

	if err := writer.Close(); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to finalize multipart writer: "+err.Error())
		return
	}

	uploadURL := fmt.Sprintf("https://api.cloudinary.com/v1_1/%s/image/upload", cloudName)
	req, err := http.NewRequest(http.MethodPost, uploadURL, body)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to create upload request: "+err.Error())
		return
	}
	req.Header.Set("Content-Type", writer.FormDataContentType())

	client := &http.Client{Timeout: 45 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		response.Error(w, http.StatusBadGateway, "Failed to upload to Cloudinary: "+err.Error())
		return
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		response.Error(w, resp.StatusCode, "Cloudinary error: "+string(respBody))
		return
	}

	var cldResult map[string]interface{}
	if err := json.Unmarshal(respBody, &cldResult); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to parse Cloudinary response")
		return
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"success": true,
		"data": map[string]interface{}{
			"url":        cldResult["secure_url"],
			"secure_url": cldResult["secure_url"],
			"public_id":  cldResult["public_id"],
			"format":     cldResult["format"],
			"width":      cldResult["width"],
			"height":     cldResult["height"],
			"bytes":      cldResult["bytes"],
			"created_at": cldResult["created_at"],
		},
	})
}

func (h *BlogHandler) GetImages(w http.ResponseWriter, r *http.Request) {
	if h.cfg == nil || h.cfg.CloudinaryCloud == "" {
		response.Error(w, http.StatusInternalServerError, "Cloudinary configuration missing")
		return
	}

	cloudName := h.cfg.CloudinaryCloud
	apiKey := h.cfg.CloudinaryKey
	apiSecret := h.cfg.CloudinarySecret

	adminURL := fmt.Sprintf("https://api.cloudinary.com/v1_1/%s/resources/image?max_results=100", cloudName)
	req, err := http.NewRequest(http.MethodGet, adminURL, nil)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to create request: "+err.Error())
		return
	}
	req.SetBasicAuth(apiKey, apiSecret)

	client := &http.Client{Timeout: 20 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		response.Error(w, http.StatusBadGateway, "Failed to fetch images from Cloudinary: "+err.Error())
		return
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		response.Error(w, resp.StatusCode, "Cloudinary error: "+string(respBody))
		return
	}

	var cldResult struct {
		Resources []map[string]interface{} `json:"resources"`
	}
	if err := json.Unmarshal(respBody, &cldResult); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to parse Cloudinary response")
		return
	}

	filtered := make([]map[string]interface{}, 0, len(cldResult.Resources))
	for _, res := range cldResult.Resources {
		pubID, _ := res["public_id"].(string)
		if strings.HasPrefix(pubID, "samples/") || strings.HasPrefix(pubID, "cld-sample") || pubID == "sample" || pubID == "main-sample" {
			continue
		}
		filtered = append(filtered, res)
	}

	response.JSON(w, http.StatusOK, map[string]interface{}{
		"success":   true,
		"resources": filtered,
	})
}

func (h *BlogHandler) DeleteImage(w http.ResponseWriter, r *http.Request) {
	if h.cfg == nil || h.cfg.CloudinaryCloud == "" {
		response.Error(w, http.StatusInternalServerError, "Cloudinary configuration missing")
		return
	}

	publicID := r.URL.Query().Get("public_id")
	if publicID == "" {
		var reqBody struct {
			PublicID string `json:"public_id"`
		}
		_ = json.NewDecoder(r.Body).Decode(&reqBody)
		publicID = reqBody.PublicID
	}

	if publicID == "" {
		response.Error(w, http.StatusBadRequest, "public_id is required")
		return
	}

	cloudName := h.cfg.CloudinaryCloud
	apiKey := h.cfg.CloudinaryKey
	apiSecret := h.cfg.CloudinarySecret
	timestamp := strconv.FormatInt(time.Now().Unix(), 10)

	signature := h.signCloudinary(fmt.Sprintf("public_id=%s&timestamp=%s%s", publicID, timestamp, apiSecret))

	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)
	_ = writer.WriteField("public_id", publicID)
	_ = writer.WriteField("api_key", apiKey)
	_ = writer.WriteField("timestamp", timestamp)
	_ = writer.WriteField("signature", signature)
	_ = writer.Close()

	destroyURL := fmt.Sprintf("https://api.cloudinary.com/v1_1/%s/image/destroy", cloudName)
	req, err := http.NewRequest(http.MethodPost, destroyURL, body)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to create destroy request: "+err.Error())
		return
	}
	req.Header.Set("Content-Type", writer.FormDataContentType())

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		response.Error(w, http.StatusBadGateway, "Failed to contact Cloudinary: "+err.Error())
		return
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	response.JSON(w, http.StatusOK, map[string]interface{}{
		"success": true,
		"message": "Image deleted successfully",
		"raw":     string(respBody),
	})
}
