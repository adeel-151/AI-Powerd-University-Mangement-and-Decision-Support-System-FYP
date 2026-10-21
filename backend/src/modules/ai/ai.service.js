const axios = require('axios');
const AiRepository = require('./ai.repository');
const CoursesRepository = require('../university/courses/courses.repository');
const NotificationsService = require('../notifications/notifications.service');
const AuditService = require('../../services/audit.service');
const { NotFoundError, ValidationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000/api/v1';

function computeStudentRiskScore(params = {}) {
  const p = params || {};
  const att = Number(p.attendanceRate !== undefined ? p.attendanceRate : (p.attendancePercent !== undefined ? p.attendancePercent : 85.0));
  const score = Number(p.assessmentAverage !== undefined ? p.assessmentAverage : (p.assessmentAvgScore !== undefined ? p.assessmentAvgScore : 75.0));
  const cgpa = Number(p.currentCgpa !== undefined ? p.currentCgpa : (p.cgpa !== undefined ? p.cgpa : 3.0));
  const backlog = Number(p.failedCoursesCount !== undefined ? p.failedCoursesCount : (p.failedBacklogs !== undefined ? p.failedBacklogs : 0));

  const reasons = [];
  const actions = [];

  // 1. Attendance Dimension (Weight 0.40)
  let attRisk = 0.05;
  if (att < 65.0) {
    attRisk = 0.95;
    reasons.push(`Critical attendance deficit (${att.toFixed(1)}%): Ineligible for semester final examinations.`);
    actions.push('Bar from final exam list and issue formal warning to guardian.');
  } else if (att < 75.0) {
    attRisk = 0.70;
    reasons.push(`Attendance (${att.toFixed(1)}%) is below statutory HEC 75% examination threshold.`);
    actions.push('Issue statutory low-attendance warning notice.');
  } else if (att < 80.0) {
    attRisk = 0.35;
    reasons.push(`Borderline attendance (${att.toFixed(1)}%): Close to minimum attendance criteria.`);
    actions.push('Academic advisor routine check-in.');
  } else {
    attRisk = 0.05;
  }

  // 2. Continuous Assessment Dimension (Weight 0.35)
  let acadRisk = 0.10;
  if (score < 40.0) {
    acadRisk = 0.95;
    reasons.push(`Severe continuous assessment deficit (${score.toFixed(1)}%): High probability of course failure.`);
    actions.push('Mandatory remedial classes and peer-tutoring intervention.');
  } else if (score < 50.0) {
    acadRisk = 0.75;
    reasons.push(`Continuous assessment score (${score.toFixed(1)}%) is below institutional passing baseline.`);
    actions.push('Recommend remedial assignment resubmissions.');
  } else if (score < 65.0) {
    acadRisk = 0.40;
    reasons.push(`Moderate assessment score (${score.toFixed(1)}%): Room for academic improvement.`);
    actions.push('Course instructor review session.');
  } else {
    acadRisk = 0.05;
  }

  // 3. Academic Probation & Progression Dimension (Weight 0.15)
  let progRisk = 0.05;
  if (cgpa < 1.50) {
    progRisk = 0.95;
    reasons.push(`Critical CGPA (${cgpa.toFixed(2)}): Immediate academic dismissal risk.`);
    actions.push('Executive review with Academic Dean regarding program status.');
  } else if (cgpa < 2.00) {
    progRisk = 0.80;
    reasons.push(`CGPA (${cgpa.toFixed(2)}) is below 2.00: Student currently on Academic Probation.`);
    actions.push('Enforce 12 credit hour semester cap and assign academic mentor.');
  } else if (cgpa < 2.50) {
    progRisk = 0.30;
    reasons.push(`Marginal CGPA (${cgpa.toFixed(2)}): In danger of slipping towards probation.`);
    actions.push('Study skills and time management counseling.');
  } else {
    progRisk = 0.05;
  }

  // 4. Backlog Dimension (Weight 0.10)
  let engRisk = 0.0;
  if (backlog >= 2) {
    engRisk = 0.90;
    reasons.push(`Carrying ${backlog} failed prerequisite courses, causing severe curriculum bottleneck.`);
    actions.push('Revise student degree completion plan.');
  } else if (backlog === 1) {
    engRisk = 0.50;
    reasons.push(`Carrying 1 uncleared course backlog.`);
    actions.push('Enroll in upcoming summer remedial session.');
  }

  // Composite Multi-Factor Risk Score
  const compositeScore = Number(
    (attRisk * 0.40 + acadRisk * 0.35 + progRisk * 0.15 + engRisk * 0.10).toFixed(2)
  );

  // Risk Band Determination (Must match DB constraint: 'low', 'moderate', 'high')
  let riskBand = 'low';
  if (compositeScore >= 0.60 || att < 75.0 || cgpa < 2.00 || score < 50.0) {
    riskBand = 'high';
  } else if (compositeScore >= 0.35 || att < 80.0 || score < 65.0) {
    riskBand = 'moderate';
  } else {
    riskBand = 'low';
  }

  if (reasons.length === 0) {
    reasons.push('Satisfactory academic progress: Attendance and assessments meet or exceed benchmarks.');
  }
  if (actions.length === 0) {
    actions.push('Maintain regular coursework progression.');
  }

  return {
    compositeScore,
    riskBand,
    riskFactors: {
      attendance_percent: att,
      recent_average_marks: score,
      cgpa,
      composite_score: compositeScore,
      reasons,
      actions,
    },
  };
}

class AiService {
  static computeStudentRiskScore = computeStudentRiskScore;

  static async listConversations(userId) {
    return AiRepository.listConversations(userId);
  }

  static async getConversationMessages(conversationId, userId) {
    const conversation = await AiRepository.findConversationById(conversationId, userId);
    if (!conversation) {
      throw new NotFoundError(`AI Conversation with ID ${conversationId} not found.`);
    }
    const messages = await AiRepository.listMessages(conversationId);
    return {
      conversation,
      messages,
    };
  }

  static async chatWithCopilot({ conversationId, message }, currentUser) {
    const startTime = Date.now();
    let convId = conversationId;

    if (!convId) {
      const title = message.length > 40 ? `${message.substring(0, 37)}...` : message;
      const newConv = await AiRepository.createConversation({
        userId: currentUser.id,
        title,
      });
      convId = newConv.id;
    } else {
      const existing = await AiRepository.findConversationById(convId, currentUser.id);
      if (!existing) {
        throw new NotFoundError(`Conversation with ID ${convId} not found.`);
      }
    }

    // 1. Record user message
    await AiRepository.addMessage({
      conversationId: convId,
      senderRole: 'user',
      content: message,
    });

    // 2. Synthesize Grounded Academic Copilot Response (via FastAPI Microservice with fallback)
    let replyText = '';
    let sources = [];
    let latencyMs = 0;

    try {
      const aiResp = await axios.post(
        `${AI_SERVICE_URL}/copilot/chat`,
        {
          message,
          conversation_id: String(convId),
          user_id: currentUser.id,
        },
        { timeout: 3500 }
      );

      if (aiResp.data && aiResp.data.reply) {
        replyText = aiResp.data.reply;
        sources = aiResp.data.sources || [];
        latencyMs = aiResp.data.latency_ms || Date.now() - startTime;
      }
    } catch {
      // Fallback: Internal Grounded Knowledge Base
      const promptLower = message.toLowerCase();
      if (promptLower.includes('attendance') || promptLower.includes('policy')) {
        replyText = `Under the university academic regulations (Section 4.2), a minimum of 75% lecture and laboratory attendance is mandatory to sit for the final examination. Students falling below this threshold are placed on low-attendance warning and must consult their course coordinator immediately.`;
        sources.push({ doc: 'University Academic Regulations Handbook 2026', section: '4.2 Attendance Criteria' });
      } else if (promptLower.includes('grading') || promptLower.includes('gpa') || promptLower.includes('cgpa')) {
        replyText = `UniSmart AI computes Cumulative Grade Point Averages (CGPA) on a 4.00 standard scale. Letter grades are assigned from 'A+' (4.00, >=90%) down to 'F' (0.00, <40%). Incomplete ('I') and Withdrawn ('W') courses do not contribute to the grade point average calculation.`;
        sources.push({ doc: 'Examination and Grading Policy', section: '5.1 CGPA Calculation Scale' });
      } else if (promptLower.includes('complaint') || promptLower.includes('grievance')) {
        replyText = `You can submit a grievance directly through the Student Grievance Portal. Submissions are automatically prioritized and triaged via AI to the responsible department within 24 to 48 hours.`;
        sources.push({ doc: 'Institutional Grievance Redressal Mechanism', section: '2.1 Student SLA' });
      } else {
        replyText = `Hello! I am your UniSmart AI University Academic Copilot. I can assist you with course registration prerequisites, timetable schedules, attendance statistics, exam schedules, and university policies. How may I assist your academic workflow today?`;
        sources.push({ doc: 'UniSmart AI Institutional Knowledge Base', section: 'General Assistance' });
      }
      latencyMs = Date.now() - startTime;
    }

    // 3. Record assistant message
    const savedAssistantMsg = await AiRepository.addMessage({
      conversationId: convId,
      senderRole: 'assistant',
      content: replyText,
      sources,
      latencyMs,
    });

    return {
      conversationId: convId,
      messageId: savedAssistantMsg.id,
      reply: replyText,
      sources,
      latencyMs,
    };
  }

  static async generateQuestions({ courseId, topic, bloomLevel = 'Understand', difficulty = 'medium', count = 3 }, currentUser) {
    const course = await CoursesRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError(`Course with ID ${courseId} not found.`);
    }

    let generated = [];

    // 1. Attempt FastAPI Microservice
    try {
      const aiResp = await axios.post(
        `${AI_SERVICE_URL}/questions/generate`,
        {
          course_code: course.courseCode,
          topic,
          bloom_level: bloomLevel,
          difficulty,
          count,
        },
        { timeout: 4000 }
      );

      if (aiResp.data && Array.isArray(aiResp.data.questions)) {
        generated = aiResp.data.questions.map((q) => ({
          courseId,
          courseCode: course.courseCode,
          questionText: q.question_text,
          questionType: 'mcq',
          bloomTaxonomyLevel: q.bloom_level,
          difficulty: q.difficulty,
          options: q.options,
          correctAnswer: q.correct_answer,
          explanation: q.explanation,
          isAiGenerated: true,
          approvalStatus: 'pending_review',
        }));
      }
    } catch {
      // Fallback generator
      for (let i = 1; i <= count; i++) {
        generated.push({
          courseId,
          courseCode: course.courseCode,
          questionText: `[${bloomLevel} - ${difficulty.toUpperCase()}] Evaluate the core algorithmic principle of ${topic} with respect to time complexity and constraint verification (Item #${i})?`,
          questionType: 'mcq',
          bloomTaxonomyLevel: bloomLevel,
          difficulty,
          options: [
            `Option A: Linear verification with logarithmic index bounds for ${topic}`,
            `Option B: Amortized constant time constraint satisfaction`,
            `Option C: Quadratic brute-force traversal over state space`,
            `Option D: Non-deterministic polynomial verification approach`,
          ],
          correctAnswer: `Option A: Linear verification with logarithmic index bounds for ${topic}`,
          explanation: `Under ${bloomLevel} cognitive evaluation, the optimal algorithmic behavior for ${topic} satisfies logarithmic constraint bounds.`,
          isAiGenerated: true,
          approvalStatus: 'pending_review',
        });
      }
    }

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'AI_QUESTION_GENERATION',
      resource: 'questions',
      details: { courseId, topic, count, bloomLevel, difficulty },
    });

    return {
      courseId,
      courseCode: course.courseCode,
      topic,
      totalGenerated: generated.length,
      questions: generated,
    };
  }

  static async triageComplaint({ title, description }) {
    // 1. Attempt FastAPI Microservice
    try {
      const aiResp = await axios.post(
        `${AI_SERVICE_URL}/complaints/triage`,
        {
          title,
          description,
        },
        { timeout: 3000 }
      );

      if (aiResp.data && aiResp.data.predicted_category) {
        return {
          predictedCategory: aiResp.data.predicted_category,
          urgencyScore: aiResp.data.urgency_score,
          priority: aiResp.data.priority,
          sentiment: aiResp.data.sentiment,
          routingRecommendation: aiResp.data.routing_recommendation,
          actionableSummary: aiResp.data.actionable_summary,
        };
      }
    } catch {
      // Fallback keyword classifier
    }

    const textCorpus = `${title} ${description}`.toLowerCase();
    let predictedCategory = 'other';
    let urgencyScore = 0.5;
    let priority = 'medium';
    let sentiment = 'neutral';

    if (textCorpus.includes('harass') || textCorpus.includes('threat') || textCorpus.includes('danger') || textCorpus.includes('fight')) {
      predictedCategory = 'harassment';
      urgencyScore = 0.98;
      priority = 'urgent';
      sentiment = 'critical';
    } else if (textCorpus.includes('grade') || textCorpus.includes('marks') || textCorpus.includes('paper') || textCorpus.includes('exam')) {
      predictedCategory = 'examination';
      urgencyScore = 0.70;
      priority = 'high';
      sentiment = 'negative';
    } else if (textCorpus.includes('water') || textCorpus.includes('ac') || textCorpus.includes('bench') || textCorpus.includes('lab') || textCorpus.includes('clean')) {
      predictedCategory = 'facilities';
      urgencyScore = 0.40;
      priority = 'medium';
      sentiment = 'dissatisfied';
    }

    return {
      predictedCategory,
      urgencyScore,
      priority,
      sentiment,
      routingRecommendation: `Route to ${predictedCategory.toUpperCase()} administrative committee with priority ${priority.toUpperCase()}`,
      actionableSummary: title,
    };
  }

  static async predictRisk({ studentId, attendancePercentage, currentCgpa, failedCoursesCount, lateSubmissionsCount }) {
    try {
      const aiResp = await axios.post(
        `${AI_SERVICE_URL}/risk/predict`,
        {
          student_id: studentId,
          attendance_percentage: attendancePercentage,
          current_cgpa: currentCgpa,
          failed_courses_count: failedCoursesCount || 0,
          late_submissions_count: lateSubmissionsCount || 0,
        },
        { timeout: 3000 }
      );

      if (aiResp.data && aiResp.data.risk_score !== undefined) {
        return aiResp.data;
      }
    } catch {
      // Fallback
    }

    const isCritical = attendancePercentage < 65 || currentCgpa < 2.0;
    return {
      success: true,
      student_id: studentId,
      risk_score: isCritical ? 0.78 : 0.25,
      risk_level: isCritical ? 'critical' : 'low',
      contributing_factors: isCritical ? ['Attendance or CGPA below institutional baseline'] : ['Good standing'],
      recommended_actions: isCritical ? ['Academic counseling session'] : ['Maintain progress'],
    };
  }

  static async listRiskAssessments(query, currentUser) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 50;
    const offset = (page - 1) * limit;

    let targetDeptId = query.departmentId ? Number(query.departmentId) : undefined;
    if (
      currentUser &&
      currentUser.roles &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      targetDeptId = currentUser.departmentId;
    }

    const filterParams = {
      sectionId: query.sectionId ? Number(query.sectionId) : undefined,
      sessionId: query.sessionId ? Number(query.sessionId) : undefined,
      departmentId: targetDeptId,
      riskBand: query.riskBand,
      isFlagged: query.isFlagged,
      searchQuery: query.searchQuery || query.q,
      limit,
      offset,
    };

    const [items, total, telemetry] = await Promise.all([
      AiRepository.listRiskAssessments(filterParams),
      AiRepository.countRiskAssessments(filterParams),
      AiRepository.getRiskTelemetrySummary({
        departmentId: targetDeptId,
        sessionId: query.sessionId ? Number(query.sessionId) : undefined,
      }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      telemetry,
    };
  }

  static async getRiskTelemetrySummary(query, currentUser) {
    let targetDeptId = query.departmentId ? Number(query.departmentId) : undefined;
    if (
      currentUser &&
      currentUser.roles &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      targetDeptId = currentUser.departmentId;
    }

    return AiRepository.getRiskTelemetrySummary({
      departmentId: targetDeptId,
      sessionId: query.sessionId ? Number(query.sessionId) : undefined,
    });
  }

  static async recalculateAllRisks(filters = {}, currentUser, req) {
    const { departmentId, sessionId, sectionId, limit = 100 } = filters || {};
    let targetDeptId = departmentId ? Number(departmentId) : undefined;
    if (
      currentUser &&
      typeof currentUser === 'object' &&
      Array.isArray(currentUser.roles) &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      targetDeptId = currentUser.departmentId;
    }

    const candidateEnrollments = await AiRepository.getEnrollmentsForRiskCalculation({
      departmentId: targetDeptId,
      sessionId: sessionId ? Number(sessionId) : undefined,
      sectionId: sectionId ? Number(sectionId) : undefined,
      limit: Number(limit),
    });

    if (candidateEnrollments.length === 0) {
      return {
        summary: {
          totalEvaluated: 0,
          highRiskCount: 0,
          moderateRiskCount: 0,
          lowRiskCount: 0,
        },
        message: 'No active student enrollments found matching specified filters.',
      };
    }

    let highCount = 0;
    let moderateCount = 0;
    let lowCount = 0;
    const upserted = [];

    for (const enr of candidateEnrollments) {
      const evaluation = computeStudentRiskScore({
        attendanceRate: enr.computedAttendanceRate,
        assessmentAverage: enr.computedAssessmentAverage,
        currentCgpa: enr.currentCgpa,
        failedCoursesCount: enr.failedCoursesCount,
      });

      if (evaluation.riskBand === 'high') highCount++;
      else if (evaluation.riskBand === 'moderate') moderateCount++;
      else lowCount++;

      const record = await AiRepository.upsertRiskAssessment({
        studentId: enr.studentId,
        sectionId: enr.sectionId,
        attendanceRate: enr.computedAttendanceRate,
        assessmentAverage: enr.computedAssessmentAverage,
        riskBand: evaluation.riskBand,
        riskFactors: evaluation.riskFactors,
        isFlagged: evaluation.riskBand === 'high',
      });

      upserted.push(record);
    }

    await AuditService.log({
      userId: currentUser ? (typeof currentUser === 'object' ? currentUser.id : currentUser) : null,
      action: 'AI_RISK_RECALCULATION',
      resource: 'ai_risk_assessments',
      details: {
        totalEvaluated: candidateEnrollments.length,
        highCount,
        moderateCount,
        lowCount,
        departmentId: targetDeptId,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return {
      summary: {
        totalEvaluated: candidateEnrollments.length,
        highRiskCount: highCount,
        moderateRiskCount: moderateCount,
        lowRiskCount: lowCount,
      },
      upsertedCount: upserted.length,
    };
  }

  static async toggleRiskFlag(id, { isFlagged, notes, counselingNotes }, currentUser, req) {
    const existing = await AiRepository.findRiskAssessmentById(id);
    if (!existing) {
      throw new NotFoundError(`Risk assessment record with ID ${id} not found.`);
    }

    const noteText = notes || counselingNotes;
    const updated = await AiRepository.updateRiskAssessmentFlag(id, isFlagged, noteText);
    const userId = currentUser ? (typeof currentUser === 'object' ? currentUser.id : currentUser) : null;

    await AuditService.log({
      userId,
      action: isFlagged ? 'AI_RISK_FLAGGED' : 'AI_RISK_UNFLAGGED',
      resource: 'ai_risk_assessments',
      resourceId: id,
      details: { studentId: existing.studentId, isFlagged, notes: noteText },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return {
      ...updated,
      counselingNotes: noteText || updated.riskFactors?.counseling_notes,
    };
  }

  static async sendRiskWarningNotification({ riskAssessmentId, studentId, sectionId, customMessage }, currentUser, req) {
    let targetAssessmentId = riskAssessmentId;

    if (!targetAssessmentId && studentId && sectionId) {
      const existing = await AiRepository.listRiskAssessments({ sectionId, limit: 100 });
      const match = existing.find((r) => Number(r.studentId) === Number(studentId));
      if (match) {
        targetAssessmentId = match.id;
      }
    }

    if (!targetAssessmentId) {
      throw new NotFoundError(`Risk assessment target not specified or not found.`);
    }

    const assessment = await AiRepository.findRiskAssessmentById(targetAssessmentId);
    if (!assessment) {
      throw new NotFoundError(`Risk assessment with ID ${targetAssessmentId} not found.`);
    }

    const attRate = Number(assessment.attendanceRate || 0).toFixed(1);
    const title = `⚠️ Official Academic Notice: Low Attendance Warning in ${assessment.courseCode}`;
    const defaultMsg = `Dear ${assessment.studentName}, your recorded lecture/lab attendance in [${assessment.courseCode}] ${assessment.courseTitle} stands at ${attRate}%, falling below the mandatory statutory 75% HEC examination criteria. You are advised to meet with your course instructor or Department Academic Advisor immediately.`;

    const notification = await NotificationsService.createNotification({
      userId: assessment.userId,
      title,
      message: customMessage || defaultMsg,
      type: 'attendance_warning',
      referenceEntity: 'ai_risk_assessments',
      referenceId: assessment.id,
    });

    await AiRepository.recordWarningSent(assessment.id);
    const userId = currentUser ? (typeof currentUser === 'object' ? currentUser.id : currentUser) : null;

    await AuditService.log({
      userId,
      action: 'AI_RISK_WARNING_DISPATCHED',
      resource: 'notifications',
      resourceId: notification.id,
      details: {
        studentId: assessment.studentId,
        studentRollNumber: assessment.rollNumber,
        courseCode: assessment.courseCode,
        attendanceRate: assessment.attendanceRate,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return {
      success: true,
      sent: true,
      notificationId: notification.id,
      studentRollNumber: assessment.rollNumber,
      rollNumber: assessment.rollNumber,
      studentName: assessment.studentName,
      message: 'Official warning notice successfully dispatched to student portal.',
    };
  }

  static computeStudentRiskScore = computeStudentRiskScore;
}

module.exports = AiService;

