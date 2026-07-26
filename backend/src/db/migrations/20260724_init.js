/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema
    .createTable('users', (table) => {
      table.increments('id').primary();
      table.string('name').notNullable();
      table.string('email').notNullable().unique();
      table.string('password_hash').notNullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    .createTable('projects', (table) => {
      table.increments('id').primary();
      table.string('name').notNullable();
      table.string('key').notNullable().unique();
      table.text('description').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    .createTable('project_members', (table) => {
      table.increments('id').primary();
      table.integer('project_id').unsigned().notNullable()
        .references('id').inTable('projects').onDelete('CASCADE');
      table.integer('user_id').unsigned().notNullable()
        .references('id').inTable('users').onDelete('CASCADE');
      table.string('role').notNullable().defaultTo('member'); // 'member' | 'maintainer'
      table.unique(['project_id', 'user_id']);
    })
    .createTable('issues', (table) => {
      table.increments('id').primary();
      table.integer('project_id').unsigned().notNullable()
        .references('id').inTable('projects').onDelete('CASCADE');
      table.string('title').notNullable();
      table.text('description').nullable();
      table.string('status').notNullable().defaultTo('open'); // 'open' | 'in_progress' | 'resolved' | 'closed'
      table.string('priority').notNullable().defaultTo('medium'); // 'low' | 'medium' | 'high' | 'critical'
      table.integer('reporter_id').unsigned().notNullable()
        .references('id').inTable('users').onDelete('CASCADE');
      table.integer('assignee_id').unsigned().nullable()
        .references('id').inTable('users').onDelete('SET NULL');
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    })
    .createTable('comments', (table) => {
      table.increments('id').primary();
      table.integer('issue_id').unsigned().notNullable()
        .references('id').inTable('issues').onDelete('CASCADE');
      table.integer('author_id').unsigned().notNullable()
        .references('id').inTable('users').onDelete('CASCADE');
      table.text('body').notNullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
    });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists('comments')
    .dropTableIfExists('issues')
    .dropTableIfExists('project_members')
    .dropTableIfExists('projects')
    .dropTableIfExists('users');
};
