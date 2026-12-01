import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, ShoppingCart, Trash2, X } from 'lucide-react';
import type { GroceryCategory, GroceryItem } from '../types/lifestyle';
import {
  computeGrocerySummary,
  GROCERY_CATEGORIES,
  GROCERY_CATEGORY_LABEL,
} from '../utils/lifestyle';

interface GroceryViewProps {
  items: GroceryItem[];
  onChangeItems: (updater: (prev: GroceryItem[]) => GroceryItem[]) => void;
  onShowFeedback: (message: string) => void;
}

export function GroceryView({ items, onChangeItems, onShowFeedback }: GroceryViewProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState<GroceryCategory>('produce');
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | GroceryCategory>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editCat, setEditCat] = useState<GroceryCategory>('produce');

  const summary = useMemo(() => computeGrocerySummary(items), [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filterCategory !== 'all' && item.category !== filterCategory) return false;
      if (q && !`${item.name} ${item.quantity} ${item.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, search, filterCategory]);

  const toBuy = filteredItems.filter((i) => !i.bought);
  const bought = filteredItems.filter((i) => i.bought);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const next: GroceryItem = {
      id: `groc-${Date.now()}`,
      name: cleanName,
      quantity: quantity.trim() || '1',
      category,
      bought: false,
      createdAt: new Date().toISOString(),
    };
    onChangeItems((prev) => [next, ...prev]);
    setName('');
    setQuantity('');
    onShowFeedback(`Added "${cleanName}" to grocery list.`);
  };

  const handleToggleBought = (id: string) => {
    onChangeItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, bought: !item.bought } : item))
    );
  };

  const handleDelete = (id: string) => {
    onChangeItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearBought = () => {
    const count = items.filter((i) => i.bought).length;
    if (count === 0) return;
    onChangeItems((prev) => prev.filter((item) => !item.bought));
    onShowFeedback(`Cleared ${count} bought item${count === 1 ? '' : 's'}.`);
  };

  const startEdit = (item: GroceryItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditQty(item.quantity);
    setEditCat(item.category);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editName.trim()) return;
    onChangeItems((prev) =>
      prev.map((item) =>
        item.id === editingId
          ? {
              ...item,
              name: editName.trim(),
              quantity: editQty.trim() || '1',
              category: editCat,
            }
          : item
      )
    );
    setEditingId(null);
  };

  return (
    <div className="space-y-5 text-white">
      {/* Progress & Quick Summary */}
      <section className="obsidian-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-white">Grocery List</h2>
            <p className="text-xs text-white/55 mt-0.5">
              {summary.total === 0
                ? 'Add items you need to pick up on your next store run.'
                : `${summary.remaining} left to buy · ${summary.bought} of ${summary.total} bought`}
            </p>
          </div>
          {summary.bought > 0 && (
            <button
              type="button"
              onClick={handleClearBought}
              className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-white/85 bg-white/[0.08] rounded-xl hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              Clear Bought ({summary.bought})
            </button>
          )}
        </div>

        {summary.total > 0 && (
          <div className="space-y-1.5">
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#34A853] rounded-full transition-all duration-300"
                style={{ width: `${summary.pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-white/55">
              <span>{summary.pct}% packed</span>
              <span>
                {summary.bought}/{summary.total} items
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Quick-Add Grocery Form */}
      <form
        onSubmit={handleAddItem}
        className="obsidian-card p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add grocery item (e.g., Chicken Breast, Oats, Apples)"
          aria-label="Grocery item name"
          className="sm:col-span-6 h-11 px-3.5 text-sm text-white placeholder:text-white/35 bg-[#121317] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
        />
        <input
          type="text"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Qty (e.g., 2 kg)"
          aria-label="Quantity"
          className="sm:col-span-2 h-11 px-3 text-sm text-white placeholder:text-white/35 bg-[#121317] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as GroceryCategory)}
          aria-label="Grocery category"
          className="sm:col-span-2 h-11 px-2.5 text-sm text-white bg-[#121317] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F] [color-scheme:dark]"
        >
          {GROCERY_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="sm:col-span-2 h-11 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-[#F26C4F] hover:bg-[#E25B3E] rounded-xl transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </form>

      {/* Search & Category Filter */}
      {items.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search grocery items..."
              aria-label="Search grocery items"
              className="w-full h-10 pl-9 pr-3 text-sm text-white placeholder:text-white/35 bg-[#18191E] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setFilterCategory('all')}
              className={`shrink-0 h-9 px-3 text-xs font-medium rounded-xl transition-colors ${
                filterCategory === 'all'
                  ? 'bg-[#F26C4F] text-white'
                  : 'bg-white/[0.08] text-white/70 hover:bg-white/15 hover:text-white'
              }`}
            >
              All
            </button>
            {GROCERY_CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setFilterCategory(c.value)}
                className={`shrink-0 h-9 px-3 text-xs font-medium rounded-xl transition-colors ${
                  filterCategory === c.value
                    ? 'bg-[#F26C4F] text-white'
                    : 'bg-white/[0.08] text-white/70 hover:bg-white/15 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Grocery Lists */}
      {items.length === 0 ? (
        <div className="obsidian-card px-5 py-12 text-center space-y-2">
          <ShoppingCart className="w-7 h-7 text-white/30 mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-white">Your grocery list is empty</p>
          <p className="text-xs text-white/50">
            Type an item above and tap Add to start building your shopping list.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* To Buy */}
          <section className="obsidian-card overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-white/[0.07] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">To Buy</h3>
              <span className="text-xs font-mono tabular-nums text-white/50">{toBuy.length}</span>
            </div>

            {toBuy.length === 0 ? (
              <p className="px-5 py-6 text-center text-xs text-white/50">
                Everything in this view is checked off.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {toBuy.map((item) =>
                  editingId === item.id ? (
                    <li key={item.id} className="px-4 py-3 bg-white/[0.03]">
                      <form onSubmit={saveEdit} className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 min-w-[140px] h-9 px-2.5 text-sm text-white bg-[#121317] border border-white/15 rounded-lg"
                          autoFocus
                        />
                        <input
                          type="text"
                          value={editQty}
                          onChange={(e) => setEditQty(e.target.value)}
                          className="w-24 h-9 px-2.5 text-sm text-white bg-[#121317] border border-white/15 rounded-lg"
                        />
                        <select
                          value={editCat}
                          onChange={(e) => setEditCat(e.target.value as GroceryCategory)}
                          className="h-9 px-2 text-xs text-white bg-[#121317] border border-white/15 rounded-lg [color-scheme:dark]"
                        >
                          {GROCERY_CATEGORIES.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="h-9 px-3 text-xs font-semibold text-white bg-[#F26C4F] rounded-lg"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel edit"
                          className="h-9 w-9 flex items-center justify-center rounded-lg text-white/60 hover:bg-white/10"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </form>
                    </li>
                  ) : (
                    <li
                      key={item.id}
                      className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleBought(item.id)}
                          aria-label={`Mark ${item.name} as bought`}
                          className="min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center shrink-0 group"
                        >
                          <span className="w-5 h-5 rounded-full border-2 border-white/30 group-hover:border-[#34A853] transition-colors" />
                        </button>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {item.name}
                          </div>
                          <div className="text-xs text-white/50 flex items-center gap-2">
                            <span className="font-mono tabular-nums text-white/75">
                              {item.quantity}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{GROCERY_CATEGORY_LABEL[item.category]}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-white/45 hover:bg-white/10 hover:text-white"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-white/45 hover:bg-[#FF3B30]/15 hover:text-[#FF6B6B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  )
                )}
              </ul>
            )}
          </section>

          {/* Bought */}
          {bought.length > 0 && (
            <section className="obsidian-card overflow-hidden opacity-80">
              <div className="px-4 sm:px-5 py-3 border-b border-white/[0.07] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white/70">Bought</h3>
                <span className="text-xs font-mono tabular-nums text-white/45">
                  {bought.length}
                </span>
              </div>
              <ul className="divide-y divide-white/[0.06]">
                {bought.map((item) => (
                  <li
                    key={item.id}
                    className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleBought(item.id)}
                        aria-label={`Unmark ${item.name}`}
                        className="min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center shrink-0"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#34A853] text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </span>
                      </button>
                      <div className="min-w-0">
                        <div className="text-sm text-white/45 line-through truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-white/40">
                          {item.quantity} · {GROCERY_CATEGORY_LABEL[item.category]}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-white/40 hover:bg-[#FF3B30]/15 hover:text-[#FF6B6B] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
