/* eslint-disable @typescript-eslint/no-require-imports -- Review order lifecycle using supplied backend fixtures, without payment mutations. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript"),React=require("react");
const {renderToStaticMarkup}=require("react-dom/server");
const base=path.resolve(__dirname,"..");
const fixture=()=>JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures/orders-status-response.json"),"utf8"));
const detail=()=>JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures/order-status-detail.json"),"utf8"));
function loader(mocks={}){
 const cache=new Map();
 function load(file){
  let filename=path.resolve(base,file);filename+=fs.existsSync(filename+".ts")?".ts":".tsx";
  if(cache.has(filename))return cache.get(filename);
  const mod={exports:{}};cache.set(filename,mod.exports);
  const source=ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  new Function("require","module","exports",source)(name=>{
   if(Object.hasOwn(mocks,name))return mocks[name];
   if(name==="next/link")return {default:({children,...props})=>React.createElement("a",props,children)};
   if(name==="next/image")return {default:()=>null};
   if(name.endsWith(".svg"))return {default:{src:"/image.svg"}};
   if(["zod","react","react/jsx-runtime"].includes(name))return require(name);
   if(name.startsWith("@/"))return {};
   return name.startsWith(".")?load(path.relative(base,path.resolve(path.dirname(filename),name))):require(name);
  },mod,mod.exports);cache.set(filename,mod.exports);return mod.exports;
 }
 return load;
}
test("all supplied list states map from codes, preserving explicit tab, null price and currency",()=>{
 const load=loader(),map=load("mappers/user-panel.mapper").mapCustomerOrder;
 const rows=fixture().map(map);
 assert.deepEqual(rows.map(row=>row.statusCode),["pending_review","finalizing","pending_review","payment_expired","canceled"]);
 assert.equal(rows[0].amount,"");assert.equal(rows[0].currency,"TOMAN");
 assert.equal(rows[1].paymentStatus,"paid");assert.equal(rows[4].tab,"canceled");
 assert.equal(map({...fixture()[0],final_price:"0"}).amount,"0");
 const legacy=map({last_status:"آماده‌سازی سفارش",order_status:[
 {code:"new",title:"استعلام",active:true},{code:"confirmed",title:"آماده‌سازی سفارش",active:true}]});
 assert.equal(legacy.steps[0].state,"completed");assert.equal(legacy.steps[1].state,"current");
});
test("the status cell routes payable, unsuccessful and fulfilled orders to their matching actions",()=>{
 const load=loader(),map=load("mappers/user-panel.mapper").mapCustomerOrder;
 const {getOrderStatusInteraction:status,orderPhoneHref}=load("utils/panel-order-state"),rows=fixture().map(map);
 const now=Date.parse("2026-12-02T10:00:00Z");
 assert.deepEqual(status(rows[0],now),{kind:"text",label:rows[0].statusLabel});
 assert.equal(status(rows[1],now).kind,"text");
 assert.equal(status(rows[3],now).kind,"expert");
 assert.equal(status(rows[4],now).kind,"text");
 const payable={...rows[0],statusLabel:"آماده پرداخت",statusCode:"awaiting_payment",reviewStatus:"approved",paymentStatus:"unpaid",
 paymentWindow:{status:"approved",canContinue:true,expiresAt:"2026-12-03T10:00:00Z",remainingSeconds:86400,message:null},
 nextAction:{code:"continue_payment",label:"ادامه پرداخت",enabled:true,url:"/cart/"+rows[0].code}};
 assert.deepEqual(status(payable,now),{kind:"payment",label:"آماده پرداخت",href:"/cart/"+rows[0].code});
 for(const mutation of [
 {paymentStatus:"paid"},{paymentStatus:"pending"},{paymentStatus:"awaiting_verification"},
 {tab:"canceled"},{reviewStatus:"pending_review"},
 {paymentWindow:{...payable.paymentWindow,canContinue:false}},
 {nextAction:{...payable.nextAction,url:"https://other.invalid/pay"}},
 ]){
 assert.equal(status({...payable,...mutation},now).kind,"text");
 }
 assert.equal(status({...payable,paymentStatus:"failed"},now).kind,"expert");
 assert.equal(status(payable,null).kind,"text");
 assert.equal(status(payable,Date.parse("2026-12-04T10:00:00Z")).kind,"expert");
 assert.equal(status({...payable,paymentStatus:"paid",statusCode:"preparing"},now).kind,"timeline");
 assert.equal(orderPhoneHref("+989123456789"),"tel:+989123456789");
 assert.equal(orderPhoneHref("tel:09123456789"),"tel:09123456789");
 assert.equal(orderPhoneHref("javascript:alert(1)"),null);
});
test("detail maps archived string item IDs and the assigned expert without inventing shipment events",()=>{
 const load=loader(),map=load("mappers/panel-order-detail.mapper").mapCustomerOrderDetail;
 const result=map(detail());
 assert.equal(result.products[0].item_id,"archived-test-1");
 assert.equal(result.products[0].shipping_method,"air_express");
 assert.equal(result.expert.name,"کارشناس نمونه");
 assert.deepEqual(result.shipments,[]);assert.equal(result.hasUnrecognizedTimeline,false);
 const timeline=[{shipment_id:"one",item_ids:[101],steps:[{code:"preparing",title:"انبار چین",state:"current",occurred_at:null}]},
 {shipment_id:"two",item_ids:[102],steps:[{code:"air_to_iran",title:"حمل هوایی",state:"current",occurred_at:null}]}];
 const mixed=map({...detail(),timeline});
 assert.equal(mixed.shipments.length,2);
 assert.equal(mixed.shipments.every(shipment=>shipment.steps.filter(step=>step.state==="current").length===1),true);
 assert.equal(map({...detail(),timeline:[{unexpected:true}]}).hasUnrecognizedTimeline,true);
});
test("public-looking order API still requires Bearer, forwards abort and rejects a different order response",async()=>{
 let access="access",response=fixture();const calls=[];
 const load=loader({
 "@/features/auth/utils/token-storage":{tokenStorage:{getAccessToken:()=>access}},
 "@/shared/api/http":{httpGet:async(...args)=>{calls.push(args);return response;}},
 });
 const api=load("api/customer-orders.api").customerOrdersApi,signal=new AbortController().signal;
 assert.equal((await api.list(signal)).length,5);
 assert.equal(calls[0][1].headers.Authorization,"Bearer access");assert.equal(calls[0][1].signal,signal);
 response=detail();assert.equal((await api.get(response.order_code,signal)).products.length,1);
 await assert.rejects(api.get("another-order",signal));
 access=null;const before=calls.length;await assert.rejects(api.list());assert.equal(calls.length,before);
});
test("Toman and backend Jalali dates display in the correct unit and calendar",()=>{
 const utils=loader()("utils/panel-display.utils");
 assert.match(utils.formatPanelMoney("4444","TOMAN"),/تومان/);
 assert.equal(utils.formatPanelDate("1405/09/02"),"۱۴۰۵/۰۹/۰۲");
 assert.equal(utils.formatPanelMoney("0","TOMAN"),"۰ تومان");
});
test("order dialogs separate general details, expert contact and shipment history",()=>{
 const passthrough=({children})=>children;
 const load=loader({"radix-ui":{Dialog:{Root:passthrough,Portal:passthrough,Overlay:()=>null,Content:passthrough,Title:passthrough,Description:passthrough,Close:passthrough}}});
 const map=load("mappers/panel-order-detail.mapper").mapCustomerOrderDetail;
 const Dialog=load("components/panel-order-dialog").default;
 const orderDetail=map(detail());
 const render=(kind,current=orderDetail)=>renderToStaticMarkup(React.createElement(Dialog,{
  kind,order:current.order,detail:current,now:Date.now(),pending:false,
 }));
 const general=render("details");
 assert.match(general,/هوایی اکسپرس/);assert.match(general,/target="_blank"/);
 assert.doesNotMatch(general,/کارشناس نمونه|aria-current="step"/);
 const contact=render("expert");
 assert.match(contact,/کارشناس نمونه/);assert.match(contact,/href="tel:09000000001"/);
 assert.doesNotMatch(contact,/کالاهای سفارش/);
 const empty=render("timeline");
 assert.match(empty,/هنوز مرحله‌ای از ارسال/);assert.doesNotMatch(empty,/aria-current="step"/);
 const moving=map({...detail(),timeline:[{shipment_id:"one",item_ids:["archived-test-1"],steps:[
  {code:"preparing",title:"انبار چین",state:"current",occurred_at:null},
 ]}]});
 assert.match(render("timeline",moving),/aria-current="step"/);
});
test("order polling follows only successful transient states and caches are scoped to the login session",()=>{
 let access=null,session=null;const calls=[];
 const load=loader({
 "@tanstack/react-query":{useQuery:options=>{calls.push(options);return {};}},
 "@/features/auth/hooks/use-access-token":{useAccessToken:()=>access},
 "@/features/auth/utils/token-storage":{tokenStorage:{getSessionId:()=>session}},
 "../services/user-panel.service":{userPanelService:{getOrders:()=>[]}},
 });
 const hook=load("hooks/use-panel-orders").usePanelOrders;
 hook();assert.equal(calls[0].enabled,false);
 access="token-a";session="a";hook();const first=calls[1];
 access="renewed";hook();assert.deepEqual(calls[2].queryKey,first.queryKey);
 access="other";session="b";hook();assert.notDeepEqual(calls[3].queryKey,first.queryKey);
 assert.equal(first.refetchInterval({state:{status:"success",data:[{statusCode:"pending_review"}]}}),15000);
 assert.equal(first.refetchInterval({state:{status:"error",data:[{statusCode:"pending_review"}]}}),false);
 assert.equal(first.refetchInterval({state:{status:"success",data:[{statusCode:"delivered"}]}}),false);
});
