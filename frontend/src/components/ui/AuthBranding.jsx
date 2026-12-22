import {
  ChartNoAxesCombined,
  TrendingUp,
  ShieldCheck
} from 'lucide-react'

export default function AuthBranding() {
  return (
    <section
      className="relative hidden lg:flex flex-col
      justify-between overflow-hidden bg-brand
      px-14 py-12 xl:px-20 text-white"
    >
      {/* Background decoration */}

      <div
        className="absolute -top-40 -right-40
        h-120 w-120 rounded-full border border-white/10"
      />

      <div
        className="absolute -bottom-48 -left-40
        h-150 w-150 rounded-full border border-white/10"
      />

      {/* Logo */}

      <div className="relative flex items-center gap-3">
        <div className="rounded-xl bg-mint p-2.5">
          <ChartNoAxesCombined
            size={25}
            className="text-brand"
          />
        </div>

        <span className="text-2xl font-bold tracking-tight">
          FinSight
        </span>
      </div>

      {/* Main content */}

      <div className="relative max-w-lg py-10">
        <p
          className="mb-5 text-xs font-semibold
          uppercase tracking-[0.25em] text-gold"
        >
          Personal finance tracker
        </p>

        <h1
          className="text-5xl xl:text-6xl font-semibold
          leading-[1.15] tracking-tight"
        >
          Know where
          <br />
          your money
          <br />

          <span className="text-mint">
            goes.
          </span>
        </h1>

        <p
          className="mt-6 max-w-sm text-base
          leading-7 text-white/70"
        >
          Track everyday expenses, understand spending
          patterns and make informed financial decisions.
        </p>

        {/* Savings illustration */}

        <div
          className="mt-10 rounded-3xl border
          border-white/15 bg-white/10 p-6
          backdrop-blur-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/70">
                Monthly savings
              </p>

              <h2 className="mt-2 text-3xl font-semibold">
                ₹24,500
              </h2>
            </div>

            <div
              className="flex items-center gap-1.5
              rounded-full bg-mint px-3 py-1.5
              text-sm font-semibold text-brand"
            >
              <TrendingUp size={16} />
              18.4%
            </div>
          </div>

          {/* Decorative chart */}

          <svg
            viewBox="0 0 400 120"
            className="mt-5 w-full"
            role="img"
            aria-label="Illustrative savings trend"
          >
            <defs>
              <linearGradient
                id="savingsGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#A4E8C1"
                  stopOpacity="0.35"
                />

                <stop
                  offset="100%"
                  stopColor="#A4E8C1"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>

            <path
              d="M0 98 C30 98 45 58 75 70
              S120 92 150 60
              S195 35 220 52
              S265 75 295 40
              S350 45 400 10
              L400 120 L0 120 Z"
              fill="url(#savingsGradient)"
            />

            <path
              d="M0 98 C30 98 45 58 75 70
              S120 92 150 60
              S195 35 220 52
              S265 75 295 40
              S350 45 400 10"
              fill="none"
              stroke="#A4E8C1"
              strokeWidth="3"
              strokeLinecap="round"
            />

            <circle
              cx="396"
              cy="13"
              r="4"
              fill="#E8CC89"
            />
          </svg>

          <div
            className="flex justify-between
            text-xs text-white/65"
          >
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map(
              (month) => (
                <span key={month}>
                  {month}
                </span>
              )
            )}
          </div>

          <p className="mt-4 text-[11px] text-white/60">
            Sample data for illustration
          </p>
        </div>
      </div>

      {/* Footer */}

      <div
        className="relative flex items-center
        gap-2 text-sm text-white/65"
      >
        <ShieldCheck size={17} />

        <span>
          Clarity for every rupee.
        </span>
      </div>
    </section>
  )
}