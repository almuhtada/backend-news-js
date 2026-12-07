const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const AuditLog = sequelize.define(
  "AuditLog",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    uuid: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      unique: true,
    },
    actor_user_uuid: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    actor_username: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    actor_role: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    action: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    entity_type: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    entity_uuid: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    method: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    route: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    status_code: {
      type: DataTypes.SMALLINT.UNSIGNED,
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM("info", "warning", "error"),
      allowNull: false,
      defaultValue: "info",
    },
    ip_address: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    user_agent: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "audit_logs",
    timestamps: false,
    indexes: [
      { fields: ["created_at"] },
      { fields: ["actor_user_uuid", "created_at"] },
      { fields: ["entity_type", "entity_uuid"] },
      { fields: ["action"] },
    ],
  },
);

module.exports = AuditLog;
