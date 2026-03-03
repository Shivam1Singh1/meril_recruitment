app_name = "meril_recruitment"
app_title = "Meril Recruitment"
app_publisher = "Prathamesh Jadhav"
app_description = "Customizations For Meril Recruitment"
app_email = "prathamjadhav052@gmail.com"
# required_apps = ["recruitment","hrms","frappe","erpnext"]
app_license = "mit"
# required_apps = []

# Includes in <head>
# ------------------
# fixtures = [
# 	# {
#     #     "doctype": "Custom Field",
#     #      "filters": [["Custom Field", "module", "=", "Meril Recruitment"]],
#     #  },
#     #  {
#     #     "doctype": "Property Setter",
#     #     "filters":[["name","in",["Job Applicant-main-field_order"]]]
#     #  }	

# 	]


# include js, css files in header of desk.html
# app_include_css = "/assets/meril_recruitment/css/meril_recruitment.css"
# app_include_js = "/assets/meril_recruitment/js/meril_recruitment.js"

# include js, css files in header of web template
# web_include_css = "/assets/meril_recruitment/css/meril_recruitment.css"
# web_include_js = "/assets/meril_recruitment/js/meril_recruitment.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "meril_recruitment/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
doctype_js = {"Job Applicant" : ["public/js/job_applicant.js"],
                "Employee Separation":["public/js/employee_separation.js"],
                "Interview":["public/js/interview.js"],
                "Job Offer":["public/js/job_offer.js"],
                "Job Opening":["public/js/job_opening.js"],
                "Employee Onboarding":["public/js/employee_onboarding.js"],
                "Employee":["public/js/employee.js"],
            }
doctype_list_js = {"Job Applicant" : "public/js/job_applicant_list.js","Job Offer":"public/js/job_offer_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "meril_recruitment/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "meril_recruitment.utils.jinja_methods",
# 	"filters": "meril_recruitment.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "meril_recruitment.install.before_install"
# after_install = "meril_recruitment.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "meril_recruitment.uninstall.before_uninstall"
# after_uninstall = "meril_recruitment.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "meril_recruitment.utils.before_app_install"
# after_app_install = "meril_recruitment.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "meril_recruitment.utils.before_app_uninstall"
# after_app_uninstall = "meril_recruitment.utils.after_app_uninstall"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "meril_recruitment.notifications.get_notification_config"

# Permissions
# -----------
# Permissions evaluated in scripted ways

#permission_query_conditions = {
#	"Job Applicant": "meril_recruitment.permissions.ja_query",
#}
permission_query_conditions = {
	"Submit To Hiring Manager": "meril_recruitment.permissions.sthm_query",
	"Job Requisition":"meril_recruitment.permissions.jr_query",
   "Job Applicant":"meril_recruitment.permissions.ja_query",
   "Job Opening":"meril_recruitment.permissions.jo_query",
   "Interview":"meril_recruitment.permissions.interview_query",
}

#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# DocType Class
# ---------------
# Override standard doctype classes

# override_doctype_class = {
# 	"ToDo": "custom_app.overrides.CustomToDo"
# }

# Document Events
# ---------------
# Hook on document methods and events

doc_events = {
	"Employee Separation": {
		"before_save": "meril_recruitment.exit_process.before_save",
	},
    "Job Applicant": {
        "after_insert": "meril_recruitment.custom_api.resume_extract",
        "before_insert": "meril_recruitment.custom_api.set_applicant_name",
    },
}

# Scheduled Tasks
# ---------------

# scheduler_events = {
    
# }
# 	"all": [
# 		"meril_recruitment.tasks.all"
# 	],
# 	"daily": [
# 		"meril_recruitment.tasks.daily"
# 	],
# 	"hourly": [
# 		"meril_recruitment.tasks.hourly"
# 	],
# 	"weekly": [
# 		"meril_recruitment.tasks.weekly"
# 	],
# 	"monthly": [
# 		"meril_recruitment.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "meril_recruitment.install.before_tests"

# Overriding Methods
# ------------------------------
#
override_whitelisted_methods = {
    "recruitment.job_offer_utils.submit_docs":"meril_recruitment.custom_api.custom_submit_docs",
    "recruitment.auto_fetch_fields.make_employee":"meril_recruitment.employee_onboarding_to_employee.make_employee"
# 	"frappe.desk.doctype.event.event.get_events": "meril_recruitment.event.get_events"
}
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "meril_recruitment.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["meril_recruitment.utils.before_request"]
# after_request = ["meril_recruitment.utils.after_request"]

# Job Events
# ----------
# before_job = ["meril_recruitment.utils.before_job"]
# after_job = ["meril_recruitment.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"meril_recruitment.auth.validate"
# ]

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

