const { query } = require('../../../database/pool');

class RoomsRepository {
  static async listAll({ building, roomType, minCapacity, isActive } = {}) {
    let sql = `
      SELECT 
        r.id,
        r.room_number AS "roomNumber",
        r.building,
        r.floor,
        r.capacity,
        r.room_type AS "roomType",
        r.is_active AS "isActive",
        COUNT(ts.id)::int AS "scheduledSlotCount",
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt"
      FROM rooms r
      LEFT JOIN timetable_slots ts ON ts.room_id = r.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (building) {
      sql += ` AND r.building ILIKE $${paramIndex++}`;
      params.push(`%${building}%`);
    }

    if (roomType) {
      sql += ` AND r.room_type = $${paramIndex++}`;
      params.push(roomType);
    }

    if (minCapacity) {
      sql += ` AND r.capacity >= $${paramIndex++}`;
      params.push(minCapacity);
    }

    if (isActive !== undefined) {
      sql += ` AND r.is_active = $${paramIndex++}`;
      params.push(isActive);
    }

    sql += ` GROUP BY r.id ORDER BY r.building ASC, r.room_number ASC`;

    const result = await query(sql, params);
    return result.rows;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        r.id,
        r.room_number AS "roomNumber",
        r.building,
        r.floor,
        r.capacity,
        r.room_type AS "roomType",
        r.is_active AS "isActive",
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', ts.id,
                'sectionId', ts.section_id,
                'dayOfWeek', ts.day_of_week,
                'startTime', ts.start_time,
                'endTime', ts.end_time
              ) ORDER BY ts.day_of_week, ts.start_time
            )
            FROM timetable_slots ts
            WHERE ts.room_id = r.id
          ),
          '[]'
        ) AS schedule
      FROM rooms r
      WHERE r.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByBuildingAndNumber(building, roomNumber) {
    const sql = `
      SELECT id, building, room_number 
      FROM rooms 
      WHERE LOWER(building) = LOWER($1) AND LOWER(room_number) = LOWER($2)
    `;
    const result = await query(sql, [building, roomNumber]);
    return result.rows[0] || null;
  }

  static async create({ roomNumber, building, floor, capacity, roomType, isActive }) {
    const sql = `
      INSERT INTO rooms (room_number, building, floor, capacity, room_type, is_active)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, room_number AS "roomNumber", building, floor, capacity, room_type AS "roomType", is_active AS "isActive", created_at AS "createdAt"
    `;
    const result = await query(sql, [
      roomNumber,
      building,
      floor || 1,
      capacity,
      roomType || 'lecture_hall',
      isActive !== undefined ? isActive : true,
    ]);
    return result.rows[0];
  }

  static async update(id, fields) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.roomNumber !== undefined) {
      setClauses.push(`room_number = $${index++}`);
      params.push(fields.roomNumber);
    }
    if (fields.building !== undefined) {
      setClauses.push(`building = $${index++}`);
      params.push(fields.building);
    }
    if (fields.floor !== undefined) {
      setClauses.push(`floor = $${index++}`);
      params.push(fields.floor);
    }
    if (fields.capacity !== undefined) {
      setClauses.push(`capacity = $${index++}`);
      params.push(fields.capacity);
    }
    if (fields.roomType !== undefined) {
      setClauses.push(`room_type = $${index++}`);
      params.push(fields.roomType);
    }
    if (fields.isActive !== undefined) {
      setClauses.push(`is_active = $${index++}`);
      params.push(fields.isActive);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE rooms
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, room_number AS "roomNumber", building, floor, capacity, room_type AS "roomType", is_active AS "isActive", updated_at AS "updatedAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  static async delete(id) {
    const sql = `DELETE FROM rooms WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = RoomsRepository;
