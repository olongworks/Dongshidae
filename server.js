import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const files={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript'],'/events.js':['events.js','text/javascript'],'/journal.js':['journal.js','text/javascript'],'/learning.js':['learning.js','text/javascript'],'/game.js':['game.js','text/javascript'],'/style.css':['style.css','text/css'],'/land.json':['land.json','application/json']};
createServer(async(req,res)=>{
 const file=files[req.url?.split('?')[0]];
 if(!file){res.writeHead(404).end();return}
 try{const bytes=await readFile(new URL(file[0],import.meta.url));res.writeHead(200,{'Content-Type':file[1],'Cache-Control':'no-cache'}).end(bytes)}
 catch{res.writeHead(500).end()}
}).listen(Number(process.env.PORT || 4176),process.env.HOST || '127.0.0.1',()=>console.log('Dongshidae server ready'));
