import { useState } from 'react';

export default function NameGate({ gateConfig, onSubmitName }) {
  const [name, setName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();

    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMessage('Please enter your name.');
      return;
    }

    const result = onSubmitName(trimmed);
    if (!result.verified) {
      setErrorMessage(result.message);
    }
  };

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-slate-50 px-4 py-12 font-sans text-slate-900">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          {gateConfig.heading}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">{gateConfig.subtitle}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="visitor-name-input"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              {gateConfig.inputLabel}
            </label>
            <input
              id="visitor-name-input"
              type="text"
              autoComplete="given-name"
              autoFocus
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder={gateConfig.placeholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
            />
          </div>

          {errorMessage && (
            <p role="status" aria-live="polite" className="text-sm text-slate-600">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            {gateConfig.buttonLabel}
          </button>
        </form>
      </div>
    </main>
  );
}
