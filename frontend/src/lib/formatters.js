/**
 * Shared Pure Formatters, HTML Escaping & Utility Helpers
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeFormatDate(dateValue, fallback = 'N/A', locale = undefined, options = undefined) {
  if (!dateValue) return fallback;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleDateString(locale, options);
}

export function safeFormatDateTime(dateValue, fallback = 'N/A', locale = undefined, options = undefined) {
  if (!dateValue) return fallback;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleString(locale, options);
}

export function formatRelativeTime(dateString, fallback = '') {
  if (!dateString) return fallback;
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return fallback;

  const diffInSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;

  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatTime12(timeStr, fallback = 'TBA') {
  if (!timeStr || typeof timeStr !== 'string') return fallback;
  const parts = timeStr.split(':');
  const hours = parseInt(parts[0], 10);
  const mins = (parts[1] || '00').slice(0, 2);
  if (Number.isNaN(hours)) return fallback;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 || 12;
  return `${String(displayHour).padStart(2, '0')}:${mins} ${ampm}`;
}

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalDateTimeInput(offsetMs = 0) {
  const target = new Date(Date.now() + offsetMs);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  const hours = String(target.getHours()).padStart(2, '0');
  const mins = String(target.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${mins}`;
}

export function numberToWordsRupees(amount) {
  const num = Math.round(Number(amount) || 0);
  if (num === 0) return 'Zero Rupees Only';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const convertHundreds = (n) => {
    let str = '';
    if (n >= 100) {
      str += `${ones[Math.floor(n / 100)]} Hundred `;
      n %= 100;
    }
    if (n >= 20) {
      str += `${tens[Math.floor(n / 10)]} `;
      n %= 10;
    }
    if (n > 0) {
      str += `${ones[n]} `;
    }
    return str.trim();
  };

  let remaining = num;
  let result = '';

  if (remaining >= 10000000) {
    result += `${convertHundreds(Math.floor(remaining / 10000000))} Crore `;
    remaining %= 10000000;
  }
  if (remaining >= 100000) {
    result += `${convertHundreds(Math.floor(remaining / 100000))} Lakh `;
    remaining %= 100000;
  }
  if (remaining >= 1000) {
    result += `${convertHundreds(Math.floor(remaining / 1000))} Thousand `;
    remaining %= 1000;
  }
  if (remaining > 0) {
    result += convertHundreds(remaining);
  }

  return `${result.trim()} Rupees Only`;
}

export const SEMESTER_NAMES = {
  1: 'Semester 1 • Freshman Fall',
  2: 'Semester 2 • Freshman Spring',
  3: 'Semester 3 • Sophomore Fall',
  4: 'Semester 4 • Sophomore Spring',
  5: 'Semester 5 • Junior Fall',
  6: 'Semester 6 • Junior Spring',
  7: 'Semester 7 • Senior Fall',
  8: 'Semester 8 • Senior Spring',
};

/**
 * Groups student enrollment rows by session and computes term SGPA.
 */
export function buildSemesterGroups(enrollments = []) {
  if (!Array.isArray(enrollments) || enrollments.length === 0) return [];
  const map = new Map();

  enrollments.forEach((enr) => {
    const session = enr.sessionName || 'Current Term';
    if (!map.has(session)) {
      map.set(session, {
        sessionName: session,
        sessionCode: enr.sessionCode,
        courses: [],
        totalCredits: 0,
        gpaCredits: 0,
        earnedCredits: 0,
        qualityPoints: 0,
      });
    }
    const grp = map.get(session);
    grp.courses.push(enr);

    const ch = Number(enr.creditHours) || 3;
    grp.totalCredits += ch;

    if (enr.status === 'completed' && enr.grade && enr.grade !== 'W') {
      grp.gpaCredits += ch;
      const gp = Number(enr.gradePoints) || 0;
      grp.qualityPoints += gp * ch;
      if (enr.grade !== 'F') {
        grp.earnedCredits += ch;
      }
    }
  });

  return Array.from(map.values()).map((grp) => ({
    ...grp,
    sgpa:
      grp.gpaCredits > 0
        ? (grp.qualityPoints / grp.gpaCredits).toFixed(2)
        : grp.courses.every((c) => c.status === 'enrolled')
        ? 'In Progress'
        : '0.00',
  }));
}
