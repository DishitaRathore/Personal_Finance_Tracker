import {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react'

import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  LoaderCircle,
  IndianRupee
} from 'lucide-react'

import { toast } from 'react-hot-toast'

import { useAuth } from '../../context/AuthContext'

function getToday() {
  const date = new Date()

  const year = date.getFullYear()

  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0')

  const day = String(
    date.getDate()
  ).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function convertToPaise(amount) {
  const value = amount.trim()

  if (!/^\d{1,8}(\.\d{1,2})?$/.test(value)) {
    return null
  }

  const [rupees, decimal = ''] = value.split('.')

  const paise =
    Number(rupees) * 100 +
    Number(decimal.padEnd(2, '0'))

  if (
    !Number.isSafeInteger(paise) ||
    paise <= 0 ||
    paise > 9999999999
  ) {
    return null
  }

  return paise
}

export default function TransactionForm({
  transaction,
  categories,
  onClose,
  onSuccess
}) {
  const { request } = useAuth()

  const dialogRef = useRef(null)

  const isEditing = Boolean(transaction)

  const [kind, setKind] = useState(
    transaction?.kind || 'expense'
  )

  const [amount, setAmount] = useState(
    transaction
      ? (Number(transaction.amountPaise) / 100).toFixed(2)
      : ''
  )

  const [categoryId, setCategoryId] = useState(
    transaction?.categoryId || ''
  )

  const [occurredOn, setOccurredOn] = useState(
    transaction?.occurredOn || getToday()
  )

  const [note, setNote] = useState(
    transaction?.note || ''
  )

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    return () => {
      dialog.close()
    }
  }, [])

  const handleSubmit = useCallback(async event => {
    event.preventDefault()

    if (loading) return

    setError('')

    const amountPaise = convertToPaise(amount)

    if (amountPaise === null) {
      setError(
        'Enter a positive amount with up to two decimal places.'
      )

      return
    }

    if (!categoryId) {
      setError('Please select a category.')
      return
    }

    if (!occurredOn) {
      setError('Please select a transaction date.')
      return
    }

    const payload = {
      kind,
      amountPaise,
      categoryId: Number(categoryId),
      occurredOn,
      note: note.trim()
    }

    try {
      setLoading(true)

      const endpoint = isEditing
        ? `/transactions/${transaction.id}`
        : '/transactions'

      await request(endpoint, {
        method: isEditing ? 'PUT' : 'POST',
        body: payload
      })

      toast.success(
        isEditing
          ? 'Transaction updated successfully'
          : 'Transaction added successfully'
      )

      onSuccess()

    } catch (err) {
      setError(
        err.errors?.[0]?.message ||
        err.message ||
        'Unable to save transaction'
      )
    } finally {
      setLoading(false)
    }

  }, [
    amount,
    categoryId,
    occurredOn,
    note,
    kind,
    isEditing,
    transaction,
    loading,
    request,
    onSuccess
  ])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="transaction-title"
      onCancel={event => {
        event.preventDefault()

        if (!loading) onClose()
      }}
      className="modal-panel max-h-[90vh] overflow-y-auto"
    >

      <div className="mb-6 flex items-start justify-between">

        <div>
          <h2
            id="transaction-title"
            className="text-2xl font-bold"
          >
            {isEditing
              ? 'Edit transaction'
              : 'Add transaction'}
          </h2>

          <p className="muted-text mt-2">
            Record your financial activity.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close transaction form"
          className="rounded-lg p-2 hover:bg-black/5"
        >
          <X size={21} />
        </button>

      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >

        {/* Transaction type */}

        <div className="grid grid-cols-2 gap-3">

          <button
            type="button"
            aria-pressed={kind === 'income'}
            onClick={() => setKind('income')}
            className={`flex items-center justify-center
            gap-2 rounded-xl border p-3 text-sm font-semibold
            transition-colors ${
              kind === 'income'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 dark:border-white/20'
            }`}
          >
            <ArrowDownLeft size={18} />

            Income
          </button>

          <button
            type="button"
            aria-pressed={kind === 'expense'}
            onClick={() => setKind('expense')}
            className={`flex items-center justify-center
            gap-2 rounded-xl border p-3 text-sm font-semibold
            transition-colors ${
              kind === 'expense'
                ? 'border-rose-400 bg-rose-50 text-rose-600'
                : 'border-slate-200 dark:border-white/20'
            }`}
          >
            <ArrowUpRight size={18} />

            Expense
          </button>

        </div>

        {/* Amount */}

        <div>
          <label htmlFor="amount" className="field-label">
            Amount
          </label>

          <div className="relative">

            <IndianRupee
              size={18}
              className="absolute left-4 top-1/2
              -translate-y-1/2 text-slate-400"
            />

            <input
              id="amount"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              required
              maxLength={11}
              onChange={event => {
                setAmount(event.target.value)
                setError('')
              }}
              className="dashboard-input pl-11"
            />

          </div>
        </div>

        {/* Category */}

        <div>
          <label htmlFor="category" className="field-label">
            Category
          </label>

          <select
            id="category"
            required
            value={categoryId}
            onChange={event =>
              setCategoryId(event.target.value)
            }
            className="dashboard-input"
          >

            <option value="">
              Select a category
            </option>

            {categories.map(category => (
              <option
                key={category.id}
                value={category.id}
              >
                {category.name}
              </option>
            ))}

          </select>
        </div>

        {/* Date */}

        <div>
          <label htmlFor="date" className="field-label">
            Transaction date
          </label>

          <input
            id="date"
            type="date"
            required
            value={occurredOn}
            onChange={event =>
              setOccurredOn(event.target.value)
            }
            className="dashboard-input"
          />

        </div>

        {/* Description */}

        <div>
          <label htmlFor="note" className="field-label">
            Description
          </label>

          <textarea
            id="note"
            rows={3}
            maxLength={240}
            placeholder="What was this transaction for?"
            value={note}
            onChange={event => setNote(event.target.value)}
            className="dashboard-input resize-none"
          />

          <p className="mt-1 text-right text-xs text-slate-400">
            {note.length}/240
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 p-3
            text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Actions */}

        <div className="flex gap-3">

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="secondary-btn flex-1"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="primary-btn flex flex-1
            items-center justify-center gap-2"
          >

            {loading && (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            )}

            {loading
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : 'Add transaction'}

          </button>
        </div>

      </form>
    </dialog>
  )
}