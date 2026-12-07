const AuditLog = require("../schema/auditLog");

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const SENSITIVE_FIELDS = new Set([
  "password",
  "currentpassword",
  "newpassword",
  "token",
  "refreshtoken",
  "authorization",
]);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ENTITY_NAMES = {
  achievements: "achievement",
  about: "about",
  categories: "category",
  comments: "comment",
  notifications: "notification",
  "page-contents": "page_content",
  posts: "post",
  publications: "publication",
  settings: "setting",
  tags: "tag",
  users: "user",
};

const POST_ACTIONS = {
  approve: "POST_APPROVE",
  "request-revision": "POST_REQUEST_REVISION",
  "start-review": "POST_START_REVIEW",
  "submit-revision": "POST_SUBMIT_REVISION",
};

function getPath(req) {
  return req.originalUrl.split("?")[0];
}

function getAuditContext(req) {
  const path = getPath(req);
  const segments = path.split("/").filter(Boolean);
  const apiIndex = segments.indexOf("api");
  const resource = segments[apiIndex + 1] || "system";
  const target = segments[apiIndex + 2];
  const operation = segments[apiIndex + 3];
  const entityType = ENTITY_NAMES[resource] || resource.replace(/s$/, "");

  if (resource === "auth") {
    if (target === "login") return { action: "AUTH_LOGIN", entityType: "user" };
    if (target === "register") return { action: "AUTH_REGISTER", entityType: "user" };
    if (target === "refresh-token") return { action: "AUTH_REFRESH_TOKEN", entityType: "session" };
  }

  if (resource === "posts" && POST_ACTIONS[operation]) {
    return { action: POST_ACTIONS[operation], entityType };
  }

  const changesPassword = Object.keys(req.body || {}).some((key) =>
    ["password", "newpassword", "currentpassword"].includes(
      key.toLowerCase(),
    ),
  );
  if (entityType === "user" && changesPassword) {
    return { action: "USER_PASSWORD_CHANGE", entityType };
  }

  const verb =
    req.method === "POST"
      ? "CREATE"
      : req.method === "DELETE"
        ? "DELETE"
        : "UPDATE";
  return { action: `${entityType.toUpperCase()}_${verb}`, entityType };
}

function getEntityUuid(req) {
  const segments = getPath(req).split("/").filter(Boolean);
  const apiIndex = segments.indexOf("api");
  const candidate = segments[apiIndex + 2];
  return candidate && UUID_PATTERN.test(candidate) ? candidate : null;
}

function getChangedFields(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return [];

  return Object.keys(body).filter(
    (key) => !SENSITIVE_FIELDS.has(key.toLowerCase()),
  );
}

function getLogType(statusCode) {
  if (statusCode >= 500) return "error";
  if (statusCode >= 400) return "warning";
  return "info";
}

function auditLog(req, res, next) {
  if (!WRITE_METHODS.has(req.method) || !getPath(req).startsWith("/api/")) {
    return next();
  }

  res.on("finish", () => {
    const actor = res.locals.auditActor || req.user || {};
    const { action, entityType } = getAuditContext(req);
    const statusCode = res.statusCode;

    AuditLog.create({
      actor_user_uuid: UUID_PATTERN.test(actor.uuid || "") ? actor.uuid : null,
      actor_username: actor.username || null,
      actor_role: actor.role || null,
      action,
      entity_type: entityType,
      entity_uuid: getEntityUuid(req),
      method: req.method,
      route: getPath(req),
      status_code: statusCode,
      type: getLogType(statusCode),
      ip_address: req.ip || req.socket?.remoteAddress || null,
      user_agent: req.get("user-agent") || null,
      metadata: {
        changed_fields: getChangedFields(req.body),
        password_changed: Object.keys(req.body || {}).some((key) =>
          ["password", "newpassword", "currentpassword"].includes(
            key.toLowerCase(),
          ),
        ),
        query_keys: Object.keys(req.query || {}),
      },
    }).catch((error) => {
      console.error("Failed to persist audit log:", error.message);
    });
  });

  return next();
}

module.exports = auditLog;
