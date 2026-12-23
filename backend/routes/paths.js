import express from 'express';
import db from '../db/database.js';
import { GoogleGenAI } from '@google/genai';
import { verifyPathsOperator } from './users.js';

const router = express.Router();
const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// ✅ Get all paths
router.get('/', (req, res) => {
  db.all('SELECT * FROM paths ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json(rows);
  });
});

// 🛠️ POST create new path (Admin or Paths Operator)
router.post('/', verifyPathsOperator, (req, res) => {
  const {
    title, category, icon, industry, entry_level, skill_type,
    work_type, demand_level, interest, salary_range, overview,
    roadmap, skills, core_subjects, tools, projects, future_scope
  } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  db.run(
    `INSERT INTO paths
     (title, category, icon, industry, entry_level, skill_type, work_type, demand_level, interest, salary_range, overview, roadmap, skills, core_subjects, tools, projects, future_scope)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      title.trim(),
      category || 'Science',
      icon || 'https://res.cloudinary.com/dzu98c3fj/image/upload/v1775231862/goal-icon.avif',
      industry || 'IT',
      entry_level || 'After 12th',
      skill_type || 'Technical',
      work_type || 'Hybrid',
      demand_level || 'High',
      interest || 'Technology',
      salary_range || '₹6L - ₹18L',
      overview || '',
      roadmap || '',
      skills || '',
      core_subjects || '',
      tools || '',
      projects || '',
      future_scope || 'High'
    ],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to create career path' });
      res.status(201).json({ id: this.lastID, message: 'Career path created successfully' });
    }
  );
});

// 🛠️ PUT update career path (Admin or Paths Operator)
router.put('/:id', verifyPathsOperator, (req, res) => {
  const { id } = req.params;
  const {
    title, category, icon, industry, entry_level, skill_type,
    work_type, demand_level, interest, salary_range, overview,
    roadmap, skills, core_subjects, tools, projects, future_scope
  } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  db.run(
    `UPDATE paths SET
       title = ?, category = ?, icon = ?, industry = ?, entry_level = ?, skill_type = ?,
       work_type = ?, demand_level = ?, interest = ?, salary_range = ?, overview = ?,
       roadmap = ?, skills = ?, core_subjects = ?, tools = ?, projects = ?, future_scope = ?
     WHERE id = ?`,
    [
      title.trim(),
      category || 'Science',
      icon || 'https://res.cloudinary.com/dzu98c3fj/image/upload/v1775231862/goal-icon.avif',
      industry || 'IT',
      entry_level || 'After 12th',
      skill_type || 'Technical',
      work_type || 'Hybrid',
      demand_level || 'High',
      interest || 'Technology',
      salary_range || '₹6L - ₹18L',
      overview || '',
      roadmap || '',
      skills || '',
      core_subjects || '',
      tools || '',
      projects || '',
      future_scope || 'High',
      id
    ],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to update career path' });
      if (this.changes === 0) return res.status(404).json({ error: 'Career path not found' });
      res.json({ success: true, message: 'Career path updated successfully' });
    }
  );
});

// 🛠️ DELETE career path (Admin or Paths Operator)
router.delete('/:id', verifyPathsOperator, (req, res) => {
  const { id } = req.params;
  db.run(`DELETE FROM paths WHERE id = ?`, [id], function (err) {
    if (err) return res.status(500).json({ error: 'Failed to delete career path' });
    if (this.changes === 0) return res.status(404).json({ error: 'Career path not found' });
    res.json({ success: true, message: 'Career path deleted successfully' });
  });
});

// ✅ Trending paths
router.get('/trending', (req, res) => {
  db.all(
    "SELECT * FROM paths WHERE demand_level IN ('High','Very High')",
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'DB error' });
      res.json(rows);
    }
  );
});

// ✅ Industry filter
router.get('/industry/:industry', (req, res) => {
  const { industry } = req.params;
  db.all(
    'SELECT * FROM paths WHERE industry = ?',
    [industry],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'DB error' });
      res.json(rows);
    }
  );
});

// ✅ Get single path
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get(
    'SELECT * FROM paths WHERE id = ?',
    [id],
    (err, row) => {
      if (err) return res.status(500).json({ error: 'DB error' });
      res.json(row);
    }
  );
});

// 🔥 AI ROADMAP GENERATOR
router.post('/ai-roadmap', async (req, res) => {
  try {
    const { title, overview } = req.body;

    const prompt = `
Act as an expert career roadmap generator.

I want a complete structured roadmap to become a ${title}, ${overview} starting from 10th class.

Requirements:
1. The roadmap must be divided into clear STAGES (like Stage 1, Stage 2, etc.).
2. Each stage should be represented as a "box" with full detailed information.

Include the following in each stage:
- Stage Name (Example: 10th Class, Intermediate, Graduation, etc.)
- Subjects involved
- Available exams
- Skills to develop
- Tools/technologies to learn

Structure Requirements:
- Start from 10th class
- Show multiple pathways
- ONLY return JSX content (NO <html>, NO <body>, NO markdown code blocks).

Example Structure:
<div className="p-6 md:p-10">
  <h1 className="text-3xl font-bold text-center mb-10 text-slate-800">
    🚀 ${title} Career Roadmap
  </h1>
  <div className="relative border-l-4 border-blue-500 ml-4 md:ml-8">
    <div className="mb-10 ml-8 relative">
      <div className="absolute w-5 h-5 bg-blue-500 rounded-full -left-[34px] border-4 border-white shadow-sm"></div>
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
        <h2 className="text-xl font-bold mb-3 text-slate-800 flex items-center gap-2">
          <span>📦</span> Stage 1: 10th Class
        </h2>
        <ul className="text-sm space-y-2 text-slate-600">
          <li><b>Subjects:</b> Maths, Science, English</li>
          <li><b>Exams:</b> Board Exams</li>
          <li><b>Recommended:</b> Choose Science stream</li>
        </ul>
      </div>
    </div>
  </div>
</div>
`;

    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text;

    res.json({ roadmap: text });
  } catch (err) {
    console.error('AI Error:', err);
    res.status(500).json({ error: err.message || 'AI failed' });
  }
});

export default router;