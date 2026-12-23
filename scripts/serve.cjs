'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const base=path.resolve(__dirname,'..');
const types={'index.html':'text/html; charset=utf-8','styles.css':'text/css; charset=utf-8','app.js':'text/javascript; charset=utf-8','scenarios.js':'text/javascript; charset=utf-8','browser-runtime.js':'text/javascript; charset=utf-8'};
function createServer(){return http.createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
  let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);res.end('Bad request');return;}
  const file=pathname==='/'?'index.html':pathname.slice(1);
  if(!Object.hasOwn(types,file)){res.writeHead(404);res.end('Not found');return;}
  fs.readFile(path.join(base,file),(err,body)=>{
    if(err){res.writeHead(500);res.end('Could not load file');return;}
    res.writeHead(200,{'Content-Type':types[file],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' https://js.puter.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.puter.com; connect-src 'self' https://*.puter.com wss://*.puter.com; frame-src https://puter.com https://*.puter.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",'Referrer-Policy':'no-referrer'});
    res.end(req.method==='HEAD'?undefined:body);
  });
});}
module.exports={createServer};
if(require.main===module){const port=Number(process.env.PORT)||4173;createServer().listen(port,'127.0.0.1',()=>console.log('Speaking Studio is ready at http://127.0.0.1:'+port));}
