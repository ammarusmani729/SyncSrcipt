require("dotenv").config();
const pool = require("./db");

async function setupPdfDatabase() {
  try {
    console.log("Setting up PDF and annotation tables...");

    // Drop existing tables if they exist to ensure clean schema
    await pool.query(`DROP TABLE IF EXISTS annotations CASCADE`);
    await pool.query(`DROP TABLE IF EXISTS citations CASCADE`);
    await pool.query(`DROP TABLE IF EXISTS papers CASCADE`);

    // Create papers table for PDFs
    await pool.query(`
      CREATE TABLE papers (
        id SERIAL PRIMARY KEY,
        vault_id INTEGER REFERENCES vaults(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        authors TEXT,
        publication_year INTEGER,
        journal VARCHAR(255),
        doi VARCHAR(255),
        abstract TEXT,
        file_path VARCHAR(500) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_size INTEGER,
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        metadata JSONB
      )
    `);

    // Create citations table
    await pool.query(`
      CREATE TABLE citations (
        id SERIAL PRIMARY KEY,
        paper_id INTEGER REFERENCES papers(id) ON DELETE CASCADE,
        citation_type VARCHAR(20) NOT NULL CHECK (citation_type IN ('APA', 'MLA', 'IEEE')),
        citation_text TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create annotations table
    await pool.query(`
      CREATE TABLE annotations (
        id SERIAL PRIMARY KEY,
        paper_id INTEGER REFERENCES papers(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        page_number INTEGER NOT NULL,
        x_position DECIMAL(10, 2),
        y_position DECIMAL(10, 2),
        width DECIMAL(10, 2),
        height DECIMAL(10, 2),
        annotation_text TEXT NOT NULL,
        annotation_type VARCHAR(20) DEFAULT 'note' CHECK (annotation_type IN ('note', 'highlight', 'comment')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log("Tables created successfully. Creating indexes...");

    // Create indexes after tables exist
    await pool.query(`CREATE INDEX idx_papers_vault ON papers(vault_id)`);
    await pool.query(`CREATE INDEX idx_papers_uploaded_by ON papers(uploaded_by)`);
    await pool.query(`CREATE INDEX idx_citations_paper ON citations(paper_id)`);
    await pool.query(`CREATE INDEX idx_annotations_paper ON annotations(paper_id)`);
    await pool.query(`CREATE INDEX idx_annotations_user ON annotations(user_id)`);

    console.log("PDF and annotation database setup completed successfully!");

  } catch (error) {
    console.error("Error setting up PDF database:", error);
  } finally {
    await pool.end();
  }
}

setupPdfDatabase();
