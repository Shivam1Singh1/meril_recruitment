__version__ = "0.0.1"

from hrms.hr.doctype.job_requisition.job_requisition import JobRequisition
from meril_recruitment.custom_api import validate_duplicates_job

JobRequisition.validate_duplicates = validate_duplicates_job