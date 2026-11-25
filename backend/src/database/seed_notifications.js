require('dotenv').config();
const { query } = require('./pool');

async function seedNotifications() {
  console.log('Seeding real user notifications into PostgreSQL...');

  const usersRes = await query(`
    SELECT u.id, u.email, r.name as role 
    FROM users u 
    JOIN user_roles ur ON u.id = ur.user_id 
    JOIN roles r ON ur.role_id = r.id
    WHERE u.id <= 50
  `);

  console.log(`Targeting ${usersRes.rows.length} primary active users...`);

  let count = 0;
  for (const u of usersRes.rows) {
    const role = u.role;
    const uid = u.id;
    let notifs = [];

    if (role === 'super_admin' || role === 'department_admin') {
      notifs = [
        {
          title: 'AI Dropout Risk Cluster Alert',
          message: 'UniSmart AI Early-Warning engine flagged 4 at-risk students with attendance < 75% in CS-202.',
          type: 'system',
          is_read: false,
          hoursAgo: 1
        },
        {
          title: 'Automated Database Backup Completed',
          message: 'PostgreSQL daily snapshot verified and encrypted successfully.',
          type: 'system',
          is_read: false,
          hoursAgo: 4
        },
        {
          title: 'Departmental Grade Sheet Submitted',
          message: 'Dr. Tariq Mahmood submitted finalized Mid-term Grade Roster for CS Section A.',
          type: 'result_published',
          is_read: true,
          hoursAgo: 18
        },
        {
          title: 'Student Grievance Ticket Assigned',
          message: 'Grievance Desk ticket #GRV-104 regarding fee verification requires admin review.',
          type: 'complaint_update',
          is_read: false,
          hoursAgo: 26
        }
      ];
    } else if (role === 'teacher') {
      notifs = [
        {
          title: 'New Student Assignment Submissions',
          message: '24 students submitted their lab report for Database Systems Lab 4.',
          type: 'assignment_due',
          is_read: false,
          hoursAgo: 2
        },
        {
          title: 'Department Curriculum Committee Meeting',
          message: 'Academic Council faculty sync is scheduled for Wednesday 11:00 AM in Room C-102.',
          type: 'announcement',
          is_read: false,
          hoursAgo: 6
        },
        {
          title: 'Attendance Roster Finalization Reminder',
          message: 'Weekly lecture attendance must be synchronized before Sunday midnight.',
          type: 'attendance_warning',
          is_read: true,
          hoursAgo: 24
        }
      ];
    } else if (role === 'student') {
      notifs = [
        {
          title: 'Mid-Term Examination Datesheet Released',
          message: 'Office of Controller of Examinations has published the Fall 2026 schedule.',
          type: 'announcement',
          is_read: false,
          hoursAgo: 1
        },
        {
          title: 'Lecture Attendance Marked: Present',
          message: 'Your roll call attendance for Database Systems (CS-202) has been registered.',
          type: 'system',
          is_read: false,
          hoursAgo: 3
        },
        {
          title: 'Assignment #2 Deadline Approaching',
          message: 'Advanced Algorithms Assignment #2 is due within 48 hours on the portal.',
          type: 'assignment_due',
          is_read: false,
          hoursAgo: 12
        },
        {
          title: 'Quiz 1 Evaluation Result Published',
          message: 'You scored 18.5/20 on Linear Algebra & Differential Equations Quiz 1.',
          type: 'result_published',
          is_read: true,
          hoursAgo: 36
        }
      ];
    }

    for (const n of notifs) {
      const createdAt = new Date(Date.now() - n.hoursAgo * 3600 * 1000);
      await query(
        `INSERT INTO notifications (user_id, title, message, type, is_read, created_at) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [uid, n.title, n.message, n.type, n.is_read, createdAt]
      );
      count++;
    }
  }

  console.log(`Successfully seeded ${count} real live notifications into PostgreSQL!`);
  const checkCount = await query('SELECT count(*) FROM notifications');
  console.log('Total notifications in DB now:', checkCount.rows[0].count);
  process.exit(0);
}

if (require.main === module) {
  seedNotifications().catch(e => {
    console.error('Seeding error:', e);
    process.exit(1);
  });
}

module.exports = { seedNotifications };
