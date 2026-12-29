interface HoneypotFieldProps {
  value: string;
  onChange: (value: string) => void;
  name?: string;
}

/** Campo invisível para pessoas (e leitores de tela) que robôs costumam preencher. */
export function HoneypotField({ value, onChange, name = "website" }: HoneypotFieldProps) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Não preencha este campo
        <input
          type="text"
          name={name}
          tabIndex={-1}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
