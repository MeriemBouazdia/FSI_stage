import('../../../admin/backend/src/server.js').then(({start})=>start()).catch(err=>{console.error(err.message);process.exitCode=1});
