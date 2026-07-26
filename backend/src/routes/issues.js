const express = require('express');
const { z } = require('zod');
const db = require('../db/knex');
const { authenticateToken, requireProjectMember, requireProjectMaintainer } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

const createIssueSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional().default(''),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional().default('open'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  assignee_id: z.number().nullable().optional()
});

const updateIssueSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().optional(),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  assignee_id: z.number().nullable().optional()
});

// All issue routes require authentication
router.use(authenticateToken);

// GET /api/projects/:id/issues
router.get('/projects/:id/issues', requireProjectMember, async (req, res, next) => {
  try {
    const { q, status, priority, assignee, sort } = req.query;

    let query = db('issues')
      .where('issues.project_id', req.projectId)
      .leftJoin('users as reporter', 'issues.reporter_id', '=', 'reporter.id')
      .leftJoin('users as assignee', 'issues.assignee_id', '=', 'assignee.id')
      .select(
        'issues.*',
        'reporter.name as reporter_name',
        'reporter.email as reporter_email',
        'assignee.name as assignee_name',
        'assignee.email as assignee_email'
      );

    // Filter by search query in title or description
    if (q && typeof q === 'string' && q.trim() !== '') {
      const searchTerm = `%${q.trim()}%`;
      query = query.where((builder) => {
        builder.where('issues.title', 'like', searchTerm)
               .orWhere('issues.description', 'like', searchTerm);
      });
    }

    // Filter by status
    if (status && status !== 'all') {
      query = query.where('issues.status', status);
    }

    // Filter by priority
    if (priority && priority !== 'all') {
      query = query.where('issues.priority', priority);
    }

    // Filter by assignee
    if (assignee && assignee !== 'all') {
      if (assignee === 'unassigned') {
        query = query.whereNull('issues.assignee_id');
      } else {
        const assigneeId = parseInt(assignee, 10);
        if (!isNaN(assigneeId)) {
          query = query.where('issues.assignee_id', assigneeId);
        }
      }
    }

    // Sorting logic
    if (sort === 'created_asc') {
      query = query.orderBy('issues.created_at', 'asc');
    } else if (sort === 'priority_desc') {
      // Priority sorting: critical > high > medium > low
      query = query.orderByRaw(`
        CASE issues.priority
          WHEN 'critical' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
          ELSE 5
        END ASC
      `);
    } else if (sort === 'status') {
      query = query.orderBy('issues.status', 'asc');
    } else {
      // Default: created_at desc
      query = query.orderBy('issues.created_at', 'desc');
    }

    const issues = await query;

    const formattedIssues = issues.map(issue => ({
      id: issue.id,
      project_id: issue.project_id,
      title: issue.title,
      description: issue.description,
      status: issue.status,
      priority: issue.priority,
      created_at: issue.created_at,
      updated_at: issue.updated_at,
      reporter: {
        id: issue.reporter_id,
        name: issue.reporter_name,
        email: issue.reporter_email
      },
      assignee: issue.assignee_id ? {
        id: issue.assignee_id,
        name: issue.assignee_name,
        email: issue.assignee_email
      } : null
    }));

    res.json({ issues: formattedIssues });
  } catch (err) {
    next(err);
  }
});

