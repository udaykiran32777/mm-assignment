const bcrypt = require('bcryptjs');

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> } 
 */
exports.seed = async function(knex) {
  // Deletes ALL existing entries
  await knex('comments').del();
  await knex('issues').del();
  await knex('project_members').del();
  await knex('projects').del();
  await knex('users').del();

  const passwordHash = await bcrypt.hash('password123', 10);

  // Insert Users
  const [adminUser] = await knex('users').insert({
    name: 'Alex Morgan',
    email: 'alex@example.com',
    password_hash: passwordHash
  }).returning('id');

  const [devUser1] = await knex('users').insert({
    name: 'Sarah Connor',
    email: 'sarah@example.com',
    password_hash: passwordHash
  }).returning('id');

  const [devUser2] = await knex('users').insert({
    name: 'David Chen',
    email: 'david@example.com',
    password_hash: passwordHash
  }).returning('id');

  const adminId = typeof adminUser === 'object' ? adminUser.id : adminUser;
  const dev1Id = typeof devUser1 === 'object' ? devUser1.id : devUser1;
  const dev2Id = typeof devUser2 === 'object' ? devUser2.id : devUser2;

  // Insert Projects
  const [proj1] = await knex('projects').insert({
    name: 'Platform API Redesign',
    key: 'API',
    description: 'Next generation REST & GraphQL services platform'
  }).returning('id');

  const [proj2] = await knex('projects').insert({
    name: 'Customer Portal Web UI',
    key: 'WEB',
    description: 'Modern customer dashboard and billing portal'
  }).returning('id');

  const proj1Id = typeof proj1 === 'object' ? proj1.id : proj1;
  const proj2Id = typeof proj2 === 'object' ? proj2.id : proj2;

  // Project Members
  await knex('project_members').insert([
    { project_id: proj1Id, user_id: adminId, role: 'maintainer' },
    { project_id: proj1Id, user_id: dev1Id, role: 'member' },
    { project_id: proj1Id, user_id: dev2Id, role: 'member' },
    
    { project_id: proj2Id, user_id: dev1Id, role: 'maintainer' },
    { project_id: proj2Id, user_id: adminId, role: 'member' }
  ]);

  // Insert Issues for Project 1 (API)
  const [issue1] = await knex('issues').insert({
    project_id: proj1Id,
    title: 'JWT authentication token expiration missing refresh flow',
    description: 'Tokens expire after 1 hour but client has no seamless refresh token flow implemented.',
    status: 'open',
    priority: 'high',
    reporter_id: dev1Id,
    assignee_id: adminId
  }).returning('id');

  const [issue2] = await knex('issues').insert({
    project_id: proj1Id,
    title: 'Rate limiter returns 500 instead of 429 Too Many Requests',
    description: 'Under heavy load, redis rate limiting layer throws unhandled rejection.',
    status: 'in_progress',
    priority: 'critical',
    reporter_id: dev2Id,
    assignee_id: dev2Id
  }).returning('id');

  const [issue3] = await knex('issues').insert({
    project_id: proj1Id,
    title: 'Database connection pool connection leaks in batch import API',
    description: 'Connections are not released back to the Knex pool on timeout errors.',
    status: 'resolved',
    priority: 'high',
    reporter_id: adminId,
    assignee_id: dev1Id
  }).returning('id');

  const [issue4] = await knex('issues').insert({
    project_id: proj1Id,
    title: 'Add CORS whitelist configuration for staging domain',
    description: 'Staging web client is getting blocked by strict CORS settings.',
    status: 'closed',
    priority: 'low',
    reporter_id: dev1Id,
    assignee_id: adminId
  }).returning('id');

  const [issue5] = await knex('issues').insert({
    project_id: proj1Id,
    title: 'Optimize user lookup query execution plan',
    description: 'Add index on (email, created_at) to speed up auth lookups.',
    status: 'open',
    priority: 'medium',
    reporter_id: adminId,
    assignee_id: null
  }).returning('id');

  // Insert Issues for Project 2 (WEB)
  const [issue6] = await knex('issues').insert({
    project_id: proj2Id,
    title: 'Mobile navigation drawer closes unexpectedly on orientation change',
    description: 'State resets on screen resize causing hamburger menu to collapse.',
    status: 'open',
    priority: 'medium',
    reporter_id: adminId,
    assignee_id: dev1Id
  }).returning('id');

  const [issue7] = await knex('issues').insert({
    project_id: proj2Id,
    title: 'Dark mode theme color contrast failing WCAG AA standard',
    description: 'Secondary text muted color has insufficient contrast on dark backgrounds.',
    status: 'in_progress',
    priority: 'high',
    reporter_id: dev1Id,
    assignee_id: dev1Id
  }).returning('id');

  const issue1Id = typeof issue1 === 'object' ? issue1.id : issue1;
  const issue2Id = typeof issue2 === 'object' ? issue2.id : issue2;

  // Insert Comments
  await knex('comments').insert([
    {
      issue_id: issue1Id,
      author_id: adminId,
      body: 'I am taking a look at adding silent token refresh using HTTP-only cookies.'
    },
    {
      issue_id: issue1Id,
      author_id: dev1Id,
      body: 'Great! Let me know if you need help with the frontend integration.'
    },
    {
      issue_id: issue2Id,
      author_id: dev2Id,
      body: 'Reproduced in local staging. Root cause identified in express-rate-limit error handler.'
    }
  ]);

  console.log('Seed completed successfully!');
};
