import { Link, useLocation } from "wouter";
import { useGetMe } from "@workspace/api-client-react";
import { useClerk } from "@clerk/react";
import { 
  LayoutDashboard, 
  ShieldCheck, 
  LineChart, 
  History, 
  User, 
  ShieldAlert,
  LogOut,
  ScanLine
} from "lucide-react";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const [location] = useLocation();
  const { data: me } = useGetMe();
  const { signOut } = useClerk();

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Analyze Job", href: "/analyze", icon: ShieldCheck },
    { name: "Image & URL", href: "/scan", icon: ScanLine },
    { name: "Insights", href: "/insights", icon: LineChart },
    { name: "History", href: "/history", icon: History },
    { name: "Profile", href: "/profile", icon: User },
  ];

  if (me?.role === "admin") {
    navItems.push({ name: "Admin", href: "/admin", icon: ShieldAlert });
  }

  return (
    <div className="w-64 flex-shrink-0 border-r border-border bg-card/30 backdrop-blur-sm h-screen flex flex-col sticky top-0">
      <div className="p-6 flex items-center gap-3 border-b border-border/50">
        <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/50 flex items-center justify-center text-primary">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <span className="font-bold text-lg tracking-tight">JobGuard AI</span>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-2 overflow-y-auto">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
              location === item.href 
                ? "bg-primary/10 text-primary" 
                : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
            )}
          >
            <item.icon className={cn("w-4 h-4", location === item.href ? "text-primary" : "text-muted-foreground")} />
            {item.name}
          </Link>
        ))}
      </div>

      <div className="p-4 border-t border-border/50 mt-auto">
        <button
          onClick={() => signOut({ redirectUrl: "/" })}
          className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-200"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
