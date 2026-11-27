import TimetableCollisionStudio from '../../features/timetable/timetable-collision-studio';

export default function TimetablePage() {
  return (
    <TimetableCollisionStudio
      scopedDepartmentId={null}
      departmentName="University Master Schedule"
      isSuperAdmin={true}
    />
  );
}
