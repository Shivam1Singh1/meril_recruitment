frappe.ui.form.on('Employee', {
    refresh: function(frm) {
        // Get the current session user
        employee_onboarding_details(frm)
        var current_user = frappe.session.user;
        frappe.call({
            method: "frappe.client.get_list",
            args: {
                doctype: "Employee",
                filters: {
                    "user_id": current_user
                },
                fields: ["name"]
            },
            callback: function(r) {
                if (r.message && r.message.length > 0) {
                    let employee_id = r.message[0].name; 
                    let fields_to_show = ["first_name", "last_name", "status", "middle_name", "cell_number"];
                    frappe.call({
                        method: "frappe.client.get",
                        args: {
                            doctype: "User",
                            name: current_user
                        },
                        callback: function(response) {
                            if (response.message) {
                                var user_roles = response.message.roles.map(role => role.role);
                                if (user_roles.includes('System Manager') || user_roles.includes('HR User')) {
                                    Object.keys(frm.fields_dict).forEach((fieldname) => {
                                        frm.set_df_property(fieldname, 'hidden', 0);
                                    })
                                } else {
                                    if (frm.doc.name !== employee_id) {
                                                Object.keys(frm.fields_dict).forEach((fieldname) => {
                                                    let field = frm.fields_dict[fieldname];
                                                    if (fields_to_show.includes(fieldname) || field.df.fieldtype === "Section Break") {
                                                        frm.set_df_property(fieldname, 'hidden', 0);
                                                        
                                                    } else {
                                                        frm.set_df_property(fieldname, 'hidden', 1);
                                                    }
                                                });
                                    }
                                }
                            } else {
                                return false
                            }
                        }
                    });
                    
                }
            }
        });
    },
    custom_employee_onboarding: function(frm) {
        employee_onboarding_details(frm);
    }
});

