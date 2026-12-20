import {createSession,verifySession,checkPassword,cookieValue} from '../lib/auth.mjs';
import {validateContent} from '../lib/schema.mjs';
import {readFile} from 'node:fs/promises';
const REPO='jabedshariar/maisa', BRANCH='main', PATH='data/content.json';
const apiUrl='https://api.github.com/repos/'+REPO+'/contents/'+PATH;
const attempts=new Map();
function response(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data));}
function cookie(req,res,value,age){const secure=process.env.NODE_ENV==='production'||req.headers['x-forwarded-proto']==='https';res.setHeader('Set-Cookie','maisa_session='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(secure?'; Secure':''));}
function sameOrigin(req){const origin=req.headers.origin;if(!origin)return false;try{return new URL(origin).host===req.headers.host;}catch{return false;}}
function setup(){return {username:process.env.ADMIN_USERNAME||'maisa.alam',hash:process.env.ADMIN_PASSWORD_HASH,secret:process.env.SESSION_SECRET,token:process.env.GITHUB_TOKEN};}
function ghHeaders(token){return {'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'MaisaPortfolioAdmin'};}
async function githubRead(token){
 const r=await fetch(apiUrl+'?ref='+BRANCH,{headers:ghHeaders(token)});
 if(!r.ok)throw new Error('GitHub could not read the portfolio. Check token repository permissions.');
 const item=await r.json();
 let content;
 if(item.content&&item.encoding==='base64')content=Buffer.from(item.content,'base64').toString();
 else{const blob=await fetch(item.git_url,{headers:ghHeaders(token)});if(!blob.ok)throw new Error('Unable to read portfolio content.');const ob=await blob.json();content=Buffer.from(ob.content,'base64').toString();}
 return {content:validateContent(JSON.parse(content)),revision:item.sha};
}
async function localContent(){const content=validateContent(JSON.parse(await readFile(new URL('../data/content.json',import.meta.url),'utf8')));return {content,revision:null};}
async function body(req){
 if(req.body&&typeof req.body==='object')return req.body;
 if(typeof req.body==='string')return JSON.parse(req.body);
 let s=[];let n=0;for await(const chunk of req){const b=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);n+=b.length;if(n>3_300_000)throw new Error('Request exceeds maximum size.');s.push(b);}
 return JSON.parse(Buffer.concat(s).toString()||'{}');
}
function blocked(req){
 const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'local').split(',')[0].trim();
 const now=Date.now();for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);
 const a=attempts.get(ip)||{count:0,until:now+15*60*1000};
 if(a.count>=10)return {blocked:true,clear:()=>{}};
 a.count++;attempts.set(ip,a);return {blocked:false,clear:()=>attempts.delete(ip)};
}
export default async function handler(req,res){
 try{
  const c=setup(),configured=Boolean(c.hash&&c.secret&&c.secret.length>=32);
  const loggedIn=configured&&verifySession(cookieValue(req.headers.cookie),c.secret,c.username);
  if(req.method==='GET'){
    if(!loggedIn)return response(res,200,{authenticated:false,configured,publishConfigured:!!c.token});
    const data=c.token?await githubRead(c.token):await localContent();
    return response(res,200,{authenticated:true,configured,publishConfigured:!!c.token,...data});
  }
  if(req.method!=='POST')return response(res,405,{error:'Method not allowed.'});
  if(!sameOrigin(req)||!String(req.headers['content-type']||'').startsWith('application/json'))return response(res,403,{error:'Request rejected.'});
  const b=await body(req);
  if(b.action==='login'){
    if(!configured)return response(res,503,{error:'Admin credentials are not configured. Follow the repository setup guide.'});
    const limiter=blocked(req);if(limiter.blocked)return response(res,429,{error:'Too many attempts. Try again in 15 minutes.'});
    const pass=checkPassword(b.password,c.hash);
    if(!pass||b.username!==c.username)return response(res,401,{error:'Incorrect username or password.'});
    limiter.clear();cookie(req,res,createSession(c.username,c.secret),28800);return response(res,200,{ok:true});
  }
  if(b.action==='logout'){cookie(req,res,'',0);return response(res,200,{ok:true});}
  if(!loggedIn)return response(res,401,{error:'Please sign in again.'});
  if(b.action!=='publish')return response(res,400,{error:'Unknown action.'});
  if(!c.token)return response(res,503,{error:'GitHub publishing is not configured. Add GITHUB_TOKEN to the server environment.'});
  const content=validateContent(b.content,{strict:true});
  const current=await githubRead(c.token);
  if(!b.revision||b.revision!==current.revision)return response(res,409,{error:'Published content changed. Export your draft, reload, and merge your changes before publishing.'});
  const r=await fetch(apiUrl,{method:'PUT',headers:{...ghHeaders(c.token),'Content-Type':'application/json'},body:JSON.stringify({message:'Update Maisa Alam portfolio content',content:Buffer.from(JSON.stringify(content,null,2)+'\n').toString('base64'),sha:current.revision,branch:BRANCH})});
  if(r.status===409||r.status===422)return response(res,409,{error:'Content changed or GitHub rejected the commit. Reload before trying again.'});
  if(!r.ok)return response(res,502,{error:'GitHub publish failed. Check token permissions and repository branch rules.'});
  const result=await r.json();
  return response(res,200,{ok:true,revision:result.content.sha,commit:result.commit.sha});
 }catch(error){return response(res,400,{error:error.message||'Request failed.'});}
}
