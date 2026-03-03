frappe.ui.form.on("Job Offer", {
  validate: function (frm) {
    if (!frm.doc.custom_expected_doj) {
      frappe.validated = false;

      frappe.msgprint({
        title: __("Expected DOJ Missing"),
        indicator: "red",
        message: __(
          "Please fill the Expected Date of Joining before creating this Job Offer. <br><br> Go to <a href='/app/job-applicant/{0}' target='_blank'>{1}</a> to update.",
          [frm.doc.job_applicant, frm.doc.applicant_name || frm.doc.applicant],
        ),
      });
    }
  },

  custom_ctc_per_annum: function (frm) {
    recalc_ctc(frm);
  },
  custom_bonus: function (frm) {
    recalc_ctc(frm);
  },
  refresh: function (frm) {
    if (!frm.is_new()) {
      if (frm.doc.job_applicant) {
        render_final_interview_record(frm);
      }
    }
  },
  job_applicant: function (frm) {
    if (frm.doc.job_applicant) {
      render_final_interview_record(frm);
    }
  },
});


function recalc_ctc(frm) {
  if (!frm.doc.custom_ctc_per_annum) {
    frm.set_value({
      custom_ctc_per_month: null,
      custom_basic_salary: null,
      custom_hra: null,
      custom_pf: null,
      custom_bonus: null,
      custom_conveyance_allowance: null,
    });
    return;
  }

  if (frm.__from_script) return;
  frm.__from_script = true;

  const yearly = Number(frm.doc.custom_ctc_per_annum) || 0;
  const monthly = Math.round(yearly / 12);

  const basic = Math.round(monthly * 0.5); // 50%
  const hra = Math.round(basic * 0.3); // 30%
  const bonus = Math.round(basic * 0.2); // 20%
  const pf = Math.round(basic * 0.12); // 12%

  const conveyance = Math.max(0, monthly - basic - hra - bonus - pf);

  frm.set_value({
    custom_ctc_per_month: monthly,
    custom_basic_salary: basic,
    custom_hra: hra,
    custom_bonus: bonus,
    custom_pf: pf,
    custom_conveyance_allowance: conveyance,
  });

  frm.__from_script = false;
}

