import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";

import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/auth/login";

// Admin
import AdminDashboard from "@/pages/admin/dashboard";

// Employer
import EmployeesPage from "@/pages/employer/employees";
import LocationsPage from "@/pages/employer/locations";
import ReportsPage from "@/pages/employer/reports";

// Employee
import EmployeeDashboard from "@/pages/employee/dashboard";
import HistoryPage from "@/pages/employee/history";
import { Loader2 } from "lucide-react";

function ProtectedRoute({ 
  component: Component, 
  allowedRoles 
}: { 
  component: React.ComponentType, 
  allowedRoles: string[] 
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/" />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function Router() {
  const { user } = useAuth();

  // Redirect root to dashboard if logged in
  if (user) {
     return (
        <Switch>
           {/* Admin Routes */}
           <Route path="/admin">
              <ProtectedRoute component={AdminDashboard} allowedRoles={['super_admin']} />
           </Route>

           {/* Employer Routes */}
           <Route path="/employer">
              <ProtectedRoute component={EmployeesPage} allowedRoles={['employer']} />
           </Route>
           <Route path="/employer/locations">
              <ProtectedRoute component={LocationsPage} allowedRoles={['employer']} />
           </Route>
           <Route path="/employer/reports">
              <ProtectedRoute component={ReportsPage} allowedRoles={['employer']} />
           </Route>

           {/* Employee Routes */}
           <Route path="/employee">
              <ProtectedRoute component={EmployeeDashboard} allowedRoles={['employee']} />
           </Route>
           <Route path="/employee/history">
              <ProtectedRoute component={HistoryPage} allowedRoles={['employee']} />
           </Route>

           {/* Default redirect based on role */}
           <Route path="/">
             {user.role === 'super_admin' ? <Redirect to="/admin" /> :
              user.role === 'employer' ? <Redirect to="/employer" /> :
              <Redirect to="/employee" />}
           </Route>
           
           <Route component={NotFound} />
        </Switch>
     );
  }

  // Public Routes (Login)
  return (
    <Switch>
      <Route path="/" component={LoginPage} />
      <Route component={LoginPage} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
