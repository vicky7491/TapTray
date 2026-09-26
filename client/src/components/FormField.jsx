import { Input } from "./ui/Input.jsx";

export function FormField({ label, error, hint, children }) {
  return (
    <label className="field-wrap">
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function TextInput({ className = "", ...props }) {
  return <Input className={`text-input ${className}`} {...props} />;
}
