export const sections = {
  education: { label: 'Education', singular: 'Education entry', fields: [['title','Degree / qualification'],['organization','Institution'],['date','Dates'],['description','Details','textarea'],['image','Institution image','image'],['url','Institution link','url']] },
  skills: { label: 'Skills', singular: 'Skill', fields: [['title','Skill or tool'],['category','Category'],['description','Details','textarea'],['level','Proficiency (optional)'],['image','Icon or image','image']] },
  research: { label: 'Research', singular: 'Research topic', fields: [['title','Research topic'],['description','Summary','textarea'],['date','Date / status'],['tags','Keywords (comma separated)'],['image','Image','image'],['url','Project link','url']] },
  publications: { label: 'Publications', singular: 'Publication', fields: [['title','Paper title'],['organization','Journal / conference'],['date','Year'],['description','Authors, abstract or details','textarea'],['url','DOI / publication link','url'],['image','Cover image','image']] },
  projects: { label: 'Projects', singular: 'Project', fields: [['title','Project name'],['description','Description','textarea'],['date','Date'],['tags','Technologies (comma separated)'],['image','Project image','image'],['url','Project / demo link','url'],['repository','Source code URL','url']] },
  experience: { label: 'Experience', singular: 'Position', fields: [['title','Position'],['organization','Company / organization'],['date','Employment dates'],['description','Responsibilities','textarea'],['image','Organization logo','image'],['url','Organization link','url']] },
  achievements: { label: 'Achievements', singular: 'Achievement', fields: [['title','Achievement / certificate'],['organization','Issuer'],['date','Date'],['description','Details','textarea'],['image','Certificate or image','image'],['url','Credential link','url']] }
};
export const visibilitySections = {
  home: 'Home / About',
  ...Object.fromEntries(Object.entries(sections).map(([key, section]) => [key, section.label])),
  cv: 'CV / résumé',
  contact: 'Contact'
};
// Older portfolios and drafts without flags continue to show every section.
export function normalizeVisibility(value) {
  return Object.fromEntries(Object.keys(visibilitySections).map(key => [key, value?.[key] !== false]));
}
export const profileFields = [['name','Full name'],['headline','Professional headline'],['bio','About me','textarea'],['location','Location'],['photo','Profile photo','image'],['cv','CV / résumé PDF','pdf'],['email','Email address'],['contactIntro','Contact introduction','textarea']];
export const socialFields = [['label','Platform'],['url','Social profile URL','url']];
const maxString = 12000;
export function safeUrl(value, {media=false,pdf=false,mail=false}={}) {
  if(typeof value!=='string' || !value.trim()) return '';
  const v=value.trim();
  if(media && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v)) return v;
  if(pdf && /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/.test(v)) return v;
  try {const u=new URL(v); if(['https:','http:'].includes(u.protocol) || (mail&&u.protocol==='mailto:')) return u.href;} catch {}
  return '';
}
function clean(value, type, strict) {
  if (typeof value!=='string') return '';
  if(['url','image','pdf'].includes(type)){
    const v=safeUrl(value,{media:type==='image',pdf:type==='pdf'});
    if(strict && value.trim() && !v) throw new Error('Only http(s) links and supported image/PDF uploads are allowed.');
    return v;
  }
  return value.slice(0,maxString).trim();
}
function obj(input,fields,strict) {
  return Object.fromEntries(fields.map(([key,,type])=>[key,clean(input?.[key],type,strict)]));
}
export function validateContent(input,{strict=false}={}) {
  if(!input || typeof input!=='object' || Array.isArray(input)) throw new Error('Invalid content.');
  const profile=obj(input.profile,profileFields,strict);
  if(profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)){
    if(strict) throw new Error('Enter a valid email address.');
    profile.email='';
  }
  profile.socials=(Array.isArray(input.profile?.socials)?input.profile.socials:[]).slice(0,30).map(x=>obj(x,socialFields,strict));
  const out={profile,visibility:normalizeVisibility(input.visibility)};
  for(const [key,spec] of Object.entries(sections)){
    const rows=Array.isArray(input[key])?input[key]:[];
    if(strict && rows.length>100) throw new Error('Maximum 100 entries per section.');
    out[key]=rows.slice(0,100).map(x=>obj(x,spec.fields,strict));
  }
  if(strict && JSON.stringify(out).length>3_000_000) throw new Error('Content is too large. Compress media or use external links (3 MB total).');
  return out;
}

/** Derive public output only; never use this copy for saving admin content. */
export function publicContent(input) {
  const data = validateContent(input);
  for (const key of Object.keys(sections)) {
    data[key] = data.visibility[key] ? data[key].filter(row => Object.values(row).some(Boolean)) : [];
  }
  if (!data.visibility.home) {
    for (const key of ['headline','bio','location','photo']) data.profile[key] = '';
  }
  if (!data.visibility.cv) data.profile.cv = '';
  if (!data.visibility.contact) {
    data.profile.email = '';
    data.profile.contactIntro = '';
  }
  data.profile.socials = !data.visibility.home && !data.visibility.contact ? [] : data.profile.socials.filter(row => row.label || row.url);
  return data;
}