// POST /api/projects/:id/issues
router.post('/projects/:id/issues', requireProjectMember, async (req, res, next) => {
  try {
    const parseResult = createIssueSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid issue payload',
          details: parseResult.error.flatten().fieldErrors
        }
      });
    }

    const { title, description, status, priority, assignee_id } = parseResult.data;

    // Validate assignee if provided
    if (assignee_id) {
      const assigneeMember = await db('project_members')
        .where({ project_id: req.projectId, user_id: assignee_id })
        .first();

      if (!assigneeMember) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ASSIGNEE',
            message: 'Assignee must be a member of this project'
          }
        });
      }
    }

    const [issueInsert] = await db('issues').insert({
      project_id: req.projectId,
      title: title.trim(),
      description: description || '',
      status: status || 'open',
      priority,
      reporter_id: req.user.id,
      assignee_id: assignee_id || null,
      updated_at: db.fn.now()
    }).returning('id');

    const issueId = typeof issueInsert === 'object' ? issueInsert.id : issueInsert;

    const issue = await db('issues')
      .where('issues.id', issueId)
      .leftJoin('users as reporter', 'issues.reporter_id', '=', 'reporter.id')
      .leftJoin('users as assignee', 'issues.assignee_id', '=', 'assignee.id')
      .select(
        'issues.*',
        'reporter.name as reporter_name',
        'reporter.email as reporter_email',
        'assignee.name as assignee_name',
        'assignee.email as assignee_email'
      ).first();

    res.status(201).json({
      issue: {
        id: issue.id,
        project_id: issue.project_id,
        title: issue.title,
        description: issue.description,
        status: issue.status,
        priority: issue.priority,
        created_at: issue.created_at,
        updated_at: issue.updated_at,
        reporter: {
          id: issue.reporter_id,
          name: issue.reporter_name,
          email: issue.reporter_email
        },
        assignee: issue.assignee_id ? {
          id: issue.assignee_id,
          name: issue.assignee_name,
          email: issue.assignee_email
        } : null
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/issues/:issueId
router.get('/issues/:issueId', async (req, res, next) => {
  try {
    const { issueId } = req.params;
    const issue = await db('issues')
      .where('issues.id', issueId)
      .leftJoin('users as reporter', 'issues.reporter_id', '=', 'reporter.id')
      .leftJoin('users as assignee', 'issues.assignee_id', '=', 'assignee.id')
      .leftJoin('projects', 'issues.project_id', '=', 'projects.id')
      .select(
        'issues.*',
        'projects.name as project_name',
        'projects.key as project_key',
        'reporter.name as reporter_name',
        'reporter.email as reporter_email',
        'assignee.name as assignee_name',
        'assignee.email as assignee_email'
      ).first();

    if (!issue) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Issue not found'
        }
      });
    }

    // Verify user is a member of the project this issue belongs to
    const member = await db('project_members')
      .where({ project_id: issue.project_id, user_id: req.user.id })
      .first();

    if (!member) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not a member of the project for this issue'
        }
      });
    }

    res.json({
      issue: {
        id: issue.id,
        project_id: issue.project_id,
        project_name: issue.project_name,
        project_key: issue.project_key,
        title: issue.title,
        description: issue.description,
        status: issue.status,
        priority: issue.priority,
        created_at: issue.created_at,
        updated_at: issue.updated_at,
        user_role: member.role,
        reporter: {
          id: issue.reporter_id,
          name: issue.reporter_name,
          email: issue.reporter_email
        },
        assignee: issue.assignee_id ? {
          id: issue.assignee_id,
          name: issue.assignee_name,
          email: issue.assignee_email
        } : null
      }
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/issues/:issueId
router.patch('/issues/:issueId', async (req, res, next) => {
  try {
    const { issueId } = req.params;
    const issue = await db('issues').where({ id: issueId }).first();

    if (!issue) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Issue not found'
        }
      });
    }

    // Verify membership & role
    const member = await db('project_members')
      .where({ project_id: issue.project_id, user_id: req.user.id })
      .first();

    if (!member) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not a member of this project'
        }
      });
    }

    const isReporter = issue.reporter_id === req.user.id;
    const isMaintainer = member.role === 'maintainer';

    if (!isReporter && !isMaintainer) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Only the reporter or a project maintainer can modify this issue'
        }
      });
    }

    const parseResult = updateIssueSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid update fields',
          details: parseResult.error.flatten().fieldErrors
        }
      });
    }

    const updates = parseResult.data;

    // Validate assignee if being changed
    if (updates.assignee_id !== undefined && updates.assignee_id !== null) {
      const assigneeMember = await db('project_members')
        .where({ project_id: issue.project_id, user_id: updates.assignee_id })
        .first();

      if (!assigneeMember) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ASSIGNEE',
            message: 'Assignee must be a member of this project'
          }
        });
      }
    }

    updates.updated_at = db.fn.now();

    await db('issues').where({ id: issueId }).update(updates);

    const updatedIssue = await db('issues')
      .where('issues.id', issueId)
      .leftJoin('users as reporter', 'issues.reporter_id', '=', 'reporter.id')
      .leftJoin('users as assignee', 'issues.assignee_id', '=', 'assignee.id')
      .select(
        'issues.*',
        'reporter.name as reporter_name',
        'reporter.email as reporter_email',
        'assignee.name as assignee_name',
        'assignee.email as assignee_email'
      ).first();

    res.json({
      issue: {
        id: updatedIssue.id,
        project_id: updatedIssue.project_id,
        title: updatedIssue.title,
        description: updatedIssue.description,
        status: updatedIssue.status,
        priority: updatedIssue.priority,
        created_at: updatedIssue.created_at,
        updated_at: updatedIssue.updated_at,
        reporter: {
          id: updatedIssue.reporter_id,
          name: updatedIssue.reporter_name,
          email: updatedIssue.reporter_email
        },
        assignee: updatedIssue.assignee_id ? {
          id: updatedIssue.assignee_id,
          name: updatedIssue.assignee_name,
          email: updatedIssue.assignee_email
        } : null
      }
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/issues/:issueId
router.delete('/issues/:issueId', async (req, res, next) => {
  try {
    const { issueId } = req.params;
    const issue = await db('issues').where({ id: issueId }).first();

    if (!issue) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Issue not found'
        }
      });
    }

    const member = await db('project_members')
      .where({ project_id: issue.project_id, user_id: req.user.id })
      .first();

    if (!member) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not a member of this project'
        }
      });
    }

    const isReporter = issue.reporter_id === req.user.id;
    const isMaintainer = member.role === 'maintainer';

    if (!isReporter && !isMaintainer) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Only the reporter or project maintainer can delete this issue'
        }
      });
    }

    await db('issues').where({ id: issueId }).del();

    res.json({ message: 'Issue deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
