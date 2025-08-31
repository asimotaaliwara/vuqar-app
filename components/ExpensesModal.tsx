import React, { useState, useMemo, useEffect } from 'react';
import type { Expense } from '../types';
import Modal from './Modal';
import { AddIcon, CloseIcon, ChevronLeftIcon, ChevronRightIcon, PencilIcon, TrashIcon, CreditCardIcon } from './icons';

interface ExpensesModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
  onAddExpense: (expense: Omit<Expense, 'id' | 'date'> & { date: string }) => void;
  onUpdateExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

type CategoryTotal = {
    _total: number;
    [subCategory: string]: number;
}

const monthNames = [ "Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun", "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr" ];
const categories: Expense['category'][] = ['Taksi', 'Komunal', 'Maaş', 'Digər'];

const formatCurrencyAZN = (amount: number) => {
    return new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN' }).format(amount);
};

const ExpensesModal: React.FC<ExpensesModalProps> = ({ isOpen, onClose, expenses, onAddExpense, onUpdateExpense, onDeleteExpense }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Expense['category']>('Digər');
  const [subCategory, setSubCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'all' | Expense['category']>('all');

  useEffect(() => {
    if (editingExpense) {
      setAmount(editingExpense.amount.toString());
      setCategory(editingExpense.category);
      setSubCategory(editingExpense.subCategory || '');
      setDescription(editingExpense.description || '');
      setDate(new Date(editingExpense.date).toISOString().split('T')[0]);
    } else {
      resetForm();
    }
  }, [editingExpense]);
  
  const resetForm = () => {
    setAmount('');
    setCategory('Digər');
    setSubCategory('');
    setDescription('');
    setDate(new Date().toISOString().split('T')[0]);
    setEditingExpense(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    const expenseData = {
      amount: parsedAmount,
      category,
      subCategory: category === 'Maaş' ? subCategory.trim() : undefined,
      description: description.trim(),
      date: new Date(date).toISOString(),
    };

    if (editingExpense) {
      onUpdateExpense({ ...editingExpense, ...expenseData });
    } else {
      onAddExpense(expenseData);
    }
    resetForm();
  };
  
  const handleDelete = () => {
    if (itemToDelete) {
      onDeleteExpense(itemToDelete);
      setItemToDelete(null);
    }
  };

  const changeMonth = (delta: number) => {
    const newDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1);
    setCurrentMonth(newDate);
  };

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate.getFullYear() === currentMonth.getFullYear() && expenseDate.getMonth() === currentMonth.getMonth();
      })
      .filter(expense => selectedCategoryFilter === 'all' || expense.category === selectedCategoryFilter)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, currentMonth, selectedCategoryFilter]);

  const monthlyExpenses = useMemo(() => {
     return expenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate.getFullYear() === currentMonth.getFullYear() && expenseDate.getMonth() === currentMonth.getMonth();
      });
  }, [expenses, currentMonth]);

  const totalMonthlyExpenses = useMemo(() => {
    return monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  }, [monthlyExpenses]);
  
  const categoryTotals = useMemo(() => {
    const totals: { [key in Expense['category']]?: number | CategoryTotal } = {};

    for (const expense of monthlyExpenses) {
        if (expense.category === 'Maaş') {
            if (!totals['Maaş']) {
                totals['Maaş'] = { _total: 0 };
            }
            const maaşTotal = totals['Maaş'] as CategoryTotal;
            maaşTotal._total += expense.amount;
            if (expense.subCategory) {
                maaşTotal[expense.subCategory] = (maaşTotal[expense.subCategory] || 0) + expense.amount;
            } else {
                maaşTotal['Digər'] = (maaşTotal['Digər'] || 0) + expense.amount;
            }
        } else {
            (totals[expense.category] as number) = ((totals[expense.category] || 0) as number) + expense.amount;
        }
    }
    return totals;
  }, [monthlyExpenses]);


  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-100 dark:bg-slate-900 z-50 animate-fade-in-up p-4 sm:p-6 md:p-8">
      <div className="max-w-7xl mx-auto h-full flex flex-col">
        <header className="flex justify-between items-center mb-6 pb-4 border-b border-slate-200 dark:border-slate-700">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <CreditCardIcon className="w-8 h-8 text-indigo-500" />
            Xərclərin İdarəetməsi
          </h1>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors p-2 rounded-full bg-slate-200 dark:bg-slate-800" aria-label="Bağla">
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>

        <main className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-8 overflow-hidden">
          {/* Form Section */}
          <div className="lg:col-span-1 bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md flex flex-col h-fit">
            <h2 className="text-xl font-semibold mb-4">{editingExpense ? 'Xərci Redaktə Et' : 'Yeni Xərc Əlavə Et'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Məbləğ (AZN)</label>
                <input type="number" id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 block w-full input-style" required step="0.01" min="0.01" />
              </div>
              <div>
                <label htmlFor="date" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Tarix</label>
                <input type="date" id="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 block w-full input-style" required />
              </div>
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Kateqoriya</label>
                <select id="category" value={category} onChange={(e) => setCategory(e.target.value as Expense['category'])} className="mt-1 block w-full input-style">
                  {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              {category === 'Maaş' && (
                <div>
                  <label htmlFor="subCategory" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Alt Qrup (Maaş üçün)</label>
                  <input type="text" id="subCategory" value={subCategory} onChange={(e) => setSubCategory(e.target.value)} placeholder="İşçinin adı..." className="mt-1 block w-full input-style" />
                </div>
              )}
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Təsvir (İstəyə bağlı)</label>
                <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 block w-full input-style" rows={2}></textarea>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                {editingExpense && (
                  <button type="button" onClick={resetForm} className="py-2 px-4 border border-slate-300 dark:border-slate-600 text-sm font-medium rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 transition">Ləğv et</button>
                )}
                <button type="submit" className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                  {editingExpense ? 'Yadda Saxla' : 'Əlavə Et'}
                </button>
              </div>
            </form>
          </div>

          {/* List Section */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md flex flex-col overflow-hidden">
            <div className="flex items-center justify-center gap-4 mb-4">
              <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" aria-label="Əvvəlki Ay"><ChevronLeftIcon className="w-6 h-6" /></button>
              <h3 className="text-xl font-semibold text-center w-48 text-slate-700 dark:text-slate-300">{monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}</h3>
              <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" aria-label="Növbəti Ay"><ChevronRightIcon className="w-6 h-6" /></button>
            </div>

            <div className="flex items-center gap-2 mb-4 flex-wrap">
                <button onClick={() => setSelectedCategoryFilter('all')} className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${selectedCategoryFilter === 'all' ? 'bg-indigo-500 text-white' : 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600'}`}>Hamısı</button>
                {categories.map(cat => (
                    <button key={cat} onClick={() => setSelectedCategoryFilter(cat)} className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${selectedCategoryFilter === cat ? 'bg-indigo-500 text-white' : 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600'}`}>{cat}</button>
                ))}
            </div>

            <div className="flex-grow overflow-y-auto">
              {filteredExpenses.length > 0 ? (
                <ul className="space-y-3">
                  {filteredExpenses.map(expense => (
                    <li key={expense.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="text-center w-14">
                            <div className="font-bold text-slate-800 dark:text-slate-200 text-lg">{new Date(expense.date).getDate()}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">{monthNames[new Date(expense.date).getMonth()]}</div>
                        </div>
                        <div className="truncate">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{formatCurrencyAZN(expense.amount)}</p>
                           <p className="text-sm text-slate-600 dark:text-slate-400 truncate">
                                {expense.category}
                                {expense.subCategory && <span className="font-medium text-slate-700 dark:text-slate-300"> - {expense.subCategory}</span>}
                                {expense.description && ` (${expense.description})`}
                           </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setEditingExpense(expense)} className="p-2 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"><PencilIcon className="w-5 h-5" /></button>
                        <button onClick={() => setItemToDelete(expense.id)} className="p-2 text-slate-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"><TrashIcon className="w-5 h-5" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center py-16 text-slate-500 dark:text-slate-400">Bu ay üçün xərc qeyd olunmayıb.</div>
              )}
            </div>
             <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <h4 className="text-xl font-semibold mb-4 text-slate-700 dark:text-slate-300">Aylıq Xülasə</h4>
                <div className="space-y-3">
                  {Object.keys(categoryTotals).length > 0 ? (
                    <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-md">
                      <div className="space-y-2 divide-y divide-slate-200/70 dark:divide-slate-600/70">
                      {Object.entries(categoryTotals)
                        .sort(([catA], [catB]) => categories.indexOf(catA as any) - categories.indexOf(catB as any))
                        .map(([category, total]) => (
                            <div key={category} className="text-sm pt-2 first:pt-0">
                                <div className="flex justify-between items-baseline mb-1">
                                    <span className="font-semibold text-slate-600 dark:text-slate-300">{category}</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-200">{formatCurrencyAZN(typeof total === 'number' ? total : total._total)}</span>
                                </div>
                                {category === 'Maaş' && typeof total === 'object' && Object.keys(total).filter(k => k !== '_total').length > 0 && (
                                    <div className="pl-4 border-l-2 border-slate-200 dark:border-slate-600 ml-2 space-y-1 mt-1">
                                        {Object.entries(total).filter(([key]) => key !== '_total').map(([subCat, subTotal]) => (
                                            <div key={subCat} className="flex justify-between items-baseline text-xs">
                                                 <span className="text-slate-500 dark:text-slate-400">{subCat}</span>
                                                 <span className="font-medium text-slate-700 dark:text-slate-300">{formatCurrencyAZN(subTotal)}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div className="pt-2 text-right">
                    <span className="text-sm text-slate-500 dark:text-slate-400">Cəmi Xərc: </span>
                    <span className="text-xl font-bold text-slate-900 dark:text-white">{formatCurrencyAZN(totalMonthlyExpenses)}</span>
                  </div>
                </div>
            </div>
          </div>
        </main>
      </div>
      
      <Modal isOpen={!!itemToDelete} onClose={() => setItemToDelete(null)} title="Xərci Sil">
        <p className="text-slate-700 dark:text-slate-300 mb-6">Bu xərci silmək istədiyinizə əminsiniz? Bu əməliyyat geri qaytarıla bilməz.</p>
        <div className="flex justify-end gap-4">
            <button onClick={() => setItemToDelete(null)} className="py-2 px-4 border border-slate-300 dark:border-slate-600 rounded-md">Xeyr</button>
            <button onClick={handleDelete} className="py-2 px-4 border border-transparent shadow-sm rounded-md text-white bg-red-600 hover:bg-red-700">Bəli, Sil</button>
        </div>
      </Modal>

      <style>{`
        .input-style {
          background-color: transparent;
          border: 1px solid;
          border-radius: 0.375rem;
          padding: 0.5rem 0.75rem;
          width: 100%;
          transition: border-color 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
        }
        .light .input-style {
          border-color: #cbd5e1; /* slate-300 */
        }
        .dark .input-style {
          border-color: #475569; /* slate-600 */
        }
        .input-style:focus {
          outline: 2px solid transparent;
          outline-offset: 2px;
          box-shadow: 0 0 0 2px var(--tw-ring-color);
          --tw-ring-color: #6366f1; /* indigo-500 */
          border-color: #6366f1; /* indigo-500 */
        }
      `}</style>
    </div>
  );
};

export default ExpensesModal;