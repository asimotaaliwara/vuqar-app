

export interface Expense {
  id: string;
  amount: number;
  category: 'Taksi' | 'Komunal' | 'Maaş' | 'Digər';
  subCategory?: string;
  description?: string;
  date: string;
}

export interface CustomerPayment {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  reason?: string;
}

export interface Discount {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  reason?: string;
}

export interface Sale {
  id: string;
  customerId: string;
  quantityInGrams: number;
  pricePerGramInUSD: number;
  totalAmountInUSD: number;
  totalAmount: number; // in AZN
  date: string;
}

export interface Customer {
  id:string;
  name: string;
  contact?: string;
  status: 'active' | 'inactive';
}