import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { lazy, Suspense } from "react";
import Topbar from "./components/Topbar";
import OTForwardingPage from "./pages/Attendance/OTForwarding";

const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const EmployeeForm = lazy(() => import("./pages/RecruitmentDashboard"));
const EmployeeAttendance = lazy(() => import("./pages/EmployeeAttendance"));
const GateRegistration = lazy(() => import("./pages/Recruitment/GateRegistration"));
const MedicalExamination = lazy(() => import("./pages/Recruitment/MedicalExamination"));
const HRExecutiveEntry = lazy(() => import("./pages/Recruitment/HRExecutiveEntry"));
const HRExecutiveEntryDetails = lazy(() => import("./pages/Recruitment/HRExecutiveEntryDetail"));
const BiometricCapture = lazy(() => import("./pages/Recruitment/BiometricAndPicture"));
const DirectorsReview = lazy(() => import("./pages/Recruitment/DirectorsReview"));
const ITActivation = lazy(() => import("./pages/Recruitment/ITActivation"));
const RecruitmentReports = lazy(() => import("./pages/Recruitment/RecruitmentReport"));
const EmployeeMasterList = lazy(() => import("./pages/Recruitment/recruitment-reports/EmployeeMasterList"));
const EmployeeDetailProfile = lazy(() => import("./pages/Recruitment/recruitment-reports/EmployeeDetailProfile/EmployeeDetailProfile"));


/*
    Attendance related tasks
*/
const AttendanceSummary = lazy(() => import("./pages/Attendance/AttendanceSummary"));
const ProductionFloorPortal = lazy(() => import("./pages/Attendance/ProductionFloorPortal"));
const LeavePortal = lazy(() => import("./pages/Attendance/leave-portal"));
const ForwardLeaveRequest = lazy(() => import("./pages/Attendance/ForwardLeaveRequest"));
const LeaveEncashment = lazy(() => import("./pages/Attendance/LeaveEncashment"));
const EarnedLeaveEncashment = lazy(() => import("./pages/Attendance/EarnedLeaveEncashment"));
const MaternityLeaveEncashment = lazy(() => import("./pages/Attendance/MaternityLeaveEncashment"));
const EmployeeIncrementAndPromotion = lazy(() => import("./pages/Attendance/EmployeeIncrementAndPromotion"));
const PerformanceIncrementRequest = lazy(() => import("./pages/Attendance/PerformanceIncrementRequest"));
const AdjustmentIncrementRequest = lazy(() => import("./pages/Attendance/AdjustmentIncrementRequest"))
const PromotionAndIncrementRequest = lazy(() => import("./pages/Attendance/PromotionAndIncrement"));
const AttendanceDashboard = lazy(() => import("./pages/Attendance/AttendanceDashboard"));
const TimeOfficeDashboard = lazy(() => import("./pages/Attendance/TimeOfficeDashboard"));
const AttendanceCellDashboard = lazy(() => import("./pages/Attendance/AttendanceCellDashboard"));
const AttendanceCellEarnedLeaveEncashment = lazy(() => import("./pages/Attendance/AttendanceCellEarnedLeaveEncashment"));
const AttendanceCellMaternityLeaveEncashment = lazy(() => import("./pages/Attendance/AttendanceCellMaternityLeaveEncashment"));
const AttendanceExceptionRequest = lazy(() => import("./pages/Attendance/AttendanceExceptionRequest"));
const NormalExceptionRequest = lazy(() => import("./pages/Attendance/NormalExceptionRequest"));
const LeaveWithoutPayRequestAttendance = lazy(() => import("./pages/Attendance/LeaveWithoutPayRequest"));

/**
 * Payroll and workforce movement
 */
