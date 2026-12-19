// Local, synthetic browser QA server. Does not connect to PostgreSQL.
import './fixture.mjs';
import { app } from '../src/server.js';
const server=app.listen(5088,'127.0.0.1',()=>console.log('Fixture server http://127.0.0.1:5088'));
process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
