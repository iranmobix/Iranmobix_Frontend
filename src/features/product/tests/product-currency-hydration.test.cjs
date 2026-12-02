/* eslint-disable @typescript-eslint/no-require-imports -- Isolated SSR/cache boundary. */
const {test}=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm"), ts=require("typescript");
const React=require("react"), {renderToStaticMarkup}=require("react-dom/server");
test("cached exchange rates do not change the initial hydration HTML",()=>{
  let phase="server", rates;
  const cache=new Map();
  function load(file){
    const absolute=path.resolve(__dirname,"..",file);
    const filename=fs.existsSync(absolute+".tsx")?absolute+".tsx":absolute+".ts";
    if(cache.has(filename))return cache.get(filename);
    const mod={exports:{}};
    const code=ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020}}).outputText;
    vm.runInNewContext(code,{
      module:mod,exports:mod.exports,
      require:name=>name==="react"?{...React,useSyncExternalStore:(_,client,server)=>phase==="mounted"?client():server()}
        :name==="@tanstack/react-query"?{useQuery:()=>({data:rates})}
        :name.endsWith("/live-exchange")?{liveExchangeOptions:()=>({queryKey:["exchange","live"]})}
        :name.startsWith(".")?load(path.relative(path.resolve(__dirname,".."),path.resolve(path.dirname(filename),name)))
        :require(name)
    });
    cache.set(filename,mod.exports);return mod.exports;
  }
  const Provider=load("components/product-display-currency").ProductDisplayCurrencyProvider;
  const Label=load("components/detail/product-currency-label").default;
  const render=()=>renderToStaticMarkup(React.createElement(Provider,{currency:"source",liveConversion:false},React.createElement(Label)));
  const server=render();
  assert.equal((server.match(/disabled=""/g)||[]).length,2);
  rates={cny_toman:8000,usd_toman:80000,aed_toman:20000};
  phase="hydration";
  assert.equal(render(),server);
  phase="mounted";
  assert.equal((render().match(/disabled=""/g)||[]).length,0);
  rates={...rates,usd_toman:0};
  assert.equal((render().match(/disabled=""/g)||[]).length,1);
});
