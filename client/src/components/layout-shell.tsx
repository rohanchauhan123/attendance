import { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
import { 
  LogOut, 
  MapPin, 
  Users, 
  LayoutDashboard, 
  History,
  Building2,
  Menu,
  FileBarChart
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface LayoutShellProps {
  children: ReactNode;
  title: string;
}

export function LayoutShell({ children, title }: LayoutShellProps) {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  const NavItem = ({ href, icon: Icon, label }: { href: string; icon: any; label: string }) => {
    const isActive = location === href;
    return (
      <Link href={href} className={`
        flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
        ${isActive 
          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }
      `}>
        <Icon className="w-4 h-4" />
        {label}
      </Link>
    );
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white font-bold">
            G
          </div>
          <h1 className="text-xl font-bold font-display tracking-tight text-foreground">
            GeoAttend
          </h1>
        </div>

        <nav className="flex flex-col gap-1.5">
          {user.role === "super_admin" && (
            <>
              <div className="px-3 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Admin</div>
              <NavItem href="/admin" icon={LayoutDashboard} label="Dashboard" />
            </>
          )}

          {user.role === "employer" && (
            <>
              <div className="px-3 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Company</div>
              <NavItem href="/employer" icon={Users} label="Employees" />
              <NavItem href="/employer/locations" icon={MapPin} label="Locations" />
              <NavItem href="/employer/reports" icon={FileBarChart} label="Attendance Reports" />
            </>
          )}

          {user.role === "employee" && (
            <>
              <div className="px-3 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">My Work</div>
              <NavItem href="/employee" icon={LayoutDashboard} label="Punch Clock" />
              <NavItem href="/employee/history" icon={History} label="History" />
            </>
          )}
        </nav>
      </div>

      <div className="mt-auto p-6">
        <Separator className="mb-4" />
        <div className="flex items-center gap-3 px-3 mb-4">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground font-medium text-sm">
            {user.name.charAt(0)}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate capitalize">{user.role.replace("_", " ")}</p>
          </div>
        </div>
        <Button 
          variant="outline" 
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
          onClick={() => logoutMutation.mutate()}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/20 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-card border-r fixed inset-y-0 z-20">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="shadow-sm">
              <Menu className="w-4 h-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 min-h-screen">
        <div className="max-w-7xl mx-auto p-4 md:p-8 pt-20 lg:pt-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold font-display text-foreground">{title}</h2>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