function render_final_interview_record(frm) {
  frappe.call({
    method: "frappe.client.get",
    args: {
      doctype: "Job Applicant",
      name: frm.doc.job_applicant,
    },
    callback(r) {
      if (!r.message) return;

      const d = r.message;

      // -----------------------------
      // Timeline Styling (High Visibility)
      // -----------------------------
      const notes = (d.custom_crm_note || []).sort(
        (a, b) => new Date(a.added_on) - new Date(b.added_on),
      );

      let notes_html = "";
      notes.forEach((n, i) => {
        notes_html += `
                    <div style="display: flex; margin-bottom: 24px; position: relative;">
                        <div style="flex: 0 0 50px; display: flex; flex-direction: column; align-items: center;">
                            <div style="width: 32px; height: 32px; border-radius: 50%; background: #1e293b; color: white; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold; z-index: 2;">${i + 1}</div>
                            ${i < notes.length - 1 ? '<div style="width: 3px; height: 100%; background: #e2e8f0; position: absolute; top: 32px; z-index: 1;"></div>' : ""}
                        </div>
                        <div style="flex: 1; background: #ffffff; padding: 16px 20px; border-radius: 10px; border: 1px solid #e2e8f0; margin-left: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);">
                            <div style="font-weight: 800; color: #0f172a; margin-bottom: 6px; font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">${n.custom_comment_type || "Note"}</div>
                            <div style="color: #334155; font-size: 16px; line-height: 1.5; margin-bottom: 10px;">${n.note || "—"}</div>
                            <div style="font-size: 13px; color: #64748b; font-weight: 500; display: flex; justify-content: space-between; border-top: 1px solid #f1f5f9; pt: 8px;">
                                <span>👤 ${n.added_by}</span>
                                <span>📅 ${frappe.datetime.str_to_user(n.added_on)}</span>
                            </div>
                        </div>
                    </div>
                `;
      });

      // -----------------------------
      // CTC Logic
      // -----------------------------
      let percent_inc_html = "—";
      if (d.custom_previous_salary && d.custom_ctc_finalized) {
        const percent_inc = (
          ((d.custom_ctc_finalized - d.custom_previous_salary) /
            d.custom_previous_salary) *
          100
        ).toFixed(2);
        percent_inc_html = `<span style="background: #059669; color: #ffffff; padding: 6px 14px; border-radius: 8px; font-weight: 800; font-size: 16px;">↑ ${percent_inc}% Hike</span>`;
      }

      // -----------------------------
      // Main HTML Template
      // -----------------------------
      const html = `
                <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; max-width: 1000px; margin: 20px auto; background: #f8fafc; border-radius: 20px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);">
                    
                    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 40px; color: white; border-bottom: 4px solid #10b981;">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <h2 style="margin: 0; font-size: 32px; font-weight: 900; letter-spacing: -1px; color: #f8fafc;">${d.applicant_name}</h2>
                                <div style="margin-top: 8px; display: inline-block; background: rgba(16, 185, 129, 0.2); color: #34d399; padding: 4px 12px; border-radius: 6px; font-weight: 600; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
                                    ${d.custom_designation_finalized || "Candidate"}
                                </div>
                            </div>
                            <div style="text-align: right;">
                                <div style="font-size: 12px; text-transform: uppercase; color: #94a3b8; letter-spacing: 2px; margin-bottom: 4px;">Final Interview Record</div>
                                <div style="font-size: 18px; font-weight: 700; color: #f8fafc;">ID: ${d.name}</div>
                            </div>
                        </div>
                    </div>

                    <div style="padding: 32px;">
                        
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px;">
                            <div style="background: white; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0;">
                                ${info_row("📍 Location", d.custom_location)}
                                ${info_row("🏢 Company", d.custom_company_finalized)}
                                ${info_row("💼 Designation", d.custom_designation_finalized)}
                            </div>
                            <div style="background: white; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0;">
                                ${info_row("🤝 Joining Date", d.custom_expected_doj ? frappe.datetime.str_to_user(d.custom_expected_doj) : "—", "#059669")}
                                ${info_row("👥 Department", d.custom_department)}
                                ${info_row("👑 Reporting Head", d.custom_reporting_head_name)}
                            </div>
                        </div>

                        <div style="background: #ffffff; padding: 32px; border-radius: 16px; border: 1px solid #e2e8f0; margin-bottom: 32px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);">
                            <h4 style="font-size: 16px; text-transform: uppercase; color: #64748b; letter-spacing: 1.5px; margin-bottom: 24px; font-weight: 800; display: flex; align-items: center;">
                                <span style="background: #1e293b; color: white; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; border-radius: 6px; margin-right: 12px; font-size: 14px;">$</span>
                                Compensation Breakdown
                            </h4>
                            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px;">
                                <div style="padding: 24px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center;">
                                    <div style="font-size: 14px; color: #64748b; font-weight: 600; margin-bottom: 8px;">CURRENT CTC</div>
                                    <div style="font-size: 22px; font-weight: 800; color: #1e293b;">${frappe.format(d.custom_previous_salary || 0, { fieldtype: "Currency" })}</div>
                                </div>
                                <div style="padding: 24px; background: #f0fdf4; border-radius: 12px; border: 2px solid #10b981; text-align: center; transform: scale(1.05); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);">
                                    <div style="font-size: 14px; color: #059669; font-weight: 700; margin-bottom: 8px;">PROPOSED CTC</div>
                                    <div style="font-size: 24px; font-weight: 900; color: #064e3b;">${frappe.format(d.custom_ctc_finalized || 0, { fieldtype: "Currency" })}</div>
                                </div>
                                <div style="padding: 24px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center; display: flex; flex-direction: column; justify-content: center; align-items: center;">
                                    <div style="font-size: 14px; color: #64748b; font-weight: 600; margin-bottom: 12px;">HIKE STATUS</div>
                                    ${percent_inc_html}
                                </div>
                            </div>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 48px; margin-bottom: 40px; padding: 0 10px;">
                            <div>
                                <h4 style="font-size: 14px; color: #1e293b; font-weight: 800; text-transform: uppercase; margin-bottom: 16px; border-left: 4px solid #334155; padding-left: 12px;">Contract Details</h4>
                                ${simple_row("Division", d.custom_division_finalized)}
                                ${simple_row("Replacement Type", "NEW")}
                                ${simple_row("Bond Period", d.custom_bond_if_any || "No Bond")}
                            </div>
                            <div>
                                <h4 style="font-size: 14px; color: #1e293b; font-weight: 800; text-transform: uppercase; margin-bottom: 16px; border-left: 4px solid #334155; padding-left: 12px;">Process Details</h4>
                                ${simple_row("Lead Recruiter", d.custom_recruiter_name)}
                                ${simple_row("Performance Incentives", "NA")}
                                ${simple_row("Current Status", "Finalized", "#059669")}
                            </div>
                        </div>

                        <div style="height: 1px; background: linear-gradient(to right, transparent, #cbd5e1, transparent); margin: 40px 0;"></div>

                        <h4 style="font-size: 16px; font-weight: 800; color: #1e293b; text-transform: uppercase; margin-bottom: 24px; display: flex; align-items: center;">
                            <span style="margin-right: 12px;">⏳</span> Approval Trail
                        </h4>
                        <div style="padding-left: 8px;">
                            ${notes_html || "<p style='color: #94a3b8; font-size: 16px;'>No activity logs found for this applicant.</p>"}
                        </div>
                    </div>
                </div>
            `;

      frm.fields_dict.custom_final_interview_record.$wrapper.html(html);
    },
  });
}

// ---------------- Modern Helpers (Font 16px) ----------------
function info_row(label, value, valColor = "#0f172a") {
  return `
        <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9;">
            <span style="color: #64748b; font-size: 16px; font-weight: 500;">${label}</span>
            <span style="font-weight: 700; color: ${valColor}; font-size: 16px;">${value || "—"}</span>
        </div>
    `;
}

function simple_row(label, value, valColor = "#0f172a") {
  return `
        <div style="display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px dashed #e2e8f0;">
            <span style="color: #475569; font-size: 16px;">${label}</span>
            <span style="font-weight: 600; color: ${valColor}; font-size: 16px;">${value || "—"}</span>
        </div>
    `;
}
