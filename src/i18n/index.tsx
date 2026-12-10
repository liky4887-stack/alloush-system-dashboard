/* eslint-disable react-refresh/only-export-components -- exports hooks and helpers next to the provider by design */
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type Lang = 'ar' | 'en';

const STRINGS = {
  // ---- App shell ----
  'app.hrManagement': { ar: 'إدارة الموارد البشرية', en: 'HR Management' },
  'app.rigSupervisor': { ar: 'مشرف {rig}', en: '{rig} Supervisor' },
  'app.welcomeBack': { ar: 'مرحباً بعودتك، {name}', en: 'Welcome back, {name}' },
  'app.hrAdmin': { ar: 'مسؤول الموارد البشرية', en: 'HR Admin' },
  'app.loading': { ar: 'جارٍ تحميل لوحة التحكم…', en: 'Loading dashboard…' },
  'app.signOut': { ar: 'خروج', en: 'Sign out' },
  'app.degraded': { ar: 'تعذر تحديث البيانات الآن، نعرض آخر بيانات محفوظة. سنحاول مرة أخرى تلقائياً.', en: 'Could not refresh right now. Showing the last saved data. Retrying automatically.' },
  'app.liveFooter': { ar: 'جميع البيانات مباشرة من Supabase', en: 'All data is live from Supabase' },
  'app.configErrorTitle': { ar: 'خطأ في الإعدادات', en: 'Configuration error' },
  'app.configErrorBody': { ar: 'مفاتيح Supabase غير موجودة. يرجى إضافتها في إعدادات الاستضافة.', en: 'Supabase keys are missing. Please add them in the hosting settings.' },

  // ---- Tabs ----
  'tab.overview': { ar: 'نظرة عامة', en: 'Overview' },
  'tab.crewChange': { ar: 'تغيير الطاقم', en: 'Crew Change' },
  'tab.employees': { ar: 'الموظفون', en: 'Employees' },
  'tab.vacations': { ar: 'الإجازات', en: 'Vacations' },
  'tab.timesheet': { ar: 'جدول المواعيد', en: 'Timesheet' },
  'tab.endedVacations': { ar: 'الإجازات المنتهية', en: 'Ended Vacations' },
  'tab.requests': { ar: 'الطلبات', en: 'Requests' },
  'tab.expiringDocs': { ar: 'المستندات', en: 'Documents' },
  'tab.endedDocs': { ar: 'المستندات المنتهية', en: 'Expired Documents' },
  'nav.main': { ar: 'الرئيسية', en: 'Main' },
  'nav.people': { ar: 'الموظفون والإجازات', en: 'People & Leave' },
  'nav.compliance': { ar: 'التصاريح', en: 'Compliance' },

  // ---- Sign in ----
  'signin.hrOption': { ar: 'الموارد البشرية', en: 'HR' },
  'signin.laheebOption': { ar: 'ساحة اللهيب', en: 'Laheeb Yard' },
  'signin.laheebTitle': { ar: 'مشرف ساحة اللهيب', en: 'Laheeb Yard Supervisor' },
  'signin.password': { ar: 'كلمة السر', en: 'Password' },
  'signin.enterPassword': { ar: 'يرجى إدخال كلمة السر.', en: 'Please enter the password.' },
  'signin.signingIn': { ar: 'جاري تسجيل الدخول...', en: 'Signing in...' },
  'signin.signIn': { ar: 'تسجيل الدخول', en: 'Sign in' },
  'signin.google': { ar: 'المتابعة باستخدام Google', en: 'Continue with Google' },
  'signin.footer': { ar: 'H&E Associate · نظام الإدارة', en: 'H&E Associate · Management System' },

  // ---- Common ----
  'common.employeeCount': { ar: '{n} موظف', en: '{n} employees' },
  'common.employeeWord': { ar: 'موظف', en: 'employees' },
  'common.suspended': { ar: 'موقوف', en: 'Suspended' },
  'common.active': { ar: 'نشط', en: 'Active' },
  'common.suspendedCount': { ar: '{n} موقوف', en: '{n} suspended' },
  'common.searchByNameOrNumber': { ar: 'ابحث بالاسم أو الرقم...', en: 'Search by name or number...' },
  'common.cancel': { ar: 'إلغاء', en: 'Cancel' },
  'common.saveChanges': { ar: 'حفظ التعديلات', en: 'Save changes' },
  'common.status': { ar: 'الحالة', en: 'Status' },
  'common.pending': { ar: 'قيد الانتظار', en: 'Pending' },
  'common.approvedF': { ar: 'مقبولة', en: 'Approved' },
  'common.approvedM': { ar: 'مقبول', en: 'Approved' },
  'common.rejectedF': { ar: 'مرفوضة', en: 'Rejected' },
  'common.cancelledF': { ar: 'ملغاة', en: 'Cancelled' },
  'common.rejectedM': { ar: 'مرفوض', en: 'Rejected' },
  'common.notRecorded': { ar: 'غير مسجل', en: 'Not recorded' },
  'common.unassigned': { ar: 'غير محدد', en: 'Unassigned' },
  'common.laheeb': { ar: 'ساحة اللهيب', en: 'Laheeb Yard' },
  'common.rig': { ar: 'حفارة {rig}', en: 'Rig {rig}' },
  'common.days': { ar: '{n} يوم', en: '{n} days' },
  'common.deleteFinal': { ar: 'حذف نهائي', en: 'Delete permanently' },
  'common.clearAll': { ar: 'مسح الكل', en: 'Clear all' },
  'common.employee': { ar: 'الموظف', en: 'Employee' },
  'common.rigColumn': { ar: 'الحفارة', en: 'Rig' },
  'common.name': { ar: 'الاسم', en: 'Name' },
  'common.employeeNumber': { ar: 'الرقم الوظيفي', en: 'Employee No.' },
  'common.position': { ar: 'الوظيفة', en: 'Position' },
  'common.nationality': { ar: 'الجنسية', en: 'Nationality' },
  'common.enterNationality': { ar: 'اكتب الجنسية', en: 'Enter nationality' },
  'common.rigOrGroup': { ar: 'الحفارة / المجموعة', en: 'Rig / Group' },
  'common.joiningDate': { ar: 'تاريخ التعيين', en: 'Joining date' },
  'common.authExpiryDate': { ar: 'تاريخ انتهاء التصريح', en: 'Authorization expiry date' },
  'common.healthCertDate': { ar: 'تاريخ الشهادة الصحية', en: 'Health certificate date' },
  'common.fullName': { ar: 'الاسم الكامل', en: 'Full name' },
  'common.saveEmployee': { ar: 'حفظ الموظف', en: 'Save employee' },
  'common.sendToHR': { ar: 'إرسال الطلب إلى الموارد البشرية', en: 'Send request to HR' },
  'common.reject': { ar: 'رفض', en: 'Reject' },
  'common.errorWith': { ar: 'خطأ: {msg}', en: 'Error: {msg}' },
  'common.typeCountToConfirm': { ar: 'هذا الإجراء نهائي. اكتب {n} للتأكيد.', en: 'This cannot be undone. Type {n} to confirm.' },
  'common.edit': { ar: 'تعديل', en: 'Edit' },
  'common.departureDate': { ar: 'تاريخ الخروج', en: 'Departure date' },
  'common.returnDate': { ar: 'تاريخ العودة', en: 'Return date' },

  // ---- Overview ----
  'ov.onVacationNow': { ar: 'في إجازة الآن', en: 'On vacation now' },
  'ov.expiringDocs': { ar: 'تصاريح تنتهي (خلال 30 يوماً)', en: 'Authorizations expiring (30 days)' },
  'ov.expiringHealth': { ar: 'شهادات صحية تنتهي', en: 'Expiring health certificates' },
  'ov.pendingVacations': { ar: 'طلبات إجازة معلقة', en: 'Pending vacation requests' },
  'ov.fullEmployeeList': { ar: 'قائمة الموظفين الكاملة', en: 'Full employee list' },
  'ov.noMatch': { ar: 'لا يوجد موظفون مطابقون للبحث.', en: 'No employees match the search.' },
  'ov.first50': { ar: 'يتم عرض أول 50 موظفاً فقط. استخدم البحث للوصول لبقية الموظفين.', en: 'Only the first 50 employees are shown. Use search to find the rest.' },
  'ov.rigStats': { ar: 'إحصائيات الحفارات', en: 'Rig statistics' },
  'ov.editEmployee': { ar: 'تعديل بيانات الموظف', en: 'Edit employee' },
  'ov.authLabel': { ar: 'التصريح', en: 'Auth' },
  'ov.healthLabel': { ar: 'الصحية', en: 'Health' },

  // ---- Employees tab ----
  'emp.authEnded': { ar: 'تصريح منتهي', en: 'Authorization ended' },
  'emp.showPhones': { ar: 'عرض أرقام الهواتف', en: 'Show phone numbers' },
  'emp.sortLabel': { ar: 'ترتيب:', en: 'Sort:' },
  'emp.sortName': { ar: 'أبجدي (الاسم)', en: 'Alphabetical (name)' },
  'emp.sortPosition': { ar: 'حسب الوظيفة', en: 'By position' },
  'emp.sortNumber': { ar: 'حسب الرقم الوظيفي', en: 'By employee number' },
  'emp.exportCsv': { ar: 'تصدير CSV', en: 'Export CSV' },
  'emp.addEmployee': { ar: 'إضافة موظف', en: 'Add employee' },
  'emp.requestAddEmployee': { ar: 'طلب إضافة موظف', en: 'Request employee addition' },
  'emp.none': { ar: 'لا يوجد موظفون لعرضهم.', en: 'No employees to display.' },
  'emp.removeAll': { ar: 'إزالة الكل', en: 'Remove all' },
  'emp.unassigned': { ar: 'موظفون غير محددين', en: 'Unassigned employees' },
  'emp.selected': { ar: '{n} محدد', en: '{n} selected' },
  'emp.transfer': { ar: 'نقل', en: 'Transfer' },
  'emp.delete': { ar: 'حذف', en: 'Delete' },
  'emp.transferTitle': { ar: 'نقل الموظفين المحددين ({n})', en: 'Transfer {n} employees' },
  'emp.toRig': { ar: 'إلى الحفارة / المجموعة:', en: 'To rig / group:' },
  'emp.confirmTransfer': { ar: 'تأكيد النقل', en: 'Confirm transfer' },
  'emp.renewAuth': { ar: 'تجديد تصريح الموظف', en: 'Renew employee authorization' },
  'emp.newAuthExpiry': { ar: 'تاريخ انتهاء التصريح الجديد', en: 'New authorization expiry date' },
  'emp.updateAuth': { ar: 'تحديث التصريح', en: 'Update authorization' },
  'emp.healthRequest': { ar: 'طلب تحديث الشهادة الصحية', en: 'Health certificate update request' },
  'emp.proposedHealthDate': { ar: 'التاريخ المقترح للشهادة الصحية', en: 'Proposed health certificate date' },
  'emp.addNew': { ar: 'إضافة موظف جديد', en: 'Add new employee' },
  'emp.requestAddTo': { ar: 'طلب إضافة موظف إلى {rig}', en: 'Request to add an employee to {rig}' },
  'emp.searchToFill': { ar: 'ابحث عن موظف موجود لتعبئة البيانات', en: 'Search for an existing employee to fill in the data' },
  'emp.actions': { ar: 'إجراءات', en: 'Actions' },
  'emp.phone': { ar: 'الهاتف', en: 'Phone' },
  'emp.requestVacation': { ar: 'طلب إجازة', en: 'Request vacation' },
  'emp.inProgress': { ar: 'قيد الإجراء', en: 'In progress' },
  'emp.remove': { ar: 'إزالة', en: 'Remove' },
  'emp.health': { ar: 'صحة', en: 'Health' },
  'emp.auth': { ar: 'تصريح', en: 'Auth' },
  'emp.confirmDeleteSelected': { ar: 'هل أنت متأكد من حذف {n} من الموظفين نهائياً؟', en: 'Are you sure you want to permanently delete {n} employees?' },
  'emp.confirmRemoveAll': { ar: 'هل أنت متأكد من إزالة جميع موظفي {rig} إلى (غير محدد)؟', en: 'Are you sure you want to move all {rig} employees to (Unassigned)?' },
  'emp.numberUsed': { ar: 'هذا الرقم الوظيفي مستخدم بالفعل.', en: 'This employee number is already in use.' },
  'emp.numberUsedDetail': { ar: 'هذا الرقم الوظيفي مستخدم بالفعل: {msg}', en: 'This employee number is already in use: {msg}' },
  'emp.numberUsedBefore': { ar: 'هذا الرقم مستخدم مسبقاً.', en: 'This number has been used before.' },
  'emp.requestSent': { ar: 'تم إرسال الطلب.', en: 'Request sent.' },
  'emp.searchFirst': { ar: 'يرجى البحث عن الموظف واختياره أولاً.', en: 'Please search and select an employee first.' },
  'emp.confirmRemove': { ar: 'هل أنت متأكد من طلب إزالة "{name}"؟', en: 'Are you sure you want to request the removal of "{name}"?' },
  'emp.healthSent': { ar: 'تم إرسال طلب تحديث الشهادة الصحية إلى الموارد البشرية.', en: 'Health certificate update request sent to HR.' },
  'emp.vacationSent': { ar: 'تم إرسال طلب الإجازة.', en: 'Vacation request sent.' },

  // ---- Crew change ----
  'cc.confirmSignOff': { ar: 'هل أنت متأكد من تسجيل خروج الموظف من الحفارة (بداية الإجازة)؟', en: 'Confirm signing the employee off the rig (start of vacation)?' },
  'cc.confirmSignOn': { ar: 'هل أنت متأكد من تسجيل رجوع الموظف إلى الحفارة (نهاية الإجازة)؟', en: 'Confirm signing the employee back onto the rig (end of vacation)?' },
  'cc.selectEmpAndDates': { ar: 'يرجى اختيار الموظف وتحديد التواريخ', en: 'Please select an employee and set the dates' },
  'cc.addVacation': { ar: 'إضافة إجازة جديدة', en: 'Add new vacation' },
  'cc.departingTitle': { ar: 'مغادرون قريباً في إجازة (في الحفارة)', en: 'Departing soon on vacation (on rig)' },
  'cc.noDepartures': { ar: 'لا يوجد موظفون مجدولون للمغادرة حالياً.', en: 'No employees scheduled to depart at the moment.' },
  'cc.noDateSet': { ar: 'لم يتم تحديد تاريخ', en: 'No date set' },
  'cc.editDates': { ar: 'تعديل التواريخ', en: 'Edit dates' },
  'cc.confirmDeparture': { ar: 'تأكيد الخروج', en: 'Confirm departure' },
  'cc.returningTitle': { ar: 'عائدون قريباً من الإجازة (إلى الحفارة)', en: 'Returning soon from vacation (to rig)' },
  'cc.noOnVacation': { ar: 'لا يوجد موظفون في إجازة حالياً.', en: 'No employees on vacation at the moment.' },
  'cc.left': { ar: 'غادر', en: 'Left' },
  'cc.spent': { ar: 'قضى {n} يوماً', en: 'Spent {n} days' },
  'cc.confirmReturn': { ar: 'تأكيد الرجوع', en: 'Confirm return' },
  'cc.selectAll': { ar: 'تحديد الكل', en: 'Select all' },
  'cc.selectedCount': { ar: '{n} محدد', en: '{n} selected' },
  'cc.confirmDepartureSelected': { ar: 'تأكيد سفر المحدد ({n})', en: 'Confirm departure ({n})' },
  'cc.confirmReturnSelected': { ar: 'تأكيد رجوع المحدد ({n})', en: 'Confirm return ({n})' },
  'cc.confirmBulkSignOff': { ar: 'تأكيد سفر {n} موظفاً محدداً؟', en: 'Confirm departure for {n} selected employees?' },
  'cc.confirmBulkSignOn': { ar: 'تأكيد رجوع {n} موظفاً محدداً؟', en: 'Confirm return for {n} selected employees?' },
  'cc.bulkResult': { ar: 'تم {ok} بنجاح، فشل {fail}.', en: '{ok} succeeded, {fail} failed.' },
  'cc.addManually': { ar: 'إضافة إجازة يدوياً (الموارد البشرية)', en: 'Add vacation manually (HR)' },
  'cc.searchEmployee': { ar: 'ابحث عن موظف', en: 'Search for an employee' },
  'cc.selected': { ar: 'تم اختيار:', en: 'Selected:' },
  'cc.saveVacation': { ar: 'حفظ الإجازة', en: 'Save vacation' },
  'cc.editVacationDates': { ar: 'تعديل تواريخ الإجازة', en: 'Edit vacation dates' },

  // ---- Timesheet ----
  'ts.search': { ar: 'ابحث باسم الموظف أو الرقم...', en: 'Search by employee name or number...' },
  'ts.returnDate': { ar: 'تاريخ الرجوع', en: 'Return date' },
  'ts.vacationDays': { ar: 'أيام الإجازة', en: 'Vacation days' },
  'ts.rigDays': { ar: 'أيام الحفارة (السابقة)', en: 'Rig days (previous)' },
  'ts.noRecords': { ar: 'لا توجد سجلات مطابقة.', en: 'No matching records.' },
  'ts.ongoing': { ar: 'مستمر', en: 'Ongoing' },
  'ts.onVacation': { ar: 'في إجازة', en: 'On vacation' },
  'ts.onRig': { ar: 'في الحفارة', en: 'On rig' },

  // ---- Vacations ----
  'vac.confirmEnd': { ar: 'هل أنت متأكد من إنهاء هذه الإجازة؟ سيتم تسجيل تاريخ العودة إلى العمل.', en: 'Are you sure you want to end this vacation? The return-to-work date will be recorded.' },
  'vac.confirmDelete': { ar: 'هل أنت متأكد من حذف هذا الطلب نهائياً من السجلات؟', en: 'Are you sure you want to permanently delete this request from the records?' },
  'vac.confirmClearDenied': { ar: 'هل أنت متأكد من مسح جميع الإجازات المرفوضة نهائياً؟ لا يمكن التراجع عن هذا الإجراء.', en: 'Are you sure you want to permanently clear all rejected vacations? This cannot be undone.' },
  'vac.empty': { ar: 'لا توجد طلبات في هذا القسم.', en: 'No requests in this section.' },
  'vac.car': { ar: 'سيارة', en: 'Car' },
  'vac.fly': { ar: 'طيران', en: 'Flight' },
  'vac.mixed': { ar: 'مختلط', en: 'Mixed' },
  'vac.ticket': { ar: 'تذكرة', en: 'Ticket' },
  'vac.hotel': { ar: 'فندق', en: 'Hotel' },
  'vac.approveAndDetail': { ar: 'قبول وتفصيل السفر', en: 'Approve and detail travel' },
  'vac.rejectRequest': { ar: 'رفض الطلب', en: 'Reject request' },
  'vac.endVacation': { ar: 'إنهاء الإجازة', en: 'End vacation' },
  'vac.cancelVacation': { ar: 'إلغاء الإجازة', en: 'Cancel vacation' },
  'vac.confirmCancel': { ar: 'إلغاء هذه الإجازة المعتمدة؟ استخدمها عند إلغاء رحلة الطيران أو عدم سفر الموظف. لا يُحذف أي شيء ويمكن استرجاعها من تبويب ملغاة.', en: 'Cancel this approved vacation? Use it when the flight is cancelled or the employee is not travelling. Nothing is deleted and you can restore it from the Cancelled tab.' },
  'vac.restoreToApproved': { ar: 'استرجاع إلى معتمدة', en: 'Restore to approved' },
  'vac.confirmRestore': { ar: 'استرجاع هذه الإجازة إلى معتمدة؟', en: 'Restore this vacation to approved?' },
  'vac.travelDetails': { ar: 'تفاصيل السفر والموافقة', en: 'Travel details and approval' },
  'vac.expectedDeparture': { ar: 'تاريخ الخروج (المتوقع)', en: 'Departure date (expected)' },
  'vac.expectedReturn': { ar: 'تاريخ العودة (المتوقع)', en: 'Return date (expected)' },
  'vac.finalDestination': { ar: 'الوجهة النهائية', en: 'Final destination' },
  'vac.chooseDestination': { ar: 'اختر الوجهة...', en: 'Choose destination...' },
  'vac.insideLibya': { ar: 'داخل ليبيا', en: 'Inside Libya' },
  'vac.international': { ar: 'دولي', en: 'International' },
  'vac.travelMode': { ar: 'طريقة السفر', en: 'Travel mode' },
  'vac.directFlight': { ar: 'طيران مباشر', en: 'Direct flight' },
  'vac.halfRoad': { ar: 'نصف الطريق ثم طيران', en: 'Half by road, then flight' },
  'vac.byCar': { ar: 'بالسيارة', en: 'By car' },
  'vac.confirmTicket': { ar: 'تأكيد التذكرة', en: 'Confirm ticket' },
  'vac.confirmHotel': { ar: 'تأكيد الفندق', en: 'Confirm hotel' },
  'vac.approveAndSave': { ar: 'موافقة وحفظ', en: 'Approve and save' },

  // ---- Ended vacations ----
  'ev.confirmClear': { ar: 'هل أنت متأكد من مسح جميع الإجازات المنتهية نهائياً؟ لا يمكن التراجع عن هذا الإجراء.', en: 'Are you sure you want to permanently clear all ended vacations? This cannot be undone.' },
  'ev.title': { ar: 'سجل الإجازات المنتهية', en: 'Ended vacations log' },
  'ev.subtitle': { ar: 'الموظفون الذين انتهت إجازاتهم وعادوا إلى العمل', en: 'Employees whose vacations have ended and who returned to work' },
  'ev.empty': { ar: 'لا توجد إجازات منتهية حالياً.', en: 'No ended vacations at the moment.' },
  'ev.endDate': { ar: 'تاريخ إنهاء الإجازة', en: 'Vacation end date' },
  'ev.workStartDate': { ar: 'تاريخ بدء العمل', en: 'Work start date' },
  'ev.prevDestination': { ar: 'الوجهة السابقة', en: 'Previous destination' },

  // ---- Employee requests ----
  'er.employeeRequests': { ar: 'طلبات الموظفين', en: 'Employee requests' },
  'er.healthCerts': { ar: 'الشهادات الصحية', en: 'Health certificates' },
  'er.addDirectly': { ar: 'إضافة موظف مباشرة', en: 'Add employee directly' },
  'er.clearing': { ar: 'جاري المسح...', en: 'Clearing...' },
  'er.clearCompleted': { ar: 'مسح الطلبات المنجزة', en: 'Clear completed requests' },
  'er.emptyEmployees': { ar: 'لا توجد طلبات موظفين.', en: 'No employee requests.' },
  'er.removalRequest': { ar: 'طلب إزالة', en: 'Removal request' },
  'er.additionRequest': { ar: 'طلب إضافة', en: 'Addition request' },
  'er.approveAndExecute': { ar: 'موافقة وتنفيذ', en: 'Approve and execute' },
  'er.alreadyPresentClosed': { ar: 'هذا الموظف موجود بالفعل في القائمة بنفس الاسم والرقم، فتم اعتماد الطلب وإغلاقه دون إضافة مكررة.', en: 'This employee is already in the list with the same name and number, so the request was approved and closed without adding a duplicate.' },
  'er.emptyHealth': { ar: 'لا توجد طلبات شهادات صحية.', en: 'No health certificate requests.' },
  'er.proposedDate': { ar: 'التاريخ المقترح:', en: 'Proposed date:' },
  'er.approveAndUpdate': { ar: 'موافقة وتحديث', en: 'Approve and update' },
  'er.notFound': { ar: 'لم يتم العثور على الموظف.', en: 'Employee not found.' },
  'er.confirmClear': { ar: 'هل أنت متأكد من مسح جميع الطلبات المقبولة والمرفوضة؟', en: 'Are you sure you want to clear all approved and rejected requests?' },
  'er.clearError': { ar: 'حدث خطأ أثناء المسح: ', en: 'An error occurred while clearing: ' },

  // ---- Expiring documents ----
  'xd.confirmEnd': { ar: 'هل أنت متأكد من إنهاء تصريح "{name}"؟', en: 'Are you sure you want to end the authorization of "{name}"?' },
  'xd.title': { ar: 'المستندات', en: 'Documents' },
  'xd.sorted': { ar: 'مرتبة حسب الأقرب للانتهاء', en: 'Sorted by nearest expiry' },
  'xd.within30': { ar: 'تنتهي خلال 30 يوماً', en: 'Expiring within 30 days' },
  'xd.within60': { ar: 'تنتهي خلال 60 يوماً', en: 'Expiring within 60 days' },
  'xd.within90': { ar: 'تنتهي خلال 90 يوماً', en: 'Expiring within 90 days' },
  'xd.showAll': { ar: 'عرض الكل', en: 'Show all' },
  'xd.customDate': { ar: 'تاريخ مخصص', en: 'Custom date' },
  'xd.noneBefore': { ar: 'لا يوجد موظفون تنتهي تصاريحهم قبل هذا التاريخ.', en: 'No employees have authorizations expiring before this date.' },
  'xd.authExpiry': { ar: 'انتهاء التصريح', en: 'Authorization expiry' },
  'xd.healthCert': { ar: 'الشهادة الصحية', en: 'Health certificate' },
  'xd.daysLeft': { ar: 'باقي {n} يوم', en: '{n} days left' },
  'xd.daysOverdue': { ar: 'متأخر {n} يوم', en: '{n} days overdue' },
  'xd.renew': { ar: 'تجديد', en: 'Renew' },
  'xd.end': { ar: 'إنهاء', en: 'End' },
  'xd.renewTitle': { ar: 'تجديد التصاريح', en: 'Renew authorizations' },
  'xd.newAuthDate': { ar: 'تاريخ انتهاء التصريح الجديد', en: 'New authorization expiry date' },
  'xd.newHealthDate': { ar: 'تاريخ الشهادة الصحية الجديد', en: 'New health certificate date' },
  'xd.saveRenewal': { ar: 'حفظ التجديد', en: 'Save renewal' },

  // ---- Ended documents ----
  'ed.confirmReactivate': { ar: 'هل أنت متأكد من إعادة تفعيل تصريح "{name}"؟', en: 'Are you sure you want to reactivate the authorization of "{name}"?' },
  'ed.title': { ar: 'المستندات المنتهية', en: 'Expired Documents' },
  'ed.subtitle': { ar: 'الموظفون الذين انتهت مستنداتهم (تصاريح وشهادات صحية)', en: 'Employees whose documents expired (permits and health certificates)' },
  'ed.empty': { ar: 'لا توجد مستندات منتهية.', en: 'No expired documents.' },
  'ed.restore': { ar: 'استعادة', en: 'Restore' },
  // ---- Craft layer (palette, toast, charts) ----
  'ui.search': { ar: 'بحث سريع', en: 'Quick search' },
  'ui.palettePlaceholder': { ar: 'ابحث عن موظف أو صفحة...', en: 'Search employees or pages...' },
  'ui.pages': { ar: 'الصفحات', en: 'Pages' },
  'ui.employees': { ar: 'الموظفون', en: 'Employees' },
  'ui.noResults': { ar: 'لا توجد نتائج.', en: 'No results.' },
  'ui.hintNav': { ar: 'تنقل بالأسهم', en: 'Arrows to move' },
  'ui.hintOpen': { ar: 'Enter للفتح', en: 'Enter to open' },
  'ui.hintClose': { ar: 'Esc للإغلاق', en: 'Esc to close' },
  'ui.saved': { ar: 'تم تنفيذ العملية بنجاح', en: 'Done. Changes saved.' },
  'ui.chartRigs': { ar: 'الموظفون حسب الحفارة', en: 'Employees by rig' },
  'ui.chartDocs': { ar: 'انتهاء التصاريح والشهادات الصحية (6 أشهر)', en: 'Authorizations and health certificates expiring (6 months)' },
  'ui.legendAuth': { ar: 'التصاريح', en: 'Authorizations' },
  'ui.legendHealth': { ar: 'الشهادات الصحية', en: 'Health certificates' },
  'ui.chartNoDocs': { ar: 'لا توجد تواريخ انتهاء خلال الأشهر الستة القادمة.', en: 'No expiry dates in the next six months.' },

  // ---- Corbel diagrams (hybrid C overview) ----
  'dia.gaugeTitle': { ar: 'اكتمال السجلات', en: 'Record completeness' },
  'dia.gaugeTip': { ar: 'نسبة الموظفين الذين لديهم حفارة ووظيفة وجنسية وتاريخا انتهاء (التصريح والشهادة الصحية) مسجلة.', en: 'Share of employees with a rig, a position, a nationality and both expiry dates (authorization and health certificate) recorded.' },
  'dia.of100': { ar: 'من 100 نقطة', en: 'of 100 points' },
  'dia.gaugeNote': { ar: '{n} من {m} سجلاً مكتملاً', en: '{n} of {m} records complete' },
  'dia.gaugeSub': { ar: 'أكمل بيانات الموظفين الناقصة من صفحة الموظفين.', en: 'Fill in the missing records from the Employees page.' },
  'dia.seeEmployees': { ar: 'عرض الموظفين', en: 'See employees' },
  'dia.joinersTitle': { ar: 'المتعينون الجدد حسب الشهر', en: 'New joiners by month' },
  'dia.joinersTip': { ar: 'عدد الموظفين حسب شهر التعيين. {n} موظفاً بدون تاريخ تعيين مسجل.', en: 'Employees by joining month. {n} employees have no recorded joining date.' },
  'dia.joiners': { ar: 'متعينين جدد', en: 'Joiners' },
  'dia.vsLastYear': { ar: 'مقارنة بالعام الماضي', en: 'vs last year' },
  'dia.soFar': { ar: '{n} حتى الآن هذا العام', en: '{n} so far this year' },
  'dia.inYear': { ar: '{n} في {y}', en: '{n} in {y}' },
  'dia.avg': { ar: 'المتوسط {n}', en: 'avg {n}' },
  'dia.yearLabel': { ar: 'السنة', en: 'Year' },
  'dia.splitTitle': { ar: 'توزيع الموظفين', en: 'Workforce split' },
  'dia.splitTip': { ar: 'الموظفون الحاليون حسب حالة التعيين على الحفارات.', en: 'Current employees by rig assignment status.' },
  'dia.onRigs': { ar: 'على الحفارات', en: 'On rigs' },
} as const;

