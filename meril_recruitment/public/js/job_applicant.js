frappe.ui.form.on('Job Applicant', {
    refresh: function(frm) {
        attachChildMinDateRestriction(frm);     // lock the UI datepicker
        enforceChildTableDatesOnLoad(frm);  
        frm.scroll_to_field('custom_custom_table');
        frm.add_custom_button(__('Export To PDF'), function(){
            window.location.href = "http://rmat.merillifeweb.com/report.aspx?el="+frm.doc.email_id;
            // frappe.call({
            //     method: 'meril_recruitment.custom_api.export_to_pdf',
            //     args: {
            //         'url':'http://rmat.merillifeweb.com/report.aspx',
            //         'params':{"el":frm.doc.email_id}
            //     },
            //     callback: function(r) {
            //         if (!r.exc) {
            //             // code snippet
            //         }
            //     }
            // });
        })
        var params = {"NM":frm.doc.applicant_name,
                        "LN":frm.doc.custom_applicant_last_name_,
                        "EL":frm.doc.email_id,
                        "CN":frm.doc.owner
                    }
      frm.add_custom_button(__('MAT'), function(){
        frappe.call({
            method: 'meril_recruitment.custom_api.create_assessment',
            args: {
                'url':'http://imat.merillifeweb.com/NewUser.asmx/CreateUser',
                'params':params
            },
            callback: function(r) {
                if (!r.exc) {
                    // code snippet
                }
            }
        });
        
    }, __("Create Assessment"));
    frm.add_custom_button(__('MSQT'), function(){
        frappe.call({
            method: 'meril_recruitment.custom_api.create_assessment',
            args: {
                'url':'http://iimsqt.merillifeweb.com/NewUser.asmx/CreateUser',
                'params':params
            },
            callback: function(r) {
                if (!r.exc) {
                    // code snippet
                }
            }
        });
    }, __("Create Assessment"));
    frm.add_custom_button(__('ILSF'), function(){
        frappe.call({
            method: 'meril_recruitment.custom_api.create_assessment',
            args: {
                'url':'http://dilsf.merillifeweb.com/NewUser.asmx/CreateUser',
                'params':params
            },
            callback: function(r) {
                if (!r.exc) {
                    // code snippet
                }
            }
        });
    }, __("Create Assessment"));
    frm.add_custom_button('Extract Resume', function () {
        process_resume(frm);
    });
  },

});

function process_resume(frm) {
    frappe.show_alert({message:__("Extracting resume, please wait..."), indicator:'blue'},4);
    frappe.call({
        method: 'meril_recruitment.custom_api.process_resume',
        args: {
            'dt': frm.doc.doctype,
            'dn': frm.doc.name
        },
        callback: function (r) {
            if (r.message) {
                console.log(r.message.data);
            }
        }
    });
}

// Job Applicant — enforce (1) child rows' dates >= earliest travel_date
// and (2) to_date >= from_date in each child row.

frappe.ui.form.on('Travel Desk', {
  custom_travel_requirements_add(frm) { reapplyAll(frm); },
  custom_travel_requirements_remove(frm) { reapplyAll(frm); },
  depart_from: function(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        if (row.travel_type === "Train" && row.arrive_at && row.depart_from === row.arrive_at) {
            frappe.show_alert({
                message: __('Departure and Arrival cannot be the same. Please choose different stations.'),
                indicator: 'red'
            });
            frappe.model.set_value(cdt, cdn, 'depart_from', '');
        }
    },

    arrive_at: function(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        if (row.travel_type === "Train" && row.depart_from && row.arrive_at === row.depart_from) {
            frappe.show_alert({
                message: __('Departure and Arrival cannot be the same. Please choose different stations.'),
                indicator: 'red'
            });
            frappe.model.set_value(cdt, cdn, 'arrive_at', '');
        }
    },

    flight_depart_from: function(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        if (row.travel_type === "Air" && row.flight_arrive_at && row.flight_depart_from === row.flight_arrive_at) {
            frappe.show_alert({
                message: __('Flight departure and arrival cannot be the same. Please choose different airports.'),
                indicator: 'red'
            });
            frappe.model.set_value(cdt, cdn, 'flight_depart_from', '');
        }
    },

    flight_arrive_at: function(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        if (row.travel_type === "Air" && row.flight_depart_from && row.flight_arrive_at === row.flight_depart_from) {
            frappe.show_alert({
                message: __('Flight departure and arrival cannot be the same. Please choose different airports.'),
                indicator: 'red'
            });
            frappe.model.set_value(cdt, cdn, 'flight_arrive_at', '');
        }
    }
});

