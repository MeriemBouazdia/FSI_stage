const http = require('http');
const https = require('https');

const adminApiUrl = new URL(process.env.ADMIN_API_URL || 'http://localhost:5000');
const transport = adminApiUrl.protocol === 'https:' ? https : http;

module.exports = function adminApiProxy(req, res) {
  const suffix = req.originalUrl.replace(/^\/api\/admin(?=\/|$)/, '') || '/';
  const headers = { ...req.headers, host: adminApiUrl.host };
  delete headers.connection;

  const upstream = transport.request(
    {
      protocol: adminApiUrl.protocol,
      hostname: adminApiUrl.hostname,
      port: adminApiUrl.port || undefined,
      method: req.method,
      path: `/api${suffix}`,
      headers,
    },
    (upstreamResponse) => {
      res.statusCode = upstreamResponse.statusCode || 502;
      for (const [name, value] of Object.entries(upstreamResponse.headers)) {
        if (value !== undefined) res.setHeader(name, value);
      }
      upstreamResponse.pipe(res);
    }
  );

  upstream.setTimeout(10000,()=>upstream.destroy(new Error('Upstream timeout')));
  upstream.on('error', (error) => {
    console.error('Admin API proxy error:', error);
    if (!res.headersSent) {
      res.status(502).json({ message: 'Le service central est momentanément indisponible.' });
    } else {
      res.destroy(error);
    }
  });

  req.pipe(upstream);
};