export type StringKey = keyof typeof STRINGS;

const DESTINATIONS: Record<string, { ar: string; en: string }> = {
  'الهيب': { ar: 'الهيب', en: 'Laheeb' },
  'طرابلس': { ar: 'طرابلس', en: 'Tripoli' },
  'بنغازي': { ar: 'بنغازي', en: 'Benghazi' },
  'تونس': { ar: 'تونس', en: 'Tunis' },
  'الجزائر': { ar: 'الجزائر', en: 'Algiers' },
  'مصر': { ar: 'مصر', en: 'Egypt' },
  'سوريا': { ar: 'سوريا', en: 'Syria' },
};

interface LangContextValue {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  destLabel: (value: string) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('ui-lang');
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('ui-lang', lang);
    } catch {
      // localStorage unavailable; language still applies for this session
    }
  }, [lang]);

  const setLang = (l: Lang) => setLangState(l);

  const t = (key: StringKey, vars?: Record<string, string | number>) => {
    let s: string = STRINGS[key][lang];
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replace(`{${k}}`, String(v));
      }
    }
    return s;
  };

  const destLabel = (value: string) => DESTINATIONS[value]?.[lang] ?? value;

  const dir: 'rtl' | 'ltr' = lang === 'ar' ? 'rtl' : 'ltr';

  return (
    <LangContext.Provider value={{ lang, dir, setLang, t, destLabel }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider');
  return ctx;
}

export function rigLabel(rig: string, t: LangContextValue['t']): string {
  if (rig === 'LAHEEB') return t('common.laheeb');
  if (rig === 'UNASSIGNED') return t('common.unassigned');
  return t('common.rig', { rig });
}