function reapplyAll(frm) {
  attachChildMinDateRestriction(frm);
  enforceChildTableDatesOnLoad(frm);
}

function getMinTravelDateObj(frm) {
  const rows = frm.doc.custom_travel_requirements || [];
  if (!rows.length) return null;

  const dates = rows
    .map(r => r.travel_date)
    .filter(Boolean)
    .map(d => frappe.datetime.str_to_obj(d))
    .filter(Boolean);

  if (!dates.length) return null;
  dates.sort((a, b) => a - b);
  return dates[0];
}
function getMinTravelDateStr(frm) {
  const d = getMinTravelDateObj(frm);
  return d ? frappe.datetime.obj_to_str(d) : null;
}
function isBefore(frm, aStr, bObj) {
  if (!aStr || !bObj) return false;
  const aObj = frappe.datetime.str_to_obj(aStr);
  if (!aObj) return false;
  return aObj < bObj;
}
function ensureNotBeforeMin(frm, cdt, cdn, fieldname) {
  const row = locals[cdt][cdn];
  const val = row[fieldname];
  const minObj = getMinTravelDateObj(frm);
  if (!minObj || !val) return;

  if (isBefore(frm, val, minObj)) {
    const minStr = frappe.datetime.obj_to_str(minObj);
    frappe.model.set_value(cdt, cdn, fieldname, minStr);
    frappe.show_alert({
      message: `Adjusted ${fieldname.replace('_',' ')} to ${minStr} (cannot be before travel date).`,
      indicator: 'orange'
    });
  }
}

// NEW: make sure to_date >= from_date
function ensureOrderFromTo(frm, cdt, cdn) {
  const row = locals[cdt][cdn];
  const fromStr = row.from_date;
  const toStr = row.to_date;
  if (!fromStr || !toStr) return;

  const fromObj = frappe.datetime.str_to_obj(fromStr);
  const toObj = frappe.datetime.str_to_obj(toStr);
  if (!fromObj || !toObj) return;

  if (toObj < fromObj) {
    // Auto-correct to_date up to from_date
    frappe.model.set_value(cdt, cdn, 'to_date', fromStr);
    frappe.show_alert({
      message: `Adjusted To Date to ${fromStr} (cannot be before From Date).`,
      indicator: 'orange'
    });
  }
}

function enforceChildTableDatesOnLoad(frm) {
  const minObj = getMinTravelDateObj(frm);
  if (!minObj) return;
  const minStr = frappe.datetime.obj_to_str(minObj);

  const fixRow = (row) => {
    if (row.from_date && isBefore(frm, row.from_date, minObj)) row.from_date = minStr;
    if (row.to_date && isBefore(frm, row.to_date, minObj)) row.to_date = minStr;
    // NEW: enforce to_date >= from_date
    if (row.from_date && row.to_date) {
      const f = frappe.datetime.str_to_obj(row.from_date);
      const t = frappe.datetime.str_to_obj(row.to_date);
      if (f && t && t < f) row.to_date = row.from_date;
    }
  };

  (frm.doc.custom_accommodation_requirementstable || []).forEach(fixRow);
  (frm.doc.custom_food_requirements_table || []).forEach(fixRow);
  (frm.doc.custom_local_transport_requirements || []).forEach(fixRow);

  frm.refresh_fields([
    'custom_accommodation_requirementstable',
    'custom_food_requirements_table',
    'custom_local_transport_requirements'
  ]);
}

