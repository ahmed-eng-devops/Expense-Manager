import { useEffect, useState } from 'react';

const API = '/api/expenses';
const today = () => new Date().toISOString().slice(0, 10);

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState({ title: '', amount: '', category: 'Food', expense_date: today() });
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await fetch(API);
      setExpenses(await res.json());
    } catch {
      setError('Could not load expenses');
    }
  };

  useEffect(() => { load(); }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (!res.ok) return setError('Please fill all fields');
    setForm({ ...form, title: '', amount: '' });
    load();
  };

  const handleDelete = async (id) => {
    await fetch(`${API}/${id}`, { method: 'DELETE' });
    load();
  };

  const total = expenses.reduce((sum, x) => sum + Number(x.amount), 0);

  return (
    <div className="container">
      <h1>Expense Tracker</h1>

      <form onSubmit={handleSubmit} className="form">
        <input name="title" placeholder="Title" value={form.title} onChange={handleChange} />
        <input name="amount" type="number" step="0.01" placeholder="Amount" value={form.amount} onChange={handleChange} />
        <select name="category" value={form.category} onChange={handleChange}>
          {['Food', 'Transport', 'Bills', 'Shopping', 'Health', 'Other'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input name="expense_date" type="date" value={form.expense_date} onChange={handleChange} />
        <button type="submit">Add</button>
      </form>

      {error && <p className="error">{error}</p>}

      <h2>Total: {total.toFixed(2)}</h2>

      <table>
        <thead>
          <tr><th>Date</th><th>Title</th><th>Category</th><th>Amount</th><th></th></tr>
        </thead>
        <tbody>
          {expenses.map((x) => (
            <tr key={x.id}>
              <td>{x.expense_date}</td>
              <td>{x.title}</td>
              <td>{x.category}</td>
              <td>{Number(x.amount).toFixed(2)}</td>
              <td><button className="del" onClick={() => handleDelete(x.id)}>Delete</button></td>
            </tr>
          ))}
          {expenses.length === 0 && (
            <tr><td colSpan="5" style={{ textAlign: 'center' }}>No expenses yet</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
