/* eslint-disable @typescript-eslint/no-require-imports, @next/next/no-assign-module-variable */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const React = require("react");

// Exercise the actual event handlers with controlled auth and persistent hook state.
function harness(component, initialToken = null) {
  const state = {token: initialToken, hooks: [], cursor: 0, redirects: [], submitted: [], query: {data:[],isPending:false,isError:false}, submitError:null, pending:false, dialogProps:{}, draft:""};
  const mockReact = {...React, useId: () => "comment-form", useState(initial) {
    const index = state.cursor++;
    if (!(index in state.hooks)) state.hooks[index] = typeof initial === "function" ? initial() : initial;
    return [state.hooks[index], (value) => { state.hooks[index] = typeof value === "function" ? value(state.hooks[index]) : value; }];
  }};
  const base = path.resolve(__dirname, "..");
  const cache = new Map();
  function load(file) {
    let absolute = path.resolve(base, file);
    absolute += fs.existsSync(absolute + ".ts") ? ".ts" : ".tsx";
    if (cache.has(absolute)) return cache.get(absolute);
    const module = {exports:{}};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
      fileName:absolute,
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},
    }).outputText, {
      module, exports:module.exports, crypto:require("node:crypto").webcrypto,
      window:{location:{pathname:"/products/item", search:"?currency=CNY"}},
      require(name) {
        if (name === "react") return mockReact;
        if (name === "next/navigation") return {useRouter:() => ({push:url => state.redirects.push(url)})};
        if (name === "next/image") return {__esModule:true,default:"mock-image"};
        if (name === "@/features/auth/hooks/use-access-token") return {useAccessToken:() => state.token};
        if (name === "@/features/auth/utils/token-storage") return {tokenStorage:{getAccessToken:() => state.token}};
        if (name === "next/link") return {__esModule:true,default:"mock-link"};
        if (name === "../../hooks/use-submit-product-comment") return {useSubmitProductComment:()=>({
          isPending:state.pending,
          submit:async payload=>{state.submitted.push(payload);if(state.submitError)throw state.submitError;return {message:"نظر شما پس از تایید کارشناس در سایت نمایش داده میشود"};},
        })};
        if (name === "../../services/product-comments") return {
          getProductCommentErrorStatus:error=>error?.response?.status,
          getProductCommentSubmitError:error=>error?.response?.status===403?"برای درج نظر لطفا نسبت به تکمیل اطلاعات کاربری خود اقدام فرمایید":"ثبت دیدگاه انجام نشد.",
        };
        if (name === "../../hooks/use-product-comments") return {useProductComments:() => state.query};
        if (name === "@/shared/utils/user-facing-error") return {getUserFacingError:(_error,fallback) => fallback};
        if (name === "@/features/auth/components/login-modal") return {__esModule:true,default:"login-modal"};
        if (name === "./product-comment-result-dialog") return {__esModule:true,default:"comment-result-dialog"};
        if (name === "./product-comment-dialog") return {__esModule:true,default:"comment-dialog"};
        if (name === "radix-ui") return {
          Dialog:Object.fromEntries(["Root","Trigger","Portal","Overlay","Content","Title","Close","Description"].map(key => [key, `dialog-${key.toLowerCase()}`])),
          Tabs:Object.fromEntries(["Root","List","Trigger","Content"].map(key => [key, `tabs-${key.toLowerCase()}`])),
        };
        return name.startsWith(".") ? load(path.relative(base,path.resolve(path.dirname(absolute),name))) : require(name);
      },
    });
    cache.set(absolute, module.exports);
    return module.exports;
  }
  const Component = load(`components/detail/${component}`).default;
  return {state, render() {
    state.cursor = 0;
    return Component(component === "product-comments" ? {product:{title:"Item",slug:"item"}} : {onSubmit: text => state.submitted.push(text), text:state.draft, onTextChange:value=>{state.draft=value;}, ...state.dialogProps});
  }};
}
function elements(node) {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!React.isValidElement(node)) return [];
  return [node, ...elements(node.props.children)];
}
const find = (tree, type) => elements(tree).find(element => element.type === type);


test("guests open the shared login modal and return to the comment form on the same page",()=>{
 const h=harness("product-comments");
 find(h.render(),"dialog-root").props.onOpenChange(true);
 const login=find(h.render(),"login-modal");
 assert.ok(login);assert.equal(find(h.render(),"comment-dialog"),undefined);
 assert.equal(h.state.redirects.length,0);assert.equal(h.state.submitted.length,0);
 h.state.token="new-access";
 login.props.onAuthenticated();
 assert.ok(find(h.render(),"comment-dialog"));
 assert.equal(find(h.render(),"login-modal"),undefined);
});

test("successful submission shows pending approval in a confirmation modal and never adds a public comment",async()=>{
 const h=harness("product-comments","access-token");
 find(h.render(),"dialog-root").props.onOpenChange(true);
 let dialog=find(h.render(),"comment-dialog");
 dialog.props.onTextChange("کیفیت این محصول مناسب است.");
 dialog=find(h.render(),"comment-dialog");
 await dialog.props.onSubmit(dialog.props.text);
 let view=h.render();
 assert.equal(find(view,"comment-dialog"),undefined);
 const result=find(view,"comment-result-dialog");
 assert.equal(result.props.kind,"success");assert.match(result.props.message,/پس از تایید کارشناس/);
 assert.equal(elements(view).some(node=>node.type?.name==="CommentCard"),false);
 result.props.onClose();assert.equal(find(h.render(),"comment-result-dialog"),undefined);
 find(h.render(),"dialog-root").props.onOpenChange(true);
 assert.equal(find(h.render(),"comment-dialog").props.text,"");
});

