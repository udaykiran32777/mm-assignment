const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const db = require('../db/knex');
const { authenticateToken, requireProjectMember, requireProjectMaintainer } = require('../middleware/auth');

const router = express.Router();

const projectSchema = z.object({
  name: z.string().min(2, 'Project name is required'),
  key: z.string().min(2, 'Key must be at least 2 uppercase characters').max(10).toUpperCase(),
  description: z.string().optional().default('')
});

const memberSchema = z.object({
  email: z.string().email('Valid email required'),
  role: z.enum(['member', 'maintainer']).default('member')
});

// All project routes require authentication
router.use(authenticateToken);

// POST /api/projects - Create project (user becomes maintainer)
router.post('/', async (req, res, next) => {
  try {
    const parseResult = projectSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid project data',
          details: parseResult.error.flatten().fieldErrors
        }
      });
    }

    const { name, key, description } = parseResult.data;

    // Check key uniqueness
    const existingKey = await db('projects').where({ key }).first();
    if (existingKey) {
      return res.status(409).json({
        error: {
          code: 'KEY_EXISTS',
          message: `Project key '${key}' is already in use`
        }
      });
    }

    const [projectInsert] = await db('projects').insert({
      name,
      key,
      description
    }).returning('*');

    const projectId = typeof projectInsert === 'object' ? projectInsert.id : projectInsert;
    const project = typeof projectInsert === 'object'
      ? projectInsert
      : await db('projects').where({ id: projectId }).first();

    // Add creator as maintainer
    await db('project_members').insert({
      project_id: project.id,
      user_id: req.user.id,
      role: 'maintainer'
    });

    res.status(201).json({
      project: {
        ...project,
        role: 'maintainer'
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/projects - List projects user belongs to
router.get('/', async (req, res, next) => {
  try {
    const projects = await db('projects')
      .join('project_members', 'projects.id', '=', 'project_members.project_id')
      .where('project_members.user_id', req.user.id)
      .select(
        'projects.id',
        'projects.name',
        'projects.key',
        'projects.description',
        'projects.created_at',
        'project_members.role'
      );

    // Fetch counts of open issues and total members for each project
    const enrichedProjects = await Promise.all(
      projects.map(async (p) => {
        const [memberCountRes] = await db('project_members')
          .where({ project_id: p.id })
          .count('id as count');

        const [openIssuesRes] = await db('issues')
          .where({ project_id: p.id })
          .whereIn('status', ['open', 'in_progress'])
          .count('id as count');

        return {
          ...p,
          member_count: Number(memberCountRes?.count || 0),
          open_issues_count: Number(openIssuesRes?.count || 0)
        };
      })
    );

    res.json({ projects: enrichedProjects });
  } catch (err) {
    next(err);
  }
});

// GET /api/projects/:id - Get project detail
router.get('/:id', requireProjectMember, async (req, res, next) => {
  try {
    const project = await db('projects').where({ id: req.projectId }).first();
    res.json({
      project: {
        ...project,
        role: req.projectMember.role
      }
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/projects/:id/members - Invite/add member by email (maintainers only)
router.post('/:id/members', requireProjectMember, requireProjectMaintainer, async (req, res, next) => {
  try {
    const parseResult = memberSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid payload',
          details: parseResult.error.flatten().fieldErrors
        }
      });
    }

    const { email, role } = parseResult.data;
    const normalizedEmail = email.toLowerCase().trim();
    let targetUser = await db('users').where({ email: normalizedEmail }).first();
    let isNewUserCreated = false;

    if (!targetUser) {
      // If user does not exist in BugTracker, auto-create a user account for them!
      const namePrefix = normalizedEmail.split('@')[0];
      const formattedName = namePrefix
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase()) || 'New User';

      const password_hash = await bcrypt.hash('password123', 10);

      const [userInsert] = await db('users').insert({
        name: formattedName,
        email: normalizedEmail,
        password_hash
      }).returning('*');

      const userId = typeof userInsert === 'object' ? userInsert.id : userInsert;
      targetUser = typeof userInsert === 'object'
        ? userInsert
        : await db('users').where({ id: userId }).first();

      isNewUserCreated = true;
    }

    // Check if already a member
    const existingMember = await db('project_members')
      .where({ project_id: req.projectId, user_id: targetUser.id })
      .first();

    if (existingMember) {
      // Update role if already a member
      await db('project_members')
        .where({ id: existingMember.id })
        .update({ role });
      
      return res.json({
        message: 'Member role updated successfully',
        member: {
          user_id: targetUser.id,
          name: targetUser.name,
          email: targetUser.email,
          role
        }
      });
    }

    await db('project_members').insert({
      project_id: req.projectId,
      user_id: targetUser.id,
      role
    });

    res.status(201).json({
      message: isNewUserCreated
        ? `New user account created for '${targetUser.name}' & added to project! (Default pass: password123)`
        : 'Member added to project',
      is_new_user: isNewUserCreated,
      member: {
        user_id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        role
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/projects/:id/members - List project members
router.get('/:id/members', requireProjectMember, async (req, res, next) => {
  try {
    const members = await db('project_members')
      .join('users', 'project_members.user_id', '=', 'users.id')
      .where('project_members.project_id', req.projectId)
      .select(
        'users.id as user_id',
        'users.name',
        'users.email',
        'project_members.role'
      );

    res.json({ members });
  } catch (err) {
    next(err);
  }
});

// GET /api/projects/:id/available-users - List all registered platform users with project membership status
router.get('/:id/available-users', requireProjectMember, async (req, res, next) => {
  try {
    const allUsers = await db('users')
      .select('id as user_id', 'name', 'email', 'created_at')
      .orderBy('name', 'asc');

    const currentMembers = await db('project_members')
      .where({ project_id: req.projectId });

    const memberRoleMap = new Map(currentMembers.map(m => [m.user_id, m.role]));

    const users = allUsers.map(u => ({
      user_id: u.user_id,
      name: u.name,
      email: u.email,
      is_member: memberRoleMap.has(u.user_id),
      role: memberRoleMap.get(u.user_id) || null
    }));

    res.json({ users });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
