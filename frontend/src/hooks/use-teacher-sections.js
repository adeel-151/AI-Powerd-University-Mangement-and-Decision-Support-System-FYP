import { useState, useMemo, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

/**
 * Fetches authenticated teacher profile and assigned sections without fake ID fallbacks.
 */
export function useTeacherProfileAndSections(queryKeyPrefix = 'teacher') {
  const {
    data: teacherProfile,
    isLoading: isLoadingProfile,
    isError: isProfileError,
    error: profileError,
    refetch: refetchTeacher,
  } = useQuery({
    queryKey: [`${queryKeyPrefix}-me`],
    queryFn: async () => {
      const res = await api.get('/teachers/me');
      return res?.data ?? res ?? null;
    },
  });

  const teacherId = teacherProfile?.id || null;

  const {
    data: sectionsData = [],
    isLoading: isLoadingSections,
    isError: isSectionsError,
    refetch: refetchSections,
  } = useQuery({
    queryKey: [`${queryKeyPrefix}-sections`, teacherId],
    queryFn: async () => {
      const res = await api.get(`/teachers/${teacherId}/sections`);
      const list = res?.data ?? res;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(teacherId),
  });

  const sections = useMemo(
    () => (Array.isArray(sectionsData) ? sectionsData : []),
    [sectionsData]
  );

  return {
    teacherProfile,
    teacherId,
    sections,
    isLoadingProfile,
    isLoadingSections,
    isProfileError,
    isSectionsError,
    profileError,
    refetchTeacher,
    refetchSections,
  };
}

/**
 * Manages cascading Department -> Semester -> Section Name -> Course -> Section ID selection
 * for teacher workspaces, with optional initial sectionId (e.g. from URL query params).
 */
export function useTeacherCascadingSections(sections = [], initialSectionId = '') {
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedSectionName, setSelectedSectionName] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [appliedInitialId, setAppliedInitialId] = useState('');

  const handleQuickSectionSelect = useCallback(
    (secId) => {
      const target = sections.find((s) => String(s.id || s.sectionId) === String(secId));
      if (!target) return false;
      setSelectedDeptId(String(target.departmentId || target.departmentName || ''));
      setSelectedSemester(String(target.semester || 1));
      setSelectedSectionName(target.sectionName || '');
      setSelectedCourseId(String(target.courseId || ''));
      setSelectedSectionId(String(target.id || target.sectionId));
      return true;
    },
    [sections]
  );

  // Apply URL/initial sectionId once sections load
  useEffect(() => {
    if (!initialSectionId || sections.length === 0) return;
    if (String(appliedInitialId) === String(initialSectionId)) return;
    if (handleQuickSectionSelect(initialSectionId)) {
      setAppliedInitialId(String(initialSectionId));
    }
  }, [initialSectionId, sections, appliedInitialId, handleQuickSectionSelect]);

  const departments = useMemo(() => {
    const map = new Map();
    sections.forEach((sec) => {
      const id = String(sec.departmentId || sec.departmentName || '');
      if (id && !map.has(id)) {
        map.set(id, {
          id,
          name: sec.departmentName || 'General Department',
          code: sec.departmentCode || 'DEPT',
        });
      }
    });
    return Array.from(map.values());
  }, [sections]);

  useEffect(() => {
    if (departments.length > 0 && !selectedDeptId) {
      setSelectedDeptId(departments[0].id);
    }
  }, [departments, selectedDeptId]);

  const availableSemesters = useMemo(() => {
    if (!selectedDeptId) return [];
    const set = new Set();
    sections
      .filter((s) => String(s.departmentId || s.departmentName) === String(selectedDeptId))
      .forEach((s) => {
        if (s.semester) set.add(Number(s.semester));
      });
    return Array.from(set).sort((a, b) => a - b);
  }, [sections, selectedDeptId]);

  useEffect(() => {
    if (availableSemesters.length > 0) {
      if (!selectedSemester || !availableSemesters.includes(Number(selectedSemester))) {
        setSelectedSemester(String(availableSemesters[0]));
      }
    } else if (selectedSemester) {
      setSelectedSemester('');
    }
  }, [availableSemesters, selectedSemester]);

  const availableSectionNames = useMemo(() => {
    if (!selectedDeptId || !selectedSemester) return [];
    const set = new Set();
    sections
      .filter(
        (s) =>
          String(s.departmentId || s.departmentName) === String(selectedDeptId) &&
          Number(s.semester) === Number(selectedSemester)
      )
      .forEach((s) => {
        if (s.sectionName) set.add(s.sectionName);
      });
    return Array.from(set).sort();
  }, [sections, selectedDeptId, selectedSemester]);

  useEffect(() => {
    if (availableSectionNames.length > 0) {
      if (!selectedSectionName || !availableSectionNames.includes(selectedSectionName)) {
        setSelectedSectionName(availableSectionNames[0]);
      }
    } else if (selectedSectionName) {
      setSelectedSectionName('');
    }
  }, [availableSectionNames, selectedSectionName]);

  const availableCourses = useMemo(() => {
    if (!selectedDeptId || !selectedSemester || !selectedSectionName) return [];
    return sections.filter(
      (s) =>
        String(s.departmentId || s.departmentName) === String(selectedDeptId) &&
        Number(s.semester) === Number(selectedSemester) &&
        s.sectionName === selectedSectionName
    );
  }, [sections, selectedDeptId, selectedSemester, selectedSectionName]);

  useEffect(() => {
    if (availableCourses.length > 0) {
      const match =
        availableCourses.find((c) => String(c.courseId) === String(selectedCourseId)) ||
        availableCourses[0];
      setSelectedCourseId(String(match.courseId));
      setSelectedSectionId(String(match.id || match.sectionId));
    } else {
      if (selectedCourseId) setSelectedCourseId('');
      if (selectedSectionId) setSelectedSectionId('');
    }
  }, [availableCourses, selectedCourseId, selectedSectionId]);

  const selectedSection = useMemo(() => {
    return (
      sections.find((s) => String(s.id || s.sectionId) === String(selectedSectionId)) ||
      sections[0] ||
      null
    );
  }, [sections, selectedSectionId]);

  return {
    selectedDeptId,
    setSelectedDeptId,
    selectedSemester,
    setSelectedSemester,
    selectedSectionName,
    setSelectedSectionName,
    selectedCourseId,
    setSelectedCourseId,
    selectedSectionId,
    setSelectedSectionId,
    departments,
    availableSemesters,
    availableSectionNames,
    availableCourses,
    selectedSection,
    handleQuickSectionSelect,
  };
}
