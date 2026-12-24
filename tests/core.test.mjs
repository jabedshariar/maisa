import test from 'node:test';
import assert from 'node:assert/strict';
import {makeHash,checkPassword,createSession,verifySession} from '../lib/auth.mjs';
import {validateContent,safeUrl,visibilitySections,publicContent} from '../lib/schema.mjs';
import {renderMain} from '../lib/render.mjs';
const fake='unit-test-only-password';
test('password verifier and salt',()=>{const hash=makeHash(fake);assert.ok(checkPassword(fake,hash));assert.equal(checkPassword('wrong',hash),false);assert.notEqual(makeHash(fake),hash);});
test('signed session is scoped, expires and cannot be modified',()=>{let secret='test-secret-'.repeat(4),t=createSession('maisa.alam',secret,1000);assert.ok(verifySession(t,secret,'maisa.alam',2000));assert.equal(verifySession(t+'x',secret,'maisa.alam',2000),false);assert.equal(verifySession(t,secret,'other',2000),false);assert.equal(verifySession(t,secret,'maisa.alam',1000+28800001),false);});
test('empty data and all content sections render without fictional data',()=>{let d=validateContent({profile:{name:'Maisa Alam'}});assert.equal(d.profile.name,'Maisa Alam');assert.deepEqual(d.education,[]);let html=renderMain(d);assert.ok(html.includes('Maisa Alam'));assert.ok(html.includes('id="projects"'));assert.ok(!html.includes('EmailJS'));assert.ok(!html.includes('currently'));});
test('input sanitization, media and links',()=>{assert.equal(safeUrl('javascript:alert(1)'),'');assert.equal(safeUrl('data:text/html;base64,abc',{media:true}),'');assert.ok(safeUrl('data:image/webp;base64,YWJj',{media:true}));assert.throws(()=>validateContent({profile:{name:'Test',photo:'javascript:alert(1)'}},{strict:true}));let html=renderMain({profile:{name:'<script>alert(1)</script>'},projects:[{title:'<img src=x onerror=alert(1)>',url:'javascript:alert(1)'}]});assert.ok(!html.includes('<script>alert(1)</script>'));assert.ok(!html.includes('javascript:'));assert.ok(html.includes('&lt;img'));});

test('CV section defaults to visible and supports uploaded PDF or public URL',()=>{
 const empty=renderMain({profile:{name:'Maisa Alam'}});
 assert.ok(empty.includes('id="cv"'));assert.ok(empty.includes('href="#cv"'));assert.ok(empty.includes('CV has not been uploaded yet.'));
 const populated=renderMain({profile:{name:'Maisa Alam',cv:'data:application/pdf;base64,YWJj'}});
 assert.ok(populated.includes('download="Maisa-Alam-CV.pdf"'));assert.ok(populated.includes('data:application/pdf;base64,YWJj'));assert.ok(!populated.includes('CV has not been uploaded yet.'));
});

