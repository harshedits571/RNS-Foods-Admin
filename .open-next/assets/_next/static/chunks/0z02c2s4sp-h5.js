(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,22599,e=>{"use strict";var t=e.i(43476),s=e.i(71645),i=e.i(22016),a=e.i(46696),o=e.i(50965),r=e.i(43432),n=e.i(63488),d=e.i(46897),l=e.i(27612),p=e.i(31278),c=e.i(55436),x=e.i(3116),m=e.i(78583),g=e.i(3281),h=e.i(51975),u=e.i(47163),f=e.i(14337),b=e.i(39685),y=e.i(9573);let v=["pending","confirmed","packed","ready_for_dispatch","dispatched","delivered","cancelled"],w={pending:"bg-amber-50 text-amber-700 border-amber-200",confirmed:"bg-blue-50 text-blue-700 border-blue-200",packed:"bg-indigo-50 text-indigo-700 border-indigo-200",ready_for_dispatch:"bg-teal-50 text-teal-700 border-teal-200",dispatched:"bg-purple-50 text-purple-700 border-purple-200",delivered:"bg-emerald-50 text-[#007D48] border-emerald-200",cancelled:"bg-red-50 text-[#D30005] border-red-200"};e.s(["default",0,function(){let[e,$]=(0,s.useState)([]),[N,k]=(0,s.useState)(!0),[_,j]=(0,s.useState)(!1),[F,S]=(0,s.useState)(!1),[E,A]=(0,s.useState)(null),[z,C]=(0,s.useState)(""),[T,D]=(0,s.useState)("pending"),[I,P]=(0,s.useState)(!1),[R,M]=(0,s.useState)(null),[L,O]=(0,s.useState)(!1),[B,U]=(0,s.useState)([]),[G,H]=(0,s.useState)(!1),[V,q]=(0,s.useState)(b.a),Q=(0,s.useCallback)(async e=>{let t=!!e?.append;e?.silent||(t?j(!0):k(!0));try{let s=new URLSearchParams;s.set("status",T),s.set("limit","15"),z.trim()&&s.set("search",z.trim()),t&&e?.cursor&&s.set("cursor",e.cursor);let[i,a]=await Promise.all([fetch(`/api/admin/orders?${s.toString()}`),t?Promise.resolve(null):fetch("/api/admin/billing/settings")]),o=await i.json();if(o&&Array.isArray(o.orders)&&($(e=>t?[...e,...o.orders]:o.orders),S(!!o.hasMore),A(o.nextCursor||null)),a){let e=await a.json();e&&!e.error&&q(e)}}catch{a.toast.error("Failed to load orders")}finally{k(!1),j(!1)}},[T,z]);(0,s.useEffect)(()=>{let e=setTimeout(()=>{Q({append:!1})},220);return()=>clearTimeout(e)},[Q]),(0,y.f)(()=>{Q({append:!1,silent:!0})},5e3);let K=async(e,t)=>{try{if(!(await fetch(`/api/admin/orders/${e}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:t})})).ok)throw Error("Failed to update status");$(s=>"all"!==T&&t!==T?s.filter(t=>t.id!==e):s.map(s=>s.id===e?{...s,status:t}:s)),a.toast.success(`Order marked as ${t}`)}catch{a.toast.error("Failed to update order status")}},J=async()=>{if(R){O(!0);try{if(!(await fetch(`/api/admin/orders/${R}`,{method:"DELETE"})).ok)throw Error("Failed to delete order");$(e=>e.filter(e=>e.id!==R)),a.toast.success("Order deleted"),P(!1),M(null)}catch{a.toast.error("Failed to delete order")}finally{O(!1)}}},W=e.filter(e=>{let t="all"===T||e.status===T,s=z.trim().toLowerCase(),i=!s||e.customer_name?.toLowerCase().includes(s)||e.phone?.toLowerCase().includes(s)||e.id.toLowerCase().includes(s)||e.address?.city?.toLowerCase().includes(s);return t&&i}),X=async()=>{let e=B.length>0?W.filter(e=>B.includes(e.id)):W;if(0!==e.length){(0,b.T)(e.map(e=>({orderId:e.id,customerName:e.customer_name,phone:e.phone,address:e.address,items:e.items||[],totalAmount:e.total_amount,notes:e.notes,createdAt:e.created_at})),V)||a.toast.error("Please allow popups to print labels"),H(!0);try{await Promise.all(e.map(e=>fetch(`/api/admin/orders/${e.id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"confirmed"})}))),a.toast.success(`Confirmed ${e.length} order(s) & opened QR labels`),U([]),await Q({append:!1})}catch{a.toast.error("Failed to confirm some orders")}finally{H(!1)}}},Y=async()=>{let e=B.length>0?W.filter(e=>B.includes(e.id)):W;if(0===e.length)return;let t=window.open("","_blank","width=900,height=900");if(t){let s=e.map((e,t)=>`
          <tr>
            <td>${t+1}</td>
            <td style="font-family:monospace;font-weight:700;">#${e.id}</td>
            <td>${e.customer_name}</td>
            <td>${e.phone}</td>
            <td>${e.address?`${e.address.city||""}, ${e.address.pincode||""}`:""}</td>
            <td style="text-align:right;font-weight:700;">₹${Number(e.total_amount||0).toLocaleString("en-IN")}</td>
          </tr>`).join("");t.document.open(),t.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>RNRFoods Courier Handover Manifest</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .meta { font-size: 12px; color: #555; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f5f5f5; font-weight: 700; }
    .sig { margin-top: 32px; display: flex; justify-content: space-between; font-size: 12px; }
    .sig-box { border-top: 1px solid #111; width: 220px; padding-top: 6px; text-align: center; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center;">
    <div>
      <h1>RNRFoods — Courier Handover Manifest</h1>
      <div class="meta">Date: ${new Date().toLocaleString("en-IN")} • Total Boxes: <strong>${e.length}</strong></div>
    </div>
    <button onclick="window.print()" style="padding:8px 16px;background:#111;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:700;">Print Manifest</button>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Order ID</th>
        <th>Customer</th>
        <th>Phone</th>
        <th>Destination</th>
        <th style="text-align:right;">Value</th>
      </tr>
    </thead>
    <tbody>${s}</tbody>
  </table>
  <div class="sig">
    <div class="sig-box">Packed / Handed Over By</div>
    <div class="sig-box">Courier Driver Name &amp; Signature</div>
  </div>
</body>
</html>`),t.document.close()}H(!0);try{await Promise.all(e.map(e=>fetch(`/api/admin/orders/${e.id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"dispatched"})}))),a.toast.success(`Handed over ${e.length} box(es) — marked Dispatched!`),U([]),await Q({append:!1})}catch{a.toast.error("Failed to mark some orders as dispatched")}finally{H(!1)}};return(0,t.jsxs)("div",{className:"space-y-6",children:[(0,t.jsxs)("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-4",children:[(0,t.jsxs)("div",{children:[(0,t.jsx)("h1",{className:"font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide",children:"Customer Orders"}),(0,t.jsx)("p",{className:"text-sm text-[#707072]",children:"View complete customer contact details, delivery addresses, and ordered items."})]}),(0,t.jsxs)("div",{className:"flex items-center gap-2 flex-wrap",children:["pending"===T&&W.length>0&&(0,t.jsxs)("button",{type:"button",disabled:G,onClick:X,className:"inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition disabled:opacity-60",children:[(0,t.jsx)(g.f,{className:"w-3.5 h-3.5"}),(0,t.jsx)("span",{children:B.length>0?`Confirm (${B.length}) & Print Labels`:`Confirm All (${W.length}) & Print Labels`})]}),"ready_for_dispatch"===T&&W.length>0&&(0,t.jsxs)("button",{type:"button",disabled:G,onClick:Y,className:"inline-flex items-center gap-1.5 px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-semibold transition disabled:opacity-60",children:[(0,t.jsx)(g.f,{className:"w-3.5 h-3.5"}),(0,t.jsx)("span",{children:B.length>0?`Handover (${B.length}) & Print Manifest`:`Courier Handover (${W.length}) & Manifest`})]}),B.length>0&&(0,t.jsxs)("button",{type:"button",onClick:()=>{let e=W.filter(e=>B.includes(e.id));(0,b.T)(e.map(e=>({orderId:e.id,customerName:e.customer_name,phone:e.phone,address:e.address,items:e.items||[],totalAmount:e.total_amount,notes:e.notes})),V)||a.toast.error("Please allow popups to print labels")},className:"inline-flex items-center gap-1.5 px-4 py-2 bg-[#111111] hover:bg-[#222222] text-white rounded-xl text-xs font-semibold transition",children:[(0,t.jsx)(h.f,{className:"w-3.5 h-3.5"}),(0,t.jsxs)("span",{children:["Print Selected Labels (",B.length,")"]})]}),(0,t.jsxs)("div",{className:"text-xs font-semibold px-3.5 py-2 bg-white border border-[#EAEAEA] rounded-xl text-[#111111]",children:["Total Orders: ",e.length]})]})]}),(0,t.jsxs)("div",{className:"bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between",children:[(0,t.jsxs)("div",{className:"relative flex-1 max-w-sm",children:[(0,t.jsx)(c.f,{className:"w-4 h-4 text-[#9E9EA0] absolute left-3.5 top-1/2 -translate-y-1/2"}),(0,t.jsx)("input",{type:"text",value:z,onChange:e=>C(e.target.value),placeholder:"Search by name, phone, city, or order ID...",className:"w-full pl-10 pr-4 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"})]}),(0,t.jsxs)("div",{className:"flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1",children:[W.length>0&&(0,t.jsxs)("label",{className:"shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F5F5] rounded-xl text-xs font-semibold text-[#111111] cursor-pointer whitespace-nowrap",children:[(0,t.jsx)("input",{type:"checkbox",checked:W.length>0&&W.every(e=>B.includes(e.id)),onChange:e=>{e.target.checked?U(W.map(e=>e.id)):U([])},className:"w-3.5 h-3.5 accent-[#111111]"}),"Select All"]}),["all",...v].map(e=>(0,t.jsx)("button",{type:"button",onClick:()=>D(e),className:`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${T===e?"bg-[#111111] text-white":"bg-[#F5F5F5] text-[#4B4B4D] hover:bg-[#EAEAEA]"}`,children:e.replace(/_/g," ")},e))]})]}),N?(0,t.jsx)("div",{className:"flex items-center justify-center py-24",children:(0,t.jsx)(p.f,{className:"w-8 h-8 animate-spin text-[#111111]"})}):0===W.length?(0,t.jsxs)("div",{className:"bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center",children:[(0,t.jsx)(o.f,{className:"w-10 h-10 text-[#9E9EA0] mx-auto mb-3"}),(0,t.jsx)("p",{className:"text-sm font-semibold text-[#111111]",children:"No orders found"}),(0,t.jsx)("p",{className:"text-xs text-[#707072] mt-1",children:"Orders placed from the storefront checkout page will appear here."})]}):(0,t.jsxs)("div",{className:"space-y-4",children:[W.map(e=>(0,t.jsxs)("div",{className:"bg-white border border-[#EAEAEA] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4",children:[(0,t.jsxs)("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F0F0F0]",children:[(0,t.jsxs)("div",{className:"flex items-center gap-3 flex-wrap",children:[(0,t.jsx)("input",{type:"checkbox",checked:B.includes(e.id),onChange:t=>{t.target.checked?U(t=>[...t,e.id]):U(t=>t.filter(t=>t!==e.id))},className:"w-4 h-4 accent-[#111111] cursor-pointer"}),(0,t.jsxs)("span",{className:"font-mono text-xs font-bold bg-[#F5F5F5] px-2.5 py-1 rounded-lg text-[#111111]",children:["#",e.id.slice(0,8)]}),(0,t.jsx)("span",{className:`px-2.5 py-1 rounded-full text-[11px] font-semibold border capitalize whitespace-nowrap ${w[e.status]||"bg-gray-50 text-gray-700 border-gray-200"}`,children:e.status.replace(/_/g," ")}),(0,t.jsxs)("span",{className:"text-xs text-[#707072] flex items-center gap-1",children:[(0,t.jsx)(x.f,{className:"w-3.5 h-3.5"}),(0,u.C)(e.created_at)]})]}),(0,t.jsxs)("div",{className:"flex flex-wrap items-center gap-2 w-full sm:w-auto",children:[(0,t.jsx)("select",{value:e.status,onChange:t=>K(e.id,t.target.value),className:"flex-1 sm:flex-initial min-w-[125px] px-3 py-1.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs font-semibold text-[#111111] capitalize focus:outline-none focus:ring-2 focus:ring-[#111111]",children:v.map(e=>(0,t.jsx)("option",{value:e,children:e.replace(/_/g," ")},e))}),(0,t.jsxs)("button",{type:"button",onClick:()=>{(0,b.d)({orderId:e.id,customerName:e.customer_name,phone:e.phone,address:e.address,items:e.items||[],totalAmount:e.total_amount,notes:e.notes,settings:V})||a.toast.error("Please allow popups to print label")},className:"shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] hover:bg-[#222222] text-white rounded-xl text-xs font-semibold transition",title:"Print Delivery Label",children:[(0,t.jsx)(h.f,{className:"w-3.5 h-3.5"}),(0,t.jsx)("span",{children:"Delivery Label"})]}),(0,t.jsxs)("button",{type:"button",onClick:()=>(e=>{let t=window.open("","_blank","width=800,height=900");if(!t)return void a.toast.error("Please allow popups to print the invoice");let s=(e.items||[]).map(e=>`
        <tr>
          <td style="padding:10px;border-bottom:1px solid #eee;">${e.name} (${e.weight})</td>
          <td style="padding:10px;border-bottom:1px solid #eee;text-align:center;">${e.quantity}</td>
          <td style="padding:10px;border-bottom:1px solid #eee;text-align:right;">₹${e.price}</td>
          <td style="padding:10px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">₹${e.price*e.quantity}</td>
        </tr>`).join(""),i=e.address?`${e.address.street}${e.address.landmark?", "+e.address.landmark:""}, ${e.address.city}, ${e.address.state} - ${e.address.pincode}`:"";t.document.write(`
      <html>
        <head>
          <title>Invoice #${e.id}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111; padding: 32px; max-width: 720px; margin: 0 auto; }
            h1 { margin: 0; font-size: 24px; letter-spacing: 1px; }
            .muted { color: #666; font-size: 12px; }
            .box { border: 1px solid #ddd; padding: 16px; border-radius: 8px; margin-top: 16px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
            th { background: #f5f5f5; padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
            .totals { margin-top: 16px; text-align: right; font-size: 13px; line-height: 1.8; }
            @media print { button { display: none; } }
          </style>
        </head>
        <body>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
              <h1>ORDER INVOICE</h1>
              <p class="muted">Order ID: #${e.id}</p>
              <p class="muted">Date: ${new Date(e.created_at).toLocaleString()}</p>
            </div>
            <button onclick="window.print()" style="padding:8px 16px;background:#111;color:#fff;border:none;border-radius:6px;cursor:pointer;">Print</button>
          </div>
          <div class="box">
            <strong>Customer Details</strong><br/>
            <span>${e.customer_name}</span><br/>
            <span>Phone: ${e.phone}</span><br/>
            ${e.email?`<span>Email: ${e.email}</span><br/>`:""}
            <span>Address: ${i}</span>
            ${e.notes?`<br/><span>Notes: ${e.notes}</span>`:""}
          </div>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align:center;">Qty</th>
                <th style="text-align:right;">Price</th>
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>${s}</tbody>
          </table>
          <div class="totals">
            ${void 0!==e.subtotal_amount?`<div>Subtotal: ₹${e.subtotal_amount}</div>`:""}
            ${e.discount_amount?`<div style="color:#007D48;">Discount (${e.coupon_code||"Coupon"}): -₹${e.discount_amount}</div>`:""}
            ${void 0!==e.delivery_charge?`<div>Delivery: ${0===e.delivery_charge?"FREE":"₹"+e.delivery_charge}</div>`:""}
            <div style="font-size:18px;font-weight:bold;margin-top:6px;">Total: ₹${e.total_amount}</div>
          </div>
        </body>
      </html>
    `),t.document.close()})(e),className:"shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#111111] rounded-xl text-xs font-semibold transition",title:"Print Invoice",children:[(0,t.jsx)(g.f,{className:"w-3.5 h-3.5"}),(0,t.jsx)("span",{children:"Invoice"})]}),(0,t.jsx)("button",{type:"button",onClick:()=>{M(e.id),P(!0)},className:"shrink-0 p-2 text-[#707072] hover:text-[#D30005] hover:bg-red-50 rounded-xl transition ml-auto sm:ml-0",title:"Delete order",children:(0,t.jsx)(l.f,{className:"w-4 h-4"})})]})]}),(0,t.jsxs)("div",{className:"grid grid-cols-1 lg:grid-cols-12 gap-6",children:[(0,t.jsxs)("div",{className:"lg:col-span-5 space-y-2.5 text-xs",children:[(0,t.jsx)("p",{className:"text-[10px] font-bold uppercase tracking-widest text-[#9E9EA0]",children:"Customer & Delivery Info"}),(0,t.jsxs)(i.default,{href:`/customers?search=${encodeURIComponent(e.id)}`,className:"inline-block text-sm font-bold text-[#111111] hover:underline",title:"View full customer profile & order history",children:[e.customer_name," →"]}),(0,t.jsxs)("div",{className:"flex items-center gap-2 text-[#4B4B4D]",children:[(0,t.jsx)(r.f,{className:"w-3.5 h-3.5 text-[#707072] shrink-0"}),(0,t.jsx)("a",{href:`tel:${e.phone}`,className:"font-semibold text-[#111111] hover:underline",children:e.phone})]}),e.email&&(0,t.jsxs)("div",{className:"flex items-center gap-2 text-[#4B4B4D]",children:[(0,t.jsx)(n.f,{className:"w-3.5 h-3.5 text-[#707072] shrink-0"}),(0,t.jsx)("span",{children:e.email})]}),e.address&&(0,t.jsxs)("div",{className:"flex items-start gap-2 text-[#4B4B4D]",children:[(0,t.jsx)(d.f,{className:"w-3.5 h-3.5 text-[#707072] shrink-0 mt-0.5"}),(0,t.jsxs)("span",{children:[e.address.street,e.address.landmark?`, ${e.address.landmark}`:"",", ",e.address.city,", ",e.address.state," -"," ",e.address.pincode]})]}),e.notes&&(0,t.jsxs)("div",{className:"flex items-start gap-2 text-[#4B4B4D] bg-[#FAFAFA] p-2.5 rounded-xl border border-[#EFEFEF]",children:[(0,t.jsx)(m.f,{className:"w-3.5 h-3.5 text-[#707072] shrink-0 mt-0.5"}),(0,t.jsxs)("span",{children:["Note: ",e.notes]})]})]}),(0,t.jsxs)("div",{className:"lg:col-span-7 bg-[#FAFAFA] rounded-xl p-4 border border-[#F0F0F0]",children:[(0,t.jsxs)("p",{className:"text-[10px] font-bold uppercase tracking-widest text-[#9E9EA0] mb-3",children:["Ordered Items (",e.total_items||e.items?.length||0,")"]}),(0,t.jsx)("div",{className:"divide-y divide-[#EAEAEA]",children:(e.items||[]).map((e,s)=>(0,t.jsxs)("div",{className:"py-2 flex items-center justify-between text-xs gap-4",children:[(0,t.jsxs)("div",{children:[(0,t.jsx)("span",{className:"font-semibold text-[#111111]",children:e.name})," ",(0,t.jsxs)("span",{className:"text-[#707072]",children:["(",e.weight,") × ",e.quantity]})]}),(0,t.jsxs)("span",{className:"font-semibold text-[#111111]",children:["₹",e.price*e.quantity]})]},s))}),(0,t.jsxs)("div",{className:"flex items-center justify-between pt-3 mt-2 border-t border-[#E5E5E5] text-sm font-bold text-[#111111]",children:[(0,t.jsx)("span",{children:"Order Total"}),(0,t.jsxs)("span",{children:["₹",e.total_amount]})]})]})]})]},e.id)),F&&(0,t.jsx)("div",{className:"flex justify-center pt-2",children:(0,t.jsx)("button",{type:"button",disabled:_,onClick:()=>Q({append:!0,cursor:E}),className:"px-6 py-2.5 bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] rounded-xl text-xs font-semibold text-[#111111] transition disabled:opacity-60",children:_?"Loading...":"Load More Orders"})})]}),(0,t.jsx)(f.f,{isOpen:I,onCancel:()=>{L||(P(!1),M(null))},onConfirm:J,title:"Delete Order",description:"Are you sure you want to permanently delete this order record?",isDeleting:L})]})}])},14337,e=>{"use strict";var t=e.i(43476),s=e.i(27612),i=e.i(37727),a=e.i(78894);e.s(["f",0,function({isOpen:e,onConfirm:o,onCancel:r,title:n="Delete Item",description:d="Are you sure you want to delete this? This action cannot be undone.",isDeleting:l=!1}){return e?(0,t.jsxs)("div",{className:"fixed inset-0 z-[60] flex items-center justify-center p-4",children:[(0,t.jsx)("div",{className:"absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity",onClick:l?void 0:r}),(0,t.jsxs)("div",{className:"relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 z-10 border border-[#EAEAEA] animate-in fade-in zoom-in-95 duration-200",children:[(0,t.jsx)("button",{onClick:r,disabled:l,className:"absolute top-4 right-4 p-1.5 rounded-lg text-[#707072] hover:text-[#111111] hover:bg-[#F5F5F5] transition disabled:opacity-40",children:(0,t.jsx)(i.X,{className:"w-4 h-4"})}),(0,t.jsx)("div",{className:"flex items-center justify-center w-12 h-12 bg-red-50 text-[#D30005] rounded-2xl mb-4 mx-auto border border-red-100",children:(0,t.jsx)(a.f,{className:"w-6 h-6"})}),(0,t.jsxs)("div",{className:"text-center mb-6",children:[(0,t.jsx)("h3",{className:"text-base font-bold text-[#111111] mb-1.5",children:n}),(0,t.jsx)("p",{className:"text-xs text-[#707072] leading-relaxed",children:d})]}),(0,t.jsxs)("div",{className:"flex gap-2.5",children:[(0,t.jsx)("button",{type:"button",onClick:r,disabled:l,className:"flex-1 px-4 py-2.5 border border-[#E5E5E5] text-[#111111] text-xs font-semibold rounded-xl hover:bg-[#F5F5F5] transition disabled:opacity-50 disabled:cursor-not-allowed",children:"Cancel"}),(0,t.jsx)("button",{type:"button",onClick:o,disabled:l,className:"flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#D30005] hover:bg-[#780700] text-white text-xs font-semibold rounded-xl shadow-sm transition disabled:opacity-70 disabled:cursor-not-allowed btn-press-active",children:l?(0,t.jsxs)(t.Fragment,{children:[(0,t.jsxs)("svg",{className:"w-3.5 h-3.5 animate-spin text-white",xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",children:[(0,t.jsx)("circle",{className:"opacity-25",cx:"12",cy:"12",r:"10",stroke:"currentColor",strokeWidth:"4"}),(0,t.jsx)("path",{className:"opacity-75",fill:"currentColor",d:"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"})]}),(0,t.jsx)("span",{children:"Deleting..."})]}):(0,t.jsxs)(t.Fragment,{children:[(0,t.jsx)(s.f,{className:"w-3.5 h-3.5"}),(0,t.jsx)("span",{children:"Delete"})]})})]})]})]}):null}])},39685,e=>{"use strict";var t=e.i(73134);let s=e=>Math.round((e+Number.EPSILON)*100)/100,i=`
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
`;function a(e,t){if(!e.length)return!1;let a=window.open("","_blank","width=960,height=1000");if(!a)return!1;let o=`${window.location.origin}/logo.png`,r=e.map((i,a)=>(function(e,t,i,a=!1){let o=!!e.is_inter_state,r=e.items||[],n=new Map;r.forEach(e=>{let t=Number(e.gst_rate??0),s=n.get(t)||{taxable:0,cgst:0,sgst:0,igst:0,total:0};s.taxable+=Number(e.taxable_amount||0),s.cgst+=Number(e.cgst_amount||0),s.sgst+=Number(e.sgst_amount||0),s.igst+=Number(e.igst_amount||0),s.total+=Number(e.total_amount||0),n.set(t,s)});let d=r.map((e,s)=>`
      <tr>
        <td style="text-align:center;color:#64748b;">${s+1}</td>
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
      </tr>`).join(""),p=e.customer_address?"string"==typeof e.customer_address?e.customer_address:`${e.customer_address.street||""}${e.customer_address.landmark?", "+e.customer_address.landmark:""}<br/>${e.customer_address.city||""}, ${e.customer_address.state||""} - ${e.customer_address.pincode||""}`:"",c=Number(e.grand_total||0),x=Math.round(c),m=s(x-c),g="paid"===e.payment_status;return`
        <div class="page${a?" page-break":""}">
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
              ${p?`<div style="color:#475569;margin-top:2px;">${p}</div>`:""}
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
                <td style="text-align:right;">₹${c.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <!-- Bottom Summary (never splits across pages) -->
          <div class="summary-block">
          <div class="bottom-grid">
            <div>
              <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:700;">Total in Words</div>
              <div style="font-weight:700;color:#0f172a;margin-top:3px;font-size:12.5px;">
                ₹ ${function(e){if(!e||e<=0)return"Zero Rupees Only";let t=["","One ","Two ","Three ","Four ","Five ","Six ","Seven ","Eight ","Nine ","Ten ","Eleven ","Twelve ","Thirteen ","Fourteen ","Fifteen ","Sixteen ","Seventeen ","Eighteen ","Nineteen "],s=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"],i=e=>e<20?t[e]:s[Math.floor(e/10)]+(e%10!=0?" "+t[e%10]:""),a=e=>{let t="",s=Math.floor(e/1e7),o=Math.floor((e-=1e7*s)/1e5),r=Math.floor((e-=1e5*o)/1e3),n=Math.floor((e-=1e3*r)/100);return e-=100*n,s>0&&(t+=a(s)+" Crore "),o>0&&(t+=i(o)+" Lakh "),r>0&&(t+=i(r)+" Thousand "),n>0&&(t+=i(n)+" Hundred "),e>0&&(t+=(""!==t?"and ":"")+i(e)),t.trim()},o=Math.round(100*e)/100,r=Math.floor(o),n=Math.round((o-r)*100),d=a(r)+" Rupees";return n>0&&(d+=" and "+a(n)+" Paise"),(d+" Only").replace(/\s+/g," ")}(x)}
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
  `})(i,t,o,a<e.length-1)).join("\n"),n=1===e.length?`Tax Invoice ${e[0].invoice_number||e[0].id}`:`Tax Invoices (${e.length} Bills)`;return a.document.write(`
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
  `),a.document.close(),!0}async function o(e){return r([e],e.settings)}async function r(e,s){if(!e||0===e.length)return!1;let i=window.open("","_blank","width=950,height=1000");if(!i)return!1;let a=window.location.origin,o=await Promise.all(e.map(e=>{let s=a?`${a}/box/${e.orderId}`:`RNR-BOX:${e.orderId}`;return t.default.toDataURL(s,{width:240,margin:1,errorCorrectionLevel:"L"})})),r=e.map((e,t)=>{let i=e.address?"string"==typeof e.address?e.address:`${e.address.street||""}${e.address.landmark?", "+e.address.landmark:""}<br/>${e.address.city||""}, ${e.address.state||""} - <strong>${e.address.pincode||""}</strong>`:"",r=(e.items||[]).reduce((e,t)=>e+(Number(t.quantity)||1),0),n="cod"===e.paymentStatus,d=e.createdAt?new Date(e.createdAt).toLocaleDateString("en-IN"):new Date().toLocaleDateString("en-IN"),l=o[t];return`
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
                <img src="${a?`${a}/logo.png`:"/logo.png"}" alt="Logo" style="width:28px;height:28px;object-fit:contain;border-radius:4px;" />
                <div>
                  <div><strong>Sold By / Ship From:</strong> ${s.company_name||"RNR Foods"}</div>
                  <div>${s.address||""}${s.phone?` • Ph: ${s.phone}`:""}</div>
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
              ${s.gstin?`<span><strong>GSTIN:</strong> ${s.gstin}</span>`:""}
              ${s.fssai_number?`<span><strong>FSSAI:</strong> ${s.fssai_number}</span>`:""}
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
              Ordered Through: ${s.company_name||"RNR Foods"}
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
  `),i.document.close(),!0}e.s(["a",0,{company_name:"RNRFoods",gstin:"",fssai_number:"",state:"Karnataka",address:"RS No 763B, Plot No 4 Manjunatha Nelya, Shabari nagar, A Block, RANEBENNUR-581 115.",phone:"",email:"rnrfoods.vd@gmail.com",default_hsn:"0910",default_gst_rate:5,tax_inclusive:!0,invoice_prefix:"INV-",bank_name:"",account_number:"",ifsc_code:"",upi_id:"",terms:"Thank you for your business. Goods once sold will not be taken back."},"b",0,function(e){let t=(e.companyState||"Maharashtra").trim().toLowerCase(),i=(e.customerState||t).trim().toLowerCase(),a=!!(i&&t&&i!==t),o=!1!==e.taxInclusive,r=e.defaultHsn||"0910",n=Number(e.defaultGstRate??5),d=e.items.map(e=>{let t=Math.max(1,Number(e.quantity)||1),i=Math.max(0,Number(e.rate)||0),d=Number(e.gst_rate??n),l=s(t*i),p=0,c=0,x=0;o?(p=d>0?s(l/(1+d/100)):l,c=s(l-p),x=l):(c=s((p=l)*d/100),x=s(p+c));let m=a?0:s(c/2),g=a?0:s(c-m),h=a?c:0;return{name:e.name,weight:e.weight||"",hsn:e.hsn||r,quantity:t,rate:i,gst_rate:d,taxable_amount:p,cgst_rate:a?0:d/2,cgst_amount:m,sgst_rate:a?0:d/2,sgst_amount:g,igst_rate:a?d:0,igst_amount:h,total_amount:x}}),l=s(d.reduce((e,t)=>e+t.taxable_amount,0)),p=s(d.reduce((e,t)=>e+t.cgst_amount,0)),c=s(d.reduce((e,t)=>e+t.sgst_amount,0)),x=s(d.reduce((e,t)=>e+t.igst_amount,0)),m=s(p+c+x),g=s(d.reduce((e,t)=>e+t.total_amount,0)),h=s(Math.max(0,Number(e.discountAmount)||0)),u=s(Math.max(0,Number(e.deliveryCharge)||0)),f=s(Math.max(0,g-h+u));return{is_inter_state:a,tax_inclusive:o,items:d,taxable_total:l,cgst_total:p,sgst_total:c,igst_total:x,tax_total:m,discount_amount:h,delivery_charge:u,grand_total:f}},"T",0,r,"E",0,a,"d",0,o,"K",0,function(e,t){return a([e],t)}])},9573,e=>{"use strict";var t=e.i(71645);e.s(["f",0,function(e,s=6e3,i=!0){let a=(0,t.useRef)(e);a.current=e,(0,t.useEffect)(()=>{if(!i)return;let e=()=>{"u">typeof document&&"visible"===document.visibilityState&&a.current()},t=setInterval(e,s);return window.addEventListener("focus",e),document.addEventListener("visibilitychange",e),()=>{clearInterval(t),window.removeEventListener("focus",e),document.removeEventListener("visibilitychange",e)}},[s,i])}])},3116,e=>{"use strict";let t=(0,e.i(75254).f)("clock",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 6v6l4 2",key:"mmk7yg"}]]);e.s(["f",0,t],3116)},78583,e=>{"use strict";let t=(0,e.i(75254).f)("file-text",[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",key:"1oefj6"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5",key:"wfsgrz"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]]);e.s(["f",0,t],78583)},31278,e=>{"use strict";let t=(0,e.i(75254).f)("loader-circle",[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56",key:"13zald"}]]);e.s(["f",0,t],31278)},63488,e=>{"use strict";let t=(0,e.i(75254).f)("mail",[["path",{d:"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7",key:"132q7q"}],["rect",{x:"2",y:"4",width:"20",height:"16",rx:"2",key:"izxlao"}]]);e.s(["f",0,t],63488)},46897,e=>{"use strict";let t=(0,e.i(75254).f)("map-pin",[["path",{d:"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",key:"1r0f0z"}],["circle",{cx:"12",cy:"10",r:"3",key:"ilqhr7"}]]);e.s(["f",0,t],46897)},43432,e=>{"use strict";let t=(0,e.i(75254).f)("phone",[["path",{d:"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384",key:"9njp5v"}]]);e.s(["f",0,t],43432)},3281,e=>{"use strict";let t=(0,e.i(75254).f)("printer",[["path",{d:"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",key:"143wyd"}],["path",{d:"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6",key:"1itne7"}],["rect",{x:"6",y:"14",width:"12",height:"8",rx:"1",key:"1ue0tg"}]]);e.s(["f",0,t],3281)},55436,e=>{"use strict";let t=(0,e.i(75254).f)("search",[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]]);e.s(["f",0,t],55436)},51975,e=>{"use strict";let t=(0,e.i(75254).f)("tag",[["path",{d:"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z",key:"vktsd0"}],["circle",{cx:"7.5",cy:"7.5",r:".5",fill:"currentColor",key:"kqv944"}]]);e.s(["f",0,t],51975)},27612,e=>{"use strict";let t=(0,e.i(75254).f)("trash-2",[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]]);e.s(["f",0,t],27612)},78894,e=>{"use strict";let t=(0,e.i(75254).f)("triangle-alert",[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",key:"wmoenq"}],["path",{d:"M12 9v4",key:"juzpu7"}],["path",{d:"M12 17h.01",key:"p32p05"}]]);e.s(["f",0,t],78894)},37727,e=>{"use strict";let t=(0,e.i(75254).f)("x",[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]);e.s(["X",0,t],37727)}]);