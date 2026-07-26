const express = require('express');
const { z } = require('zod');
const db = require('../db/knex');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

const commentSchema = z.object({
  body: z.string().min(1, 'Comment body cannot be empty')
});

router.use(authenticateToken);

// Helper to verify issue access
async function checkIssueAccess(issueId, userId) {
  const issue = await db('issues').where({ id: issueId }).first();
  if (!issue) return { status: 404, message: 'Issue not found' };

  const member = await db('project_members')
    .where({ project_id: issue.project_id, user_id: userId })
    .first();

  if (!member) return { status: 403, message: 'Not a project member' };

  return { issue, member };
}

// GET /api/issues/:issueId/comments
router.get('/issues/:issueId/comments', async (req, res, next) => {
  try {
    const { issueId } = req.params;
    const access = await checkIssueAccess(issueId, req.user.id);
    if (access.status) {
      return res.status(access.status).json({
        error: {
          code: access.status === 404 ? 'NOT_FOUND' : 'FORBIDDEN',
          message: access.message
        }
      });
    }

    const comments = await db('comments')
      .where('comments.issue_id', issueId)
      .join('users as author', 'comments.author_id', '=', 'author.id')
      .select(
        'comments.id',
        'comments.issue_id',
        'comments.body',
        'comments.created_at',
        'author.id as author_id',
        'author.name as author_name',
        'author.email as author_email'
      )
      .orderBy('comments.created_at', 'asc');

    const formattedComments = comments.map(c => ({
      id: c.id,
      issue_id: c.issue_id,
      body: c.body,
      created_at: c.created_at,
      author: {
        id: c.author_id,
        name: c.author_name,
        email: c.author_email
      }
    }));

    res.json({ comments: formattedComments });
  } catch (err) {
    next(err);
  }
});

// POST /api/issues/:issueId/comments
router.post('/issues/:issueId/comments', async (req, res, next) => {
  try {
    const { issueId } = req.params;
    const access = await checkIssueAccess(issueId, req.user.id);
    if (access.status) {
      return res.status(access.status).json({
        error: {
          code: access.status === 404 ? 'NOT_FOUND' : 'FORBIDDEN',
          message: access.message
        }
      });
    }

    const parseResult = commentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid comment payload',
          details: parseResult.error.flatten().fieldErrors
        }
      });
    }

    const { body } = parseResult.data;

    const [commentInsert] = await db('comments').insert({
      issue_id: issueId,
      author_id: req.user.id,
      body: body.trim()
    }).returning('id');

    const commentId = typeof commentInsert === 'object' ? commentInsert.id : commentInsert;

    const comment = await db('comments')
      .where('comments.id', commentId)
      .join('users as author', 'comments.author_id', '=', 'author.id')
      .select(
        'comments.id',
        'comments.issue_id',
        'comments.body',
        'comments.created_at',
        'author.id as author_id',
        'author.name as author_name',
        'author.email as author_email'
      ).first();

    res.status(201).json({
      comment: {
        id: comment.id,
        issue_id: comment.issue_id,
        body: comment.body,
        created_at: comment.created_at,
        author: {
          id: comment.author_id,
          name: comment.author_name,
          email: comment.author_email
        }
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
