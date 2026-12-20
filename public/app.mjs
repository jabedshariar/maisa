import {renderMain} from './render.mjs';
const params = new URLSearchParams(location.search);
if(params.get('preview')==='1'){
  try{const draft=JSON.parse(localStorage.getItem('maisa-draft-v1'));if(draft?.content){document.querySelector('#app').innerHTML=renderMain(draft.content);const b=document.createElement('div');b.className='preview-banner';b.textContent='Private draft preview · Not published';document.body.prepend(b);document.title='Draft preview — Maisa Alam';}}
  catch{}
}
const theme=document.querySelector('.theme-toggle');
const preferred=()=>localStorage.getItem('maisa-theme') || (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
function setTheme(t){document.documentElement.dataset.theme=t;theme?.setAttribute('aria-label',t==='dark'?'Switch to light mode':'Switch to dark mode');}
setTheme(preferred());
theme?.addEventListener('click',()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';localStorage.setItem('maisa-theme',t);setTheme(t);});
const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.nav');
menu?.addEventListener('click',()=>menu.setAttribute('aria-expanded',String(nav.classList.toggle('open'))));
nav?.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduced&&'IntersectionObserver'in window){
 const observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target);}}),{threshold:.08});
 document.querySelectorAll('.reveal').forEach(e=>{e.classList.add('animate');observer.observe(e);});
}
