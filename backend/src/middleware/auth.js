const jwt = require('jsonwebtoken');
const db = require('../db/knex');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-change-in-production';

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication token required'
      }
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await db('users').where({ id: decoded.userId }).first();

    if (!user) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'User no longer exists'
        }
      });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      created_at: user.created_at
    };
    next();
  } catch (err) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired token'
      }
    });
  }
};

const requireProjectMember = async (req, res, next) => {
  try {
    let projectId = req.params.id || req.params.projectId;

    if (!projectId && req.params.issueId) {
      const issue = await db('issues').where({ id: req.params.issueId }).first();
      if (!issue) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Issue not found'
          }
        });
      }
      projectId = issue.project_id;
      req.issue = issue;
    }

    if (!projectId) {
      return res.status(400).json({
        error: {
          code: 'BAD_REQUEST',
          message: 'Project ID is required'
        }
      });
    }

    const member = await db('project_members')
      .where({ project_id: projectId, user_id: req.user.id })
      .first();

    if (!member) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not a member of this project'
        }
      });
    }

    req.projectId = parseInt(projectId, 10);
    req.projectMember = member; // contains role: 'member' | 'maintainer'
    next();
  } catch (err) {
    next(err);
  }
};

const requireProjectMaintainer = (req, res, next) => {
  if (!req.projectMember || req.projectMember.role !== 'maintainer') {
    return res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'Only project maintainers can perform this action'
      }
    });
  }
  next();
};

module.exports = {
  JWT_SECRET,
  authenticateToken,
  requireProjectMember,
  requireProjectMaintainer
};
