'use client';

import { Check, ChevronDown, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { ContentCategory } from '@/lib/contentTaxonomy';

type TaxonomyFilterOption = Pick<ContentCategory, 'id' | 'name' | 'slug'>;

type Props = {
  id: string;
  label: string;
  ariaLabel: string;
  allLabel: string;
  noResultsMessage: string;
  terms: TaxonomyFilterOption[];
  value: string;
  onChange: (value: string) => void;
};

export function SearchableTaxonomyFilter({
  id,
  label,
  ariaLabel,
  allLabel,
  noResultsMessage,
  terms,
  value,
  onChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const selectedTerm = terms.find((term) => term.slug === value);
  const filterQuery =
    selectedTerm && inputValue === selectedTerm.name ? '' : inputValue.trim().toLowerCase();
  const filteredTerms = useMemo(
    () => terms.filter((term) => term.name.toLowerCase().includes(filterQuery)),
    [filterQuery, terms],
  );
  const options = useMemo(
    () =>
      filterQuery
        ? filteredTerms
        : [{ id: 0, name: allLabel, slug: '' }, ...filteredTerms],
    [allLabel, filterQuery, filteredTerms],
  );
  const listboxId = `${id}-listbox`;

  useEffect(() => {
    if (selectedTerm) {
      setInputValue(selectedTerm.name);
    } else if (!isOpen) {
      setInputValue('');
    }
  }, [isOpen, selectedTerm?.name, selectedTerm?.slug]);

  const selectTerm = (slug: string, name: string) => {
    onChange(slug);
    setInputValue(slug ? name : '');
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) => Math.min(current + 1, options.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) => (current <= 0 ? options.length - 1 : current - 1));
    } else if (event.key === 'Enter' && isOpen && activeIndex >= 0) {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) selectTerm(option.slug, option.name);
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="grid min-w-0 gap-1">
      <label
        htmlFor={id}
        className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-expanded={isOpen}
          aria-activedescendant={
            isOpen && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
          }
          autoComplete="off"
          value={inputValue}
          onChange={(event) => {
            if (value) onChange('');
            setInputValue(event.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={(event) => {
            setIsOpen(true);
            if (selectedTerm) event.currentTarget.select();
          }}
          onClick={() => setIsOpen(true)}
          onBlur={(event) => {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !containerRef.current?.contains(nextTarget)) {
              setIsOpen(false);
              setActiveIndex(-1);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={allLabel}
          className="h-11 w-full rounded-lg border border-gray-300 bg-gray-50 px-3 pr-14 text-sm text-gray-900 outline-none transition placeholder:text-gray-500 hover:border-gray-400 focus:border-rose-600 focus:bg-white focus:ring-4 focus:ring-rose-100"
        />
        {value && (
          <button
            type="button"
            aria-label={`Clear selected ${label.toLowerCase()}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange('');
              setInputValue('');
              setIsOpen(false);
              setActiveIndex(-1);
            }}
            className="absolute right-8 top-1/2 -translate-y-1/2 rounded text-gray-500 transition-colors hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <X aria-hidden="true" size={16} />
          </button>
        )}
        <ChevronDown
          aria-hidden="true"
          size={16}
          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />

        <div
          className={`absolute top-full z-30 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg ${isOpen ? '' : 'hidden'}`}
        >
          <ul id={listboxId} role="listbox" aria-label={`${label} options`} className="max-h-60 overflow-y-auto py-1">
            {options.map((option, index) => {
              const isSelected = value === option.slug;
              const isActive = activeIndex === index;

              return (
                <li key={option.slug || 'all'} role="presentation">
                  <button
                    id={`${id}-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={-1}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectTerm(option.slug, option.name)}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${
                      isActive || isSelected
                        ? 'bg-rose-50 text-rose-800'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {option.name}
                    {isSelected && <Check aria-hidden="true" size={15} />}
                  </button>
                </li>
              );
            })}
            {filteredTerms.length === 0 && filterQuery && (
              <li role="presentation" className="px-3 py-2 text-sm text-gray-500">
                {noResultsMessage}
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
