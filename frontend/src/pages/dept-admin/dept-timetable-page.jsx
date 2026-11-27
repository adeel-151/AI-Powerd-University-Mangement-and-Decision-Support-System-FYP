import { useAuthStore } from '../../store/auth.store';
import TimetableCollisionStudio from '../../features/timetable/timetable-collision-studio';

export default function DeptTimetablePage() {
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const deptName = user?.departmentName || 'Computer Science';

  return (
    <TimetableCollisionStudio
      scopedDepartmentId={departmentId}
      departmentName={deptName}
      isSuperAdmin={false}
    />
  );
}
