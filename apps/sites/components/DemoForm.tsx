"use client";

import { useEffect, useId, useState, type FormEvent } from "react";

interface Props {
  inputClass: string;
  buttonClass: string;
  labelClass?: string;
}

/** A contact form that sends nothing: on a concept it only explains itself. */
export function DemoForm({ inputClass, buttonClass, labelClass = "" }: Props) {
  const id = useId();
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setToast(true);
  }

  const field = (name: string, label: string, type = "text", autoComplete?: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-${name}`} className={`text-sm font-semibold ${labelClass}`}>
        {label}
      </label>
      <input id={`${id}-${name}`} name={name} type={type} autoComplete={autoComplete} required className={inputClass} />
    </div>
  );

  return (
    <>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        {field("name", "Your name", "text", "name")}
        {field("contact", "Email or phone", "text", "email")}
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={`${id}-message`} className={`text-sm font-semibold ${labelClass}`}>
            Message
          </label>
          <textarea id={`${id}-message`} name="message" rows={4} required className={inputClass} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className={buttonClass}>
            Send message
          </button>
        </div>
      </form>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8">
        {toast && (
          <p
            role="status"
            className="pointer-events-auto rounded-full bg-[#111111] px-5 py-3 font-sans text-sm text-white shadow-xl [animation:toast-in_200ms_ease-out]"
          >
            Demo only: this form will work on your live site.
          </p>
        )}
      </div>
    </>
  );
}
