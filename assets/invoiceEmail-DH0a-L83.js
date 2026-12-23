import{i as e,r as t}from"./money-CpSaWlfO.js";import{d as n}from"./pricing-D_3J6pkQ.js";import{n as r}from"./invoicePdf-J2HEVVMa.js";function i(e){let t=String(e.student_names||``).replace(/[^\p{L}\p{N} ]/gu,``).replace(/\s+/g,`-`);return`${e.number}-${t}.pdf`}function a(i,a){let o=i.lang===`vi`,s=n(i.doc).total,c=Math.max(0,Number(i.paid)||0),l=c>0&&c>=s,u=i.period_label,d=e(i.due_date,i.lang),f=a.bank,p=!!i.inputs?.cashOnly&&!i.doc.flags?.bank||l,m=c?[o?`Tổng cộng: ${t(s)} VNĐ`:`Total: ${t(s)} VND`,o?`Đã thanh toán: ${t(c)} VNĐ`:`Received: ${t(c)} VND`,...l?[]:[o?`Còn lại cần thanh toán: ${t(s-c)} VNĐ`:`Balance to pay: ${t(s-c)} VND`]].join(`
`):o?`Tổng thanh toán: ${t(s)} VNĐ`:`Total payment: ${t(s)} VND`,h=l?o?`Khoản phí này đã được thanh toán đủ, phụ huynh không cần thanh toán thêm.`:`This has been paid in full. There is nothing more to pay.`:o?`Hạn thanh toán: ${d}`:`Due date: ${d}`;return{subject:o?`Thông báo học phí ${u}, năm học ${i.school_year} - ${i.student_names}`:`Fee announcement for ${u}, academic year ${i.school_year} - ${i.student_names}`,text:o?`Kính gửi Quý phụ huynh,

Palm River Academy xin gửi thông báo học phí ${u}, năm học ${i.school_year} cho ${i.student_names} (đính kèm file PDF).

${m}
${h}
${p?``:`
Thông tin chuyển khoản:
  Tên chủ tài khoản: ${f.holder}
  Số tài khoản: ${f.number}
  Ngân hàng: ${f.branch} (SWIFT: ${f.swift})

Phụ huynh chuyển tiền xong vui lòng chụp ảnh màn hình giao dịch thành công gửi lại cho trung tâm để đối chiếu.
`}
${r.vi}

Trân trọng,
Trung tâm Anh ngữ Palm River Academy`:`Dear Parents,

Please find attached the fee announcement for ${u}, academic year ${i.school_year}, for ${i.student_names}.

${m}
${h}
${p?``:`
Bank transfer details:
  Account holder: ${f.holder}
  Account number: ${f.number}
  Bank: ${f.branch} (SWIFT: ${f.swift})

After transferring, please send us a screenshot of the successful payment so we can verify it.
`}
${r.en}

Kind regards,
Palm River Academy English Center`}}export{i as n,a as t};