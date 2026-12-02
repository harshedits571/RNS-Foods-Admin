(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,59799,t=>{"use strict";var e=t.i(43476),s=t.i(71645),i=t.i(46696),a=t.i(61911),o=t.i(55436),r=t.i(43432),n=t.i(63488),d=t.i(46897),l=t.i(31278),p=t.i(50965),c=t.i(21849),x=t.i(51975),g=t.i(37727),m=t.i(3116),f=t.i(47163),h=t.i(39685);t.s(["default",0,function(){let[t,u]=(0,s.useState)([]),[b,v]=(0,s.useState)(!0),[y,w]=(0,s.useState)(()=>new URLSearchParams(window.location.search).get("search")||""),[$,N]=(0,s.useState)(null),[_,k]=(0,s.useState)(h.a),j=(0,s.useCallback)(async t=>{v(!0);try{let e=t.trim()?`/api/admin/customers?search=${encodeURIComponent(t.trim())}`:"/api/admin/customers",[s,i]=await Promise.all([fetch(e),fetch("/api/admin/billing/settings")]),a=await s.json();Array.isArray(a)&&(u(a),t.trim()&&1===a.length&&a[0].matched_order_id&&N(a[0]));let o=await i.json();o&&!o.error&&k(o)}catch{i.toast.error("Failed to load customers")}finally{v(!1)}},[]);return(0,s.useEffect)(()=>{let t=setTimeout(()=>j(y),250);return()=>clearTimeout(t)},[y,j]),(0,e.jsxs)("div",{className:"space-y-6",children:[(0,e.jsxs)("div",{children:[(0,e.jsx)("h1",{className:"font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide",children:"Customers & Order History"}),(0,e.jsx)("p",{className:"text-sm text-[#707072]",children:"Search by customer name, phone, or order number (e.g. 00001) and click any customer name for their full history."})]}),(0,e.jsx)("div",{className:"bg-white border border-[#EAEAEA] rounded-2xl p-4",children:(0,e.jsxs)("div",{className:"relative max-w-lg",children:[(0,e.jsx)(o.f,{className:"w-4 h-4 text-[#9E9EA0] absolute left-3.5 top-1/2 -translate-y-1/2"}),(0,e.jsx)("input",{type:"text",value:y,onChange:t=>w(t.target.value),placeholder:"Search by Customer Name, Phone, Email, or Order # (e.g. 00001)...",className:"w-full pl-10 pr-4 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"})]})}),b?(0,e.jsx)("div",{className:"flex justify-center py-20",children:(0,e.jsx)(l.f,{className:"w-8 h-8 animate-spin text-[#111111]"})}):0===t.length?(0,e.jsxs)("div",{className:"bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center",children:[(0,e.jsx)(a.f,{className:"w-10 h-10 text-[#9E9EA0] mx-auto mb-3"}),(0,e.jsx)("p",{className:"text-sm font-semibold text-[#111111]",children:"No matching customers found"})]}):(0,e.jsxs)("div",{className:"grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",children:[(0,e.jsx)("div",{className:"lg:col-span-5 bg-white border border-[#EAEAEA] rounded-2xl overflow-hidden divide-y divide-[#F0F0F0]",children:t.map(t=>{let s=$?.key===t.key;return(0,e.jsxs)("button",{type:"button",onClick:()=>N(t),className:`w-full text-left p-4 transition flex items-start justify-between gap-3 ${s?"bg-[#111111] text-white":"hover:bg-[#FAFAFA]"}`,children:[(0,e.jsxs)("div",{className:"min-w-0",children:[(0,e.jsx)("p",{className:"text-sm font-bold truncate",children:t.name}),(0,e.jsxs)("p",{className:`text-xs mt-0.5 ${s?"text-white/75":"text-[#707072]"}`,children:[t.phone," ",t.email?`• ${t.email}`:""]}),t.matched_order_id&&(0,e.jsxs)("span",{className:"inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500 text-white",children:["Matched Order #",t.matched_order_id]})]}),(0,e.jsxs)("div",{className:"text-right shrink-0 text-xs",children:[(0,e.jsxs)("p",{className:"font-bold",children:["₹",t.total_spent.toLocaleString("en-IN")]}),(0,e.jsxs)("p",{className:s?"text-white/75":"text-[#707072]",children:[t.total_orders," ",1===t.total_orders?"order":"orders"]})]})]},t.key)})}),(0,e.jsx)("div",{className:"lg:col-span-7",children:$?(0,e.jsxs)("div",{className:"bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-6",children:[(0,e.jsxs)("div",{className:"flex items-start justify-between gap-4 pb-4 border-b border-[#F0F0F0]",children:[(0,e.jsxs)("div",{children:[(0,e.jsx)("h2",{className:"font-display text-2xl uppercase text-[#111111]",children:$.name}),(0,e.jsxs)("div",{className:"flex flex-wrap gap-4 text-xs text-[#4B4B4D] mt-2",children:[(0,e.jsxs)("a",{href:`tel:${$.phone}`,className:"inline-flex items-center gap-1.5 font-semibold text-[#111111] hover:underline",children:[(0,e.jsx)(r.f,{className:"w-3.5 h-3.5"})," ",$.phone]}),$.email&&(0,e.jsxs)("span",{className:"inline-flex items-center gap-1.5",children:[(0,e.jsx)(n.f,{className:"w-3.5 h-3.5"})," ",$.email]})]})]}),(0,e.jsx)("button",{type:"button",onClick:()=>N(null),className:"p-1.5 text-[#707072] hover:text-[#111111] lg:hidden",children:(0,e.jsx)(g.X,{className:"w-4 h-4"})})]}),(0,e.jsxs)("div",{className:"grid grid-cols-3 gap-3",children:[(0,e.jsxs)("div",{className:"bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl p-3",children:[(0,e.jsx)("p",{className:"text-[10px] font-bold uppercase text-[#707072]",children:"Total Orders"}),(0,e.jsxs)("p",{className:"text-lg font-bold text-[#111111] flex items-center gap-1 mt-0.5",children:[(0,e.jsx)(p.f,{className:"w-4 h-4"})," ",$.total_orders]})]}),(0,e.jsxs)("div",{className:"bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl p-3",children:[(0,e.jsx)("p",{className:"text-[10px] font-bold uppercase text-[#707072]",children:"Lifetime Spend"}),(0,e.jsxs)("p",{className:"text-lg font-bold text-[#007D48] flex items-center gap-0.5 mt-0.5",children:[(0,e.jsx)(c.f,{className:"w-4 h-4"}),$.total_spent.toLocaleString("en-IN")]})]}),(0,e.jsxs)("div",{className:"bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl p-3",children:[(0,e.jsx)("p",{className:"text-[10px] font-bold uppercase text-[#707072]",children:"Last Order"}),(0,e.jsx)("p",{className:"text-xs font-bold text-[#111111] mt-1",children:$.last_order_at?(0,f.C)($.last_order_at):"-"})]})]}),$.addresses.length>0&&(0,e.jsxs)("div",{className:"space-y-1.5",children:[(0,e.jsx)("p",{className:"text-[10px] font-bold uppercase tracking-wider text-[#9E9EA0]",children:"Saved / Used Delivery Addresses"}),$.addresses.map((t,s)=>(0,e.jsxs)("p",{className:"text-xs text-[#4B4B4D] flex items-start gap-1.5 bg-[#FAFAFA] p-2.5 rounded-xl border border-[#F0F0F0]",children:[(0,e.jsx)(d.f,{className:"w-3.5 h-3.5 text-[#707072] shrink-0 mt-0.5"}),(0,e.jsx)("span",{children:t})]},s))]}),(0,e.jsxs)("div",{className:"space-y-3",children:[(0,e.jsxs)("p",{className:"text-[10px] font-bold uppercase tracking-wider text-[#9E9EA0]",children:["Complete Order History (",$.orders.length,")"]}),(0,e.jsx)("div",{className:"space-y-3 max-h-[520px] overflow-y-auto pr-1",children:$.orders.map(t=>(0,e.jsxs)("div",{className:"border border-[#EAEAEA] rounded-xl p-4 space-y-2.5 text-xs",children:[(0,e.jsxs)("div",{className:"flex flex-wrap items-center justify-between gap-2",children:[(0,e.jsxs)("div",{className:"flex items-center gap-2",children:[(0,e.jsxs)("span",{className:"font-mono font-bold bg-[#F5F5F5] px-2 py-0.5 rounded",children:["#",t.id]}),(0,e.jsx)("span",{className:"capitalize font-semibold px-2 py-0.5 rounded-full bg-[#F5F5F5] text-[#111111]",children:t.status}),(0,e.jsxs)("span",{className:"text-[#707072] flex items-center gap-1",children:[(0,e.jsx)(m.f,{className:"w-3 h-3"}),(0,f.C)(t.created_at)]})]}),(0,e.jsxs)("div",{className:"flex items-center gap-2",children:[(0,e.jsxs)("span",{className:"font-bold text-sm text-[#111111]",children:["₹",t.total_amount]}),(0,e.jsx)("button",{type:"button",onClick:()=>(0,h.d)({orderId:t.id,customerName:t.customer_name,phone:t.phone,address:t.address,items:t.items||[],totalAmount:t.total_amount,notes:t.notes,createdAt:t.created_at,settings:_}),className:"p-1.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] rounded-lg",title:"Print Delivery Label",children:(0,e.jsx)(x.f,{className:"w-3.5 h-3.5"})})]})]}),(0,e.jsx)("div",{className:"bg-[#FAFAFA] p-2.5 rounded-lg space-y-1",children:(t.items||[]).map((t,s)=>(0,e.jsxs)("div",{className:"flex justify-between text-[#4B4B4D]",children:[(0,e.jsxs)("span",{children:[t.name," (",t.weight,") × ",t.quantity]}),(0,e.jsxs)("span",{className:"font-semibold text-[#111111]",children:["₹",t.price*t.quantity]})]},s))})]},t.id))})]})]}):(0,e.jsx)("div",{className:"bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center text-xs text-[#707072]",children:"Click any customer on the left to view their complete contact details, addresses, and full order history."})})]})]})}])},39685,t=>{"use strict";var e=t.i(73134);let s=t=>Math.round((t+Number.EPSILON)*100)/100,i=`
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
`;function a(t,e){if(!t.length)return!1;let a=window.open("","_blank","width=960,height=1000");if(!a)return!1;let o=`${window.location.origin}/logo.png`,r=t.map((i,a)=>(function(t,e,i,a=!1){let o=!!t.is_inter_state,r=t.items||[],n=new Map;r.forEach(t=>{let e=Number(t.gst_rate??0),s=n.get(e)||{taxable:0,cgst:0,sgst:0,igst:0,total:0};s.taxable+=Number(t.taxable_amount||0),s.cgst+=Number(t.cgst_amount||0),s.sgst+=Number(t.sgst_amount||0),s.igst+=Number(t.igst_amount||0),s.total+=Number(t.total_amount||0),n.set(e,s)});let d=r.map((t,s)=>`
      <tr>
        <td style="text-align:center;color:#64748b;">${s+1}</td>
        <td>
          <div style="font-weight:700;color:#0f172a;">${t.name}</div>
          ${t.weight?`<div style="font-size:11px;color:#64748b;margin-top:2px;">Pack Size: ${t.weight}</div>`:""}
        </td>
        <td style="text-align:center;font-family:monospace;color:#334155;">${t.hsn||e.default_hsn||"0910"}</td>
        <td style="text-align:center;font-weight:600;">${Number(t.quantity).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(t.rate).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(t.taxable_amount).toFixed(2)}</td>
        ${o?`<td style="text-align:right;">
                <div>₹${Number(t.igst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(t.igst_rate).toFixed(2)}%</div>
              </td>`:`<td style="text-align:right;">
                <div>₹${Number(t.cgst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(t.cgst_rate).toFixed(2)}%</div>
              </td>
              <td style="text-align:right;">
                <div>₹${Number(t.sgst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(t.sgst_rate).toFixed(2)}%</div>
              </td>`}
        <td style="text-align:right;font-weight:700;color:#0f172a;">₹${Number(t.total_amount).toFixed(2)}</td>
      </tr>`).join(""),l=Array.from(n.entries()).map(([t,e])=>`
      <tr class="slab-row">
        <td></td>
        <td></td>
        <td style="text-align:center;color:#475569;font-weight:600;">@${t}%</td>
        <td></td>
        <td></td>
        <td style="text-align:right;font-weight:600;">₹${e.taxable.toFixed(2)}</td>
        ${o?`<td style="text-align:right;font-weight:600;">₹${e.igst.toFixed(2)}</td>`:`<td style="text-align:right;font-weight:600;">₹${e.cgst.toFixed(2)}</td>
               <td style="text-align:right;font-weight:600;">₹${e.sgst.toFixed(2)}</td>`}
        <td style="text-align:right;font-weight:700;">₹${e.total.toFixed(2)}</td>
      </tr>`).join(""),p=t.customer_address?"string"==typeof t.customer_address?t.customer_address:`${t.customer_address.street||""}${t.customer_address.landmark?", "+t.customer_address.landmark:""}<br/>${t.customer_address.city||""}, ${t.customer_address.state||""} - ${t.customer_address.pincode||""}`:"",c=Number(t.grand_total||0),x=Math.round(c),g=s(x-c),m="paid"===t.payment_status;return`
        <div class="page${a?" page-break":""}">
          <!-- Header -->
          <div class="top-bar">
            <div class="brand-wrap">
              <img src="${i}" alt="${e.company_name||"RNRFoods"}" style="width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid #e2e8f0;background:#fff;padding:3px;" />
              <div>
                <div class="brand-title">${e.company_name||"RNRFoods"}</div>
                <div style="font-size:11px;color:#64748b;">Pure & Authentic Spices</div>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;color:#64748b;font-weight:600;">Original for Recipient</div>
              <div class="inv-title">INVOICE ${t.invoice_number||t.id}</div>
              <div style="margin-top:4px;font-size:11.5px;color:#334155;">
                <div><strong>Date:</strong> ${new Date(t.invoice_date||t.created_at).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</div>
                ${t.due_date?`<div><strong>Due Date:</strong> ${new Date(t.due_date).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</div>`:""}
                ${t.po_number?`<div><strong>P.O. No:</strong> ${t.po_number}</div>`:""}
                ${t.order_id?`<div><strong>Order Ref:</strong> #${t.order_id}</div>`:""}
              </div>
            </div>
          </div>

          <!-- 3-Column Party & Supply Details -->
          <div class="info-grid">
            <div>
              <div class="info-label">From</div>
              <div style="font-weight:700;color:#0f172a;">${e.company_name||"RNRFoods"}</div>
              <div style="color:#475569;margin-top:2px;">${e.address||""}</div>
              ${e.phone?`<div style="color:#475569;">Ph: ${e.phone}</div>`:""}
              ${e.email?`<div style="color:#475569;">${e.email}</div>`:""}
              ${e.gstin?`<div style="margin-top:4px;"><strong>GSTIN:</strong> ${e.gstin}</div>`:""}
              ${e.fssai_number?`<div><strong>FSSAI:</strong> ${e.fssai_number}</div>`:""}
            </div>

            <div>
              <div class="info-label">Bill To / Ship To</div>
              <div style="font-weight:700;color:#0f172a;">${t.customer_name||""}</div>
              ${p?`<div style="color:#475569;margin-top:2px;">${p}</div>`:""}
              <div style="color:#475569;">Ph: ${t.customer_phone||""}</div>
              ${t.customer_email?`<div style="color:#475569;">${t.customer_email}</div>`:""}
              <div style="margin-top:4px;"><strong>Place of Supply:</strong> ${t.customer_state||e.state||"Maharashtra"}</div>
              ${t.customer_gstin?`<div><strong>GSTIN:</strong> ${t.customer_gstin}</div>`:""}
            </div>

            <div>
              <div class="info-label">Dispatch & Tax Info</div>
              <div><strong>Supply:</strong> ${o?"Inter-State (IGST)":"Intra-State (CGST + SGST)"}</div>
              <div><strong>Tax Mode:</strong> ${!1!==t.tax_inclusive?"MRP Inclusive":"Tax Exclusive"}</div>
              ${t.payment_mode?`<div><strong>Mode:</strong> ${t.payment_mode}</div>`:""}
              ${t.reverse_charge?"<div><strong>Reverse Charge:</strong> Yes</div>":""}
              ${t.waybill_no?`<div><strong>Waybill No:</strong> ${t.waybill_no}</div>`:""}
              ${t.vehicle_no?`<div><strong>Vehicle No:</strong> ${t.vehicle_no}</div>`:""}
              ${t.shipping_method?`<div><strong>Shipping:</strong> ${t.shipping_method}</div>`:""}
              <div style="margin-top:6px;">
                <span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:10.5px;font-weight:700;text-transform:uppercase;${m?"background:#dcfce7;color:#166534;":"background:#fef3c7;color:#92400e;"}">
                  ${t.payment_status||"unpaid"}
                </span>
              </div>
              ${t.notes?`<div style="margin-top:6px;font-size:11px;color:#475569;"><strong>Note:</strong> ${t.notes}</div>`:""}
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
              ${Number(t.delivery_charge||0)>0?`<tr>
                      <td></td>
                      <td style="font-weight:600;color:#334155;">Shipping & Packaging</td>
                      <td></td>
                      <td></td>
                      <td style="text-align:right;">₹${Number(t.delivery_charge).toFixed(2)}</td>
                      <td style="text-align:right;">₹${Number(t.delivery_charge).toFixed(2)}</td>
                      ${o?"<td></td>":"<td></td><td></td>"}
                      <td style="text-align:right;font-weight:600;">₹${Number(t.delivery_charge).toFixed(2)}</td>
                    </tr>`:""}
              ${l}
              <tr class="total-row">
                <td colspan="5" style="text-align:right;text-transform:uppercase;font-size:11px;color:#0284c7;">Total</td>
                <td style="text-align:right;">₹${Number(t.taxable_total||0).toFixed(2)}</td>
                ${o?`<td style="text-align:right;">₹${Number(t.igst_total||0).toFixed(2)}</td>`:`<td style="text-align:right;">₹${Number(t.cgst_total||0).toFixed(2)}</td>
                       <td style="text-align:right;">₹${Number(t.sgst_total||0).toFixed(2)}</td>`}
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
                ₹ ${function(t){if(!t||t<=0)return"Zero Rupees Only";let e=["","One ","Two ","Three ","Four ","Five ","Six ","Seven ","Eight ","Nine ","Ten ","Eleven ","Twelve ","Thirteen ","Fourteen ","Fifteen ","Sixteen ","Seventeen ","Eighteen ","Nineteen "],s=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"],i=t=>t<20?e[t]:s[Math.floor(t/10)]+(t%10!=0?" "+e[t%10]:""),a=t=>{let e="",s=Math.floor(t/1e7),o=Math.floor((t-=1e7*s)/1e5),r=Math.floor((t-=1e5*o)/1e3),n=Math.floor((t-=1e3*r)/100);return t-=100*n,s>0&&(e+=a(s)+" Crore "),o>0&&(e+=i(o)+" Lakh "),r>0&&(e+=i(r)+" Thousand "),n>0&&(e+=i(n)+" Hundred "),t>0&&(e+=(""!==e?"and ":"")+i(t)),e.trim()},o=Math.round(100*t)/100,r=Math.floor(o),n=Math.round((o-r)*100),d=a(r)+" Rupees";return n>0&&(d+=" and "+a(n)+" Paise"),(d+" Only").replace(/\s+/g," ")}(x)}
              </div>

              ${e.bank_name||e.upi_id?`<div style="margin-top:14px;padding:10px 12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;font-size:11px;">
                      <div style="font-weight:700;color:#0284c7;text-transform:uppercase;font-size:10px;margin-bottom:3px;">Bank / UPI Payment Details</div>
                      ${e.bank_name?`<div>${e.bank_name} • A/C: <strong>${e.account_number}</strong> • IFSC: <strong>${e.ifsc_code}</strong></div>`:""}
                      ${e.upi_id?`<div>UPI ID: <strong>${e.upi_id}</strong></div>`:""}
                    </div>`:""}

              <div style="margin-top:26px;">
                <div style="font-size:10.5px;font-weight:700;color:#0284c7;text-transform:uppercase;">Authorized Signatory</div>
                <div style="margin-top:32px;width:180px;border-top:1px solid #94a3b8;padding-top:4px;font-size:11px;color:#475569;">
                  For ${e.company_name||"RNRFoods"}
                </div>
              </div>
            </div>

            <div class="totals-box">
              <div class="totals-row">
                <span class="totals-label">Total Before Tax</span>
                <span>₹${Number(t.taxable_total||0).toFixed(2)}</span>
              </div>
              ${o?`<div class="totals-row"><span class="totals-label">IGST</span><span>₹${Number(t.igst_total||0).toFixed(2)}</span></div>`:`<div class="totals-row"><span class="totals-label">CGST</span><span>₹${Number(t.cgst_total||0).toFixed(2)}</span></div>
                     <div class="totals-row"><span class="totals-label">SGST</span><span>₹${Number(t.sgst_total||0).toFixed(2)}</span></div>`}
              <div class="totals-row">
                <span class="totals-label">Total Tax Amount</span>
                <span>₹${Number(t.tax_total||0).toFixed(2)}</span>
              </div>
              ${Number(t.discount_amount||0)>0?`<div class="totals-row" style="color:#16a34a;"><span>DISCOUNT</span><span>(-) ₹${Number(t.discount_amount).toFixed(2)}</span></div>`:""}
              ${Number(t.delivery_charge||0)>0?`<div class="totals-row"><span class="totals-label">Delivery Charge</span><span>₹${Number(t.delivery_charge).toFixed(2)}</span></div>`:""}
              ${Math.abs(g)>0?`<div class="totals-row"><span class="totals-label">Rounded Off</span><span>${g>=0?"+":""}₹${g.toFixed(2)}</span></div>`:""}
              <div class="totals-row" style="border-top:2px solid #0284c7;padding-top:6px;margin-top:6px;font-size:15px;font-weight:800;color:#0f172a;">
                <span style="color:#0284c7;">TOTAL AMOUNT</span>
                <span>₹${x.toLocaleString("en-IN")}.00</span>
              </div>
              <div class="totals-row" style="font-size:13px;font-weight:700;color:${m?"#166534":"#0f172a"};">
                <span class="totals-label">${m?"Amount Paid":"Amount Due"}</span>
                <span>₹${m?"0.00":`${x.toLocaleString("en-IN")}.00`}</span>
              </div>
            </div>
          </div>

          <div class="note-box">
            ${t.remarks?`<div style="margin-bottom:6px;"><strong style="color:#0284c7;text-transform:uppercase;font-size:10px;">Remarks:</strong> ${t.remarks}</div>`:""}
            <strong style="color:#0284c7;text-transform:uppercase;font-size:10px;">Note / Terms & Conditions:</strong><br/>
            ${t.terms||e.terms||"Thank you for your business."}
          </div>
          </div>
        </div>
  `})(i,e,o,a<t.length-1)).join("\n"),n=1===t.length?`Tax Invoice ${t[0].invoice_number||t[0].id}`:`Tax Invoices (${t.length} Bills)`;return a.document.write(`
    <html>
      <head>
        <title>${n}</title>
        <style>${i}</style>
      </head>
      <body>
        <div class="no-print" style="max-width:820px;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="font-size:12px;font-weight:600;color:#475569;">
            ${1===t.length?"1 Tax Invoice ready":`${t.length} Tax Invoices ready — click Print / Save as PDF to export all in 1 PDF`}
          </div>
          <button onclick="window.print()" style="padding:10px 20px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">Print / Save as PDF</button>
        </div>
        ${r}
      </body>
    </html>
  `),a.document.close(),!0}async function o(t){return r([t],t.settings)}async function r(t,s){if(!t||0===t.length)return!1;let i=window.open("","_blank","width=950,height=1000");if(!i)return!1;let a=window.location.origin,o=await Promise.all(t.map(t=>{let s=a?`${a}/box/${t.orderId}`:`RNR-BOX:${t.orderId}`;return e.default.toDataURL(s,{width:240,margin:1,errorCorrectionLevel:"L"})})),r=t.map((t,e)=>{let i=t.address?"string"==typeof t.address?t.address:`${t.address.street||""}${t.address.landmark?", "+t.address.landmark:""}<br/>${t.address.city||""}, ${t.address.state||""} - <strong>${t.address.pincode||""}</strong>`:"",r=(t.items||[]).reduce((t,e)=>t+(Number(e.quantity)||1),0),n="cod"===t.paymentStatus,d=t.createdAt?new Date(t.createdAt).toLocaleDateString("en-IN"):new Date().toLocaleDateString("en-IN"),l=o[e];return`
        <div class="label">
          <!-- Top Payment & Order Banner -->
          <div class="pay-bar">
            <div style="font-weight:800;font-size:11.5px;">
              ${n?`COD COLLECT AMOUNT: Rs. ${Number(t.totalAmount||0).toFixed(2)}`:`PREPAID ORDER • VALUE: Rs. ${Number(t.totalAmount||0).toFixed(2)}`}
            </div>
            <div style="font-family:monospace;font-weight:800;font-size:11px;">#${t.orderId}</div>
          </div>

          <!-- Delivery Address + Box QR -->
          <div class="sec">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div style="flex:1;min-width:0;">
                <div class="lbl-head">DELIVERY ADDRESS (TO):</div>
                <div style="font-size:15px;font-weight:800;color:#000;">${t.customerName}</div>
                <div style="font-size:12px;line-height:1.4;margin-top:3px;">${i}</div>
                <div style="font-size:12.5px;font-weight:800;margin-top:4px;">Ph: ${t.phone}</div>
                ${t.notes?`<div style="font-size:10.5px;background:#f3f4f6;padding:4px 7px;margin-top:5px;border-left:2.5px solid #111;"><strong>Note:</strong> ${t.notes}</div>`:""}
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
            <span>Total Units in Box: ${r} pcs (${(t.items||[]).length} SKUs)</span>
            <span style="font-size:9.5px;color:#444;">Full list inside QR</span>
          </div>

          <!-- Footer Meta & Declaration -->
          <div class="foot">
            <div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:700;margin-bottom:2px;">
              <span>Order ID: #${t.orderId}</span>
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
        <title>Delivery Labels (${t.length})</title>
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
          <div style="font-size:13px;font-weight:700;">${t.length} Delivery Slip${t.length>1?"s":""} (4 per A4 Sheet)</div>
          <div style="display:flex;gap:8px;">
            <button class="btn" onclick="document.getElementById('lblGrid').classList.remove('thermal')">A4 Sheet (4 Labels / Page)</button>
            <button class="btn" onclick="document.getElementById('lblGrid').classList.add('thermal')">Thermal (1 / Page)</button>
            <button class="btn primary" onclick="window.print()">Print All (${t.length})</button>
          </div>
        </div>
        <div id="lblGrid" class="grid">
          ${r}
        </div>
      </body>
    </html>
  `),i.document.close(),!0}t.s(["a",0,{company_name:"RNRFoods",gstin:"",fssai_number:"",state:"Karnataka",address:"RS No 763B, Plot No 4 Manjunatha Nelya, Shabari nagar, A Block, RANEBENNUR-581 115.",phone:"",email:"rnrfoods.vd@gmail.com",default_hsn:"0910",default_gst_rate:5,tax_inclusive:!0,invoice_prefix:"INV-",bank_name:"",account_number:"",ifsc_code:"",upi_id:"",terms:"Thank you for your business. Goods once sold will not be taken back."},"b",0,function(t){let e=(t.companyState||"Maharashtra").trim().toLowerCase(),i=(t.customerState||e).trim().toLowerCase(),a=!!(i&&e&&i!==e),o=!1!==t.taxInclusive,r=t.defaultHsn||"0910",n=Number(t.defaultGstRate??5),d=t.items.map(t=>{let e=Math.max(1,Number(t.quantity)||1),i=Math.max(0,Number(t.rate)||0),d=Number(t.gst_rate??n),l=s(e*i),p=0,c=0,x=0;o?(p=d>0?s(l/(1+d/100)):l,c=s(l-p),x=l):(c=s((p=l)*d/100),x=s(p+c));let g=a?0:s(c/2),m=a?0:s(c-g),f=a?c:0;return{name:t.name,weight:t.weight||"",hsn:t.hsn||r,quantity:e,rate:i,gst_rate:d,taxable_amount:p,cgst_rate:a?0:d/2,cgst_amount:g,sgst_rate:a?0:d/2,sgst_amount:m,igst_rate:a?d:0,igst_amount:f,total_amount:x}}),l=s(d.reduce((t,e)=>t+e.taxable_amount,0)),p=s(d.reduce((t,e)=>t+e.cgst_amount,0)),c=s(d.reduce((t,e)=>t+e.sgst_amount,0)),x=s(d.reduce((t,e)=>t+e.igst_amount,0)),g=s(p+c+x),m=s(d.reduce((t,e)=>t+e.total_amount,0)),f=s(Math.max(0,Number(t.discountAmount)||0)),h=s(Math.max(0,Number(t.deliveryCharge)||0)),u=s(Math.max(0,m-f+h));return{is_inter_state:a,tax_inclusive:o,items:d,taxable_total:l,cgst_total:p,sgst_total:c,igst_total:x,tax_total:g,discount_amount:f,delivery_charge:h,grand_total:u}},"T",0,r,"E",0,a,"d",0,o,"K",0,function(t,e){return a([t],e)}])},3116,t=>{"use strict";let e=(0,t.i(75254).f)("clock",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 6v6l4 2",key:"mmk7yg"}]]);t.s(["f",0,e],3116)},21849,t=>{"use strict";let e=(0,t.i(75254).f)("indian-rupee",[["path",{d:"M6 3h12",key:"ggurg9"}],["path",{d:"M6 8h12",key:"6g4wlu"}],["path",{d:"m6 13 8.5 8",key:"u1kupk"}],["path",{d:"M6 13h3",key:"wdp6ag"}],["path",{d:"M9 13c6.667 0 6.667-10 0-10",key:"1nkvk2"}]]);t.s(["f",0,e],21849)},31278,t=>{"use strict";let e=(0,t.i(75254).f)("loader-circle",[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56",key:"13zald"}]]);t.s(["f",0,e],31278)},63488,t=>{"use strict";let e=(0,t.i(75254).f)("mail",[["path",{d:"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7",key:"132q7q"}],["rect",{x:"2",y:"4",width:"20",height:"16",rx:"2",key:"izxlao"}]]);t.s(["f",0,e],63488)},46897,t=>{"use strict";let e=(0,t.i(75254).f)("map-pin",[["path",{d:"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",key:"1r0f0z"}],["circle",{cx:"12",cy:"10",r:"3",key:"ilqhr7"}]]);t.s(["f",0,e],46897)},43432,t=>{"use strict";let e=(0,t.i(75254).f)("phone",[["path",{d:"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384",key:"9njp5v"}]]);t.s(["f",0,e],43432)},55436,t=>{"use strict";let e=(0,t.i(75254).f)("search",[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]]);t.s(["f",0,e],55436)},51975,t=>{"use strict";let e=(0,t.i(75254).f)("tag",[["path",{d:"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z",key:"vktsd0"}],["circle",{cx:"7.5",cy:"7.5",r:".5",fill:"currentColor",key:"kqv944"}]]);t.s(["f",0,e],51975)},37727,t=>{"use strict";let e=(0,t.i(75254).f)("x",[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]);t.s(["X",0,e],37727)}]);