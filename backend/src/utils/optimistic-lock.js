const { ConflictError } = require('../errors/app-error');

/**
 * Optimistic Locking Helper
 * Protects concurrent writes by verifying that the entity has not been modified since read
 */
class OptimisticLock {
  /**
   * Validate that the current record's timestamp or version matches the expected version
   * @param {Object} currentRecord - The latest state queried from DB
   * @param {string|number|Date} expectedVersion - The version/updated_at the client had when loading
   * @param {string} [entityName='Resource']
   */
  static verify(currentRecord, expectedVersion, entityName = 'Resource') {
    if (!currentRecord) {
      throw new ConflictError(`${entityName} no longer exists.`);
    }

    if (expectedVersion === undefined || expectedVersion === null) {
      return; // Version check skipped if client did not supply version header
    }

    const currentStamp = currentRecord.updated_at
      ? new Date(currentRecord.updated_at).getTime()
      : currentRecord.version;

    const expectedStamp = typeof expectedVersion === 'string' && !isNaN(Date.parse(expectedVersion))
      ? new Date(expectedVersion).getTime()
      : expectedVersion;

    if (currentStamp !== expectedStamp) {
      throw new ConflictError(
        `${entityName} was modified by another user or session. Please refresh and try again.`
      );
    }
  }

  /**
   * Construct an UPDATE query with version check
   * @param {string} table
   * @param {number|string} id
   * @param {string|Date} expectedUpdatedAt
   * @param {Object} fieldsToUpdate
   * @returns {{ sql: string, values: any[] }}
   */
  static buildUpdateQuery(table, id, expectedUpdatedAt, fieldsToUpdate) {
    const keys = Object.keys(fieldsToUpdate);
    const setClauses = keys.map((key, idx) => `${key} = $${idx + 1}`);
    setClauses.push('updated_at = CURRENT_TIMESTAMP');

    const values = keys.map((key) => fieldsToUpdate[key]);
    const idParamIndex = values.length + 1;
    values.push(id);

    const versionParamIndex = values.length + 1;
    values.push(new Date(expectedUpdatedAt));

    const sql = `
      UPDATE ${table}
      SET ${setClauses.join(', ')}
      WHERE id = $${idParamIndex} AND updated_at = $${versionParamIndex}
      RETURNING *
    `;

    return { sql, values };
  }
}

module.exports = OptimisticLock;
