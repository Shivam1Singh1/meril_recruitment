frappe.ui.form.on("Employee Onboarding", {
  refresh: function (frm) {
        render_doc_verifier(frm);
    if (!frm.doc.holiday_list || !frm.doc.employee_onboarding_template) {
    frm.set_intro(null);
      frm.set_intro(
        "<b>Please select Holiday List and Employee Onboarding Template, and ensure background verification is completed before proceeding further.</b>",
        "red"
      );
    } else {
      frm.set_intro(null); // clear intro if filled
    }
  }
});

async function render_doc_verifier(frm) {
  const target_field = 'custom_verify_details';      // << your HTML field
  const ob = frm.doc || {};
  const rowsAll = ob.custom_documents_for_verification || [];
  const rows = rowsAll.filter(r => (r.attachments || '').trim()); // only with a file
  const wrap = frm.fields_dict[target_field]?.$wrapper;

  if (!wrap || !wrap.length) return;

  // simple styles once
  if (!frm._docver_css) {
    frm._docver_css = true;
    frappe.dom.set_style(`
      .docver .heading {display:flex;align-items:center;justify-content:space-between;font-weight:600;margin:4px 0 8px}
      .docver .meta {border:1px solid #e5e7eb;border-radius:12px;padding:10px;margin-bottom:10px}
      .docver .meta table{width:100%}
      .docver .meta th{width:220px;text-align:left;color:#475569;padding-right:8px}
      .docver .frame{height:72vh;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;margin-bottom:10px}
      .docver .controls{display:flex;gap:8px;align-items:center}
    `);
  }

  if (!rows.length) {
    wrap.html(`
      <div class="docver">
        <div class="heading">DOCUMENT VERIFICATION – REVIEWER</div>
        <div class="meta">No attachments to review.</div>
      </div>
    `);
    return;
  }

  // current index (persist during this session)
  if (typeof frm._docver_idx !== 'number') {
    const firstPending = rows.findIndex(r => !['approved','rejected'].includes((r.status || '').toLowerCase()));
    frm._docver_idx = firstPending === -1 ? 0 : firstPending;
  }
  const clamp = i => Math.max(0, Math.min(rows.length - 1, i));

  function previewHTML(url) {
    const u = (url || '').toLowerCase();
    const isImg = /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(u);
    const isPdf = /\.pdf$/.test(u);
    if (isImg) {
      return `<div class="frame" style="display:flex;align-items:center;justify-content:center">
                <img src="${frappe.utils.escape_html(url)}" style="max-width:100%;max-height:100%">
              </div>`;
    }
    if (isPdf) {
      return `<div class="frame">
                <iframe src="${frappe.utils.escape_html(url)}#toolbar=1&view=FitH" style="width:100%;height:100%;border:0"></iframe>
              </div>`;
    }
    return `<div class="frame" style="display:flex;align-items:center;justify-content:center">
              <div style="text-align:center">
                <div style="margin-bottom:8px">Preview not available.</div>
                <a href="${frappe.utils.escape_html(url)}" target="_blank">Open / Download</a>
              </div>
            </div>`;
  }

  async function set_status(row, newStatus, idx) {
    try {
      await frappe.call({
        method: 'frappe.client.set_value',
        args: {
          doctype: 'Onboarding Document Verification',
          name: row.name,
          fieldname: { status: newStatus }
        }
      });
      row.status = newStatus;
      // advance if not last; otherwise stay
      render(idx < rows.length - 1 ? idx + 1 : idx);
    } catch (e) {
      frappe.msgprint({ title: 'Error', message: 'Could not update status. Check permissions and try again.', indicator: 'red' });
      render(idx);
    }
  }

  function render(index) {
    frm._docver_idx = clamp(index);
    const i = frm._docver_idx;
    const row = rows[i];

    const status = (row.status || 'Pending');
    const approved = status.toLowerCase() === 'approved';
    const rejected = status.toLowerCase() === 'rejected';

    const html = `
      <div class="docver">
        <div class="heading">
          <div>DOCUMENT VERIFICATION – REVIEWER</div>
          <div style="color:#64748b">${i + 1} / ${rows.length}</div>
        </div>

        <div class="meta">
          <table>
            <tr><th>Document</th><td>${frappe.utils.escape_html(row.document || '-')}</td></tr>
            <tr><th>Linked Field</th><td>${frappe.utils.escape_html(row.fieldname || '-')}</td></tr>
            <tr><th>Current Status</th><td>${frappe.utils.escape_html(status)}</td></tr>
            <tr><th>File</th><td><a href="${frappe.utils.escape_html(row.attachments)}" target="_blank">Open in new tab</a></td></tr>
          </table>
        </div>

        ${previewHTML(row.attachments)}

        <div class="controls">
          <button class="btn btn-default docver-prev" ${i === 0 ? 'disabled' : ''}>◀ Prev</button>
          <button class="btn btn-default docver-next" ${i === rows.length - 1 ? 'disabled' : ''}>Next ▶</button>
          <div style="flex:1"></div>
          <button class="btn btn-danger docver-reject" ${rejected ? 'disabled' : ''}>${rejected ? 'Rejected ✗' : 'Reject'}</button>
          <button class="btn btn-primary docver-approve" ${approved ? 'disabled' : ''}>${approved ? 'Approved ✓' : 'Approve'}</button>
        </div>
      </div>
    `;

    wrap.html(html);

    // events (rebind each render)
    wrap.off('.docver');
    wrap.on('click.docver', '.docver-prev', () => render(i - 1));
    wrap.on('click.docver', '.docver-next', () => render(i + 1));

    wrap.on('click.docver', '.docver-approve', async function () {
      $(this).prop('disabled', true).text('Approving...');
      await set_status(row, 'Approved', i);
    });

    wrap.on('click.docver', '.docver-reject', async function () {
      frappe.confirm('Reject this document?', async () => {
        $(this).prop('disabled', true).text('Rejecting...');
        await set_status(row, 'Rejected', i);
      });
    });
  }

  render(frm._docver_idx);
}
frappe.ui.form.on('Onboarding Document Verification', {
    preview: function (frm, cdt, cdn) {
        const row = locals[cdt][cdn];
        const file_url = (row.attachments || '').trim();

        if (!file_url) {
            frappe.msgprint('No attachment found');
            return;
        }

        const fileExt = file_url.split('.').pop().toLowerCase();
        const isImage = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(fileExt);
        const isPDF = fileExt === 'pdf';

        let content = '';

        if (isImage) {
            content = `<div style="text-align:center;">
                <img src="${file_url}" style="max-width:100%; max-height:80vh; border-radius:8px;">
            </div>`;
        } else if (isPDF) {
            content = `<iframe src="${file_url}" style="width:100%; height:80vh; border:none;"></iframe>`;
        } else {
            content = `<p style="text-align:center;">Preview not supported for this file type.<br>
                <a href="${file_url}" target="_blank">Open File</a></p>`;
        }

        const d = new frappe.ui.Dialog({
            title: 'File Preview',
            size: 'large',
            primary_action_label: 'Close',
            primary_action: () => d.hide()
        });

        d.$body.html(content);
        d.show();
    }
});
