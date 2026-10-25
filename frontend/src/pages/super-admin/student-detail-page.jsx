import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { printElementById } from '../../lib/print-document';
import {
  ArrowLeft,
  Save,
  RotateCcw,
  UserCheck,
  GraduationCap,
  CreditCard,
  BookOpen,
  Award,
  Calendar,
  Phone,
  Mail,
  MapPin,
  IdCard,
  Building2,
  AlertCircle,
  CheckCircle2,
  Plus,
  Receipt,
  Printer,
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
  ShieldCheck,
  FileText,
  DollarSign,
  Tag,
  Check,
  X,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';

export default function StudentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'academics' | 'fees' | 'courses'
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isApplyScholarshipOpen, setIsApplyScholarshipOpen] = useState(false);
  const [isIdCardModalOpen, setIsIdCardModalOpen] = useState(false);
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);
  const [selectedInvoiceForModal, setSelectedInvoiceForModal] = useState(null);
  const [expandedInvoiceId, setExpandedInvoiceId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    // User fields
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    isActive: true,
    // Academic fields
    rollNumber: '',
    registrationNo: '',
    programId: '',
    currentSemester: 1,
    cgpa: '0.00',
    status: 'active',
    admissionQuota: 'merit',
    admissionDate: '',
    gender: 'Male',
    dateOfBirth: '',
    cnic: '',
    fatherName: '',
    guardianPhone: '',
    address: '',
    city: '',
    previousDegree: '',
    previousMarksPercentage: '',
    previousGpa: '',
    previousInstitution: '',
  });

  const [initialData, setInitialData] = useState(null);

  // 1. Query Student Profile
  const {
    data: studentData,
    isLoading: isStudentLoading,
    isError: isStudentError,
    refetch: refetchStudent,
  } = useQuery({
    queryKey: ['student-detail', id],
    queryFn: async () => {
      const res = await api.get(`/students/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
  });

  // 2. Query Academic Summary (courses & term results)
  const {
    data: academicSummary,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ['student-academic-summary', id],
    queryFn: async () => {
      const res = await api.get(`/students/${id}/academic-summary`);
      return res.data;
    },
    enabled: Boolean(id),
  });

  // 3. Query Fee Management Records
  const {
    data: feesData,
    isLoading: isFeesLoading,
    refetch: refetchFees,
  } = useQuery({
    queryKey: ['student-fees', id],
    queryFn: async () => {
      const res = await api.get(`/students/${id}/fees`);
      return res.data;
    },
    enabled: Boolean(id),
  });

  // 4. Query Programs List
  const { data: programs = [] } = useQuery({
    queryKey: ['programs-list'],
    queryFn: async () => {
      const res = await api.get('/programs');
      return res.data || [];
    },
  });

  // 5. Query Academic Sessions
  const { data: sessions = [] } = useQuery({
    queryKey: ['academic-sessions-list'],
    queryFn: async () => {
      const res = await api.get('/academic-sessions');
      return res.data || [];
    },
  });

  // Sync loaded student data to form state
  useEffect(() => {
    if (studentData) {
      const data = {
        firstName: studentData.firstName || '',
        lastName: studentData.lastName || '',
        email: studentData.email || '',
        phoneNumber: studentData.phoneNumber || '',
        isActive: studentData.isUserActive !== false,
        rollNumber: studentData.rollNumber || '',
        registrationNo: studentData.registrationNo || '',
        programId: studentData.programId || '',
        currentSemester: studentData.currentSemester || 1,
        cgpa: studentData.cgpa !== null && studentData.cgpa !== undefined ? String(studentData.cgpa) : '0.00',
        status: studentData.status || 'active',
        admissionQuota: studentData.admissionQuota || 'merit',
        admissionDate: studentData.admissionDate
          ? new Date(studentData.admissionDate).toISOString().split('T')[0]
          : '',
        gender: studentData.gender || 'Male',
        dateOfBirth: studentData.dateOfBirth
          ? new Date(studentData.dateOfBirth).toISOString().split('T')[0]
          : '',
        cnic: studentData.cnic || '',
        fatherName: studentData.fatherName || '',
        guardianPhone: studentData.guardianPhone || '',
        address: studentData.address || '',
        city: studentData.city || '',
        previousDegree: studentData.previousDegree || '',
        previousMarksPercentage: studentData.previousMarksPercentage || '',
        previousGpa: studentData.previousGpa || '',
        previousInstitution: studentData.previousInstitution || '',
      };
      setFormData(data);
      setInitialData(data);
    }
  }, [studentData]);

  // Check dirty changes
  const isDirty = initialData && JSON.stringify(formData) !== JSON.stringify(initialData);

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.put(`/students/${id}`, payload);
      return res.data;
    },
    onSuccess: (updated) => {
      toast.success('Student records updated successfully!');
      setInitialData({ ...formData });
      queryClient.invalidateQueries(['student-detail', id]);
      queryClient.invalidateQueries(['students-directory']);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update student records.');
    },
  });

  const handleSaveAll = (e) => {
    e?.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      toast.error('First and last names are required.');
      return;
    }
    if (!formData.email.trim()) {
      toast.error('Valid student email is required.');
      return;
    }

    const payload = {
      ...formData,
      programId: Number(formData.programId),
      currentSemester: Number(formData.currentSemester),
      cgpa: Number(formData.cgpa),
      previousMarksPercentage: formData.previousMarksPercentage ? Number(formData.previousMarksPercentage) : null,
      previousGpa: formData.previousGpa ? Number(formData.previousGpa) : null,
    };

    updateMutation.mutate(payload);
  };

  const handleReset = () => {
    if (initialData) {
      setFormData(initialData);
      toast.info('Form reverted to saved state.');
    }
  };

  // Quick Status Change
  const handleQuickStatusChange = (newStatus) => {
    setFormData((prev) => ({ ...prev, status: newStatus }));
    updateMutation.mutate({ status: newStatus });
  };

  // Fee Payment Recording State
  const [paymentForm, setPaymentForm] = useState({
    invoiceId: '',
    amount: '',
    paymentMethod: 'bank_challan',
    transactionReference: '',
    receiptNumber: '',
    paymentDate: new Date().toISOString().split('T')[0],
  });

  const recordPaymentMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post(`/students/${id}/fees/payments`, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Fee payment recorded and invoice balance updated!');
      setIsRecordPaymentOpen(false);
      refetchFees();
      queryClient.invalidateQueries(['student-fees', id]);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to record fee payment.');
    },
  });

  const handleRecordPaymentSubmit = (e) => {
    e.preventDefault();
    if (!paymentForm.invoiceId) {
      toast.error('Please select an invoice.');
      return;
    }
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
      toast.error('Please enter a valid positive payment amount.');
      return;
    }
    recordPaymentMutation.mutate({
      invoiceId: Number(paymentForm.invoiceId),
      amount: Number(paymentForm.amount),
      paymentMethod: paymentForm.paymentMethod,
      transactionReference: paymentForm.transactionReference.trim() || undefined,
      receiptNumber: paymentForm.receiptNumber.trim() || undefined,
      paymentDate: paymentForm.paymentDate,
    });
  };

  // New Invoice State
  const [invoiceForm, setInvoiceForm] = useState({
    sessionId: '',
    totalAmount: '85000',
    scholarshipAmount: '0',
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post(`/students/${id}/fees/invoices`, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success('New fee invoice generated successfully!');
      setIsCreateInvoiceOpen(false);
      refetchFees();
      queryClient.invalidateQueries(['student-fees', id]);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to generate fee invoice.');
    },
  });

  const handleCreateInvoiceSubmit = (e) => {
    e.preventDefault();
    if (!invoiceForm.sessionId) {
      toast.error('Please select an academic term / session.');
      return;
    }
    createInvoiceMutation.mutate({
      studentId: Number(id),
      sessionId: Number(invoiceForm.sessionId),
      totalAmount: Number(invoiceForm.totalAmount),
      scholarshipAmount: Number(invoiceForm.scholarshipAmount) || 0,
      dueDate: invoiceForm.dueDate,
    });
  };

  // Fee Adjustment / Scholarship State
  const [scholarshipForm, setScholarshipForm] = useState({
    invoiceId: '',
    scholarshipAmount: '',
  });

  const updateInvoiceMutation = useMutation({
    mutationFn: async ({ invoiceId, payload }) => {
      const res = await api.patch(`/students/${id}/fees/invoices/${invoiceId}`, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Invoice fee adjustment updated successfully!');
      setIsApplyScholarshipOpen(false);
      refetchFees();
      queryClient.invalidateQueries(['student-fees', id]);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update fee adjustment.');
    },
  });

  const handleApplyScholarshipSubmit = (e) => {
    e.preventDefault();
    if (!scholarshipForm.invoiceId) {
      toast.error('Please select an invoice.');
      return;
    }
    updateInvoiceMutation.mutate({
      invoiceId: scholarshipForm.invoiceId,
      payload: { scholarshipAmount: Number(scholarshipForm.scholarshipAmount) },
    });
  };

  if (isStudentLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 space-y-4">
        <div className="w-12 h-12 border-4 border-[#10A6A6] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-muted-foreground animate-pulse">
          Loading student master records...
        </p>
      </div>
    );
  }

  if (isStudentError || !studentData) {
    return (
      <div className="p-8 max-w-xl mx-auto text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Student Record Not Found</h2>
        <p className="text-sm text-muted-foreground">
          The student profile you requested does not exist or has been removed from university records.
        </p>
        <button
          onClick={() => navigate('/admin/students')}
          className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs transition-transform hover:scale-105"
        >
          Back to Students Directory
        </button>
      </div>
    );
  }

  const feeSummary = feesData?.summary || {
    totalBilled: 0,
    totalPaid: 0,
    totalBalance: 0,
    totalScholarships: 0,
    invoicesCount: 0,
    paidCount: 0,
    unpaidCount: 0,
    partialCount: 0,
  };

  const invoices = feesData?.invoices || [];
  const enrollments = academicSummary?.enrollments || [];
  const termResults = academicSummary?.termResults || [];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/admin/students')}
            className="p-2 rounded-xl bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer shadow-xs"
            title="Back to Students"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">Student Management</span>
              <span className="text-xs text-muted-foreground">/</span>
              <span className="text-xs font-mono font-bold text-primary">{formData.rollNumber}</span>
            </div>
            <h1 className="text-xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
              <span>{formData.firstName} {formData.lastName}</span>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                  formData.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : formData.status === 'suspended'
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    : 'bg-muted text-muted-foreground border-border'
                }`}
              >
                {formData.status}
              </span>
            </h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {isDirty && (
            <button
              onClick={handleReset}
              className="px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Discard Changes</span>
            </button>
          )}

          <button
            onClick={() => setIsIdCardModalOpen(true)}
            className="px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:border-primary/50 text-foreground transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <IdCard className="w-3.5 h-3.5 text-primary" />
            <span>ID Card Preview</span>
          </button>

          <button
            onClick={handleSaveAll}
            disabled={updateMutation.isPending || !isDirty}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer shadow-md ${
              isDirty
                ? 'bg-gradient-to-r from-[#10A6A6] to-[#16345C] text-white hover:opacity-95 shadow-teal-500/20 scale-100'
                : 'bg-muted text-muted-foreground border border-border cursor-not-allowed opacity-60'
            }`}
          >
            {updateMutation.isPending ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save All Changes {isDirty && '•'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Hero Student Banner Card */}
      <div className="bg-gradient-to-r from-[#16345C]/90 via-[#16345C]/70 to-[#10A6A6]/20 border border-primary/20 rounded-2xl p-5 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-[#10A6A6]/10 to-transparent pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#10A6A6] to-[#16345C] border-2 border-white/20 flex items-center justify-center text-2xl font-black shadow-lg shadow-black/30 shrink-0">
              {formData.firstName?.[0] || 'S'}
              {formData.lastName?.[0] || ''}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  {formData.firstName} {formData.lastName}
                </h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-white/10 text-teal-200 border border-white/10">
                  {formData.rollNumber}
                </span>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-white/10 text-slate-300 border border-white/10">
                  {formData.registrationNo}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 flex items-center gap-2 flex-wrap">
                <span>{studentData.programName || 'Degree Program'}</span>
                <span>•</span>
                <span>Semester {formData.currentSemester}</span>
                <span>•</span>
                <span>{studentData.departmentName || 'Academic Department'}</span>
              </p>
              <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-300 font-mono">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-teal-400" />
                  {formData.email}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-teal-400" />
                  {formData.phoneNumber || 'No phone'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Academic Status Switcher */}
          <div className="bg-black/25 backdrop-blur-md p-3 rounded-xl border border-white/10 flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] text-slate-300 uppercase tracking-wider font-semibold">Academic Status</p>
              <p className="text-xs font-bold text-white capitalize">{formData.status}</p>
            </div>
            <select
              value={formData.status}
              onChange={(e) => handleQuickStatusChange(e.target.value)}
              className="bg-white/15 border border-white/20 text-white rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#10A6A6] cursor-pointer"
            >
              <option value="active" className="text-slate-900">Active</option>
              <option value="suspended" className="text-slate-900">Suspended</option>
              <option value="graduated" className="text-slate-900">Graduated</option>
              <option value="on_leave" className="text-slate-900">On Leave</option>
              <option value="withdrawn" className="text-slate-900">Withdrawn</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex border-b border-border/80 gap-1 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-card/40'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Profile & Identity</span>
        </button>

        <button
          onClick={() => setActiveTab('academics')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'academics'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-card/40'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Academics & Enrollment</span>
        </button>

        <button
          onClick={() => setActiveTab('fees')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'fees'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-card/40'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Fee & Financial Records</span>
          {Number(feeSummary.totalBalance) > 0 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-500 text-[10px] font-bold font-mono">
              Due
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('courses')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'courses'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-card/40'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Course Registrations & Results</span>
          <span className="ml-1 px-1.5 py-0.2 rounded-full bg-muted text-muted-foreground text-[10px] font-bold font-mono">
            {enrollments.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Profile & Identity (Editable) */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveAll} className="space-y-6">
          <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-primary" />
                  Personal Information & Credentials
                </h3>
                <p className="text-xs text-muted-foreground">
                  Update student identity, contact phone, email, and civil documentation details.
                </p>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">User ID: #{studentData.userId}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">First Name *</label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Last Name *</label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">University / Student Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Student Mobile Number *</label>
                <input
                  type="text"
                  placeholder="0300-1234567"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">National CNIC / B-Form *</label>
                <input
                  type="text"
                  placeholder="35201-1234567-1"
                  value={formData.cnic}
                  onChange={(e) => setFormData({ ...formData, cnic: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Father / Guardian Name *</label>
                <input
                  type="text"
                  value={formData.fatherName}
                  onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Guardian Emergency Contact *</label>
                <input
                  type="text"
                  placeholder="0300-7654321"
                  value={formData.guardianPhone}
                  onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-foreground mb-1">Permanent Residential Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">City</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden font-medium"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-border">
              <button
                type="submit"
                disabled={updateMutation.isPending || !isDirty}
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-md hover:opacity-95 transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Profile Changes</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: Academics & Enrollment (Editable) */}
      {activeTab === 'academics' && (
        <form onSubmit={handleSaveAll} className="space-y-6">
          <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-purple-500" />
                  Academic Enrollment & University Standing
                </h3>
                <p className="text-xs text-muted-foreground">
                  Manage student degree program, current semester level, official roll number, and cumulative CGPA.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Roll Number *</label>
                <input
                  type="text"
                  value={formData.rollNumber}
                  onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono font-bold text-primary focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Registration Number *</label>
                <input
                  type="text"
                  value={formData.registrationNo}
                  onChange={(e) => setFormData({ ...formData, registrationNo: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono font-bold focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Degree Program *</label>
                <select
                  value={formData.programId}
                  onChange={(e) => setFormData({ ...formData, programId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                >
                  {programs.map((prog) => (
                    <option key={prog.id} value={prog.id}>
                      {prog.name} ({prog.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Current Semester (1 - 12) *</label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={formData.currentSemester}
                  onChange={(e) => {
                    const newSem = Number(e.target.value);
                    setFormData((prev) => ({
                      ...prev,
                      currentSemester: newSem,
                      cgpa: newSem === 1 ? '0.00' : prev.cgpa === '0.00' ? '3.00' : prev.cgpa,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono font-bold focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Cumulative CGPA (0.00 - 4.00) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.00"
                  max="4.00"
                  value={formData.cgpa}
                  onChange={(e) => setFormData({ ...formData, cgpa: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono font-bold text-foreground focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
                {Number(formData.currentSemester) === 1 && (
                  <p className="text-[10px] text-amber-500 mt-1">
                    Fresh intake Semester 1 students start with 0.00 CGPA prior to first examination.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Academic Standing Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                >
                  <option value="active">Active (Good Standing)</option>
                  <option value="suspended">Suspended (Academic Probation)</option>
                  <option value="graduated">Graduated (Degree Awarded)</option>
                  <option value="on_leave">On Leave (Semester Freeze)</option>
                  <option value="withdrawn">Withdrawn (Discontinued)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Admission Quota</label>
                <select
                  value={formData.admissionQuota}
                  onChange={(e) => setFormData({ ...formData, admissionQuota: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs capitalize focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                >
                  <option value="merit">Open Merit</option>
                  <option value="self_finance">Self Finance</option>
                  <option value="sports">Sports Quota</option>
                  <option value="reserved">Reserved / Quota Seat</option>
                  <option value="international">International Student</option>
                  <option value="transfer">Transfer / Lateral Entry</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Admission Date</label>
                <input
                  type="date"
                  value={formData.admissionDate}
                  onChange={(e) => setFormData({ ...formData, admissionDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Prior Degree / Qualification</label>
                <input
                  type="text"
                  placeholder="FSc Pre-Engineering / A-Levels"
                  value={formData.previousDegree}
                  onChange={(e) => setFormData({ ...formData, previousDegree: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {Number(formData.currentSemester) > 1 ? 'Previous University GPA' : 'Prior Intermediate Marks %'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={
                    Number(formData.currentSemester) > 1
                      ? formData.previousGpa
                      : formData.previousMarksPercentage
                  }
                  onChange={(e) => {
                    if (Number(formData.currentSemester) > 1) {
                      setFormData({ ...formData, previousGpa: e.target.value });
                    } else {
                      setFormData({ ...formData, previousMarksPercentage: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono font-bold focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-foreground mb-1">Prior Institution / Board</label>
                <input
                  type="text"
                  placeholder="Federal Board Islamabad / Punjab University"
                  value={formData.previousInstitution}
                  onChange={(e) => setFormData({ ...formData, previousInstitution: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-border">
              <button
                type="submit"
                disabled={updateMutation.isPending || !isDirty}
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-md hover:opacity-95 transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Academic Standing</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tab 3: Fee & Financial Management */}
      {activeTab === 'fees' && (
        <div className="space-y-6">
          {/* KPI Financial Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-medium">Total Billed Fees</span>
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                  <Receipt className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-black font-mono text-foreground mt-2">
                PKR {Number(feeSummary.totalBilled).toLocaleString()}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                {feeSummary.invoicesCount} term vouchers issued
              </p>
            </div>

            <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-medium">Verified Payments</span>
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-black font-mono text-emerald-500 mt-2">
                PKR {Number(feeSummary.totalPaid).toLocaleString()}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                {feeSummary.paidCount} fully settled vouchers
              </p>
            </div>

            <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-medium">Outstanding Dues</span>
                <div className={`p-2 rounded-xl ${Number(feeSummary.totalBalance) > 0 ? 'bg-amber-500/10 text-amber-500' : 'bg-muted text-muted-foreground'}`}>
                  <AlertCircle className="w-4 h-4" />
                </div>
              </div>
              <div className={`text-xl font-black font-mono mt-2 ${Number(feeSummary.totalBalance) > 0 ? 'text-amber-500' : 'text-foreground'}`}>
                PKR {Number(feeSummary.totalBalance).toLocaleString()}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                {Number(feeSummary.totalBalance) > 0 ? 'Pending clearing' : 'All clear • Zero balance'}
              </p>
            </div>

            <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-medium">Scholarships / Waivers</span>
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
                  <Tag className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-black font-mono text-purple-500 mt-2">
                PKR {Number(feeSummary.totalScholarships).toLocaleString()}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                HEC & merit institutional deductions
              </p>
            </div>
          </div>

          {/* Action Header */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-primary" />
                  Fee Invoices & Bank Challan History
                </h3>
                <p className="text-xs text-muted-foreground">
                  View and manage university tuition fees, payment receipts, waivers, and bank reconciliation.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => {
                    const firstUnpaid = invoices.find((i) => Number(i.balanceAmount) > 0);
                    setPaymentForm({
                      invoiceId: firstUnpaid?.id || invoices[0]?.id || '',
                      amount: firstUnpaid?.balanceAmount || '',
                      paymentMethod: 'bank_challan',
                      transactionReference: '',
                      receiptNumber: '',
                      paymentDate: new Date().toISOString().split('T')[0],
                    });
                    setIsRecordPaymentOpen(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#10A6A6] to-[#16345C] text-white text-xs font-bold shadow-md shadow-teal-500/20 hover:opacity-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Record Payment</span>
                </button>

                <button
                  onClick={() => {
                    setScholarshipForm({
                      invoiceId: invoices[0]?.id || '',
                      scholarshipAmount: '',
                    });
                    setIsApplyScholarshipOpen(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:border-primary/50 text-foreground transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Tag className="w-3.5 h-3.5 text-purple-500" />
                  <span>Adjust Scholarship</span>
                </button>

                <button
                  onClick={() => {
                    setInvoiceForm({
                      sessionId: sessions[0]?.id || '',
                      totalAmount: '85000',
                      scholarshipAmount: '0',
                      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    });
                    setIsCreateInvoiceOpen(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold hover:border-primary/50 text-foreground transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5 text-blue-500" />
                  <span>Generate New Invoice</span>
                </button>
              </div>
            </div>

            {/* Invoices Table */}
            {invoices.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-xs">
                No fee invoices generated for this student yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                      <th className="py-2.5 px-3">Invoice Number</th>
                      <th className="py-2.5 px-3">Academic Term</th>
                      <th className="py-2.5 px-3">Due Date</th>
                      <th className="py-2.5 px-3 text-right">Payable</th>
                      <th className="py-2.5 px-3 text-right">Paid</th>
                      <th className="py-2.5 px-3 text-right">Balance</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {invoices.map((inv) => {
                      const isExpanded = expandedInvoiceId === inv.id;
                      const hasPayments = inv.payments && inv.payments.length > 0;
                      return (
                        <div key={inv.id} className="contents">
                          <tr className="hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-3 font-mono font-bold text-foreground">
                              {inv.invoiceNumber}
                            </td>
                            <td className="py-3 px-3 font-medium text-foreground">
                              {inv.sessionName}
                            </td>
                            <td className="py-3 px-3 text-muted-foreground font-mono">
                              {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : 'N/A'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-foreground">
                              PKR {Number(inv.payableAmount).toLocaleString()}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-emerald-500 font-bold">
                              PKR {Number(inv.amountPaid).toLocaleString()}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-bold">
                              <span
                                className={Number(inv.balanceAmount) > 0 ? 'text-amber-500' : 'text-muted-foreground'}
                              >
                                PKR {Number(inv.balanceAmount).toLocaleString()}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                                  inv.status === 'paid'
                                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                    : inv.status === 'partial'
                                    ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                    : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                                }`}
                              >
                                {inv.status}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                              {hasPayments && (
                                <button
                                  onClick={() => setExpandedInvoiceId(isExpanded ? null : inv.id)}
                                  className="p-1 rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground text-[10px] font-medium transition-colors cursor-pointer inline-flex items-center gap-0.5"
                                  title="View Receipts"
                                >
                                  {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                  <span>{inv.payments.length}</span>
                                </button>
                              )}

                              {Number(inv.balanceAmount) > 0 && (
                                <button
                                  onClick={() => {
                                    setPaymentForm({
                                      invoiceId: inv.id,
                                      amount: inv.balanceAmount,
                                      paymentMethod: 'bank_challan',
                                      transactionReference: '',
                                      receiptNumber: '',
                                      paymentDate: new Date().toISOString().split('T')[0],
                                    });
                                    setIsRecordPaymentOpen(true);
                                  }}
                                  className="px-2 py-1 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 text-[10px] font-bold transition-colors cursor-pointer"
                                >
                                  Pay Balance
                                </button>
                              )}

                              <button
                                onClick={() => {
                                  setSelectedInvoiceForModal(inv);
                                  setIsChallanModalOpen(true);
                                }}
                                className="px-2 py-1 rounded-md bg-card border border-border hover:border-primary text-foreground text-[10px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                              >
                                <Printer className="w-3 h-3 text-primary" />
                                <span>Challan</span>
                              </button>
                            </td>
                          </tr>

                          {/* Expanded Payment Records */}
                          {isExpanded && hasPayments && (
                            <tr className="bg-muted/20">
                              <td colSpan={8} className="p-3">
                                <div className="space-y-2 pl-4 border-l-2 border-primary/40">
                                  <p className="text-[11px] font-bold text-foreground">
                                    Payment Receipts & Bank Transactions ({inv.payments.length})
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                    {inv.payments.map((p) => (
                                      <div
                                        key={p.paymentId}
                                        className="p-2.5 rounded-xl bg-card border border-border text-[11px] space-y-0.5"
                                      >
                                        <div className="flex items-center justify-between font-mono font-bold">
                                          <span className="text-foreground">{p.receiptNumber}</span>
                                          <span className="text-emerald-500">
                                            PKR {Number(p.amount).toLocaleString()}
                                          </span>
                                        </div>
                                        <div className="text-muted-foreground text-[10px] flex items-center justify-between">
                                          <span className="capitalize">{p.paymentMethod.replace('_', ' ')}</span>
                                          <span>{p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : ''}</span>
                                        </div>
                                        {p.transactionReference && (
                                          <div className="text-[10px] text-muted-foreground font-mono truncate">
                                            Ref: {p.transactionReference}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </div>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Course Registrations & Results */}
      {activeTab === 'courses' && (
        <div className="space-y-6">
          {/* Degree Progress Banner */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div className="p-3 rounded-xl bg-muted/30 border border-border/80">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                Total Registered Courses
              </span>
              <div className="text-2xl font-black font-mono text-foreground mt-1">
                {academicSummary?.totalEnrollments || 0}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Across all terms</p>
            </div>

            <div className="p-3 rounded-xl bg-muted/30 border border-border/80">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                Earned Credit Hours
              </span>
              <div className="text-2xl font-black font-mono text-primary mt-1">
                {academicSummary?.earnedCredits || 0}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Completed & Passed Credits
              </p>
            </div>

            <div className="p-3 rounded-xl bg-muted/30 border border-border/80">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                Cumulative CGPA
              </span>
              <div className="text-2xl font-black font-mono text-emerald-500 mt-1">
                {studentData.cgpa || '0.00'}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Current standing
              </p>
            </div>
          </div>

          {/* Historical Term Results (SGPA / Standing Progression) */}
          {termResults.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-3">
                <Award className="w-4 h-4 text-purple-500" />
                Semester-wise SGPA Progression & Academic Standings
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                      <th className="py-2.5 px-3">Semester / Session</th>
                      <th className="py-2.5 px-3 text-center">Term GPA (SGPA)</th>
                      <th className="py-2.5 px-3 text-center">Cumulative CGPA</th>
                      <th className="py-2.5 px-3 text-center">Credits Earned</th>
                      <th className="py-2.5 px-3 text-center">Official Academic Standing</th>
                      <th className="py-2.5 px-3 text-right">Result Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {termResults.map((tr) => (
                      <tr key={tr.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-3 font-bold text-foreground">{tr.sessionName}</td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-primary">
                          {tr.termGpa || 'N/A'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-foreground">
                          {tr.cumulativeGpa || 'N/A'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono">
                          {tr.earnedCreditHours} Cr
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-muted border border-border">
                            {tr.academicStanding || 'Good Standing'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono uppercase text-[10px] font-bold text-muted-foreground">
                          {tr.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Enrolled Courses Table */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-3">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              Registered Coursework & Transcript Detail ({enrollments.length})
            </h3>
            {enrollments.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-xs">
                No course enrollments recorded for this student yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                      <th className="py-2.5 px-3">Course Code</th>
                      <th className="py-2.5 px-3">Course Title</th>
                      <th className="py-2.5 px-3 text-center">Credits</th>
                      <th className="py-2.5 px-3">Section</th>
                      <th className="py-2.5 px-3">Term</th>
                      <th className="py-2.5 px-3 text-center">Final Score</th>
                      <th className="py-2.5 px-3 text-center">Grade</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {enrollments.map((en, idx) => (
                      <tr key={idx} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-primary">{en.courseCode}</td>
                        <td className="py-3 px-3 font-medium text-foreground">{en.courseTitle}</td>
                        <td className="py-3 px-3 text-center font-mono font-semibold">{en.creditHours}</td>
                        <td className="py-3 px-3 font-mono text-muted-foreground">{en.sectionName}</td>
                        <td className="py-3 px-3 text-muted-foreground">{en.sessionName}</td>
                        <td className="py-3 px-3 text-center font-mono">
                          {en.finalNumericScore !== null ? `${en.finalNumericScore}%` : '-'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-md font-mono font-bold text-xs ${
                              en.grade === 'A' || en.grade === 'A-'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : en.grade === 'B' || en.grade === 'B+' || en.grade === 'B-'
                                ? 'bg-blue-500/10 text-blue-500'
                                : en.grade === 'F'
                                ? 'bg-rose-500/10 text-rose-500'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {en.grade || '-'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[10px] uppercase font-bold text-muted-foreground">
                          {en.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Solid White Modal 1: Record Fee Payment */}
      {isRecordPaymentOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsRecordPaymentOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl relative text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Record Fee Payment</h3>
                  <p className="text-xs text-slate-500">Collect tuition dues and reconcile invoice balance.</p>
                </div>
              </div>
              <button
                onClick={() => setIsRecordPaymentOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Target Fee Invoice *</label>
                <select
                  value={paymentForm.invoiceId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    const matched = invoices.find((i) => String(i.id) === String(selId));
                    setPaymentForm({
                      ...paymentForm,
                      invoiceId: selId,
                      amount: matched ? matched.balanceAmount : paymentForm.amount,
                    });
                  }}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                >
                  <option value="">-- Choose Term Invoice --</option>
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} • {inv.sessionName} (Balance: PKR {Number(inv.balanceAmount).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Amount (PKR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method *</label>
                  <select
                    value={paymentForm.paymentMethod}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                  >
                    <option value="bank_challan">Bank Challan (Habib / Askari / HBL)</option>
                    <option value="online_banking">1Link / Online Banking</option>
                    <option value="debit_card">Debit / Credit Card (POS)</option>
                    <option value="cash">Campus Cash Desk</option>
                    <option value="cheque">Bank Demand Draft / Cheque</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bank Receipt / Voucher #</label>
                  <input
                    type="text"
                    placeholder="RCT-2026-0001"
                    value={paymentForm.receiptNumber}
                    onChange={(e) => setPaymentForm({ ...paymentForm, receiptNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Date</label>
                  <input
                    type="date"
                    value={paymentForm.paymentDate}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Bank Transaction Reference</label>
                <input
                  type="text"
                  placeholder="TXN-PK-98214210"
                  value={paymentForm.transactionReference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsRecordPaymentOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recordPaymentMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {recordPaymentMutation.isPending ? 'Processing...' : 'Confirm & Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Solid White Modal 2: Generate New Invoice */}
      {isCreateInvoiceOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsCreateInvoiceOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl relative text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Generate New Term Challan</h3>
                  <p className="text-xs text-slate-500">Issue official semester tuition fee voucher.</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateInvoiceOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoiceSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Academic Session / Term *</label>
                <select
                  value={invoiceForm.sessionId}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, sessionId: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                >
                  <option value="">-- Choose Academic Session --</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code}) {s.isActive && '• Current Active'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Tuition Fee (PKR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="100"
                    value={invoiceForm.totalAmount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, totalAmount: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Scholarship / Waiver (PKR)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={invoiceForm.scholarshipAmount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, scholarshipAmount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-purple-700 font-bold focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Due Date *</label>
                <input
                  type="date"
                  value={invoiceForm.dueDate}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center font-bold">
                <span className="text-slate-600">Net Payable Amount:</span>
                <span className="text-slate-900 font-mono text-sm">
                  PKR{' '}
                  {Math.max(
                    0,
                    Number(invoiceForm.totalAmount || 0) - Number(invoiceForm.scholarshipAmount || 0)
                  ).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCreateInvoiceOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createInvoiceMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-[#16345C] hover:bg-[#10A6A6] text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {createInvoiceMutation.isPending ? 'Generating...' : 'Issue Fee Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Solid White Modal 3: Adjust Scholarship / Fee Waiver */}
      {isApplyScholarshipOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsApplyScholarshipOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl relative text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Apply Scholarship / Discount</h3>
                  <p className="text-xs text-slate-500">Deduct merit concession or financial aid from invoice.</p>
                </div>
              </div>
              <button
                onClick={() => setIsApplyScholarshipOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApplyScholarshipSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Target Fee Invoice *</label>
                <select
                  value={scholarshipForm.invoiceId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    const matched = invoices.find((i) => String(i.id) === String(selId));
                    setScholarshipForm({
                      invoiceId: selId,
                      scholarshipAmount: matched ? matched.scholarshipAmount : '',
                    });
                  }}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                >
                  <option value="">-- Choose Term Invoice --</option>
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} • {inv.sessionName} (Total: PKR {Number(inv.totalAmount).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Scholarship / Concession (PKR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={scholarshipForm.scholarshipAmount}
                  onChange={(e) => setScholarshipForm({ ...scholarshipForm, scholarshipAmount: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold text-purple-700 focus:ring-2 focus:ring-[#10A6A6] focus:border-transparent outline-hidden bg-white"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  The net payable and balance amounts will be automatically recalculated.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsApplyScholarshipOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateInvoiceMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {updateInvoiceMutation.isPending ? 'Updating...' : 'Apply Concession'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Solid White Modal 4: Student ID Card Preview */}
      {isIdCardModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsIdCardModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 space-y-6 shadow-2xl relative text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <IdCard className="w-4 h-4 text-primary" />
                University Student Identity Card
              </h3>
              <button
                onClick={() => setIsIdCardModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Smart ID Card Card Design */}
            <div
              id="printable-superadmin-student-id-card"
              className="w-full bg-gradient-to-tr from-[#16345C] to-[#10A6A6] p-5 rounded-2xl text-white shadow-xl relative overflow-hidden border border-white/20"
            >
              <div className="flex items-center justify-between border-b border-white/20 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center font-black text-sm">
                    U
                  </div>
                  <div>
                    <h4 className="text-xs font-black tracking-wider uppercase">UniSmart University</h4>
                    <p className="text-[9px] text-teal-200">Official Student Identity</p>
                  </div>
                </div>
                <span className="text-[9px] font-mono font-bold bg-white/20 px-2 py-0.5 rounded-full">
                  Valid 2026-2030
                </span>
              </div>

              <div className="flex gap-4 mt-4 items-center">
                <div className="w-20 h-24 rounded-xl bg-white/20 border-2 border-white/40 flex items-center justify-center text-3xl font-black shrink-0 shadow-inner">
                  {formData.firstName?.[0]}
                  {formData.lastName?.[0]}
                </div>
                <div className="space-y-1 text-xs">
                  <p className="text-sm font-black text-white">{formData.firstName} {formData.lastName}</p>
                  <p className="font-mono text-[11px] text-teal-200 font-bold">{formData.rollNumber}</p>
                  <p className="text-[10px] text-slate-200 font-medium">{studentData.programName || 'Degree Program'}</p>
                  <p className="text-[9px] text-slate-300 font-mono">Reg: {formData.registrationNo}</p>
                  <p className="text-[9px] text-slate-300 font-mono">CNIC: {formData.cnic || 'N/A'}</p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-[9px] font-mono text-slate-300">
                <span>Blood: O+</span>
                <span>Campus: Main Sector H-12</span>
                <span className="text-emerald-300 uppercase font-bold">{formData.status}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => printElementById('printable-superadmin-student-id-card', `Student_ID_${formData.rollNumber || 'Card'}`)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Solid White Modal 5: HEC 3-Copy Fee Challan Slip */}
      {isChallanModalOpen && selectedInvoiceForModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsChallanModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-6 space-y-6 shadow-2xl relative text-slate-900 dashboard-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-primary" />
                  HEC Standard 3-Copy Bank Challan Slip
                </h3>
                <p className="text-xs text-slate-500 font-mono">Invoice #{selectedInvoiceForModal.invoiceNumber}</p>
              </div>
              <button
                onClick={() => setIsChallanModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3-Copy Split Layout */}
            <div
              id="printable-superadmin-challan-voucher"
              className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-900 text-[11px]"
            >
              {['Bank Copy', 'University Copy', 'Student Copy'].map((copyType, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-300 space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1.5 border-b border-slate-300 pb-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold uppercase text-[10px] text-[#16345C]">UniSmart AI</span>
                      <span className="font-mono text-[9px] font-bold text-slate-600 bg-slate-200 px-1.5 py-0.2 rounded">
                        {copyType}
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-500">Habib Bank Ltd / Online 1Link</p>
                    <p className="font-mono text-[10px] font-bold text-slate-800">
                      Challan: {selectedInvoiceForModal.invoiceNumber}
                    </p>
                  </div>

                  <div className="space-y-1 text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Roll No:</span>
                      <span className="font-mono font-bold">{formData.rollNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Name:</span>
                      <span className="font-bold truncate">{formData.firstName} {formData.lastName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Program:</span>
                      <span className="font-medium truncate">{studentData.programCode || 'BSCS'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Semester:</span>
                      <span className="font-bold">{formData.currentSemester}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Term:</span>
                      <span className="font-bold">{selectedInvoiceForModal.sessionName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Due Date:</span>
                      <span className="font-mono font-bold text-rose-600">
                        {selectedInvoiceForModal.dueDate ? new Date(selectedInvoiceForModal.dueDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 border-t border-slate-300 pt-2 text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tuition Fee:</span>
                      <span className="font-mono">PKR {Number(selectedInvoiceForModal.totalAmount).toLocaleString()}</span>
                    </div>
                    {Number(selectedInvoiceForModal.scholarshipAmount) > 0 && (
                      <div className="flex justify-between text-purple-700 font-semibold">
                        <span>Scholarship:</span>
                        <span className="font-mono">- PKR {Number(selectedInvoiceForModal.scholarshipAmount).toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1">
                      <span>Total Payable:</span>
                      <span className="font-mono">PKR {Number(selectedInvoiceForModal.payableAmount).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-dashed border-slate-300 text-center">
                    <div className="h-6 border-b border-slate-300 mb-1"></div>
                    <span className="text-[9px] text-slate-400">Authorized Bank Stamp & Sign</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => printElementById('printable-superadmin-challan-voucher', `Fee_Voucher_${selectedInvoiceForModal.invoiceNumber || 'Record'}`)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print 3-Copy Voucher</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
