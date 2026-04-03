import React, { useState, useRef, useEffect } from 'react';
import { useFormContext } from 'react-hook-form';

const SearchableSelect = ({ name, label, options, readOnly, error }) => {
  const { register, setValue, watch, clearErrors } = useFormContext();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  
  const formValue = watch(name);

  // Derive initial display string dynamically
  const getDisplayLabel = (val) => {
    if (!val) return '';
    const selectedOpt = options?.find((opt) => !opt.isHeader && String(opt.value || opt) === String(val));
    return selectedOpt ? String(selectedOpt.label || selectedOpt) : String(val);
  };

  const [search, setSearch] = useState(getDisplayLabel(formValue));

  useEffect(() => {
    setSearch(getDisplayLabel(formValue));
  }, [formValue, options]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
        // Put back the original selected option's label if user didn't pick anything new
        setSearch(getDisplayLabel(formValue));
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [formValue, options]);

  const filteredOptions = options ? options.filter((opt) => {
    if (opt.isHeader) return true;
    const optLabel = String(opt.label || opt).toLowerCase();
    const searchVal = search || '';
    return optLabel.includes(searchVal.toLowerCase());
  }).filter((opt, i, arr) => {
    // Remove headers if they have no matching children
    if (opt.isHeader) {
      const nextOpt = arr[i + 1];
      if (!nextOpt || nextOpt.isHeader) return false;
    }
    return true;
  }) : [];

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <input type="hidden" {...register(name)} />
      
      <div className="relative w-full">
        <input
          type="text"
          value={search}
          placeholder={`-- Select ${label} --`}
          readOnly={readOnly}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!isOpen && !readOnly) setIsOpen(true);
          }}
          onFocus={() => {
            if (!readOnly) setIsOpen(true);
            setSearch(''); // Clear text so they can type freely to explore dropdown
          }}
          className={`w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 transition-all ${
            error ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-white'
          } ${readOnly ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'hover:border-red-500'}`}
        />
        <svg 
           className={`absolute right-3 top-3.5 w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''} pointer-events-none`} 
           fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
        </svg>
      </div>

      {isOpen && !readOnly && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl shadow-red-900/10 max-h-60 overflow-y-auto animate-fade-in-down">
          <ul className="py-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt, index) => {
                const optValue = opt.value || opt;
                const optLabel = opt.label || opt;
                return opt.isHeader ? (
                  <li
                    key={`header-${index}`}
                    className="px-4 py-2 mt-1 text-sm font-bold text-gray-400 bg-white cursor-default"
                  >
                    {optLabel}
                  </li>
                ) : (
                  <li
                    key={index}
                    onMouseDown={(e) => {
                      // Using onMouseDown so it fires BEFORE onBlur handles outside clicks
                      e.preventDefault(); 
                      setValue(name, optValue, { shouldValidate: true, shouldDirty: true });
                      clearErrors(name);
                      setSearch(String(optLabel));
                      setIsOpen(false);
                    }}
                    className={`px-8 py-2 cursor-pointer text-sm transition-colors ${
                      String(formValue) === String(optValue) ? 'bg-red-50 font-bold text-red-700' : 'text-gray-700 hover:bg-gray-50 hover:text-black'
                    }`}
                  >
                    {optLabel}
                  </li>
                );
              })
            ) : (
              <li className="px-4 py-3 text-sm text-gray-500 text-center italic">No options found.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

const FormField = ({ name, label, type = 'text', options = null, placeholder, required = true, readOnly = false }) => {
  const { register, formState: { errors } } = useFormContext();
  const error = errors[name];

  return (
    <div className="flex flex-col mb-4">
      <label htmlFor={name} className="block text-sm font-semibold text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      {type === 'select' ? (
        <SearchableSelect 
           name={name} 
           label={label} 
           options={options} 
           readOnly={readOnly} 
           error={error} 
        />
      ) : (
        <input
          id={name}
          type={type}
          placeholder={placeholder}
          {...register(name)}
          readOnly={readOnly}
          className={`w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 transition-all ${
            error ? 'border-red-500 bg-red-50' : 'border-gray-300'
          } ${readOnly ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'hover:border-red-500'}`}
        />
      )}

      {error && (
        <span className="text-red-600 text-xs mt-1 font-bold tracking-wide">{error.message}</span>
      )}
    </div>
  );
};

export default FormField;
