const router = require("express").Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/auth.middleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads/papers";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, uniqueName + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  }
});

/**
 * UPLOAD PAPER TO VAULT
 */
router.post("/:vaultId/upload", authMiddleware, upload.single("pdf"), async (req, res) => {
  try {
    const { vaultId } = req.params;
    const userId = req.user.userId;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "No PDF file uploaded" });
    }

    // Check if vault exists
    const vaultCheck = await pool.query(
      "SELECT id FROM vaults WHERE id = $1",
      [vaultId]
    );

    if (vaultCheck.rows.length === 0) {
      // Clean up uploaded file
      fs.unlinkSync(file.path);
      return res.status(404).json({ message: "Vault not found" });
    }

    // Extract basic metadata from filename and file info
    const metadata = {
      originalName: file.originalname,
      size: file.size,
      uploadDate: new Date().toISOString()
    };

    // Insert paper record
    const result = await pool.query(
      `INSERT INTO papers 
       (vault_id, title, file_path, file_name, file_size, uploaded_by, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, title, file_name, uploaded_at`,
      [
        vaultId,
        file.originalname.replace('.pdf', ''),
        file.path,
        file.originalname,
        file.size,
        userId,
        JSON.stringify(metadata)
      ]
    );

    const paper = result.rows[0];

    res.json({
      data: {
        id: paper.id,
        title: paper.title,
        fileName: paper.file_name,
        uploadedAt: paper.uploaded_at,
        vaultId: parseInt(vaultId)
      }
    });

  } catch (err) {
    console.error(err);
    // Clean up uploaded file if error
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: "Failed to upload paper" });
  }
});

/**
 * GET ALL PAPERS IN A VAULT
 */
router.get("/:vaultId/papers", authMiddleware, async (req, res) => {
  try {
    const { vaultId } = req.params;

    const result = await pool.query(
      `SELECT p.id, p.title, p.authors, p.publication_year, p.journal, 
              p.doi, p.abstract, p.file_name, p.file_size, p.uploaded_at,
              json_build_object('name', u.name) as uploaded_by
       FROM papers p
       LEFT JOIN users u ON p.uploaded_by = u.id
       WHERE p.vault_id = $1
       ORDER BY p.uploaded_at DESC`,
      [vaultId]
    );

    res.json({
      data: result.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load papers" });
  }
});

/**
 * GET PAPER BY ID
 */
router.get("/:vaultId/papers/:paperId", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId } = req.params;

    const result = await pool.query(
      `SELECT p.id, p.title, p.authors, p.publication_year, p.journal,
              p.doi, p.abstract, p.file_name, p.file_size, p.uploaded_at,
              p.metadata, p.file_path,
              json_build_object('name', u.name) as uploaded_by
       FROM papers p
       LEFT JOIN users u ON p.uploaded_by = u.id
       WHERE p.id = $1 AND p.vault_id = $2`,
      [paperId, vaultId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Paper not found" });
    }

    res.json({
      data: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load paper" });
  }
});

/**
 * DOWNLOAD PAPER (supports both auth header and token query)
 */
router.get("/:vaultId/papers/:paperId/download", async (req, res) => {
  try {
    const { vaultId, paperId } = req.params;
    const { token } = req.query;
    let userId;

    // Check for token in query first
    if (token) {
      const jwt = require('jsonwebtoken');
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret");
        userId = decoded.userId;
      } catch (error) {
        return res.status(401).json({ message: "Invalid token" });
      }
    } else {
      // Fall back to auth middleware
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      userId = req.user.userId;
    }

    // Get paper record
    const paperResult = await pool.query(
      `SELECT p.*, v.title as vault_title
       FROM papers p
       JOIN vaults v ON p.vault_id = v.id
       WHERE p.id = $1 AND p.vault_id = $2`,
      [paperId, vaultId]
    );

    if (paperResult.rows.length === 0) {
      return res.status(404).json({ message: "Paper not found" });
    }

    const paper = paperResult.rows[0];

    // Check if file exists
    if (!fs.existsSync(paper.file_path)) {
      return res.status(404).json({ message: "File not found" });
    }

    // Set appropriate headers for inline display (for iframe)
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${paper.file_name}"`);
    res.setHeader('Access-Control-Allow-Origin', '*');
    
    // Send file
    const fileStream = fs.createReadStream(paper.file_path);
    fileStream.pipe(res);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to download paper" });
  }
});

/**
 * UPDATE PAPER METADATA
 */
router.patch("/:vaultId/papers/:paperId", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId } = req.params;
    const userId = req.user.userId;
    const { title, authors, publication_year, journal, doi, abstract } = req.body;

    // Check if user uploaded this paper
    const ownershipCheck = await pool.query(
      "SELECT uploaded_by FROM papers WHERE id = $1 AND vault_id = $2",
      [paperId, vaultId]
    );

    if (ownershipCheck.rows.length === 0) {
      return res.status(404).json({ message: "Paper not found" });
    }

    if (ownershipCheck.rows[0].uploaded_by !== userId) {
      return res.status(403).json({ message: "Only uploader can edit paper metadata" });
    }

    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updateFields.push(`title = $${paramIndex++}`);
      updateValues.push(title);
    }
    if (authors !== undefined) {
      updateFields.push(`authors = $${paramIndex++}`);
      updateValues.push(authors);
    }
    if (publication_year !== undefined) {
      updateFields.push(`publication_year = $${paramIndex++}`);
      updateValues.push(publication_year);
    }
    if (journal !== undefined) {
      updateFields.push(`journal = $${paramIndex++}`);
      updateValues.push(journal);
    }
    if (doi !== undefined) {
      updateFields.push(`doi = $${paramIndex++}`);
      updateValues.push(doi);
    }
    if (abstract !== undefined) {
      updateFields.push(`abstract = $${paramIndex++}`);
      updateValues.push(abstract);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    updateValues.push(paperId);

    const result = await pool.query(
      `UPDATE papers SET ${updateFields.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING id, title, authors, publication_year, journal, doi, abstract`,
      updateValues
    );

    res.json({
      data: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update paper" });
  }
});

/**
 * DELETE PAPER
 */
router.delete("/:vaultId/papers/:paperId", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId } = req.params;
    const userId = req.user.userId;

    // Check if user uploaded this paper
    const ownershipCheck = await pool.query(
      "SELECT uploaded_by, file_path FROM papers WHERE id = $1 AND vault_id = $2",
      [paperId, vaultId]
    );

    if (ownershipCheck.rows.length === 0) {
      return res.status(404).json({ message: "Paper not found" });
    }

    if (ownershipCheck.rows[0].uploaded_by !== userId) {
      return res.status(403).json({ message: "Only uploader can delete paper" });
    }

    // Delete file from filesystem
    const filePath = ownershipCheck.rows[0].file_path;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from database (cascade will handle citations and annotations)
    await pool.query("DELETE FROM papers WHERE id = $1", [paperId]);

    res.json({ message: "Paper deleted successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete paper" });
  }
});

module.exports = router;
