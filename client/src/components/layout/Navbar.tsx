import { LogOut, Settings, MonitorPlay } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  return (
    <nav className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-xl border-b border-border/50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-8">
            <span className="text-2xl font-bold text-gradient">PrepaidBar</span>
            
            <div className="hidden md:flex gap-1">
              {user.role === "admin" && (
                <Link 
                  href="/admin" 
                  className={cn(
                    "px-4 py-2 rounded-xl font-medium transition-all duration-200 flex items-center gap-2",
                    location === "/admin" 
                      ? "bg-primary/10 text-primary" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Settings className="w-4 h-4" />
                  Pannello Admin
                </Link>
              )}
              
              <Link 
                href="/pos" 
                className={cn(
                  "px-4 py-2 rounded-xl font-medium transition-all duration-200 flex items-center gap-2",
                  location === "/pos" 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <MonitorPlay className="w-4 h-4" />
                POS Cassa
              </Link>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-sm text-right">
              <p className="font-semibold text-foreground">{user.username}</p>
              <p className="text-muted-foreground text-xs capitalize">{user.role}</p>
            </div>
            <button
              onClick={() => logout.mutate()}
              className="p-2.5 rounded-xl bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-600 transition-colors"
              title="Esci"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
