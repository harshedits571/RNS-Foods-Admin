(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,73337,e=>{"use strict";var t=e.i(43476),a=e.i(71645),i=e.i(46696),s=e.i(30699),o=e.i(7233),r=e.i(27612),n=e.i(31278),d=e.i(69074),l=e.i(95468),c=e.i(73884),p=e.i(88699),x=e.i(37727),m=e.i(61349),g=e.i(47163),u=e.i(14337);e.s(["default",0,function(){let[e,b]=(0,a.useState)([]),[h,f]=(0,a.useState)([]),[v,y]=(0,a.useState)(!0),[w,N]=(0,a.useState)(!1),[$,_]=(0,a.useState)(null),[j,k]=(0,a.useState)(""),[F,S]=(0,a.useState)(""),[E,A]=(0,a.useState)(""),[C,z]=(0,a.useState)(""),[T,D]=(0,a.useState)(null),[P,I]=(0,a.useState)(""),[R,M]=(0,a.useState)([]),[O,B]=(0,a.useState)(!1),[L,U]=(0,a.useState)(null),[G,q]=(0,a.useState)(!1),V=(0,a.useCallback)(async()=>{y(!0);try{let[e,t]=await Promise.all([fetch("/api/admin/combos"),fetch("/api/admin/products")]),a=await e.json(),i=await t.json();Array.isArray(a)&&b(a),Array.isArray(i)&&f(i)}catch{i.toast.error("Failed to load combo packs")}finally{y(!1)}},[]);(0,a.useEffect)(()=>{V()},[V]);let H=R.reduce((e,t)=>e+(Number(t.unit_price)||0)*(Number(t.quantity)||1),0),K=()=>{_(null),k(""),S(""),A(""),z(""),D(null),I(""),M([])},Q=async e=>{if(e.preventDefault(),0===R.length)return void i.toast.error("Add at least 1 product to this combo pack");N(!0);try{let e=C;T&&(e=await (0,m.f)(T,"combos"));let t={name:j.trim(),slug:(F||(0,g.A)(j)).trim(),description:E.trim(),image_url:e,items:R,regular_price:H,combo_price:Number(P)||H,is_active:!0},a=await fetch($?`/api/admin/combos/${$}`:"/api/admin/combos",{method:$?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)}),s=await a.json();if(!a.ok)throw Error(s.error||"Failed to save combo");i.toast.success($?"Combo pack updated!":"Combo pack created!"),K(),await V()}catch(e){i.toast.error(e?.message||"Failed to save combo")}finally{N(!1)}},X=async e=>{try{if(!(await fetch(`/api/admin/combos/${e.id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({is_active:!e.is_active})})).ok)throw Error();b(t=>t.map(t=>t.id===e.id?{...t,is_active:!e.is_active}:t))}catch{i.toast.error("Failed to update combo")}},W=async()=>{if(L){q(!0);try{if(!(await fetch(`/api/admin/combos/${L}`,{method:"DELETE"})).ok)throw Error();b(e=>e.filter(e=>e.id!==L)),i.toast.success("Combo deleted"),B(!1),U(null)}catch{i.toast.error("Failed to delete combo")}finally{q(!1)}}};return(0,t.jsxs)("div",{className:"space-y-8 max-w-5xl",children:[(0,t.jsxs)("div",{children:[(0,t.jsx)("h1",{className:"font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide",children:"Combo Packs & Bundles"}),(0,t.jsx)("p",{className:"text-sm text-[#707072]",children:"Bundle multiple RNRFoods products together with special combo offer pricing."})]}),(0,t.jsxs)("form",{onSubmit:Q,className:"bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-5",children:[(0,t.jsxs)("div",{className:"flex items-center justify-between pb-3 border-b border-[#F0F0F0]",children:[(0,t.jsxs)("div",{className:"flex items-center gap-2",children:[(0,t.jsx)(s.f,{className:"w-4 h-4 text-[#111111]"}),(0,t.jsx)("h2",{className:"text-sm font-bold uppercase tracking-wider text-[#111111]",children:$?"Edit Combo Pack":"Create New Combo Pack"})]}),$&&(0,t.jsxs)("button",{type:"button",onClick:K,className:"text-xs text-[#707072] hover:text-[#111111] flex items-center gap-1",children:[(0,t.jsx)(x.X,{className:"w-3.5 h-3.5"})," Cancel"]})]}),(0,t.jsxs)("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-4",children:[(0,t.jsxs)("div",{children:[(0,t.jsx)("label",{className:"block text-xs font-bold uppercase text-[#4B4B4D] mb-1",children:"Combo Name *"}),(0,t.jsx)("input",{type:"text",required:!0,value:j,onChange:e=>{k(e.target.value),$||S((0,g.A)(e.target.value))},placeholder:"e.g. Daily Kitchen Spice Combo (5 Packs)",className:"w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"})]}),(0,t.jsxs)("div",{children:[(0,t.jsx)("label",{className:"block text-xs font-bold uppercase text-[#4B4B4D] mb-1",children:"Slug"}),(0,t.jsx)("input",{type:"text",value:F,onChange:e=>S(e.target.value),placeholder:"daily-kitchen-spice-combo",className:"w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-mono"})]})]}),(0,t.jsxs)("div",{children:[(0,t.jsx)("label",{className:"block text-xs font-bold uppercase text-[#4B4B4D] mb-1",children:"Offer Description"}),(0,t.jsx)("textarea",{rows:2,value:E,onChange:e=>A(e.target.value),placeholder:"Save big on our 5 most popular everyday masalas.",className:"w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"})]}),(0,t.jsxs)("div",{className:"space-y-3 p-4 bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl",children:[(0,t.jsxs)("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-2",children:[(0,t.jsxs)("span",{className:"text-xs font-bold uppercase text-[#111111]",children:["Bundled Products (",R.length,")"]}),(0,t.jsxs)("select",{value:"",onChange:e=>(e=>{if(!e)return;let[t,a]=e.split("::"),i=h.find(e=>e.id===t);if(!i)return;let s=i.variants?.[Number(a||0)];M(e=>[...e,{product_id:i.id,product_name:i.name,weight:s?.weight_label||"Standard",quantity:1,unit_price:Number(s?.price||0)}]),!C&&i.images?.[0]&&z(i.images[0])})(e.target.value),className:"px-3 py-2 bg-white border border-[#E5E5E5] rounded-xl text-xs",children:[(0,t.jsx)("option",{value:"",children:"+ Add Product from Catalog"}),h.map(e=>e.variants&&e.variants.length>0?e.variants.map((a,i)=>(0,t.jsxs)("option",{value:`${e.id}::${i}`,children:[e.name," (",a.weight_label,") — ₹",a.price]},`${e.id}::${i}`)):(0,t.jsx)("option",{value:`${e.id}::0`,children:e.name},e.id))]})]}),R.length>0&&(0,t.jsx)("div",{className:"divide-y divide-[#EAEAEA] bg-white rounded-xl border border-[#EAEAEA]",children:R.map((e,a)=>(0,t.jsxs)("div",{className:"px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs",children:[(0,t.jsxs)("div",{children:[(0,t.jsx)("span",{className:"font-semibold text-[#111111]",children:e.product_name})," ",(0,t.jsxs)("span",{className:"text-[#707072]",children:["(",e.weight,")"]})]}),(0,t.jsxs)("div",{className:"flex items-center gap-3",children:[(0,t.jsx)("input",{type:"number",min:1,value:e.quantity,onChange:e=>M(t=>t.map((t,i)=>i===a?{...t,quantity:Math.max(1,Number(e.target.value)||1)}:t)),className:"w-16 px-2 py-1 border border-[#E5E5E5] rounded-lg text-center"}),(0,t.jsxs)("span",{className:"font-semibold w-16 text-right",children:["₹",e.unit_price*e.quantity]}),(0,t.jsx)("button",{type:"button",onClick:()=>M(e=>e.filter((e,t)=>t!==a)),className:"text-[#707072] hover:text-[#D30005]",children:(0,t.jsx)(r.f,{className:"w-4 h-4"})})]})]},a))})]}),(0,t.jsxs)("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-4 items-end",children:[(0,t.jsxs)("div",{className:"p-3 bg-[#F5F5F5] rounded-xl text-xs",children:[(0,t.jsx)("span",{className:"text-[#707072] block",children:"Regular Total Value"}),(0,t.jsxs)("span",{className:"text-lg font-bold text-[#111111]",children:["₹",H]})]}),(0,t.jsxs)("div",{children:[(0,t.jsx)("label",{className:"block text-xs font-bold uppercase text-[#4B4B4D] mb-1",children:"Combo Offer Price (₹) *"}),(0,t.jsx)("input",{type:"number",required:!0,min:1,value:P,onChange:e=>I(e.target.value),placeholder:String(H||499),className:"w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"})]}),(0,t.jsxs)("div",{children:[(0,t.jsx)("label",{className:"block text-xs font-bold uppercase text-[#4B4B4D] mb-1",children:"Combo Image"}),(0,t.jsxs)("div",{className:"flex gap-2",children:[(0,t.jsxs)("label",{className:"inline-flex items-center gap-1.5 px-3 py-2.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] rounded-xl text-xs font-semibold cursor-pointer shrink-0",children:[(0,t.jsx)(d.f,{className:"w-3.5 h-3.5"}),(0,t.jsx)("span",{children:T?"Selected":"Upload"}),(0,t.jsx)("input",{type:"file",accept:"image/*",onChange:e=>D(e.target.files?.[0]||null),className:"hidden"})]}),(0,t.jsx)("input",{type:"text",value:C,onChange:e=>z(e.target.value),placeholder:"Or paste URL",className:"w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"})]})]})]}),(0,t.jsx)("div",{className:"flex justify-end",children:(0,t.jsxs)("button",{type:"submit",disabled:w,className:"inline-flex items-center gap-2 px-6 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl",children:[w?(0,t.jsx)(n.f,{className:"w-4 h-4 animate-spin"}):(0,t.jsx)(o.f,{className:"w-4 h-4"}),(0,t.jsx)("span",{children:$?"Update Combo Pack":"Create Combo Pack"})]})})]}),(0,t.jsxs)("div",{className:"bg-white border border-[#EAEAEA] rounded-2xl overflow-hidden",children:[(0,t.jsx)("div",{className:"px-6 py-4 border-b border-[#EAEAEA]",children:(0,t.jsxs)("h2",{className:"text-sm font-bold uppercase tracking-wider text-[#111111]",children:["All Combo Packs (",e.length,")"]})}),v?(0,t.jsx)("div",{className:"flex justify-center py-12",children:(0,t.jsx)(n.f,{className:"w-6 h-6 animate-spin text-[#111111]"})}):0===e.length?(0,t.jsx)("p",{className:"text-xs text-[#707072] p-8 text-center",children:"No combo packs created yet."}):(0,t.jsx)("div",{className:"divide-y divide-[#F0F0F0]",children:e.map(e=>{let a=Math.max(0,e.regular_price-e.combo_price);return(0,t.jsxs)("div",{className:"p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",children:[(0,t.jsxs)("div",{className:"space-y-1",children:[(0,t.jsxs)("div",{className:"flex items-center gap-2.5",children:[(0,t.jsx)("span",{className:"text-sm font-bold text-[#111111]",children:e.name}),(0,t.jsxs)("span",{className:"text-xs font-semibold text-[#007D48]",children:["₹",e.combo_price," ",(0,t.jsxs)("span",{className:"line-through text-[#707072] font-normal",children:["₹",e.regular_price]}),a>0&&` (Save ₹${a})`]})]}),(0,t.jsxs)("p",{className:"text-xs text-[#707072]",children:["Includes:"," ",(e.items||[]).map(e=>`${e.product_name} (${e.weight}) \xd7 ${e.quantity}`).join(", ")]})]}),(0,t.jsxs)("div",{className:"flex items-center gap-2",children:[(0,t.jsx)("button",{type:"button",onClick:()=>X(e),className:`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border ${e.is_active?"bg-emerald-50 text-[#007D48] border-emerald-200":"bg-gray-50 text-[#707072] border-gray-200"}`,children:e.is_active?(0,t.jsxs)(t.Fragment,{children:[(0,t.jsx)(l.f,{className:"w-3.5 h-3.5"})," Active"]}):(0,t.jsxs)(t.Fragment,{children:[(0,t.jsx)(c.f,{className:"w-3.5 h-3.5"})," Paused"]})}),(0,t.jsx)("button",{type:"button",onClick:()=>{_(e.id),k(e.name),S(e.slug),A(e.description||""),z(e.image_url||""),I(String(e.combo_price)),M(e.items||[])},className:"p-2 text-[#707072] hover:text-[#111111] hover:bg-[#F5F5F5] rounded-xl",children:(0,t.jsx)(p.f,{className:"w-4 h-4"})}),(0,t.jsx)("button",{type:"button",onClick:()=>{U(e.id),B(!0)},className:"p-2 text-[#707072] hover:text-[#D30005] hover:bg-red-50 rounded-xl",children:(0,t.jsx)(r.f,{className:"w-4 h-4"})})]})]},e.id)})})]}),(0,t.jsx)(u.f,{isOpen:O,onCancel:()=>{G||(B(!1),U(null))},onConfirm:W,title:"Delete Combo Pack",description:"Are you sure you want to delete this combo pack?",isDeleting:G})]})}])},14337,e=>{"use strict";var t=e.i(43476),a=e.i(27612),i=e.i(37727),s=e.i(78894);e.s(["f",0,function({isOpen:e,onConfirm:o,onCancel:r,title:n="Delete Item",description:d="Are you sure you want to delete this? This action cannot be undone.",isDeleting:l=!1}){return e?(0,t.jsxs)("div",{className:"fixed inset-0 z-[60] flex items-center justify-center p-4",children:[(0,t.jsx)("div",{className:"absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity",onClick:l?void 0:r}),(0,t.jsxs)("div",{className:"relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 z-10 border border-[#EAEAEA] animate-in fade-in zoom-in-95 duration-200",children:[(0,t.jsx)("button",{onClick:r,disabled:l,className:"absolute top-4 right-4 p-1.5 rounded-lg text-[#707072] hover:text-[#111111] hover:bg-[#F5F5F5] transition disabled:opacity-40",children:(0,t.jsx)(i.X,{className:"w-4 h-4"})}),(0,t.jsx)("div",{className:"flex items-center justify-center w-12 h-12 bg-red-50 text-[#D30005] rounded-2xl mb-4 mx-auto border border-red-100",children:(0,t.jsx)(s.f,{className:"w-6 h-6"})}),(0,t.jsxs)("div",{className:"text-center mb-6",children:[(0,t.jsx)("h3",{className:"text-base font-bold text-[#111111] mb-1.5",children:n}),(0,t.jsx)("p",{className:"text-xs text-[#707072] leading-relaxed",children:d})]}),(0,t.jsxs)("div",{className:"flex gap-2.5",children:[(0,t.jsx)("button",{type:"button",onClick:r,disabled:l,className:"flex-1 px-4 py-2.5 border border-[#E5E5E5] text-[#111111] text-xs font-semibold rounded-xl hover:bg-[#F5F5F5] transition disabled:opacity-50 disabled:cursor-not-allowed",children:"Cancel"}),(0,t.jsx)("button",{type:"button",onClick:o,disabled:l,className:"flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#D30005] hover:bg-[#780700] text-white text-xs font-semibold rounded-xl shadow-sm transition disabled:opacity-70 disabled:cursor-not-allowed btn-press-active",children:l?(0,t.jsxs)(t.Fragment,{children:[(0,t.jsxs)("svg",{className:"w-3.5 h-3.5 animate-spin text-white",xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",children:[(0,t.jsx)("circle",{className:"opacity-25",cx:"12",cy:"12",r:"10",stroke:"currentColor",strokeWidth:"4"}),(0,t.jsx)("path",{className:"opacity-75",fill:"currentColor",d:"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"})]}),(0,t.jsx)("span",{children:"Deleting..."})]}):(0,t.jsxs)(t.Fragment,{children:[(0,t.jsx)(a.f,{className:"w-3.5 h-3.5"}),(0,t.jsx)("span",{children:"Delete"})]})})]})]})]}):null}])},61349,e=>{"use strict";e.i(36180),e.i(61086);var t=e.i(27215),a=e.i(33842);async function i(e,i){let s=e.name.split(".").pop()||"jpg",o=`${i}/${Date.now()}-${Math.random().toString(36).slice(2)}.${s}`,r=(0,t.C)(a.g,o);return await (0,t.u)(r,e,{contentType:e.type}),(0,t.k)(r)}e.i(39685),e.s(["f",0,i])},39685,e=>{"use strict";var t=e.i(73134);let a=e=>Math.round((e+Number.EPSILON)*100)/100,i=`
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
`;function s(e,t){if(!e.length)return!1;let s=window.open("","_blank","width=960,height=1000");if(!s)return!1;let o=`${window.location.origin}/logo.png`,r=e.map((i,s)=>(function(e,t,i,s=!1){let o=!!e.is_inter_state,r=e.items||[],n=new Map;r.forEach(e=>{let t=Number(e.gst_rate??0),a=n.get(t)||{taxable:0,cgst:0,sgst:0,igst:0,total:0};a.taxable+=Number(e.taxable_amount||0),a.cgst+=Number(e.cgst_amount||0),a.sgst+=Number(e.sgst_amount||0),a.igst+=Number(e.igst_amount||0),a.total+=Number(e.total_amount||0),n.set(t,a)});let d=r.map((e,a)=>`
      <tr>
        <td style="text-align:center;color:#64748b;">${a+1}</td>
        <td>
          <div style="font-weight:700;color:#0f172a;">${e.name}</div>
          ${e.weight?`<div style="font-size:11px;color:#64748b;margin-top:2px;">Pack Size: ${e.weight}</div>`:""}
        </td>
        <td style="text-align:center;font-family:monospace;color:#334155;">${e.hsn||t.default_hsn||"0910"}</td>
        <td style="text-align:center;font-weight:600;">${Number(e.quantity).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(e.rate).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(e.taxable_amount).toFixed(2)}</td>
        ${o?`<td style="text-align:right;">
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
      </tr>`).join(""),l=Array.from(n.entries()).map(([e,t])=>`
      <tr class="slab-row">
        <td></td>
        <td></td>
        <td style="text-align:center;color:#475569;font-weight:600;">@${e}%</td>
        <td></td>
        <td></td>
        <td style="text-align:right;font-weight:600;">₹${t.taxable.toFixed(2)}</td>
        ${o?`<td style="text-align:right;font-weight:600;">₹${t.igst.toFixed(2)}</td>`:`<td style="text-align:right;font-weight:600;">₹${t.cgst.toFixed(2)}</td>
               <td style="text-align:right;font-weight:600;">₹${t.sgst.toFixed(2)}</td>`}
        <td style="text-align:right;font-weight:700;">₹${t.total.toFixed(2)}</td>
      </tr>`).join(""),c=e.customer_address?"string"==typeof e.customer_address?e.customer_address:`${e.customer_address.street||""}${e.customer_address.landmark?", "+e.customer_address.landmark:""}<br/>${e.customer_address.city||""}, ${e.customer_address.state||""} - ${e.customer_address.pincode||""}`:"",p=Number(e.grand_total||0),x=Math.round(p),m=a(x-p),g="paid"===e.payment_status;return`
        <div class="page${s?" page-break":""}">
          <!-- Header -->
          <div class="top-bar">
            <div class="brand-wrap">
              <img src="${i}" alt="${t.company_name||"RNRFoods"}" style="width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid #e2e8f0;background:#fff;padding:3px;" />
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
              <div><strong>Supply:</strong> ${o?"Inter-State (IGST)":"Intra-State (CGST + SGST)"}</div>
              <div><strong>Tax Mode:</strong> ${!1!==e.tax_inclusive?"MRP Inclusive":"Tax Exclusive"}</div>
              ${e.payment_mode?`<div><strong>Mode:</strong> ${e.payment_mode}</div>`:""}
              ${e.reverse_charge?"<div><strong>Reverse Charge:</strong> Yes</div>":""}
              ${e.waybill_no?`<div><strong>Waybill No:</strong> ${e.waybill_no}</div>`:""}
              ${e.vehicle_no?`<div><strong>Vehicle No:</strong> ${e.vehicle_no}</div>`:""}
              ${e.shipping_method?`<div><strong>Shipping:</strong> ${e.shipping_method}</div>`:""}
              <div style="margin-top:6px;">
                <span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:10.5px;font-weight:700;text-transform:uppercase;${g?"background:#dcfce7;color:#166534;":"background:#fef3c7;color:#92400e;"}">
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
                ${o?'<th style="text-align:right;">IGST</th>':'<th style="text-align:right;">CGST</th><th style="text-align:right;">SGST</th>'}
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
                      ${o?"<td></td>":"<td></td><td></td>"}
                      <td style="text-align:right;font-weight:600;">₹${Number(e.delivery_charge).toFixed(2)}</td>
                    </tr>`:""}
              ${l}
              <tr class="total-row">
                <td colspan="5" style="text-align:right;text-transform:uppercase;font-size:11px;color:#0284c7;">Total</td>
                <td style="text-align:right;">₹${Number(e.taxable_total||0).toFixed(2)}</td>
                ${o?`<td style="text-align:right;">₹${Number(e.igst_total||0).toFixed(2)}</td>`:`<td style="text-align:right;">₹${Number(e.cgst_total||0).toFixed(2)}</td>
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
                ₹ ${function(e){if(!e||e<=0)return"Zero Rupees Only";let t=["","One ","Two ","Three ","Four ","Five ","Six ","Seven ","Eight ","Nine ","Ten ","Eleven ","Twelve ","Thirteen ","Fourteen ","Fifteen ","Sixteen ","Seventeen ","Eighteen ","Nineteen "],a=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"],i=e=>e<20?t[e]:a[Math.floor(e/10)]+(e%10!=0?" "+t[e%10]:""),s=e=>{let t="",a=Math.floor(e/1e7),o=Math.floor((e-=1e7*a)/1e5),r=Math.floor((e-=1e5*o)/1e3),n=Math.floor((e-=1e3*r)/100);return e-=100*n,a>0&&(t+=s(a)+" Crore "),o>0&&(t+=i(o)+" Lakh "),r>0&&(t+=i(r)+" Thousand "),n>0&&(t+=i(n)+" Hundred "),e>0&&(t+=(""!==t?"and ":"")+i(e)),t.trim()},o=Math.round(100*e)/100,r=Math.floor(o),n=Math.round((o-r)*100),d=s(r)+" Rupees";return n>0&&(d+=" and "+s(n)+" Paise"),(d+" Only").replace(/\s+/g," ")}(x)}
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
              ${o?`<div class="totals-row"><span class="totals-label">IGST</span><span>₹${Number(e.igst_total||0).toFixed(2)}</span></div>`:`<div class="totals-row"><span class="totals-label">CGST</span><span>₹${Number(e.cgst_total||0).toFixed(2)}</span></div>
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
                <span>₹${x.toLocaleString("en-IN")}.00</span>
              </div>
              <div class="totals-row" style="font-size:13px;font-weight:700;color:${g?"#166534":"#0f172a"};">
                <span class="totals-label">${g?"Amount Paid":"Amount Due"}</span>
                <span>₹${g?"0.00":`${x.toLocaleString("en-IN")}.00`}</span>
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
  `})(i,t,o,s<e.length-1)).join("\n"),n=1===e.length?`Tax Invoice ${e[0].invoice_number||e[0].id}`:`Tax Invoices (${e.length} Bills)`;return s.document.write(`
    <html>
      <head>
        <title>${n}</title>
        <style>${i}</style>
      </head>
      <body>
        <div class="no-print" style="max-width:820px;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="font-size:12px;font-weight:600;color:#475569;">
            ${1===e.length?"1 Tax Invoice ready":`${e.length} Tax Invoices ready — click Print / Save as PDF to export all in 1 PDF`}
          </div>
          <button onclick="window.print()" style="padding:10px 20px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">Print / Save as PDF</button>
        </div>
        ${r}
      </body>
    </html>
  `),s.document.close(),!0}async function o(e){return r([e],e.settings)}async function r(e,a){if(!e||0===e.length)return!1;let i=window.open("","_blank","width=950,height=1000");if(!i)return!1;let s=window.location.origin,o=await Promise.all(e.map(e=>{let a=s?`${s}/box/${e.orderId}`:`RNR-BOX:${e.orderId}`;return t.default.toDataURL(a,{width:240,margin:1,errorCorrectionLevel:"L"})})),r=e.map((e,t)=>{let i=e.address?"string"==typeof e.address?e.address:`${e.address.street||""}${e.address.landmark?", "+e.address.landmark:""}<br/>${e.address.city||""}, ${e.address.state||""} - <strong>${e.address.pincode||""}</strong>`:"",r=(e.items||[]).reduce((e,t)=>e+(Number(t.quantity)||1),0),n="cod"===e.paymentStatus,d=e.createdAt?new Date(e.createdAt).toLocaleDateString("en-IN"):new Date().toLocaleDateString("en-IN"),l=o[t];return`
        <div class="label">
          <!-- Top Payment & Order Banner -->
          <div class="pay-bar">
            <div style="font-weight:800;font-size:11.5px;">
              ${n?`COD COLLECT AMOUNT: Rs. ${Number(e.totalAmount||0).toFixed(2)}`:`PREPAID ORDER • VALUE: Rs. ${Number(e.totalAmount||0).toFixed(2)}`}
            </div>
            <div style="font-family:monospace;font-weight:800;font-size:11px;">#${e.orderId}</div>
          </div>

          <!-- Delivery Address + Box QR -->
          <div class="sec">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div style="flex:1;min-width:0;">
                <div class="lbl-head">DELIVERY ADDRESS (TO):</div>
                <div style="font-size:15px;font-weight:800;color:#000;">${e.customerName}</div>
                <div style="font-size:12px;line-height:1.4;margin-top:3px;">${i}</div>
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
                <img src="${s?`${s}/logo.png`:"/logo.png"}" alt="Logo" style="width:28px;height:28px;object-fit:contain;border-radius:4px;" />
                <div>
                  <div><strong>Sold By / Ship From:</strong> ${a.company_name||"RNR Foods"}</div>
                  <div>${a.address||""}${a.phone?` • Ph: ${a.phone}`:""}</div>
                </div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div class="surface-box">
                  <div style="font-size:9px;font-weight:800;letter-spacing:0.6px;">SURFACE</div>
                  <div style="font-size:8px;border-top:1px solid #111;margin-top:2px;padding-top:2px;">${n?"COD":"PREPAID"}</div>
                </div>
              </div>
            </div>
            <div style="display:flex;gap:12px;margin-top:3px;">
              ${a.gstin?`<span><strong>GSTIN:</strong> ${a.gstin}</span>`:""}
              ${a.fssai_number?`<span><strong>FSSAI:</strong> ${a.fssai_number}</span>`:""}
            </div>
          </div>

          <!-- Compact Summary (Full Item List inside QR) -->
          <div class="sec" style="background:#f9fafb;display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:700;">
            <span>Total Units in Box: ${r} pcs (${(e.items||[]).length} SKUs)</span>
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
              Ordered Through: ${a.company_name||"RNR Foods"}
            </div>
          </div>
        </div>
      `}).join("");return i.document.write(`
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
          ${r}
        </div>
      </body>
    </html>
  `),i.document.close(),!0}e.s(["a",0,{company_name:"RNRFoods",gstin:"",fssai_number:"",state:"Karnataka",address:"RS No 763B, Plot No 4 Manjunatha Nelya, Shabari nagar, A Block, RANEBENNUR-581 115.",phone:"",email:"rnrfoods.vd@gmail.com",default_hsn:"0910",default_gst_rate:5,tax_inclusive:!0,invoice_prefix:"INV-",bank_name:"",account_number:"",ifsc_code:"",upi_id:"",terms:"Thank you for your business. Goods once sold will not be taken back."},"b",0,function(e){let t=(e.companyState||"Maharashtra").trim().toLowerCase(),i=(e.customerState||t).trim().toLowerCase(),s=!!(i&&t&&i!==t),o=!1!==e.taxInclusive,r=e.defaultHsn||"0910",n=Number(e.defaultGstRate??5),d=e.items.map(e=>{let t=Math.max(1,Number(e.quantity)||1),i=Math.max(0,Number(e.rate)||0),d=Number(e.gst_rate??n),l=a(t*i),c=0,p=0,x=0;o?(c=d>0?a(l/(1+d/100)):l,p=a(l-c),x=l):(p=a((c=l)*d/100),x=a(c+p));let m=s?0:a(p/2),g=s?0:a(p-m),u=s?p:0;return{name:e.name,weight:e.weight||"",hsn:e.hsn||r,quantity:t,rate:i,gst_rate:d,taxable_amount:c,cgst_rate:s?0:d/2,cgst_amount:m,sgst_rate:s?0:d/2,sgst_amount:g,igst_rate:s?d:0,igst_amount:u,total_amount:x}}),l=a(d.reduce((e,t)=>e+t.taxable_amount,0)),c=a(d.reduce((e,t)=>e+t.cgst_amount,0)),p=a(d.reduce((e,t)=>e+t.sgst_amount,0)),x=a(d.reduce((e,t)=>e+t.igst_amount,0)),m=a(c+p+x),g=a(d.reduce((e,t)=>e+t.total_amount,0)),u=a(Math.max(0,Number(e.discountAmount)||0)),b=a(Math.max(0,Number(e.deliveryCharge)||0)),h=a(Math.max(0,g-u+b));return{is_inter_state:s,tax_inclusive:o,items:d,taxable_total:l,cgst_total:c,sgst_total:p,igst_total:x,tax_total:m,discount_amount:u,delivery_charge:b,grand_total:h}},"T",0,r,"E",0,s,"d",0,o,"K",0,function(e,t){return s([e],t)}])},95468,e=>{"use strict";let t=(0,e.i(75254).f)("circle-check",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);e.s(["f",0,t],95468)},73884,e=>{"use strict";let t=(0,e.i(75254).f)("circle-x",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m15 9-6 6",key:"1uzhvr"}],["path",{d:"m9 9 6 6",key:"z0biqf"}]]);e.s(["f",0,t],73884)},31278,e=>{"use strict";let t=(0,e.i(75254).f)("loader-circle",[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56",key:"13zald"}]]);e.s(["f",0,t],31278)},88699,e=>{"use strict";let t=(0,e.i(75254).f)("pencil",[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}]]);e.s(["f",0,t],88699)},7233,e=>{"use strict";let t=(0,e.i(75254).f)("plus",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]);e.s(["f",0,t],7233)},27612,e=>{"use strict";let t=(0,e.i(75254).f)("trash-2",[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]]);e.s(["f",0,t],27612)},78894,e=>{"use strict";let t=(0,e.i(75254).f)("triangle-alert",[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",key:"wmoenq"}],["path",{d:"M12 9v4",key:"juzpu7"}],["path",{d:"M12 17h.01",key:"p32p05"}]]);e.s(["f",0,t],78894)},69074,e=>{"use strict";let t=(0,e.i(75254).f)("upload",[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]]);e.s(["f",0,t],69074)},37727,e=>{"use strict";let t=(0,e.i(75254).f)("x",[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]);e.s(["X",0,t],37727)}]);