test("lost login and rejected tokens keep the draft through inline OTP login without resubmitting automatically",async()=>{
 for(const expired of [false,true]){
 const h=harness("product-comments","access-token");
 find(h.render(),"dialog-root").props.onOpenChange(true);
 find(h.render(),"comment-dialog").props.onTextChange("این متن باید بعد از ورود باقی بماند.");
 const dialog=find(h.render(),"comment-dialog");
 if(expired)h.state.submitError={response:{status:401}};
 else h.state.token=null;
 await dialog.props.onSubmit(dialog.props.text);
 const login=find(h.render(),"login-modal");
 assert.ok(login);assert.equal(h.state.redirects.length,0);
 const sent=h.state.submitted.length;
 h.state.token="renewed-access";h.state.submitError=null;login.props.onAuthenticated();
 assert.equal(find(h.render(),"comment-dialog").props.text,"این متن باید بعد از ورود باقی بماند.");
 assert.equal(h.state.submitted.length,sent);
 }
});

test("profile completion has its own modal and restores the draft; ordinary service errors stay in the form",async()=>{
 for(const status of [403,503]){
 const h=harness("product-comments","access-token");
 find(h.render(),"dialog-root").props.onOpenChange(true);
 find(h.render(),"comment-dialog").props.onTextChange("متن دیدگاه برای ارسال پس از اصلاح");
 h.state.submitError={response:{status}};
 const dialog=find(h.render(),"comment-dialog");
 await dialog.props.onSubmit(dialog.props.text);
 const result=find(h.render(),"comment-result-dialog");
 if(status===403){
 assert.equal(result.props.kind,"profile");assert.match(result.props.message,/تکمیل اطلاعات کاربری/);
 assert.equal(find(h.render(),"comment-dialog"),undefined);
 result.props.onClose();
 }else assert.equal(result,undefined);
 const restored=find(h.render(),"comment-dialog");
 assert.equal(restored.props.text,"متن دیدگاه برای ارسال پس از اصلاح");
 if(status===503)assert.ok(restored.props.error);
 assert.equal(h.state.redirects.length,0);
 }
});

test("dialog validates text, stays disabled during submission, and exposes inline errors accessibly",()=>{
 const h=harness("product-comment-dialog");
 const button=tree=>elements(tree).find(node=>node.type==="button"&&node.props.type==="submit");
 assert.equal(button(h.render()).props.disabled,true);
 find(h.render(),"textarea").props.onChange({target:{value:"  متن معتبر درباره محصول.  "}});
 assert.equal(button(h.render()).props.disabled,false);
 find(h.render(),"form").props.onSubmit({preventDefault(){}});
 assert.equal(h.state.submitted[0],"متن معتبر درباره محصول.");
 h.state.dialogProps={isSubmitting:true,error:"خطای موقت"};
 assert.equal(button(h.render()).props.disabled,true);
 assert.equal(find(h.render(),"textarea").props.disabled,true);
 assert.equal(find(h.render(),"textarea").props["aria-invalid"],true);
 find(h.render(),"form").props.onSubmit({preventDefault(){}});
 assert.equal(h.state.submitted.length,1);
 h.state.dialogProps={};
 find(h.render(),"textarea").props.onChange({target:{value:"x".repeat(2001)}});
 find(h.render(),"form").props.onSubmit({preventDefault(){}});
 assert.equal(h.state.submitted.length,1);
});

test("approved comments preserve multiple expert answers without fabricated avatars",()=>{
 const h=harness("product-comments");
 h.state.query.data=[{id:"one",author:"علی رضایی",date:"1405/09/10",text:"نظر تاییدشده",replies:[
 {author:"مریم احمدی",text:"پاسخ اول"},{author:"کارشناس دوم",text:"پاسخ دوم"}]}];
 const card=elements(h.render()).find(node=>node.type?.name==="CommentCard");
 const html=require("react-dom/server").renderToStaticMarkup(React.createElement(card.type,card.props));
 assert.ok(html.indexOf("پاسخ اول")<html.indexOf("پاسخ دوم"));
 assert.match(html,/علی رضایی/);assert.match(html,/1405\/09\/10/);
 assert.doesNotMatch(html,/<img|mock-image|عباس معصومی/);
});

test("empty, loading and unavailable comment lists never fall back to sample entries",()=>{
 const h=harness("product-comments");
 for(const query of [{data:[],isPending:false,isError:false},{isPending:true,isError:false},{isPending:false,isError:true,error:new Error("private server failure")}]){
 h.state.query=query;const view=h.render();
 assert.equal(elements(view).some(node=>node.type?.name==="CommentCard"),false);
 const messages=elements(view).filter(node=>node.props.role==="status").map(node=>String(node.props.children)).join(" ");
 assert.ok(query.isPending?messages.includes("در حال دریافت"):query.isError?messages.includes("دریافت دیدگاه‌ها"):messages.includes("هنوز دیدگاهی"));
 assert.doesNotMatch(messages,/private server failure|عباس معصومی/);
 }
});
