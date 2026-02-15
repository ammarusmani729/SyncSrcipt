require("dotenv").config();
const pool = require("./db");

async function setupRbacDatabase() {
  try {
    console.log("Setting up RBAC system...");

    // Drop and recreate vault_members with proper structure
    await pool.query(`DROP TABLE IF EXISTS vault_members CASCADE`);
    await pool.query(`DROP TABLE IF EXISTS audit_logs CASCADE`);
    await pool.query(`DROP TABLE IF EXISTS notifications CASCADE`);

    // Create vault_members table with proper roles
    await pool.query(`
      CREATE TABLE vault_members (
        id SERIAL PRIMARY KEY,
        vault_id INTEGER REFERENCES vaults(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'contributor', 'viewer')),
        invited_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(vault_id, user_id)
      )
    `);

    // Create audit_logs table
    await pool.query(`
      CREATE TABLE audit_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        vault_id INTEGER REFERENCES vaults(id) ON DELETE SET NULL,
        action VARCHAR(50) NOT NULL,
        resource_type VARCHAR(50) NOT NULL,
        resource_id INTEGER,
        old_values JSONB,
        new_values JSONB,
        ip_address INET,
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create notifications table
    await pool.query(`
      CREATE TABLE notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        vault_id INTEGER REFERENCES vaults(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        data JSONB,
        read_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes
    await pool.query(`CREATE INDEX idx_vault_members_vault ON vault_members(vault_id)`);
    await pool.query(`CREATE INDEX idx_vault_members_user ON vault_members(user_id)`);
    await pool.query(`CREATE INDEX idx_audit_logs_user ON audit_logs(user_id)`);
    await pool.query(`CREATE INDEX idx_audit_logs_vault ON audit_logs(vault_id)`);
    await pool.query(`CREATE INDEX idx_audit_logs_created ON audit_logs(created_at)`);
    await pool.query(`CREATE INDEX idx_notifications_user ON notifications(user_id)`);
    await pool.query(`CREATE INDEX idx_notifications_unread ON notifications(user_id) WHERE read_at IS NULL`);

    // Migrate existing vault owners to new structure
    await pool.query(`
      INSERT INTO vault_members (vault_id, user_id, role, invited_by)
      SELECT v.id, v.owner_id, 'owner', v.owner_id
      FROM vaults v
      ON CONFLICT (vault_id, user_id) DO NOTHING
    `);

    console.log("RBAC system setup completed successfully!");

  } catch (error) {
    console.error("Error setting up RBAC database:", error);
  } finally {
    await pool.end();
  }
}

setupRbacDatabase();
