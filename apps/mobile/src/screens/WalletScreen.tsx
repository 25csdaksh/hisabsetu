import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { formatPaise, mobileApiRequest } from "../lib/api";

interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number;
  paymentMethod: string;
  description?: string | null;
  source?: string | null;
  occurredAt: string;
}

interface WalletSummary {
  currentBalance: number;
  totalIncome: number;
  totalExpenses: number;
  recentTransactions: Transaction[];
}

export function WalletScreen() {
  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [amountInput, setAmountInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await mobileApiRequest<WalletSummary>("/wallet/summary");
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load wallet");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  async function handleQuickExpense() {
    const paise = Math.round(Number(amountInput) * 100);
    if (!Number.isFinite(paise) || paise <= 0) {
      setError("Enter a valid positive amount");
      return;
    }
    try {
      await mobileApiRequest("/wallet/expenses", {
        method: "POST",
        body: JSON.stringify({
          amount: paise,
          description: descriptionInput || "Daily expense",
          paymentMethod: "UPI",
        }),
      });
      setAmountInput("");
      setDescriptionInput("");
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record expense");
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>HisabSetu Wallet</Text>
      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Current Balance</Text>
        <Text style={styles.balanceValue}>
          {summary ? formatPaise(summary.currentBalance) : "—"}
        </Text>
      </View>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Amount (₹)"
          keyboardType="numeric"
          value={amountInput}
          onChangeText={setAmountInput}
        />
        <TextInput
          style={styles.input}
          placeholder="Description"
          value={descriptionInput}
          onChangeText={setDescriptionInput}
        />
        <Pressable style={styles.button} onPress={() => void handleQuickExpense()}>
          <Text style={styles.buttonText}>Add Expense</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color="#059669" />
      ) : (
        <FlatList
          data={summary?.recentTransactions ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.txRow}>
              <Text style={styles.txTitle}>{item.description || item.source || "Transaction"}</Text>
              <Text style={item.type === "INCOME" ? styles.income : styles.expense}>
                {item.type === "INCOME" ? "+" : "-"}
                {formatPaise(item.amount)}
              </Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC", padding: 20, paddingTop: 56 },
  header: { fontSize: 22, fontWeight: "700", color: "#064E3B", marginBottom: 16 },
  error: { color: "#DC2626", marginBottom: 12, fontSize: 13 },
  balanceCard: { backgroundColor: "#064E3B", borderRadius: 16, padding: 20, marginBottom: 16 },
  balanceLabel: { color: "#A7F3D0", fontSize: 12, fontWeight: "600" },
  balanceValue: { color: "#FFFFFF", fontSize: 28, fontWeight: "700", marginTop: 4 },
  form: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 14, marginBottom: 16, gap: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  button: {
    backgroundColor: "#059669",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "600", fontSize: 14 },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  txTitle: { fontSize: 14, color: "#0F172A", fontWeight: "500" },
  income: { fontSize: 14, color: "#059669", fontWeight: "600" },
  expense: { fontSize: 14, color: "#E11D48", fontWeight: "600" },
});
