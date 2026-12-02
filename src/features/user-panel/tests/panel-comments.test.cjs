/* eslint-disable @typescript-eslint/no-require-imports -- Verify private comments without a live user account. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
const React=require("react"),{renderToStaticMarkup}=require("react-dom/server");
function load(file,mocks={},fallback=()=>({})){
 const base=path.resolve(__dirname,"..");
 let target=path.resolve(base,file);target+=fs.existsSync(target+".ts")?".ts":".tsx";
 const source=ts.transpileModule(fs.readFileSync(target,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const mod={exports:{}};
 new Function("require","module","exports",source)(name=>{
 if(Object.hasOwn(mocks,name))return mocks[name];
 if(["react","react/jsx-runtime","zod"].includes(name))return require(name);
 return fallback(name);
 },mod,mod.exports);return mod.exports;
}
const sample={verified:false,name:"علی رضایی",date:"1405/09/10",text:"نظر کاربر",answer:[{name:"مریم احمدی",text:"پاسخ اول"},{name:"زهرا",text:"پاسخ دوم"}]};
test("private comments send Bearer and cancellation, parse a direct array, and reject guest access before transport",async()=>{
 let token="access",response=[sample];const calls=[];
 const api=load("api/customer-comments.api",{
 "@/shared/api/http":{httpGet:async(...args)=>{calls.push(args);return response;}},
 "@/features/auth/utils/token-storage":{tokenStorage:{getAccessToken:()=>token}},
 }).customerCommentsApi;
 const signal=new AbortController().signal;
 const result=await api.list(signal);
 assert.deepEqual(result,[sample]);assert.equal(calls[0][0],"/api/customer/comments/profile/");
 assert.equal(calls[0][1].headers.Authorization,"Bearer access");assert.equal(calls[0][1].signal,signal);
 assert.equal(calls[0][1].params,undefined);
 response=[];assert.deepEqual(await api.list(),[]);
 response={results:[sample]};await assert.rejects(api.list());
 response=[{...sample,verified:"false"}];await assert.rejects(api.list());
 const before=calls.length;token=null;await assert.rejects(api.list());assert.equal(calls.length,before);
});
test("private mapper preserves author, Jalali date and all answers without inventing rejection or product metadata",()=>{
 const mapper=load("mappers/user-panel.mapper").mapCustomerComment;
 const comment=mapper(sample,3);
 assert.equal(comment.author,sample.name);assert.equal(comment.date,sample.date);assert.equal(comment.body,sample.text);
 assert.equal(comment.status,"unapproved");assert.deepEqual(comment.answers,sample.answer);
 assert.equal(comment.productTitle,undefined);assert.equal(comment.productImage,undefined);
 assert.equal(mapper({...sample,verified:true},4).status,"approved");
 assert.deepEqual(mapper({...sample,answer:[]}).answers,[]);
});
test("panel renders real authors, dates, status and expert answers with no missing-product placeholders",()=>{
 const map=load("mappers/user-panel.mapper").mapCustomerComment;
 const data=[map(sample),map({...sample,verified:true,answer:[]},1)];
 const Panel=load("components/panel-comments",{
 "@/shared/components/page-loading":{default:() => null},
 "@/components/ui/button":{Button:"button"},
 "@/shared/utils/user-facing-error":{getUserFacingError:()=> "ورود الزامی است."},
 "../hooks/use-panel-comments":{usePanelComments:()=>({data,isPending:false,isError:false})},
 }).default;
 const html=renderToStaticMarkup(React.createElement(Panel));
 assert.match(html,/علی رضایی/);assert.match(html,/1405\/09\/10/);
 assert.match(html,/تأیید نشده/);assert.match(html,/تأیید شده/);
 assert.ok(html.indexOf("پاسخ اول")<html.indexOf("پاسخ دوم"));
 assert.doesNotMatch(html,/بدون تصویر|در دسترس نیست|رد شده|<img/);
});
test("private history caches isolate login sessions, remain stable across refresh, and forward cancellation",async()=>{
 let access=null,session=null;const options=[],signals=[];
 const usePanelComments=load("hooks/use-panel-comments",{
 "@tanstack/react-query":{useQuery:option=>{options.push(option);return option;}},
 "@/features/auth/hooks/use-access-token":{useAccessToken:()=>access},
 "@/features/auth/utils/token-storage":{tokenStorage:{getSessionId:()=>session}},
 "../constants/user-panel.constants":{PANEL_COMMENTS_QUERY_KEY:["user-panel","comments"]},
 "../services/user-panel.service":{userPanelService:{getComments:signal=>{signals.push(signal);return [];}}},
 }).usePanelComments;
 assert.equal(usePanelComments().enabled,false);
 access="first-access";session="session-a";const first=usePanelComments();
 access="renewed-access";assert.deepEqual(usePanelComments().queryKey,first.queryKey);
 access="other-user";session="session-b";assert.notDeepEqual(usePanelComments().queryKey,first.queryKey);
 const signal=new AbortController().signal;await first.queryFn({signal});assert.equal(signals[0],signal);
 assert.equal(first.retry,false);assert.equal(first.refetchOnWindowFocus,false);
});
test("empty and failed private history show friendly states instead of sample comments",()=>{
 for(const error of [false,true]){
 const Panel=load("components/panel-comments",{
 "@/shared/components/page-loading":{default:()=>null},
 "@/components/ui/button":{Button:"button"},
 "@/shared/utils/user-facing-error":{getUserFacingError:()=> "برای مشاهده دیدگاه‌ها وارد حساب شوید."},
 "../hooks/use-panel-comments":{usePanelComments:()=>({data:[],isPending:false,isError:error,error:{response:{status:401}},refetch:()=>{}})},
 }).default;
 const html=renderToStaticMarkup(React.createElement(Panel));
 assert.match(html,error?/وارد حساب شوید/:/تاکنون دیدگاهی ثبت نکرده/);
 assert.doesNotMatch(html,/<article/);
 }
});
