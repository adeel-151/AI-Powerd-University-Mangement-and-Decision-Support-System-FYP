-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 10_timetable.sql
-- Description: Weekly timetable slots and scheduling conflict prevention
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: timetable_slots
-- Weekly scheduled lectures, labs, and classroom allocations
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS timetable_slots (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE ON UPDATE CASCADE,
    room_id BIGINT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    day_of_week VARCHAR(20) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_timetable_times CHECK (end_time > start_time),
    CONSTRAINT chk_timetable_day CHECK (day_of_week IN ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')),
    CONSTRAINT uq_timetable_room_time UNIQUE (room_id, day_of_week, start_time)
);

CREATE TRIGGER trg_timetable_slots_updated_at
BEFORE UPDATE ON timetable_slots
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- Integrity Trigger: check_timetable_collisions()
-- Enforces FR-TIME-02 and FR-TIME-03:
-- 1. Rejects overlapping time allocations in the same physical room.
-- 2. Rejects overlapping time allocations for the same instructor.
-- ----------------------------------------------------------------------
CREATE OR REPLACE FUNCTION check_timetable_collisions()
RETURNS TRIGGER AS $$
DECLARE
    target_teacher_id BIGINT;
    room_collision_count INT;
    teacher_collision_count INT;
BEGIN
    -- 1. Check for Room Overlap Collision (FR-TIME-02)
    -- Two slots in the same room on the same day overlap if (start_time < new.end_time AND end_time > new.start_time)
    SELECT COUNT(*) INTO room_collision_count
    FROM timetable_slots
    WHERE room_id = NEW.room_id
      AND day_of_week = NEW.day_of_week
      AND id <> COALESCE(NEW.id, 0)
      AND (start_time < NEW.end_time AND end_time > NEW.start_time);

    IF room_collision_count > 0 THEN
        RAISE EXCEPTION 'Room collision detected: Room is already booked during this time interval on %',
            NEW.day_of_week
            USING ERRCODE = 'check_violation';
    END IF;

    -- 2. Check for Instructor Overlap Collision (FR-TIME-03)
    SELECT teacher_id INTO target_teacher_id
    FROM sections
    WHERE id = NEW.section_id;

    IF target_teacher_id IS NOT NULL THEN
        SELECT COUNT(*) INTO teacher_collision_count
        FROM timetable_slots ts
        JOIN sections s ON ts.section_id = s.id
        WHERE s.teacher_id = target_teacher_id
          AND ts.day_of_week = NEW.day_of_week
          AND ts.id <> COALESCE(NEW.id, 0)
          AND (ts.start_time < NEW.end_time AND ts.end_time > NEW.start_time);

        IF teacher_collision_count > 0 THEN
            RAISE EXCEPTION 'Instructor collision detected: Assigned teacher is already scheduled for another lecture during this time interval on %',
                NEW.day_of_week
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_timetable_collisions
BEFORE INSERT OR UPDATE OF room_id, section_id, day_of_week, start_time, end_time ON timetable_slots
FOR EACH ROW
EXECUTE FUNCTION check_timetable_collisions();
