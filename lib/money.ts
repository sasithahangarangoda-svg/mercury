export function formatRs(amount: number | string) {
    const n = typeof amount === "string" ? Number(amount) : amount;
    return `Rs ${n.toLocaleString("en-LK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }