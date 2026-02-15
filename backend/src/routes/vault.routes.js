const router = require("express").Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/auth.middleware");
const { isVaultOwner, isVaultContributor, isVaultViewer } = require("../middleware/rbac.middleware");
const AuditService = require("../services/auditService");
const { vaultCreationLimiter } = require("../middleware/rateLimit.middleware");

/**
 * GET ALL VAULTS - Public for all authenticated users
 */
router.get("/", authMiddleware, async (req, res) => {
  try {
    // Show all vaults to all authenticated users (public vaults)
    const result = await pool.query(
      `
      SELECT DISTINCT
        v.id,
        v.title AS name,
        v.description,
        v.created_at,
        u.name as owner_name,
        u.email as owner_email,
        CASE 
          WHEN vm.user_id IS NOT NULL THEN vm.role 
          ELSE 'viewer' 
        END as user_role
      FROM vaults v
      JOIN users u ON v.owner_id = u.id
      LEFT JOIN vaultmembers vm ON v.id = vm.vault_id AND vm.user_id = $1
      ORDER BY v.created_at DESC
      `,
      [req.user.userId]
    );

    // Format the response to match expected structure
    const formattedData = result.rows.map(row => ({
      ...row,
      owner: {
        name: row.owner_name,
        email: row.owner_email
      }
    }));

    // Remove the extra fields
    const cleanData = formattedData.map(({ owner_name, owner_email, ...rest }) => rest);

    res.json({
      data: cleanData
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load vaults" });
  }
});

/**
 * CREATE VAULT
 */
router.post("/", authMiddleware, vaultCreationLimiter, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    // Create the vault
    const vaultResult = await pool.query(
      `INSERT INTO vaults (title, description, owner_id)
       VALUES ($1, $2, $3)
       RETURNING id, title, description, created_at`,
      [title, description || "", userId]
    );

    const vault = vaultResult.rows[0];

    // Add the creator as a vault owner
    await pool.query(
      `INSERT INTO vaultmembers (vault_id, user_id, role)
       VALUES ($1, $2, 'owner')`,
      [vault.id, userId]
    );

    // Get owner info
    const userResult = await pool.query(
      `SELECT name FROM users WHERE id = $1`,
      [userId]
    );

    // Log audit
    await AuditService.log({
      userId: userId,
      vaultId: vault.id,
      action: 'CREATE',
      resourceType: 'vault',
      resourceId: vault.id,
      newValues: { title, description },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      data: {
        id: vault.id,
        name: vault.title,
        description: vault.description,
        owner: {
          name: userResult.rows[0].name
        },
        created_at: vault.created_at
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create vault" });
  }
});

/**
 * GET VAULT BY ID - Public for all authenticated users
 */
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const vaultId = req.params.id;

    // Get vault details - accessible by all authenticated users
    const vaultResult = await pool.query(
      `SELECT v.id, v.title AS name, v.description, v.created_at,
              json_build_object('name', u.name) AS owner,
              CASE 
                WHEN vm.user_id IS NOT NULL THEN vm.role 
                ELSE 'viewer' 
              END as user_role
       FROM vaults v
       JOIN users u ON v.owner_id = u.id
       LEFT JOIN vaultmembers vm ON v.id = vm.vault_id AND vm.user_id = $2
       WHERE v.id = $1`,
      [vaultId, req.user.userId]
    );

    if (vaultResult.rows.length === 0) {
      return res.status(404).json({ message: "Vault not found" });
    }

    res.json({
      data: vaultResult.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load vault" });
  }
});

/**
 * UPDATE VAULT - Owner only
 */
router.patch("/:id", authMiddleware, isVaultOwner, async (req, res) => {
  try {
    const userId = req.user.userId;
    const vaultId = req.params.id;
    const { title, description } = req.body;

    // Get current values for audit
    const currentVault = await pool.query(
      "SELECT title, description FROM vaults WHERE id = $1",
      [vaultId]
    );

    if (currentVault.rows.length === 0) {
      return res.status(404).json({ message: "Vault not found" });
    }

    const oldValues = currentVault.rows[0];

    // Update the vault
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updateFields.push(`title = $${paramIndex++}`);
      updateValues.push(title);
    }
    if (description !== undefined) {
      updateFields.push(`description = $${paramIndex++}`);
      updateValues.push(description);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    updateValues.push(vaultId);

    const result = await pool.query(
      `UPDATE vaults SET ${updateFields.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING id, title AS name, description, updated_at`,
      updateValues
    );

    // Log audit
    await AuditService.log({
      userId: userId,
      vaultId: vaultId,
      action: 'UPDATE',
      resourceType: 'vault',
      resourceId: vaultId,
      oldValues: oldValues,
      newValues: { title, description },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      data: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update vault" });
  }
});

/**
 * DELETE VAULT - Owner only
 */
router.delete("/:id", authMiddleware, isVaultOwner, async (req, res) => {
  try {
    const userId = req.user.userId;
    const vaultId = req.params.id;

    // Get vault info for audit
    const vaultInfo = await pool.query(
      "SELECT title, description FROM vaults WHERE id = $1",
      [vaultId]
    );

    if (vaultInfo.rows.length === 0) {
      return res.status(404).json({ message: "Vault not found" });
    }

    // Log audit before deletion
    await AuditService.log({
      userId: userId,
      vaultId: vaultId,
      action: 'DELETE',
      resourceType: 'vault',
      resourceId: vaultId,
      oldValues: vaultInfo.rows[0],
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Delete the vault (cascade will handle vault_members, papers, etc.)
    await pool.query(`DELETE FROM vaults WHERE id = $1`, [vaultId]);

    res.json({ message: "Vault deleted successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete vault" });
  }
});

/**
 * ADD MEMBER TO VAULT - Owner only
 */
router.post("/:id/members", authMiddleware, isVaultOwner, async (req, res) => {
  try {
    const userId = req.user.userId;
    const vaultId = req.params.id;
    const { userEmail, role } = req.body;

    if (!userEmail || !role) {
      return res.status(400).json({ message: "User email and role are required" });
    }

    if (!['owner', 'contributor', 'viewer'].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    // Find user by email
    const userResult = await pool.query(
      "SELECT id, name FROM users WHERE email = $1",
      [userEmail]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const targetUser = userResult.rows[0];

    // Check if user is already a member
    const existingMember = await pool.query(
      "SELECT id FROM vault_members WHERE vault_id = $1 AND user_id = $2",
      [vaultId, targetUser.id]
    );

    if (existingMember.rows.length > 0) {
      return res.status(400).json({ message: "User is already a member" });
    }

    // Add user to vault
    await pool.query(
      `INSERT INTO vault_members (vault_id, user_id, role, invited_by)
       VALUES ($1, $2, $3, $4)`,
      [vaultId, targetUser.id, role, userId]
    );

    // Log audit
    await AuditService.log({
      userId: userId,
      vaultId: vaultId,
      action: 'ADD_MEMBER',
      resourceType: 'vault_member',
      resourceId: targetUser.id,
      newValues: { userEmail, role },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: "Member added successfully",
      data: {
        id: targetUser.id,
        name: targetUser.name,
        email: userEmail,
        role: role
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to add member" });
  }
});

/**
 * GET VAULT MEMBERS
 */
router.get("/:id/members", authMiddleware, isVaultViewer, async (req, res) => {
  try {
    const vaultId = req.params.id;

    const result = await pool.query(
      `SELECT vm.role, vm.joined_at,
              json_build_object('id', u.id, 'name', u.name, 'email', u.email) as user
       FROM vault_members vm
       JOIN users u ON vm.user_id = u.id
       WHERE vm.vault_id = $1
       ORDER BY vm.joined_at`,
      [vaultId]
    );

    res.json({
      data: result.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load members" });
  }
});

/**
 * GET VAULT AUDIT LOGS - Owner only
 */
router.get("/:id/audit", authMiddleware, isVaultOwner, async (req, res) => {
  try {
    const vaultId = req.params.id;
    const limit = parseInt(req.query.limit) || 100;

    const logs = await AuditService.getAuditLogs(vaultId, limit);

    res.json({
      data: logs
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load audit logs" });
  }
});

module.exports = router;
