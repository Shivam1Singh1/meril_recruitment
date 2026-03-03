// Copyright (c) 2024, Prathamesh Jadhav and contributors
// For license information, please see license.txt

frappe.ui.form.on("No Dues Clearance", {
    refresh(frm) {
    if (!frm.is_new()) {
      render_consolidated_view(frm);
    } else {
      const w = frm.fields_dict.consolidated_view?.$wrapper;
      if (w) w.html('<div class="text-muted">Save the document to see the consolidated view.</div>');
    }
  },
  recovery_amount_for_it: function (frm) {
    if (frm.doc.recovery_amount_for_it > 0 && frm.doc.if_damaged_deductions) {
      frm.set_value("it_recovery_amount", frm.doc.recovery_amount_for_it);
  }else{
    frm.set_value("it_recovery_amount", 0);
  }
  },
  recovery_amount_for_safety: function (frm) {
    if (frm.doc.recovery_amount_for_safety > 0) {
      frm.set_value("safety_recovery_amount", frm.doc.recovery_amount_for_safety);
    }else{
      frm.set_value("safety_recovery_amount", 0);
    }
  },
  recovery_amount_for_simcug_if_applicable: function (frm) {
    if (frm.doc.recovery_amount_for_simcug_if_applicable > 0) {
      frm.set_value("simcug_recovery_amount", frm.doc.recovery_amount_for_simcug_if_applicable);
    }else{
      frm.set_value("simcug_recovery_amount", 0);
    }
  },
  recovery_amount_for_hr_plant_if_applicable: function (frm) {
    if (frm.doc.recovery_amount_for_hr_plant_if_applicable > 0) {
      frm.set_value("hr_plant_recovery_amount", frm.doc.recovery_amount_for_hr_plant_if_applicable);
    }else{
      frm.set_value("hr_plant_recovery_amount", 0);
    }
    },
    pending_loan_amount: function (frm) {
      if (frm.doc.pending_loan_amount > 0 && frm.doc.any_loan_against_salary=="Yes") {
        frm.set_value("loan_recovery_amount", frm.doc.pending_loan_amount);
      }else{
        frm.set_value("loan_recovery_amount", 0);
      }
    },
    pending_amount: function (frm) {
      if (frm.doc.any_advance_paid=="Yes" && frm.doc.pending_amount > 0) {
        frm.set_value("advance_recovery_amount", frm.doc.pending_amount);
      }else{
        frm.set_value("advance_recovery_amount", 0);
      }
    },
    recovery_amount_for_hr: function (frm) {
      if (frm.doc.recovery_amount_for_hr > 0) {
        frm.set_value("hr_admin_recovery_amount", frm.doc.recovery_amount_for_hr);
      }else{
        frm.set_value("hr_admin_recovery_amount", 0);
      }
    },
    recovery_amount_for_travel: function (frm) {
      if (frm.doc.recovery_amount_for_travel > 0 && frm.doc.any_deductions) {
        frm.set_value("travel_recovery_amount", frm.doc.recovery_amount_for_travel);
      }else{
        frm.set_value("travel_recovery_amount", 0);
      }
    },
    total_paid_leaves: function (frm) {
      if (frm.doc.total_paid_leaves < 0) {
        frm.set_value("total_pl_to_be_paid", 0);
      }else{
        frm.set_value("total_pl_to_be_paid", frm.doc.total_paid_leaves);
      }
    },  
    incentives: function (frm) {
      if (frm.doc.incentives < 0) {
        frm.set_value("incentives_to_be_paid", 0);
      }else{
        frm.set_value("incentives_to_be_paid", frm.doc.incentives);
      }
    },
    monthly_pending_expenses: function (frm) {
      if (frm.doc.monthly_pending_expenses.length > 0 && frm.doc.any_pending_expenses=="Yes") {
        frm.set_value("monthly_pending_expenses", frm.doc.monthly_pending_expenses);
        frm.set_value("f_and_f_expenses", frm.doc.monthly_pending_expenses);
      }else{
        frm.set_value("monthly_pending_expenses", 0);
        frm.set_value("f_and_f_expenses", 0);
      }
    },    
  before_save: function (frm) {
    //hr_user(frm);
    frappe.db 
      .get_value("Employee Separation", { employee: frm.doc.name }, [
        "custom_resignation_date",
        "custom_actual_last_working_date",
      ])
      .then((r) => {
        let values = r.message;
        if (!frm.doc.resigned_on) {
          frm.set_value("resigned_on", values.custom_resignation_date);
        }
        if (!frm.doc.last_working_date) {
          frm.set_value(
            "last_working_date",
            values.custom_actual_last_working_date
          );
        }
      });
  },
  current_leave_balance: function (frm) {
    update_total_paid_leaves(frm);
  },
  locked_pl_leaves_days: function (frm) {
    update_total_paid_leaves(frm);
  },
  create_it_asset_form: function (frm) {
    frappe.route_options = {
      no_dues_clearance: frm.doc.name,
    };
    frappe.new_doc("IT Asset Form");
  },

  // onload: function(frm) {
  //     if (!frm.is_new()) {
  //         //hr_user(frm);
  //         frappe.db.get_value('Employee Separation', {"employee":frm.doc.employee_code}, ['custom_resignation_date','custom_actual_last_working_date'])
  //     .then(r => {
  //         let values = r.message;
  //         frm.set_value('resigned_on', values.custom_resignation_date);
  //         frm.refresh_field("resigned_on")
  //         frm.set_value('last_working_date', values.custom_actual_last_working_date);
  //         frm.refresh_field("last_working_date")
  //     })
  //     }
  //     // else{
  //     //     frappe.db.get_value('Employee Separation', 'TASK00004', ['status', 'subject'])
  //     //     .then(r => {
  //     //         let values = r.message;
  //     //         console.log(values.status, values.subject)
  //     //     })
  //     // }
  // },
  validate: function (frm) {
    // List your select fields here
    let select_fields = [
      "it",
      "erp",
      "it_email",
      "travel_desk",
      "d_access_card",
      "credit_control",
    ];
    let approved = false;

    // Check if any of the select fields has the value "Approved"
    select_fields.forEach(function (field) {
      if (
        frm.doc[field] === "Approved" &&
        frm.doc["f_and_f_statement"] !== "Approved"
      ) {
        approved = true;
      }
    });

    // Update the status field if any select field is "Approved"
    // if (approved) {
    //     frm.set_value('status', 'In-Progress');
    //     frappe.db.get_value('Employee Separation', {"employee": frm.doc.name}, 'name')
    //     .then(r => {
    //         let docname = r.message.name;
    //         frappe.db.set_value('Employee Separation', docname, 'boarding_status', 'NDC In-Progress')
    //         .then(r => {

    //         })

    //     })
    // }
  },
  resigned_on: function (frm) {
    let date1 = new Date(frm.doc.date_of_joining);
    let date2 = new Date(frm.doc.resigned_on);
    let differenceInTime = date2.getTime() - date1.getTime();
    let differenceInDays = differenceInTime / (1000 * 3600 * 24);
    frm.set_value("number_of_days_served", differenceInDays);
    frm.refresh_field("number_of_days_served");
  },
  travel_desk_remarks(frm) {
    frm.set_value(
      "datetime",
      frappe.datetime.get_datetime_as_string(new Date())
    );
    frm.set_value("travel_desk_added_by", frappe.session.user);
    frm.refresh_field("travel_desk_added_by");
    frm.refresh_field("datetime");
  },
  cc_remarks(frm) {
    frm.set_value(
      "cc_datetime",
      frappe.datetime.get_datetime_as_string(new Date())
    );
    frm.refresh_field("cc_datetime");
  },
  a_remarks(frm) {
    frm.set_value("access_added_by", frappe.session.user);
    frm.refresh_field("access_added_by");
  },
  multi_line(frm) {
    frm.set_value(
      "finance_datetime",
      frappe.datetime.get_datetime_as_string(new Date())
    );
    frm.set_value("faddedby", frappe.session.user);
    frm.refresh_field("faddedby");
    frm.refresh_field("finance_datetime");
  },
  erp_remarks(frm) {
    frm.set_value("erp_added_by", frappe.session.user);
    frm.refresh_field("erp_added_by");
  },
  remarks(frm) {
    frm.set_value("added_by", frappe.session.user);
    frm.refresh_field("added_by");
  },
  it_remarks(frm) {
    frm.set_value("it_added_by", frappe.session.user);
    frm.refresh_field("it_added_by");
    frm.set_value("it_email", "Approved");
  },
  secondary_manager_remarks(frm) {
    frm.set_value("secondary_manager_added_by", frappe.session.user);
    frm.refresh_field("secondary_manager_added_by");
  },
  reporting_manager_remarks(frm) {
    frm.set_value("r_added_by", frappe.session.user);
    frm.refresh_field("r_added_by");
  },
  plant_hr_remarks(frm) {
    frm.set_value("plant_hr_added_by", frappe.session.user);
    frm.refresh_field("plant_hr_added_by");
  },
  hr_remarks(frm) {
    frm.set_value("hr_added_by", frappe.session.user);
    frm.refresh_field("hr_added_by");
  },
  status(frm) {
    if (frm.doc.status == "Completed") {
      frappe.db
        .get_value("Employee Separation", { employee: frm.doc.name }, "name")
        .then((r) => {
          let docname = r.message.name;
          frappe.db
            .set_value(
              "Employee Separation",
              docname,
              "boarding_status",
              "Completed"
            )
            .then((r) => {});
        });
    }
  },
});
function hr_user(frm) {
  // Get the fields from the first five tabs
  let fields_to_make_read_only = [];
  let tab_count = 0;

  frm.meta.fields.forEach(function (field) {
    if (field.fieldtype === "Tab Break") {
      tab_count++;
    }
    if (tab_count <= 5) {
      fields_to_make_read_only.push(field.fieldname);
    }
  });
  fields_to_make_read_only.forEach(function (fieldname) {
    frm.set_df_property(fieldname, "read_only", 1);
  });
}

