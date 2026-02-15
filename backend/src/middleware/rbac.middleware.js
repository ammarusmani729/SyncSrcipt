const pool = require("../config/db");

const rbacMiddleware = (requiredRole) => {
  return async (req, res, next) => {
    try {
      const userId = req.user.userId;
      const vaultId = req.params.vaultId || req.params.id;

      if (!vaultId) {
        return res.status(400).json({ message: "Vault ID is required" });
      }

      // Check user membership and role
      const membershipResult = await pool.query(
        `SELECT role FROM vaultmembers 
         WHERE vault_id = $1 AND user_id = $2`,
        [vaultId, userId]
      );

      if (membershipResult.rows.length === 0) {
        return res.status(403).json({ message: "Access denied: Not a vault member" });
      }

      const userRole = membershipResult.rows[0].role;
      req.userRole = userRole;

      // Role hierarchy: owner > contributor > viewer
      const roleHierarchy = {
        'viewer': 1,
        'contributor': 2,
        'owner': 3
      };

      const userRoleLevel = roleHierarchy[userRole];
      const requiredRoleLevel = roleHierarchy[requiredRole];

      if (userRoleLevel < requiredRoleLevel) {
        return res.status(403).json({ 
          message: `Access denied: ${requiredRole} role required` 
        });
      }

      next();
    } catch (error) {
      console.error("RBAC middleware error:", error);
      res.status(500).json({ message: "Authorization error" });
    }
  };
};

// Specific role checkers
const isVaultOwner = rbacMiddleware('owner');
const isVaultContributor = rbacMiddleware('contributor');
const isVaultViewer = rbacMiddleware('viewer');

module.exports = {
  rbacMiddleware,
  isVaultOwner,
  isVaultContributor,
  isVaultViewer
};
