/* eslint-disable @typescript-eslint/no-require-imports -- Exercise result modal actions without browser navigation. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript"),React=require("react");
function component(){
 const mod={exports:{}};
 const source=ts.transpileModule(fs.readFileSync(path.resolve(__dirname,"../components/detail/product-comment-result-dialog.tsx"),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 new Function("require","module","exports",source)(name=>{
 if(name==="react/jsx-runtime")return require(name);
 if(name==="radix-ui")return {Dialog:Object.fromEntries(["Root","Portal","Overlay","Content","Title","Close","Description"].map(key=>[key,"dialog-"+key]))};
 if(name==="next/link")return {default:"link"};
 if(name==="lucide-react")return {CheckCircle2:"success-icon",UserRoundPen:"profile-icon",X:"close-icon"};
 throw new Error(name);
 },mod,mod.exports);return mod.exports.default;
}
function elements(node){return Array.isArray(node)?node.flatMap(elements):React.isValidElement(node)?[node,...elements(node.props.children)]:[];}
test("success feedback uses theme tokens and closes with confirmation, escape or backdrop",()=>{
 let closed=0;const Dialog=component();
 const tree=Dialog({kind:"success",message:"پیام بک",onClose:()=>closed++}),nodes=elements(tree);
 assert.equal(nodes.find(node=>node.type==="dialog-Description").props.children,"پیام بک");
 const confirm=nodes.find(node=>node.type==="button"&&node.props.children==="تأیید");
 assert.match(confirm.props.className,/bg-primary-600/);assert.match(confirm.props.className,/text-mobile-label-l/);
 confirm.props.onClick();tree.props.onOpenChange(false);assert.equal(closed,2);
 assert.ok(nodes.some(node=>node.props.className?.includes("modal-backdrop")));
 assert.equal(nodes.some(node=>node.type==="link"),false);
});
test("profile feedback opens the real account section in another tab and returns to the preserved draft",()=>{
 let closed=0;const Dialog=component();
 const tree=Dialog({kind:"profile",message:"اطلاعات را تکمیل کنید",onClose:()=>closed++});
 const link=elements(tree).find(node=>node.type==="link");
 assert.equal(link.props.href,"/panel?section=account");
 assert.equal(link.props.target,"_blank");assert.match(link.props.rel,/noopener/);
 assert.equal(link.props.children,"تکمیل اطلاعات کاربری");
 link.props.onClick();assert.equal(closed,1);
});
