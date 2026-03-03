import frappe
from frappe.utils import add_days, getdate

# @frappe.whitelist()
# def get_exit_interviews():
#     current_date =  frappe.utils.today()
#     sql_qry = """SELECT es.employee
#                 FROM `tabEmployee Separation` as es
#                 WHERE es.custom_last_working_date = CURRENT_DATE + INTERVAL 2 DAY"""
#     variables["ei_employees"] = frappe.db.sql(sql_qry,as_dict = True)
#     frappe.msgprint(str(sql_qry_data))

def before_save(self, method):
    if self.is_new() and not self.boarding_begins_on and self.custom_resignation_date and self.custom_employment_type:
        resignation_date = getdate(self.custom_resignation_date)
        notice_period_days = frappe.db.get_value("Employment Type", self.custom_employment_type, "custom_notice_period_days")

        if notice_period_days:
            notice_period_days = int(notice_period_days)
            
            # Calculate dates
            last_working_date = add_days(resignation_date, notice_period_days)
            boarding_date = add_days(last_working_date, -2)

            # Set values before saving
            self.custom_last_working_date = last_working_date
            self.custom_actual_last_working_date = last_working_date
            self.boarding_begins_on = boarding_date

@frappe.whitelist()
def get_approvals():
    today = frappe.utils.nowdate()
    yesterday = frappe.utils.add_days(today, -10)
    applied_candidates = frappe.db.sql("""select ja.job_title,ja.creation,ja.name from `tabJob Applicant` as ja where Date(ja.creation)='"""+yesterday+"""'""",as_dict=True)
    result = {}
    for item in applied_candidates:
        job_title = item['job_title']
        if job_title not in result:
            result[job_title] = []
        result[job_title].append(item['name'])
    frappe.msgprint(str(result))

@frappe.whitelist()
def hiring_manger():
    today = frappe.utils.nowdate()
    yesterday = frappe.utils.add_days(today, -10)
    job_requisitions = frappe.get_all('Job Requisition', fields=['name', 'owner'])
    requisition_applicant_list = []
    for requisition in job_requisitions:
        job_openings = frappe.get_all('Job Opening', filters={'job_requisition': requisition.name}, fields=['name'])
        job_opening_names = [opening.name for opening in job_openings]
        
        if job_opening_names:
            job_applicants = frappe.get_all('Job Applicant', filters={'job_title': ('in', job_opening_names),'creation': ['between', [yesterday + ' 00:00:00', yesterday + ' 23:59:59']]}, fields=['applicant_name', 'job_title', 'creation'])
            
            if job_applicants:
                applicants = []
                for applicant in job_applicants:
                    applicants.append({
                        'applicant_name': applicant.applicant_name,
                        'job_opening': applicant.job_title,
                        'applied_on': applicant.creation
                    })
                requisition_applicant_list.append({
                    'job_requisition_creator': requisition.owner,
                    'applicants': applicants
                })
    frappe.msgprint(str(requisition_applicant_list))

#variables["hiringmanager"]["job_requisition_creator"]

