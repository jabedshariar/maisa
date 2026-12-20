import {createHmac,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
export function makeHash(password,salt=randomBytes(16).toString('hex')){
  return 'scrypt:'+salt+':'+scryptSync(password,salt,64).toString('hex');
}
function equal(a,b){const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);}
export function checkPassword(password,hash){
 if(typeof password!=='string'||password.length>512||typeof hash!=='string')return false;
 const [kind,salt,digest]=hash.split(':');
 if(kind!=='scrypt'||!/^[a-f0-9]{32}$/.test(salt||'')||!/^[a-f0-9]{128}$/.test(digest||''))return false;
 return equal(makeHash(password,salt),hash);
}
export function createSession(username,secret,now=Date.now()){
  const body=Buffer.from(JSON.stringify({sub:username,exp:now+8*3600*1000,nonce:randomBytes(16).toString('hex')})).toString('base64url');
  return body+'.'+createHmac('sha256',secret).update(body).digest('base64url');
}
export function verifySession(token,secret,username,now=Date.now()){
  if(!token||!secret||token.length>1000)return false;
  const parts=token.split('.');
  if(parts.length!==2||!equal(createHmac('sha256',secret).update(parts[0]).digest('base64url'),parts[1]))return false;
  try{const p=JSON.parse(Buffer.from(parts[0],'base64url').toString());return p.sub===username&&Number.isFinite(p.exp)&&p.exp>now;}catch{return false;}
}
export function cookieValue(header='',name='maisa_session'){return header.split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||'';}
