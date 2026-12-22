import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app } from './app.js';
export { app };
export function start(){const port=Number(process.env.PORT||5000);return app.listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`FSI Stage: http://localhost:${port}`));}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) start();
