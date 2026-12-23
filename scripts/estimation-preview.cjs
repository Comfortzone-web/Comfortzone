// Isolated local review server. Never loads .env or the app's real data directory.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const root=path.resolve(__dirname,'..');
for(const key of Object.keys(process.env))if(key.startsWith('SUPABASE')||key==='VERCEL')delete process.env[key];
const data=path.join(root,'tmp','estimation-preview');fs.mkdirSync(data,{recursive:true});
let source=fs.readFileSync(path.join(root,'server.js'),'utf8').replace('loadLocalEnv();','/* Isolated preview: no environment file */').replace('const PORTS = [5175, 5176, 5177, 8085];','const PORTS = [4186];').replace('const DATA = path.join(ROOT, "data");',`const DATA = ${JSON.stringify(data)};`);
const app=new Module(path.join(root,'server.js'),module);app.filename=path.join(root,'server.js');app.paths=Module._nodeModulePaths(root);app._compile(source,app.filename);
