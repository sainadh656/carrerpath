import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/database.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mysecret123';

const SKILL_PALETTE = [
  'bg-blue-500', 'bg-yellow-500', 'bg-cyan-500', 'bg-green-500',
  'bg-purple-500', 'bg-orange-500', 'bg-pink-500', 'bg-red-500',
];

const VALID_ROLES = new Set([
  'user',
  'admin',
  'paths_operator',
  'pathsoperator',
  'jobs_operator',
  'jobsoperator',
]);

export function normalizeRole(role) {
  const val = String(role || 'user').trim().toLowerCase();
  if (val === 'admin') return 'admin';
  if (val === 'paths_operator' || val === 'pathsoperator') return 'paths_operator';
  if (val === 'jobs_operator' || val === 'jobsoperator') return 'jobs_operator';
  return 'user';
}

function normalizeUserRow(u, includeActivity = false) {
  let skills = [];
  try {
    const parsed = JSON.parse(u.skills || '[]');
    skills = (Array.isArray(parsed) ? parsed : []).map((s, idx) => {
      if (typeof s === 'string') {
        return { name: s, level: 75, color: SKILL_PALETTE[idx % SKILL_PALETTE.length] };
      }
      return {
        name: s?.name || '',
        level: typeof s?.level === 'number' ? s.level : 75,
        color: s?.color || SKILL_PALETTE[idx % SKILL_PALETTE.length],
      };
    });
  } catch {
    skills = [];
  }

  let certifications = [];
  try {
    certifications = JSON.parse(u.certifications || '[]');
  } catch {
    certifications = [];
  }

  let projects = [];
  try {
    projects = JSON.parse(u.projects || '[]');
  } catch {
    projects = [];
  }

  let education = [];
  try {
    const parsedEdu = JSON.parse(u.education || '[]');
    education = Array.isArray(parsedEdu)
      ? parsedEdu
      : u.education
      ? [{ degree: u.education, institution: u.location || '', year: '', grade: '' }]
      : [];
  } catch {
    education = u.education
      ? [{ degree: u.education, institution: u.location || '', year: '', grade: '' }]
      : [];
  }

  let applied_jobs = [];
  try {
    const parsedApplied = JSON.parse(u.applied_jobs || '[]');
    applied_jobs = Array.isArray(parsedApplied) ? parsedApplied : [];
  } catch {
    applied_jobs = [];
  }

  const normalized = {
    ...u,
    role: normalizeRole(u.role || (u.username === 'admin' ? 'admin' : 'user')),
    skills,
    certifications,
    projects,
    education,
    applied_jobs,
  };

  if (includeActivity) {
    try {
      normalized.recent_activity = JSON.parse(u.recent_activity || '[]');
    } catch {
      normalized.recent_activity = [];
    }
  }

  return normalized;
}

export function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.userId = decoded.id;
    next();
  });
}

export function verifyAdmin(req, res, next) {
  verifyToken(req, res, () => {
    db.get(`SELECT role, username FROM users WHERE id = ?`, [req.userId], (err, user) => {
      if (err || !user) return res.status(403).json({ error: 'Access denied' });
      const role = normalizeRole(user.role || (user.username === 'admin' ? 'admin' : 'user'));
      if (role === 'admin' || user.username === 'admin') {
        req.isAdmin = true;
        req.userRole = 'admin';
        next();
      } else {
        res.status(403).json({ error: 'Admin privileges required' });
      }
    });
  });
}

export function verifyPathsOperator(req, res, next) {
  verifyToken(req, res, () => {
    db.get(`SELECT role, username FROM users WHERE id = ?`, [req.userId], (err, user) => {
      if (err || !user) return res.status(403).json({ error: 'Access denied' });
      const role = normalizeRole(user.role || (user.username === 'admin' ? 'admin' : 'user'));
      if (role === 'admin' || role === 'paths_operator' || user.username === 'admin') {
        req.userRole = role;
        next();
      } else {
        res.status(403).json({ error: 'Paths operator or admin privileges required' });
      }
    });
  });
}

export function verifyJobsOperator(req, res, next) {
  verifyToken(req, res, () => {
    db.get(`SELECT role, username FROM users WHERE id = ?`, [req.userId], (err, user) => {
      if (err || !user) return res.status(403).json({ error: 'Access denied' });
      const role = normalizeRole(user.role || (user.username === 'admin' ? 'admin' : 'user'));
      if (role === 'admin' || role === 'jobs_operator' || user.username === 'admin') {
        req.userRole = role;
        next();
      } else {
        res.status(403).json({ error: 'Jobs operator or admin privileges required' });
      }
    });
  });
}

