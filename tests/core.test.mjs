import test from 'node:test';
import assert from 'node:assert/strict';
import {makeHash,checkPassword,createSession,verifySession} from '../lib/auth.mjs';
import {validateContent,safeUrl} from '../lib/schema.mjs';
import {renderMain} from '../lib/render.mjs';
const fake='unit-test-only-password';
test('password verifier and salt',()=>{const hash=makeHash(fake);assert.ok(checkPassword(fake,hash));assert.equal(checkPassword('wrong',hash),false);assert.notEqual(makeHash(fake),hash);});
test('signed session is scoped, expires and cannot be modified',()=>{let secret='test-secret-'.repeat(4),t=createSession('maisa.alam',secret,1000);assert.ok(verifySession(t,secret,'maisa.alam',2000));assert.equal(verifySession(t+'x',secret,'maisa.alam',2000),false);assert.equal(verifySession(t,secret,'other',2000),false);assert.equal(verifySession(t,secret,'maisa.alam',1000+28800001),false);});
test('empty data and all content sections render without fictional data',()=>{let d=validateContent({profile:{name:'Maisa Alam'}});assert.equal(d.profile.name,'Maisa Alam');assert.deepEqual(d.education,[]);let html=renderMain(d);assert.ok(html.includes('Maisa Alam'));assert.ok(html.includes('id="projects"'));assert.ok(!html.includes('EmailJS'));assert.ok(!html.includes('currently'));});
test('input sanitization, media and links',()=>{assert.equal(safeUrl('javascript:alert(1)'),'');assert.equal(safeUrl('data:text/html;base64,abc',{media:true}),'');assert.ok(safeUrl('data:image/webp;base64,YWJj',{media:true}));assert.throws(()=>validateContent({profile:{name:'Test',photo:'javascript:alert(1)'}},{strict:true}));let html=renderMain({profile:{name:'<script>alert(1)</script>'},projects:[{title:'<img src=x onerror=alert(1)>',url:'javascript:alert(1)'}]});assert.ok(!html.includes('<script>alert(1)</script>'));assert.ok(!html.includes('javascript:'));assert.ok(html.includes('&lt;img'));});

test('CV section is always visible and supports uploaded PDF or public URL',()=>{
 const empty=renderMain({profile:{name:'Maisa Alam'}});
 assert.ok(empty.includes('id="cv"'));assert.ok(empty.includes('href="#cv"'));assert.ok(empty.includes('CV has not been uploaded yet.'));
 const populated=renderMain({profile:{name:'Maisa Alam',cv:'data:application/pdf;base64,YWJj'}});
 assert.ok(populated.includes('download="Maisa-Alam-CV.pdf"'));assert.ok(populated.includes('data:application/pdf;base64,YWJj'));assert.ok(!populated.includes('CV has not been uploaded yet.'));
});
