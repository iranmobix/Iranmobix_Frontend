/* eslint-disable @typescript-eslint/no-require-imports -- Exercise the login modal without sending OTPs. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

function load(file, mocks) {
  const code = ts.transpileModule(fs.readFileSync(file === "import-login-modal" ? path.resolve(__dirname, "../../auth/components/login-modal.tsx") : path.resolve(__dirname, "../components", file + ".tsx"), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mod = {exports:{}};
  new Function("require", "module", "exports", code)(name => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    if (name === "react/jsx-runtime") return require(name);
    throw new Error("Unexpected import: " + name);
  }, mod, mod.exports);
  return mod.exports;
}

function modalHarness() {
  let otp = {step:"ENTER_IDENTIFIER", identifier:"09123456789", resendTimer:45, canResend:false};
  const calls = [], effects = [];
  let transferResolve;
  const transfer = new Promise(resolve => {transferResolve=resolve;});
  let mergeCount=0, completed=0, verifying=0;
  let identityProps, otpProps;
  const merge = () => {mergeCount++; return transfer;};
  const refs=[];
  let refIndex=0;
  const wrapper = tag => ({children}) => React.createElement(tag,null,children);
  const Modal = load("import-login-modal", {
    react:{...React,useEffect:fn=>effects.push(fn),useRef:value=>{const i=refIndex++; return refs[i]??(refs[i]={current:value});}},
    "radix-ui":{Dialog:Object.fromEntries(["Root","Portal","Overlay","Content","Title","Description","Close"].map(name=>[name,wrapper("div")]))},
    "lucide-react":{X:()=>null},
    "@/features/auth/hooks/useOtpFlow":{useOtpFlow:()=>({
      ...otp,sendOtp:(...args)=>calls.push(["send",...args]),
      verify:code=>calls.push(["verify",code]),resend:()=>calls.push(["resend"]),reset:()=>calls.push(["reset"]),
    })},
    "@/features/auth/components/identity-form":{IdentityForm:props=>{identityProps=props;return React.createElement("div",{"data-phone-form":true});}},
    "@/features/auth/components/otp-section":{default:props=>{otpProps=props;return React.createElement("div",{"data-otp-form":true});}},
    "@/features/auth/components/auth-logo":{default:()=>null},
    "@/features/cart/hooks/use-cart-actions":{useMergeGuestCart:()=>({mutateAsync:merge})},
    "@/shared/utils/user-facing-error":{getUserFacingError:()=> "کد واردشده معتبر نیست."},
  }).default;
  const props={onAuthenticated:()=>completed++,onVerifying:()=>verifying++,onCancel:()=>calls.push(["cancel"])};
  return {
    render(next) {otp={...otp,...next};refIndex=0;return renderToStaticMarkup(React.createElement(Modal,props));},
    calls,effects,transferResolve,
    get identity(){return identityProps;},get otp(){return otpProps;},
    get mergeCount(){return mergeCount;},get completed(){return completed;},get verifying(){return verifying;},
  };
}

test("phone and OTP share one modal; verification, resend and validation errors remain inline",()=>{
  const h=modalHarness();
  const phone=h.render({});
  assert.match(phone,/data-phone-form/);assert.doesNotMatch(phone,/data-otp-form/);
  h.identity.onSuccess("09123456789","real");
  assert.deepEqual(h.calls[0],["send","09123456789","real"]);
  const code=h.render({step:"OTP_SENT",error:new Error("invalid code")});
  assert.match(code,/data-otp-form/);assert.doesNotMatch(code,/data-phone-form/);
  assert.match(code,/کد واردشده معتبر نیست/);
  assert.equal(h.otp.identifier,"09123456789");
  assert.equal(h.otp.resendTimer,45);assert.equal(h.otp.canResend,false);
  h.otp.onSubmit("123456");h.otp.onResend();
  assert.equal(h.verifying,1);
  assert.deepEqual(h.calls.slice(1),[["verify","123456"],["resend"]]);
  assert.equal(h.completed,0);
});

test("successful modal login transfers the guest cart once, survives effect replay and continues without redirect",async()=>{
  const h=modalHarness();h.render({step:"LOGGED_IN"});
  const effect=h.effects.at(-1), cleanup=effect();cleanup();effect();
  assert.equal(h.mergeCount,1);assert.equal(h.completed,0);
  h.transferResolve(null);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.completed,1);assert.equal(h.calls.length,0);
});

test("auth boundary blocks every protected child until login completes, while public job polling stays accessible",()=>{
  let access=null, stateIndex=0;
  const state=[false,false],resets=[],paths=[];
  const Boundary=load("import-auth-boundary",{
    react:{...React,useState:initial=>{const index=stateIndex++;return [state[index]??initial,value=>{state[index]=value;}];},useCallback:fn=>fn},
    "@tanstack/react-query":{useQueryClient:()=>({resetQueries:options=>{resets.push(options);return Promise.resolve();}})},
    "next/navigation":{useRouter:()=>({replace:path=>paths.push(path)})},
    "@/features/auth/hooks/use-access-token":{useAccessToken:()=>access},
    "@/shared/components/page-loading":{default:()=>null},
    "@/features/auth/components/login-modal":{default:"mock-login-modal"},
  }).default;
  let starts=0;
  const child=React.createElement(()=>{starts++;return React.createElement("div",{"data-search":true});});
  const render=required=>{stateIndex=0;return Boundary({children:child,required});};
  let view=render(true);
  renderToStaticMarkup(view);assert.equal(starts,0);
  const modal=view.props.children.props.children[1];
  modal.props.onVerifying();access="new-access";
  renderToStaticMarkup(render(true));assert.equal(starts,0);
  modal.props.onAuthenticated();
  renderToStaticMarkup(render(true));assert.equal(starts,1);
  const predicate=resets[0].predicate;
  assert.equal(predicate({state:{status:"error"},queryKey:["discovery-start"]}),true);
  assert.equal(predicate({state:{status:"success"},queryKey:["discovery-start"]}),false);
  assert.equal(predicate({state:{status:"error"},queryKey:["single-product-import-status",42]}),false);
  assert.equal(paths.length,0);
  access=null;
  renderToStaticMarkup(render(false));assert.equal(starts,2);
  // An expired POST can explicitly reopen login even on a public job page.
  render(false).props.value();
  renderToStaticMarkup(render(false));assert.equal(starts,2);
});
