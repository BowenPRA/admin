import{i as e,r as t}from"./money-CpSaWlfO.js";import{d as n}from"./pricing-B7YNQyQW.js";import{n as r}from"./invoicePdf-48rLW0OY.js";function i(e){let t=String(e.student_names||``).replace(/[^\p{L}\p{N} ]/gu,``).replace(/\s+/g,`-`);return`${e.number}-${t}.pdf`}function a(i,a){let o=i.lang===`vi`,s=n(i.doc).total,c=i.period_label,l=e(i.due_date,i.lang),u=a.bank,d=!!i.inputs?.cashOnly&&!i.doc.flags?.bank;return{subject:o?`Thông báo học phí ${c}, năm học ${i.school_year} - ${i.student_names}`:`Fee announcement for ${c}, academic year ${i.school_year} - ${i.student_names}`,text:o?`Kính gửi Quý phụ huynh,

Palm River Academy xin gửi thông báo học phí ${c}, năm học ${i.school_year} cho ${i.student_names} (đính kèm file PDF).

Tổng thanh toán: ${t(s)} VNĐ
Hạn thanh toán: ${l}
${d?``:`
Thông tin chuyển khoản:
  Tên chủ tài khoản: ${u.holder}
  Số tài khoản: ${u.number}
  Ngân hàng: ${u.branch} (SWIFT: ${u.swift})

Phụ huynh chuyển tiền xong vui lòng chụp ảnh màn hình giao dịch thành công gửi lại cho trung tâm để đối chiếu.
`}
${r.vi}

Trân trọng,
Trung tâm Anh ngữ Palm River Academy`:`Dear Parents,

Please find attached the fee announcement for ${c}, academic year ${i.school_year}, for ${i.student_names}.

Total payment: ${t(s)} VND
Due date: ${l}
${d?``:`
Bank transfer details:
  Account holder: ${u.holder}
  Account number: ${u.number}
  Bank: ${u.branch} (SWIFT: ${u.swift})

After transferring, please send us a screenshot of the successful payment so we can verify it.
`}
${r.en}

Kind regards,
Palm River Academy English Center`}}export{i as n,a as t};