import { useTheme } from '../../context/ThemeContext'

export default function StatCard({
  title,
  value,
  icon: Icon,
  description,
  variant = 'default'
}) {
  const { privacyMode } = useTheme()

  const variants = {
    primary: {
      card: 'bg-brand text-white',
      icon: 'bg-white/15 text-mint',
      label: 'text-white/75',
      description: 'text-white/65'
    },

    income: {
      card: 'bg-white dark:bg-[#14251F]',
      icon: 'bg-emerald-100 text-emerald-700',
      label: 'text-slate-500 dark:text-slate-300',
      description: 'text-slate-500 dark:text-slate-400'
    },

    expense: {
      card: 'bg-white dark:bg-[#14251F]',
      icon: 'bg-rose-100 text-rose-600',
      label: 'text-slate-500 dark:text-slate-300',
      description: 'text-slate-500 dark:text-slate-400'
    },

    default: {
      card: 'bg-white dark:bg-[#14251F]',
      icon: 'bg-amber-100 text-amber-700',
      label: 'text-slate-500 dark:text-slate-300',
      description: 'text-slate-500 dark:text-slate-400'
    }
  }

  const style = variants[variant] ?? variants.default

  return (
    <article
      className={`rounded-2xl border border-black/5
      p-5 shadow-sm transition-shadow
      hover:shadow-md dark:border-white/10 ${style.card}`}
    >

      <div className="flex items-center justify-between gap-3">

        <p className={`text-sm font-medium ${style.label}`}>
          {title}
        </p>

        <div className={`rounded-xl p-2.5 ${style.icon}`}>
          <Icon size={20} />
        </div>

      </div>

      <h3
        className="mt-5 break-words text-2xl
        font-bold tracking-tight tabular-nums"
      >
        {privacyMode ? '••••••' : value}
      </h3>

      <p className={`mt-2 text-xs ${style.description}`}>
        {description}
      </p>

    </article>
  )
}