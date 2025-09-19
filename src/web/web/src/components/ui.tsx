import type { ReactNode } from "react";
import { ChevronDown, AlertTriangle, Info, HelpCircle } from "lucide-react";

export function Card({title, subtitle, action, children}:{
  title?: ReactNode; subtitle?: ReactNode; action?: ReactNode; children: ReactNode;
}){
  return (
    <section className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-gray-200">
      {(title || action) && (
        <header className="flex items-start justify-between px-5 pt-4">
          <div>
            {title && <h2 className="text-[15px] font-semibold text-gray-800">{title}</h2>}
            {subtitle && <p className="text-[13px] text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Button({children, variant='primary', className='', ...props}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'outline' }){
  const base = "inline-flex items-center justify-center rounded-md text-sm font-medium px-3 py-2 transition";
  const styles: Record<string,string> = {
    primary: "bg-[#2563eb] text-white hover:bg-[#1e40af]",
    ghost:   "bg-gray-100 text-gray-800 hover:bg-gray-200",
    outline: "border border-gray-300 hover:bg-gray-50"
  };
  return <button className={`${base} ${styles[variant]} ${className}`} {...props}>{children}</button>;
}

export function TabNav({tabs, value, onChange}:{
  tabs: {key:string;label:string}[]; value:string; onChange:(k:string)=>void;
}){
  return (
    <div className="flex items-center gap-4 border-b border-gray-200 px-5">
      {tabs.map(t=>(
        <button
          key={t.key}
          onClick={()=>onChange(t.key)}
          className={`h-10 -mb-px px-1 text-sm ${value===t.key
            ? "text-gray-900 border-b-2 border-gray-900 font-medium"
            : "text-gray-500 hover:text-gray-700"}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export const FieldRow = ({children}:{children:ReactNode}) =>
  <div className="flex items-center gap-2">{children}</div>;

export const Select = ({label}:{label:string}) =>
  <button className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-gray-300 rounded-md text-sm">
    {label} <ChevronDown className="w-4 h-4 text-gray-500" />
  </button>;

export const Pill = ({children,className=''}:{children:ReactNode;className?:string}) =>
  <span className={`inline-flex items-center rounded-full text-xs px-2 py-0.5 bg-gray-100 text-gray-700 ${className}`}>{children}</span>;

export const IconWarn = () => <AlertTriangle className="w-4 h-4 text-red-500" />;
export const IconInfo  = () => <Info className="w-4 h-4 text-blue-500" />;
export const IconHelp  = () => <HelpCircle className="w-4 h-4 text-red-500" />;
