import { useState, useMemo } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Navbar } from "@/components/layout/Navbar";
import { PinPad } from "@/components/POS/PinPad";
import { useClientByPin, useClients } from "@/hooks/use-clients";
import { useProducts } from "@/hooks/use-products";
import { usePurchase, useClientTransactions } from "@/hooks/use-transactions";
import { useAuth } from "@/hooks/use-auth";
import { formatEuro, cn } from "@/lib/utils";
import { ShoppingBag, Minus, Plus, CheckCircle2, UserX, X, Keyboard, History, ImageIcon } from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { type User } from "@shared/schema";

export default function POS() {
  const { user } = useAuth();
  const [pin, setPin] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);

  // Otteniamo il cliente in base al PIN inserito
  const { data: clientByPin, isError: pinError, isLoading: pinLoading } = useClientByPin(pin);
  
  const clientInfo: User | undefined = clientByPin || (user?.role === 'client' ? user : undefined);
  
  const { data: products } = useProducts();
  const purchase = usePurchase();
  const { data: transactions } = useClientTransactions(clientInfo?.id);

  const handlePin = (enteredPin: string) => {
    setPin(enteredPin);
  };

  const reset = () => {
    setPin(null);
    setCart({});
    setPurchaseSuccess(false);
  };

  const addToCart = (productId: number) => {
    setCart(prev => ({ ...prev, [productId]: (prev[productId] || 0) + 1 }));
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => {
      const next = { ...prev };
      if (next[productId] > 1) {
        next[productId]--;
      } else {
        delete next[productId];
      }
      return next;
    });
  };

  const cartTotal = useMemo(() => {
    if (!products) return 0;
    return Object.entries(cart).reduce((acc, [id, qty]) => {
      const p = products.find(p => p.id === parseInt(id));
      return acc + (p?.price || 0) * qty;
    }, 0);
  }, [cart, products]);

  const canAfford = clientInfo && clientInfo.balance >= cartTotal;
  const isCartEmpty = Object.keys(cart).length === 0;

  const handleConfirm = () => {
    if (!clientInfo || isCartEmpty || !canAfford) return;
    
    // Flat array of productIds based on quantity
    const productIds: number[] = [];
    Object.entries(cart).forEach(([id, qty]) => {
      for(let i=0; i<qty; i++) productIds.push(parseInt(id));
    });

    purchase.mutate({ clientId: clientInfo.id, productIds }, {
      onSuccess: () => {
        setPurchaseSuccess(true);
        setTimeout(reset, 3000);
      }
    });
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
          
          {/* STATE 1: Success Screen */}
          {purchaseSuccess ? (
            <div className="h-[70vh] flex flex-col items-center justify-center bg-emerald-500 rounded-[3rem] text-white shadow-2xl animate-in zoom-in-95 duration-300">
              <CheckCircle2 className="w-40 h-40 mb-8" />
              <h1 className="text-5xl font-bold mb-4">Pagamento Riuscito!</h1>
              <p className="text-emerald-100 text-xl font-medium mb-12">Il saldo è stato aggiornato.</p>
              <button onClick={reset} className="px-8 py-4 bg-white text-emerald-600 rounded-full font-bold text-lg hover:scale-105 transition-transform shadow-lg">
                Nuovo Cliente
              </button>
            </div>
          ) : 
          
          /* STATE 2: Identify Client */
          (!clientInfo || pinLoading) ? (
            <div className="max-w-md mx-auto mt-12 bg-card p-8 rounded-[2.5rem] shadow-xl border border-border/50">
              <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold text-foreground">Identificazione Cliente</h2>
                <p className="text-muted-foreground mt-2">Inserisci il tuo PIN per continuare</p>
              </div>

              <PinPad onComplete={handlePin} isPending={pinLoading} />

              {pinError && (
                <div className="mt-6 p-4 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center gap-2 animate-in shake">
                  <UserX className="w-5 h-5" />
                  <span className="font-semibold">Cliente non trovato</span>
                </div>
              )}
            </div>
          ) : 
          
          /* STATE 3: Checkout */
          (
            <div className="flex flex-col gap-8 h-full">
              
              {/* Client Summary Bar (NOW AT THE TOP) */}
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-[2rem] p-6 text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex flex-col items-center md:items-start">
                  <p className="text-slate-400 font-medium text-sm mb-1 uppercase tracking-wider">Cliente Selezionato</p>
                  <h3 className="text-3xl font-extrabold text-white">{clientInfo.username}</h3>
                </div>
                <div className="bg-white/10 rounded-2xl px-8 py-4 flex flex-col items-center backdrop-blur-sm border border-white/10">
                  <span className="font-medium text-slate-300 text-sm uppercase tracking-wider">Saldo Disponibile</span>
                  <span className="font-black text-4xl">{formatEuro(clientInfo.balance)}</span>
                </div>
                <button onClick={reset} className="text-slate-300 hover:text-rose-400 transition-colors flex items-center gap-2 font-bold bg-white/5 hover:bg-white/10 px-6 py-3 rounded-2xl border border-white/5">
                  <X className="w-5 h-5" /> Esci / Cambia
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">
                
                {/* Products Grid */}
                <div className="lg:col-span-8 bg-card rounded-[2.5rem] p-8 shadow-xl border border-border/50 h-full flex flex-col">
                  <div className="flex justify-between items-center mb-8">
                    <h2 className="text-3xl font-bold text-foreground">Listino</h2>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {products?.map(p => (
                      <button
                        key={p.id}
                        onClick={() => addToCart(p.id)}
                        className="bg-background border-2 border-border/50 hover:border-primary p-4 rounded-3xl text-left transition-all hover:shadow-lg hover:-translate-y-1 group active:scale-95 flex flex-col gap-3"
                      >
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-32 object-cover rounded-2xl bg-muted" />
                        ) : (
                          <div className="w-full h-32 bg-muted rounded-2xl flex items-center justify-center text-muted-foreground">
                            <ImageIcon className="w-8 h-8" />
                          </div>
                        )}
                        <div>
                          <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-1">{p.name}</h3>
                          <p className="text-muted-foreground font-medium">{formatEuro(p.price)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cart Box */}
                <div className="lg:col-span-4 bg-card rounded-[2.5rem] p-6 shadow-xl border border-border/50 flex flex-col">
                  <div className="flex items-center gap-3 mb-6 pb-6 border-b border-border/50">
                    <ShoppingBag className="w-6 h-6 text-primary" />
                    <h3 className="text-xl font-bold">Scontrino</h3>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-2 space-y-4 no-scrollbar">
                    {isCartEmpty ? (
                      <p className="text-center text-muted-foreground py-8">Nessun prodotto selezionato</p>
                    ) : (
                      Object.entries(cart).map(([id, qty]) => {
                        const p = products?.find(p => p.id === parseInt(id));
                        if (!p) return null;
                        return (
                          <div key={id} className="flex justify-between items-center group">
                            <div>
                              <p className="font-bold text-foreground">{p.name}</p>
                              <p className="text-sm text-muted-foreground">{formatEuro(p.price)} cad.</p>
                            </div>
                            <div className="flex items-center gap-3 bg-muted rounded-full p-1 border border-border/50">
                              <button onClick={() => removeFromCart(p.id)} className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm text-rose-500 hover:bg-rose-50">
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="font-bold w-4 text-center">{qty}</span>
                              <button onClick={() => addToCart(p.id)} className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm text-primary hover:bg-primary/10">
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="pt-6 mt-6 border-t border-border/50">
                    <div className="flex justify-between items-center mb-6">
                      <span className="text-lg font-medium text-muted-foreground">Totale</span>
                      <span className="text-3xl font-extrabold text-foreground">{formatEuro(cartTotal)}</span>
                    </div>

                    {!canAfford && !isCartEmpty && (
                      <p className="text-rose-500 text-center font-semibold mb-4 text-sm bg-rose-50 p-3 rounded-xl">
                        Saldo insufficiente!
                      </p>
                    )}
                    
                    <button
                      onClick={handleConfirm}
                      disabled={isCartEmpty || !canAfford || purchase.isPending}
                      className="w-full py-4 rounded-2xl font-bold text-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed bg-primary text-primary-foreground hover:shadow-xl hover:shadow-primary/20 hover:-translate-y-1 active:translate-y-0"
                    >
                      {purchase.isPending ? "Elaborazione..." : "Conferma Acquisto"}
                    </button>
                  </div>
                </div>

              </div>

              {/* Transaction History */}
              <div className="bg-card rounded-[2.5rem] p-8 shadow-xl border border-border/50 mt-auto">
                <div className="flex items-center gap-3 mb-6">
                  <History className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-bold">Ultime Transazioni</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border/50 text-muted-foreground text-sm font-medium uppercase tracking-wider">
                        <th className="pb-4">Data</th>
                        <th className="pb-4">Tipo</th>
                        <th className="pb-4 text-right">Importo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {transactions && transactions.length > 0 ? (
                        transactions.map(tx => {
                          const isPurchase = tx.amount < 0;
                          return (
                            <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                              <td className="py-4 text-sm text-muted-foreground">
                                {format(new Date(tx.createdAt), "dd MMM HH:mm", { locale: it })}
                              </td>
                              <td className="py-4">
                                <span className={cn("px-2 py-1 rounded-md text-xs font-bold", isPurchase ? "bg-accent/10 text-accent" : "bg-emerald-100 text-emerald-700")}>
                                  {isPurchase ? (tx.product?.name || "Acquisto") : "Ricarica"}
                                </span>
                              </td>
                              <td className={cn("py-4 text-right font-bold", isPurchase ? "text-foreground" : "text-emerald-500")}>
                                {isPurchase ? "-" : "+"}{formatEuro(Math.abs(tx.amount))}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={3} className="py-8 text-center text-muted-foreground italic">
                            Nessuna transazione recente
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
