export function normalizeCustomerText(s: string) {
    return s.trim().toLowerCase().replace(/\s+/g, " ");
  }