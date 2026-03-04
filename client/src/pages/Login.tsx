import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PinPad } from "@/components/POS/PinPad";
import { Store, UserCircle, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

export default function Login() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  
  const { clientLogin, adminLogin, user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && user) {
      setLocation(user.role === "admin" ? "/admin" : "/dashboard");
    }
  }, [user, isLoading, setLocation]);

  const handleClientLogin = (pin: string) => {
    setError("");
    clientLogin.mutate({ pin }, {
      onError: (err) => setError(err.message)
    });
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    adminLogin.mutate({ username, password }, {
      onError: (err) => setError(err.message)
    });
  };

  if (isLoading || user) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="mb-8 text-center">
        <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto mb-4">
          <Store className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-4xl font-extrabold text-foreground tracking-tight">PrepaidBar</h1>
        <p className="text-muted-foreground mt-2 text-lg">Il tuo bar, senza contanti.</p>
      </div>

      <div className="w-full max-w-md bg-card rounded-[2rem] p-8 shadow-2xl shadow-black/5 border border-border/50">
        <div className="flex p-1 bg-muted rounded-2xl mb-8">
          <button
            onClick={() => setIsAdmin(false)}
            className={cn(
              "flex-1 py-3 rounded-xl font-semibold text-sm transition-all duration-300 flex justify-center items-center gap-2",
              !isAdmin ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserCircle className="w-4 h-4" /> Cliente
          </button>
          <button
            onClick={() => setIsAdmin(true)}
            className={cn(
              "flex-1 py-3 rounded-xl font-semibold text-sm transition-all duration-300 flex justify-center items-center gap-2",
              isAdmin ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <ShieldAlert className="w-4 h-4" /> Staff
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-xl text-sm font-medium text-center border border-rose-100 animate-in shake">
            {error}
          </div>
        )}

        {!isAdmin ? (
          <div>
            <h2 className="text-center font-semibold text-foreground mb-6">Inserisci il tuo PIN</h2>
            <PinPad onComplete={handleClientLogin} isPending={clientLogin.isPending} />
          </div>
        ) : (
          <form onSubmit={handleAdminLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                placeholder="admin"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                placeholder="••••"
              />
            </div>
            <button
              type="submit"
              disabled={adminLogin.isPending}
              className="w-full py-4 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-0.5 transition-all active:translate-y-0 disabled:opacity-50"
            >
              {adminLogin.isPending ? "Accesso..." : "Accedi al Pannello"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