test('legacy content defaults to visible; section visibility round-trips through saved JSON',()=>{
 const old={profile:{name:'Maisa Alam'},publications:[{title:'Existing paper'}]};
 const data=validateContent(old,{strict:true});
 assert.ok(Object.values(data.visibility).every(Boolean));
 data.visibility.publications=false;
 const saved=validateContent(JSON.parse(JSON.stringify(data)),{strict:true});
 assert.equal(saved.visibility.publications,false);
 assert.equal(saved.publications[0].title,'Existing paper');
 const hidden=renderMain(saved);
 assert.ok(!hidden.includes('id="publications"'));
 assert.ok(!hidden.includes('href="#publications"'));
 assert.ok(!hidden.includes('Existing paper'));
 assert.ok(hidden.includes('id="research"'));
 assert.deepEqual(publicContent(saved).publications,[]);
 assert.equal(saved.publications.length,1);
 saved.visibility.publications=true;
 const shown=renderMain(saved);
 assert.ok(shown.includes('id="publications"'));
 assert.ok(shown.includes('href="#publications"'));
 assert.ok(shown.includes('Existing paper'));
});
test('hidden CV, project, and contact sections remove their public links while retaining original data',()=>{
 const input={profile:{name:'Maisa Alam',cv:'https://example.com/cv.pdf',email:'test@example.com'},projects:[{title:'Test project'}],visibility:{cv:false,projects:false,contact:false}};
 const saved=validateContent(input,{strict:true});
 const html=renderMain(saved);
 for(const key of ['cv','projects','contact']){
  assert.ok(!html.includes('id="'+key+'"'));
  assert.ok(!html.includes('href="#'+key+'"'));
 }
 assert.ok(!html.includes('https://example.com/cv.pdf'));
 assert.ok(!html.includes('test@example.com'));
 const pub=publicContent(saved);
 assert.equal(pub.profile.cv,'');assert.equal(pub.profile.email,'');assert.deepEqual(pub.projects,[]);
 assert.equal(saved.profile.cv,'https://example.com/cv.pdf');
 assert.equal(saved.profile.email,'test@example.com');
 assert.equal(saved.projects[0].title,'Test project');
});
test('all sections can be hidden without invalid links or exposing hidden profile fields',()=>{
 const data=validateContent({profile:{name:'Maisa Alam',bio:'Hidden biography',socials:[{label:'Social',url:'https://example.com/social'}]},visibility:Object.fromEntries(Object.keys(visibilitySections).map(key=>[key,false]))},{strict:true});
 const html=renderMain(data);
 assert.ok(!html.includes('class="hero"'));
 assert.ok(!html.includes('Hidden biography'));
 assert.ok(!html.includes('example.com/social'));
 assert.ok(!html.includes('class="menu-toggle"'));
 assert.ok(html.includes('Maisa Alam'));
 const ids=new Set([...html.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]));
 for(const [,anchor] of html.matchAll(/ href="#([^"]+)"/g))assert.ok(ids.has(anchor),anchor);
 assert.equal(data.profile.bio,'Hidden biography');
 assert.equal(publicContent(data).profile.bio,'');
});

test('all content fields optional, including the name and entry titles',()=>{
 const original = {
  profile:{name:'',socials:[{label:'' ,url:'https://example.org/social'},{label:'Coming soon'},{label:'',url:''}]},
  projects:[{description:'Description only'},{image:'data:image/png;base64,YWJj'},{}],
  education:[{organization:'University'}],
  publications:[{url:'https://example.org/paper'}],
  skills:[{category:'Engineering'}]
 };
 const clean=validateContent(original,{strict:true});
 assert.equal(clean.profile.name,'');
 assert.equal(clean.projects.length,3);
 assert.equal(clean.projects[0].title,'');
 assert.equal(clean.projects[0].description,'Description only');
 const restored=validateContent(JSON.parse(JSON.stringify(clean)),{strict:true});
 assert.deepEqual(restored,clean);
 assert.equal(restored.profile.socials.length,3);
 assert.equal(restored.education[0].organization,'University');
 const out=publicContent(restored);
 assert.equal(out.projects.length,2);
 assert.equal(out.profile.socials.length,2);
 const html=renderMain(restored);
 assert.ok(html.includes('Description only'));
 assert.ok(html.includes('data:image/png;base64,YWJj'));
 assert.ok(html.includes('University'));
 assert.ok(html.includes('example.org/paper'));
 assert.ok(html.includes('Coming soon'));
 assert.ok(html.includes('https://example.org/social'));
 assert.ok(html.includes('Welcome to my portfolio.'));
 assert.ok(!html.includes('<h3></h3>'));
 assert.ok(!html.includes('href=""'));
 assert.equal(clean.projects.length,3);
});
test('a completely empty content submission is valid without deleting empty rows',()=>{
 const clean=validateContent({profile:{},experience:[{}]},{strict:true});
 assert.equal(clean.profile.name,'');
 assert.equal(clean.experience.length,1);
 assert.deepEqual(publicContent(clean).experience,[]);
 assert.throws(()=>validateContent({profile:{email:'invalid'}},{strict:true}));
 assert.throws(()=>validateContent({projects:[{url:'javascript:alert(1)'}]},{strict:true}));
});
