import React, { useState, useMemo } from 'react';
import type { Customer, Sale, CustomerPayment, Discount, Expense } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import CustomerList from './components/CustomerList';
import CustomerDetails from './components/CustomerDetails';
import ExpensesModal from './components/ExpensesModal';
import { LogoIcon, CreditCardIcon } from './components/icons';

const App: React.FC = () => {
  const [customers, setCustomers] = useLocalStorage<Customer[]>('customers', []);
  const [sales, setSales] = useLocalStorage<Sale[]>('sales', []);
  const [payments, setPayments] = useLocalStorage<CustomerPayment[]>('payments', []);
  const [discounts, setDiscounts] = useLocalStorage<Discount[]>('discounts', []);
  const [expenses, setExpenses] = useLocalStorage<Expense[]>('expenses', []);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isExpensesModalOpen, setIsExpensesModalOpen] = useState(false);

  const handleAddCustomer = (name: string, contact?: string) => {
    const newCustomer: Customer = { id: `cust_${Date.now()}`, name, contact, status: 'active' };
    setCustomers([...customers, newCustomer]);
  };

  const handleUpdateCustomer = (updatedCustomer: Customer) => {
    setCustomers(customers.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
  };

  const handleAddSale = (customerId: string, quantityInGrams: number, pricePerGramInUSD: number) => {
    if (!customerId) return;
    const totalAmountInUSD = quantityInGrams * pricePerGramInUSD;
    const totalAmountInAZN = totalAmountInUSD * 1.7; // Conversion rate

    const newSale: Sale = {
      id: `sale_${Date.now()}`,
      customerId,
      quantityInGrams,
      pricePerGramInUSD,
      totalAmountInUSD,
      totalAmount: totalAmountInAZN,
      date: new Date().toISOString(),
    };
    setSales([...sales, newSale]);
  };
  
  const handleUpdateSale = (updatedSale: Sale) => {
    setSales(sales.map(s => s.id === updatedSale.id ? updatedSale : s));
  };

  const handleDeleteSale = (saleId: string) => {
    setSales(sales.filter(s => s.id !== saleId));
  };

  const handleAddPayment = (customerId: string, amount: number, reason?: string) => {
    if (!customerId || isNaN(amount) || amount <= 0) return;
    const newPayment: CustomerPayment = {
        id: `pay_${Date.now()}`,
        customerId,
        amount,
        reason,
        date: new Date().toISOString(),
    };
    setPayments([...payments, newPayment]);
  };

  const handleUpdatePayment = (updatedPayment: CustomerPayment) => {
    setPayments(payments.map(p => p.id === updatedPayment.id ? updatedPayment : p));
  };

  const handleDeletePayment = (paymentId: string) => {
    setPayments(payments.filter(p => p.id !== paymentId));
  };

  const handleAddDiscount = (customerId: string, amount: number, reason?: string) => {
    if (!customerId || isNaN(amount) || amount <= 0) return;
    const newDiscount: Discount = {
      id: `disc_${Date.now()}`,
      customerId,
      amount,
      reason,
      date: new Date().toISOString(),
    };
    setDiscounts([...discounts, newDiscount]);
  };

  const handleUpdateDiscount = (updatedDiscount: Discount) => {
    setDiscounts(discounts.map(d => d.id === updatedDiscount.id ? updatedDiscount : d));
  };

  const handleDeleteDiscount = (discountId: string) => {
    setDiscounts(discounts.filter(d => d.id !== discountId));
  };

  const handleAddExpense = (newExpenseData: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {
      id: `exp_${Date.now()}`,
      ...newExpenseData,
    };
    setExpenses([...expenses, newExpense]);
  };

  const handleUpdateExpense = (updatedExpense: Expense) => {
    setExpenses(expenses.map(e => e.id === updatedExpense.id ? updatedExpense : e));
  };

  const handleDeleteExpense = (expenseId: string) => {
    setExpenses(expenses.filter(e => e.id !== expenseId));
  };


  const sortedCustomers = useMemo(() =>
    [...customers].sort((a, b) => a.name.localeCompare(b.name, 'az')),
    [customers]
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId),
    [customers, selectedCustomerId]
  );

  const customerMonthlyNet = useMemo(() => {
    const debts: { [key: string]: number } = {};
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const filterByMonth = (item: { date: string }) => {
      const itemDate = new Date(item.date);
      return itemDate.getFullYear() === year && itemDate.getMonth() === month;
    };

    customers.forEach(customer => {
        const totalSales = sales
            .filter(s => s.customerId === customer.id && filterByMonth(s))
            .reduce((sum, sale) => sum + sale.totalAmount, 0);
        const totalPaid = payments
            .filter(p => p.customerId === customer.id && filterByMonth(p))
            .reduce((sum, payment) => sum + payment.amount, 0);
        const totalDiscounts = discounts
            .filter(d => d.customerId === customer.id && filterByMonth(d))
            .reduce((sum, discount) => sum + discount.amount, 0);
        debts[customer.id] = totalSales - totalPaid - totalDiscounts;
    });
    return debts;
  }, [customers, sales, payments, discounts, currentMonth]);

  const totalAllMonthlyNetDebts = useMemo(() => {
    return Object.values(customerMonthlyNet).reduce((sum: number, debt: number) => {
        if (debt > 0) {
            return sum + debt;
        }
        return sum;
    }, 0);
  }, [customerMonthlyNet]);

  const totalMonthlyWeight = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    return sales
      .filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate.getFullYear() === year && saleDate.getMonth() === month;
      })
      .reduce((sum, sale) => sum + sale.quantityInGrams, 0);
  }, [sales, currentMonth]);

  const monthlyTransactions = useMemo(() => {
    if (!selectedCustomerId) return { sales: [], payments: [], discounts: [] };
    
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const filterByMonth = (item: { date: string }) => {
      const itemDate = new Date(item.date);
      return itemDate.getFullYear() === year && itemDate.getMonth() === month;
    };

    const customerSales = sales
      .filter(s => s.customerId === selectedCustomerId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    const customerPayments = payments
      .filter(p => p.customerId === selectedCustomerId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    const customerDiscounts = discounts
      .filter(d => d.customerId === selectedCustomerId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return {
      sales: customerSales.filter(filterByMonth),
      payments: customerPayments.filter(filterByMonth),
      discounts: customerDiscounts.filter(filterByMonth),
    };
  }, [sales, payments, discounts, selectedCustomerId, currentMonth]);
  
  const monthlySalesRanking = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const salesInMonth = sales.filter(sale => {
      const saleDate = new Date(sale.date);
      return saleDate.getFullYear() === year && saleDate.getMonth() === month;
    });

    const customerMonthlyTotals = customers.map(customer => {
      const total = salesInMonth
        .filter(sale => sale.customerId === customer.id)
        .reduce((sum, sale) => sum + sale.totalAmount, 0);
      return { customerId: customer.id, total };
    });
    
    return customerMonthlyTotals
      .filter(c => c.total > 0)
      .sort((a, b) => b.total - a.total);

  }, [customers, sales, currentMonth]);
  
  const totalAllCustomersMonthlySales = useMemo(() => {
    return monthlySalesRanking.reduce((sum, item) => sum + item.total, 0);
  }, [monthlySalesRanking]);
  
  const customerRank = selectedCustomerId ? monthlySalesRanking.findIndex(c => c.customerId === selectedCustomerId) + 1 : 0;

  return (
    <div className="min-h-screen font-sans text-slate-800 dark:text-slate-200">
      <header className="bg-white dark:bg-slate-800 shadow-md p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LogoIcon className="h-8 w-8 text-indigo-500" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Müştəri İdarəetmə Paneli</h1>
        </div>
        <button
          onClick={() => setIsExpensesModalOpen(true)}
          className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 py-2 px-4 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors shadow-sm"
        >
          <CreditCardIcon className="w-5 h-5" />
          <span>Xərclər</span>
        </button>
      </header>
      
      <main className="flex flex-col md:flex-row h-[calc(100vh-68px)]">
        <div className="w-full md:w-1/3 lg:w-1/4 border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-y-auto">
          <CustomerList
            customers={sortedCustomers}
            onAddCustomer={handleAddCustomer}
            onUpdateCustomer={handleUpdateCustomer}
            selectedCustomerId={selectedCustomerId}
            onSelectCustomer={setSelectedCustomerId}
            customerDebts={customerMonthlyNet}
            totalAllDebts={totalAllMonthlyNetDebts}
            totalMonthlyWeight={totalMonthlyWeight}
            currentMonth={currentMonth}
          />
        </div>
        
        <div className="w-full md:w-2/3 lg:w-3/4 overflow-y-auto p-4 sm:p-6 md:p-8">
          <CustomerDetails
            key={selectedCustomerId || 'no-customer-selected'}
            customer={selectedCustomer}
            sales={monthlyTransactions.sales}
            payments={monthlyTransactions.payments}
            discounts={monthlyTransactions.discounts}
            customerMonthlyNet={selectedCustomerId ? customerMonthlyNet[selectedCustomerId] : 0}
            onAddSale={handleAddSale}
            onAddPayment={handleAddPayment}
            onAddDiscount={handleAddDiscount}
            onUpdateSale={handleUpdateSale}
            onDeleteSale={handleDeleteSale}
            onUpdatePayment={handleUpdatePayment}
            onDeletePayment={handleDeletePayment}
            onUpdateDiscount={handleUpdateDiscount}
            onDeleteDiscount={handleDeleteDiscount}
            currentMonth={currentMonth}
            onSetCurrentMonth={setCurrentMonth}
            customerRank={customerRank}
            totalAllCustomersMonthlySales={totalAllCustomersMonthlySales}
          />
        </div>
      </main>

      <ExpensesModal
        isOpen={isExpensesModalOpen}
        onClose={() => setIsExpensesModalOpen(false)}
        expenses={expenses}
        onAddExpense={handleAddExpense}
        onUpdateExpense={handleUpdateExpense}
        onDeleteExpense={handleDeleteExpense}
      />
    </div>
  );
};

export default App;