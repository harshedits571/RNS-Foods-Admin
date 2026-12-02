(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,16256,e=>{"use strict";var t=e.i(43476),i=e.i(71645),a=e.i(73134),r=e.i(23962);let n=(0,e.i(75254).f)("smartphone",[["rect",{width:"14",height:"20",x:"5",y:"2",rx:"2",ry:"2",key:"1yt0o3"}],["path",{d:"M12 18h.01",key:"mhygvu"}]]);var o=e.i(95468),s=e.i(37727),d=e.i(4499),l=e.i(68553),c=e.i(19909),p=e.i(63209);let g="rnr_phone_scanner_session";function m(){try{let e=localStorage.getItem(g);if(!e)return null;let t=JSON.parse(e);if(t?.sessionId&&t?.pairKey)return{sessionId:t.sessionId,pairKey:t.pairKey}}catch{}return null}function x(){let e=m();if(e)return e;let t={sessionId:`scn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`,pairKey:Math.random().toString(36).slice(2,12)};try{localStorage.setItem(g,JSON.stringify(t))}catch{}return t}function u(){try{let e=window.AudioContext||window.webkitAudioContext;if(!e)return;let t=new e,i=t.createOscillator(),a=t.createGain();i.type="sine",i.frequency.setValueAtTime(1046,t.currentTime),a.gain.setValueAtTime(.15,t.currentTime),i.connect(a),a.connect(t.destination),i.start(),i.stop(t.currentTime+.12)}catch{}}e.s(["f",0,function({mode:f,onScanItem:h,onCaptureCode:b,onDirectCode:y,buttonLabel:v,activeOrderId:w,expectedItems:$,captureTarget:_}){let[N,k]=(0,i.useState)(!1),[S,T]=(0,i.useState)(!1),[j,F]=(0,i.useState)(!0),[R,I]=(0,i.useState)(!1),[z,A]=(0,i.useState)(""),[C,D]=(0,i.useState)(""),[P,E]=(0,i.useState)(""),[M,O]=(0,i.useState)(""),[L,U]=(0,i.useState)(!1),[B,q]=(0,i.useState)(!1),[G,K]=(0,i.useState)(""),[Q,H]=(0,i.useState)(null),[V,J]=(0,i.useState)(null),Y=(0,i.useRef)(null),W=(0,i.useRef)({code:"",at:0}),X=(0,i.useRef)(`rnr-direct-cam-${Math.random().toString(36).slice(2,7)}`),Z=(0,i.useRef)(h);Z.current=h;let ee=(0,i.useRef)(b);ee.current=b;let et=(0,i.useRef)(new Set),ei=(0,i.useRef)(!1);(0,i.useEffect)(()=>{let e=window.innerWidth<1024||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);k(e),ei.current||(ei.current=!0,m()&&!e&&(T(!0),F(!1)))},[]),(0,i.useEffect)(()=>{if(!S||N){N||(I(!1),A(""),et.current.clear());return}let{sessionId:e,pairKey:t}=x();m()||F(!0);let i=window.location.hostname,r="localhost"===i||"127.0.0.1"===i;U(r);let n=i=>{let r=`${i}/scanner?s=${e}&k=${t}`;D(r),a.default.toDataURL(r,{width:160,margin:1}).then(A).catch(()=>{})};r?fetch("/api/scanner/network-ip").then(e=>e.json()).then(e=>{if(e?.ip){let t=window.location.protocol;if("http:"===t&&"3001"===window.location.port)n(`https://${e.ip}:3005`);else{let i=window.location.port?`:${window.location.port}`:"";n(`${t}//${e.ip}${i}`)}}else n(window.location.origin)}).catch(()=>n(window.location.origin)):n(window.location.origin);let o=!1,s=!0;fetch("/api/scanner/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:e,pairKey:t,mode:f,activeOrderId:w,expectedItems:$,captureTarget:_})}).then(()=>{if(!o)return fetch(`/api/scanner/session?s=${encodeURIComponent(e)}`,{cache:"no-store"}).then(e=>e.ok?e.json():null).then(e=>{if(e&&!o){if(e.paired&&(I(!0),F(!1)),Array.isArray(e.events))for(let t of e.events)et.current.add(t.id);s=!1}})}).catch(()=>{});let d=setInterval(async()=>{if(!o&&!s)try{let t=await fetch(`/api/scanner/session?s=${encodeURIComponent(e)}`,{cache:"no-store"});if(!t.ok)return;let i=await t.json();if(i.paired&&I(!0),Array.isArray(i.events))for(let e of i.events){if(et.current.has(e.id))continue;et.current.add(e.id);let t={id:e.id,code:String(e.code||""),product_id:String(e.product_id||""),product_name:String(e.product_name||""),weight_label:String(e.weight_label||""),price:Number(e.price)||0,stock_quantity:Number(e.stock_quantity)||0,variant_index:Number(e.variant_index)||0,quantity:Math.max(1,Number(e.quantity)||1),mode:"stock_in"===e.mode?"stock_in":"capture"===e.mode?"capture":"pack_verify"===e.mode?"pack_verify":"box_dispatch"===e.mode?"box_dispatch":"billing",verify_status:e.verify_status,message:e.message,created_at:String(e.created_at||"")};"capture"===t.mode?(O(t.code),ee.current?.(t.code)):(O(t.message||`${t.product_name} (${t.weight_label}) \xd7 ${t.quantity}`),Z.current?.(t))}}catch{}},800);return()=>{o=!0,clearInterval(d)}},[S,N,f,w]),(0,i.useEffect)(()=>{if(!S||N||"pack_verify"!==f&&"capture"!==f)return;let e=m();e&&fetch("/api/scanner/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:e.sessionId,pairKey:e.pairKey,mode:f,activeOrderId:w,expectedItems:$,captureTarget:_})}).catch(()=>{})},[S,N,f,w,$,_]);let ea=(0,i.useCallback)(async(e,t=1,i=!1)=>{let a=e.trim();if(!a)return;let r=Date.now();if(i||W.current.code!==a||!(r-W.current.at<1800)){W.current={code:a,at:r};try{let{sessionId:e,pairKey:r}=x();await fetch("/api/scanner/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:e,pairKey:r,mode:f,activeOrderId:w,expectedItems:$,captureTarget:_})});let n=await fetch("/api/scanner/scan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:e,pairKey:r,code:a,quantity:t,forceConfirm:i})}),o=await n.json();if(!n.ok){!function(){try{let e=window.AudioContext||window.webkitAudioContext;if(!e)return;let t=new e;[0,.18].forEach(e=>{let i=t.createOscillator(),a=t.createGain();i.type="sawtooth",i.frequency.setValueAtTime(280,t.currentTime+e),a.gain.setValueAtTime(.22,t.currentTime+e),i.connect(a),a.connect(t.destination),i.start(t.currentTime+e),i.stop(t.currentTime+e+.14)})}catch{}}(),navigator.vibrate&&navigator.vibrate([180,80,180]);let e=o.error||`Not found: ${a}`;H({ok:!1,text:e});return}if(o.needsQtyConfirm&&o.item){u(),navigator.vibrate&&navigator.vibrate(80),J({code:o.item.code,name:o.item.product_name,weight:o.item.weight_label,remaining:Number(o.remaining)||1}),H({ok:!0,text:`Order needs ${o.remaining} pcs of ${o.item.product_name}`});return}J(null),u(),navigator.vibrate&&navigator.vibrate(80);let s=o.item;if("capture"===s.mode)H({ok:!0,text:`Captured: ${s.code}`}),ee.current?.(s.code);else{let e={id:o.eventId||String(Date.now()),code:String(s.code||""),product_id:String(s.product_id||""),product_name:String(s.product_name||""),weight_label:String(s.weight_label||""),price:Number(s.price)||0,stock_quantity:Number(s.stock_quantity)||0,variant_index:Number(s.variant_index)||0,quantity:Math.max(1,Number(s.quantity)||1),mode:s.mode,verify_status:s.verify_status,message:s.message,created_at:String(s.created_at||new Date().toISOString())};H({ok:!0,text:e.message||`Added: ${e.product_name} (${e.weight_label})`}),Z.current?.(e)}}catch{H({ok:!1,text:"Failed to process scan"})}}},[f,w,$,_]),er=(0,i.useCallback)(async()=>{try{Y.current&&(await Y.current.stop(),await Y.current.clear(),Y.current=null)}catch{}q(!1)},[]),en=(0,i.useCallback)(async()=>{if(K(""),!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)return void K("Live camera requires HTTPS. Use 'Scan via Photo' below or open over HTTPS.");try{let{Html5Qrcode:t}=await e.A(87087);Y.current&&await er();let i=new t(X.current);Y.current=i,await i.start({facingMode:"environment"},{fps:10,qrbox:{width:230,height:160}},e=>{ea(e)},()=>{}),q(!0)}catch(e){K(e?.message||"Camera permission denied. Try 'Scan via Photo' below."),q(!1)}},[ea,er]);return((0,i.useEffect)(()=>()=>{Y.current&&Y.current.stop().catch(()=>{})},[]),S)?N?(0,t.jsxs)("div",{className:"bg-[#F9F9F9] border border-[#E5E5E5] rounded-2xl p-3.5 space-y-3",children:[(0,t.jsxs)("div",{className:"flex items-center justify-between gap-2",children:[(0,t.jsxs)("div",{className:"flex items-center gap-2",children:[(0,t.jsx)(l.f,{className:"w-4 h-4 text-[#111111]"}),(0,t.jsx)("span",{className:"text-xs font-bold uppercase tracking-wider text-[#111111]",children:"Direct Camera Scanner"})]}),(0,t.jsx)("button",{type:"button",onClick:()=>{er(),T(!1)},className:"p-1 rounded-lg text-[#707072] hover:text-[#111111]",children:(0,t.jsx)(s.X,{className:"w-4 h-4"})})]}),(0,t.jsx)("div",{id:X.current,className:`w-full rounded-xl overflow-hidden bg-black ${B?"min-h-[200px]":"h-0"}`}),G&&(0,t.jsx)("p",{className:"text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5",children:G}),(0,t.jsx)("div",{className:"flex flex-wrap gap-2",children:B?(0,t.jsxs)("button",{type:"button",onClick:er,className:"flex-1 py-2.5 px-3 rounded-xl bg-red-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5",children:[(0,t.jsx)(c.f,{className:"w-4 h-4"})," Stop Camera"]}):(0,t.jsxs)("button",{type:"button",onClick:en,className:"flex-1 py-2.5 px-3 rounded-xl bg-[#111111] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5",children:[(0,t.jsx)(l.f,{className:"w-4 h-4"})," Start Live Camera"]})}),V&&(0,t.jsxs)("div",{className:"bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-2",children:[(0,t.jsxs)("p",{className:"text-xs font-bold text-[#111111]",children:[V.name," (",V.weight,") — Needs"," ",V.remaining," pcs"]}),(0,t.jsxs)("button",{type:"button",onClick:()=>ea(V.code,V.remaining,!0),className:"w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold",children:["Confirm All ",V.remaining," pcs ✓"]})]}),Q&&(0,t.jsxs)("div",{className:`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${Q.ok?"bg-emerald-50 text-emerald-800 border border-emerald-200":"bg-red-50 text-[#D30005] border border-red-200"}`,children:[Q.ok?(0,t.jsx)(o.f,{className:"w-4 h-4 shrink-0"}):(0,t.jsx)(p.f,{className:"w-4 h-4 shrink-0"}),(0,t.jsx)("span",{children:Q.text})]}),y&&(0,t.jsxs)("div",{className:"relative",children:[(0,t.jsx)(d.f,{className:"w-3.5 h-3.5 text-[#707072] absolute left-2.5 top-1/2 -translate-y-1/2"}),(0,t.jsx)("input",{value:P,onChange:e=>E(e.target.value),onKeyDown:e=>{"Enter"===e.key&&(e.preventDefault(),P.trim()&&(y(P.trim()),E("")))},placeholder:"Or type barcode / SKU + Enter",className:"w-full pl-8 pr-3 py-2 bg-white border border-[#E5E5E5] rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#111111]"})]})]}):(0,t.jsxs)("div",{className:"bg-[#F9F9F9] border border-[#E5E5E5] rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4",children:[j&&(z?(0,t.jsx)("div",{className:"bg-white p-2 rounded-xl border border-[#EAEAEA] shrink-0",children:(0,t.jsx)("img",{src:z,alt:"Pair Phone Scanner QR",className:"w-28 h-28"})}):(0,t.jsx)("div",{className:"w-32 h-32 rounded-xl bg-white border border-[#EAEAEA] shrink-0"})),(0,t.jsxs)("div",{className:"flex-1 min-w-0 space-y-2",children:[(0,t.jsxs)("div",{className:"flex items-center justify-between gap-2 flex-wrap",children:[(0,t.jsxs)("div",{className:"flex items-center gap-2 flex-wrap",children:[(0,t.jsx)(n,{className:"w-4 h-4 text-[#111111]"}),(0,t.jsxs)("span",{className:"text-xs font-bold uppercase tracking-wider text-[#111111]",children:["Phone Scanner (","stock_in"===f?"Stock-In":"capture"===f?"Capture Existing Barcode":"pack_verify"===f?"Pack & Verify":"box_dispatch"===f?"Box Dispatch Scan":"Billing",")"]}),R?(0,t.jsxs)("span",{className:"inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold",children:[(0,t.jsx)(o.f,{className:"w-3 h-3"})," Auto-Connected"]}):(0,t.jsx)("span",{className:"px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold",children:"Scan QR with Phone"})]}),(0,t.jsxs)("div",{className:"flex items-center gap-1.5",children:[(0,t.jsx)("button",{type:"button",onClick:()=>F(e=>!e),className:"px-2 py-1 rounded-lg text-[11px] font-semibold bg-white border border-[#E5E5E5] text-[#4B4B4D] hover:text-[#111111]",children:j?"Hide QR":"Show QR"}),(0,t.jsx)("button",{type:"button",onClick:()=>{try{localStorage.removeItem(g)}catch{}er(),T(!1),I(!1),F(!0)},className:"p-1 rounded-lg text-[#707072] hover:text-[#D30005] hover:bg-red-50",title:"Disconnect phone scanner",children:(0,t.jsx)(s.X,{className:"w-4 h-4"})})]})]}),(0,t.jsx)("p",{className:"text-xs text-[#4B4B4D]",children:R?"Your phone stays paired across Billing, Stock-In, and Product pages automatically — no need to rescan.":"Scan this QR code once with your phone camera. It will stay paired even when you switch tabs."}),L&&C&&j&&(0,t.jsxs)("p",{className:"text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5",children:["Auto-using your network link for mobile:"," ",(0,t.jsx)("code",{children:C.split("/scanner")[0]})]}),(0,t.jsxs)("div",{className:"flex flex-wrap items-center gap-2 pt-1",children:[y&&(0,t.jsx)("div",{className:"flex items-center gap-1.5",children:(0,t.jsxs)("div",{className:"relative",children:[(0,t.jsx)(d.f,{className:"w-3.5 h-3.5 text-[#707072] absolute left-2.5 top-1/2 -translate-y-1/2"}),(0,t.jsx)("input",{value:P,onChange:e=>E(e.target.value),onKeyDown:e=>{"Enter"===e.key&&(e.preventDefault(),P.trim()&&(y(P.trim()),E("")))},placeholder:"USB scanner / type SKU + Enter",className:"pl-8 pr-3 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#111111]"})]})}),M&&(0,t.jsxs)("span",{className:"text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg",children:["Last: ",M]})]})]})]}):(0,t.jsxs)("button",{type:"button",onClick:()=>T(!0),className:"inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E5E5E5] bg-white hover:bg-[#F5F5F5] text-xs font-semibold text-[#111111] transition shadow-sm",children:[N?(0,t.jsx)(l.f,{className:"w-4 h-4"}):(0,t.jsx)(r.f,{className:"w-4 h-4"}),N?"Scan with Phone Camera":v||"Pair Phone Scanner"]})}],16256)},51542,e=>{"use strict";var t=e.i(73134);function i(e,t){let i=(e||"ITEM").toUpperCase().replace(/[^A-Z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,14),a=(t||"STD").toUpperCase().replace(/[^A-Z0-9]+/g,"").slice(0,8);return`RNR-${i}-${a}`}async function a(e){if(0===e.length)return;let i=await Promise.all(e.map(async e=>{let i=await t.default.toDataURL(e.barcode,{width:180,margin:1});return{...e,qrDataUrl:i}})),a=i.map(e=>`
      <div class="label-card">
        <img src="${e.qrDataUrl}" alt="${r(e.barcode)}" class="qr" />
        <div class="meta">
          <div class="brand">RNRFOODS</div>
          <div class="name">${r(e.productName)}</div>
          <div class="row">
            <span class="weight">${r(e.weightLabel)}</span>
            <span class="price">₹${Number(e.price||0).toLocaleString("en-IN")}</span>
          </div>
          <div class="code">${r(e.barcode)}</div>
        </div>
      </div>`).join(""),n=`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>RNRFoods Product QR & Barcode Labels</title>
  <style>
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; color: #111; }
    .toolbar {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 16px; background: #111; color: #fff; margin-bottom: 12px;
      border-radius: 8px;
    }
    .toolbar button {
      background: #fff; color: #111; border: none; padding: 8px 16px;
      border-radius: 6px; font-weight: 700; cursor: pointer;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8mm;
    }
    .label-card {
      border: 1px dashed #bbb; border-radius: 8px; padding: 8px;
      display: flex; align-items: center; gap: 10px; break-inside: avoid;
      background: #fff;
    }
    .qr { width: 68px; height: 68px; flex-shrink: 0; }
    .meta { min-width: 0; flex: 1; }
    .brand { font-size: 9px; font-weight: 800; letter-spacing: 0.08em; color: #666; }
    .name { font-size: 12px; font-weight: 700; line-height: 1.25; margin: 2px 0 4px; word-break: break-word; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 3px; }
    .weight { font-size: 10px; font-weight: 700; background: #f3f3f3; padding: 2px 6px; border-radius: 4px; }
    .price { font-size: 12px; font-weight: 800; }
    .code { font-family: monospace; font-size: 9px; color: #444; word-break: break-all; }
    @media print { .toolbar { display: none; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>RNRFoods QR / Barcode Labels</strong> (${i.length} labels)</div>
    <button onclick="window.print()">Print Labels</button>
  </div>
  <div class="grid">${a}</div>
</body>
</html>`,o=window.open("","_blank");o&&(o.document.open(),o.document.write(n),o.document.close())}function r(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}e.s(["g",0,function(e,t){let a=t.trim().toUpperCase();if(!a)return null;for(let t of e){let e=Array.isArray(t.variants)?t.variants:[];for(let r=0;r<e.length;r++){let n=e[r],o=(n.barcode||"").trim().toUpperCase(),s=i(t.slug||t.name,n.weight_label).toUpperCase();if(o===a||s===a)return{product:t,variant:n,variantIndex:r,barcode:o||s}}}return null},"o",0,i,"G",0,function(e,t){let a=(t.barcode||"").trim();return a||i(e.slug||e.name||"ITEM",t.weight_label||"STD")},"m",0,a])},39685,e=>{"use strict";var t=e.i(73134);let i=e=>Math.round((e+Number.EPSILON)*100)/100,a=`
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body {
    font-family: 'Segoe UI', Arial, sans-serif;
    color: #1e293b;
    margin: 0;
    padding: 24px;
    background: #f8fafc;
    font-size: 12px;
    line-height: 1.5;
  }
  .page {
    max-width: 820px;
    margin: 0 auto 24px;
    background: #ffffff;
    padding: 32px 36px;
    box-shadow: 0 4px 24px rgba(15, 23, 42, 0.08);
  }
  .page.page-break {
    page-break-after: always;
    break-after: page;
  }
  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-bottom: 20px;
    border-bottom: 1px solid #e2e8f0;
  }
  .brand-wrap {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .brand-badge {
    width: 46px;
    height: 46px;
    border-radius: 12px;
    background: #0f172a;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.5px;
  }
  .brand-title {
    font-size: 22px;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: 0.4px;
    text-transform: uppercase;
  }
  .accent { color: #0284c7; }
  .inv-title {
    font-size: 20px;
    font-weight: 800;
    color: #0284c7;
    letter-spacing: 0.5px;
  }
  .info-grid {
    display: grid;
    grid-template-columns: 1.1fr 1.1fr 0.9fr;
    gap: 20px;
    padding: 18px 0;
    border-bottom: 2px solid #0284c7;
  }
  .info-label {
    font-size: 11px;
    font-weight: 700;
    color: #0284c7;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 6px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 4px;
  }
  thead { display: table-header-group; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  .summary-block {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  th {
    padding: 10px 8px;
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: #0284c7;
    border-bottom: 1.5px solid #cbd5e1;
    text-align: left;
    background: #ffffff;
  }
  td {
    padding: 11px 8px;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: top;
  }
  tbody tr:nth-child(even):not(.slab-row):not(.total-row) {
    background: #f8fafc;
  }
  .slab-row td {
    background: #f1f5f9;
    border-top: 1px solid #cbd5e1;
    border-bottom: 1px solid #e2e8f0;
    padding: 7px 8px;
    font-size: 11px;
  }
  .total-row td {
    background: #e0f2fe;
    border-top: 1.5px solid #0284c7;
    border-bottom: 2px solid #0284c7;
    padding: 9px 8px;
    font-weight: 800;
    color: #0f172a;
  }
  .bottom-grid {
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 28px;
    margin-top: 22px;
  }
  .totals-box {
    font-size: 12px;
    line-height: 2;
  }
  .totals-row {
    display: flex;
    justify-content: space-between;
  }
  .totals-label {
    color: #0284c7;
    font-weight: 700;
    font-size: 11px;
    text-transform: uppercase;
  }
  .note-box {
    margin-top: 26px;
    padding-top: 12px;
    border-top: 1px solid #e2e8f0;
    font-size: 11px;
    color: #475569;
  }
  @media print {
    body { background: #fff; padding: 12mm 14mm; }
    .page { box-shadow: none; padding: 0; margin: 0 auto; max-width: 100%; }
    .no-print { display: none !important; }
  }
`;function r(e,t){if(!e.length)return!1;let r=window.open("","_blank","width=960,height=1000");if(!r)return!1;let n=`${window.location.origin}/logo.png`,o=e.map((a,r)=>(function(e,t,a,r=!1){let n=!!e.is_inter_state,o=e.items||[],s=new Map;o.forEach(e=>{let t=Number(e.gst_rate??0),i=s.get(t)||{taxable:0,cgst:0,sgst:0,igst:0,total:0};i.taxable+=Number(e.taxable_amount||0),i.cgst+=Number(e.cgst_amount||0),i.sgst+=Number(e.sgst_amount||0),i.igst+=Number(e.igst_amount||0),i.total+=Number(e.total_amount||0),s.set(t,i)});let d=o.map((e,i)=>`
      <tr>
        <td style="text-align:center;color:#64748b;">${i+1}</td>
        <td>
          <div style="font-weight:700;color:#0f172a;">${e.name}</div>
          ${e.weight?`<div style="font-size:11px;color:#64748b;margin-top:2px;">Pack Size: ${e.weight}</div>`:""}
        </td>
        <td style="text-align:center;font-family:monospace;color:#334155;">${e.hsn||t.default_hsn||"0910"}</td>
        <td style="text-align:center;font-weight:600;">${Number(e.quantity).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(e.rate).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(e.taxable_amount).toFixed(2)}</td>
        ${n?`<td style="text-align:right;">
                <div>₹${Number(e.igst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(e.igst_rate).toFixed(2)}%</div>
              </td>`:`<td style="text-align:right;">
                <div>₹${Number(e.cgst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(e.cgst_rate).toFixed(2)}%</div>
              </td>
              <td style="text-align:right;">
                <div>₹${Number(e.sgst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(e.sgst_rate).toFixed(2)}%</div>
              </td>`}
        <td style="text-align:right;font-weight:700;color:#0f172a;">₹${Number(e.total_amount).toFixed(2)}</td>
      </tr>`).join(""),l=Array.from(s.entries()).map(([e,t])=>`
      <tr class="slab-row">
        <td></td>
        <td></td>
        <td style="text-align:center;color:#475569;font-weight:600;">@${e}%</td>
        <td></td>
        <td></td>
        <td style="text-align:right;font-weight:600;">₹${t.taxable.toFixed(2)}</td>
        ${n?`<td style="text-align:right;font-weight:600;">₹${t.igst.toFixed(2)}</td>`:`<td style="text-align:right;font-weight:600;">₹${t.cgst.toFixed(2)}</td>
               <td style="text-align:right;font-weight:600;">₹${t.sgst.toFixed(2)}</td>`}
        <td style="text-align:right;font-weight:700;">₹${t.total.toFixed(2)}</td>
      </tr>`).join(""),c=e.customer_address?"string"==typeof e.customer_address?e.customer_address:`${e.customer_address.street||""}${e.customer_address.landmark?", "+e.customer_address.landmark:""}<br/>${e.customer_address.city||""}, ${e.customer_address.state||""} - ${e.customer_address.pincode||""}`:"",p=Number(e.grand_total||0),g=Math.round(p),m=i(g-p),x="paid"===e.payment_status;return`
        <div class="page${r?" page-break":""}">
          <!-- Header -->
          <div class="top-bar">
            <div class="brand-wrap">
              <img src="${a}" alt="${t.company_name||"RNRFoods"}" style="width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid #e2e8f0;background:#fff;padding:3px;" />
              <div>
                <div class="brand-title">${t.company_name||"RNRFoods"}</div>
                <div style="font-size:11px;color:#64748b;">Pure & Authentic Spices</div>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;color:#64748b;font-weight:600;">Original for Recipient</div>
              <div class="inv-title">INVOICE ${e.invoice_number||e.id}</div>
              <div style="margin-top:4px;font-size:11.5px;color:#334155;">
                <div><strong>Date:</strong> ${new Date(e.invoice_date||e.created_at).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</div>
                ${e.due_date?`<div><strong>Due Date:</strong> ${new Date(e.due_date).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</div>`:""}
                ${e.po_number?`<div><strong>P.O. No:</strong> ${e.po_number}</div>`:""}
                ${e.order_id?`<div><strong>Order Ref:</strong> #${e.order_id}</div>`:""}
              </div>
            </div>
          </div>

          <!-- 3-Column Party & Supply Details -->
          <div class="info-grid">
            <div>
              <div class="info-label">From</div>
              <div style="font-weight:700;color:#0f172a;">${t.company_name||"RNRFoods"}</div>
              <div style="color:#475569;margin-top:2px;">${t.address||""}</div>
              ${t.phone?`<div style="color:#475569;">Ph: ${t.phone}</div>`:""}
              ${t.email?`<div style="color:#475569;">${t.email}</div>`:""}
              ${t.gstin?`<div style="margin-top:4px;"><strong>GSTIN:</strong> ${t.gstin}</div>`:""}
              ${t.fssai_number?`<div><strong>FSSAI:</strong> ${t.fssai_number}</div>`:""}
            </div>

            <div>
              <div class="info-label">Bill To / Ship To</div>
              <div style="font-weight:700;color:#0f172a;">${e.customer_name||""}</div>
              ${c?`<div style="color:#475569;margin-top:2px;">${c}</div>`:""}
              <div style="color:#475569;">Ph: ${e.customer_phone||""}</div>
              ${e.customer_email?`<div style="color:#475569;">${e.customer_email}</div>`:""}
              <div style="margin-top:4px;"><strong>Place of Supply:</strong> ${e.customer_state||t.state||"Maharashtra"}</div>
              ${e.customer_gstin?`<div><strong>GSTIN:</strong> ${e.customer_gstin}</div>`:""}
            </div>

            <div>
              <div class="info-label">Dispatch & Tax Info</div>
              <div><strong>Supply:</strong> ${n?"Inter-State (IGST)":"Intra-State (CGST + SGST)"}</div>
              <div><strong>Tax Mode:</strong> ${!1!==e.tax_inclusive?"MRP Inclusive":"Tax Exclusive"}</div>
              ${e.payment_mode?`<div><strong>Mode:</strong> ${e.payment_mode}</div>`:""}
              ${e.reverse_charge?"<div><strong>Reverse Charge:</strong> Yes</div>":""}
              ${e.waybill_no?`<div><strong>Waybill No:</strong> ${e.waybill_no}</div>`:""}
              ${e.vehicle_no?`<div><strong>Vehicle No:</strong> ${e.vehicle_no}</div>`:""}
              ${e.shipping_method?`<div><strong>Shipping:</strong> ${e.shipping_method}</div>`:""}
              <div style="margin-top:6px;">
                <span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:10.5px;font-weight:700;text-transform:uppercase;${x?"background:#dcfce7;color:#166534;":"background:#fef3c7;color:#92400e;"}">
                  ${e.payment_status||"unpaid"}
                </span>
              </div>
              ${e.notes?`<div style="margin-top:6px;font-size:11px;color:#475569;"><strong>Note:</strong> ${e.notes}</div>`:""}
            </div>
          </div>

          <!-- Items Table -->
          <table>
            <thead>
              <tr>
                <th style="text-align:center;width:30px;">No</th>
                <th>Product / Item</th>
                <th style="text-align:center;">HSN</th>
                <th style="text-align:center;">Qty</th>
                <th style="text-align:right;">Unit Price</th>
                <th style="text-align:right;">Taxable</th>
                ${n?'<th style="text-align:right;">IGST</th>':'<th style="text-align:right;">CGST</th><th style="text-align:right;">SGST</th>'}
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${d}
              ${Number(e.delivery_charge||0)>0?`<tr>
                      <td></td>
                      <td style="font-weight:600;color:#334155;">Shipping & Packaging</td>
                      <td></td>
                      <td></td>
                      <td style="text-align:right;">₹${Number(e.delivery_charge).toFixed(2)}</td>
                      <td style="text-align:right;">₹${Number(e.delivery_charge).toFixed(2)}</td>
                      ${n?"<td></td>":"<td></td><td></td>"}
                      <td style="text-align:right;font-weight:600;">₹${Number(e.delivery_charge).toFixed(2)}</td>
                    </tr>`:""}
              ${l}
              <tr class="total-row">
                <td colspan="5" style="text-align:right;text-transform:uppercase;font-size:11px;color:#0284c7;">Total</td>
                <td style="text-align:right;">₹${Number(e.taxable_total||0).toFixed(2)}</td>
                ${n?`<td style="text-align:right;">₹${Number(e.igst_total||0).toFixed(2)}</td>`:`<td style="text-align:right;">₹${Number(e.cgst_total||0).toFixed(2)}</td>
                       <td style="text-align:right;">₹${Number(e.sgst_total||0).toFixed(2)}</td>`}
                <td style="text-align:right;">₹${p.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <!-- Bottom Summary (never splits across pages) -->
          <div class="summary-block">
          <div class="bottom-grid">
            <div>
              <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:700;">Total in Words</div>
              <div style="font-weight:700;color:#0f172a;margin-top:3px;font-size:12.5px;">
                ₹ ${function(e){if(!e||e<=0)return"Zero Rupees Only";let t=["","One ","Two ","Three ","Four ","Five ","Six ","Seven ","Eight ","Nine ","Ten ","Eleven ","Twelve ","Thirteen ","Fourteen ","Fifteen ","Sixteen ","Seventeen ","Eighteen ","Nineteen "],i=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"],a=e=>e<20?t[e]:i[Math.floor(e/10)]+(e%10!=0?" "+t[e%10]:""),r=e=>{let t="",i=Math.floor(e/1e7),n=Math.floor((e-=1e7*i)/1e5),o=Math.floor((e-=1e5*n)/1e3),s=Math.floor((e-=1e3*o)/100);return e-=100*s,i>0&&(t+=r(i)+" Crore "),n>0&&(t+=a(n)+" Lakh "),o>0&&(t+=a(o)+" Thousand "),s>0&&(t+=a(s)+" Hundred "),e>0&&(t+=(""!==t?"and ":"")+a(e)),t.trim()},n=Math.round(100*e)/100,o=Math.floor(n),s=Math.round((n-o)*100),d=r(o)+" Rupees";return s>0&&(d+=" and "+r(s)+" Paise"),(d+" Only").replace(/\s+/g," ")}(g)}
              </div>

              ${t.bank_name||t.upi_id?`<div style="margin-top:14px;padding:10px 12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;font-size:11px;">
                      <div style="font-weight:700;color:#0284c7;text-transform:uppercase;font-size:10px;margin-bottom:3px;">Bank / UPI Payment Details</div>
                      ${t.bank_name?`<div>${t.bank_name} • A/C: <strong>${t.account_number}</strong> • IFSC: <strong>${t.ifsc_code}</strong></div>`:""}
                      ${t.upi_id?`<div>UPI ID: <strong>${t.upi_id}</strong></div>`:""}
                    </div>`:""}

              <div style="margin-top:26px;">
                <div style="font-size:10.5px;font-weight:700;color:#0284c7;text-transform:uppercase;">Authorized Signatory</div>
                <div style="margin-top:32px;width:180px;border-top:1px solid #94a3b8;padding-top:4px;font-size:11px;color:#475569;">
                  For ${t.company_name||"RNRFoods"}
                </div>
              </div>
            </div>

            <div class="totals-box">
              <div class="totals-row">
                <span class="totals-label">Total Before Tax</span>
                <span>₹${Number(e.taxable_total||0).toFixed(2)}</span>
              </div>
              ${n?`<div class="totals-row"><span class="totals-label">IGST</span><span>₹${Number(e.igst_total||0).toFixed(2)}</span></div>`:`<div class="totals-row"><span class="totals-label">CGST</span><span>₹${Number(e.cgst_total||0).toFixed(2)}</span></div>
                     <div class="totals-row"><span class="totals-label">SGST</span><span>₹${Number(e.sgst_total||0).toFixed(2)}</span></div>`}
              <div class="totals-row">
                <span class="totals-label">Total Tax Amount</span>
                <span>₹${Number(e.tax_total||0).toFixed(2)}</span>
              </div>
              ${Number(e.discount_amount||0)>0?`<div class="totals-row" style="color:#16a34a;"><span>DISCOUNT</span><span>(-) ₹${Number(e.discount_amount).toFixed(2)}</span></div>`:""}
              ${Number(e.delivery_charge||0)>0?`<div class="totals-row"><span class="totals-label">Delivery Charge</span><span>₹${Number(e.delivery_charge).toFixed(2)}</span></div>`:""}
              ${Math.abs(m)>0?`<div class="totals-row"><span class="totals-label">Rounded Off</span><span>${m>=0?"+":""}₹${m.toFixed(2)}</span></div>`:""}
              <div class="totals-row" style="border-top:2px solid #0284c7;padding-top:6px;margin-top:6px;font-size:15px;font-weight:800;color:#0f172a;">
                <span style="color:#0284c7;">TOTAL AMOUNT</span>
                <span>₹${g.toLocaleString("en-IN")}.00</span>
              </div>
              <div class="totals-row" style="font-size:13px;font-weight:700;color:${x?"#166534":"#0f172a"};">
                <span class="totals-label">${x?"Amount Paid":"Amount Due"}</span>
                <span>₹${x?"0.00":`${g.toLocaleString("en-IN")}.00`}</span>
              </div>
            </div>
          </div>

          <div class="note-box">
            ${e.remarks?`<div style="margin-bottom:6px;"><strong style="color:#0284c7;text-transform:uppercase;font-size:10px;">Remarks:</strong> ${e.remarks}</div>`:""}
            <strong style="color:#0284c7;text-transform:uppercase;font-size:10px;">Note / Terms & Conditions:</strong><br/>
            ${e.terms||t.terms||"Thank you for your business."}
          </div>
          </div>
        </div>
  `})(a,t,n,r<e.length-1)).join("\n"),s=1===e.length?`Tax Invoice ${e[0].invoice_number||e[0].id}`:`Tax Invoices (${e.length} Bills)`;return r.document.write(`
    <html>
      <head>
        <title>${s}</title>
        <style>${a}</style>
      </head>
      <body>
        <div class="no-print" style="max-width:820px;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="font-size:12px;font-weight:600;color:#475569;">
            ${1===e.length?"1 Tax Invoice ready":`${e.length} Tax Invoices ready — click Print / Save as PDF to export all in 1 PDF`}
          </div>
          <button onclick="window.print()" style="padding:10px 20px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">Print / Save as PDF</button>
        </div>
        ${o}
      </body>
    </html>
  `),r.document.close(),!0}async function n(e){return o([e],e.settings)}async function o(e,i){if(!e||0===e.length)return!1;let a=window.open("","_blank","width=950,height=1000");if(!a)return!1;let r=window.location.origin,n=await Promise.all(e.map(e=>{let i=r?`${r}/box/${e.orderId}`:`RNR-BOX:${e.orderId}`;return t.default.toDataURL(i,{width:240,margin:1,errorCorrectionLevel:"L"})})),o=e.map((e,t)=>{let a=e.address?"string"==typeof e.address?e.address:`${e.address.street||""}${e.address.landmark?", "+e.address.landmark:""}<br/>${e.address.city||""}, ${e.address.state||""} - <strong>${e.address.pincode||""}</strong>`:"",o=(e.items||[]).reduce((e,t)=>e+(Number(t.quantity)||1),0),s="cod"===e.paymentStatus,d=e.createdAt?new Date(e.createdAt).toLocaleDateString("en-IN"):new Date().toLocaleDateString("en-IN"),l=n[t];return`
        <div class="label">
          <!-- Top Payment & Order Banner -->
          <div class="pay-bar">
            <div style="font-weight:800;font-size:11.5px;">
              ${s?`COD COLLECT AMOUNT: Rs. ${Number(e.totalAmount||0).toFixed(2)}`:`PREPAID ORDER • VALUE: Rs. ${Number(e.totalAmount||0).toFixed(2)}`}
            </div>
            <div style="font-family:monospace;font-weight:800;font-size:11px;">#${e.orderId}</div>
          </div>

          <!-- Delivery Address + Box QR -->
          <div class="sec">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div style="flex:1;min-width:0;">
                <div class="lbl-head">DELIVERY ADDRESS (TO):</div>
                <div style="font-size:15px;font-weight:800;color:#000;">${e.customerName}</div>
                <div style="font-size:12px;line-height:1.4;margin-top:3px;">${a}</div>
                <div style="font-size:12.5px;font-weight:800;margin-top:4px;">Ph: ${e.phone}</div>
                ${e.notes?`<div style="font-size:10.5px;background:#f3f4f6;padding:4px 7px;margin-top:5px;border-left:2.5px solid #111;"><strong>Note:</strong> ${e.notes}</div>`:""}
              </div>
              <div style="display:flex;flex-direction:column;gap:4px;align-items:center;flex-shrink:0;">
                <img src="${l}" alt="Order QR" style="width:108px;height:108px;border:1px solid #ddd;padding:3px;background:#fff;image-rendering:pixelated;" />
                <div style="font-size:8px;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;text-align:center;">
                  SCAN FOR ITEMS &amp; DISPATCH
                </div>
              </div>
            </div>
          </div>

          <!-- Sold By / Seller Details -->
          <div class="sec" style="font-size:10.5px;line-height:1.35;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <img src="${r?`${r}/logo.png`:"/logo.png"}" alt="Logo" style="width:28px;height:28px;object-fit:contain;border-radius:4px;" />
                <div>
                  <div><strong>Sold By / Ship From:</strong> ${i.company_name||"RNR Foods"}</div>
                  <div>${i.address||""}${i.phone?` • Ph: ${i.phone}`:""}</div>
                </div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div class="surface-box">
                  <div style="font-size:9px;font-weight:800;letter-spacing:0.6px;">SURFACE</div>
                  <div style="font-size:8px;border-top:1px solid #111;margin-top:2px;padding-top:2px;">${s?"COD":"PREPAID"}</div>
                </div>
              </div>
            </div>
            <div style="display:flex;gap:12px;margin-top:3px;">
              ${i.gstin?`<span><strong>GSTIN:</strong> ${i.gstin}</span>`:""}
              ${i.fssai_number?`<span><strong>FSSAI:</strong> ${i.fssai_number}</span>`:""}
            </div>
          </div>

          <!-- Compact Summary (Full Item List inside QR) -->
          <div class="sec" style="background:#f9fafb;display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:700;">
            <span>Total Units in Box: ${o} pcs (${(e.items||[]).length} SKUs)</span>
            <span style="font-size:9.5px;color:#444;">Full list inside QR</span>
          </div>

          <!-- Footer Meta & Declaration -->
          <div class="foot">
            <div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:700;margin-bottom:2px;">
              <span>Order ID: #${e.orderId}</span>
              <span>Date: ${d}</span>
            </div>
            <div style="font-size:8.5px;color:#444;">
              Customer Self Declaration: The goods sold are intended for end user consumption. Not for resale.
            </div>
            <div style="text-align:right;font-size:9.5px;font-weight:800;margin-top:3px;">
              Ordered Through: ${i.company_name||"RNR Foods"}
            </div>
          </div>
        </div>
      `}).join("");return a.document.write(`
    <html>
      <head>
        <title>Delivery Labels (${e.length})</title>
        <style>
          @page { size: A4 portrait; margin: 0; }
          * { box-sizing: border-box; }
          body { font-family: Arial, sans-serif; margin: 0; padding: 14px; background: #fff; color: #111; }
          .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #ddd; }
          .grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 6mm;
            align-content: start;
          }
          .grid .label {
            border: 1.5px dashed #111;
            display: flex;
            flex-direction: column;
            break-inside: avoid;
            page-break-inside: avoid;
            background: #fff;
            overflow: hidden;
          }
          .grid.thermal { grid-template-columns: 1fr; max-width: 105mm; margin: 0 auto; }
          .grid.thermal .label { page-break-after: always; }
          .pay-bar {
            background: #e5e7eb;
            border-bottom: 1.5px solid #111;
            padding: 6px 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .sec { padding: 7px 10px; border-bottom: 1px solid #111; }
          .lbl-head { font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 2px; }
          .surface-box {
            border: 1.5px solid #111;
            padding: 3px 7px;
            text-align: center;
            flex-shrink: 0;
          }
          .items-tbl { width: 100%; border-collapse: collapse; font-size: 10px; border-bottom: 1px solid #111; }
          .items-tbl th { background: #f3f4f6; text-align: left; padding: 4px 10px; border-bottom: 1px solid #111; font-size: 9.5px; }
          .items-tbl td { padding: 3.5px 10px; border-bottom: 1px solid #e5e7eb; }
          .foot { padding: 6px 10px; background: #fafafa; margin-top: auto; }
          .btn { padding: 8px 14px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer; border: 1px solid #111; background: #fff; color: #111; }
          .btn.primary { background: #111; color: #fff; }
          @media print {
            .no-print { display: none !important; }
            body { padding: 8mm; }
          }
        </style>
      </head>
      <body>
        <div class="toolbar no-print">
          <div style="font-size:13px;font-weight:700;">${e.length} Delivery Slip${e.length>1?"s":""} (4 per A4 Sheet)</div>
          <div style="display:flex;gap:8px;">
            <button class="btn" onclick="document.getElementById('lblGrid').classList.remove('thermal')">A4 Sheet (4 Labels / Page)</button>
            <button class="btn" onclick="document.getElementById('lblGrid').classList.add('thermal')">Thermal (1 / Page)</button>
            <button class="btn primary" onclick="window.print()">Print All (${e.length})</button>
          </div>
        </div>
        <div id="lblGrid" class="grid">
          ${o}
        </div>
      </body>
    </html>
  `),a.document.close(),!0}e.s(["a",0,{company_name:"RNRFoods",gstin:"",fssai_number:"",state:"Karnataka",address:"RS No 763B, Plot No 4 Manjunatha Nelya, Shabari nagar, A Block, RANEBENNUR-581 115.",phone:"",email:"rnrfoods.vd@gmail.com",default_hsn:"0910",default_gst_rate:5,tax_inclusive:!0,invoice_prefix:"INV-",bank_name:"",account_number:"",ifsc_code:"",upi_id:"",terms:"Thank you for your business. Goods once sold will not be taken back."},"b",0,function(e){let t=(e.companyState||"Maharashtra").trim().toLowerCase(),a=(e.customerState||t).trim().toLowerCase(),r=!!(a&&t&&a!==t),n=!1!==e.taxInclusive,o=e.defaultHsn||"0910",s=Number(e.defaultGstRate??5),d=e.items.map(e=>{let t=Math.max(1,Number(e.quantity)||1),a=Math.max(0,Number(e.rate)||0),d=Number(e.gst_rate??s),l=i(t*a),c=0,p=0,g=0;n?(c=d>0?i(l/(1+d/100)):l,p=i(l-c),g=l):(p=i((c=l)*d/100),g=i(c+p));let m=r?0:i(p/2),x=r?0:i(p-m),u=r?p:0;return{name:e.name,weight:e.weight||"",hsn:e.hsn||o,quantity:t,rate:a,gst_rate:d,taxable_amount:c,cgst_rate:r?0:d/2,cgst_amount:m,sgst_rate:r?0:d/2,sgst_amount:x,igst_rate:r?d:0,igst_amount:u,total_amount:g}}),l=i(d.reduce((e,t)=>e+t.taxable_amount,0)),c=i(d.reduce((e,t)=>e+t.cgst_amount,0)),p=i(d.reduce((e,t)=>e+t.sgst_amount,0)),g=i(d.reduce((e,t)=>e+t.igst_amount,0)),m=i(c+p+g),x=i(d.reduce((e,t)=>e+t.total_amount,0)),u=i(Math.max(0,Number(e.discountAmount)||0)),f=i(Math.max(0,Number(e.deliveryCharge)||0)),h=i(Math.max(0,x-u+f));return{is_inter_state:r,tax_inclusive:n,items:d,taxable_total:l,cgst_total:c,sgst_total:p,igst_total:g,tax_total:m,discount_amount:u,delivery_charge:f,grand_total:h}},"T",0,o,"E",0,r,"d",0,n,"K",0,function(e,t){return r([e],t)}])},68553,e=>{"use strict";let t=(0,e.i(75254).f)("camera",[["path",{d:"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z",key:"18u6gg"}],["circle",{cx:"12",cy:"13",r:"3",key:"1vg3eu"}]]);e.s(["f",0,t],68553)},63209,e=>{"use strict";let t=(0,e.i(75254).f)("circle-alert",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]]);e.s(["f",0,t],63209)},95468,e=>{"use strict";let t=(0,e.i(75254).f)("circle-check",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);e.s(["f",0,t],95468)},19909,e=>{"use strict";let t=(0,e.i(75254).f)("circle-stop",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["rect",{x:"9",y:"9",width:"6",height:"6",rx:"1",key:"1ssd4o"}]]);e.s(["f",0,t],19909)},7233,e=>{"use strict";let t=(0,e.i(75254).f)("plus",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]);e.s(["f",0,t],7233)},23962,e=>{"use strict";let t=(0,e.i(75254).f)("qr-code",[["rect",{width:"5",height:"5",x:"3",y:"3",rx:"1",key:"1tu5fj"}],["rect",{width:"5",height:"5",x:"16",y:"3",rx:"1",key:"1v8r4q"}],["rect",{width:"5",height:"5",x:"3",y:"16",rx:"1",key:"1x03jg"}],["path",{d:"M21 16h-3a2 2 0 0 0-2 2v3",key:"177gqh"}],["path",{d:"M21 21v.01",key:"ents32"}],["path",{d:"M12 7v3a2 2 0 0 1-2 2H7",key:"8crl2c"}],["path",{d:"M3 12h.01",key:"nlz23k"}],["path",{d:"M12 3h.01",key:"n36tog"}],["path",{d:"M12 16v.01",key:"133mhm"}],["path",{d:"M16 12h1",key:"1slzba"}],["path",{d:"M21 12v.01",key:"1lwtk9"}],["path",{d:"M12 21v-1",key:"1880an"}]]);e.s(["f",0,t],23962)}]);