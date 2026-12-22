'use strict';
const { test, describe } = require('node:test');
const { project, bash, blocked, allowed } = require('./helpers');

describe('pushes', () => {
  const dir = project({ git: { forbiddenRemotes: ['heroku'] } });
  for (const c of ['git push origin main', 'git push origin HEAD:main', 'git push -f origin +staging', 'git push origin feature/x:refs/heads/develop',
    'git push --all origin', 'git push origin --delete staging', 'git push heroku feature/x', 'bash -c "git push origin main"', 'npm test; git push origin main 2>&1 | tail -3']) {
    test(`blocks ${c}`, () => blocked(bash(dir, c)));
  }
  for (const c of ['git push', 'git push -u origin feature/x', 'git push origin HEAD', 'git push origin v1.0.0', 'git push --dry-run origin main', 'ALLOW_PROTECTED_PUSH=1 git push origin main', 'echo git push origin main']) {
    test(`allows ${c}`, () => allowed(bash(dir, c)));
  }
});

describe('databases', () => {
  const dir = project();
  for (const c of ['RAILS_ENV=test bundle exec rake db:reset', 'bin/rails db:seed', 'npx prisma migrate reset --force', 'python manage.py flush', 'php artisan migrate:fresh',
    'psql "$DATABASE_URL" -c "TRUNCATE users"', 'psql -c "delete from users"', 'echo "DROP TABLE users" | psql', "psql <<'SQL'\nDROP TABLE users;\nSQL", 'rails runner "User.delete_all"', 'docker compose exec db dropdb app']) {
    test(`blocks ${c.split('\n')[0]}`, () => blocked(bash(dir, c), /destructiveDatabase/));
  }
  for (const c of ['grep -rn delete_all app', 'psql -c "select * from users"', 'psql -c "delete from users where id = 3"', 'bin/rails db:migrate', 'git log --grep "db:reset"', 'ALLOW_DB_DESTRUCTIVE=1 bin/rails db:reset', 'npm run lint']) {
    test(`allows ${c}`, () => allowed(bash(dir, c)));
  }
});
