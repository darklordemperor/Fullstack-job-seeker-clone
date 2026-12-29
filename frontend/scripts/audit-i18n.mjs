import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { parseTemplate } from '@angular/compiler';

const root=path.resolve('src/app');
const files=readdirSync(root,{recursive:true}).map(String).filter(file=>file.endsWith('.component.ts')||file==='app.ts');
const english=value=>/[A-Za-z]{2}/.test(value)&&!/^\s*(jobsdb|by seek|TH|EN|JPG|PNG|PDF|UTC|THB|USD)\s*$/i.test(value);
const normalize=value=>value.replace(/\s+/g,' ').trim();
const results=[];
const missing=new Set(),catalog=new Set();
for(const filename of ['th.catalog.ts','bilingual.catalog.ts']){
  const tree=ts.createSourceFile(filename,readFileSync(path.join(root,'core/i18n',filename),'utf8'),ts.ScriptTarget.Latest,true);
  const visit=node=>{if(ts.isPropertyAssignment(node)&&ts.isStringLiteralLike(node.name))catalog.add(node.name.text);ts.forEachChild(node,visit);};visit(tree);
}
for(const file of files){
  const absolute=path.join(root,file),source=readFileSync(absolute,'utf8'),tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
  let component;
  const visit=node=>{
    if(ts.isDecorator(node)&&ts.isCallExpression(node.expression)&&node.expression.expression.getText(tree)==='Component')component=node.expression.arguments[0];
    if(ts.isPropertyAssignment(node)&&node.name?.getText(tree)==='label'&&ts.isStringLiteralLike(node.initializer)){
      const key=normalize(node.initializer.text);if(english(key)&&key!=='English'&&!catalog.has(key))missing.add(file.replaceAll('\\','/')+': label '+key);
    }
    ts.forEachChild(node,visit);
  };visit(tree);if(!component||!ts.isObjectLiteralExpression(component))continue;
  const property=name=>component.properties.find(p=>p.name?.getText(tree)===name);
  let template=property('template')?.initializer?.text,templateFile=file;
  if(template===undefined&&property('templateUrl')){templateFile=path.join(path.dirname(file),property('templateUrl').initializer.text);template=readFileSync(path.join(root,templateFile),'utf8');}
  if(template===undefined)continue;
  const parsed=parseTemplate(template,file,{preserveWhitespaces:true});if(parsed.errors?.length)throw new Error(file+': '+parsed.errors.map(e=>e.msg).join('; '));
  const report=(kind,text,node)=>results.push({file:file.replaceAll('\\','/'),templateFile:templateFile.replaceAll('\\','/'),kind,text:normalize(text),start:node.sourceSpan?.start.offset,end:node.sourceSpan?.end.offset,source:node.sourceSpan?.toString()});
  const seen=new Set();
  const expressionSeen=new Set();
  function expression(node){
    if(!node||typeof node!=='object'||expressionSeen.has(node))return;expressionSeen.add(node);
    if(node.constructor?.name==='BindingPipe'&&node.name==='t'){
      const input=node.exp;if(input?.constructor?.name==='LiteralPrimitive'&&typeof input.value==='string'&&english(input.value)&&!catalog.has(normalize(input.value)))missing.add(file.replaceAll('\\','/')+': '+normalize(input.value));
    }
    if(node.constructor?.name==='BindingPipe'&&['date','number'].includes(node.name))missing.add(file.replaceAll('\\','/')+': use locale-aware '+node.name+' pipe');
    if(node.constructor?.name==='LiteralMap')node.keys?.forEach((key,index)=>{
      const value=node.values[index];if(key.key==='label'&&typeof value?.value==='string'&&english(value.value)&&!catalog.has(normalize(value.value)))missing.add(file.replaceAll('\\','/')+': label '+value.value);
    });
    for(const [key,value]of Object.entries(node))if(!key.toLowerCase().includes('span')){if(Array.isArray(value))value.forEach(expression);else if(value&&typeof value==='object')expression(value);}
  }
  function walk(node){
    if(!node||typeof node!=='object'||seen.has(node))return;seen.add(node);
    const type=node.constructor?.name;
    if(node.value?.ast)expression(node.value.ast);
    if(type==='Text'&&typeof node.value==='string'&&english(normalize(node.value)))report('text',node.value,node);
    if(type==='BoundText'){const ast=node.value?.ast;if(ast?.strings)for(const text of ast.strings)if(english(normalize(text)))report('interpolation-text',text,node);results.push({file:file.replaceAll('\\','/'),kind:'expression',text:node.value?.source??node.sourceSpan?.toString(),ast:ast?.constructor?.name,expressions:ast?.expressions?.map(e=>({type:e.constructor.name,span:e.sourceSpan,absolute:e.absoluteSourceSpan}))});}
    if(type==='TextAttribute'&&['aria-label','placeholder','title','alt'].includes(node.name)&&english(node.value))report('attribute:'+node.name,node.value,node);
    for(const [key,value]of Object.entries(node))if(!['sourceSpan','startSourceSpan','endSourceSpan','valueSpan','keySpan','nameSpan','handlerSpan','value','i18n'].includes(key)){if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value);}
  }
  parsed.nodes.forEach(walk);
}
if(process.argv.includes('--check')){
  const raw=results.filter(r=>r.kind!=='expression');
  if(raw.length||missing.size){console.error(JSON.stringify({untranslated:raw,missing:[...missing]},null,2));process.exitCode=1;}
  else console.log('Localization checks passed for '+files.length+' components and '+catalog.size+' catalog keys.');
}
else if(process.argv.includes('--keys'))console.log(JSON.stringify([...new Set(results.filter(r=>r.kind!=='expression').map(r=>r.text))].sort()));
else if(process.argv.includes('--summary'))console.log(JSON.stringify({rows:results.length,kinds:[...new Set(results.map(r=>r.kind))],sample:results.slice(0,4)}));
else if(process.argv.includes('--expressions'))console.log(JSON.stringify(results.filter(r=>r.kind==='expression'&&!r.text?.includes('language.text')).map(r=>({file:r.file,text:r.text})),null,2));
else if(process.argv.includes('--json'))console.log(JSON.stringify(results));
else{const keys=[...new Set(results.filter(r=>r.kind!=='expression').map(r=>r.text))].sort();console.log(JSON.stringify({files:files.length,staticKeys:keys.length,keys,expressions:results.filter(r=>r.kind==='expression').map(r=>({file:r.file,text:r.text}))},null,2));}
