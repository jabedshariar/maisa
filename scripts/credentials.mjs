import {randomBytes} from 'node:crypto';
import {makeHash} from '../lib/auth.mjs';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import {existsSync,writeFileSync} from 'node:fs';
const path=new URL('../.env.local',import.meta.url);
if(existsSync(path)){console.error('.env.local already exists; move it somewhere safe before rotating credentials.');process.exit(1);}
let secret=process.env.MAISA_SETUP_PASSWORD;
if(!secret){
 if(!stdin.isTTY){console.error('Run in a terminal, or set MAISA_SETUP_PASSWORD securely for this process only.');process.exit(1);}
 stdout.write('Admin password (hidden): ');
 stdin.setRawMode(true);stdin.resume();stdin.setEncoding('utf8');secret=await new Promise((resolve,reject)=>{let value='';const listener=chunk=>{for(const ch of chunk){if(ch==='\r'||ch==='\n'){stdin.off('data',listener);stdin.setRawMode(false);stdin.pause();stdout.write('\n');resolve(value);return;}if(ch==='\u0003'){stdin.setRawMode(false);process.exit(130);}if(ch==='\u007f')value=value.slice(0,-1);else value+=ch;}};stdin.on('data',listener);});
}
if(secret.length<8){console.error('Use at least 8 characters, ideally a longer unique password.');process.exit(1);}
writeFileSync(path,'ADMIN_USERNAME=maisa.alam\nADMIN_PASSWORD_HASH='+makeHash(secret)+'\nSESSION_SECRET='+randomBytes(32).toString('hex')+'\nGITHUB_TOKEN=\n',{mode:0o600});
console.log('Created ignored .env.local. Add its values in the deployment provider’s protected environment settings. Never commit the file.');
