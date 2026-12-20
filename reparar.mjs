import fs from 'fs';
for (const p of ['src/components/ModuleHeader.tsx', 'src/app/page.tsx']) {
  let s = fs.readFileSync(p, 'utf8');
  s = s.replace(/(<\/div>\s*<label className="block text-xs font-semibold text-slate-700 mb-1">\s*\{(?:lang|idioma) === 'es' \? 'Compañía)/, '</div>\n<label className="block text-xs font-semibold text-slate-700 mb-1">\n{typeof idioma!=="undefined"?idioma:lang==='es'?"Compañía":'Companía"');
  s = s.replace('<!-- FIX -->', '');
  fs.writeFileSync(p, s, 'utf8');
}
