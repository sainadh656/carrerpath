import express from 'express';
import db from '../db/database.js';
import { verifyJobsOperator } from './users.js';

const router = express.Router();

// ✅ GET all jobs
router.get('/', (req, res) => {
  db.all(`SELECT * FROM jobs ORDER BY id DESC`, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch jobs' });
    }
    const jobs = rows.map(job => ({
      ...job,
      skills: (() => {
        try { return JSON.parse(job.skills); }
        catch { return []; }
      })()
    }));
    res.json(jobs);
  });
});

// 🛠️ POST create new job (Admin or Jobs Operator)
router.post('/', verifyJobsOperator, (req, res) => {
  const {
    type, title, company, location, mode, duration,
    stipend, skills, eligibility, deadline, applicants, logo
  } = req.body;

  if (!title || !company) {
    return res.status(400).json({ error: 'Title and Company are required' });
  }

  const skillsStr = Array.isArray(skills) ? JSON.stringify(skills) : (skills || '[]');

  db.run(
    `INSERT INTO jobs (type, title, company, location, mode, duration, stipend, skills, eligibility, deadline, applicants, logo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      type || 'Job',
      title.trim(),
      company.trim(),
      location || 'Remote',
      mode || 'Remote',
      duration || 'Full-time',
      stipend || 'Competitive',
      skillsStr,
      eligibility || 'Open to all candidates',
      deadline || 'Open',
      applicants || 0,
      logo || '💼'
    ],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to create job' });
      res.status(201).json({
        id: this.lastID,
        message: 'Job opportunity created successfully'
      });
    }
  );
});

// 🛠️ PUT update existing job (Admin or Jobs Operator)
router.put('/:id', verifyJobsOperator, (req, res) => {
  const { id } = req.params;
  const {
    type, title, company, location, mode, duration,
    stipend, skills, eligibility, deadline, applicants, logo
  } = req.body;

  if (!title || !company) {
    return res.status(400).json({ error: 'Title and Company are required' });
  }

  const skillsStr = Array.isArray(skills) ? JSON.stringify(skills) : (skills || '[]');

  db.run(
    `UPDATE jobs SET
       type = ?, title = ?, company = ?, location = ?, mode = ?, duration = ?,
       stipend = ?, skills = ?, eligibility = ?, deadline = ?, applicants = ?, logo = ?
     WHERE id = ?`,
    [
      type || 'Job',
      title.trim(),
      company.trim(),
      location || 'Remote',
      mode || 'Remote',
      duration || 'Full-time',
      stipend || 'Competitive',
      skillsStr,
      eligibility || 'Open to all candidates',
      deadline || 'Open',
      applicants || 0,
      logo || '💼',
      id
    ],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to update job' });
      if (this.changes === 0) return res.status(404).json({ error: 'Job not found' });
      res.json({ success: true, message: 'Job updated successfully' });
    }
  );
});

// 🛠️ DELETE job (Admin or Jobs Operator)
router.delete('/:id', verifyJobsOperator, (req, res) => {
  const { id } = req.params;
  db.run(`DELETE FROM jobs WHERE id = ?`, [id], function (err) {
    if (err) return res.status(500).json({ error: 'Failed to delete job' });
    if (this.changes === 0) return res.status(404).json({ error: 'Job not found' });
    res.json({ success: true, message: 'Job deleted successfully' });
  });
});

export default router;