import { useEffect, useRef, useState } from 'react'

import {
  X,
  Trash2,
  Pencil,
  ArrowDownLeft,
  ArrowUpRight
} from 'lucide-react'

import { toast } from 'react-hot-toast'

import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'

import {
  formatCurrency
} from '../../utils/formatCurrency'

export default function TransactionDetails({
  transaction,
  onClose,
  onEdit,
  onDeleted
}) {
  const dialogRef = useRef(null)

  const { request, isReadOnly } = useAuth()

  const { privacyMode } = useTheme()

  const [confirmDelete, setConfirmDelete] = useState(false)

  const [deleting, setDeleting] = useState(false)

  const isIncome = transaction.kind === 'income'

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    return () => dialog.close()
  }, [])

  async function handleDelete() {
    if (deleting || isReadOnly) return

    try {
      setDeleting(true)

      await request(
        `/transactions/${transaction.id}`,
        {
          method: 'DELETE'
        }
      )

      toast.success('Transaction deleted')

      onDeleted()

    } catch (error) {
      toast.error(error.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="details-title"
      onCancel={event => {
        event.preventDefault()

        if (!deleting) onClose()
      }}
      className="modal-panel max-h-[90vh] overflow-y-auto"
    >

      <div className="flex items-center justify-between">

        <h2
          id="details-title"
          className="text-xl font-bold"
        >
          Transaction details
        </h2>

        <button
          type="button"
          onClick={onClose}
          disabled={deleting}
          aria-label="Close details"
        >
          <X size={22} />
        </button>

      </div>

      <div className="my-8 flex flex-col items-center">

        <div
          className={`rounded-2xl p-4 ${
            isIncome
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-rose-100 text-rose-600'
          }`}
        >
          {isIncome
            ? <ArrowDownLeft size={30} />
            : <ArrowUpRight size={30} />}
        </div>

        <p className="mt-4 text-sm capitalize text-slate-500">
          {transaction.kind}
        </p>

        <h3 className="mt-2 text-3xl font-bold">
          {privacyMode
            ? '••••••'
            : formatCurrency(transaction.amountPaise)}
        </h3>

      </div>

      <div className="space-y-5">

        <div className="flex justify-between gap-4">

          <span className="muted-text">
            Category
          </span>

          <span className="font-medium">
            {privacyMode
              ? 'Private'
              : transaction.categoryName}
          </span>

        </div>

        <div className="flex justify-between gap-4">

          <span className="muted-text">
            Date
          </span>

          <span className="font-medium">
            {transaction.occurredOn}
          </span>

        </div>

        <div>

          <p className="muted-text">
            Description
          </p>

          <p className="mt-2 break-words font-medium">
            {privacyMode
              ? 'Private'
              : transaction.note || 'No description'}
          </p>

        </div>

      </div>

      {!isReadOnly && !privacyMode && (

        <div className="mt-8">

          {confirmDelete ? (

            <div className="rounded-xl bg-red-50 p-4">

              <p className="text-sm font-medium text-red-800">
                Permanently delete this transaction?
                This action cannot be undone.
              </p>

              <div className="mt-4 flex gap-3">

                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg bg-white px-4
                  py-2 text-sm text-slate-700"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="rounded-lg bg-red-600 px-4
                  py-2 text-sm font-semibold text-white"
                >
                  {deleting ? 'Deleting...' : 'Confirm delete'}
                </button>

              </div>

            </div>

          ) : (

            <div className="flex gap-3">

              <button
                type="button"
                onClick={onEdit}
                className="secondary-btn flex flex-1
                items-center justify-center gap-2"
              >
                <Pencil size={17} />

                Edit
              </button>

              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex flex-1 items-center
                justify-center gap-2 rounded-xl
                bg-red-50 px-4 py-3 text-sm
                font-semibold text-red-600
                hover:bg-red-100"
              >
                <Trash2 size={17} />

                Delete
              </button>

            </div>

          )}

        </div>

      )}

    </dialog>
  )
}