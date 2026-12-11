const { Op } = require("sequelize");
const { AuditLog } = require("../../schema");
const { paginated, asyncHandler } = require("../../utils");

exports.getAuditLogs = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
  const offset = (page - 1) * limit;
  const where = {};

  if (req.query.action) where.action = req.query.action;
  if (req.query.type) where.type = req.query.type;
  if (req.query.user_uuid) where.actor_user_uuid = req.query.user_uuid;
  if (req.query.search) {
    where[Op.or] = [
      { action: { [Op.like]: `%${req.query.search}%` } },
      { actor_username: { [Op.like]: `%${req.query.search}%` } },
      { route: { [Op.like]: `%${req.query.search}%` } },
    ];
  }

  const { count, rows } = await AuditLog.findAndCountAll({
    where,
    order: [["created_at", "DESC"]],
    limit,
    offset,
  });

  return paginated(res, rows, count, page, limit);
});
