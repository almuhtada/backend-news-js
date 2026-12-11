const postService = require("./service");
const aiDetectorService = require("../../services/aiDetector.service");
const { ok, created, paginated, asyncHandler } = require("../../utils");
const { postCache } = require("../../utils/cache");

// List and detail responses share the same in-memory cache. Clear it after a
// successful mutation so dashboard and public pages never wait for the TTL to
// see the latest article state.
const invalidatePostCache = () => postCache.clear();

/**
 * Detect AI probability from text or article
 */
exports.detectAiContent = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const result = await aiDetectorService.detectAiContent(content);
  return ok(res, result, "AI detection completed successfully");
});

/**
 * Generate AI summary from text content
 */
exports.summarizeText = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const summary = await postService.summarizeText(content);
  return ok(res, { summary }, "Summary generated successfully");
});

/**
 * Get all posts with pagination and filters (Optimized with In-Memory Cache)
 */
exports.getAllPosts = asyncHandler(async (req, res) => {
  const cacheKey = `posts_${JSON.stringify(req.query)}`;
  const cachedData = postCache.get(cacheKey);
  if (cachedData) {
    return paginated(
      res,
      cachedData.posts,
      cachedData.count,
      cachedData.page,
      cachedData.limit,
    );
  }

  const { posts, count, page, limit } = await postService.getAllPosts(
    req.query,
  );

  postCache.set(cacheKey, { posts, count, page, limit });
  return paginated(res, posts, count, page, limit);
});

/**
 * Get single post by UUID
 */
exports.getPostByUuid = asyncHandler(async (req, res) => {
  const { uuid } = req.params;
  const cacheKey = `post_uuid_${uuid}`;
  const cached = postCache.get(cacheKey);
  if (cached) return ok(res, cached, "Post retrieved successfully (cached)");

  const post = await postService.getPostByUuid(uuid);
  postCache.set(cacheKey, post);
  return ok(res, post, "Post retrieved successfully");
});

/**
 * Get single post by slug (Optimized with Cache)
 */
exports.getPostBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;

  // Untuk slug, kita cache ringan atau langsung service karena ada view counter increment
  // Namun untuk response cepat, kita bisa skip atau cache singkat. Mari gunakan service asli:
  const userIdentifier =
    req.headers["x-user-identifier"] ||
    req.ip ||
    req.connection?.remoteAddress ||
    "anonymous";
  const userId = req.user?.id || null;

  const post = await postService.getPostBySlug(slug, {
    userIdentifier,
    userId,
  });
  return ok(res, post, "Post retrieved successfully");
});

/**
 * Create new post
 */
exports.createPost = asyncHandler(async (req, res) => {
  const post = await postService.createPost(req.body, req.user);
  invalidatePostCache();
  return created(res, post, "Post created successfully");
});

/**
 * Update post
 */
exports.updatePost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const post = await postService.updatePost(id, req.body, req.user);
  invalidatePostCache();
  return ok(res, post, "Post updated successfully");
});

exports.submitRevision = asyncHandler(async (req, res) => {
  const post = await postService.submitRevision(req.params.uuid, req.user);
  invalidatePostCache();
  return ok(res, post, "Revision submitted successfully");
});

exports.startReview = asyncHandler(async (req, res) => {
  const post = await postService.startReview(req.params.uuid, req.user);
  invalidatePostCache();
  return ok(res, post, "Review started successfully");
});

exports.requestRevision = asyncHandler(async (req, res) => {
  const post = await postService.requestRevision(
    req.params.uuid,
    req.user,
    req.body.comment,
  );
  invalidatePostCache();
  return ok(res, post, "Revision requested successfully");
});

exports.approveArticle = asyncHandler(async (req, res) => {
  const post = await postService.approveArticle(req.params.uuid, req.user);
  invalidatePostCache();
  return ok(res, post, "Article approved and published successfully");
});

exports.getArticleActivity = asyncHandler(async (req, res) => {
  const activities = await postService.getActivity(req.params.uuid);
  return ok(res, activities, "Article activity retrieved successfully");
});

/**
 * Check if a post title already exists
 */
exports.checkTitle = asyncHandler(async (req, res) => {
  const { title, exclude_uuid } = req.query;
  if (!title || !title.trim()) {
    return ok(res, { exists: false }, "Title check completed");
  }
  const exists = await postService.checkTitleExists(title.trim(), exclude_uuid);
  return ok(res, { exists }, "Title check completed");
});

/**
 * Delete post
 */
exports.deletePost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await postService.deletePost(id);
  invalidatePostCache();
  return ok(res, null, "Post deleted successfully");
});

/**
 * Get popular posts
 */
exports.getPopularPosts = asyncHandler(async (req, res) => {
  const { limit = 5 } = req.query;
  const posts = await postService.getPopularPosts(limit);
  return ok(res, posts, "Popular posts retrieved successfully");
});

/**
 * Get recent posts
 */
exports.getRecentPosts = asyncHandler(async (req, res) => {
  const { limit = 5 } = req.query;
  const posts = await postService.getRecentPosts(limit);
  return ok(res, posts, "Recent posts retrieved successfully");
});

/**
 * Get viral/trending posts
 */
exports.getTrendingPosts = asyncHandler(async (req, res) => {
  const { limit = 5, hours = 24 } = req.query;
  const posts = await postService.getTrendingPosts(limit, hours);
  return ok(res, posts, "Trending posts retrieved successfully");
});
