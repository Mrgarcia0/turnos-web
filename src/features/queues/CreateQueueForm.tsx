import { useState, type FormEvent } from 'react'
import { messageForError } from '../../lib/api/errors'
import { TextField } from '../auth/TextField'
import { useCreateQueue } from './queries'
import { validateQueueName } from './validation'

export function CreateQueueForm() {
  const [name, setName] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const createQueue = useCreateQueue()

  const handleNameChange = (value: string) => {
    setName(value)

    if (nameError) {
      setNameError(null)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const validationError = validateQueueName(name)
    setNameError(validationError)

    if (validationError) {
      return
    }

    try {
      await createQueue.mutateAsync(name.trim())
      setName('')
    } catch (error) {
      setFormError(messageForError(error))
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-start"
    >
      <div className="sm:flex-1">
        <TextField
          id="queue-name"
          label="Nombre de la cola"
          autoComplete="off"
          value={name}
          error={nameError ?? undefined}
          onChange={handleNameChange}
        />
      </div>

      <button
        type="submit"
        disabled={createQueue.isPending}
        className="rounded-xl bg-slate-900 px-4 py-3 text-base font-medium text-white transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/40 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:mt-7"
      >
        {createQueue.isPending ? 'Creando…' : 'Crear cola'}
      </button>

      {formError && (
        <p role="alert" className="text-sm text-red-600 sm:basis-full">
          {formError}
        </p>
      )}
    </form>
  )
}
