import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import api, { unwrapPaginatedResponse } from '../../lib/api';
import { getErrorMessage } from '../../lib/error-utils';
import { exportToCsv, parseCsvString } from '../../lib/export-table';
import { getLocalDateString } from '../../lib/formatters';
import {
  BookOpen,
  Search,
  Plus,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  UploadCloud,
  Download,
  CheckSquare,
  Square,
  FileSpreadsheet,
  AlertTriangle,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
  Check,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { TableSkeleton } from '../../components/common/skeleton-loaders';
import CopyIdBadge from '../../components/common/copy-id-badge';

export default function TeachersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedDesignation, setSelectedDesignation] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);

  // Modals & Drawers
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false);
  const [isCreatingTeacher, setIsCreatingTeacher] = useState(false);

  // Multi-Select State
  const [selectedTeacherIds, setSelectedTeacherIds] = useState([]);
  const [isBulkStatusModalOpen, setIsBulkStatusModalOpen] = useState(false);
  const [bulkTargetStatus, setBulkTargetStatus] = useState('active');

  // Bulk Import State (Dry-Run Pattern)
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [importInputMode, setImportInputMode] = useState('file'); // 'file' | 'paste'
  const [bulkCsvText, setBulkCsvText] = useState('');
  const [bulkImportFileName, setBulkImportFileName] = useState('');
  const [validationReport, setValidationReport] = useState(null);
  const [bulkPreviewFilter, setBulkPreviewFilter] = useState('all'); // 'all' | 'valid' | 'errors'

  // Course Section Allocation State
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // New Faculty Form State
  const initialFormData = {
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '+92-300-1234567',
    employeeId: '',
    departmentId: 1,
    designation: 'Assistant Professor',
    qualification: 'Ph.D. in Computer Science',
    specialization: 'Artificial Intelligence & Data Systems',
    password: 'Password123!',
  };
  const [formData, setFormData] = useState(initialFormData);

  // 1. Query Teachers
  const {
    data: responseData,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['teachers-directory', page, search, selectedDept, selectedDesignation, selectedStatus],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (search) params.append('search', search);
      if (selectedDept) params.append('departmentId', selectedDept);
      if (selectedDesignation) params.append('designation', selectedDesignation);
      if (selectedStatus) params.append('status', selectedStatus);

      const res = await api.get(`/teachers?${params.toString()}`);
      return unwrapPaginatedResponse(res, 10);
    },
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    const hasOpenModal =
      isDetailsOpen || isOnboardModalOpen || isBulkStatusModalOpen || isBulkImportOpen;
    if (!hasOpenModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsDetailsOpen(false);
        setIsOnboardModalOpen(false);
        setIsBulkStatusModalOpen(false);
        setIsBulkImportOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDetailsOpen, isOnboardModalOpen, isBulkStatusModalOpen, isBulkImportOpen]);

  // 2. Query Departments for filter & forms
  const { data: departmentsData } = useQuery({
    queryKey: ['departments-list'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data || [];
    },
  });

  // 3. Query Assigned Sections for Selected Teacher
  const {
    data: assignedSectionsData,
    isLoading: isSectionsLoading,
    refetch: refetchTeacherSections,
  } = useQuery({
    queryKey: ['teacher-assigned-sections', selectedTeacher?.id],
    queryFn: async () => {
      if (!selectedTeacher?.id) return [];
      const res = await api.get(`/teachers/${selectedTeacher.id}/sections`);
      return res.data || [];
    },
    enabled: Boolean(selectedTeacher?.id && isDetailsOpen),
  });

  // 4. Query Unassigned Sections available to allocate
  const {
    data: unassignedSectionsData,
    refetch: refetchUnassigned,
  } = useQuery({
    queryKey: ['unassigned-sections', selectedTeacher?.departmentId],
    queryFn: async () => {
      const qs = selectedTeacher?.departmentId
        ? `?departmentId=${selectedTeacher.departmentId}`
        : '';
      const res = await api.get(`/teachers/unassigned-sections${qs}`);
      return res.data || [];
    },
    enabled: Boolean(selectedTeacher?.id && isDetailsOpen),
  });

  const teachersList = responseData?.items || [];
  const pagination = responseData?.pagination || { total: 0, totalPages: 1 };
  const departments = departmentsData || [];
  const assignedSections = assignedSectionsData || [];
  const unassignedSections = unassignedSectionsData || [];

  // Multi-Select Helpers
  const allCurrentPageIds = teachersList.map((t) => t.id);
  const isAllSelected = allCurrentPageIds.length > 0 && allCurrentPageIds.every((id) => selectedTeacherIds.includes(id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedTeacherIds((prev) => prev.filter((id) => !allCurrentPageIds.includes(id)));
    } else {
      setSelectedTeacherIds((prev) => Array.from(new Set([...prev, ...allCurrentPageIds])));
    }
  };

  const handleToggleTeacher = (teacherId) => {
    setSelectedTeacherIds((prev) =>
      prev.includes(teacherId) ? prev.filter((id) => id !== teacherId) : [...prev, teacherId]
    );
  };

  // CSV Sample Template Download
  const handleDownloadSampleCsv = () => {
    const headers = [
      'firstName', 'lastName', 'email', 'employeeId', 'department',
      'designation', 'qualification', 'specialization', 'phoneNumber', 'joiningDate'
    ];
    const sample1 = [
      'Tariq', 'Mahmood', 'tariq.mahmood@unismart.edu', 'EMP-CS-101', 'Computer Science',
      'Professor', 'Ph.D. in Distributed Computing (MIT)', 'Cloud Systems & Big Data', '0300-1112233', '2024-08-15'
    ];
    const sample2 = [
      'Zainab', 'Abbas', 'zainab.abbas@unismart.edu', 'EMP-CS-102', 'Computer Science',
      'Associate Professor', 'Ph.D. in Artificial Intelligence (Oxford)', 'Natural Language Processing', '0301-2223344', '2024-09-01'
    ];
    const sample3 = [
      'Farhan', 'Qureshi', 'farhan.qureshi@unismart.edu', 'EMP-IT-201', 'Information Technology',
      'Assistant Professor', 'Ph.D. in Cyber Security (NUS)', 'Applied Cryptography & Networks', '0302-3334455', '2025-01-10'
    ];
    const sample4 = [
      'Sara', 'Nawaz', 'sara.nawaz@unismart.edu', 'EMP-CS-103', 'Computer Science',
      'Lecturer', 'MS in Software Engineering (NUST)', 'Full-Stack Software Architecture', '0303-4445566', '2025-02-01'
    ];

    const csvContent = [
      headers.join(','),
      sample1.join(','),
      sample2.join(','),
      sample3.join(','),
      sample4.join(','),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'unismart_faculty_bulk_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.info('Sample faculty template downloaded!');
  };

  // Export Faculty Directory to CSV
  const handleExportCsv = () => {
    const targetTeachers = selectedTeacherIds.length > 0
      ? teachersList.filter((t) => selectedTeacherIds.includes(t.id))
      : teachersList;

    if (targetTeachers.length === 0) {
      toast.error('No faculty records to export.');
      return;
    }

    const columns = [
      { header: 'Employee ID', accessor: (t) => t.employeeId || '' },
      { header: 'Full Name', accessor: (t) => t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() },
      { header: 'Email', accessor: (t) => t.email || '' },
      { header: 'Phone', accessor: (t) => t.phoneNumber || '' },
      { header: 'Department', accessor: (t) => t.departmentName || '' },
      { header: 'Designation', accessor: (t) => t.designation || '' },
      { header: 'Qualification', accessor: (t) => t.qualification || '' },
      { header: 'Specialization', accessor: (t) => t.specialization || '' },
      { header: 'Workload (Cr Hrs)', accessor: (t) => `${t.currentWorkloadHours || 0} / ${t.maxWorkloadHours || 15}` },
      { header: 'Status', accessor: (t) => t.status || 'active' },
    ];

    exportToCsv(
      targetTeachers,
      columns,
      `unismart_faculty_export_${getLocalDateString()}.csv`
    );
    toast.success(`Exported ${targetTeachers.length} faculty records to CSV!`);
  };

  // Bulk Mutations
  const validateBulkMutation = useMutation({
    mutationFn: async (rows) => {
      const res = await api.post('/teachers/bulk-validate', { rows });
      return res.data;
    },
    onSuccess: (report) => {
      setValidationReport(report);
      if (report.summary.errorRows > 0) {
        toast.warning(`Validation completed: ${report.summary.validRows} valid rows, ${report.summary.errorRows} rejected rows.`);
      } else {
        toast.success(`All ${report.summary.validRows} faculty records are verified and ready to commit!`);
      }
    },
    onError: (err) => {
      toast.error(err.message || 'Validation failed. Check CSV formatting.');
    },
  });

  const commitBulkMutation = useMutation({
    mutationFn: async (teachers) => {
      const res = await api.post('/teachers/bulk-import', { teachers });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(`Success! ${data.importedCount} faculty members imported into university database.`);
      setIsBulkImportOpen(false);
      setValidationReport(null);
      setBulkCsvText('');
      setBulkImportFileName('');
      queryClient.invalidateQueries({ queryKey: ['teachers-directory'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to import faculty records.'));
    },
  });

  const bulkStatusMutation = useMutation({
    mutationFn: async ({ teacherIds, status }) => {
      const res = await api.patch('/teachers/bulk-status', { teacherIds, status });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Employment status updated for selected faculty members!');
      setIsBulkStatusModalOpen(false);
      setSelectedTeacherIds([]);
      queryClient.invalidateQueries({ queryKey: ['teachers-directory'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update faculty status.'));
    },
  });

  // Course Section Allocation Mutations
  const allocateSectionMutation = useMutation({
    mutationFn: async ({ teacherId, sectionId }) => {
      const res = await api.post(`/teachers/${teacherId}/allocate-section`, { sectionId });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Course section successfully allocated to instructor!');
      setSelectedSectionId('');
      refetchTeacherSections();
      refetchUnassigned();
      queryClient.invalidateQueries({ queryKey: ['teachers-directory'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to allocate section. Schedule clash detected.'));
    },
  });

  const deallocateSectionMutation = useMutation({
    mutationFn: async ({ teacherId, sectionId }) => {
      const res = await api.delete(`/teachers/${teacherId}/sections/${sectionId}`);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Course section unassigned.');
      refetchTeacherSections();
      refetchUnassigned();
      queryClient.invalidateQueries({ queryKey: ['teachers-directory'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to deallocate section.'));
    },
  });

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        setBulkCsvText(content);
        const parsed = parseCsvString(content);
        if (parsed.length === 0) {
          toast.error('The uploaded CSV file is empty or missing data rows.');
          return;
        }
        validateBulkMutation.mutate(parsed);
      }
    };
    reader.readAsText(file);
  };

  const handleValidatePastedCsv = () => {
    if (!bulkCsvText.trim()) {
      toast.error('Please paste CSV rows first.');
      return;
    }
    const parsed = parseCsvString(bulkCsvText);
    if (parsed.length === 0) {
      toast.error('Could not detect valid CSV format. Please ensure header row is present.');
      return;
    }
    validateBulkMutation.mutate(parsed);
  };

  const handleOpenDetails = (teacher) => {
    setSelectedTeacher(teacher);
    setIsDetailsOpen(true);
    setSelectedSectionId('');
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    if (isCreatingTeacher) return;
    setIsCreatingTeacher(true);
    try {
      const payload = {
        email: formData.email.trim(),
        password: formData.password,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        employeeId: formData.employeeId.trim(),
        departmentId: Number(formData.departmentId),
        designation: formData.designation,
        status: 'active',
      };
      if (formData.phoneNumber?.trim()) payload.phoneNumber = formData.phoneNumber.trim();
      if (formData.qualification?.trim()) payload.qualification = formData.qualification.trim();
      if (formData.specialization?.trim()) payload.specialization = formData.specialization.trim();

      await api.post('/teachers', payload);

      toast.success(`Faculty profile created for ${formData.firstName} ${formData.lastName}!`);
      setIsOnboardModalOpen(false);
      setFormData(initialFormData);
      queryClient.invalidateQueries({ queryKey: ['teachers-directory'] });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to onboard faculty member.'));
    } finally {
      setIsCreatingTeacher(false);
    }
  };

  // Workload Visual Indicator Helper
  const getWorkloadBadge = (currentHours = 0, maxHours = 12) => {
    const cur = Number(currentHours) || 0;
    const max = Number(maxHours) || 12;
    const percent = Math.round((cur / max) * 100);

    let colorClass = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    let barColor = 'bg-emerald-500';

    if (percent > 100) {
      colorClass = 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
      barColor = 'bg-rose-500';
    } else if (percent >= 75) {
      colorClass = 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
      barColor = 'bg-amber-500';
    } else if (percent === 0) {
      colorClass = 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
      barColor = 'bg-blue-500';
    }

    return (
      <div className="space-y-1 min-w-[130px]">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="font-bold text-foreground">
            {cur} / {max} <span className="text-[10px] text-muted-foreground font-sans">Cr Hrs</span>
          </span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${colorClass}`}>
            {percent > 100 ? 'Overload' : `${percent}%`}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Faculty <span className="text-gradient-primary">Directory</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage academic professors, credit hour workloads, and course section allocations. Total:{' '}
            <strong className="text-foreground">{pagination.total}</strong> faculty members.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="btn-icon"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin text-primary' : ''}`} />
          </button>

          <button
            onClick={handleExportCsv}
            className="btn-secondary"
            title="Export faculty to CSV"
          >
            <Download className="w-4 h-4 text-primary" />
            <span>Export CSV {selectedTeacherIds.length > 0 ? `(${selectedTeacherIds.length})` : ''}</span>
          </button>

          <button
            onClick={() => {
              setValidationReport(null);
              setBulkCsvText('');
              setBulkImportFileName('');
              setIsBulkImportOpen(true);
            }}
            className="btn-soft-primary"
            title="Bulk import faculty via CSV dry-run engine"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Bulk Import (CSV)</span>
          </button>

          <button
            onClick={() => {
              setFormData(initialFormData);
              setIsOnboardModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Onboard Faculty Member</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bento-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input (5 cols) */}
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by professor name, employee ID, specialization, or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
          />
        </div>

        {/* Department Filter (3 cols) */}
        <div className="lg:col-span-3">
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Academic Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} - {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Designation Filter (2 cols) */}
        <div className="lg:col-span-2">
          <select
            value={selectedDesignation}
            onChange={(e) => {
              setSelectedDesignation(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Ranks</option>
            <option value="Professor">Professor</option>
            <option value="Associate Professor">Associate Professor</option>
            <option value="Assistant Professor">Assistant Professor</option>
            <option value="Lecturer">Lecturer</option>
          </select>
        </div>

        {/* Status Filter (2 cols) */}
        <div className="lg:col-span-2">
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="on_leave">On Leave</option>
            <option value="resigned">Resigned</option>
            <option value="retired">Retired</option>
          </select>
        </div>
      </div>

      {/* Teachers Data Table */}
      {isLoading ? (
        <TableSkeleton rows={8} cols={7} />
      ) : (
        <div className="bento-card overflow-hidden">
          <div className="overflow-x-auto dashboard-scrollbar">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-muted/40 border-b border-border/80 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer inline-flex items-center justify-center"
                      title={isAllSelected ? 'Deselect All On Page' : 'Select All On Page'}
                    >
                      {isAllSelected ? (
                        <CheckSquare className="w-4 h-4 text-primary" />
                      ) : (
                        <Square className="w-4 h-4 text-muted-foreground/60" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4">Faculty Member</th>
                  <th className="py-3 px-4">Employee ID</th>
                  <th className="py-3 px-4">Department & Rank</th>
                  <th className="py-3 px-4">Workload Capacity</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {teachersList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-muted-foreground">
                      <BookOpen className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="font-semibold text-sm">No faculty members found</p>
                      <p className="text-xs">Adjust search filters or onboard new professors.</p>
                    </td>
                  </tr>
                ) : (
                  teachersList.map((teacher) => {
                  const isSelected = selectedTeacherIds.includes(teacher.id);
                  return (
                    <tr
                      key={teacher.id}
                      className={`hover:bg-muted/20 transition-colors ${
                        isSelected ? 'bg-primary/5 dark:bg-primary/10' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleTeacher(teacher.id)}
                          className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer inline-flex items-center justify-center"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-primary" />
                          ) : (
                            <Square className="w-4 h-4 text-muted-foreground/40 hover:text-muted-foreground" />
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-teal-500 to-[#16345C] flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {teacher.firstName?.[0] || 'T'}
                            {teacher.lastName?.[0] || ''}
                          </div>
                          <div className="overflow-hidden">
                            <p className="font-bold text-foreground text-xs truncate">
                              {teacher.designation?.startsWith('Prof') ? '' : 'Prof. '}
                              {teacher.fullName || `${teacher.firstName} ${teacher.lastName}`}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate font-mono">
                              {teacher.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono">
                        <CopyIdBadge value={teacher.employeeId} label="Employee ID" showToast />
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground text-xs">
                          {teacher.designation || 'Professor'}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {teacher.departmentName || 'Computer Science'}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {getWorkloadBadge(teacher.currentWorkloadHours, teacher.maxWorkloadHours)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold capitalize
                          ${
                            teacher.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : teacher.status === 'on_leave'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {teacher.status || 'Active'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => handleOpenDetails(teacher)}
                          className="btn-secondary btn-sm"
                          title="Manage Faculty Profile & Course Allocations"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-primary" />
                          <span>Courses & Profile</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-border/80 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing Page <span className="font-bold text-foreground">{page}</span> of{' '}
            <span className="font-bold text-foreground">{pagination.totalPages || 1}</span> ({pagination.total} records)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="btn-icon-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= (pagination.totalPages || 1)}
              className="btn-icon-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Floating Multi-Select Bulk Actions Bar */}
      {selectedTeacherIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white backdrop-blur-md px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-4 animate-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2 font-semibold text-xs border-r border-slate-700 pr-4">
            <span className="w-5 h-5 rounded-full bg-teal-500 text-slate-950 font-bold flex items-center justify-center text-[11px]">
              {selectedTeacherIds.length}
            </span>
            <span>Faculty Selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsBulkStatusModalOpen(true)}
              className="btn-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-400" />
              <span>Update Status</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="btn-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => setSelectedTeacherIds([])}
              className="btn-icon-sm hover:bg-slate-800 text-slate-400 hover:text-white ml-1"
              title="Deselect All"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. FACULTY PROFILE & COURSE ALLOCATION MODAL (SOLID WHITE)*/}
      {/* ======================================================== */}
      {isDetailsOpen && selectedTeacher && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setIsDetailsOpen(false)}
        >
          <div
            className="modal-surface rounded-2xl w-full max-w-3xl max-h-[88vh] overflow-y-auto p-6 space-y-6 relative dashboard-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsDetailsOpen(false)}
              className="btn-icon-sm absolute right-4 top-4"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Profile Overview */}
            <div className="flex items-center gap-4 border-b border-border pb-5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#10A6A6] to-[#16345C] flex items-center justify-center text-white text-xl font-bold shadow-md shadow-teal-500/20 shrink-0">
                {selectedTeacher.firstName?.[0] || 'T'}
                {selectedTeacher.lastName?.[0] || ''}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-extrabold text-foreground truncate">
                    {selectedTeacher.designation?.startsWith('Prof') ? '' : 'Prof. '}
                    {selectedTeacher.fullName || `${selectedTeacher.firstName} ${selectedTeacher.lastName}`}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold capitalize">
                    {selectedTeacher.status || 'Active'}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">{selectedTeacher.email}</p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="text-xs font-bold text-teal-600 dark:text-teal-400 font-mono bg-teal-500/10 px-2 py-0.5 rounded-md border border-teal-500/20">
                    {selectedTeacher.employeeId}
                  </span>
                  <span className="text-muted-foreground/50">•</span>
                  <span className="text-xs text-muted-foreground font-medium">
                    {selectedTeacher.designation} — {selectedTeacher.departmentName}
                  </span>
                </div>
              </div>
            </div>

            {/* Workload Capacity Gauge Card */}
            <div className="modal-well p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Active Semester Workload
                  </span>
                  <div className="text-lg font-extrabold text-foreground font-mono mt-0.5">
                    {selectedTeacher.currentWorkloadHours || 0} / {selectedTeacher.maxWorkloadHours || 15}{' '}
                    <span className="text-xs font-sans text-muted-foreground font-normal">Credit Hours</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Teaching Load
                  </span>
                  <div className="text-xs font-bold text-foreground mt-0.5">
                    {selectedTeacher.activeSectionsCount || assignedSections.length} Active Course Sections
                  </div>
                </div>
              </div>

              {/* Workload Progress Bar */}
              <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    (Number(selectedTeacher.currentWorkloadHours) || 0) > (Number(selectedTeacher.maxWorkloadHours) || 15)
                      ? 'bg-rose-500'
                      : (Number(selectedTeacher.currentWorkloadHours) || 0) >= (Number(selectedTeacher.maxWorkloadHours) || 15) * 0.75
                      ? 'bg-amber-500'
                      : 'bg-teal-500'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(((Number(selectedTeacher.currentWorkloadHours) || 0) / (Number(selectedTeacher.maxWorkloadHours) || 15)) * 100)
                    )}%`,
                  }}
                />
              </div>

              {(Number(selectedTeacher.currentWorkloadHours) || 0) >= (Number(selectedTeacher.maxWorkloadHours) || 15) && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5 pt-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Faculty has reached maximum recommended credit hours for their rank.</span>
                </p>
              )}
            </div>

            {/* Section A: Assigned Courses */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Currently Assigned Course Sections ({assignedSections.length})</span>
                </h4>
              </div>

              {isSectionsLoading ? (
                <div className="p-6 text-center text-muted-foreground">
                  <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1" />
                  <span className="text-xs">Loading course sections...</span>
                </div>
              ) : assignedSections.length === 0 ? (
                <div className="p-5 text-center modal-well text-muted-foreground text-xs">
                  No courses currently allocated to this faculty member. Allocate an open section below.
                </div>
              ) : (
                <div className="border border-border rounded-xl overflow-hidden dashboard-scrollbar max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-secondary/60 border-b border-border text-muted-foreground font-bold text-[11px] uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Course Code & Title</th>
                        <th className="py-2.5 px-3">Academic Cohort (Dept • Batch • Sem • Sec)</th>
                        <th className="py-2.5 px-3 text-center">Credit Hours</th>
                        <th className="py-2.5 px-3">Weekly Schedule</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border font-medium">
                      {assignedSections.map((sec) => (
                        <tr key={sec.id} className="hover:bg-muted/50 transition-colors">
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-foreground font-mono">{sec.courseCode}</span>
                            <span className="text-muted-foreground block text-[11px] truncate max-w-[200px]">
                              {sec.courseTitle}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap items-center gap-1 text-[10px]">
                              <span className="font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                {sec.departmentCode || sec.departmentName || 'CS'}
                              </span>
                              <span className="font-medium px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                                Batch {sec.batchYear || '2026'}
                              </span>
                              <span className="font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                Sem {sec.semester || 1}
                              </span>
                              <span className="font-extrabold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                Sec {sec.sectionName}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-foreground">
                            {sec.creditHours}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-muted-foreground">
                            {sec.schedule && sec.schedule.length > 0 ? (
                              sec.schedule.map((slot, sIdx) => (
                                <div key={sIdx} className="capitalize">
                                  {slot.dayOfWeek}: {slot.startTime}–{slot.endTime} ({slot.roomNumber})
                                </div>
                              ))
                            ) : (
                              <span className="text-muted-foreground/70 italic">No slot scheduled</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                deallocateSectionMutation.mutate({
                                  teacherId: selectedTeacher.id,
                                  sectionId: sec.id,
                                })
                              }
                              disabled={deallocateSectionMutation.isPending}
                              className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                              title="Unassign section"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Unassign</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Section B: Allocate Open Section */}
            <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/20 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Allocate Course Section to Faculty</span>
              </h4>

              <div className="flex flex-col sm:flex-row items-center gap-2">
                <select
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="input-pro flex-1 text-xs cursor-pointer"
                >
                  <option value="">-- Choose an open unassigned section --</option>
                  {unassignedSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      [{sec.departmentCode || 'CS'}] Batch {sec.batchYear || '2026'} · Sem {sec.semester || 1} · Sec {sec.sectionName} — {sec.courseCode} {sec.courseTitle} ({sec.creditHours} Cr Hrs)
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (!selectedSectionId) {
                      toast.error('Please select a course section first.');
                      return;
                    }
                    allocateSectionMutation.mutate({
                      teacherId: selectedTeacher.id,
                      sectionId: Number(selectedSectionId),
                    });
                  }}
                  disabled={!selectedSectionId || allocateSectionMutation.isPending}
                  className="btn-ai w-full sm:w-auto shrink-0"
                >
                  {allocateSectionMutation.isPending ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Checking Clash...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Allocate Section</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-teal-700 dark:text-teal-300">
                The allocation engine automatically checks timetable schedules and prevents room or instructor lecture collisions.
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                className="btn-secondary"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. BULK FACULTY IMPORT MODAL (DRY-RUN VALIDATION MATRIX)  */}
      {/* ======================================================== */}
      {isBulkImportOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => {
            if (!commitBulkMutation.isPending) setIsBulkImportOpen(false);
          }}
        >
          <div
            className="modal-surface rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 space-y-6 relative dashboard-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsBulkImportOpen(false)}
              disabled={commitBulkMutation.isPending}
              className="btn-icon-sm absolute right-4 top-4"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-foreground">
                    Bulk Faculty Onboarding & Verification Engine
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Import faculty records via CSV. Pre-validates duplicate emails, employee IDs, and department boundaries.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="btn-secondary btn-sm shrink-0 self-start sm:self-auto"
                title="Download sample CSV format template"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Sample Faculty CSV Template</span>
              </button>
            </div>

            {/* Import Mode Switcher */}
            <div className="flex items-center gap-2 border-b border-border pb-2">
              <button
                type="button"
                onClick={() => setImportInputMode('file')}
                className={`btn-tab ${importInputMode === 'file' ? 'btn-tab-active' : ''}`}
              >
                Upload CSV File
              </button>
              <button
                type="button"
                onClick={() => setImportInputMode('paste')}
                className={`btn-tab ${importInputMode === 'paste' ? 'btn-tab-active' : ''}`}
              >
                Paste CSV Text
              </button>
            </div>

            {/* Mode 1: File Upload */}
            {importInputMode === 'file' && (
              <div className="border-2 border-dashed border-border hover:border-primary rounded-2xl p-6 text-center transition-colors bg-secondary/40">
                <input
                  type="file"
                  id="faculty-csv-file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label
                  htmlFor="faculty-csv-file"
                  className="cursor-pointer flex flex-col items-center justify-center space-y-2"
                >
                  <div className="w-12 h-12 rounded-full bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-primary hover:underline">
                      Click to choose CSV file
                    </span>{' '}
                    <span className="text-xs text-muted-foreground">or drag and drop</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Supports comma-delimited (.csv) with faculty columns
                  </p>
                </label>

                {bulkImportFileName && (
                  <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 bg-card border border-border rounded-lg text-xs font-medium text-foreground shadow-2xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Loaded: {bulkImportFileName}</span>
                  </div>
                )}
              </div>
            )}

            {/* Mode 2: Paste Raw CSV */}
            {importInputMode === 'paste' && (
              <div className="space-y-3">
                <textarea
                  rows={5}
                  value={bulkCsvText}
                  onChange={(e) => setBulkCsvText(e.target.value)}
                  placeholder="Paste CSV rows here (e.g. firstName,lastName,email,employeeId,department,designation,qualification,specialization,phoneNumber,joiningDate)"
                  className="input-pro h-auto p-3 font-mono text-xs resize-y"
                />
                <button
                  type="button"
                  onClick={handleValidatePastedCsv}
                  disabled={validateBulkMutation.isPending}
                  className="btn-ai"
                >
                  {validateBulkMutation.isPending ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Inspect & Run Pre-Validation</span>
                </button>
              </div>
            )}

            {/* Validation Loading State */}
            {validateBulkMutation.isPending && (
              <div className="p-6 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-center space-y-2">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-bold text-foreground">
                  Running Faculty Dry-Run Pre-Validation Engine...
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Checking uniqueness in database (emails, employee IDs), verifying department authorization.
                </p>
              </div>
            )}

            {/* Dry-Run Validation Matrix & Preview Table */}
            {validationReport && !validateBulkMutation.isPending && (
              <div className="space-y-4">
                {/* 4 KPI Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="modal-well p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Total Records
                    </span>
                    <div className="text-xl font-extrabold text-foreground font-mono mt-0.5">
                      {validationReport.summary.totalRows}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Valid & Verified
                    </span>
                    <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 font-mono mt-0.5">
                      {validationReport.summary.validRows}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Warnings
                    </span>
                    <div className="text-xl font-extrabold text-amber-700 dark:text-amber-300 font-mono mt-0.5">
                      {validationReport.summary.warningRows}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                      Rejected (Errors)
                    </span>
                    <div className="text-xl font-extrabold text-rose-700 dark:text-rose-300 font-mono mt-0.5">
                      {validationReport.summary.errorRows}
                    </div>
                  </div>
                </div>

                {/* Filter Tabs for Preview Matrix */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBulkPreviewFilter('all')}
                      className={`btn-tab ${bulkPreviewFilter === 'all' ? 'btn-tab-active' : ''}`}
                    >
                      All ({validationReport.results.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkPreviewFilter('valid')}
                      className={bulkPreviewFilter === 'valid' ? 'btn-success btn-sm' : 'btn-soft-success btn-sm'}
                    >
                      Valid ({validationReport.summary.validRows})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkPreviewFilter('errors')}
                      className={bulkPreviewFilter === 'errors' ? 'btn-danger btn-sm' : 'btn-soft-danger btn-sm'}
                    >
                      Rejected ({validationReport.summary.errorRows})
                    </button>
                  </div>

                  <span className="text-[11px] text-muted-foreground font-medium">
                    Only verified faculty records will be committed to the database.
                  </span>
                </div>

                {/* Preview Matrix Table */}
                <div className="border border-border rounded-xl overflow-hidden max-h-64 overflow-y-auto dashboard-scrollbar">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-secondary/60 border-b border-border text-muted-foreground font-bold text-[11px] uppercase">
                        <th className="py-2.5 px-3 w-12 text-center">Row</th>
                        <th className="py-2.5 px-3">Faculty Name</th>
                        <th className="py-2.5 px-3">Email & Employee ID</th>
                        <th className="py-2.5 px-3">Department & Rank</th>
                        <th className="py-2.5 px-3">Status & Issues</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border font-medium">
                      {validationReport.results
                        .filter((r) => {
                          if (bulkPreviewFilter === 'valid') return r.isValid;
                          if (bulkPreviewFilter === 'errors') return !r.isValid;
                          return true;
                        })
                        .map((row) => (
                          <tr
                            key={row.rowIndex}
                            className={`transition-colors ${
                              !row.isValid ? 'bg-rose-500/5' : 'hover:bg-muted/50'
                            }`}
                          >
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-muted-foreground">
                              #{row.rowIndex}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-foreground">
                              {row.data?.firstName} {row.data?.lastName}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-mono text-foreground text-[11px] truncate max-w-[180px]">
                                {row.data?.email}
                              </div>
                              <div className="font-mono text-muted-foreground text-[10px]">
                                {row.data?.employeeId}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-semibold text-foreground">
                                {row.data?.designation || 'Assistant Professor'}
                              </span>
                              <span className="text-muted-foreground text-[11px]">
                                {' '}• {row.data?.department}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              {row.isValid ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                    <Check className="w-3 h-3" />
                                    <span>Verified</span>
                                  </span>
                                  {row.warnings?.length > 0 && (
                                    <p className="text-[10px] text-amber-600 dark:text-amber-400 font-normal">
                                      {row.warnings.join(', ')}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                    <AlertCircle className="w-3 h-3" />
                                    <span>Rejected</span>
                                  </span>
                                  <ul className="text-[10px] text-rose-600 dark:text-rose-400 list-disc list-inside space-y-0.5">
                                    {row.errors?.map((err, eIdx) => (
                                      <li key={eIdx}>{err}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {/* Commit Action Footer */}
                <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    Ready to commit{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {validationReport.summary.validRows}
                    </strong>{' '}
                    verified faculty records to university database.
                  </p>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setIsBulkImportOpen(false)}
                      disabled={commitBulkMutation.isPending}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={() => commitBulkMutation.mutate(validationReport.validTeachers)}
                      disabled={
                        validationReport.summary.validRows === 0 || commitBulkMutation.isPending
                      }
                      className="btn-primary"
                    >
                      {commitBulkMutation.isPending ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Importing Records...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>
                            Confirm &amp; Import ({validationReport.summary.validRows}) Records
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. BULK STATUS UPDATE MODAL (SOLID WHITE)                */}
      {/* ======================================================== */}
      {isBulkStatusModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!bulkStatusMutation.isPending) setIsBulkStatusModalOpen(false);
          }}
        >
          <div
            className="modal-surface rounded-2xl w-full max-w-md p-6 space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsBulkStatusModalOpen(false)}
              disabled={bulkStatusMutation.isPending}
              className="btn-icon-sm absolute right-4 top-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-foreground">
                  Batch Update Faculty Status
                </h3>
                <p className="text-xs text-muted-foreground">
                  Updating status for {selectedTeacherIds.length} selected faculty members
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-foreground">
                Select Target Status
              </label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'active', label: 'Active', desc: 'Active teaching status & full portal access' },
                  { id: 'on_leave', label: 'On Leave', desc: 'Sabbatical or approved official leave' },
                  { id: 'resigned', label: 'Resigned', desc: 'Faculty departed, archived record' },
                  { id: 'retired', label: 'Retired', desc: 'Emeritus / retired status' },
                ].map((st) => (
                  <label
                    key={st.id}
                    className={`flex items-start gap-3 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      bulkTargetStatus === st.id
                        ? 'bg-teal-500/10 border-teal-500 text-foreground font-medium'
                        : 'border-border hover:bg-muted/50 text-muted-foreground'
                    }`}
                  >
                    <input
                      type="radio"
                      name="bulkFacultyStatus"
                      value={st.id}
                      checked={bulkTargetStatus === st.id}
                      onChange={() => setBulkTargetStatus(st.id)}
                      className="mt-0.5 accent-teal-600"
                    />
                    <div>
                      <p className="font-bold text-foreground">{st.label}</p>
                      <p className="text-[11px] text-muted-foreground">{st.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Department access policies strictly enforced. Department Admins can only modify faculty within their assigned department.
              </span>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsBulkStatusModalOpen(false)}
                disabled={bulkStatusMutation.isPending}
                className="btn-secondary"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() =>
                  bulkStatusMutation.mutate({
                    teacherIds: selectedTeacherIds,
                    status: bulkTargetStatus,
                  })
                }
                disabled={bulkStatusMutation.isPending}
                className="btn-primary"
              >
                {bulkStatusMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Applying...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Apply Status to ({selectedTeacherIds.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. ONBOARD NEW FACULTY MEMBER MODAL                      */}
      {/* ======================================================== */}
      {isOnboardModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="modal-surface w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 relative dashboard-scrollbar">
            <button
              onClick={() => setIsOnboardModalOpen(false)}
              className="btn-icon-sm absolute right-4 top-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1 border-b border-border pb-3">
              <h3 className="text-xl font-bold tracking-tight text-foreground">Onboard New Faculty Member</h3>
              <p className="text-xs text-muted-foreground">
                Registers user identity, security role, and academic departmental allocation.
              </p>
            </div>

            <form onSubmit={handleCreateTeacher} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">First Name</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="e.g. Tariq"
                    className="input-pro text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Last Name</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="e.g. Mahmood"
                    className="input-pro text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Faculty Institutional Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. dr.tariq@unismart.edu"
                  className="input-pro text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Employee ID</label>
                  <input
                    type="text"
                    required
                    value={formData.employeeId}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                    placeholder="EMP-CS-105"
                    className="input-pro text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Department</label>
                  <select
                    value={formData.departmentId}
                    onChange={(e) => setFormData({ ...formData, departmentId: Number(e.target.value) })}
                    className="input-pro text-xs cursor-pointer"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Academic Rank / Designation</label>
                  <select
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="input-pro text-xs cursor-pointer"
                  >
                    <option value="Professor">Professor (Max 12 Cr Hrs)</option>
                    <option value="Associate Professor">Associate Professor (Max 12 Cr Hrs)</option>
                    <option value="Assistant Professor">Assistant Professor (Max 15 Cr Hrs)</option>
                    <option value="Lecturer">Lecturer (Max 18 Cr Hrs)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Highest Degree</label>
                  <input
                    type="text"
                    required
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    placeholder="Ph.D. in Computer Science"
                    className="input-pro text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Research Specialization</label>
                <input
                  type="text"
                  required
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  placeholder="e.g. Distributed Databases, Machine Learning"
                  className="input-pro text-xs"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsOnboardModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingTeacher}
                  className="btn-primary"
                >
                  {isCreatingTeacher ? 'Onboarding...' : 'Confirm & Onboard Faculty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
