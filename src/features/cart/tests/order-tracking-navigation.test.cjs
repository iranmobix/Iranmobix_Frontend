/* eslint-disable @typescript-eslint/no-require-imports -- Verify post-payment navigation without creating a transaction. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript"),React=require("react");
function load(file,mocks={},fallback=()=>({})){
 const code=ts.transpileModule(fs.readFileSync(path.resolve(__dirname,file),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const mod={exports:{}};
 new Function("require","module","exports",code)(name=>{
 if(Object.hasOwn(mocks,name))return mocks[name];
 if(name==="react/jsx-runtime")return require(name);
 return fallback(name);
 },mod,mod.exports);return mod.exports;
}
const paths=load("../../../shared/utils/order-tracking.ts");
function nodes(node){return Array.isArray(node)?node.flatMap(nodes):React.isValidElement(node)?[node,...nodes(node.props.children)]:[];}
test("post-payment navigation selects the exact order, refreshes private caches and replaces payment history",()=>{
 const effects=[],redirects=[],invalidations=[];
 const Redirect=load("../components/checkout/checkout-order-tracking-redirect.tsx",{
 react:{useEffect:fn=>effects.push(fn)},
 "next/navigation":{useRouter:()=>({replace:path=>redirects.push(path)})},
 "@tanstack/react-query":{useQueryClient:()=>({invalidateQueries:options=>{invalidations.push(options);return Promise.resolve();}})},
 "next/link":{default:"a"},
 "@/shared/components/page-loading":{default:"loading"},
 "@/shared/utils/order-tracking":paths,
 }).default;
 Redirect({trackingCode:"iranmobix-42",notice:"wallet"});effects.forEach(fn=>fn());
 const url=new URL(redirects[0],"https://front.test");
 assert.equal(url.pathname,"/panel");assert.equal(url.searchParams.get("section"),"orders");
 assert.equal(url.searchParams.get("order_code"),"iranmobix-42");
 assert.equal(url.searchParams.get("payment_result"),"wallet");
 assert.deepEqual(invalidations.map(item=>item.queryKey),[["user-panel","orders"],["user-panel","order-detail"],["user-panel","wallet"]]);
 assert.ok(invalidations.every(item=>item.refetchType==="none"));
 assert.equal(paths.isOrderTrackingNotice("paid"),false);
});

test("wallet and receipt success navigate, while failed submissions and unconfirmed receipts remain on checkout",()=>{
 for(const scenario of ["wallet","receipt","wallet-error","receipt-error"]){
 let mutationIndex=0;
 const receipt=scenario==="receipt"?{isSuccess:true,variables:{checkout:{tracking_code:"order"},sessionId:"session"}}:{};
 const wallet=scenario==="wallet"?{isSuccess:true,data:{payment_type:"wallet"}}:{};
 const Page=load("../components/checkout/checkout-payment-page.tsx",{
 react:{...React,useRef:()=>({current:false}),useState:value=>[value,()=>{}]},
 "@tanstack/react-query":{useMutation:()=>++mutationIndex===1?wallet:{}},
 "./checkout-order-tracking-redirect":{default:"tracking-redirect"},
 "../../hooks/use-checkout-payment":{useCheckoutPayment:()=>({sessionId:"session",isLoggedIn:true,addressQuery:{data:{items:[]}}})},
 "../../hooks/use-online-payment":{useOnlinePayment:()=>({mutation:{}})},
 "../../hooks/use-offline-receipt":{useOfflineReceipt:()=>receipt},
 axios:{default:{isAxiosError:()=>false}},
 });
 const view=Page.default({trackingCode:"order"});
 assert.equal(view.type,["wallet","receipt"].includes(scenario)?"tracking-redirect":"div");
 if(view.type==="tracking-redirect")assert.equal(view.props.notice,scenario);
 }
});

test("online return navigates only after successful finalize and preserves the existing finalize call",()=>{
 for(const success of [true,false]){
 const effects=[],mutations=[];
 const Return=load("../components/checkout/checkout-online-return.tsx",{
 react:{...React,useRef:()=>({current:null}),useEffect:fn=>effects.push(fn)},
 "@tanstack/react-query":{useMutation:()=>({data:{success,tracking_code:"order"},mutate:id=>mutations.push(id)})},
 "@/features/auth/hooks/use-access-token":{useAccessToken:()=>"access"},
 "./checkout-order-tracking-redirect":{default:"tracking-redirect"},
 "../../utils/online-payment.utils":{onlineReturnUrl:id=>"/return?payment_id="+id},
 axios:{default:{isAxiosError:()=>false}},
 }).default;
 const view=Return({paymentId:42});effects.forEach(fn=>fn());
 assert.deepEqual(mutations,[42]);
 assert.equal(view.type,success?"tracking-redirect":"div");
 if(success){assert.equal(view.props.trackingCode,"order");assert.equal(view.props.notice,"online");}
 }
});

test("panel route preserves the target order and rejects unknown result notices",async()=>{
 const Page=load("../../../app/(main)/panel/page.tsx",{
 "@/features/user-panel":{UserPanelPage:"panel-page"},
 "@/features/user-panel/constants/user-panel.constants":{isAvailablePanelSection:section=>["orders","account"].includes(section)},
 "@/shared/utils/order-tracking":paths,
 }).default;
 const result=await Page({searchParams:Promise.resolve({section:"orders",order_code:"order-42",payment_result:"receipt"})});
 assert.equal(result.props.initialSection,"orders");assert.equal(result.props.initialOrderCode,"order-42");assert.equal(result.props.paymentResult,"receipt");
 const other=await Page({searchParams:Promise.resolve({section:"account",payment_result:"paid"})});
 assert.equal(other.props.paymentResult,undefined);
});

test("orders open the matching tab and pass the target order for automatic opening, without treating a receipt as paid",()=>{
 const Orders=load("../../user-panel/components/panel-orders.tsx",{
 react:{...React,useState:value=>[value,()=>{}],useId:()=>"orders",useRef:()=>({current:[]})},
 "../hooks/use-panel-orders":{usePanelOrders:()=>({data:[
 {id:"one",code:"one",tab:"current",productTitle:"first"},
 {id:"two",code:"two",tab:"delivered",productTitle:"second"}],sessionId:"session"})},
 "./panel-orders-list":{default:"orders-list"},
 "../utils/panel-form.utils":{latinDigits:value=>value},
 "lucide-react":{Search:"icon"},
 }).default;
 const view=Orders({initialOrderCode:"two",paymentResult:"receipt"});
 const list=nodes(view).find(node=>node.type==="orders-list");
 assert.equal(list.props.orders.length,1);assert.equal(list.props.orders[0].code,"two");
 assert.equal(list.props.initialOrderCode,"two");
 const banner=nodes(view).find(node=>node.props.role==="status");
 assert.ok(nodes(banner).some(node=>typeof node.props.children==="string"&&node.props.children.includes("ارسال رسید به معنی تأیید پرداخت نیست")));
});

test("target order detail query opens automatically and remains scoped to the logged-in session",()=>{
 let captured;
 const List=load("../../user-panel/components/panel-orders-list.tsx",{
 react:{...React,useState:value=>[value,()=>{}],useRef:()=>({current:null}),useEffect:()=>{}},
 "@tanstack/react-query":{useQuery:options=>{captured=options;return {isPending:true};}},
 "../utils/panel-display.utils":{formatPanelMoney:value=>value,formatPanelDate:value=>value},
 "../utils/panel-order-state":{getOrderStatusInteraction:()=>({kind:"text",label:"Pending"})},
 "./panel-invoice-link":{default:"invoice"},
 "./panel-order-dialog":{default:"order-dialog"},
 }).default;
 List({orders:[{id:"order-42",code:"order-42",quantity:1,amount:"100",orderedAt:"1405/09/11"}],sessionId:"session",initialOrderCode:"order-42"});
 assert.equal(captured.enabled,true);
 assert.deepEqual(captured.queryKey,["user-panel","order-detail","session","order-42"]);
});
