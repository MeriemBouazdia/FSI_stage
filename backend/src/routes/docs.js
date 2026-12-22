import swaggerUi from 'swagger-ui-express';
// Chemins et méthodes lus dans les routeurs réels : rien n'est inventé.
const tags={auth:'Authentication',documents:'Documents','required-documents':'Documents',notifications:'Notifications',encadreur:'Encadreur',responsable:'Responsable',stats:'Reports',operations:'Reports',users:'Admin',academic:'Admin','official-student-lists':'Admin'};
export function mountDocs(app,mounts){
  const paths={};
  for(const [prefix,router] of mounts) for(const {route} of router.stack){
    if(!route) continue;
    const url=('/api/v1'+prefix+(route.path==='/'?'':route.path)).replace(/:(\w+)/g,'{$1}');
    const parameters=[...url.matchAll(/{(\w+)}/g)].map(m=>({name:m[1],in:'path',required:true,schema:{type:'string'}}));
    for(const method of Object.keys(route.methods).filter(m=>m!=='_all')) (paths[url]??={})[method]={
      tags:[tags[prefix.slice(1)]||'Internships'],summary:method.toUpperCase()+' '+url,parameters,
      security:/\/auth\/(login|register)$/.test(url)?[]:[{session:[]}],
      responses:{default:{description:'Voir le contrôleur ; erreurs au format {message}.'}}};
  }
  const spec={openapi:'3.0.3',info:{title:'FSI Stage API',version:'2.0.0'},components:{securitySchemes:{session:{type:'apiKey',in:'cookie',name:'fsi_session'}}},paths};
  app.get('/api-docs.json',(_req,res)=>res.json(spec));
  app.use('/api-docs',swaggerUi.serve,swaggerUi.setup(spec));
}
