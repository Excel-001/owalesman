"use client";

import { createContext, useActionState, useContext, useEffect, useId, useRef, useState, startTransition, type ReactNode } from "react";
import { clearBag } from "./bag";
import { Icon } from "./icons";
import type { State } from "@/lib/shared";

const FormContext = createContext<{ state: State; pending: boolean }>({ state: null, pending: false });
export const useFormState = () => useContext(FormContext);

type Action = (state: State, form: FormData) => Promise<State>;

/** Shows messages and field errors, and keeps what was typed when something needs fixing. */
export function ActionForm({ action, children, className, resetOnOk, replaceOnOk, label }: {
  action: Action; children: ReactNode; className?: string; resetOnOk?: boolean; replaceOnOk?: boolean; label?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.clearCart) clearBag();
    if (state.redirect) return window.location.assign(state.redirect);
    if (state.ok && resetOnOk) form.current?.reset();
    if (state.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state, resetOnOk]);

  const leaving = Boolean(state?.redirect);
  if (state?.ok && replaceOnOk) return <p className="notice ok" role="status">{state.message}</p>;
  return (
    <form
      ref={form} className={className} aria-label={label} noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        startTransition(() => dispatch(data));
      }}
    >
      <FormContext value={{ state, pending: pending || leaving }}>{children}</FormContext>
      {state?.message && <p className={`notice ${state.ok ? "ok" : "bad"}`} role={state.ok ? "status" : "alert"}>{state.message}</p>}
    </form>
  );
}

export function Submit({ children, className = "btn", busy = "Please wait…", disabled, name, value }: { children: ReactNode; className?: string; busy?: string; disabled?: boolean; name?: string; value?: string }) {
  const { pending } = useFormState();
  return <button className={className} name={name} value={value} disabled={pending || disabled}>{pending ? busy : children}</button>;
}

type FieldProps = {
  name: string; label: string; help?: string; as?: "input" | "textarea" | "select"; children?: ReactNode; optional?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name"> & { rows?: number };

/** One labelled input with its help or error text. Password fields also get a button to show what was typed. */
export function Field({ name, label, help, as = "input", children, optional, className, ...rest }: FieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const error = useFormState().state?.errors?.[name];
  const props = { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": error || help ? `${id}-d` : undefined, ...rest } as Record<string, unknown>;
  const Tag = as as "input";
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={id}>{label}{optional && <span> (optional)</span>}</label>
      {rest.type === "password" ? (
        <div className="password">
          <input {...props} type={shown ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          <button type="button" aria-label={`Show ${label.toLowerCase()}`} aria-pressed={shown} title={shown ? "Hide" : "Show"} onClick={() => setShown(!shown)}>
            <Icon name={shown ? "eyeOff" : "eye"} />
          </button>
        </div>
      ) : as === "input" ? <Tag {...props} /> : <Tag {...props}>{children}</Tag>}
      {(error || help) && <small id={`${id}-d`} className={error ? "error" : undefined}>{error ?? help}</small>}
    </div>
  );
}

export function FieldError({ name }: { name: string }) {
  const error = useFormState().state?.errors?.[name];
  return error ? <small className="error" role="alert">{error}</small> : null;
}

/** Hidden from people. Bots tend to fill it in. */
export const Trap = () => <input type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden className="trap" />;
