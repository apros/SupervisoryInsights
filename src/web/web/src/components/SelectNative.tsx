type Opt = { label: string; value: string };

export default function SelectNative({
  options, value, onChange, className=""
}:{
  options: Opt[]; value: string; onChange: (v:string)=>void; className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e)=>onChange(e.target.value)}
      className={`border border-gray-300 rounded-md text-sm px-2.5 py-1.5 bg-white ${className}`}
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
