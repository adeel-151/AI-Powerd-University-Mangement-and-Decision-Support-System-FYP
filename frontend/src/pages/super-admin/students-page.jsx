import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import api, { unwrapApiData, unwrapPaginatedResponse } from '../../lib/api';
import { getErrorMessage } from '../../lib/error-utils';
import { exportToCsv, parseCsvString } from '../../lib/export-table';
import { getLocalDateString } from '../../lib/formatters';
import {
  Users,
  Search,
  Plus,
  GraduationCap,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  BookOpen,
  Award,
  RefreshCw,
  Eye,
  UserCheck,
  AlertCircle,
  MapPin,
  CheckCircle2,
  Hash,
  IdCard,
  Info,
  Check,
  UploadCloud,
  Download,
  CheckSquare,
  Square,
  FileSpreadsheet,
  AlertTriangle,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { TableSkeleton } from '../../components/common/skeleton-loaders';
import CopyIdBadge from '../../components/common/copy-id-badge';

export default function StudentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [activeEnrollTab, setActiveEnrollTab] = useState('personal'); // 'personal' | 'guardian' | 'academic'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingRoll, setIsGeneratingRoll] = useState(false);
  const [rollSequenceMeta, setRollSequenceMeta] = useState(null);

  // Bulk Operations State
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isBulkStatusModalOpen, setIsBulkStatusModalOpen] = useState(false);
  const [isBulkAssignModalOpen, setIsBulkAssignModalOpen] = useState(false);
  const [bulkTargetStatus, setBulkTargetStatus] = useState('active');
  const [bulkTargetSemester, setBulkTargetSemester] = useState(1);
  const [bulkTargetProgramId, setBulkTargetProgramId] = useState('');
  const [bulkCsvText, setBulkCsvText] = useState('');
  const [bulkImportFileName, setBulkImportFileName] = useState('');
  const [validationReport, setValidationReport] = useState(null);
  const [bulkPreviewFilter, setBulkPreviewFilter] = useState('all'); // 'all' | 'valid' | 'errors'
  const [importInputMode, setImportInputMode] = useState('file'); // 'file' | 'paste'

  // New Student Comprehensive Form State
  const initialFormData = {
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '0300-1234567',
    password: 'Password123!',
    gender: 'Male',
    dateOfBirth: '2005-08-15',
    cnic: '35201-1234567-1',
    fatherName: '',
    guardianPhone: '0300-7654321',
    address: 'House 12, Street 4, Sector G-10',
    city: 'Islamabad',
    rollNumber: '',
    registrationNo: '',
    programId: 1,
    currentSemester: 1,
    admissionQuota: 'merit',
    admissionDate: new Date().toISOString().split('T')[0],
    cgpa: '0.00',
    previousGpa: '3.00',
    previousDegree: 'FSc Pre-Engineering',
    previousMarksPercentage: '82.50',
    previousInstitution: 'Federal Board College Islamabad',
  };

  const [formData, setFormData] = useState(initialFormData);

  // Query Students with dynamic filters
  const {
    data: responseData,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['students-directory', page, search, selectedDepartment, selectedProgram, selectedSemester, selectedStatus],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (search) params.append('search', search);
      if (selectedDepartment) params.append('departmentId', selectedDepartment);
      if (selectedProgram) params.append('programId', selectedProgram);
      if (selectedSemester) params.append('semester', selectedSemester);
      if (selectedStatus) params.append('status', selectedStatus);

      const res = await api.get(`/students?${params.toString()}`);
      return unwrapPaginatedResponse(res, 10);
    },
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    const hasOpenModal =
      isDetailsOpen || isEnrollModalOpen || isBulkImportOpen || isBulkStatusModalOpen || isBulkAssignModalOpen;
    if (!hasOpenModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsDetailsOpen(false);
        setIsEnrollModalOpen(false);
        setIsBulkImportOpen(false);
        setIsBulkStatusModalOpen(false);
        setIsBulkAssignModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDetailsOpen, isEnrollModalOpen, isBulkImportOpen, isBulkStatusModalOpen, isBulkAssignModalOpen]);

  // Query Departments for cascaded hierarchy filter
  const { data: departmentsData } = useQuery({
    queryKey: ['departments-list'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data || [];
    },
  });

  // Query Programs for dropdown filter & form
  const { data: programsData } = useQuery({
    queryKey: ['programs-list'],
    queryFn: async () => {
      const res = await api.get('/programs');
      return res.data || [];
    },
  });

  // Query Academic Summary when student modal is opened
  const { data: academicSummary } = useQuery({
    queryKey: ['student-summary', selectedStudent?.id],
    queryFn: async () => {
      if (!selectedStudent?.id) return null;
      const res = await api.get(`/students/${selectedStudent.id}/academic-summary`);
      return res.data;
    },
    enabled: Boolean(selectedStudent?.id && isDetailsOpen),
  });

  const studentsList = responseData?.items || [];
  const pagination = responseData?.pagination || { total: 0, totalPages: 1 };
  const departments = departmentsData || [];
  const programs = programsData || [];

  // Cascaded filter: Programs filtered by selected department
  const filteredPrograms = selectedDepartment
    ? programs.filter((p) => Number(p.departmentId) === Number(selectedDepartment))
    : programs;

  // Multi-select helpers
  const allCurrentPageIds = studentsList.map((s) => s.id);
  const isAllSelected = allCurrentPageIds.length > 0 && allCurrentPageIds.every((id) => selectedStudentIds.includes(id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedStudentIds((prev) => prev.filter((id) => !allCurrentPageIds.includes(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...allCurrentPageIds])));
    }
  };

  const handleToggleStudent = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  // CSV Sample Template Download
  const handleDownloadSampleCsv = () => {
    const headers = [
      'firstName', 'lastName', 'email', 'rollNumber', 'registrationNo',
      'program', 'currentSemester', 'cgpa', 'phoneNumber', 'gender',
      'cnic', 'fatherName', 'guardianPhone', 'address', 'city',
      'admissionQuota', 'previousDegree'
    ];
    // Notice: Leaving rollNumber blank or 'AUTO' triggers automatic sequential generation by department!
    const sample1 = [
      'Ali', 'Hassan', 'ali.hassan26@unismart.test', 'AUTO', 'AUTO',
      'BSCS', '1', '0.00', '0300-1234567', 'Male',
      '35201-1234567-1', 'Hassan Tariq', '0300-7654321', 'House 14 Sector G-10', 'Islamabad',
      'merit', 'FSc Pre-Engineering'
    ];
    const sample2 = [
      'Ayesha', 'Malik', 'ayesha.malik26@unismart.test', 'AUTO', 'AUTO',
      'BSCY', '1', '0.00', '0301-2345678', 'Female',
      '35202-2345678-2', 'Malik Riaz', '0301-9876543', 'Street 5 Bahria Town', 'Rawalpindi',
      'merit', 'ICS Computer Science'
    ];
    const sample3 = [
      'Hamza', 'Farooq', 'hamza.farooq26@unismart.test', 'AUTO', 'AUTO',
      'BSSE', '3', '3.45', '0302-3456789', 'Male',
      '35201-3456789-3', 'Farooq Ahmed', '0302-8765432', 'House 22 Gulberg III', 'Lahore',
      'self_finance', 'A-Levels Science'
    ];

    const csvContent = [headers.join(','), sample1.join(','), sample2.join(','), sample3.join(',')].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'unismart_students_bulk_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.info('Sample import template downloaded!');
  };

  // CSV Export
  const handleExportCsv = () => {
    const targetStudents = selectedStudentIds.length > 0
      ? studentsList.filter((s) => selectedStudentIds.includes(s.id))
      : studentsList;

    if (targetStudents.length === 0) {
      toast.error('No student records to export.');
      return;
    }

    const columns = [
      { header: 'Roll Number', accessor: (s) => s.rollNumber || '' },
      { header: 'Registration No', accessor: (s) => s.registrationNo || '' },
      { header: 'Full Name', accessor: (s) => s.fullName || `${s.firstName || ''} ${s.lastName || ''}`.trim() },
      { header: 'Email', accessor: (s) => s.email || '' },
      { header: 'Phone', accessor: (s) => s.phoneNumber || '' },
      { header: 'Program', accessor: (s) => s.programName || s.programCode || '' },
      { header: 'Semester', accessor: (s) => s.currentSemester || 1 },
      { header: 'CGPA', accessor: (s) => s.cgpa ?? '0.00' },
      { header: 'Status', accessor: (s) => s.status || 'active' },
      { header: 'Admission Quota', accessor: (s) => s.admissionQuota || 'merit' },
      { header: 'City', accessor: (s) => s.city || '' },
    ];

    exportToCsv(
      targetStudents,
      columns,
      `unismart_students_export_${getLocalDateString()}.csv`
    );
    toast.success(`Exported ${targetStudents.length} student records to CSV!`);
  };

  // Bulk Mutations
  const validateBulkMutation = useMutation({
    mutationFn: async (rows) => {
      const res = await api.post('/students/bulk-validate', { rows });
      return res.data;
    },
    onSuccess: (report) => {
      setValidationReport(report);
      if (report.summary.errorRows > 0) {
        toast.warning(`Validation completed: ${report.summary.validRows} valid rows, ${report.summary.errorRows} rejected rows.`);
      } else {
        toast.success(`All ${report.summary.validRows} student records are verified and ready to import!`);
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Validation failed. Check CSV formatting.'));
    },
  });

  const commitBulkMutation = useMutation({
    mutationFn: async (students) => {
      const res = await api.post('/students/bulk-import', { students });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(`Success! ${data.importedCount} students imported into university database.`);
      setIsBulkImportOpen(false);
      setValidationReport(null);
      setBulkCsvText('');
      setBulkImportFileName('');
      queryClient.invalidateQueries({ queryKey: ['students-directory'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to import student records.'));
    },
  });

  const bulkStatusMutation = useMutation({
    mutationFn: async ({ studentIds, status }) => {
      const res = await api.patch('/students/bulk-status', { studentIds, status });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Academic status updated for selected students!');
      setIsBulkStatusModalOpen(false);
      setSelectedStudentIds([]);
      queryClient.invalidateQueries({ queryKey: ['students-directory'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update student status.'));
    },
  });

  const bulkAssignMutation = useMutation({
    mutationFn: async ({ studentIds, currentSemester, programId }) => {
      const res = await api.patch('/students/bulk-assign', { studentIds, currentSemester, programId });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Batch assignment completed!');
      setIsBulkAssignModalOpen(false);
      setSelectedStudentIds([]);
      queryClient.invalidateQueries({ queryKey: ['students-directory'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to execute batch assignment.'));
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

  const handleOpenDetails = (student) => {
    setSelectedStudent(student);
    setIsDetailsOpen(true);
  };

  // Helper: auto-generate standard sequential Roll & Registration Number from university engine
  const handleAutoGenerateCodes = async (customProgId = null, customYear = null) => {
    const targetProgId = customProgId || formData.programId || (programs[0]?.id);
    if (!targetProgId) {
      toast.warning('Please select a degree program first.');
      return;
    }
    const admissionYear = customYear || (formData.admissionDate ? new Date(formData.admissionDate).getFullYear() : new Date().getFullYear());

    try {
      setIsGeneratingRoll(true);
      const res = await api.get('/students/generate-roll-number', {
        params: {
          programId: Number(targetProgId),
          year: admissionYear,
        },
      });

      const payload = unwrapApiData(res, null);
      if (payload?.rollNumber) {
        const { rollNumber, registrationNo, departmentCode, nextSequence, currentMaxSequence } = payload;
        setFormData((prev) => ({
          ...prev,
          programId: Number(targetProgId),
          rollNumber,
          registrationNo,
        }));
        setRollSequenceMeta({
          departmentCode,
          nextSequence,
          currentMaxSequence,
        });
        toast.success(`Generated ${rollNumber} (Dept: ${departmentCode}, Seq: #${nextSequence})`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to fetch sequential roll number from server.'));
    } finally {
      setIsGeneratingRoll(false);
    }
  };

  // When semester changes, update academic rules
  const handleSemesterChange = (newSem) => {
    const semNum = Number(newSem);
    if (semNum === 1) {
      setFormData((prev) => ({
        ...prev,
        currentSemester: 1,
        cgpa: '0.00',
        previousGpa: '0.00',
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        currentSemester: semNum,
        cgpa: prev.cgpa === '0.00' ? '3.25' : prev.cgpa,
        previousGpa: prev.previousGpa === '0.00' ? '3.30' : prev.previousGpa,
      }));
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();

    const sem = Number(formData.currentSemester);

    // Deep Business Validations
    if (sem > 1) {
      const cgpaNum = Number(formData.cgpa);
      const prevGpaNum = Number(formData.previousGpa);
      if (!formData.cgpa || isNaN(cgpaNum) || cgpaNum < 1.0 || cgpaNum > 4.0) {
        toast.error(`Direct enrollment in Semester ${sem} requires a valid Cumulative CGPA (between 1.00 and 4.00).`);
        setActiveEnrollTab('academic');
        return;
      }
      if (!formData.previousGpa || isNaN(prevGpaNum) || prevGpaNum < 1.0 || prevGpaNum > 4.0) {
        toast.error('Please enter a valid Previous Semester GPA (between 1.00 and 4.00) for lateral admission.');
        setActiveEnrollTab('academic');
        return;
      }
    } else {
      const pct = Number(formData.previousMarksPercentage);
      if (!formData.previousMarksPercentage || isNaN(pct) || pct < 40 || pct > 100) {
        toast.error('First semester fresh intake requires prior intermediate / high school marks percentage (minimum 40%).');
        setActiveEnrollTab('academic');
        return;
      }
    }

    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim()) {
      toast.error('First Name, Last Name, and Email Address are required.');
      setActiveEnrollTab('personal');
      return;
    }

    if (!formData.cnic.trim()) {
      toast.error('CNIC / B-Form number is required.');
      setActiveEnrollTab('personal');
      return;
    }

    if (!formData.fatherName.trim()) {
      toast.error('Father / Guardian name is required.');
      setActiveEnrollTab('guardian');
      return;
    }

    if (!formData.rollNumber.trim() || !formData.registrationNo.trim()) {
      toast.error('Roll Number and Registration Number are required.');
      setActiveEnrollTab('academic');
      return;
    }

    if (!formData.programId) {
      toast.error('Please select a degree program.');
      setActiveEnrollTab('academic');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        password: formData.password || 'Password123!',
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth,
        cnic: formData.cnic.trim(),
        fatherName: formData.fatherName.trim(),
        guardianPhone: formData.guardianPhone.trim(),
        address: formData.address.trim(),
        city: formData.city.trim(),
        rollNumber: formData.rollNumber.trim().toUpperCase(),
        registrationNo: formData.registrationNo.trim().toUpperCase(),
        programId: Number(formData.programId),
        currentSemester: sem,
        admissionQuota: formData.admissionQuota,
        admissionDate: formData.admissionDate,
        cgpa: sem === 1 ? 0.0 : Number(formData.cgpa),
        previousGpa: sem > 1 ? Number(formData.previousGpa) : null,
        previousDegree: formData.previousDegree.trim(),
        previousMarksPercentage: formData.previousMarksPercentage ? Number(formData.previousMarksPercentage) : null,
        previousInstitution: formData.previousInstitution.trim() || null,
        status: 'active',
      };

      await api.post('/students', payload);
      toast.success(
        `Student profile successfully admitted for ${payload.firstName} ${payload.lastName} (${payload.rollNumber})!`
      );
      setIsEnrollModalOpen(false);
      setFormData(initialFormData);
      setActiveEnrollTab('personal');
      queryClient.invalidateQueries({ queryKey: ['students-directory'] });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to admit student.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCgpaBadge = (cgpa, semester) => {
    const sem = Number(semester) || 1;
    const val = Number(cgpa) || 0;

    if (sem === 1 && val === 0) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20 font-mono shadow-2xs">
          Fresh (0.00)
        </span>
      );
    }

    if (val >= 3.5) {
      return (
        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
          {val.toFixed(2)}
        </span>
      );
    }
    if (val >= 3.0) {
      return (
        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
          {val.toFixed(2)}
        </span>
      );
    }
    if (val >= 2.5) {
      return (
        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
          {val.toFixed(2)}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono">
        {val.toFixed(2)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Student <span className="text-gradient-primary">Directory</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage institutional admissions, academic eligibility, and verified student credentials. Total:{' '}
            <strong className="text-foreground">{pagination.total}</strong> registered.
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
            title="Export filtered or selected students to CSV"
          >
            <Download className="w-4 h-4 text-primary" />
            <span>Export CSV {selectedStudentIds.length > 0 ? `(${selectedStudentIds.length})` : ''}</span>
          </button>

          <button
            onClick={() => {
              setValidationReport(null);
              setBulkCsvText('');
              setBulkImportFileName('');
              setIsBulkImportOpen(true);
            }}
            className="btn-soft-primary"
            title="Bulk import students via CSV dry-run engine"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Bulk Import (CSV)</span>
          </button>

          <button
            onClick={() => {
              setFormData(initialFormData);
              setActiveEnrollTab('personal');
              setIsEnrollModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Enroll New Student</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar with Cascaded Department/Program Hierarchy */}
      <div className="bento-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input (4 cols) */}
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by student name, roll number, registration or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
          />
        </div>

        {/* Department Filter (2 cols) */}
        <div className="lg:col-span-2">
          <select
            value={selectedDepartment}
            onChange={(e) => {
              setSelectedDepartment(e.target.value);
              setSelectedProgram(''); // Reset program when department changes
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Cascaded Program Filter (2 cols) */}
        <div className="lg:col-span-2">
          <select
            value={selectedProgram}
            onChange={(e) => {
              setSelectedProgram(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Programs</option>
            {filteredPrograms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Semester Filter (2 cols) */}
        <div className="lg:col-span-2">
          <select
            value={selectedSemester}
            onChange={(e) => {
              setSelectedSemester(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
          >
            <option value="">All Terms</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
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
            <option value="suspended">Suspended</option>
            <option value="graduated">Graduated</option>
            <option value="withdrawn">Withdrawn</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>
      </div>

      {/* Students Table */}
      {isLoading ? (
        <TableSkeleton rows={10} cols={7} />
      ) : (
        <div className="bento-card overflow-hidden">
          <div className="overflow-x-auto dashboard-scrollbar">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border/80 bg-muted/40 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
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
                  <th className="py-3 px-4">Student Profile</th>
                  <th className="py-3 px-4">Roll & Registration</th>
                  <th className="py-3 px-4">Program & Term</th>
                  <th className="py-3 px-4 text-center">Academic Standing</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {studentsList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-muted-foreground">
                      <Users className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="font-semibold text-sm">No students match current search filters</p>
                      <p className="text-xs">Try clearing filters or search keywords.</p>
                    </td>
                  </tr>
                ) : (
                  studentsList.map((student) => {
                  const isSelected = selectedStudentIds.includes(student.id);
                  return (
                    <tr
                      key={student.id}
                      className={`hover:bg-muted/20 transition-colors ${
                        isSelected ? 'bg-primary/5 dark:bg-primary/10' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStudent(student.id)}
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
                            {student.firstName?.[0] || 'S'}
                            {student.lastName?.[0] || ''}
                          </div>
                          <div className="overflow-hidden">
                            <p className="font-bold text-foreground text-xs truncate">
                              {student.fullName || `${student.firstName} ${student.lastName}`}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate font-mono">
                              {student.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono space-y-1">
                        <CopyIdBadge value={student.rollNumber} label="Roll Number" showToast />
                        <div className="text-[11px] text-muted-foreground pl-0.5">{student.registrationNo}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground text-xs">
                          {student.programCode || 'BSCS'}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Semester {student.currentSemester} • {student.departmentName || 'Computer Science'}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {getCgpaBadge(student.cgpa, student.currentSemester)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold capitalize
                          ${
                            student.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : student.status === 'suspended'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {student.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => handleOpenDetails(student)}
                          className="btn-secondary btn-sm"
                          title="Quick View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>

                        <button
                          onClick={() => navigate(`/admin/students/${student.id}`)}
                          className="btn-soft-primary btn-sm"
                          title="Full Editable Student Profile, Fees & Academics"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Manage</span>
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
      {selectedStudentIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white backdrop-blur-md px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-4 animate-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2 font-semibold text-xs border-r border-slate-700 pr-4">
            <span className="w-5 h-5 rounded-full bg-teal-500 text-slate-950 font-bold flex items-center justify-center text-[11px]">
              {selectedStudentIds.length}
            </span>
            <span>Students Selected</span>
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
              onClick={() => setIsBulkAssignModalOpen(true)}
              className="btn-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            >
              <BookOpen className="w-3.5 h-3.5 text-blue-400" />
              <span>Assign Term / Program</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="btn-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => setSelectedStudentIds([])}
              className="btn-icon-sm hover:bg-slate-800 text-slate-400 hover:text-white ml-1"
              title="Deselect All"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Student Details Pure Solid White Modal */}
      {isDetailsOpen && selectedStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setIsDetailsOpen(false)}
        >
          <div
            className="modal-surface rounded-2xl w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 space-y-6 relative dashboard-scrollbar"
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
                {selectedStudent.firstName?.[0] || 'S'}
                {selectedStudent.lastName?.[0] || ''}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-extrabold text-foreground truncate">
                    {selectedStudent.fullName || `${selectedStudent.firstName} ${selectedStudent.lastName}`}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold capitalize">
                    {selectedStudent.status}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">{selectedStudent.email}</p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="text-xs font-bold text-primary font-mono bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
                    {selectedStudent.rollNumber}
                  </span>
                  <span className="text-muted-foreground/50">•</span>
                  <span className="text-xs text-muted-foreground font-medium">
                    {selectedStudent.programName || 'BS Computer Science'}
                  </span>
                </div>
              </div>
            </div>

            {/* Key Academic Metrics */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="modal-well p-3">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                  Academic CGPA
                </span>
                <div className="text-xl font-extrabold text-foreground mt-0.5 font-mono">
                  {selectedStudent.currentSemester === 1 && (Number(selectedStudent.cgpa) === 0 || !selectedStudent.cgpa)
                    ? '0.00 (Fresh)'
                    : selectedStudent.cgpa}
                </div>
                <p className="text-[9px] text-muted-foreground mt-0.5">
                  {selectedStudent.currentSemester === 1 ? 'Exam pending' : 'Cumulative'}
                </p>
              </div>

              <div className="modal-well p-3">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                  Current Term
                </span>
                <div className="text-xl font-extrabold text-foreground mt-0.5">
                  Semester {selectedStudent.currentSemester}
                </div>
                <p className="text-[9px] text-muted-foreground mt-0.5">
                  {selectedStudent.departmentName || 'Academic Unit'}
                </p>
              </div>

              <div className="modal-well p-3">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                  Admission Quota
                </span>
                <div className="text-sm font-extrabold text-primary capitalize mt-1.5">
                  {selectedStudent.admissionQuota || 'Open Merit'}
                </div>
                <p className="text-[9px] text-muted-foreground mt-0.5">Verified Seat</p>
              </div>
            </div>

            {/* Identity & Guardian Details */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <IdCard className="w-4 h-4 text-primary" /> Verified Personal & Guardian Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="modal-well p-3 space-y-0.5">
                  <span className="text-muted-foreground text-[11px]">National CNIC / B-Form:</span>
                  <p className="font-mono font-bold text-foreground">{selectedStudent.cnic || 'N/A'}</p>
                </div>

                <div className="modal-well p-3 space-y-0.5">
                  <span className="text-muted-foreground text-[11px]">Gender & Date of Birth:</span>
                  <p className="font-semibold text-foreground">
                    {selectedStudent.gender || 'Not Recorded'} •{' '}
                    {selectedStudent.dateOfBirth ? new Date(selectedStudent.dateOfBirth).toLocaleDateString() : 'N/A'}
                  </p>
                </div>

                <div className="modal-well p-3 space-y-0.5">
                  <span className="text-muted-foreground text-[11px]">Father / Guardian Name:</span>
                  <p className="font-semibold text-foreground">{selectedStudent.fatherName || 'Not recorded'}</p>
                </div>

                <div className="modal-well p-3 space-y-0.5">
                  <span className="text-muted-foreground text-[11px]">Guardian Emergency Phone:</span>
                  <p className="font-mono font-semibold text-foreground">{selectedStudent.guardianPhone || selectedStudent.phoneNumber || 'N/A'}</p>
                </div>

                <div className="modal-well p-3 space-y-0.5 sm:col-span-2">
                  <span className="text-muted-foreground text-[11px]">Residential Address:</span>
                  <p className="font-medium text-foreground">
                    {selectedStudent.address ? `${selectedStudent.address}, ${selectedStudent.city || ''}` : selectedStudent.city || 'Verified Campus Residence'}
                  </p>
                </div>
              </div>
            </div>

            {/* Admission & Prior Academic Records */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Award className="w-4 h-4 text-purple-600 dark:text-purple-400" /> Prior Academic Record & Admission Credentials
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="modal-well p-3 space-y-0.5">
                  <span className="text-muted-foreground text-[11px]">Registration Number:</span>
                  <p className="font-mono font-bold text-foreground">{selectedStudent.registrationNo}</p>
                </div>

                <div className="modal-well p-3 space-y-0.5">
                  <span className="text-muted-foreground text-[11px]">Admission Date:</span>
                  <p className="font-semibold text-foreground">{selectedStudent.admissionDate || '2026-09-01'}</p>
                </div>

                <div className="modal-well p-3 space-y-0.5">
                  <span className="text-muted-foreground text-[11px]">Prior Qualification / Degree:</span>
                  <p className="font-semibold text-foreground">{selectedStudent.previousDegree || 'Intermediate (HSSC)'}</p>
                </div>

                <div className="modal-well p-3 space-y-0.5">
                  <span className="text-muted-foreground text-[11px]">
                    {selectedStudent.currentSemester > 1 ? 'Prior University GPA:' : 'Intermediate Marks %:'}
                  </span>
                  <p className="font-bold text-foreground font-mono">
                    {selectedStudent.currentSemester > 1
                      ? selectedStudent.previousGpa ? `${selectedStudent.previousGpa} GPA` : `${selectedStudent.cgpa} CGPA`
                      : selectedStudent.previousMarksPercentage ? `${selectedStudent.previousMarksPercentage}%` : '80.00%'}
                  </p>
                </div>

                {selectedStudent.previousInstitution && (
                  <div className="modal-well p-3 space-y-0.5 sm:col-span-2">
                    <span className="text-muted-foreground text-[11px]">Previous Institution / Board:</span>
                    <p className="font-medium text-foreground">{selectedStudent.previousInstitution}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Live Enrolled Courses Preview from Summary */}
            {academicSummary?.enrollments && academicSummary.enrollments.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Active Course Registrations ({academicSummary.enrollments.length})
                </h4>
                <div className="divide-y divide-border border border-border rounded-xl overflow-hidden text-xs max-h-48 overflow-y-auto">
                  {academicSummary.enrollments.map((e, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between hover:bg-muted/50">
                      <div>
                        <span className="font-mono font-bold text-foreground">{e.courseCode}</span>{' '}
                        <span className="text-muted-foreground font-medium">- {e.courseTitle}</span>
                        <div className="text-[10px] text-muted-foreground">
                          {e.creditHours} Credit Hours • Section {e.sectionName}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono bg-secondary text-foreground border border-border">
                        {e.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border">
              <button
                onClick={() => {
                  setIsDetailsOpen(false);
                  navigate(`/admin/students/${selectedStudent.id}`);
                }}
                className="btn-ai w-full sm:w-auto"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open Full Editable Student Profile (Fees & Academics)</span>
              </button>

              <button
                onClick={() => setIsDetailsOpen(false)}
                className="btn-secondary w-full sm:w-auto"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enroll New Student - Solid White Modal with Deep Validations */}
      {isEnrollModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setIsEnrollModalOpen(false)}
        >
          <div
            className="modal-surface rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header p-4 sm:p-5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-xs">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                    Official Student Admission & Enrollment
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Comprehensive student registration, academic eligibility verification, and institutional record creation.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsEnrollModalOpen(false)}
                className="btn-icon-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Navigation Tabs */}
            <div className="flex items-center border-b border-border bg-secondary/40 px-4 py-2 text-xs font-semibold overflow-x-auto gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveEnrollTab('personal')}
                className={`btn-tab ${activeEnrollTab === 'personal' ? 'btn-tab-active' : ''}`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>1. Personal &amp; Identity</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveEnrollTab('guardian')}
                className={`btn-tab ${activeEnrollTab === 'guardian' ? 'btn-tab-active' : ''}`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>2. Guardian &amp; Residence</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveEnrollTab('academic')}
                className={`btn-tab ${activeEnrollTab === 'academic' ? 'btn-tab-active' : ''}`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>3. Academic & Standing</span>
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleCreateStudent} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 dashboard-scrollbar bg-card text-foreground">
              {/* TAB 1: Personal & Identity */}
              {activeEnrollTab === 'personal' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        First Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        placeholder="e.g. Adeel"
                        className="input-pro text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Last Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        placeholder="e.g. Ahmad"
                        className="input-pro text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Gender <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        className="input-pro text-xs cursor-pointer"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Date of Birth <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        max={new Date().toISOString().split('T')[0]}
                        value={formData.dateOfBirth}
                        onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                        className="input-pro text-xs cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        National CNIC / B-Form Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="35201-1234567-1"
                        value={formData.cnic}
                        onChange={(e) => setFormData({ ...formData, cnic: e.target.value })}
                        className="input-pro text-xs font-mono"
                      />
                      <p className="text-[10px] text-muted-foreground mt-0.5">Format: 13 digits (e.g. 35201-1234567-1)</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Student Mobile Phone <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="0300-1234567"
                        value={formData.phoneNumber}
                        onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                        className="input-pro text-xs font-mono"
                      />
                      <p className="text-[10px] text-muted-foreground mt-0.5">Format: 03xx-xxxxxxx or +923xxxxxxxxx</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        University Email <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="student.name@unismart.edu"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="input-pro text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Portal Login Password <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="input-pro text-xs font-mono pr-20"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground">
                          Min 8 chars
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveEnrollTab('guardian')}
                      className="btn-primary"
                    >
                      <span>Proceed to Guardian & Residence</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: Guardian & Residence */}
              {activeEnrollTab === 'guardian' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Father / Guardian Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Muhammad Aslam"
                        value={formData.fatherName}
                        onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                        className="input-pro text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Guardian Emergency Contact Phone <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="0300-7654321"
                        value={formData.guardianPhone}
                        onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                        className="input-pro text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="sm:col-span-1">
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        City / District <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Islamabad"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="input-pro text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Permanent Residential Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. House 12, Street 4, Sector G-10/2"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        className="input-pro text-xs"
                      />
                    </div>
                  </div>

                  <div className="modal-well p-3 text-xs text-muted-foreground flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <p>
                      Emergency contact information is verified during student orientation and used for official disciplinary and fee notifications.
                    </p>
                  </div>

                  <div className="pt-2 flex justify-between">
                    <button
                      type="button"
                      onClick={() => setActiveEnrollTab('personal')}
                      className="btn-secondary"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Back to Personal Details</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveEnrollTab('academic')}
                      className="btn-primary"
                    >
                      <span>Proceed to Academic Standing</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: Academic Admission & Standing */}
              {activeEnrollTab === 'academic' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Degree Program <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={formData.programId}
                        onChange={(e) => {
                          const newProgId = Number(e.target.value);
                          setFormData((prev) => ({ ...prev, programId: newProgId }));
                          handleAutoGenerateCodes(newProgId);
                        }}
                        className="input-pro text-xs cursor-pointer"
                      >
                        {programs.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code} - {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Admission Quota / Seat Type <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={formData.admissionQuota}
                        onChange={(e) => setFormData({ ...formData, admissionQuota: e.target.value })}
                        className="input-pro text-xs cursor-pointer"
                      >
                        <option value="merit">Open Merit (Regular Intake)</option>
                        <option value="self_finance">Self-Finance / Evening Program</option>
                        <option value="transfer">Transfer / Lateral Migration</option>
                        <option value="sports">Sports / Co-Curricular Quota</option>
                        <option value="reserved">Reserved Province / Employee Quota</option>
                        <option value="international">International / Overseas Seat</option>
                      </select>
                    </div>
                  </div>

                  {/* Roll & Registration with Auto-Generate Helper */}
                  <div className="modal-well p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <Hash className="w-3.5 h-3.5 text-primary" /> Institutional Identifiers
                        </span>
                        {rollSequenceMeta && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                            Dept: {rollSequenceMeta.departmentCode} · Seq #{rollSequenceMeta.nextSequence}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={isGeneratingRoll}
                        onClick={() => handleAutoGenerateCodes()}
                        className="text-[11px] font-semibold text-primary hover:text-primary/80 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {isGeneratingRoll ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>{isGeneratingRoll ? 'Calculating Next...' : 'Auto-Generate Next Roll No'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-foreground mb-1">
                          Roll Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. US-2026-CS-00402 or US-2026-CY-00851"
                          value={formData.rollNumber}
                          onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                          className="input-pro text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-foreground mb-1">
                          Registration Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. US-2026-CS-00402"
                          value={formData.registrationNo}
                          onChange={(e) => setFormData({ ...formData, registrationNo: e.target.value })}
                          className="input-pro text-xs font-mono"
                        />
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Sequence format: <span className="font-mono font-semibold text-foreground">US-&#123;YEAR&#125;-&#123;DEPT&#125;-&#123;SEQUENCE&#125;</span>. Contiguous department-wise numbering ensures harmonious alignment across historical and new records.
                    </p>
                  </div>

                  {/* Starting Term & Dynamic GPA Rules */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Starting Semester / Term <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={formData.currentSemester}
                        onChange={(e) => handleSemesterChange(e.target.value)}
                        className="input-pro text-xs cursor-pointer font-bold"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                          <option key={s} value={s}>
                            {s === 1 ? 'Semester 1 (Fresh Undergraduate)' : `Semester ${s} (Lateral / Transfer Entry)`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Admission Date <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.admissionDate}
                        onChange={(e) => setFormData({ ...formData, admissionDate: e.target.value })}
                        className="input-pro text-xs cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* CONDITIONAL ACADEMIC STANDING BANNER & INPUTS */}
                  {Number(formData.currentSemester) === 1 ? (
                    /* Semester 1: Fresh Intake Rules */
                    <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <div>
                          <h5 className="font-bold text-xs text-foreground">
                            Fresh Admission Policy (Semester 1)
                          </h5>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                            First-semester students enter without a prior university GPA. Their university CGPA is locked to{' '}
                            <strong className="text-foreground">0.00</strong> until term examinations conclude. Prior intermediate/high school marks percentage is required for merit eligibility.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-foreground mb-1">
                            University CGPA
                          </label>
                          <input
                            type="text"
                            disabled
                            value="0.00 (Fresh Intake)"
                            className="input-pro text-xs font-mono font-bold text-blue-600 dark:text-blue-400 bg-muted cursor-not-allowed"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-foreground mb-1">
                            Prior Qualification <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. FSc Pre-Engineering / ICS"
                            value={formData.previousDegree}
                            onChange={(e) => setFormData({ ...formData, previousDegree: e.target.value })}
                            className="input-pro text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-foreground mb-1">
                            HSSC Marks % (Min 40%) <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="40.0"
                            max="100.0"
                            required
                            placeholder="e.g. 82.50"
                            value={formData.previousMarksPercentage}
                            onChange={(e) => setFormData({ ...formData, previousMarksPercentage: e.target.value })}
                            className="input-pro text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Semester >= 2: Lateral Entry / Transfer Rules */
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <h5 className="font-bold text-xs text-foreground">
                            Lateral Entry Verification (Semester {formData.currentSemester})
                          </h5>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                            Direct admission into Semester {formData.currentSemester} strictly requires verified academic standing. Cumulative CGPA (1.00 – 4.00) and Last Term GPA are mandatory.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-foreground mb-1">
                            Cumulative CGPA (1.00 - 4.00) <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="1.0"
                            max="4.0"
                            required
                            placeholder="e.g. 3.45"
                            value={formData.cgpa}
                            onChange={(e) => setFormData({ ...formData, cgpa: e.target.value })}
                            className="input-pro text-xs font-mono font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-foreground mb-1">
                            Previous Semester GPA <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="1.0"
                            max="4.0"
                            required
                            placeholder="e.g. 3.50"
                            value={formData.previousGpa}
                            onChange={(e) => setFormData({ ...formData, previousGpa: e.target.value })}
                            className="input-pro text-xs font-mono font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-foreground mb-1">
                            Prior University / Board <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. FAST / NUST / GIKI"
                            value={formData.previousInstitution}
                            onChange={(e) => setFormData({ ...formData, previousInstitution: e.target.value })}
                            className="input-pro text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex justify-between">
                    <button
                      type="button"
                      onClick={() => setActiveEnrollTab('guardian')}
                      className="btn-secondary"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Back to Guardian Details</span>
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="btn-primary"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Admitting Student...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Confirm & Admit Student</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* BULK IMPORT MODAL (DRY-RUN VALIDATION & COMMIT MATRIX)   */}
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
                    Bulk Student Onboarding & Verification Engine
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Import hundreds of students via CSV. Pre-validates duplicate emails, roll numbers, and academic rules.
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
                <span>Sample CSV Template</span>
              </button>
            </div>

            {/* Import Input Mode Tabs */}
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
                  id="csv-file-input"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label
                  htmlFor="csv-file-input"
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
                    Supports comma-delimited (.csv) with student columns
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
                  placeholder="Paste CSV rows here (e.g. firstName,lastName,email,rollNumber,registrationNo,program,currentSemester,cgpa,...)"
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
                  Running Dry-Run Pre-Validation Engine...
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Checking uniqueness across university database, validating programs & CGPA eligibility.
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
                    Only valid rows will be committed to the database.
                  </span>
                </div>

                {/* Preview Matrix Table */}
                <div className="border border-border rounded-xl overflow-hidden max-h-64 overflow-y-auto dashboard-scrollbar">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-secondary/60 border-b border-border text-muted-foreground font-bold text-[11px] uppercase">
                        <th className="py-2.5 px-3 w-12 text-center">Row</th>
                        <th className="py-2.5 px-3">Student Name</th>
                        <th className="py-2.5 px-3">Email & Roll No</th>
                        <th className="py-2.5 px-3">Program & Sem</th>
                        <th className="py-2.5 px-3 text-center">CGPA</th>
                        <th className="py-2.5 px-3">Dry-Run Status & Issues</th>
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
                              <div className="font-mono text-foreground text-[11px] truncate max-w-[160px]">
                                {row.data?.email}
                              </div>
                              <div className="font-mono text-muted-foreground text-[10px]">
                                {row.data?.rollNumber}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-semibold text-foreground">
                                {row.data?.program}
                              </span>
                              <span className="text-muted-foreground text-[11px]">
                                {' '}• Sem {row.data?.currentSemester}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-foreground">
                              {row.data?.cgpa || '0.00'}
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
                    valid records to university database.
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
                      onClick={() => commitBulkMutation.mutate(validationReport.validStudents)}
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
      {/* BULK STATUS UPDATE MODAL                                 */}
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
                  Batch Update Academic Status
                </h3>
                <p className="text-xs text-muted-foreground">
                  Update status for {selectedStudentIds.length} selected students
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-foreground">
                Select Target Status
              </label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'active', label: 'Active', desc: 'Enrolled in courses & in good academic standing' },
                  { id: 'suspended', label: 'Suspended', desc: 'Restricted from portal login & course registration' },
                  { id: 'graduated', label: 'Graduated', desc: 'Degree completed, archived as alumni' },
                  { id: 'on_leave', label: 'On Leave', desc: 'Temporary approved leave of absence' },
                  { id: 'withdrawn', label: 'Withdrawn', desc: 'Discontinued enrollment' },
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
                      name="bulkTargetStatus"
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
                Department access rules are strictly enforced. Records outside your authorized department will not be modified.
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
                    studentIds: selectedStudentIds,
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
                    <span>Apply Status to ({selectedStudentIds.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* BULK ASSIGN SEMESTER / PROGRAM MODAL                     */}
      {/* ======================================================== */}
      {isBulkAssignModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!bulkAssignMutation.isPending) setIsBulkAssignModalOpen(false);
          }}
        >
          <div
            className="modal-surface rounded-2xl w-full max-w-md p-6 space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsBulkAssignModalOpen(false)}
              disabled={bulkAssignMutation.isPending}
              className="btn-icon-sm absolute right-4 top-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-foreground">
                  Batch Term / Program Reassignment
                </h3>
                <p className="text-xs text-muted-foreground">
                  Reassign {selectedStudentIds.length} selected students
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Target Semester <span className="text-rose-500">*</span>
                </label>
                <select
                  value={bulkTargetSemester}
                  onChange={(e) => setBulkTargetSemester(Number(e.target.value))}
                  className="input-pro text-xs cursor-pointer"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Target Degree Program (Optional)
                </label>
                <select
                  value={bulkTargetProgramId}
                  onChange={(e) => setBulkTargetProgramId(e.target.value)}
                  className="input-pro text-xs cursor-pointer"
                >
                  <option value="">Keep current student degree programs</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Leave unchanged unless promoting students into a specialized major or stream.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsBulkAssignModalOpen(false)}
                disabled={bulkAssignMutation.isPending}
                className="btn-secondary"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() =>
                  bulkAssignMutation.mutate({
                    studentIds: selectedStudentIds,
                    currentSemester: bulkTargetSemester,
                    programId: bulkTargetProgramId || undefined,
                  })
                }
                disabled={bulkAssignMutation.isPending}
                className="btn-primary"
              >
                {bulkAssignMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Assigning...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm Assignment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