function employee_onboarding_details(frm) {
  const target_field = 'custom_onboarding_details';

  // If not linked, show empty message and exit
  if (!frm.doc.custom_employee_onboarding) {
    frm.fields_dict[target_field].$wrapper.html(`
      <div class="section-heading">EMPLOYEE ONBOARDING</div>
      <table class="custom-table">
        <tr><td>No onboarding record linked. Select one in <code>custom_employee_onboarding</code>.</td></tr>
      </table>
    `);
    return;
  }

  frappe.call({
    method: 'frappe.client.get',
    args: {
      doctype: 'Employee Onboarding',
      name: frm.doc.custom_employee_onboarding
    },
    callback: function (r) {
      const ob = r.message;
      const $t = frm.fields_dict[target_field].$wrapper;

      if (!ob) {
        $t.html(`
          <div class="section-heading">EMPLOYEE ONBOARDING</div>
          <table class="custom-table">
            <tr><td>Onboarding record not found: ${frm.doc.custom_employee_onboarding}</td></tr>
          </table>
        `);
        return;
      }

      // helpers
      const dash = v => (v ?? v === 0 ? v : '-');
      const yesNoBox = v => `<input type="checkbox" ${(['Yes', 1, true, '1'].includes(v)) ? 'checked' : ''} disabled class="checkbox-disabled">`;
      const linkOrDash = p => p ? `<a href="${p}" target="_blank">Download</a>` : '-';
      const fdate = d => d ? frappe.datetime.str_to_user(d) : '-';

      // helper: fetch Job Opening.creation via Job Applicant -> job_title
      async function getOpeningCreation(ob) {
        try {
          const job_applicant = ob.job_applicant;
          if (!job_applicant) return null;

          const ja = await frappe.db.get_value('Job Applicant', job_applicant, ['job_title']);
          const opening_name = ja?.message?.job_title;
          if (!opening_name) return null;

          const jo = await frappe.db.get_value('Job Opening', opening_name, ['creation']);
          return jo?.message?.creation || null;
        } catch (e) {
          console.warn('getOpeningCreation error', e);
          return null;
        }
      }

      // Build everything *after* we’ve fetched the start date, then render once.
      (async () => {
        let html = '';

        // ========== HEADER ==========
        html += `
        <div class="section-heading">EMPLOYEE ONBOARDING – SUMMARY</div>
        <table class="custom-table">
          <tr>
            <th>Onboarding ID</th><td>${dash(ob.name)}</td>
            <th>Company</th><td>${dash(ob.company)}</td>
          </tr>
          <tr>
            <th>Template</th><td>${dash(ob.employee_onboarding_template)}</td>
            <th>Status</th><td>${dash(ob.boarding_status || 'Draft')}</td>
          </tr>
          <tr>
            <th>Job Offer</th><td>${dash(ob.job_offer)}</td>
            <th>Job Applicant</th><td>${dash(ob.job_applicant)}</td>
          </tr>
          <tr>
            <th>Employee Name</th><td>${dash(ob.employee_name)}</td>
            <th>Designation</th><td>${dash(ob.designation)}</td>
          </tr>
          <tr>
            <th>Department</th><td>${dash(ob.department)}</td>
            <th>Holiday List</th><td>${dash(ob.holiday_list)}</td>
          </tr>
          <tr>
            <th>Date of Joining</th><td>${fdate(ob.date_of_joining)}</td>
            <th>Boarding Begins On</th><td>${fdate(ob.boarding_begins_on)}</td>
          </tr>
          
        </table>
        `;

        // ========== ONBOARDING TAT ==========
        const start_iso = await getOpeningCreation(ob);   // Job Opening.creation
        const end_iso = ob.modified || null;              // Employee Onboarding.modified
        let duration_days = '-';
        console.log({start_iso, end_iso});
        if (start_iso && end_iso) {
          duration_days = frappe.datetime.get_day_diff(end_iso, start_iso);
        }
        console.log({duration_days});

        html += `
        <div class="section-heading">ONBOARDING TAT</div>
        <table class="custom-table">
          <tr>
            <th>Job Opening Created On</th><td>${fdate(start_iso)}</td>
            <th>Onboarding Last Updated On</th><td>${fdate(end_iso)}</td>
          </tr>
          <tr>
            <th>Duration (days)</th><td>${dash(duration_days)}</td>
          </tr>
        </table>
        `;

        // ========== CONTACT ==========
        html += `
        <div class="section-heading">CONTACT</div>
        <table class="custom-table">
          <tr>
            <th>Email (Personal)</th><td>${dash(ob.custom_email_id)}</td>
            <th>Primary Mobile</th><td>${dash(ob.custom_primary_mobile_number)}</td>
          </tr>
          <tr>
            <th>WhatsApp same as Primary</th><td>${yesNoBox(ob.custom_wattsapp_number_is_same_as_primary_number)}</td>
            <th></th><td></td>
          </tr>
        </table>
        `;

        // ========== PERSONAL ==========
        html += `
        <div class="section-heading">PERSONAL</div>
        <table class="custom-table">
          <tr>
            <th>Title</th><td>${dash(ob.custom_title)}</td>
            <th>Gender</th><td>${dash(ob.custom_gender)}</td>
          </tr>
          <tr>
            <th>Date of Birth</th><td>${fdate(ob.custom_date_of_birth)}</td>
            <th>Nationality</th><td>${dash(ob.custom_nationality)}</td>
          </tr>
          <tr>
            <th>Blood Group</th><td>${dash(ob.custom_blood_group)}</td>
            <th>Marital Status</th><td>${dash(ob.custom_marital_status)}</td>
          </tr>
          <tr>
            <th>Specially Abled</th><td>${yesNoBox(ob.custom_specially_abled)}</td>
            <th>Physically Challenged</th><td>${dash(ob.custom_physically_challenged)}</td>
          </tr>
          <tr>
            <th>Medical History</th><td>${dash(ob.custom_medical_history)}</td>
            <th>Food Preference</th><td>${dash(ob.custom_food_preferences)}</td>
          </tr>
          <tr>
            <th>Weight (kg)</th><td>${dash(ob.custom_weight_in_kg)}</td>
            <th>Height (cm)</th><td>${dash(ob.custom_height_in_cm)}</td>
          </tr>
        </table>
        `;

        // ========== ADDRESS ==========
        html += `
        <div class="section-heading">ADDRESSES</div>
        <table class="custom-table">
          <tr>
            <th>Permanent Address</th>
            <td>${dash(ob.custom_permanent_address)}</td>
            <th>Permanent Address Proof</th>
            <td>${linkOrDash(ob.custom_permanent_address_proof)}</td>
          </tr>
          <tr>
            <th>Current Area</th>
            <td>${dash(ob.custom_current_area)}</td>
            <th>Current State</th>
            <td>${dash(ob.custom_current_state)}</td>
          </tr>
          <tr>
            <th>Current Pincode</th>
            <td>${dash(ob.custom_current_pincode)}</td>
            <th>Current = Permanent</th>
            <td>${yesNoBox(ob.custom_current_address_is_same_as_permanent_address)}</td>
          </tr>
          ${
            ob.custom_current_address_is_same_as_permanent_address
              ? ''
              : `
                <tr>
                  <th>Current Address</th>
                  <td>${dash(ob.custom_current_address)}</td>
                  <th>Current Address Proof</th>
                  <td>${linkOrDash(ob.custom_current_address_proof)}</td>
                </tr>
                <tr>
                  <th>Permanent Area</th>
                  <td>${dash(ob.custom_permanent_area)}</td>
                  <th>Permanent State</th>
                  <td>${dash(ob.custom_permanent_state)}</td>
                </tr>
                <tr>
                  <th>Permanent Pincode</th>
                  <td>${dash(ob.custom_permanent_pincode)}</td>
                  <td colspan="2"></td>
                </tr>
              `
          }
        </table>
        `;

        // ========== IDs & LEGAL ==========
        html += `
        <div class="section-heading">IDENTITY & LEGAL</div>
        <table class="custom-table">
          <tr>
            <th>Aadhaar</th><td>${dash(ob.custom_aadhar_card_number)}</td>
            <th>PAN</th><td>${dash(ob.custom_pan_card_number)}</td>
          </tr>
          <tr>
            <th>Legal Right to Work</th><td>${dash(ob.custom_legal_right)}</td>
            <th>International Employee</th><td>${dash(ob.custom_international_employee)}</td>
          </tr>
          <tr>
            <th>Has Passport</th><td>${yesNoBox(ob.custom_i_have_passport)}</td>
            <th></th><td></td>
          </tr>
        </table>
        `;

        // ========== BANK ==========
        html += `
        <div class="section-heading">BANK DETAILS</div>
        <table class="custom-table">
          <tr>
            <th>Account Holder Name</th><td>${dash(ob.custom_full_name_of_employee_in_bank)}</td>
            <th>Bank Name</th><td>${dash(ob.custom_name_of_bank)}</td>
          </tr>
          <tr>
            <th>IFSC</th><td>${dash(ob.custom_ifsc_code)}</td>
            <th>Account Type</th><td>${dash(ob.custom_account_type)}</td>
          </tr>
          <tr>
            <th>Account No.</th><td>${dash(ob.custom_bank_account_no)}</td>
            <th>Confirm Account No.</th><td>${dash(ob.custom_confirm_bank_account_no)}</td>
          </tr>
          <tr>
            <th>Cancelled Cheque / Passbook</th><td>${linkOrDash(ob.custom_cancelled_chequepassbook)}</td>
            <td colspan="2"></td>
          </tr>
        </table>
        `;

        // ========== EMERGENCY ==========
        html += `
        <div class="section-heading">EMERGENCY CONTACTS</div>
        <table class="custom-table">
          <tr>
            <th>Contact Person</th><td>${dash(ob.custom_name_of_emergency_contact_person)}</td>
            <th>Relationship</th><td>${dash(ob.custom_relationship)}</td>
          </tr>
          <tr>
            <th>Phone</th><td>${dash(ob.custom_emergency_contact_no)}</td>
            <th>UPI / Email</th><td>${dash(ob.custom_email_address)}</td>
          </tr>
          <tr>
            <th>Secondary Person</th><td>${dash(ob.custom_name_of_emergency_contact_person2)}</td>
            <th>Relationship</th><td>${dash(ob.custom_relationship_of_contact_person2)}</td>
          </tr>
        </table>
        `;

        // ========== VISA TABLE ==========
        const visa = ob.custom_visa_details || [];
        html += `
        <div class="section-heading">VISA DETAILS</div>
        <table class="custom-table">
          <tr>
            <th>Type</th><th>Number</th><th>Country</th><th>Issue Date</th><th>Status</th>
          </tr>
          ${
            visa.length
              ? visa.map(v => `
                <tr>
                  <td>${dash(v.visa_typecategory)}</td>
                  <td>${dash(v.visa_number)}</td>
                  <td>${dash(v.country_of_issue)}</td>
                  <td>${fdate(v.date_of_issue)}</td>
                  <td>${dash(v.visa_status)}</td>
                </tr>
              `).join('')
              : `<tr><td colspan="5">No visa rows.</td></tr>`
          }
        </table>
        `;

        // ========== PASSPORT TABLE ==========
        const passports = ob.custom_passport_details || [];
        html += `
        <div class="section-heading">PASSPORT DETAILS</div>
        <table class="custom-table">
          <tr>
            <th>Name as per Passport</th><th>Passport No.</th><th>Issue Date</th><th>Expiry Date</th>
          </tr>
          ${
            passports.length
              ? passports.map(p => `
                <tr>
                  <td>${dash(p.full_name_as_per_passport)}</td>
                  <td>${dash(p.passport_number)}</td>
                  <td>${fdate(p.date_of_issue)}</td>
                  <td>${fdate(p.date_of_expiry)}</td>
                </tr>
              `).join('')
              : `<tr><td colspan="4">No passport rows.</td></tr>`
          }
        </table>
        `;

        // ========== DOCUMENTS FOR VERIFICATION ==========
        const docs = ob.custom_documents_for_verification || [];
        html += `
        <div class="section-heading">DOCUMENTS FOR VERIFICATION</div>
        <table class="custom-table">
          <tr>
            <th>Document</th><th>Attachment</th><th>Status</th>
          </tr>
          ${
            docs.length
              ? docs.map(d => `
                <tr>
                  <td>${dash(d.document)}</td>
                  <td>${linkOrDash(d.attachments)}</td>
                  <td>${dash(d.status || 'Pending')}</td>
                </tr>
              `).join('')
              : `<tr><td colspan="3">No documents listed.</td></tr>`
          }
        </table>
        `;

        // ========== ACTIVITIES ==========
        const acts = ob.activities || [];
        html += `
        <div class="section-heading">BOARDING ACTIVITIES</div>
        <table class="custom-table">
          <tr>
            <th>Activity</th><th>User</th><th>Begin On (days)</th><th>Duration (days)</th><th>Req. for Employee Creation</th>
          </tr>
          ${
            acts.length
              ? acts.map(a => `
                <tr>
                  <td>${dash(a.activity_name)}</td>
                  <td>${dash(a.user)}</td>
                  <td>${dash(a.begin_on)}</td>
                  <td>${dash(a.duration)}</td>
                  <td>${yesNoBox(a.required_for_employee_creation)}</td>
                </tr>
              `).join('')
              : `<tr><td colspan="5">No activities.</td></tr>`
          }
        </table>
        `;

        // ========== EDUCATION ==========
        const edu = ob.custom_educational_details || [];
        html += `
        <div class="section-heading">EDUCATION</div>
        <table class="custom-table">
          <tr>
            <th>School/University</th>
            <th>Year of Passing</th>
            <th>Details</th>
            <th>Level</th>
            <th>Class/CGPA</th>
            <th>Attachment</th>
          </tr>
          ${
            edu.length
              ? edu.map(e => `
                <tr>
                  <td>${dash(e.school_univ)}</td>
                  <td>${dash(e.year_of_passing)}</td>
                  <td>${dash(e.custom_educational_details)}</td>
                  <td>${dash(e.level)}</td>
                  <td>${dash(e.class_per)}</td>
                  <td>${linkOrDash(e.custom_attachmentt)}</td>
                </tr>
              `).join('')
              : `<tr><td colspan="6">No education rows.</td></tr>`
          }
        </table>
        `;

        // ========== PREVIOUS EMPLOYMENT ==========
        const exp = ob.custom_previous_employment || [];
        html += `
        <div class="section-heading">PREVIOUS EMPLOYMENT</div>
        <table class="custom-table">
          <tr>
            <th>Company</th>
            <th>Designation</th>
            <th>Salary</th>
            <th>From</th>
            <th>To</th>
            <th>Total Experience</th>
          </tr>
          ${
            exp.length
              ? exp.map(x => `
                <tr>
                  <td>${dash(x.company_name)}</td>
                  <td>${dash(x.designation)}</td>
                  <td>${dash(x.salary)}</td>
                  <td>${dash(x.custom_from_datee)}</td>
                  <td>${dash(x.custom_to_datee)}</td>
                  <td>${dash(x.total_experience)}</td>
                </tr>
              `).join('')
              : `<tr><td colspan="6">No previous employment rows.</td></tr>`
          }
        </table>
        `;

        // ========== FAMILY ==========
        const fam = ob.custom_family_details || [];
        html += `
        <div class="section-heading">FAMILY DETAILS</div>
        <table class="custom-table">
          <tr><th>Name</th><th>Relationship</th><th>Gender</th><th>Blood Group</th><th>Minor</th><th>Mental Illness</th></tr>
          ${
            fam.length
              ? fam.map(f => `
                <tr>
                  <td>${dash(f.member_name)}</td>
                  <td>${dash(f.relationship)}</td>
                  <td>${dash(f.gender)}</td>
                  <td>${dash(f.blood_group)}</td>
                  <td>${yesNoBox(f.minor)}</td>
                  <td>${yesNoBox(f.mental_illness)}</td>
                </tr>
              `).join('')
              : `<tr><td colspan="6">No family rows.</td></tr>`
          }
        </table>
        `;

        // ========== NOMINEE ==========
        const noms = ob.custom_nominee || [];
        html += `
        <div class="section-heading">NOMINEE</div>
        <table class="custom-table">
          <tr><th>Name</th><th>% Share</th><th>Relationship</th></tr>
          ${
            noms.length
              ? noms.map(n => `
                <tr>
                  <td>${dash(n.nominee_name)}</td>
                  <td>${dash(n.percentage_)}</td>
                  <td>${dash(n.relationship_with_candidate)}</td>
                </tr>
              `).join('')
              : `<tr><td colspan="3">No nominee rows.</td></tr>`
          }
        </table>
        `;

        // ========== MEDIA ==========
        html += `
        <div class="section-heading">MEDIA</div>
        <table class="custom-table">
          <tr>
            <th>Passport Size Photo</th><td>${linkOrDash(ob.custom_passport_size_photo)}</td>
            <th>Signature</th><td>${ob.custom_signature ? '<span>Embedded (image)</span>' : '-'}</td>
          </tr>
        </table>
        `;

        // ========== DECLARATIONS ==========
        html += `
        <div class="section-heading">DECLARATIONS</div>
        <table class="custom-table">
          <tr>
            <th>Criminal Convictions</th><td>${dash(ob.custom_criminal_convictions)}</td>
            <th>Under Investigation</th><td>${dash(ob.custom_investigation)}</td>
          </tr>
          <tr>
            <th>Dismissed</th><td>${dash(ob.custom_dismissed)}</td>
            <th>Relative in Govt. Org</th><td>${dash(ob.custom_is_relative_working_in__any_government_organization)}</td>
          </tr>
          <tr>
            <th>Consent Given</th><td>${yesNoBox(ob.custom_concent)}</td>
            <th>Comments</th><td>${dash(ob.custom_comments_if_any)}</td>
          </tr>
        </table>
        `;

        // (Note: scripts inside HTML fields may be sanitized by ERPNext, so omitting your route-switcher script.)

        // Render once, after async work is done
        $t.html(html);
      })();
    }
  });
}