const PayrollAndWorkforceMovement = lazy(() => import("./pages/Payroll/PayrollAndWorkforceMovement"));
const PayrollAttendanceCell = lazy(() => import("./pages/Payroll/PayrollAttendanceCell"));
const LeaveRequestList = lazy(() => import("./pages/Payroll/LeaveRequestList"));
const LeaveRequestDetails = lazy(() => import("./pages/Payroll/LeaveRequestDetail"));
const EarnedLeaveEncashmentRequest = lazy(() => import("./pages/Payroll/EarnedLeaveEncashmentList"));
const EarnedLeaveEncashmentDetails = lazy(() => import("./pages/Payroll/EarnedLeaveEncashmentDetaill"));
const MaternityLeaveEncashmentRequests = lazy(() => import("./pages/Payroll/MaternityLeaveEncashmentList"));
const MaternityLeaveEncashmentDetails = lazy(() => import("./pages/Payroll/MaternityLeaveEncashmentDetail"));
const AttendanceExceptionRequestPayroll = lazy(() => import("./pages/Payroll/AttendanceExceptionRequest"));
const NormalExceptionRequestPayroll = lazy(() => import("./pages/Payroll/NormalExceptionRequest"));
const NormalExceptionRequestDetails = lazy(() => import("./pages/Payroll/NormalExceptionRequestDetails"));
const PayrollExceptionRequestPostLock = lazy(() => import("./pages/Payroll/PayrollExceptionRequestPostLock"));
const PayrollExceptionRequestPostLockDetails = lazy(() => import("./pages/Payroll/PayrollExceptionRequestDetailsPostLock"));
const LeaveWithoutPayRequests = lazy(() => import("./pages/Payroll/LeaveWithoutPayRequest"));
const LeaveWithoutPayRequestsDetails = lazy(() => import("./pages/Payroll/LeaveWithoutPayRequestDetails"));
const PayrollAdjustmentPostLock = lazy(() => import("./pages/Attendance/PayrollAdjustment"));


/*
   Directors Review
*/
const DirectorsDashboard = lazy(() => import("./pages/DirectorsReview/DirectorsDashboard"));
const DirectorsPerformanceIncrement = lazy(() => import("./pages/DirectorsReview/PerformanceIncrementRequests"));
const DirectorsAdjustmentIncrement = lazy(() => import("./pages/DirectorsReview/AdjustmentIncrementRequests"));
const DirectorsPromotionIncrement = lazy(() => import("./pages/DirectorsReview/PromotionAndIncrementRequests"));

/**
 * Employee Movement
 */
const EmployeeMovement = lazy(() => import("./pages/EmployeeMovement/EmployeeMovement"));
const EmployeeMovementPromotionIncrement = lazy(() => import("./pages/EmployeeMovement/PromotionIncrement"));
const PerformanceIncrementRequestEmployeeMovement = lazy(() => import("./pages/EmployeeMovement/PerformanceIncrementRequests"));
const AdjustmentIncrementRequestEmployeeMovement = lazy(() => import("./pages/EmployeeMovement/AdjustmentIncrementRequests"));
const PromotionAndIncrementRequestEmployeeMovement = lazy(() => import("./pages/EmployeeMovement/PromotionAndIncrementRequests"));
const ProbationConfirmation = lazy(() => import("./pages/EmployeeMovement/ProbationConfirmation"));
const EmployeeTransferAndShift = lazy(() => import("./pages/EmployeeMovement/EmployeeShiftAndTransfer"));

/*
 Attendance and Workforce Movement
*/
const AttendanceAndWorkforceMovement = lazy(() => import("./pages/WorkforceMovement/AttendanceAndWorkforceMovement"));
const AWMEmployeeMovementCell = lazy(() => import("./pages/WorkforceMovement/PromotionAndIncrement.tsx"));
const AWMPerformanceIncrementRequest = lazy(() => import("./pages/WorkforceMovement/PerformanceIncrementRequests.tsx"));
const AWMAdjustmentIncrementRequest = lazy(() => import("./pages/WorkforceMovement/AdjustmentIncrementRequests.tsx"));
const AWMPromotionAndIncrementRequest = lazy(() => import("./pages/WorkforceMovement/PromotionAndIncrementRequests.tsx"));



/*
  HR Branch Manager Sections
*/

