/* eslint-disable @typescript-eslint/no-require-imports -- Control mutation completion to verify duplicate suppression. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
test("comment mutation allows one in-flight POST, never retries automatically, and unlocks after failure",async()=>{
 let options,resolve,reject,calls=0;const invalidations=[];
 const pending=()=>new Promise((yes,no)=>{resolve=yes;reject=no;});
 let operation=pending();
 const mod={exports:{}};
 const source=ts.transpileModule(fs.readFileSync(path.resolve(__dirname,"../hooks/use-submit-product-comment.ts"),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 new Function("require","module","exports",source)(name=>{
 if(name==="react")return {useRef:()=>({current:false})};
 if(name==="@tanstack/react-query")return {useQueryClient:()=>({invalidateQueries:options=>{invalidations.push(options);return Promise.resolve();}}),useMutation:value=>{options=value;return {isPending:false,mutateAsync:()=>{calls++;return operation;}};}};
 if(name==="../services/product-comments")return {submitProductComment:()=>{}};
 throw new Error(name);
 },mod,mod.exports);
 const hook=mod.exports.useSubmitProductComment();
 const payload={slug:"item",text:"نظر کاربر"};
 const first=hook.submit(payload),second=hook.submit(payload);
 assert.equal(calls,1);assert.equal(await second,undefined);assert.equal(options.retry,false);
 options.onSuccess();assert.deepEqual(invalidations,[{queryKey:["user-panel","comments"],refetchType:"none"}]);
 resolve({message:"pending"});assert.deepEqual(await first,{message:"pending"});
 operation=pending();
 const failed=hook.submit(payload);assert.equal(calls,2);
 reject(new Error("network"));await assert.rejects(failed);
 operation=Promise.resolve({message:"pending"});
 assert.deepEqual(await hook.submit(payload),{message:"pending"});assert.equal(calls,3);
});
