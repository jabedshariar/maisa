import {sections,visibilitySections,normalizeVisibility,profileFields,socialFields,validateContent,safeUrl} from '../schema.mjs';
import {esc} from '../render.mjs';
const root=document.querySelector('#admin'),DRAFT='maisa-draft-v1';
let content, revision, publishedRevision, tab='profile', publishConfigured=false, dirty=false, busy=false, message='';
function theme(){try{document.documentElement.dataset.theme=localStorage.getItem('maisa-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');}catch{}}
theme();
async function request(action,extra={}) {
 const r=await fetch('/api/admin',action?{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action,...extra})}:{cache:'no-store',credentials:'same-origin'});
 const d=await r.json();if(!r.ok)throw new Error(d.error||'Request failed.');return d;
}
function status(s,err=false){message=s;const el=document.querySelector('#notice');if(el){el.textContent=s;el.classList.toggle('error',err);}const login=document.querySelector('#login-status');if(login){login.textContent=s;login.classList.toggle('error',err);}}
function login(configured){
 root.innerHTML='<div class="login-shell"><div class="login-card"><a class="brand" href="/"><span class="brand-icon">MA</span> Maisa Alam</a><h1>Admin sign in</h1><p>Manage your portfolio content.</p>'+(configured===false?'<div class="notice">Admin is not configured yet. Follow the setup instructions in the GitHub repository.</div>':'')+'<form id="login"><div class="field"><label class="admin-label" for="username">Username</label><input id="username" name="username" autocomplete="username" required></div><div class="field"><label class="admin-label" for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required></div><button class="button primary" type="submit" '+(configured===false?'disabled':'')+'>Sign in</button><p id="login-status" class="status" role="status"></p></form><a class="text-link" href="/">Return to portfolio ↗</a></div></div>';
 document.querySelector('#login').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target),btn=e.target.querySelector('button');btn.disabled=true;status('Signing in…');try{await request('login',{username:f.get('username'),password:f.get('password')});f.delete('password');await start();}catch(err){status(err.message,true);}finally{btn.disabled=false;document.querySelector('#password')?.focus();}});
}
function storeDraft(){try{localStorage.setItem(DRAFT,JSON.stringify({content,revision,updatedAt:Date.now()}));}catch{status('Browser draft storage is full. Export a backup or remove some media.',true);}}
function markDirty(){dirty=true;storeDraft();const e=document.querySelector('.save-indicator');if(e)e.textContent='Unsaved draft';}
function readDraft(){try{return JSON.parse(localStorage.getItem(DRAFT));}catch{return null}}
function blank(fields){return Object.fromEntries(fields.map(([k])=>[k,'']));}
function fieldsHTML(values,fields,scope){
 return '<div class="field-grid">'+fields.map(([k,label,type])=>{
  const id=scope+'-'+k,value=values[k]||'',isMedia=['image','pdf'].includes(type),large=type==='textarea'||isMedia;
  const attrs='id="'+id+'" data-scope="'+scope+'" data-key="'+k+'"';
  let input;
  if(type==='textarea')input='<textarea '+attrs+'>'+esc(value)+'</textarea>';
  else if(isMedia){
    const valid=safeUrl(value,{media:type==='image',pdf:type==='pdf'});
    input='<input '+attrs+' type="url" placeholder="Paste a public URL" value="'+esc(value.startsWith('data:')?'':value)+'">'+(valid&&type==='image'?'<img class="upload-preview" src="'+esc(valid)+'" alt="Current image">':'')+(value.startsWith('data:')?'<p class="upload-caption">Uploaded '+(type==='pdf'?'PDF':'image')+' stored in draft.</p>':'')+'<input type="file" data-upload="'+id+'" accept="'+(type==='pdf'?'application/pdf':'image/png,image/jpeg,image/webp,image/gif')+'"><button class="mini" type="button" data-clear="'+id+'">Remove file / URL</button>';
  }else input='<input '+attrs+' type="'+(type==='url'?'url':k==='email'?'email':'text')+'" value="'+esc(value)+'" '+(k==='name'||k==='title'?'required':'')+'>';
  return '<div class="field '+(large?'wide':'')+'"><label class="admin-label" for="'+id+'">'+esc(label)+'</label>'+input+'</div>';
 }).join('')+'</div>';
}
function rowHTML(item,fields,scope,index,total){return '<div class="editor-row"><div class="row-head"><h3>'+esc(item.title||item.label||'New entry')+'</h3><div class="actions"><button class="mini" data-row="'+scope+'" data-act="up" '+(index===0?'disabled':'')+'>↑</button><button class="mini" data-row="'+scope+'" data-act="down" '+(index===total-1?'disabled':'')+'>↓</button><button class="mini" data-row="'+scope+'" data-act="duplicate">Duplicate</button><button class="mini danger" data-row="'+scope+'" data-act="delete">Delete</button></div></div>'+fieldsHTML(item,fields,scope)+'</div>';}
function tabContent(){
 if(tab==='visibility'){
  const visibility=normalizeVisibility(content.visibility);
  return '<section class="panel"><h2>Section visibility</h2><p class="status">Check the sections you want to show on your public portfolio. Uncheck to hide a section and its navigation link without deleting its content. You can still edit hidden sections and restore them at any time.</p><fieldset class="visibility-grid"><legend class="admin-label">Show on public website</legend>'+Object.entries(visibilitySections).map(([key,label])=>'<label class="visibility-option"><input type="checkbox" data-visibility="'+esc(key)+'" '+(visibility[key]?'checked':'')+'><span>'+esc(label)+'</span></label>').join('')+'</fieldset><p class="status">Use Preview to review your selection, then Publish to apply it to the live website.</p></section>';
 }
 if(tab==='profile')return '<section class="panel"><h2>Profile</h2>'+fieldsHTML(content.profile,profileFields.filter(([key])=>key!=='cv'),'profile')+'</section><section class="panel"><div class="panel-head"><h2>Social links</h2><button class="button secondary" data-add="socials">+ Add link</button></div>'+content.profile.socials.map((s,i)=>rowHTML(s,socialFields,'socials-'+i,i,content.profile.socials.length)).join('')+'</section>';
 if(tab==='cv'){
  const url=safeUrl(content.profile.cv,{pdf:true});
  return '<section class="panel"><h2>Curriculum Vitae (CV)</h2><p class="status">Upload a PDF up to 1.8 MB or paste a public PDF URL. Publish to update the CV section on your portfolio.</p>'+fieldsHTML(content.profile,profileFields.filter(([key])=>key==='cv'),'profile')+(url?'<a class="button secondary" href="'+esc(url)+'" download="Maisa-Alam-CV.pdf"'+(url.startsWith('data:')?'':' target="_blank" rel="noopener noreferrer"')+'>Download current CV ↓</a>':'<p class="empty-admin">No CV uploaded yet.</p>')+'</section>';
 }
 if(tab==='media'){
  let items=[['Profile photo',content.profile.photo,'profile','photo'],['CV / résumé',content.profile.cv,'profile','cv']];
  for(const key of Object.keys(sections))content[key].forEach((r,i)=>{if(r.image)items.push([r.title,r.image,key+'-'+i,'image']);});
  return '<section class="panel"><h2>Media library</h2><p class="status">Media is managed directly on the profile or entry that uses it. Remove a file here, or edit its entry to replace it.</p>'+items.filter(x=>x[1]).map(([label,url,scope,key])=>'<div class="editor-row"><h3>'+esc(label)+'</h3>'+(key==='cv'?'<p>PDF / CV</p>':'<img class="upload-preview" src="'+esc(safeUrl(url,{media:true}))+'" alt="">')+'<button class="mini danger" data-clear="'+scope+'-'+key+'">Remove</button></div>').join('')+'<p class="status">Images and PDFs count toward the 3 MB total content limit.</p></section>';
 }
 if(tab==='backup')return '<section class="panel"><h2>Backup & restore</h2><p class="status">Export a JSON copy of your draft or restore a backup file. Restoring is local until you publish.</p><div class="actions"><button class="button primary" id="export">Export backup</button><button class="button secondary" id="import">Import backup</button><input type="file" accept="application/json,.json" id="import-file" class="file-input"><button class="mini danger" id="reset">Discard draft & reload</button></div></section>';
 const spec=sections[tab],rows=content[tab];return '<section class="panel"><div class="panel-head"><h2>'+esc(spec.label)+'</h2><button class="button secondary" data-add="'+tab+'">+ Add '+esc(spec.singular.toLowerCase())+'</button></div>'+(rows.length?rows.map((x,i)=>rowHTML(x,spec.fields,tab+'-'+i,i,rows.length)).join(''):'<p class="empty-admin">No entries yet. Add your first '+esc(spec.singular.toLowerCase())+'.</p>')+'</section>';
}
const navs=[['profile','Profile & contact'],['visibility','Section visibility'],...Object.entries(sections).map(([k,v])=>[k,v.label]),['cv','CV / résumé'],['media','Media'],['backup','Backup & restore']];
function render(){root.innerHTML='<div class="admin-layout"><aside class="sidebar"><a class="brand" href="/"><span class="brand-icon">MA</span>Portfolio admin</a><nav aria-label="Admin sections">'+navs.map(([k,label])=>'<button type="button" data-tab="'+k+'" class="'+(tab===k?'selected':'')+'">'+esc(label)+(sections[k]?'<span>'+content[k].length+'</span>':'')+'</button>').join('')+'</nav><a class="site-link" href="/" target="_blank" rel="noopener">Open public portfolio ↗</a></aside><main class="workspace"><header class="admin-top"><div><h1>'+esc(navs.find(x=>x[0]===tab)[1])+'</h1><span class="save-indicator">'+(dirty?'Unsaved draft':'Up to date')+'</span></div><div class="actions"><button class="mini" id="toggle-theme">◐ Theme</button><button class="button secondary" id="preview">Preview</button><button class="button primary" id="publish" '+(!publishConfigured?'disabled title="GitHub token not configured"':'')+'>Publish</button><button class="mini" id="logout">Sign out</button></div></header><div id="notice" class="notice" role="status">'+esc(message||(!publishConfigured?'Publishing is not configured. You can edit, preview and export drafts until a server-side GitHub token is added.':''))+'</div><div id="editor">'+tabContent()+'</div><p class="admin-footer">Drafts stay in this browser until you publish. Published changes appear after the hosting build finishes.</p></main></div>';}
function target(scope){if(scope==='profile')return content.profile;const [key,i]=scope.split('-');return key==='socials'?content.profile.socials[Number(i)]:content[key]?.[Number(i)];}
function array(key){return key==='socials'?content.profile.socials:content[key];}
function updateByID(id,value){const parts=id.split('-'),key=parts.pop(),scope=parts.join('-');let obj=target(scope);if(obj){obj[key]=value;markDirty();}}
async function imageFile(file){
 if(file.size>12_000_000)throw new Error('Image must be smaller than 12 MB.');
 if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))throw new Error('Choose a JPEG, PNG, WebP or GIF image.');
 const bitmap=await createImageBitmap(file),ratio=Math.min(1,1400/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*ratio);canvas.height=Math.round(bitmap.height*ratio);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();return canvas.toDataURL('image/webp',.83);
}
function readDataURL(file){return new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});}
root.addEventListener('input',e=>{let t=e.target;if(t.dataset.scope&&t.dataset.key){target(t.dataset.scope)[t.dataset.key]=t.value;markDirty();}});
root.addEventListener('change',async e=>{
 const t=e.target;
 if(Object.hasOwn(visibilitySections,t.dataset.visibility||'')){
  content.visibility=normalizeVisibility(content.visibility);
  content.visibility[t.dataset.visibility]=t.checked;
  markDirty();
  return;
 }
 if(t.dataset.upload&&t.files?.length){try{const f=t.files[0];let val;if(t.accept==='application/pdf'){if(f.type!=='application/pdf'||f.size>1_800_000)throw new Error('Choose a PDF smaller than 1.8 MB.');val=await readDataURL(f);}else val=await imageFile(f);updateByID(t.dataset.upload,val);render();}catch(err){status(err.message,true);}}
 if(t.id==='import-file'&&t.files?.length){try{const d=JSON.parse(await t.files[0].text());content=validateContent(d.content||d,{strict:true});markDirty();render();status('Backup restored locally. Preview before publishing.');}catch(err){status(err.message,true);}}
});
root.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.tab){tab=b.dataset.tab;render();return;}
 if(b.dataset.add){const key=b.dataset.add;array(key).push(blank(key==='socials'?socialFields:sections[key].fields));markDirty();render();return;}
 if(b.dataset.row){const [key,n]=b.dataset.row.split('-'),i=Number(n),rows=array(key),act=b.dataset.act;if(act==='delete'){if(!confirm('Remove this entry from the draft?'))return;rows.splice(i,1);}else if(act==='duplicate')rows.splice(i+1,0,structuredClone(rows[i]));else{const j=act==='up'?i-1:i+1;if(j>=0&&j<rows.length)[rows[i],rows[j]]=[rows[j],rows[i]];}markDirty();render();return;}
 if(b.dataset.clear){updateByID(b.dataset.clear,'');render();return;}
 if(b.id==='toggle-theme'){const t=document.documentElement.dataset.theme==='dark'?'light':'dark';localStorage.setItem('maisa-theme',t);theme();}
 if(b.id==='preview'){storeDraft();window.open('/?preview=1','_blank','noopener');}
 if(b.id==='export'){const blob=new Blob([JSON.stringify(content,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='maisa-portfolio-backup.json';a.click();URL.revokeObjectURL(url);}
 if(b.id==='import')document.querySelector('#import-file').click();
 if(b.id==='reset'&&confirm('Discard local draft and reload published content?')){localStorage.removeItem(DRAFT);await start();}
 if(b.id==='logout'){try{await request('logout');login(true);}catch(err){status(err.message,true);}}
 if(b.id==='publish'&&!busy){if(!confirm('Publish all draft changes to the live portfolio?'))return;busy=true;b.disabled=true;status('Publishing…');try{for(const key of Object.keys(sections))if(content[key].some(r=>!r.title.trim()))throw new Error('Every entry needs a title. Fill or delete incomplete entries.');const clean=validateContent(content,{strict:true});const result=await request('publish',{content:clean,revision});content=clean;revision=publishedRevision=result.revision;dirty=false;localStorage.removeItem(DRAFT);message='Published successfully. Hosting will rebuild after the GitHub commit.';render();}catch(err){status(err.message,true);}finally{busy=false;b.disabled=!publishConfigured;}}
});
async function start(){try{const d=await request();if(!d.authenticated){login(d.configured);return;}publishConfigured=d.publishConfigured;content=d.content;revision=publishedRevision=d.revision;dirty=false;message='';const draft=readDraft();if(draft?.content){if(draft.revision===revision){content=draft.content;content.visibility=normalizeVisibility(content.visibility);dirty=true;message='Restored your local draft.';}else{message='A local draft exists for an older published revision. Export it from browser storage before overwriting; the current published version is loaded.';}}render();}catch(err){login();status(err.message,true);}}
start();
