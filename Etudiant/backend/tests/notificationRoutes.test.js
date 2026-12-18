const assert = require('node:assert/strict');
const http = require('node:http');
const { after, before, test } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-for-notification-routes';

const dbPath = require.resolve('../config/db');
const databaseCalls = [];
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    pool: {
      async query(sql, params) {
        databaseCalls.push({ sql, params });
        if (sql.includes('SELECT notification_id')) {
          return {
            rows: [{ id: 8, title: 'Document traité', message: 'Consultez votre dossier.' }],
          };
        }
        if (sql.includes('RETURNING notification_id')) {
          return {
            rowCount: params[0] === 8 && params[1] === 42 ? 1 : 0,
            rows: params[0] === 8 && params[1] === 42 ? [{ notification_id: 8 }] : [],
          };
        }
        return { rowCount: 1, rows: [] };
      },
    },
  },
};

const app = express();
app.use('/api/notifications', require('../routes/notificationRoutes'));
let server;
let port;

function studentToken(userId = 42, role = 'etudiant') {
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

function request(path, { method = 'GET', token } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        path,
        method,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, body: body ? JSON.parse(body) : null }));
      }
    );
    req.on('error', reject);
    req.end();
  });
}

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  port = server.address().port;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  delete require.cache[dbPath];
});

test('notification reads use only the authenticated student id', async () => {
  databaseCalls.length = 0;
  const response = await request('/api/notifications', { token: studentToken() });

  assert.equal(response.status, 200);
  assert.equal(response.body[0].id, 8);
  assert.deepEqual(databaseCalls[0].params, [42]);
});

test('non-student roles cannot access student notifications', async () => {
  databaseCalls.length = 0;
  const response = await request('/api/notifications', {
    token: studentToken(42, 'admin'),
  });

  assert.equal(response.status, 403);
  assert.equal(databaseCalls.length, 0);
});

test('a student can only mark their own notification as read', async () => {
  databaseCalls.length = 0;
  const response = await request('/api/notifications/8/read', {
    method: 'PATCH',
    token: studentToken(),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(databaseCalls[0].params, [8, 42]);
  assert.match(databaseCalls[0].sql, /notification_id=\$1 AND user_id=\$2/);
});
