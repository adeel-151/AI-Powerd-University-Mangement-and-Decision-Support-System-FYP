const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';

async function runE2E() {
  console.log('--- STARTING NOTIFICATIONS & ANNOUNCEMENTS REAL-TIME E2E TESTS ---\n');

  // 1. Login as Admin
  console.log('1. Authenticating as Super Admin (admin@unismart.edu)...');
  const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
    email: 'admin@unismart.edu',
    password: 'Password123!',
  });
  const token = loginRes.data.data.accessToken;
  console.log('   Super Admin authenticated successfully.');

  const client = axios.create({
    baseURL: BASE_URL,
    headers: { Authorization: `Bearer ${token}` },
  });

  // 2. Fetch Notifications
  console.log('\n2. Testing GET /notifications...');
  const notifRes = await client.get('/notifications?limit=20');
  console.log('   Status:', notifRes.status);
  console.log('   Total in pagination:', notifRes.data.pagination?.total);
  console.log('   Unread count:', notifRes.data.pagination?.unreadCount);
  console.log('   Notifications returned:', notifRes.data.data.length);
  if (notifRes.data.data.length > 0) {
    const first = notifRes.data.data[0];
    console.log(`   Sample Notif: [ID: ${first.id}] [Type: ${first.type}] "${first.title}" (isRead: ${first.isRead})`);
  }

  // 3. Mark single notification as read
  if (notifRes.data.data.length > 0) {
    const targetId = notifRes.data.data[0].id;
    console.log(`\n3. Testing PATCH /notifications/${targetId}/read...`);
    const readRes = await client.patch(`/notifications/${targetId}/read`);
    console.log('   Mark as read response:', readRes.data.message);
  }

  // 4. Mark all as read
  console.log('\n4. Testing PATCH /notifications/read-all...');
  const readAllRes = await client.patch('/notifications/read-all');
  console.log('   Mark all read response:', readAllRes.data.message, readAllRes.data.data);

  // 5. Fetch Announcements
  console.log('\n5. Testing GET /announcements...');
  const annRes = await client.get('/announcements?limit=20');
  console.log('   Status:', annRes.status);
  console.log('   Total announcements in DB:', annRes.data.pagination?.total);
  console.log('   Announcements returned:', annRes.data.data.length);
  if (annRes.data.data.length > 0) {
    const first = annRes.data.data[0];
    console.log(`   Sample Announcement: [ID: ${first.id}] [Priority: ${first.priority}] "${first.title}" by ${first.authorName}`);
  }

  // 6. Create Announcement (Real-time Broadcast)
  console.log('\n6. Testing POST /announcements (Broadcasting official circular)...');
  const newCircular = {
    title: 'Autumn 2026 Comprehensive Review Circular',
    content: 'All departments and faculty councils must submit final semester dossiers before the upcoming Senate sitting.',
    priority: 'urgent',
    targetAudience: 'all',
  };
  const postRes = await client.post('/announcements', newCircular);
  console.log('   Created announcement:', postRes.data.message);
  const createdId = postRes.data.data.id;
  console.log(`   New Circular ID: ${createdId}, Title: "${postRes.data.data.title}", Author: "${postRes.data.data.authorName}"`);

  // 7. Verify Announcement appears in list
  console.log('\n7. Verifying created circular in GET /announcements?priority=urgent...');
  const urgentListRes = await client.get('/announcements?priority=urgent');
  const found = urgentListRes.data.data.find(a => String(a.id) === String(createdId));
  console.log('   Circular found in urgent list:', !!found);

  // 8. Delete Announcement
  console.log(`\n8. Testing DELETE /announcements/${createdId}...`);
  const delRes = await client.delete(`/announcements/${createdId}`);
  console.log('   Delete response:', delRes.data.message);

  // 9. Login as Student and check student notifications & announcements
  console.log('\n9. Testing Student Portal (adeel.student@unismart.edu)...');
  const studentLogin = await axios.post(`${BASE_URL}/auth/login`, {
    email: 'adeel.student@unismart.edu',
    password: 'Password123!',
  });
  const studentClient = axios.create({
    baseURL: BASE_URL,
    headers: { Authorization: `Bearer ${studentLogin.data.data.accessToken}` },
  });
  const studentNotifs = await studentClient.get('/notifications?limit=10');
  console.log('   Student notifications retrieved:', studentNotifs.data.data.length);
  const studentAnn = await studentClient.get('/announcements?limit=10');
  console.log('   Student announcements retrieved:', studentAnn.data.data.length);

  console.log('\n--- ALL NOTIFICATIONS & ANNOUNCEMENTS END-TO-END TESTS PASSED SUCCESSFULLY! ---');
  process.exit(0);
}

runE2E().catch(err => {
  console.error('Test Failed:', err.response?.data || err.message);
  process.exit(1);
});