function update_total_paid_leaves(frm) {
  const current_balance = flt(frm.doc.current_leave_balance);
  const locked_days = flt(frm.doc.locked_pl_leaves_days);
  frm.set_value("total_paid_leaves", current_balance + locked_days);
}

function render_consolidated_view(frm) {
  const w = frm.fields_dict.consolidated_view?.$wrapper;
  if (!w) return;

  const d = frm.doc;

  const h = (v) => (v == null ? '' : String(v)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;'));

  const yn = (v) => {
    const t = String(v).toLowerCase();
    if (['1','yes','y','true'].includes(t)) return 'Yes';
    if (['0','no','n','false'].includes(t)) return 'No';
    return h(v ?? '');
  };

  const statCls = (v) => {
    const s = String(v || '').toLowerCase();
    if (s === 'approved') return 'ok';
    if (s === 'pending') return 'warn';
    if (s === 'rejected') return 'err';
    return '';
  };

  const row = (label, val) => `<tr><th>${h(label)}</th><td>${h(val ?? '')}</td></tr>`;
  const rowYN = (label, val) => `<tr><th>${h(label)}</th><td>${yn(val)}</td></tr>`;
  const rowStat = (label, val) => `<tr><th>${h(label)}</th><td class="${statCls(val)}">${h(val ?? '')}</td></tr>`;

  const assetsRows = (d.hand_over_things || []).map(r =>
    `<tr><td>${h(r.item)}</td><td>${h(r.name)}</td></tr>`
  ).join('') || `<tr><td colspan="2">No asset rows.</td></tr>`;

  const html = `
<style>
  #ndc-cv { font-size: 13px; color: #222; }
  #ndc-cv .pf-title { text-align:center; margin: 0 0 6px; font-size: 20px; }
  #ndc-cv .pf-sub { text-align:center; color:#666; margin: 0 0 16px; font-size: 12px; }
  #ndc-cv .sec { margin-top: 16px; }
  #ndc-cv .sec-h { background:#f3f6fb; border-left:4px solid #3b82f6; padding:8px 12px; font-weight:700; text-transform:uppercase; font-size:12px; letter-spacing:.3px; }
  #ndc-cv .tbl { width:100%; border-collapse:collapse; }
  #ndc-cv .tbl th, #ndc-cv .tbl td { border:1px solid #e5e7eb; padding:6px 10px; vertical-align:top; }
  #ndc-cv .tbl th { background:#fafafa; width:34%; text-align:left; font-weight:600; }
  #ndc-cv .kvs { margin-top:6px; }
  #ndc-cv .badge { display:inline-block; padding:2px 8px; border-radius:12px; font-size:11px; border:1px solid #e5e7eb; background:#fff; margin-left:6px; }
  #ndc-cv .ok { color:#0a7a2f; font-weight:700; }
  #ndc-cv .warn { color:#b46900; font-weight:700; }
  #ndc-cv .err { color:#c1121f; font-weight:700; }
  #ndc-cv .note { color:#555; font-size:11px; margin-top:18px; text-align:center; }
  #ndc-cv .file-link { font-size:12px; }
</style>

<div id="ndc-cv">
  <h2 class="pf-title">No Dues Clearance – Consolidated View</h2>
  <p class="pf-sub">
    ${h(d.name_of_employee || '')}
    ${d.employee_code ? `<span class="badge">Emp Code: ${h(d.employee_code)}</span>` : ''}
    ${d.status ? `<span class="badge">Status: ${h(d.status)}</span>` : ''}
    ${d.resignation_id ? `<span class="badge">Resignation ID: ${h(d.resignation_id)}</span>` : ''}
  </p>

  <div class="sec">
    <div class="sec-h">Company & Role</div>
    <table class="tbl kvs">
      ${row('Company', d.company_name)}
      ${row('Division', d.division)}
      ${row('Department', d.department)}
      ${row('Location', d.location)}
      ${row('Designation', d.designation)}
      ${row('Employee Type', d.employee_type)}
      ${row('Reporting To (Emp Code)', d.reporting_to)}
      ${row('Senior Reporting Manager (Emp Code)', d.senior_reporting_manager)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Employment & Resignation</div>
    <table class="tbl kvs">
      ${row('Date of Joining', d.date_of_joining)}
      ${row('Resigned On', d.resigned_on)}
      ${row('Last Working Date', d.last_working_date)}
      ${row('Resignation LWD', d.resignation_lwd)}
      ${row('Number of Days Served', d.number_of_days_served)}
      ${row('Notice Period', d.notice_period)}
      ${row('Resignation Type', d.resignation_type)}
      ${row('Resignation ID', d.resignation_id)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Contact</div>
    <table class="tbl kvs">
      ${row('Official Email', d.email_id)}
      ${row('Company Email Status', d.company_email_id)}
      ${row('Personal Email', d.personal_email)}
      ${row('Mobile', d.cell_no)}
      ${row('Address of Communication', d.address_of_communication)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Attendance & Leaves</div>
    <table class="tbl kvs">
      ${rowYN('Attendance Closed', d.attendance)}
      ${row('Current Leave Balance', d.current_leave_balance)}
      ${row('Locked PL Leave Days', d.locked_pl_leaves_days)}
      ${row('Total Paid Leaves', d.total_paid_leaves)}
      ${row('HR Remarks', d.hr_remarks)}
      ${row('HR Added By', d.hr_added_by)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">ID & Access</div>
    <table class="tbl kvs">
      ${rowYN('Is ID Card', d.is_id_card)}
      ${row('ID Card Number', d.id_card)}
      ${rowStat('Access Card (Dept Status)', d.d_access_card)}
      ${row('Access Card Possession', d.a_is_access_card)}
      ${row('Access Card Remarks', d.a_remarks)}
      ${row('Access Section Added By', d.access_added_by)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Uniforms & Safety</div>
    <table class="tbl kvs">
      ${row('Uniforms (Overall)', d.uniforms_helmet)}
      ${row('Uniform – No. of Pairs', d.uniform_no_of_pairs)}
      ${rowYN('Uniform Not Provided', d.uniform_not_provided)}
      ${row('Helmet Status (Overall)', d.helmets_received)}
      ${rowYN('Helmet Possessed', d.helmet)}
      ${rowYN('Helmet Not Provided', d.helmet_not_provided)}
      ${rowStat('Safety Incharge', d.safety_incharge)}
      ${rowYN('Keys for Drawers/Cabinets', d.keys_for_drawers_cabinets_etc)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Assets & IT</div>
    <table class="tbl kvs">
      ${rowYN('PC/Laptop', d.pclaptop)}
      ${rowYN('SIM Card Handover Applicable', d.mobile_phonesim_card)}
      ${row('SIM Card Number', d.sim_card_no)}
      ${row('Mobile Phone Provided', d.mobile_phone)}
      ${rowYN('Company Car (IT/Asset Section)', d.if_company_car)}
      ${rowYN('Damaged Deductions Applicable', d.if_damaged_deductions)}
      ${row('IT Asset Form', d.it_asset_form)}
      ${rowStat('IT Email Status', d.it_email)}
      ${rowStat('IT Dept Status', d.it)}
      ${row('IT Remarks', d.it_remarks)}
      ${row('IT Added By', d.it_added_by)}
      ${rowYN('ERP Access Disabled', d.erp_id_disabled)}
      ${rowStat('ERP Dept Status', d.erp)}
      ${row('ERP Remarks', d.erp_remarks)}
      ${row('ERP Added By', d.erp_added_by)}
      ${row('Handover Remarks', d.hand_over_remarks)}
    </table>

    <div class="sec" style="margin-top:10px;">
      <div class="sec-h">Assets Handed Over (Child Table)</div>
      <table class="tbl kvs">
        <tr><th style="width:50%;">Item</th><th>Row Name</th></tr>
        ${assetsRows}
      </table>
    </div>
  </div>

  <div class="sec">
    <div class="sec-h">Approvals</div>
    <table class="tbl kvs">
      ${rowStat('Reporting Manager', d.d_reporting_manager)}
      ${row('Reporting Manager Remarks', d.reporting_manager_remarks)}
      ${row('Reporting Manager Email ID', d.reporting_manager_email_id)}
      ${row('Reporting Manager Added By', d.r_added_by)}

      ${row('Secondary Manager Remarks', d.secondary_manager_remarks)}
      ${row('Secondary Manager Added By', d.secondary_manager_added_by)}

      ${rowStat('HR Admin', d.hr_admin)}
      ${rowStat('HR (Final)', d.hr)}

      ${rowStat('Finance & Accounts', d.finance_and_accounts)}
      ${rowStat('Travel Desk', d.travel_desk)}
      ${rowStat('Credit Control', d.credit_control)}
      ${rowStat('ERP', d.erp)}
      ${rowStat('IT', d.it)}
      ${rowStat('IT Email', d.it_email)}
      ${rowStat('Safety Incharge', d.safety_incharge)}
      ${rowStat('Access Card (Dept)', d.d_access_card)}
      ${rowStat('F & F Statement (Dept)', d.f_and_f_statement)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Travel</div>
    <table class="tbl kvs">
      ${rowYN('Flight', d.flight)}
      ${rowYN('Train', d.train)}
      ${rowYN('Bus', d.bus)}
      ${rowYN('Any Flight Tickets Booked', d.any_flight_tickets_booked)}
      ${rowYN('Hotel Reservations Made', d.hotel_reservations_made)}
      ${row('Travel Desk Remarks', d.travel_desk_remarks)}
      ${row('Travel Desk Added By', d.travel_desk_added_by)}
      ${rowYN('Company Car (Travel)', d.company_car)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Finance</div>
    <table class="tbl kvs">
      ${row('Any Pending Expenses', d.any_pending_expenses)}
      ${row('Any Pending Advance Settlement', d.any_pending_advance_settlement)}
      ${row('Any Loan Against Salary', d.any_loan_against_salary)}
      ${row('Pending Loan Amount', d.pending_loan_amount)}
      ${row('Any Advance Paid', d.any_advance_paid)}
      ${row('Pending Amount', d.pending_amount)}
      ${row('Any Pending Expense To Be Claimed', d.any_pending_expense_to_be_claimed)}
      ${row('International Team Deduction', d.iternational_team_deduction)}
      ${row('Pending Collection', d.pending_collection)}
      ${row('NOC From Customers', d.noc_from_customers)}
      ${rowYN('Recovery Applicable', d.recovery_applicable)}
      ${row('Recovery Amount', d.recovery_amount)}
      ${row('Recovery Amount Received', d.recovery_amount_received)}
      ${row('Amount Recovered', d.amount_recovered)}
      ${row('Payment Date', d.payment_date)}
      ${row('Finance Datetime', d.finance_datetime)}
      ${row('Finance Added By', d.faddedby)}
      ${row('F & F Statement Sent', d.f_and_f_statement_sent)}
      ${row('Forwarded to Accounts Team', d.forwarded_to_accounts_team)}
      ${row('Final Approval', d.final_approval)}
      ${row('Bank Name', d.bank_name)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Documents & Uploads</div>
    <table class="tbl kvs">
      <tr>
        <th>Kindly Upload F & F Statement (File)</th>
        <td>
          ${d.kindly_upload_f_and_f_statement
            ? `<a class="file-link" href="${h(d.kindly_upload_f_and_f_statement)}" target="_blank">${h(d.kindly_upload_f_and_f_statement)}</a>`
            : '—'}
        </td>
      </tr>
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Notes & Misc</div>
    <table class="tbl kvs">
      ${row('Plant HR Remarks', d.plant_hr_remarks)}
      ${row('Plant HR Added By', d.plant_hr_added_by)}
      ${row('General Remarks', d.remarks)}
      ${row('Added By', d.added_by)}
      ${row('Datetime (Record)', d.datetime)}
      ${row('Multi-line Notes', d.multi_line)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Managerial / Email Flags</div>
    <table class="tbl kvs">
      ${row('Reporting Manager Email ID (Flag)', d.reporting_manager_email_id)}
      ${rowStat('IT Email (Dept)', d.it_email)}
    </table>
  </div>

  <div class="sec">
    <div class="sec-h">Other Child Tables</div>
    <table class="tbl kvs">
      <tr><th>table_kdhs</th><td>${(d.table_kdhs && d.table_kdhs.length) ? `${d.table_kdhs.length} row(s) present.` : 'No rows.'}</td></tr>
    </table>
  </div>

  <p class="note">This is a system-generated consolidated view of No Dues Clearance.</p>
</div>
  `;

  w.empty().html(html);
}