const HRBranchManagerDashboard = lazy(() => import("./pages/HRBranchManager/HRBranchManagerDashboard"));
const HRMAttendanceAndWorkforceMovement = lazy(() => import("./pages/HRBranchManager/AttendanceAndWorkforceMovement"));
const HRMPerformanceIncrementRequest = lazy(() => import("./pages/HRBranchManager/PerformanceIncrementRequests"));
const HRMAdjustmentIncrementRequest = lazy(() => import("./pages/HRBranchManager/AdjustmentIncrementRequests"));
const HRMPromotionAndIncrementRequest = lazy(() => import("./pages/HRBranchManager/PromotionAndIncrementRequests"));
const EarnedLeaveEncashmentList = lazy(() => import("./pages/HRBranchManager/EarnedLeaveEncashmentList"));
const HREarnedLeaveEncashmentDetails = lazy(() => import("./pages/HRBranchManager/EarnedLeaveEncashmentDetails.tsx"));
const MaternityLeaveEncashmentList = lazy(() => import("./pages/HRBranchManager/MaternityLeaveEncashmentList"));
const HRMaternityLeaveEncashmentDetails = lazy(() => import("./pages/HRBranchManager/MaternityLeaveEncashmentDetail.tsx"));


/*
  Job card
*/

const JobCard = lazy(() => import("./pages/JobCardDashboard"));

/**
 * 🔐 Auth Check
 */
const isAuthenticated = () => {
  return !!localStorage.getItem("token");
};

/**
 * 🔐 Protected Route
 */
const ProtectedRoute = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

/**
 * Main Layout (with Topbar)
 */
function Layout() {
  return (
    <div className="flex h-screen w-full overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar />

        <div className="flex-1 p-2 bg-gray-50 overflow-y-auto overflow-x-hidden min-w-0">
          <Routes>
            <Route
              path="/recruitment"
              element={<EmployeeForm />}
            />

            <Route
              path="/recruitment/gate-registration"
              element={<GateRegistration />}
            />

            <Route
              path="/recruitment/medical-examination"
              element={<MedicalExamination />}
            />

            <Route
              path="/recruitment/hr-executive-entry"
              element={<HRExecutiveEntry />}
            />

            <Route
              path="/recruitment/hr-executive-entry/:candidateId/:enrollmentId"
              element={<HRExecutiveEntryDetails />}
            />

            <Route
              path="/recruitment/hr-executive-entry/staff-management"
              element={<HRExecutiveEntryDetails />}
            />

            <Route
              path="/recruitment/biometric-picture-capture"
              element={<BiometricCapture />}
            />

            <Route
              path="/recruitment/director-review"
              element={<DirectorsReview />}
            />

            <Route
              path="/recruitment/it-activation"
              element={<ITActivation />}
            />

            <Route
              path="/recruitment/recruitment-reports"
              element={<RecruitmentReports />}
            />

            <Route
              path="/recruitment/recruitment-reports/employee-master-list"
              element={<EmployeeMasterList />}
            />

            <Route
              path="/recruitment/recruitment-reports/employee-detail-profile"
              element={<EmployeeDetailProfile />}
            />

            <Route
              path="/recruitment/recruitment-reports/employee-detail-profile/:employeeCode?"
              element={<EmployeeDetailProfile />}
            />

            <Route
              path="/attendance"
              element={<EmployeeAttendance />}
            />

            <Route
              path="/currency"
              element={<Page title="Currency" />}
            />

            <Route
              path="/branch"
              element={<Page title="Branch" />}
            />

            <Route
              path="/journal"
              element={<Page title="Journal Entry" />}
            />

            <Route
              path="/reports"
              element={<Page title="Reports" />}
            />

            <Route
              path="/voucher"
              element={<Page title="Voucher" />}
            />

            {/* Fallback */}
            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </div>
      </div>
    </div>
  );
}

const Page = ({ title }: { title: string }) => (
  <div className="bg-white p-4 rounded-xl shadow">
    <h1 className="text-xl font-semibold">{title}</h1>
  </div>
);

