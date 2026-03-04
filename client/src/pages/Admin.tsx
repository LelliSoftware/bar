import { useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Navbar } from "@/components/layout/Navbar";
import { Modal } from "@/components/ui/Modal";
import { useClients, useRechargeClient, useCreateClient, useDeleteClient } from "@/hooks/use-clients";
import { useProducts, useCreateProduct, useUpdateProduct, useDeleteProduct } from "@/hooks/use-products";
import { useTransactions } from "@/hooks/use-transactions";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@shared/routes";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatEuro, parseEuroInput, cn } from "@/lib/utils";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Users, Package, FileText, Plus, Trash2, BatteryCharging, UserPlus, Lock, Edit2, ImageIcon } from "lucide-react";

export default function Admin() {
  const [activeTab, setActiveTab] = useState<"clients" | "products" | "reports" | "settings">("clients");
  const { toast } = useToast();

  // State per Ricarica
  const [rechargeModalOpen, setRechargeModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<{id: number, name: string} | null>(null);
  const [rechargeAmount, setRechargeAmount] = useState("");

  // State per Nuovo Cliente
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [newClientUsername, setNewClientUsername] = useState("");
  const [newClientPin, setNewClientPin] = useState("");

  // State per Prodotto
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<{id: number, name: string, price: string, imageUrl: string} | null>(null);
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productImageUrl, setProductImageUrl] = useState("");

  // State per Cambio Password
  const [newAdminPassword, setNewAdminPassword] = useState("");

  const { data: clients } = useClients();
  const { data: products } = useProducts();
  const { data: transactions } = useTransactions();

  const recharge = useRechargeClient();
  const createClient = useCreateClient();
  const deleteClient = useDeleteClient();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const changePassword = useMutation({
    mutationFn: async (password: string) => {
      const res = await fetch(api.auth.changePassword.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Errore durante il cambio password");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Successo", description: "Password aggiornata correttamente" });
      setNewAdminPassword("");
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile aggiornare la password", variant: "destructive" });
    }
  });

  const handleRechargeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    const amountCents = parseEuroInput(rechargeAmount);
    if (amountCents <= 0) return;

    recharge.mutate({ id: selectedClient.id, amount: amountCents }, {
      onSuccess: () => {
        setRechargeModalOpen(false);
        setRechargeAmount("");
      }
    });
  };

  const handleClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientUsername || !newClientPin) return;

    createClient.mutate({ username: newClientUsername, pin: newClientPin }, {
      onSuccess: () => {
        setClientModalOpen(false);
        setNewClientUsername("");
        setNewClientPin("");
      }
    });
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const priceCents = parseEuroInput(productPrice);
    if (!productName || priceCents <= 0) return;

    if (editingProduct) {
      updateProduct.mutate({ 
        id: editingProduct.id, 
        name: productName, 
        price: priceCents,
        imageUrl: productImageUrl || null
      }, {
        onSuccess: () => {
          setProductModalOpen(false);
          setEditingProduct(null);
          setProductName("");
          setProductPrice("");
          setProductImageUrl("");
        }
      });
    } else {
      createProduct.mutate({ 
        name: productName, 
        price: priceCents,
        imageUrl: productImageUrl || null
      }, {
        onSuccess: () => {
          setProductModalOpen(false);
          setProductName("");
          setProductPrice("");
          setProductImageUrl("");
        }
      });
    }
  };

  const renderTabs = () => (
    <div className="flex space-x-2 bg-muted p-1.5 rounded-2xl mb-8 w-fit overflow-x-auto no-scrollbar max-w-full">
      <button 
        onClick={() => setActiveTab("clients")}
        className={cn("px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all whitespace-nowrap", activeTab === "clients" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
      >
        <Users className="w-4 h-4" /> Gestione Clienti
      </button>
      <button 
        onClick={() => setActiveTab("products")}
        className={cn("px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all whitespace-nowrap", activeTab === "products" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
      >
        <Package className="w-4 h-4" /> Listino Prodotti
      </button>
      <button 
        onClick={() => setActiveTab("reports")}
        className={cn("px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all whitespace-nowrap", activeTab === "reports" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
      >
        <FileText className="w-4 h-4" /> Report Transazioni
      </button>
      <button 
        onClick={() => setActiveTab("settings")}
        className={cn("px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all whitespace-nowrap", activeTab === "settings" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
      >
        <Lock className="w-4 h-4" /> Impostazioni
      </button>
    </div>
  );

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-6">Pannello di Controllo</h1>
            {renderTabs()}
          </div>

          <div className="bg-card rounded-[2rem] border border-border/50 shadow-xl overflow-hidden">
            {/* === TAB CLIENTS === */}
            {activeTab === "clients" && (
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-bold">Clienti Registrati</h3>
                  <button 
                    onClick={() => setClientModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-bold transition-all shadow-md hover:shadow-lg"
                  >
                    <UserPlus className="w-5 h-5" /> Aggiungi Cliente
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-border/50 text-muted-foreground text-sm font-medium uppercase tracking-wider">
                      <th className="pb-4 pl-4">ID</th>
                      <th className="pb-4">Nome Cliente</th>
                      <th className="pb-4">PIN</th>
                      <th className="pb-4 text-right">Saldo Attuale</th>
                      <th className="pb-4 text-right pr-4">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {clients?.filter(c => c.role === "client").map(client => (
                      <tr key={client.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-4 pl-4 text-muted-foreground font-mono">#{client.id}</td>
                        <td className="py-4 font-bold text-foreground">{client.username}</td>
                        <td className="py-4 font-mono bg-muted/50 px-2 rounded">{client.pin}</td>
                        <td className="py-4 text-right font-extrabold text-lg text-primary">{formatEuro(client.balance)}</td>
                        <td className="py-4 text-right pr-4">
                          <div className="flex justify-end items-center gap-2">
                            <button 
                              onClick={() => {
                                setSelectedClient({ id: client.id, name: client.username });
                                setRechargeModalOpen(true);
                              }}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl font-bold text-sm transition-colors"
                            >
                              <BatteryCharging className="w-4 h-4" /> Ricarica
                            </button>
                            <button 
                              onClick={() => {
                                if(confirm(`Sei sicuro di voler eliminare il cliente ${client.username}? Tutte le sue transazioni verranno rimosse.`)) {
                                  deleteClient.mutate(client.id);
                                }
                              }}
                              className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Elimina Cliente"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            )}

            {/* === TAB PRODUCTS === */}
            {activeTab === "products" && (
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-bold">Listino Attuale</h3>
                  <button 
                    onClick={() => setProductModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-bold transition-all shadow-md hover:shadow-lg"
                  >
                    <Plus className="w-5 h-5" /> Aggiungi Prodotto
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[500px]">
                    <thead>
                      <tr className="border-b border-border/50 text-muted-foreground text-sm font-medium uppercase tracking-wider">
                        <th className="pb-4 pl-4">Prodotto</th>
                        <th className="pb-4 text-right">Prezzo</th>
                        <th className="pb-4 text-right pr-4">Azioni</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {products?.map(product => (
                        <tr key={product.id} className="hover:bg-muted/30 transition-colors">
                          <td className="py-4 pl-4 font-bold text-foreground">
                            <div className="flex items-center gap-3">
                              {product.imageUrl ? (
                                <img src={product.imageUrl} alt={product.name} className="w-10 h-10 rounded-lg object-cover bg-muted" />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                                  <ImageIcon className="w-5 h-5" />
                                </div>
                              )}
                              <span>{product.name}</span>
                            </div>
                          </td>
                          <td className="py-4 text-right font-bold">{formatEuro(product.price)}</td>
                          <td className="py-4 text-right pr-4">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => {
                                  setEditingProduct({
                                    id: product.id,
                                    name: product.name,
                                    price: (product.price / 100).toFixed(2),
                                    imageUrl: product.imageUrl || ""
                                  });
                                  setProductName(product.name);
                                  setProductPrice((product.price / 100).toFixed(2));
                                  setProductImageUrl(product.imageUrl || "");
                                  setProductModalOpen(true);
                                }}
                                className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors inline-block"
                                title="Modifica"
                              >
                                <Edit2 className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={() => {
                                  if(confirm(`Eliminare ${product.name}?`)) deleteProduct.mutate(product.id)
                                }}
                                className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors inline-block"
                                title="Elimina"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* === TAB REPORTS === */}
            {activeTab === "reports" && (
              <div className="p-6 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-border/50 text-muted-foreground text-sm font-medium uppercase tracking-wider">
                      <th className="pb-4 pl-4">Data</th>
                      <th className="pb-4">Cliente</th>
                      <th className="pb-4">Prodotto / Tipo</th>
                      <th className="pb-4 text-right pr-4">Importo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {transactions?.map(tx => {
                      const isPurchase = tx.amount < 0;
                      return (
                        <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                          <td className="py-4 pl-4 text-sm text-muted-foreground">
                            {format(new Date(tx.createdAt), "dd MMM yyyy HH:mm", { locale: it })}
                          </td>
                          <td className="py-4 font-medium">{tx.user?.username || `ID: ${tx.userId}`}</td>
                          <td className="py-4">
                            <span className={cn("px-2 py-1 rounded-md text-xs font-bold", isPurchase ? "bg-accent/10 text-accent" : "bg-emerald-100 text-emerald-700")}>
                              {isPurchase ? (tx.product?.name || "Acquisto") : "Ricarica"}
                            </span>
                          </td>
                          <td className={cn("py-4 text-right pr-4 font-bold", isPurchase ? "text-foreground" : "text-emerald-500")}>
                            {isPurchase ? "" : "+"}{formatEuro(Math.abs(tx.amount))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* === TAB SETTINGS === */}
            {activeTab === "settings" && (
              <div className="p-6 max-w-md">
                <h3 className="text-lg font-bold mb-6">Cambia Password Admin</h3>
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newAdminPassword.length < 4) {
                      toast({ title: "Errore", description: "La password deve essere di almeno 4 caratteri", variant: "destructive" });
                      return;
                    }
                    changePassword.mutate(newAdminPassword);
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Nuova Password</label>
                    <input 
                      type="password" 
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary outline-none"
                      placeholder="Nuova password"
                    />
                  </div>
                  <button 
                    type="submit"
                    disabled={changePassword.isPending}
                    className="w-full py-3 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50"
                  >
                    {changePassword.isPending ? "Aggiornamento..." : "Aggiorna Password"}
                  </button>
                </form>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* MODALS */}
      <Modal isOpen={rechargeModalOpen} onClose={() => setRechargeModalOpen(false)} title={`Ricarica ${selectedClient?.name}`}>
        <form onSubmit={handleRechargeSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Importo da ricaricare (€)</label>
            <input 
              type="text" 
              inputMode="decimal"
              placeholder="es. 10.50"
              value={rechargeAmount}
              onChange={e => setRechargeAmount(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none font-bold text-lg"
              autoFocus
            />
          </div>
          <button 
            type="submit" 
            disabled={recharge.isPending}
            className="w-full py-4 rounded-xl font-bold bg-emerald-500 text-white hover:bg-emerald-600 hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 flex justify-center items-center gap-2"
          >
            <BatteryCharging className="w-5 h-5" />
            {recharge.isPending ? "Elaborazione..." : "Conferma Ricarica"}
          </button>
        </form>
      </Modal>

      <Modal isOpen={clientModalOpen} onClose={() => setClientModalOpen(false)} title="Nuovo Cliente">
        <form onSubmit={handleClientSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Nome Cliente</label>
            <input 
              type="text" 
              value={newClientUsername}
              onChange={e => setNewClientUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary outline-none"
              placeholder="es. Mario Rossi"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">PIN di Accesso (5 cifre)</label>
            <input 
              type="text" 
              maxLength={5}
              value={newClientPin}
              onChange={e => setNewClientPin(e.target.value.replace(/\D/g, ""))}
              className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary outline-none font-mono text-xl tracking-widest"
              placeholder="12345"
            />
          </div>
          <button 
            type="submit" 
            disabled={createClient.isPending}
            className="w-full py-4 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg transition-all active:scale-95 disabled:opacity-50"
          >
            {createClient.isPending ? "Salvataggio..." : "Salva Cliente"}
          </button>
        </form>
      </Modal>

      <Modal 
        isOpen={productModalOpen} 
        onClose={() => {
          setProductModalOpen(false);
          setEditingProduct(null);
          setProductName("");
          setProductPrice("");
          setProductImageUrl("");
        }} 
        title={editingProduct ? "Modifica Prodotto" : "Nuovo Prodotto"}
      >
        <form onSubmit={handleProductSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Nome Prodotto</label>
            <input 
              type="text" 
              value={productName}
              onChange={e => setProductName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary outline-none"
              placeholder="es. Cappuccino"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Prezzo (€)</label>
            <input 
              type="text" 
              inputMode="decimal"
              value={productPrice}
              onChange={e => setProductPrice(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary outline-none"
              placeholder="es. 1.50"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">URL Foto Prodotto (opzionale)</label>
            <input 
              type="text" 
              value={productImageUrl}
              onChange={e => setProductImageUrl(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary outline-none"
              placeholder="https://esempio.com/foto.jpg"
            />
          </div>
          <button 
            type="submit" 
            disabled={createProduct.isPending || updateProduct.isPending}
            className="w-full py-4 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg transition-all active:scale-95 disabled:opacity-50"
          >
            {createProduct.isPending || updateProduct.isPending ? "Salvataggio..." : "Salva Prodotto"}
          </button>
        </form>
      </Modal>

    </ProtectedRoute>
  );
}
