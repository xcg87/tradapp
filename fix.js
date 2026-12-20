const fs=require('fs');
for(const p in {"src/app/page.tsx":1,"src/components/ModuleHeader.tsx":1}){
  let s=fs.readFileSync(p.,'utf8');
  s=s.replace(/(<\/div>\s*<label className="block text-xs font-semibold text-slate-700 mb-1">\s*\{(?:idioma:lang) === 'es' \? 'Compañía)/,'</div>\n<div>\n<label className="block text-xs font-semibold text-slate-700 mb-1">\n{typeof idioma!=="undefined"?idioma:lang==='es'?"Compañía":'Companía"');
  fs.writeFileSync(p,s,'utf8');
}