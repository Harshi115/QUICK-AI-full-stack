// Evidence-based document checks. No model, inferred traits, or invented ATS score.
const sectionDefs=[
 ['Experience',/^(?:work experience|professional experience|experience|employment|internships?)\b/i],
 ['Education',/^(?:education|academic qualifications?|academic background)\b/i],
 ['Skills',/^(?:technical skills|skills|core competencies|technologies|tech stack)\b/i],
 ['Projects',/^(?:projects?|personal projects|academic projects|selected projects)\b/i],
 ['Summary',/^(?:summary|profile|career objective|professional summary|about me)\b/i],
 ['Certifications',/^(?:certifications?|certificates?|training|awards)\b/i]
];
const skillList=['JavaScript','TypeScript','Python','Java','C++','C#','React','Next.js','Node.js','Express','MongoDB','PostgreSQL','MySQL','SQL','HTML','CSS','Tailwind CSS','Git','GitHub','Docker','AWS','Azure','REST API','GraphQL','Spring Boot','Strapi','Vercel','TensorFlow','scikit-learn','Pandas','NumPy'];
const escapeRE=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
export function analyzeResume(text,{pageCount=null}={}){
 const clean=String(text||'').replace(/\u00a0/g,' ').trim();
 if(!clean || clean.replace(/\s/g,'').length<40)throw new Error('This PDF has too little selectable text. Export a text-based PDF.');
 const lines=clean.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const words=(clean.match(/[\p{L}\p{N}]+(?:[.'+#-][\p{L}\p{N}]+)*/gu)||[]).length;
 const sections=sectionDefs.filter(([,pattern])=>lines.some(line=>pattern.test(line))).map(([label])=>label);
 const email=/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(clean);
 const phone=/(?:\+?\d[\d ().-]{7,}\d)/.test(clean.replace(/\b(?:19|20)\d{2}\s*[-–]\s*(?:19|20)\d{2}\b/g,''));
 const links=/(?:https?:\/\/|linkedin\.com\/|github\.com\/)/i.test(clean);
 const metrics=(clean.match(/\b\d+(?:\.\d+)?\s*(?:%|percent\b|x\b|ms\b|seconds?\b|hours?\b|days?\b|users?\b|customers?\b|requests?\b|transactions?\b|projects?\b|endpoints?\b|pages?\b|tests?\b|records?\b)/gi)||[]).length;
 const actions=(clean.match(/\b(?:built|developed|created|designed|implemented|optimized|improved|reduced|increased|integrated|deployed|automated|managed|led|tested|resolved|delivered|maintained|launched|analyzed)\b/gi)||[]).length;
 const skills=skillList.filter(s=>new RegExp('(^|[^\\p{L}\\p{N}_])'+escapeRE(s)+'(?=$|[^\\p{L}\\p{N}_])','iu').test(clean));
 const checks=[
  {ok:email&&phone,label:'Email and phone patterns',advice:'Add a professional email and reachable phone number in a simple contact header.'},
  {ok:links,label:'Portfolio or professional link',advice:'Add a public portfolio, LinkedIn profile or relevant GitHub link when applicable.'},
  {ok:sections.includes('Education'),label:'Education heading',advice:'Use a standard Education heading with qualification, institution and dates.'},
  {ok:sections.includes('Skills'),label:'Skills heading',advice:'Add a clearly labeled Skills section containing relevant, truthful skills.'},
  {ok:sections.includes('Experience')||sections.includes('Projects'),label:'Experience or projects heading',advice:'Use standard Experience or Projects headings and state your contributions.'},
  {ok:metrics>0,label:'Quantified outcome patterns',advice:'Where accurate, add measurable results such as time saved, response time, users served or test coverage.'},
  {ok:actions>0,label:'Action-oriented wording',advice:'Start achievement bullets with strong action verbs and describe what you did.'}
 ];
 const met=checks.filter(x=>x.ok).length;
 return [
  '## Résumé checks',
  '*Rule-based document analysis — not an AI review, ATS score, or hiring prediction.*',
  '### Document overview',
  '- **Extracted words:** '+words,
  ...(Number.isInteger(pageCount)?['- **Pages:** '+pageCount]:[]),
  '- **Recognized headings:** '+(sections.length?sections.join(', '):'None detected; headings may use different wording or PDF layout.'),
  '- **Action-verb matches:** '+actions,
  '- **Quantified-result patterns:** '+metrics,
  '- **Common technical terms detected:** '+(skills.length?skills.join(', '):'None from the built-in list; this is not a complete skills assessment.'),
  '',
  '### Readiness checklist: '+met+' of '+checks.length+' signals detected',
  ...checks.map(x=>'- '+(x.ok?'✓':'Needs review:')+' '+x.label),
  '',
  '### Recommended improvements',
  ...(checks.filter(x=>!x.ok).length?checks.filter(x=>!x.ok).map(x=>'- '+x.advice):['- The basic signals were detected. Tailor each achievement and skill to the actual job description.']),
  '- Check that the extracted content follows a logical reading order and that headings and dates are consistent.',
  '- Describe each achievement using **Action → Task → Outcome**. Add numbers only when they are accurate.',
  '- Proofread the exported PDF and confirm that contact links work.',
  '',
  '*These checks are based on text patterns. A missing signal can be caused by unusual wording, columns, or PDF extraction; review the original visually before making changes.*'
 ].join('\n');
}
