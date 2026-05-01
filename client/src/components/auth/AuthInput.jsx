const AuthInput = ({
  label,
  type = 'text',
  name,
  value,
  onChange,
  placeholder,
  required = true,
  minLength,
  autoComplete,
}) => {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm text-slate-300">
        {label}
      </label>
      <input
        id={name}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        className="w-full rounded-sm border border-[#2b2d34] bg-[#111318] px-4 py-3 text-sm text-[#ececec] placeholder:text-[#5f6570] outline-none transition focus:border-[#d39b69] focus:shadow-[0_0_0_1px_rgba(211,155,105,0.3)]"
      />
    </div>
  )
}

export default AuthInput
