
export async function getLoyaltySummary(supabase, userId) {
  const { data, error } = await supabase
    .from("loyalty_transactions")
    .select("id, transaction_type, points, description, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Loyalty summary error:", error.message);

    return {
      balance: 0,
      earned: 0,
      redeemed: 0,
      transactions: [],
    };
  }

  const transactions = data || [];

  const earned = transactions
    .filter((item) => item.transaction_type === "earned")
    .reduce((total, item) => total + item.points, 0);

  const redeemed = transactions
    .filter((item) => item.transaction_type === "redeemed")
    .reduce((total, item) => total + Math.abs(item.points), 0);

  const balance = transactions.reduce(
    (total, item) => total + item.points,
    0
  );

  return {
    balance,
    earned,
    redeemed,
    transactions: transactions.slice(0, 5),
  };
}
