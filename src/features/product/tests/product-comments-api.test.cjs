/* eslint-disable @typescript-eslint/no-require-imports -- Validate public comment transport with no real network. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
function service(response, failure, access = "test-access") {
 const calls=[],cache=new Map(),base=path.resolve(__dirname,"..");
 function load(file){
  const filename=path.resolve(base,file)+".ts";
  if(cache.has(filename))return cache.get(filename);
  const mod={exports:{}};
  const source=ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  new Function("require","module","exports",source)(name=>{
   if(name==="@/features/auth/utils/token-storage")return {tokenStorage:{getAccessToken:()=>access}};
   if(name==="@/shared/utils/user-facing-error")return load("../../shared/utils/user-facing-error");
   if(name==="@/shared/api"){const request=async(...args)=>{calls.push(args);if(failure)throw failure;return response;};return {httpGet:request,httpPost:request};}
   return name.startsWith(".")?load(path.relative(base,path.resolve(path.dirname(filename),name))):require(name);
  },mod,mod.exports);
  cache.set(filename,mod.exports);return mod.exports;
 }
 return {api:load("services/product-comments"),calls};
}
test("public comments accept a direct array, encode Persian slug once, and preserve answer ordering without verified/avatar fields",async()=>{
 const raw=[{name:"علی رضایی",date:"1405/09/10",text:"نظر",answer:[{name:"مریم",text:"اول"},{name:"زهرا",text:"دوم"}]}];
 const h=service(raw),signal=new AbortController().signal;
 const slug="محصول-تست";
 const options=h.api.productCommentsOptions(encodeURIComponent(slug));
 const comments=await options.queryFn({signal});
 assert.equal(h.calls[0][0],"/api/product/"+encodeURIComponent(slug)+"/comments/");
 assert.equal(h.calls[0][1].headers.Authorization,false);
 assert.equal(h.calls[0][1].withCredentials,false);assert.equal(h.calls[0][1].signal,signal);
 assert.equal(comments[0].author,raw[0].name);assert.equal(comments[0].date,raw[0].date);
 assert.deepEqual(comments[0].replies.map(reply=>reply.text),["اول","دوم"]);
 assert.equal(comments[0].replies[0].avatar,undefined);assert.equal(comments[0].verified,undefined);
 assert.equal(options.queryKey.at(-1),slug);
});
test("empty approved list remains empty; invalid envelopes and server failures are not fabricated as comments",async()=>{
 assert.deepEqual(await service([]).api.productCommentsOptions("one").queryFn({}),[]);
 await assert.rejects(service({results:[]}).api.productCommentsOptions("one").queryFn({}));
 for(const status of [404,503]){
 const error={response:{status}};
 await assert.rejects(service(null,error).api.productCommentsOptions("one").queryFn({}),value=>value===error);
 }
 assert.equal(service([]).api.productCommentsOptions("").enabled,false);
});
test("comment caches isolate products and reuse successful public reads",async()=>{
 const {QueryClient}=require("@tanstack/react-query");
 const h=service([{name:"الف",date:"1405/09/10",text:"متن",answer:[]}]);
 const client=new QueryClient();
 await client.fetchQuery(h.api.productCommentsOptions("one"));
 await client.fetchQuery(h.api.productCommentsOptions("one"));
 await client.fetchQuery(h.api.productCommentsOptions("two"));
 assert.equal(h.calls.length,2);
 assert.notDeepEqual(h.api.productCommentsOptions("one").queryKey,h.api.productCommentsOptions("two").queryKey);
 client.clear();
});

test("comment POST sends only normalized slug and trimmed text with the current access token",async()=>{
 const message="نظر شما پس از تایید کارشناس در سایت نمایش داده میشود";
 const h=service({message});
 const result=await h.api.submitProductComment({slug:encodeURIComponent("محصول-تست"),text:"  کیفیت این محصول مناسب است.  ",name:"fake author",user_id:999});
 assert.equal(h.calls[0][0],"/api/customer/comments/");
 assert.deepEqual(h.calls[0][1],{slug:"محصول-تست",text:"کیفیت این محصول مناسب است."});
 assert.equal(h.calls[0][2].headers.Authorization,"Bearer test-access");
 assert.equal(result.message,message);assert.equal(h.calls.length,1);
});
test("guest and invalid comment submissions fail before any POST",async()=>{
 const guest=service({},null,null);
 await assert.rejects(guest.api.submitProductComment({slug:"item",text:"این نظر ارسال نمی‌شود."}),error=>guest.api.getProductCommentErrorStatus(error)===401);
 assert.equal(guest.calls.length,0);
 const h=service({});
 for(const input of [{slug:"",text:"این نظر معتبر نیست."},{slug:"item",text:""},{slug:"item",text:"x".repeat(2001)}])
 await assert.rejects(h.api.submitProductComment(input));
 assert.equal(h.calls.length,0);
});
test("submission preserves HTTP failures and gives profile completion guidance for 403",async()=>{
 for(const status of [400,401,403,404,429,503]){
 const error={response:{status,data:{message:"پیام اعتبارسنجی"}}};
 const h=service(null,error);
 await assert.rejects(h.api.submitProductComment({slug:"item",text:"کیفیت این محصول مناسب است."}),value=>value===error);
 assert.equal(h.calls.length,1);assert.equal(h.api.getProductCommentErrorStatus(error),status);
 const message=h.api.getProductCommentSubmitError(error);
 if(status===403)assert.match(message,/تکمیل اطلاعات کاربری/);
 if(status===429)assert.match(message,/صبر/);
 if(status===503)assert.match(message,/موقتاً/);
 }
});
test("a confirmed successful POST with no message still reports pending approval",async()=>{
 const h=service({});
 const result=await h.api.submitProductComment({slug:"item",text:"کیفیت این محصول مناسب است."});
 assert.match(result.message,/پس از تایید کارشناس/);assert.equal(h.calls.length,1);
});
