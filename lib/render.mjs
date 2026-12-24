import { sections, publicContent, safeUrl } from './schema.mjs';
export const esc = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text = value => esc(value).replace(/\n/g,'<br>');
const href = (v, opts)=>esc(safeUrl(v,opts));
const tags = v=>v ? '<ul class="tags">'+v.split(',').map(t=>t.trim()).filter(Boolean).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>' : '';
const initial = name=>name.split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()||'').join('');
const image = (url,alt,cls='')=>url?'<img class="'+cls+'" src="'+href(url,{media:true})+'" alt="'+esc(alt)+'" loading="lazy" decoding="async">':'';
const link = (v,label)=>v?'<a class="text-link" href="'+href(v)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' <span aria-hidden="true">↗</span></a>':'';
function card(item,key,index){
  const isTimeline=['education','experience'].includes(key);
  return '<article class="item-card '+(isTimeline?'timeline-card':'')+'">'+
   (item.image?image(item.image,item.title||item.organization||item.category||sections[key].singular,'card-image'):'')+
   '<div class="card-body">'+(item.date?'<span class="date">'+esc(item.date)+'</span>':'')+
   (item.title?'<h3>'+esc(item.title)+'</h3>':'')+(item.organization?'<p class="organization">'+esc(item.organization)+'</p>':'')+
   (item.category?'<p class="organization">'+esc(item.category)+'</p>':'')+
   (item.description?'<p class="description">'+text(item.description)+'</p>':'')+
   (item.level?'<span class="skill-level">'+esc(item.level)+'</span>':'')+tags(item.tags)+
   (item.url||item.repository?'<div class="card-links">'+link(item.url,key==='publications'?'Read publication':key==='achievements'?'View credential':'View details')+link(item.repository,'Source code')+'</div>':'')+'</div></article>';
}
const descriptions={education:'Academic background and qualifications.',skills:'Technical and professional capabilities.',research:'Research interests and investigations.',publications:'Papers, proceedings and academic work.',projects:'Selected work and personal projects.',experience:'Professional roles and practical experience.',achievements:'Certifications, recognition and milestones.'};
export function renderMain(raw){
  const d=publicContent(raw),p=d.profile,v=d.visibility;
  const name=p.name||'Portfolio';
  const social=p.socials.map(s=>s.url?'<a class="social" href="'+href(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label||new URL(s.url).hostname)+' <span aria-hidden="true">↗</span></a>':'<span class="social">'+esc(s.label)+'</span>').join('');
  const cvUrl=href(p.cv,{pdf:true});
  const downloadAttributes=' href="'+cvUrl+'" download="Maisa-Alam-CV.pdf"'+(p.cv.startsWith('data:')?'':' target="_blank" rel="noopener noreferrer"');
  const visibleSections=Object.entries(sections).filter(([key])=>v[key]);
  const nav=visibleSections.map(([k,s])=>'<a href="#'+k+'">'+esc(s.label)+'</a>').join('')+(v.cv?'<a href="#cv">CV</a>':'')+(v.contact?'<a href="#contact">Contact</a>':'');
  const sectionsHtml=visibleSections.map(([k,s])=>'<section id="'+k+'" class="content-section reveal"><div class="section-heading"><h2>'+esc(s.label)+'</h2><p>'+descriptions[k]+'</p></div>'+
    (d[k].length ? '<div class="cards '+(['education','experience'].includes(k)?'timeline':'')+'">'+d[k].map((i,n)=>card(i,k,n)).join('')+'</div>':'<p class="empty-state">No '+esc(s.label.toLowerCase())+' added yet.</p>')+'</section>').join('');
  const projectAction=v.projects?'<a class="button primary" href="#projects">Explore my work <span aria-hidden="true">↗</span></a>':'';
  const heroCvAction=v.cv?(cvUrl?'<a class="button secondary"'+downloadAttributes+'>Download CV ↓</a>':'<a class="button secondary" href="#cv">View CV</a>'):'';
  const heroActions=projectAction||heroCvAction?'<div class="hero-actions">'+projectAction+heroCvAction+'</div>':'';
  const hero=v.home?'<section class="hero"><div class="hero-copy"><p class="eyebrow">PORTFOLIO</p>'+(p.name?'<h1>Hi, I’m <span>'+esc(p.name)+'.</span></h1>':'<h1>Welcome to my portfolio.</h1>')+(p.headline?'<p class="hero-headline">'+esc(p.headline)+'</p>':'')+
    (p.bio?'<p class="hero-intro">'+text(p.bio)+'</p>':p.name?'<p class="hero-intro">Welcome to my portfolio.</p>':'')+
    (p.location?'<p class="location">'+esc(p.location)+'</p>':'')+'<div class="socials">'+social+'</div>'+heroActions+'</div>'+
    '<div class="hero-visual"><div class="portrait-card">'+(p.photo?image(p.photo,name,'portrait'):'<div class="monogram" aria-label="'+esc(name)+' initials">'+esc(initial(name))+'</div>')+'<div class="portrait-caption"><span>'+esc(name)+'</span><span class="online-dot" aria-hidden="true"></span></div></div></div></section>':'<h1 class="visually-hidden">'+esc(name)+'</h1>';
  const cvSection=v.cv?'<section id="cv" class="content-section reveal"><div class="section-heading"><h2>Curriculum Vitae (CV)</h2></div><div class="cv-card"><div><h3>'+esc(name)+' — CV</h3><p>'+(cvUrl?'Download the latest curriculum vitae in PDF format.':'CV has not been uploaded yet.')+'</p></div>'+(cvUrl?'<a class="button primary"'+downloadAttributes+'>Download CV ↓</a>':'')+'</div></section>':'';
  const contactSection=v.contact?'<section id="contact" class="contact-section reveal"><div><h2>Get in touch.</h2>'+(p.contactIntro?'<p>'+text(p.contactIntro)+'</p>':'')+'</div><div class="contact-links">'+(p.email?'<a class="button primary" href="mailto:'+esc(p.email)+'">'+esc(p.email)+'</a>':'<p class="empty-state">Contact details have not been added yet.</p>')+social+'</div></section>':'';
  return '<header class="header"><div class="wrap header-inner"><a class="brand" href="#home" aria-label="Home"><span class="brand-icon">'+esc(initial(name))+'</span><span>'+esc(name)+'</span></a>'+(nav?'<button class="menu-toggle" aria-expanded="false" aria-label="Toggle navigation">☰</button><nav class="nav" aria-label="Main navigation">'+nav+'</nav>':'')+'<button class="theme-toggle" type="button" aria-label="Toggle dark mode" title="Toggle theme">◐</button></div></header>'+
    '<main id="home" class="wrap">'+hero+sectionsHtml+cvSection+contactSection+'</main>'+
    '<footer class="footer"><div class="wrap footer-inner"><span>© '+new Date().getFullYear()+' '+esc(name)+'</span><a href="#home">Back to top ↑</a><a href="/admin/">Admin</a></div></footer>';
}