export default function App() {
  return (
    <>
      <Toaster position="top-right" />

      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />

          {/* Protected Dashboard (No Topbar) */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/attendance-summary"
            element={<ProtectedRoute>
              <AttendanceSummary />
            </ProtectedRoute>} />

          <Route
            path="/production-floor-portal"
            element={<ProtectedRoute>
              <ProductionFloorPortal />
            </ProtectedRoute>}
          />

          <Route
            path="/ot-forwarding"
            element={<ProtectedRoute>
              <OTForwardingPage />
            </ProtectedRoute>}
          />

          <Route
            path="/leave-portal"
            element={<ProtectedRoute>
              <LeavePortal />
            </ProtectedRoute>}
          />

          <Route
            path="/forward-leave-request"
            element={<ProtectedRoute>
              <ForwardLeaveRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/leave-encashment"
            element={<ProtectedRoute>
              <LeaveEncashment />
            </ProtectedRoute>}
          />


          <Route
            path="/earned-leave-encashment"
            element={<ProtectedRoute>
              <EarnedLeaveEncashment />
            </ProtectedRoute>}
          />

          <Route
            path="/maternity-leave-encashment"
            element={<ProtectedRoute>
              <MaternityLeaveEncashment />
            </ProtectedRoute>}
          />


          <Route
            path="/employee-increment"
            element={<ProtectedRoute>
              <EmployeeIncrementAndPromotion />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-increment/performance"
            element={<ProtectedRoute>
              <PerformanceIncrementRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-increment/adjustment"
            element={<ProtectedRoute>
              <AdjustmentIncrementRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-increment/promotion"
            element={<ProtectedRoute>
              <PromotionAndIncrementRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-dashboard"
            element={
              <ProtectedRoute>
                <AttendanceDashboard />
              </ProtectedRoute>
            } />

          <Route
            path="/time-office-dashboard"
            element={
              <ProtectedRoute>
                <TimeOfficeDashboard />
              </ProtectedRoute>

            }
          />

          <Route
            path="/attendance-cell"
            element={
              <ProtectedRoute>
                <AttendanceCellDashboard />
              </ProtectedRoute>

            }
          />

          <Route
            path="/attendance-cell-earned-leave-encashment"
            element={<ProtectedRoute>
              <AttendanceCellEarnedLeaveEncashment />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-cell-maternity-leave-encashment"
            element={<ProtectedRoute>
              <AttendanceCellMaternityLeaveEncashment />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-cell-exception-request"
            element={<ProtectedRoute>
              <AttendanceExceptionRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-cell/exception-request/normal-exception-requests"
            element={<ProtectedRoute>
              <NormalExceptionRequest />
            </ProtectedRoute>
            }
          />

          <Route
            path="/attendance-cell/exception-request/payroll-adjustment-requests"
            element={<ProtectedRoute>
              <PayrollAdjustmentPostLock />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-cell/leave-without-pay-request"
            element={<ProtectedRoute>
              <LeaveWithoutPayRequestAttendance />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement"
            element={<ProtectedRoute>
              <PayrollAndWorkforceMovement />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell"
            element={<ProtectedRoute>
              <PayrollAttendanceCell />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/leave-requests"
            element={<ProtectedRoute>
              <LeaveRequestList />
            </ProtectedRoute>
            }
          />
          <Route
            path="/payroll-and-workforce-movement/attendance-cell/leave-requests/:requestId"
            element={<ProtectedRoute>
              <LeaveRequestDetails />
            </ProtectedRoute>}
          />
          <Route
            path="/payroll-and-workforce-movement/attendance-cell/earned-leave-encashment-requests"
            element={<ProtectedRoute>
              <EarnedLeaveEncashmentRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/earned-leave-encashment-requests/:requestId"
            element={<ProtectedRoute>
              <EarnedLeaveEncashmentDetails />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/maternity-leave-encashment-request"
            element={<ProtectedRoute>
              <MaternityLeaveEncashmentRequests />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/maternity-leave-encashment-requests/:requestId"
            element={<ProtectedRoute>
              <MaternityLeaveEncashmentDetails />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/exception-request"
            element={<ProtectedRoute>
              <AttendanceExceptionRequestPayroll />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/exception-request/normal"
            element={<ProtectedRoute>
              <NormalExceptionRequestPayroll />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/exception-request/normal/:requestId"
            element={<ProtectedRoute>
              <NormalExceptionRequestDetails />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/exception-request/payroll-adjustment"
            element={<ProtectedRoute>
              <PayrollExceptionRequestPostLock />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/exception-request/payroll-adjustment/:requestId"
            element={<ProtectedRoute>
              <PayrollExceptionRequestPostLockDetails />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/leave-without-pay-request"
            element={<ProtectedRoute>
              <LeaveWithoutPayRequests />
            </ProtectedRoute>}
          />

          <Route
            path="/payroll-and-workforce-movement/attendance-cell/leave-without-pay-request/:requestId"
            element={<ProtectedRoute>
              <LeaveWithoutPayRequestsDetails />
            </ProtectedRoute>}
          />

          <Route
            path="/director-dashboard"
            element={<ProtectedRoute>
              <DirectorsDashboard />
            </ProtectedRoute>}
          />

          <Route
            path="/director-dashboard/performance-increment"
            element={<ProtectedRoute>
              <DirectorsPerformanceIncrement />
            </ProtectedRoute>}
          />

          <Route
            path="/director-dashboard/adjustment-increment"
            element={<ProtectedRoute>
              <DirectorsAdjustmentIncrement />
            </ProtectedRoute>}
          />

          <Route
            path="/director-dashboard/promotion-increment"
            element={<ProtectedRoute>
              <DirectorsPromotionIncrement />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-movement"
            element={<ProtectedRoute>
              <EmployeeMovement />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-movement/confirmation"
            element={<ProtectedRoute>
              <ProbationConfirmation />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-movement/transfer-shift"
            element={<ProtectedRoute>
              <EmployeeTransferAndShift />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-movement/promotion-increment"
            element={<ProtectedRoute>
              <EmployeeMovementPromotionIncrement />
            </ProtectedRoute>}
          />f

          <Route
            path="/employee-movement/promotion-increment/performance"
            element={<ProtectedRoute>
              <PerformanceIncrementRequestEmployeeMovement />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-movement/promotion-increment/adjustment"
            element={<ProtectedRoute>
              <AdjustmentIncrementRequestEmployeeMovement />
            </ProtectedRoute>}
          />

          <Route
            path="/employee-movement/promotion-increment/promotion"
            element={<ProtectedRoute>
              <PromotionAndIncrementRequestEmployeeMovement />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-and-workforce-movement"
            element={<ProtectedRoute>
              <AttendanceAndWorkforceMovement />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-and-workforce-movement/employee-movement"
            element={<ProtectedRoute>
              <AWMEmployeeMovementCell />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-and-workforce-movement/employee-movement/performance"
            element={<ProtectedRoute>
              <AWMPerformanceIncrementRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-and-workforce-movement/employee-movement/adjustment"
            element={<ProtectedRoute>
              <AWMAdjustmentIncrementRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/attendance-and-workforce-movement/employee-movement/promotion"
            element={<ProtectedRoute>
              <AWMPromotionAndIncrementRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/hr-branch-manager"
            element={<ProtectedRoute>
              <HRBranchManagerDashboard />
            </ProtectedRoute>}
          />

          <Route
            path="/hr-branch-manager/attendance-and-workforce-movement"
            element={<ProtectedRoute>
              <HRMAttendanceAndWorkforceMovement />
            </ProtectedRoute>}
          />

          <Route
            path="/hr-branch-manager/attendance-and-workforce-movement/performance"
            element={<ProtectedRoute>
              <HRMPerformanceIncrementRequest />
            </ProtectedRoute>}
          />

          <Route
            path="/hr-branch-manager/attendance-and-workforce-movement/adjustment"
            element={<ProtectedRoute>
              <HRMAdjustmentIncrementRequest />
            </ProtectedRoute>}
          />
          <Route
            path="/hr-branch-manager/attendance-and-workforce-movement/promotion"
            element={<ProtectedRoute>
              <HRMPromotionAndIncrementRequest />
            </ProtectedRoute>}
          />
          <Route
            path="/hr-branch-manager/attendance-and-workforce-movement/earned-leave-encashment"
            element={<ProtectedRoute>
              <EarnedLeaveEncashmentList />
            </ProtectedRoute>}
          />
          <Route
            path="/hr-branch-manager/attendance-and-workforce-movement/earned-leave-encashment/:requestId"
            element={<ProtectedRoute>
              <HREarnedLeaveEncashmentDetails />
            </ProtectedRoute>}
          />
          <Route
            path="/hr-branch-manager/attendance-and-workforce-movement/maternity-leave-encashment"
            element={<ProtectedRoute>
              <MaternityLeaveEncashmentList />
            </ProtectedRoute>}
          />
          <Route
            path="/hr-branch-manager/attendance-and-workforce-movement/maternity-leave-encashment/:requestId"
            element={<ProtectedRoute>
              <HRMaternityLeaveEncashmentDetails />
            </ProtectedRoute>}
          />
          <Route
            path="/job-card"
            element={<ProtectedRoute>
              <JobCard />
            </ProtectedRoute>}
          />

          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Suspense>
    </>
  );
}
