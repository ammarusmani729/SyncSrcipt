const router = require("express").Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/auth.middleware");

/**
 * GET ALL ANNOTATIONS FOR A PAPER
 */
router.get("/:vaultId/papers/:paperId/annotations", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId } = req.params;

    // Verify paper exists in vault
    const paperCheck = await pool.query(
      "SELECT id FROM papers WHERE id = $1 AND vault_id = $2",
      [paperId, vaultId]
    );

    if (paperCheck.rows.length === 0) {
      return res.status(404).json({ message: "Paper not found" });
    }

    const result = await pool.query(
      `SELECT a.id, a.page_number, a.x_position, a.y_position, 
              a.width, a.height, a.annotation_text, a.annotation_type, 
              a.created_at, a.updated_at,
              json_build_object('id', u.id, 'name', u.name) as user
       FROM annotations a
       JOIN users u ON a.user_id = u.id
       WHERE a.paper_id = $1
       ORDER BY a.page_number, a.created_at`,
      [paperId]
    );

    res.json({
      data: result.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load annotations" });
  }
});

/**
 * CREATE ANNOTATION
 */
router.post("/:vaultId/papers/:paperId/annotations", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId } = req.params;
    const userId = req.user.userId;
    const {
      page_number,
      x_position,
      y_position,
      width,
      height,
      annotation_text,
      annotation_type = 'note'
    } = req.body;

    // Validate required fields
    if (!page_number || !annotation_text) {
      return res.status(400).json({ 
        message: "Page number and annotation text are required" 
      });
    }

    // Verify paper exists in vault
    const paperCheck = await pool.query(
      "SELECT id FROM papers WHERE id = $1 AND vault_id = $2",
      [paperId, vaultId]
    );

    if (paperCheck.rows.length === 0) {
      return res.status(404).json({ message: "Paper not found" });
    }

    // Create annotation
    const result = await pool.query(
      `INSERT INTO annotations 
       (paper_id, user_id, page_number, x_position, y_position, 
        width, height, annotation_text, annotation_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, page_number, x_position, y_position, 
                width, height, annotation_text, annotation_type, created_at`,
      [
        paperId, userId, page_number, x_position, y_position,
        width, height, annotation_text, annotation_type
      ]
    );

    const annotation = result.rows[0];

    // Get user info for response
    const userResult = await pool.query(
      "SELECT name FROM users WHERE id = $1",
      [userId]
    );

    res.json({
      data: {
        ...annotation,
        user: {
          id: userId,
          name: userResult.rows[0].name
        }
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create annotation" });
  }
});

/**
 * UPDATE ANNOTATION
 */
router.patch("/:vaultId/papers/:paperId/annotations/:annotationId", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId, annotationId } = req.params;
    const userId = req.user.userId;
    const { annotation_text, annotation_type } = req.body;

    // Verify annotation exists and belongs to user
    const annotationCheck = await pool.query(
      `SELECT a.id FROM annotations a
       JOIN papers p ON a.paper_id = p.id
       WHERE a.id = $1 AND a.paper_id = $2 AND p.vault_id = $3 AND a.user_id = $4`,
      [annotationId, paperId, vaultId, userId]
    );

    if (annotationCheck.rows.length === 0) {
      return res.status(404).json({ message: "Annotation not found or access denied" });
    }

    // Update annotation
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (annotation_text !== undefined) {
      updateFields.push(`annotation_text = $${paramIndex++}`);
      updateValues.push(annotation_text);
    }
    if (annotation_type !== undefined) {
      updateFields.push(`annotation_type = $${paramIndex++}`);
      updateValues.push(annotation_type);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    updateValues.push(annotationId);

    const result = await pool.query(
      `UPDATE annotations SET ${updateFields.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING id, annotation_text, annotation_type, updated_at`,
      updateValues
    );

    res.json({
      data: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update annotation" });
  }
});

/**
 * DELETE ANNOTATION
 */
router.delete("/:vaultId/papers/:paperId/annotations/:annotationId", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId, annotationId } = req.params;
    const userId = req.user.userId;

    // Verify annotation exists and belongs to user
    const annotationCheck = await pool.query(
      `SELECT a.id FROM annotations a
       JOIN papers p ON a.paper_id = p.id
       WHERE a.id = $1 AND a.paper_id = $2 AND p.vault_id = $3 AND a.user_id = $4`,
      [annotationId, paperId, vaultId, userId]
    );

    if (annotationCheck.rows.length === 0) {
      return res.status(404).json({ message: "Annotation not found or access denied" });
    }

    // Delete annotation
    await pool.query("DELETE FROM annotations WHERE id = $1", [annotationId]);

    res.json({ message: "Annotation deleted successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete annotation" });
  }
});

/**
 * GET CITATIONS FOR A PAPER
 */
router.get("/:vaultId/papers/:paperId/citations", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId } = req.params;

    // Verify paper exists in vault
    const paperCheck = await pool.query(
      "SELECT id FROM papers WHERE id = $1 AND vault_id = $2",
      [paperId, vaultId]
    );

    if (paperCheck.rows.length === 0) {
      return res.status(404).json({ message: "Paper not found" });
    }

    const result = await pool.query(
      "SELECT citation_type, citation_text FROM citations WHERE paper_id = $1 ORDER BY citation_type",
      [paperId]
    );

    res.json({
      data: result.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load citations" });
  }
});

/**
 * GENERATE CITATIONS FOR A PAPER
 */
router.post("/:vaultId/papers/:paperId/citations", authMiddleware, async (req, res) => {
  try {
    const { vaultId, paperId } = req.params;
    const userId = req.user.userId;

    // Verify paper exists in vault and user uploaded it
    const paperCheck = await pool.query(
      "SELECT uploaded_by FROM papers WHERE id = $1 AND vault_id = $2",
      [paperId, vaultId]
    );

    if (paperCheck.rows.length === 0) {
      return res.status(404).json({ message: "Paper not found" });
    }

    // Generate citations (any user can generate citations)
    const CitationService = require("../services/citationService");
    const citations = await CitationService.generateCitations(paperId, pool);

    res.json({
      data: citations
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to generate citations" });
  }
});

module.exports = router;
