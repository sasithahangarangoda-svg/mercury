export type UploadRowDto = {
    id: string;
    rawCustomerText: string;
    isValid: boolean;
    isMatched: boolean;
  };
  
  export type SettlementCandidateDto = {
    id: string;
    invoice: {
      invoiceNumber: string;
      amount: string | number;
      customer: { name: string };
    };
  };
  
  export type UploadBatchDto = {
    id: string;
    status: string;
    fileName: string;
    totalRows?: number;
    matchedRows?: number;
    unmatchedRows: number;
    rawRows: UploadRowDto[];
    settlementCandidates: SettlementCandidateDto[];
  };
  
  export type ContactDraft = {
    label: string;
    phoneNumber: string;
    optedIn: boolean;
    isPrimary: boolean;
  };
  
  export type CustomerListItem = {
    id: string;
    code: string;
    name: string;
    isActive: boolean;
    contacts: Array<{
      id?: string;
      phoneNumber: string;
      label?: string | null;
      optedIn?: boolean;
      isPrimary?: boolean;
    }>;
    _count?: { invoices: number };
  };
  
  export type CustomerDetailDto = {
    id: string;
    code?: string;
    name: string;
    email?: string | null;
    isActive?: boolean;
    contacts: Array<{
      id: string;
      label?: string | null;
      phoneNumber: string;
      optedIn: boolean;
      isActive: boolean;
    }>;
    invoices: Array<{
      id: string;
      invoiceNumber: string;
      amount: string | number;
      status: string;
      includeInReminder: boolean;
      invoiceDate?: string | Date;
      remarks?: string | null;
    }>;
    reminderLogs?: Array<{
      id: string;
      status: string;
      isManual: boolean;
      totalAmount: string | number;
      messageBody: string;
      failureReason?: string | null;
      sentAt?: string | Date | null;
      createdAt: string | Date;
      customerContact?: {
        phoneNumber: string;
        label?: string | null;
      } | null;
    }>;
  };
  
  export type InvoiceListItem = {
    id: string;
    invoiceNumber: string;
    amount: string | number;
    status: "OPEN" | "SETTLED";
    includeInReminder: boolean;
    customer: { id?: string; name: string; code?: string };
  };