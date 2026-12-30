interface GraphNotationFormProps {
  readonly isEn: boolean;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onSubmit: () => void;
}

export function GraphNotationForm({
  isEn,
  value,
  onChange,
  onSubmit,
}: GraphNotationFormProps) {
  return (
    <form
      className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          isEn
            ? 'Textbook notation: (v, a), (a, b) or <v, a>, <a, b, 5>'
            : '課本記法生圖：(v, a), (a, b) 或 <v, a>, <a, b, 5>'
        }
        className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500"
      />
      <button
        type="submit"
        className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
      >
        {isEn ? 'Build' : '記法生圖'}
      </button>
    </form>
  );
}
