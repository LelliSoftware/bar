import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type TransactionResponse } from "@shared/schema";

export function useTransactions() {
  return useQuery<TransactionResponse[]>({
    queryKey: [api.transactions.list.path],
    queryFn: async () => {
      const res = await fetch(api.transactions.list.path, { credentials: "include" });
      if (res.status === 401) return [];
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return res.json();
    },
  });
}

export function useClientTransactions(clientId: number | undefined) {
  return useQuery<TransactionResponse[]>({
    queryKey: [api.transactions.clientTransactions.path, clientId],
    queryFn: async () => {
      if (!clientId) return [];
      const url = buildUrl(api.transactions.clientTransactions.path, { id: clientId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch client transactions");
      return res.json();
    },
    enabled: !!clientId,
  });
}

export function usePurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { clientId: number; productIds: number[] }) => {
      const res = await fetch(api.transactions.purchase.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Acquisto fallito");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.transactions.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.transactions.clientTransactions.path, variables.clientId] });
      queryClient.invalidateQueries({ queryKey: [api.clients.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.auth.me.path] });
    },
  });
}
