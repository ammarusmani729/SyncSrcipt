const pool = require("../config/db");

class AuditService {
  static async log({
    userId,
    vaultId,
    action,
    resourceType,
    resourceId,
    oldValues,
    newValues,
    ipAddress,
    userAgent
  }) {
    try {
      await pool.query(
        `INSERT INTO audit_logs 
         (user_id, vault_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [userId, vaultId, action, resourceType, resourceId, oldValues, newValues, ipAddress, userAgent]
      );
    } catch (error) {
      console.error("Failed to log audit entry:", error);
    }
  }

  static async createAuditMiddleware(resourceType) {
    return async (req, res, next) => {
      const originalSend = res.send;
      let responseData = null;
      let statusCode = null;

      res.send = function(data) {
        responseData = data;
        statusCode = res.statusCode;
        originalSend.call(this, data);
      };

      res.on('finish', async () => {
        if (req.user && req.method !== 'GET' && statusCode >= 200 && statusCode < 300) {
          const action = this.getActionFromMethod(req.method);
          const vaultId = req.params.vaultId || req.params.id;
          
          await AuditService.log({
            userId: req.user.userId,
            vaultId: vaultId,
            action: action,
            resourceType: resourceType,
            resourceId: req.params.id || req.params.paperId || req.params.annotationId,
            oldValues: req.oldValues,
            newValues: req.body,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
          });
        }
      });

      next();
    };
  }

  static getActionFromMethod(method) {
    const actions = {
      'POST': 'CREATE',
      'PUT': 'UPDATE',
      'PATCH': 'UPDATE',
      'DELETE': 'DELETE'
    };
    return actions[method] || 'UNKNOWN';
  }

  static async getAuditLogs(vaultId, limit = 100) {
    try {
      const result = await pool.query(
        `SELECT al.*, u.name as user_name
         FROM audit_logs al
         LEFT JOIN users u ON al.user_id = u.id
         WHERE al.vault_id = $1
         ORDER BY al.created_at DESC
         LIMIT $2`,
        [vaultId, limit]
      );
      return result.rows;
    } catch (error) {
      console.error("Failed to get audit logs:", error);
      throw error;
    }
  }
}

module.exports = AuditService;
