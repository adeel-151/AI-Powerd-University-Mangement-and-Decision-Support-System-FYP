const axios = require('axios');
const AiRepository = require('./ai.repository');
const CoursesRepository = require('../university/courses/courses.repository');
const AuditService = require('../../services/audit.service');
const { NotFoundError } = require('../../errors/app-error');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000/api/v1';

class AiService {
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

  static async listRiskAssessments(query) {
    return AiRepository.listRiskAssessments(query);
  }
}

module.exports = AiService;