// Datepicker lockdown: disable dates before min travel date,
// and for 'to_date', also disable dates before the row's 'from_date'.
function attachChildMinDateRestriction(frm) {
  const observer = new MutationObserver(() => {
    const calendar = document.querySelector('#datepickers-container');
    if (!calendar || calendar.style.display === 'none') return;

    const activeEl = document.activeElement;
    if (!activeEl) return;

    const isInGrid = activeEl.closest('.grid-body');
    const fieldName = activeEl.getAttribute('data-fieldname') || '';
    const allowedFields = new Set(['from_date', 'to_date']);
    if (!isInGrid || !allowedFields.has(fieldName)) return;

    // limit to our relevant child tables
    const gridForm = activeEl.closest('.grid-row') || activeEl.closest('.grid-body');
    const titleEl = gridForm && gridForm.querySelector('.grid-heading, .grid-title, .grid-form-heading');
    const gridTitle = titleEl ? titleEl.textContent.toLowerCase() : '';
    const relevantTables = ['accommodation', 'food arrangement', 'local transport'];
    if (!relevantTables.some(t => gridTitle.includes(t))) return;

    // base minimum = earliest travel date
    const minTravelObj = getMinTravelDateObj(frm);
    if (!minTravelObj) return;

    // If editing 'to_date', also respect the current row's from_date
    let minConstraint = minTravelObj;
    const currentRow = frm.cur_grid && frm.cur_grid.doc;
    if (fieldName === 'to_date' && currentRow && currentRow.from_date) {
      const fromObj = frappe.datetime.str_to_obj(currentRow.from_date);
      if (fromObj && fromObj > minConstraint) minConstraint = fromObj;
    }

    setTimeout(() => {
      const cells = calendar.querySelectorAll('.datepicker--cell-day');
      cells.forEach(cell => {
        const day = parseInt(cell.dataset.date);
        const month = parseInt(cell.dataset.month);
        const year = parseInt(cell.dataset.year);
        if (isNaN(day) || isNaN(month) || isNaN(year)) return;

        const cellDate = new Date(year, month, day);

        if (cellDate < minConstraint) {
          cell.classList.add('disabled-date');
          cell.style.pointerEvents = 'none';
          cell.style.opacity = '0.4';
          cell.style.cursor = 'not-allowed';
          cell.setAttribute('title', 'Date is earlier than allowed');
        } else {
          cell.classList.remove('disabled-date');
          cell.style.pointerEvents = '';
          cell.style.opacity = '';
          cell.style.cursor = '';
          cell.removeAttribute('title');
        }
      });
    }, 100);
  });

  observer.observe(document.body, { childList: true, subtree: true });
}

// Child row triggers: (a) respect min travel date, (b) enforce to_date >= from_date
frappe.ui.form.on('Accommodation', {
  from_date(frm, cdt, cdn) {
    ensureNotBeforeMin(frm, cdt, cdn, 'from_date');
    // if to_date exists and is now earlier, bump it up to from_date
    ensureOrderFromTo(frm, cdt, cdn);
  },
  to_date(frm, cdt, cdn) {
    ensureNotBeforeMin(frm, cdt, cdn, 'to_date');
    ensureOrderFromTo(frm, cdt, cdn);
  },
});

frappe.ui.form.on('Food Arrangement', {
  from_date(frm, cdt, cdn) {
    ensureNotBeforeMin(frm, cdt, cdn, 'from_date');
    ensureOrderFromTo(frm, cdt, cdn);
  },
  to_date(frm, cdt, cdn) {
    ensureNotBeforeMin(frm, cdt, cdn, 'to_date');
    ensureOrderFromTo(frm, cdt, cdn);
  },
});

frappe.ui.form.on('Local Transport', {
  from_date(frm, cdt, cdn) {
    ensureNotBeforeMin(frm, cdt, cdn, 'from_date');
    ensureOrderFromTo(frm, cdt, cdn);
  },
  to_date(frm, cdt, cdn) {
    ensureNotBeforeMin(frm, cdt, cdn, 'to_date');
    ensureOrderFromTo(frm, cdt, cdn);
  },
});
