'use client';

import { useEffect, useMemo, useState } from 'react';

/*
 * PlaceSearch: a search input with a small dropdown that sits right
 * under the input, inside the filters card. It is not a popup or a
 * modal: no overlay, no backdrop, no full screen layer. Tapping a
 * place in the dropdown fills the input with that place and filters
 * the homes below. The dropdown closes on selection.
 *
 * It is a real combobox: arrow keys move through the suggestions,
 * Enter picks the highlighted one, Escape closes the list, and the
 * listbox roles tell a screen reader what is happening.
 */
export default function PlaceSearch({
  value,
  onChange,
  places,
}: {
  value: string;
  onChange: (value: string) => void;
  places: string[];
}) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);

  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return places;
    return places.filter((p) => p.toLowerCase().includes(q));
  }, [value, places]);

  // A new list starts with nothing highlighted: typing moves the
  // highlight, arrow keys move it after that.
  useEffect(() => {
    setHighlighted(-1);
  }, [suggestions]);

  const pick = (place: string) => {
    onChange(place);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (suggestions.length === 0) return;
      setOpen(true);
      // Wraps at both ends, the way a listbox does: down from the
      // last item returns to the first, up from the first to the last.
      setHighlighted((h) =>
        e.key === 'ArrowDown'
          ? (h + 1) % suggestions.length
          : h <= 0
            ? suggestions.length - 1
            : h - 1,
      );
    } else if (e.key === 'Enter') {
      if (highlighted >= 0 && suggestions[highlighted]) {
        e.preventDefault();
        pick(suggestions[highlighted]);
      } else {
        setOpen(false);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setHighlighted(-1);
    }
  };

  return (
    <div className="relative">
      <label className="block text-xs font-extrabold uppercase tracking-wide text-muted">
        Search
        <input
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          placeholder="Place or home name"
          role="combobox"
          aria-expanded={open}
          aria-controls="place-search-list"
          aria-activedescendant={highlighted >= 0 ? `place-option-${highlighted}` : undefined}
          aria-autocomplete="list"
          className="mt-1 block w-full rounded-xl border border-line px-3 py-2.5 text-sm font-bold text-ink outline-none"
        />
      </label>
      {open && suggestions.length > 0 && (
        <div id="place-search-list" role="listbox" className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-auto rounded-xl border border-line bg-white shadow-[0_12px_30px_rgba(94,18,32,0.18)]">
          {suggestions.map((place, i) => (
            <button
              key={place}
              type="button"
              id={`place-option-${i}`}
              role="option"
              aria-selected={highlighted === i}
              onMouseDown={() => pick(place)}
              onMouseEnter={() => setHighlighted(i)}
              className={`btn-press block w-full px-3 py-2.5 text-left text-sm font-bold text-ink hover:bg-[#FFF5F3] ${highlighted === i ? 'bg-[#FFF5F3]' : ''}`}
            >
              {place}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
