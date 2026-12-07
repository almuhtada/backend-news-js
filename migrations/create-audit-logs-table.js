const sequelize = require("../src/config/database");

async function up() {
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) NOT NULL UNIQUE,
      actor_user_uuid CHAR(36) NULL,
      actor_username VARCHAR(100) NULL,
      actor_role VARCHAR(50) NULL,
      action VARCHAR(100) NOT NULL,
      entity_type VARCHAR(50) NULL,
      entity_uuid CHAR(36) NULL,
      method VARCHAR(10) NOT NULL,
      route VARCHAR(255) NOT NULL,
      status_code SMALLINT UNSIGNED NOT NULL,
      type ENUM('info', 'warning', 'error') NOT NULL DEFAULT 'info',
      ip_address VARCHAR(64) NULL,
      user_agent VARCHAR(512) NULL,
      metadata JSON NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_audit_logs_created_at (created_at),
      INDEX idx_audit_logs_actor_created_at (actor_user_uuid, created_at),
      INDEX idx_audit_logs_entity (entity_type, entity_uuid),
      INDEX idx_audit_logs_action (action)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

if (require.main === module) {
  up()
    .then(() => {
      console.log("Audit logs migration completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Audit logs migration failed:", error);
      process.exit(1);
    });
}

module.exports = { up };
