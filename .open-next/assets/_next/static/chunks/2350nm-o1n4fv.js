(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,61349,t=>{"use strict";t.i(36180),t.i(61086);var e=t.i(27215),i=t.i(33842);async function o(t,o){let a=t.name.split(".").pop()||"jpg",n=`${o}/${Date.now()}-${Math.random().toString(36).slice(2)}.${a}`,s=(0,e.C)(i.g,n);return await (0,e.u)(s,t,{contentType:t.type}),(0,e.k)(s)}t.i(39685),t.s(["f",0,o])},39685,t=>{"use strict";var e=t.i(73134);let i=t=>Math.round((t+Number.EPSILON)*100)/100,o=`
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
`;function a(t,e){if(!t.length)return!1;let a=window.open("","_blank","width=960,height=1000");if(!a)return!1;let n=`${window.location.origin}/logo.png`,s=t.map((o,a)=>(function(t,e,o,a=!1){let n=!!t.is_inter_state,s=t.items||[],r=new Map;s.forEach(t=>{let e=Number(t.gst_rate??0),i=r.get(e)||{taxable:0,cgst:0,sgst:0,igst:0,total:0};i.taxable+=Number(t.taxable_amount||0),i.cgst+=Number(t.cgst_amount||0),i.sgst+=Number(t.sgst_amount||0),i.igst+=Number(t.igst_amount||0),i.total+=Number(t.total_amount||0),r.set(e,i)});let d=s.map((t,i)=>`
      <tr>
        <td style="text-align:center;color:#64748b;">${i+1}</td>
        <td>
          <div style="font-weight:700;color:#0f172a;">${t.name}</div>
          ${t.weight?`<div style="font-size:11px;color:#64748b;margin-top:2px;">Pack Size: ${t.weight}</div>`:""}
        </td>
        <td style="text-align:center;font-family:monospace;color:#334155;">${t.hsn||e.default_hsn||"0910"}</td>
        <td style="text-align:center;font-weight:600;">${Number(t.quantity).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(t.rate).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(t.taxable_amount).toFixed(2)}</td>
        ${n?`<td style="text-align:right;">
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
      </tr>`).join(""),l=Array.from(r.entries()).map(([t,e])=>`
      <tr class="slab-row">
        <td></td>
        <td></td>
        <td style="text-align:center;color:#475569;font-weight:600;">@${t}%</td>
        <td></td>
        <td></td>
        <td style="text-align:right;font-weight:600;">₹${e.taxable.toFixed(2)}</td>
        ${n?`<td style="text-align:right;font-weight:600;">₹${e.igst.toFixed(2)}</td>`:`<td style="text-align:right;font-weight:600;">₹${e.cgst.toFixed(2)}</td>
               <td style="text-align:right;font-weight:600;">₹${e.sgst.toFixed(2)}</td>`}
        <td style="text-align:right;font-weight:700;">₹${e.total.toFixed(2)}</td>
      </tr>`).join(""),p=t.customer_address?"string"==typeof t.customer_address?t.customer_address:`${t.customer_address.street||""}${t.customer_address.landmark?", "+t.customer_address.landmark:""}<br/>${t.customer_address.city||""}, ${t.customer_address.state||""} - ${t.customer_address.pincode||""}`:"",g=Number(t.grand_total||0),c=Math.round(g),x=i(c-g),m="paid"===t.payment_status;return`
        <div class="page${a?" page-break":""}">
          <!-- Header -->
          <div class="top-bar">
            <div class="brand-wrap">
              <img src="${o}" alt="${e.company_name||"RNRFoods"}" style="width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid #e2e8f0;background:#fff;padding:3px;" />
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
              <div><strong>Supply:</strong> ${n?"Inter-State (IGST)":"Intra-State (CGST + SGST)"}</div>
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
                ${n?'<th style="text-align:right;">IGST</th>':'<th style="text-align:right;">CGST</th><th style="text-align:right;">SGST</th>'}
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
                      ${n?"<td></td>":"<td></td><td></td>"}
                      <td style="text-align:right;font-weight:600;">₹${Number(t.delivery_charge).toFixed(2)}</td>
                    </tr>`:""}
              ${l}
              <tr class="total-row">
                <td colspan="5" style="text-align:right;text-transform:uppercase;font-size:11px;color:#0284c7;">Total</td>
                <td style="text-align:right;">₹${Number(t.taxable_total||0).toFixed(2)}</td>
                ${n?`<td style="text-align:right;">₹${Number(t.igst_total||0).toFixed(2)}</td>`:`<td style="text-align:right;">₹${Number(t.cgst_total||0).toFixed(2)}</td>
                       <td style="text-align:right;">₹${Number(t.sgst_total||0).toFixed(2)}</td>`}
                <td style="text-align:right;">₹${g.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <!-- Bottom Summary (never splits across pages) -->
          <div class="summary-block">
          <div class="bottom-grid">
            <div>
              <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:700;">Total in Words</div>
              <div style="font-weight:700;color:#0f172a;margin-top:3px;font-size:12.5px;">
                ₹ ${function(t){if(!t||t<=0)return"Zero Rupees Only";let e=["","One ","Two ","Three ","Four ","Five ","Six ","Seven ","Eight ","Nine ","Ten ","Eleven ","Twelve ","Thirteen ","Fourteen ","Fifteen ","Sixteen ","Seventeen ","Eighteen ","Nineteen "],i=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"],o=t=>t<20?e[t]:i[Math.floor(t/10)]+(t%10!=0?" "+e[t%10]:""),a=t=>{let e="",i=Math.floor(t/1e7),n=Math.floor((t-=1e7*i)/1e5),s=Math.floor((t-=1e5*n)/1e3),r=Math.floor((t-=1e3*s)/100);return t-=100*r,i>0&&(e+=a(i)+" Crore "),n>0&&(e+=o(n)+" Lakh "),s>0&&(e+=o(s)+" Thousand "),r>0&&(e+=o(r)+" Hundred "),t>0&&(e+=(""!==e?"and ":"")+o(t)),e.trim()},n=Math.round(100*t)/100,s=Math.floor(n),r=Math.round((n-s)*100),d=a(s)+" Rupees";return r>0&&(d+=" and "+a(r)+" Paise"),(d+" Only").replace(/\s+/g," ")}(c)}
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
              ${n?`<div class="totals-row"><span class="totals-label">IGST</span><span>₹${Number(t.igst_total||0).toFixed(2)}</span></div>`:`<div class="totals-row"><span class="totals-label">CGST</span><span>₹${Number(t.cgst_total||0).toFixed(2)}</span></div>
                     <div class="totals-row"><span class="totals-label">SGST</span><span>₹${Number(t.sgst_total||0).toFixed(2)}</span></div>`}
              <div class="totals-row">
                <span class="totals-label">Total Tax Amount</span>
                <span>₹${Number(t.tax_total||0).toFixed(2)}</span>
              </div>
              ${Number(t.discount_amount||0)>0?`<div class="totals-row" style="color:#16a34a;"><span>DISCOUNT</span><span>(-) ₹${Number(t.discount_amount).toFixed(2)}</span></div>`:""}
              ${Number(t.delivery_charge||0)>0?`<div class="totals-row"><span class="totals-label">Delivery Charge</span><span>₹${Number(t.delivery_charge).toFixed(2)}</span></div>`:""}
              ${Math.abs(x)>0?`<div class="totals-row"><span class="totals-label">Rounded Off</span><span>${x>=0?"+":""}₹${x.toFixed(2)}</span></div>`:""}
              <div class="totals-row" style="border-top:2px solid #0284c7;padding-top:6px;margin-top:6px;font-size:15px;font-weight:800;color:#0f172a;">
                <span style="color:#0284c7;">TOTAL AMOUNT</span>
                <span>₹${c.toLocaleString("en-IN")}.00</span>
              </div>
              <div class="totals-row" style="font-size:13px;font-weight:700;color:${m?"#166534":"#0f172a"};">
                <span class="totals-label">${m?"Amount Paid":"Amount Due"}</span>
                <span>₹${m?"0.00":`${c.toLocaleString("en-IN")}.00`}</span>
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
  `})(o,e,n,a<t.length-1)).join("\n"),r=1===t.length?`Tax Invoice ${t[0].invoice_number||t[0].id}`:`Tax Invoices (${t.length} Bills)`;return a.document.write(`
    <html>
      <head>
        <title>${r}</title>
        <style>${o}</style>
      </head>
      <body>
        <div class="no-print" style="max-width:820px;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="font-size:12px;font-weight:600;color:#475569;">
            ${1===t.length?"1 Tax Invoice ready":`${t.length} Tax Invoices ready — click Print / Save as PDF to export all in 1 PDF`}
          </div>
          <button onclick="window.print()" style="padding:10px 20px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">Print / Save as PDF</button>
        </div>
        ${s}
      </body>
    </html>
  `),a.document.close(),!0}async function n(t){return s([t],t.settings)}async function s(t,i){if(!t||0===t.length)return!1;let o=window.open("","_blank","width=950,height=1000");if(!o)return!1;let a=window.location.origin,n=await Promise.all(t.map(t=>{let i=a?`${a}/box/${t.orderId}`:`RNR-BOX:${t.orderId}`;return e.default.toDataURL(i,{width:240,margin:1,errorCorrectionLevel:"L"})})),s=t.map((t,e)=>{let o=t.address?"string"==typeof t.address?t.address:`${t.address.street||""}${t.address.landmark?", "+t.address.landmark:""}<br/>${t.address.city||""}, ${t.address.state||""} - <strong>${t.address.pincode||""}</strong>`:"",s=(t.items||[]).reduce((t,e)=>t+(Number(e.quantity)||1),0),r="cod"===t.paymentStatus,d=t.createdAt?new Date(t.createdAt).toLocaleDateString("en-IN"):new Date().toLocaleDateString("en-IN"),l=n[e];return`
        <div class="label">
          <!-- Top Payment & Order Banner -->
          <div class="pay-bar">
            <div style="font-weight:800;font-size:11.5px;">
              ${r?`COD COLLECT AMOUNT: Rs. ${Number(t.totalAmount||0).toFixed(2)}`:`PREPAID ORDER • VALUE: Rs. ${Number(t.totalAmount||0).toFixed(2)}`}
            </div>
            <div style="font-family:monospace;font-weight:800;font-size:11px;">#${t.orderId}</div>
          </div>

          <!-- Delivery Address + Box QR -->
          <div class="sec">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div style="flex:1;min-width:0;">
                <div class="lbl-head">DELIVERY ADDRESS (TO):</div>
                <div style="font-size:15px;font-weight:800;color:#000;">${t.customerName}</div>
                <div style="font-size:12px;line-height:1.4;margin-top:3px;">${o}</div>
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
                  <div><strong>Sold By / Ship From:</strong> ${i.company_name||"RNR Foods"}</div>
                  <div>${i.address||""}${i.phone?` • Ph: ${i.phone}`:""}</div>
                </div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div class="surface-box">
                  <div style="font-size:9px;font-weight:800;letter-spacing:0.6px;">SURFACE</div>
                  <div style="font-size:8px;border-top:1px solid #111;margin-top:2px;padding-top:2px;">${r?"COD":"PREPAID"}</div>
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
            <span>Total Units in Box: ${s} pcs (${(t.items||[]).length} SKUs)</span>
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
              Ordered Through: ${i.company_name||"RNR Foods"}
            </div>
          </div>
        </div>
      `}).join("");return o.document.write(`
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
          ${s}
        </div>
      </body>
    </html>
  `),o.document.close(),!0}t.s(["a",0,{company_name:"RNRFoods",gstin:"",fssai_number:"",state:"Karnataka",address:"RS No 763B, Plot No 4 Manjunatha Nelya, Shabari nagar, A Block, RANEBENNUR-581 115.",phone:"",email:"rnrfoods.vd@gmail.com",default_hsn:"0910",default_gst_rate:5,tax_inclusive:!0,invoice_prefix:"INV-",bank_name:"",account_number:"",ifsc_code:"",upi_id:"",terms:"Thank you for your business. Goods once sold will not be taken back."},"b",0,function(t){let e=(t.companyState||"Maharashtra").trim().toLowerCase(),o=(t.customerState||e).trim().toLowerCase(),a=!!(o&&e&&o!==e),n=!1!==t.taxInclusive,s=t.defaultHsn||"0910",r=Number(t.defaultGstRate??5),d=t.items.map(t=>{let e=Math.max(1,Number(t.quantity)||1),o=Math.max(0,Number(t.rate)||0),d=Number(t.gst_rate??r),l=i(e*o),p=0,g=0,c=0;n?(p=d>0?i(l/(1+d/100)):l,g=i(l-p),c=l):(g=i((p=l)*d/100),c=i(p+g));let x=a?0:i(g/2),m=a?0:i(g-x),f=a?g:0;return{name:t.name,weight:t.weight||"",hsn:t.hsn||s,quantity:e,rate:o,gst_rate:d,taxable_amount:p,cgst_rate:a?0:d/2,cgst_amount:x,sgst_rate:a?0:d/2,sgst_amount:m,igst_rate:a?d:0,igst_amount:f,total_amount:c}}),l=i(d.reduce((t,e)=>t+e.taxable_amount,0)),p=i(d.reduce((t,e)=>t+e.cgst_amount,0)),g=i(d.reduce((t,e)=>t+e.sgst_amount,0)),c=i(d.reduce((t,e)=>t+e.igst_amount,0)),x=i(p+g+c),m=i(d.reduce((t,e)=>t+e.total_amount,0)),f=i(Math.max(0,Number(t.discountAmount)||0)),u=i(Math.max(0,Number(t.deliveryCharge)||0)),b=i(Math.max(0,m-f+u));return{is_inter_state:a,tax_inclusive:n,items:d,taxable_total:l,cgst_total:p,sgst_total:g,igst_total:c,tax_total:x,discount_amount:f,delivery_charge:u,grand_total:b}},"T",0,s,"E",0,a,"d",0,n,"K",0,function(t,e){return a([t],e)}])},31278,t=>{"use strict";let e=(0,t.i(75254).f)("loader-circle",[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56",key:"13zald"}]]);t.s(["f",0,e],31278)},27612,t=>{"use strict";let e=(0,t.i(75254).f)("trash-2",[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]]);t.s(["f",0,e],27612)},69074,t=>{"use strict";let e=(0,t.i(75254).f)("upload",[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]]);t.s(["f",0,e],69074)},37727,t=>{"use strict";let e=(0,t.i(75254).f)("x",[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]);t.s(["X",0,e],37727)}]);