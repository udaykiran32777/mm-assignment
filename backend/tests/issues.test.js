const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db/knex');

describe('Projects, Issues, and Comments API', () => {
  let tokenMaintainer, tokenMember, maintainerId, memberId, projectId;

  beforeAll(async () => {
    await db.migrate.latest();
  });

  beforeEach(async () => {
    await db('comments').del();
    await db('issues').del();
    await db('project_members').del();
    await db('projects').del();
    await db('users').del();

    // Create Maintainer User
    const resM = await request(app).post('/api/auth/signup').send({
      name: 'Maintainer User',
      email: 'maintainer@example.com',
      password: 'password123'
    });
    tokenMaintainer = resM.body.access_token;
    maintainerId = resM.body.user.id;

    // Create Member User
    const resDev = await request(app).post('/api/auth/signup').send({
      name: 'Developer User',
      email: 'dev@example.com',
      password: 'password123'
    });
    tokenMember = resDev.body.access_token;
    memberId = resDev.body.user.id;

    // Create Project as Maintainer
    const resProj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenMaintainer}`)
      .send({
        name: 'Backend API',
        key: 'API',
        description: 'Main API service'
      });
    projectId = resProj.body.project.id;

    // Add Developer User as Member
    await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${tokenMaintainer}`)
      .send({
        email: 'dev@example.com',
        role: 'member'
      });
  });

  afterAll(async () => {
    await db.destroy();
  });

  test('POST /api/projects/:id/issues - Member can create issue in project', async () => {
    const res = await request(app)
      .post(`/api/projects/${projectId}/issues`)
      .set('Authorization', `Bearer ${tokenMember}`)
      .send({
        title: 'Authentication header bug',
        description: 'Bearer token not parsed correctly',
        priority: 'high'
      });

    expect(res.status).toBe(201);
    expect(res.body.issue.title).toBe('Authentication header bug');
    expect(res.body.issue.reporter.email).toBe('dev@example.com');
  });

  test('GET /api/projects/:id/issues - Filter & search issues', async () => {
    // Clear any issues before this specific test
    await db('issues').del();

    // Create two issues
    await request(app)
      .post(`/api/projects/${projectId}/issues`)
      .set('Authorization', `Bearer ${tokenMember}`)
      .send({ title: 'Search Query Bug', priority: 'high', status: 'open' });

    await request(app)
      .post(`/api/projects/${projectId}/issues`)
      .set('Authorization', `Bearer ${tokenMember}`)
      .send({ title: 'UI Styling issue', priority: 'low', status: 'closed' });

    // Filter by status=open
    const resOpen = await request(app)
      .get(`/api/projects/${projectId}/issues?status=open`)
      .set('Authorization', `Bearer ${tokenMember}`);

    expect(resOpen.status).toBe(200);
    expect(resOpen.body.issues.length).toBe(1);
    expect(resOpen.body.issues[0].title).toBe('Search Query Bug');

    // Search query
    const resSearch = await request(app)
      .get(`/api/projects/${projectId}/issues?q=Styling`)
      .set('Authorization', `Bearer ${tokenMember}`);

    expect(resSearch.status).toBe(200);
    expect(resSearch.body.issues.length).toBe(1);
    expect(resSearch.body.issues[0].title).toBe('UI Styling issue');
  });

  test('PATCH /api/issues/:issueId - Maintainer can change assignee and status', async () => {
    // Create issue
    const createRes = await request(app)
      .post(`/api/projects/${projectId}/issues`)
      .set('Authorization', `Bearer ${tokenMember}`)
      .send({ title: 'Task to assign', priority: 'medium' });

    const newIssueId = createRes.body.issue.id;

    // Maintainer updates status and assigns to member
    const patchRes = await request(app)
      .patch(`/api/issues/${newIssueId}`)
      .set('Authorization', `Bearer ${tokenMaintainer}`)
      .send({
        status: 'in_progress',
        assignee_id: memberId
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.issue.status).toBe('in_progress');
    expect(patchRes.body.issue.assignee.id).toBe(memberId);
  });

  test('POST /api/issues/:issueId/comments & GET comments', async () => {
    const createRes = await request(app)
      .post(`/api/projects/${projectId}/issues`)
      .set('Authorization', `Bearer ${tokenMember}`)
      .send({ title: 'Comment test issue', priority: 'low' });

    const targetIssueId = createRes.body.issue.id;

    // Add comment
    const commentRes = await request(app)
      .post(`/api/issues/${targetIssueId}/comments`)
      .set('Authorization', `Bearer ${tokenMaintainer}`)
      .send({ body: 'Working on a fix for this now.' });

    expect(commentRes.status).toBe(201);
    expect(commentRes.body.comment.body).toBe('Working on a fix for this now.');

    // Fetch comments
    const listRes = await request(app)
      .get(`/api/issues/${targetIssueId}/comments`)
      .set('Authorization', `Bearer ${tokenMember}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.comments.length).toBe(1);
    expect(listRes.body.comments[0].author.email).toBe('maintainer@example.com');
  });

  test('GET /api/projects/:id/available-users - returns all platform users with membership status', async () => {
    const res = await request(app)
      .get(`/api/projects/${projectId}/available-users`)
      .set('Authorization', `Bearer ${tokenMaintainer}`);

    expect(res.status).toBe(200);
    expect(res.body.users.length).toBe(2);
    const devUser = res.body.users.find(u => u.email === 'dev@example.com');
    expect(devUser.is_member).toBe(true);
    expect(devUser.role).toBe('member');
  });

  test('POST /api/projects/:id/members - auto-creates user account if user does not exist in platform', async () => {
    const res = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${tokenMaintainer}`)
      .send({
        email: 'brandnew.user@example.com',
        role: 'member'
      });

    expect(res.status).toBe(201);
    expect(res.body.is_new_user).toBe(true);
    expect(res.body.member.email).toBe('brandnew.user@example.com');
    expect(res.body.member.name).toBe('Brandnew User');
  });
});