router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    const role = cleanUsername.toLowerCase() === 'admin' ? 'admin' : 'user';

    db.run(
      `INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)`,
      [cleanUsername, cleanEmail, hashedPassword, role],
      function (err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            const field = err.message.includes('username') ? 'Username' : 'Email';
            return res.status(409).json({ error: `${field} is already taken` });
          }
          return res.status(500).json({ error: 'Registration failed' });
        }

        const token = jwt.sign({ id: this.lastID, role }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({
          token,
          user: { id: this.lastID, username: cleanUsername, email: cleanEmail, role },
        });
      }
    );
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    db.get(
      `SELECT * FROM users WHERE email = ? OR username = ?`,
      [email.trim().toLowerCase(), email.trim()],
      async (err, user) => {
        if (err) return res.status(500).json({ error: 'Server error' });
        if (!user) return res.status(401).json({ error: 'Invalid email or password' });

        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: 'Invalid email or password' });

        const role = normalizeRole(user.role || (user.username === 'admin' ? 'admin' : 'user'));
        const token = jwt.sign({ id: user.id, role }, JWT_SECRET, { expiresIn: '7d' });
        res.json({
          token,
          user: { id: user.id, username: user.username, email: user.email, role },
        });
      }
    );
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/all', verifyAdmin, (req, res) => {
  db.all(
    `SELECT id, username, email, full_name, role, phone, location, education,
            skills, certifications, projects, applied_jobs, created_at
     FROM users ORDER BY id DESC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Failed to fetch users' });
      res.json((rows || []).map((row) => normalizeUserRow(row, false)));
    }
  );
});

router.put('/:id', verifyAdmin, (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  const { username, email, full_name, role, phone, location, education } = req.body;
  if (!username || !email) {
    return res.status(400).json({ error: 'Username and email are required' });
  }

  const rawRole = String(role || 'user').trim().toLowerCase();
  if (!VALID_ROLES.has(rawRole)) {
    return res.status(400).json({ error: 'Invalid role selected' });
  }
  const normalizedRole = normalizeRole(rawRole);

  if (targetId === Number(req.userId) && normalizedRole !== 'admin') {
    return res.status(400).json({
      error: 'You cannot remove your own admin role while logged in',
    });
  }

  const educationStr =
    typeof education === 'string' ? education : JSON.stringify(education || []);

  db.run(
    `UPDATE users SET
      username = ?, email = ?, full_name = ?, role = ?,
      phone = ?, location = ?, education = ?
     WHERE id = ?`,
    [
      username.trim(),
      email.trim().toLowerCase(),
      (full_name || '').trim(),
      normalizedRole,
      (phone || '').trim(),
      (location || '').trim(),
      educationStr,
      targetId,
    ],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          const field = err.message.includes('username') ? 'Username' : 'Email';
          return res.status(409).json({ error: `${field} is already taken` });
        }
        return res.status(500).json({
          error: err.message || 'Failed to update user',
        });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ success: true, message: 'User updated successfully' });
    }
  );
});

router.delete('/:id', verifyAdmin, (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  if (targetId === Number(req.userId)) {
    return res.status(400).json({ error: 'You cannot delete your own admin account' });
  }

  db.run(`DELETE FROM users WHERE id = ?`, [targetId], function (err) {
    if (err) return res.status(500).json({ error: 'Failed to delete user' });
    if (this.changes === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, message: 'User account deleted' });
  });
});

router.get('/profile', verifyToken, (req, res) => {
  db.get(
    `SELECT id, username, email, full_name, role, phone, location, education,
            skills, certifications, projects, projects_built,
            recent_activity, applied_jobs, created_at
     FROM users WHERE id = ?`,
    [req.userId],
    (err, user) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json(normalizeUserRow(user, true));
    }
  );
});

router.put('/profile', verifyToken, (req, res) => {
  const {
    full_name,
    phone,
    location,
    education,
    skills,
    certifications,
    projects,
    recent_activity,
    projects_built,
    applied_jobs,
  } = req.body;

  const skillsStr = JSON.stringify(skills || []);
  const certsStr = JSON.stringify(certifications || []);
  const projectsStr = JSON.stringify(projects || []);
  const educationStr =
    typeof education === 'string' ? education : JSON.stringify(education || []);
  const activityStr = JSON.stringify(recent_activity || []);
  const appliedStr = JSON.stringify(applied_jobs || []);

  db.run(
    `UPDATE users SET
      full_name = ?, phone = ?, location = ?, education = ?,
      skills = ?, certifications = ?, projects = ?, recent_activity = ?,
      projects_built = ?, applied_jobs = ?
     WHERE id = ?`,
    [
      full_name || '',
      phone || '',
      location || '',
      educationStr,
      skillsStr,
      certsStr,
      projectsStr,
      activityStr,
      projects_built || 0,
      appliedStr,
      req.userId,
    ],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to update profile' });
      if (this.changes === 0) return res.status(404).json({ error: 'User not found' });
      res.json({ success: true, message: 'Profile updated successfully' });
    }
  );
});

router.post('/applied-jobs', verifyToken, (req, res) => {
  const { job } = req.body;
  if (!job || !job.id) {
    return res.status(400).json({ error: 'Valid job details are required' });
  }

  db.get(
    `SELECT applied_jobs, recent_activity FROM users WHERE id = ?`,
    [req.userId],
    (err, user) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      if (!user) return res.status(404).json({ error: 'User not found' });

      let applied = [];
      try {
        applied = JSON.parse(user.applied_jobs || '[]');
        if (!Array.isArray(applied)) applied = [];
      } catch {
        applied = [];
      }

      if (applied.some((item) => Number(item.id) === Number(job.id))) {
        return res.status(409).json({ error: 'You have already applied to this job' });
      }

      const appliedEntry = {
        id: job.id,
        type: job.type || 'Job',
        title: job.title || 'Untitled Role',
        company: job.company || 'Company',
        location: job.location || 'Remote',
        mode: job.mode || 'Hybrid',
        duration: job.duration || 'Full-time',
        stipend: job.stipend || 'Competitive',
        logo: job.logo || '💼',
        deadline: job.deadline || '',
        status: 'Applied',
        appliedAt: new Date().toISOString().slice(0, 10),
      };

      const nextApplied = [appliedEntry, ...applied];

      let activity = [];
      try {
        activity = JSON.parse(user.recent_activity || '[]');
        if (!Array.isArray(activity)) activity = [];
      } catch {
        activity = [];
      }
      const nextActivity = [
        {
          action: 'Applied to',
          target: `${appliedEntry.title} at ${appliedEntry.company}`,
          date: appliedEntry.appliedAt,
          icon: '📝',
        },
        ...activity,
      ].slice(0, 15);

      db.run(
        `UPDATE users SET applied_jobs = ?, recent_activity = ? WHERE id = ?`,
        [JSON.stringify(nextApplied), JSON.stringify(nextActivity), req.userId],
        function (updateErr) {
          if (updateErr) {
            return res.status(500).json({ error: 'Failed to save applied job' });
          }

          db.run(
            `UPDATE jobs SET applicants = COALESCE(applicants, 0) + 1 WHERE id = ?`,
            [job.id]
          );

          res.status(201).json({
            success: true,
            applied_jobs: nextApplied,
            recent_activity: nextActivity,
          });
        }
      );
    }
  );
});

router.delete('/applied-jobs/:jobId', verifyToken, (req, res) => {
  const targetJobId = Number(req.params.jobId);

  db.get(`SELECT applied_jobs FROM users WHERE id = ?`, [req.userId], (err, user) => {
    if (err) return res.status(500).json({ error: 'Server error' });
    if (!user) return res.status(404).json({ error: 'User not found' });

    let applied = [];
    try {
      applied = JSON.parse(user.applied_jobs || '[]');
      if (!Array.isArray(applied)) applied = [];
    } catch {
      applied = [];
    }

    const nextApplied = applied.filter((item) => Number(item.id) !== targetJobId);

    db.run(
      `UPDATE users SET applied_jobs = ? WHERE id = ?`,
      [JSON.stringify(nextApplied), req.userId],
      function (updateErr) {
        if (updateErr) {
          return res.status(500).json({ error: 'Failed to remove applied job' });
        }
        res.json({ success: true, applied_jobs: nextApplied });
      }
    );
  });
});

export default router;