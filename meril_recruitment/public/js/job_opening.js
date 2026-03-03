// meril_recruitment.apis.job_opening_applicants.get_applicants_for_job

frappe.ui.form.on("Job Opening", {
  refresh: (frm) => {
    // Skip if new form
    if (frm.is_new()) {
      frm.fields_dict.custom_job_applicants.$wrapper.html("") // clear
      return
    }

    // Fetch applicants
    frappe.call({
      method: "meril_recruitment.apis.job_opening_applicants.get_applicants_for_job", // adjust path
      args: {
        job_id: frm.doc.name,
      },
      callback: (r) => {
        if (r.message && r.message.length > 0) {
          render_candidate_pipeline(frm, r.message)
        } else {
          frm.fields_dict.custom_job_applicants.$wrapper.html("<p>No applicants found.</p>")
        }
      },
    })
  },
})

function render_candidate_pipeline(frm, applicants) {
  // Updated stages order with Others after In Progress
  const stages = [
    "Open",
    "In Progress",
    "Others", // Moved to position after In Progress
    "Screening",
    "Interview",
    "Offered",
    "Offer Accepted",
    "Offer Rejected",
    "Hired",
  ]

  let html = `
    <div class="candidate-pipeline">
      <table class="table table-bordered">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Mobile</th>
            <th>Expected DOJ</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
  `

  for (const app of applicants) {
    const doj = app.custom_expected_doj ? frappe.datetime.str_to_user(app.custom_expected_doj) : "-"
    const statusIndex = pipeline_stage_index(app.status)
    const currentDate = frappe.datetime.get_today()

    // First row with applicant details
    html += `
      <tr class="candidate-row">
        <td>
          <a href="/app/job-applicant/${app.name}" class="applicant-link">
            ${app.applicant_name}
          </a>
        </td>
        <td>
          ${
            app.email_id
              ? `<a href="/app/job-applicant/${app.name}" target="_blank" class="applicant-link">${app.email_id}</a>`
              : "-"
          }
        </td>
        <td>${app.phone_number || "-"}</td>
        <td>${doj}</td>
        <td class="text-center">
          <div class="dropdown">
            <button class="btn btn-sm btn-default dropdown-toggle" type="button" data-toggle="dropdown">
              <i class="fa fa-ellipsis-v"></i>
            </button>
          </div>
        </td>
      </tr>
      
      <!-- Pipeline visualization row -->
      <tr class="pipeline-row">
        <td colspan="5" class="p-0">
          <div class="pipeline-container">
            ${stages
              .map((stage, index) => {
                let dotClass = ""
                let checkmark = ""
                let dateDisplay = ""

                if (index < statusIndex) {
                  dotClass = "completed" // Green for completed stages
                } else if (index === statusIndex) {
                  dotClass = "current" // Green with checkmark for current stage
                  checkmark = '<i class="fa fa-check"></i>'
                  dateDisplay = `<div class="stage-date">${currentDate}</div>`
                }

                // Line after the dot (except for the last stage)
                const lineClass =
                  index < stages.length - 1 ? (index < statusIndex ? "completed-line" : "future-line") : ""

                return `
                  <div class="pipeline-stage">
                    <div class="stage-name">${stage}</div>
                    <div class="stage-dot ${dotClass}">${checkmark}</div>
                    ${dateDisplay}
                    ${index < stages.length - 1 ? `<div class="stage-line ${lineClass}"></div>` : ""}
                  </div>
                `
              })
              .join("")}
          </div>
        </td>
      </tr>
    `
  }

  html += "</tbody></table></div>"

  // Inject into the HTML field
  frm.fields_dict.custom_job_applicants.$wrapper.html(html)
  inject_pipeline_styles() // include CSS styles
}

function pipeline_stage_index(status) {
  // Updated mapping to match the new stage order
  const map = {
    Open: 0,
    "In Progress": 1,
    Screening: 3, // Updated index
    Interview: 4, // Updated index
    Offered: 5, // Updated index
    "Offer Accepted": 6, // Updated index
    "Offer Rejected": 7, // Updated index
    Hired: 8, // Updated index
  }
  return map.hasOwnProperty(status) ? map[status] : 2 // Default to Others (now at index 2)
}

function inject_pipeline_styles() {
  if (document.getElementById("pipeline-styles")) return

  const style = document.createElement("style")
  style.id = "pipeline-styles"
  style.innerHTML = `
    .candidate-pipeline {
      background-color: #fff;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
      overflow: hidden;
      margin-bottom: 20px;
    }
    
    .candidate-pipeline .table {
      margin-bottom: 0;
    }
    
    .candidate-pipeline thead th {
      background-color: #3498db; /* Blue header */
      border-bottom: 2px solid #2980b9;
      color: white;
      font-weight: 600;
      padding: 12px 15px;
    }
    
    .applicant-link {
      color: #3498db;
      font-weight: 500;
      text-decoration: none;
      transition: color 0.2s;
    }
    
    .applicant-link:hover {
      color: #2980b9;
      text-decoration: underline;
    }
    
    .candidate-row {
      background-color: #ecf0f1; /* Light gray with blue tint */
      transition: background-color 0.2s;
    }
    
    .candidate-row:hover {
      background-color: #e8f4fc; /* Light blue on hover */
    }
    
    .pipeline-row {
      padding: 0 !important;
      background-color: #f5f7fa !important; /* Very light blue-gray for pipeline row */
      border-bottom: 1px solid #e9ecef;
    }
    
    .pipeline-container {
      display: flex;
      padding: 15px 20px;
      align-items: center;
      width: 100%;
    }
    
    .pipeline-stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex: 1;
      position: relative;
    }
    
    .stage-dot {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background-color: #e0e0e0; /* Default gray for future stages */
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 10px;
      z-index: 2;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      transition: all 0.3s ease;
    }
    
    .stage-dot.completed {
      background-color: #2ecc71; /* Green for completed stages */
      transform: scale(1.05);
    }
    
    .stage-dot.current {
      background-color: #2ecc71; /* Green for current stage */
      transform: scale(1.2);
      box-shadow: 0 0 0 3px rgba(46, 204, 113, 0.2);
    }
    
    .stage-line {
      position: absolute;
      height: 3px;
      width: 100%;
      left: 50%;
      top: 28px;
      z-index: 1;
    }
    
    .completed-line {
      background-color: #2ecc71; /* Green for completed lines */
    }
    
    .future-line {
      background-color: #e0e0e0; /* Gray for future lines */
    }
    
    .stage-name {
      font-size: 11px;
      margin-bottom: 5px;
      text-align: center;
      color: #555;
      font-weight: 500;
    }
    
    .stage-date {
      font-size: 10px;
      margin-top: 4px;
      color: #27ae60;
      font-weight: 500;
    }
    
    .dropdown-toggle {
      border-radius: 4px;
      transition: background-color 0.2s;
    }
    
    .dropdown-toggle:hover {
      background-color: #f1f1f1;
    }
    
    /* Alternating row colors for better readability */
    .candidate-pipeline tbody tr:nth-child(4n+1),
    .candidate-pipeline tbody tr:nth-child(4n+2) {
      background-color: #ecf0f1; /* Light gray with blue tint */
    }
    
    .candidate-pipeline tbody tr:nth-child(4n+3),
    .candidate-pipeline tbody tr:nth-child(4n+4) {
      background-color: #f5f7fa; /* Very light blue for alternating rows */
    }
  `
  document.head.appendChild(style)
}



