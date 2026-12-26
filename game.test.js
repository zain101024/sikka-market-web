'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(__dirname+'/game.js','utf8');
function load(data=new Map()){
  const fields=new Map();
  const element=id=>{
    if(!fields.has(id))fields.set(id,{innerHTML:'',style:{},value:'',dataset:{},classList:{add(){},remove(){}},
      querySelectorAll:()=>[],insertAdjacentHTML(where,x){this.innerHTML=x+this.innerHTML;},
      showModal(){this.open=true;}, close(){this.open=false;},animate(){},scrollTo(){}});
    return fields.get(id);
  };
  const document={getElementById:element,querySelector:element,querySelectorAll:()=>[],body:null};
  const context=vm.createContext({document,localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
    btoa,atob,setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},clearInterval(){},scrollTo(){},window:{scrollTo(){}},matchMedia:()=>({matches:true})});
  const run=source=>vm.runInContext(source,context,{timeout:5000});
  run(script);
  return run;
}
test('No remote requests or embedded account sessions',()=>{
  assert.doesNotMatch(script,/\bfetch\(|new WebSocket|session:|\bXMLHttpRequest\b/);
});
test('Starting state and catalogue',()=>{
  const run=load();
  assert.equal(run('valid(s)'),true);
  assert.equal(run('goods.length'),320);
  assert.equal(run('professions.length'),100);
  assert.equal(run('cities.length'),5);
});
test('All single-player tabs can render without a server',()=>{
  const run=load();
  for(const k of run('Object.keys(names)')){
    run('go('+JSON.stringify(k)+')');
    assert.ok(run("$('view').innerHTML.length")>0);
  }
});
test('Working once increases cash and autosaves',()=>{
  const data=new Map(),run=load(data),before=run('s.cash');
  run("perform(actions().find(a=>a.id==='shift'))");
  assert.ok(run('s.cash')>before);assert.ok(run('s.e')<100);
  assert.equal(load(data)('s.cash'),run('s.cash'));
});
test('Reject corrupted saves',()=>{
  const run=load();
  assert.equal(run('valid({...fresh(),cash:-1})'),false);
  assert.equal(run('valid({...fresh(),bag:[]})'),false);
});
