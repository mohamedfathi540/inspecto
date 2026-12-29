import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { PermissionRoute } from "@/components/layout/PermissionRoute";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ScrollManager } from "@/components/layout/ScrollManager";
import { queryClient } from "@/lib/queryClient";
import { AdminAuditLogsPage } from "@/pages/admin/AdminAuditLogsPage";
import { AdminUsersPage } from "@/pages/admin/AdminUsersPage";
import { FactoryHubPage } from "@/pages/FactoryHubPage";
import { IncomingInspectionPage } from "@/pages/iqc/IncomingInspectionPage";
import { ControlSheetPage } from "@/pages/foam/ControlSheetPage";
import {
  FoamBatchesPage,
  FoamBoxesPage,
  FoamReportsPage,
  FoamTraceabilityPage,
  FoamWorkstationPage,
} from "@/pages/foam/FoamLinePages";
import { LoginPage } from "@/pages/LoginPage";
import { MaterialsMasterPage } from "@/pages/materials/MaterialsMasterPage";
import { ProductSpecDetailPage } from "@/pages/specs/ProductSpecDetailPage";
import { SpecsOverviewPage } from "@/pages/specs/SpecsOverviewPage";
import { UnauthorizedPage } from "@/pages/UnauthorizedPage";

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ScrollManager />
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              {/* First Layout: Factory Hub */}
              <Route path="/" element={<FactoryHubPage />} />

              {/* Module 1: Foam Line QC */}
              <Route
                path="/foam-line"
                element={
                  <PermissionRoute permission="workstation:view">
                    <FoamWorkstationPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/foam-line/boxes"
                element={
                  <PermissionRoute permission="boxes:view">
                    <FoamBoxesPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/foam-line/traceability"
                element={
                  <PermissionRoute permission="lookup:view">
                    <FoamTraceabilityPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/foam-line/batches"
                element={
                  <PermissionRoute permission="materials:view">
                    <FoamBatchesPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/foam-line/reports"
                element={
                  <PermissionRoute permission="reports:view">
                    <FoamReportsPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/foam-line/control-sheet"
                element={
                  <PermissionRoute permission="control_sheet:view">
                    <ControlSheetPage />
                  </PermissionRoute>
                }
              />

              {/* Module 2: Product Full Specifications */}
              <Route
                path="/specs"
                element={
                  <PermissionRoute permission="specs:view">
                    <SpecsOverviewPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/specs/products/:code"
                element={
                  <PermissionRoute permission="specs:view">
                    <ProductSpecDetailPage />
                  </PermissionRoute>
                }
              />

              {/* Module 3: 4-Section Factory Materials Master */}
              <Route
                path="/materials"
                element={
                  <PermissionRoute permission="materials:view">
                    <MaterialsMasterPage />
                  </PermissionRoute>
                }
              />

              {/* Module 4: Incoming Material Inspection (IQC) */}
              <Route
                path="/iqc"
                element={
                  <PermissionRoute permission="iqc:view">
                    <IncomingInspectionPage />
                  </PermissionRoute>
                }
              />

              {/* Module 4: Admin & Governance */}
              <Route
                path="/admin/users"
                element={
                  <PermissionRoute adminOnly>
                    <AdminUsersPage />
                  </PermissionRoute>
                }
              />
              <Route
                path="/admin/audit-logs"
                element={
                  <PermissionRoute adminOnly>
                    <AdminAuditLogsPage />
                  </PermissionRoute>
                }
              />

              <Route path="/unauthorized" element={<UnauthorizedPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
