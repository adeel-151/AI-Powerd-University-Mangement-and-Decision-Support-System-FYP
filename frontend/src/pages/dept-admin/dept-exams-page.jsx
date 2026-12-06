import { useAuthStore } from '../../store/auth.store';
import ExamScheduleWorkbench from '../../features/exams/exam-schedule-workbench';

export default function DeptExamsPage() {
  const { user } = useAuthStore();
  const departmentId = user?.departmentId || 1;
  const departmentName = user?.departmentName || 'Department';

  return (
    <ExamScheduleWorkbench
      scopedDepartmentId={departmentId}
      departmentName={departmentName}
      isSuperAdmin={false}
    />
  );
}
