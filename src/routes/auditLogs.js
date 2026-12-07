const express = require("express");
const { getAuditLogs } = require("../controller/auditLogController");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, authorize("administrator"), getAuditLogs);

module.exports = router;
