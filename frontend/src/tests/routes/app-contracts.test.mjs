import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendSrc = path.resolve(__dirname, '../..');

function readRel(relPath) {
  return fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');
}

const appRoutes = readRel('routes/app-routes.jsx');
const layout = readRel('layouts/dashboard-layout.jsx');
const studio = readRel('features/timetable/timetable-collision-studio.jsx');
const apiClient = readRel('lib/api.js');

// 1. Verify Sec 11.2 required portal routes exist
assert.match(appRoutes, /path="users"/, 'Super Admin /admin/users route must exist');
assert.match(appRoutes, /path="announcements"/, 'Teacher /teacher/announcements route must exist');
assert.match(appRoutes, /path="notifications"/, 'Student /student/notifications route must exist');

// 2. Verify sidebar navigation exposes the new routes
assert.match(layout, /\/admin\/users/, 'Sidebar should link /admin/users');
assert.match(layout, /\/teacher\/announcements/, 'Sidebar should link /teacher/announcements');
assert.match(layout, /\/student\/notifications/, 'Sidebar should link /student/notifications');

// 3. Verify standard timetable slots align with backend (10:15 - 11:45 & 12:00 - 13:30)
assert.match(studio, /start: '10:15', end: '11:45'/, 'Second slot must be 10:15 - 11:45');
assert.match(studio, /start: '12:00', end: '13:30'/, 'Third slot must be 12:00 - 13:30');

// 4. Verify API client refresh endpoint consistency
assert.match(apiClient, /\/auth\/refresh/, 'API client must reference valid auth refresh path');

// 5. Verify WebSocket hardening, canonical Query Keys, and AI SSE streaming wiring
const useWs = readRel('hooks/use-websocket.js');
const queryKeys = readRel('lib/query-keys.js');
const copilot = readRel('components/ai/AiCopilotWidget.jsx');
const systemPage = readRel('pages/super-admin/system-page.jsx');

assert.doesNotMatch(useWs, /\?token=/, 'WebSocket URL must not expose JWT in query params');
assert.match(useWs, /type:\s*'auth'/, 'WebSocket client must send first-frame auth message');
assert.match(queryKeys, /NOTIFICATIONS_USER:\s*\['notifications-user'\]/, 'Canonical notification key must match popover');
assert.match(queryKeys, /ANNOUNCEMENTS_LIST:\s*\['announcements-list'\]/, 'Canonical announcement key must match modal');
assert.match(queryKeys, /DEPT_COMPLAINTS_LIST:\s*\['dept-complaints-list'\]/, 'Canonical dept complaints key must match table');
assert.match(copilot, /\/ai\/chat\/stream/, 'AI Copilot widget must consume SSE streaming endpoint');
assert.match(systemPage, /\/system\/jobs/, 'System Control page must integrate durable background jobs queue');

console.log('Frontend contract & parity checks passed cleanly.');
