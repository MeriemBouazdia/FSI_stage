const assert = require('node:assert/strict');
const http = require('node:http');
const { after, before, test } = require('node:test');
const express = require('express');

let upstream;
let studentServer;
let studentPort;
let forwardedRequest;
let originalAdminApiUrl;
let proxyPath;

function sendRequest({ port, path, method = 'GET', headers = {}, body }) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, path, method, headers },
      (res) => {
        let responseBody = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          responseBody += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(responseBody) }));
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

before(async () => {
  const upstreamApp = express();
  upstreamApp.use(express.json());
  upstreamApp.use((req, res) => {
    forwardedRequest = {
      method: req.method,
      url: req.originalUrl,
      authorization: req.headers.authorization,
      body: req.body,
    };
    return res.json({ received: true });
  });
  upstream = upstreamApp.listen(0, '127.0.0.1');
  await new Promise((resolve) => upstream.once('listening', resolve));

  originalAdminApiUrl = process.env.ADMIN_API_URL;
  process.env.ADMIN_API_URL = `http://127.0.0.1:${upstream.address().port}`;
  proxyPath = require.resolve('../middleware/adminApiProxy');
  delete require.cache[proxyPath];

  const studentApp = express();
  studentApp.use('/api/admin', require('../middleware/adminApiProxy'));
  studentServer = studentApp.listen(0, '127.0.0.1');
  await new Promise((resolve) => studentServer.once('listening', resolve));
  studentPort = studentServer.address().port;
});

after(async () => {
  await Promise.all([
    new Promise((resolve, reject) =>
      studentServer.close((error) => (error ? reject(error) : resolve()))
    ),
    new Promise((resolve, reject) => upstream.close((error) => (error ? reject(error) : resolve()))),
  ]);
  delete require.cache[proxyPath];
  if (originalAdminApiUrl === undefined) delete process.env.ADMIN_API_URL;
  else process.env.ADMIN_API_URL = originalAdminApiUrl;
});

test('Admin proxy forwards API path, query, bearer token, method, and body', async () => {
  const response = await sendRequest({
    port: studentPort,
    path: '/api/admin/auth/me?include=profile',
    method: 'POST',
    headers: {
      Authorization: 'Bearer shared-admin-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ check: true }),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(forwardedRequest, {
    method: 'POST',
    url: '/api/auth/me?include=profile',
    authorization: 'Bearer shared-admin-token',
    body: { check: true },
  });
});
