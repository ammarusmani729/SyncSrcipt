require("dotenv").config();
const pool = require("./db");

async function setupDatabase() {
  try {
    console.log("Setting up database tables...");

    // Create vaults table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vaults (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create vaultmembers table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vaultmembers (
        id SERIAL PRIMARY KEY,
        vault_id INTEGER REFERENCES vaults(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(50) DEFAULT 'member',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(vault_id, user_id)
      )
    `);

    // Create indexes
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_vaults_owner ON vaults(owner_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_vaultmembers_vault ON vaultmembers(vault_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_vaultmembers_user ON vaultmembers(user_id)`);

    console.log("Database tables created successfully!");
    
    // Insert sample data
    const sampleVault = await pool.query(`
      INSERT INTO vaults (title, description, owner_id)
      VALUES ($1, $2, $3)
      RETURNING id
    `, ["Sample Vault", "This is a sample vault for testing", 7]);

    const vaultId = sampleVault.rows[0].id;

    // Add the owner as a member of the vault
    await pool.query(`
      INSERT INTO vaultmembers (vault_id, user_id, role)
      VALUES ($1, $2, $3)
    `, [vaultId, 7, "owner"]);

    console.log("Sample vault created successfully!");

  } catch (error) {
    console.error("Error setting up database:", error);
  } finally {
    await pool.end();
  }
}

setupDatabase();
