"""
UniSmart AI - Intelligent Timetable Scheduling & Optimization Engine
Constraint Satisfaction & Resource Allocation Solver
"""
from typing import List, Dict, Tuple, Set
from app.schemas.timetable import (
    TimetableOptimizeRequest,
    TimetableOptimizeResponse,
    TimetableSlotAssignment,
    TimetableConflict,
)


class TimetableService:
    @staticmethod
    def optimize(request: TimetableOptimizeRequest) -> TimetableOptimizeResponse:
        sections = request.sections
        rooms = request.rooms
        days = request.available_days
        time_slots = request.time_slots

        # State trackers for hard constraints:
        # 1. room_schedule: (room_id, day, slot) -> section_id
        room_occupied: Set[Tuple[int, str, str]] = set()
        # 2. teacher_schedule: (teacher_id, day, slot) -> section_id
        teacher_busy: Set[Tuple[int, str, str]] = set()
        # 3. section_schedule: (section_id, day, slot) -> True
        section_busy: Set[Tuple[int, str, str]] = set()
        # 4. section_days: (section_id, day) -> count of sessions scheduled on this day
        section_days: Dict[Tuple[int, str], int] = {}

        assigned_slots: List[TimetableSlotAssignment] = []
        conflicts: List[TimetableConflict] = []

        # Sort rooms by capacity ascending to pack efficiently
        sorted_rooms = sorted(rooms, key=lambda r: r.capacity)

        # Sort sections by enrollment descending (hardest to place first - most-constrained-variable heuristic)
        sorted_sections = sorted(sections, key=lambda s: s.enrolled_count, reverse=True)

        for sec in sorted_sections:
            required_sessions = sec.required_sessions_per_week
            placed_for_section = 0

            # Find eligible rooms based on physical seating capacity
            eligible_rooms = [r for r in sorted_rooms if r.capacity >= sec.enrolled_count]

            if not eligible_rooms:
                conflicts.append(
                    TimetableConflict(
                        type="capacity_deficit",
                        description=f"Section '{sec.name}' ({sec.course_code}) requires {sec.enrolled_count} seats, but max room capacity is {max((r.capacity for r in sorted_rooms), default=0)}.",
                        severity="critical",
                    )
                )
                continue

            for session_num in range(required_sessions):
                assigned = False

                # Sort days to space out classes for this section (prefer days with 0 sessions first)
                ordered_days = sorted(
                    days,
                    key=lambda d: section_days.get((sec.id, d), 0),
                )

                for day in ordered_days:
                    # Prefer not placing more than 1 session per day per section
                    if section_days.get((sec.id, day), 0) >= 1 and len(days) >= required_sessions:
                        continue

                    for slot in time_slots:
                        parts = slot.split("-")
                        start_time = parts[0].strip()
                        end_time = parts[1].strip()

                        # Check section conflict
                        if (sec.id, day, slot) in section_busy:
                            continue

                        # Check teacher conflict
                        if (sec.teacher_id, day, slot) in teacher_busy:
                            continue

                        # Find an available eligible room
                        for room in eligible_rooms:
                            if (room.id, day, slot) in room_occupied:
                                continue

                            # Hard constraints satisfied! Allocate slot:
                            room_occupied.add((room.id, day, slot))
                            teacher_busy.add((sec.teacher_id, day, slot))
                            section_busy.add((sec.id, day, slot))
                            section_days[(sec.id, day)] = section_days.get((sec.id, day), 0) + 1

                            assigned_slots.append(
                                TimetableSlotAssignment(
                                    section_id=sec.id,
                                    section_name=sec.name,
                                    course_code=sec.course_code,
                                    teacher_id=sec.teacher_id,
                                    teacher_name=sec.teacher_name,
                                    room_id=room.id,
                                    room_name=room.name,
                                    day_of_week=day,
                                    start_time=start_time,
                                    end_time=end_time,
                                )
                            )
                            assigned = True
                            placed_for_section += 1
                            break

                        if assigned:
                            break
                    if assigned:
                        break

                if not assigned:
                    conflicts.append(
                        TimetableConflict(
                            type="scheduling_gridlock",
                            description=f"Unable to find conflict-free slot for Section '{sec.name}' session #{session_num + 1} with Teacher {sec.teacher_name}.",
                            severity="high",
                        )
                    )

        total_needed = sum(s.required_sessions_per_week for s in sections)
        scheduled_count = len(assigned_slots)
        unresolved_count = len(conflicts)
        fitness = float(scheduled_count / total_needed) if total_needed > 0 else 1.0

        summary = (
            f"Optimized schedule: {scheduled_count}/{total_needed} weekly sessions placed successfully "
            f"across {len(rooms)} lecture rooms with {fitness * 100:.1f}% collision-free constraint compliance."
        )

        return TimetableOptimizeResponse(
            success=True,
            total_sections=len(sections),
            scheduled_slots_count=scheduled_count,
            unresolved_conflicts_count=unresolved_count,
            fitness_score=round(fitness, 4),
            assigned_slots=assigned_slots,
            conflicts=conflicts,
            optimization_summary=summary,
        )
