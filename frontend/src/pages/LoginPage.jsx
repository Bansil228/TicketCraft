import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import FormError from '../components/FormError'
import FormField from '../components/FormField'
import SubmitButton from '../components/SubmitButton'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import { useFormValues } from '../hooks/useFormValues'
import { validateLogin } from '../validation/authValidation'

export default function LoginPage() {
  const { login, sessionExpired } = useAuth()
  const { submit, submitting, error } = useFormSubmit(login)
  const { values, handleChange } = useFormValues({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})

  function handleSubmit(event) {
    event.preventDefault()
    const errors = validateLogin(values)
    setFieldErrors(errors)
    if (Object.keys(errors).length === 0) submit({ email: values.email.trim(), password: values.password })
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to discover and book your next event."
      footer={
        <>
          New to TicketCraft?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {sessionExpired && (
          <p role="status" className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-300">
            Your session has expired. Please log in again.
          </p>
        )}
        <FormError message={error} />
        <FormField id="email" name="email" type="email" label="Email" autoComplete="email"
          placeholder="you@example.com" autoFocus value={values.email} onChange={handleChange} error={fieldErrors.email} />
        <FormField id="password" name="password" type="password" label="Password" autoComplete="current-password"
          placeholder="Your password" value={values.password} onChange={handleChange} error={fieldErrors.password} />
        <SubmitButton submitting={submitting} busyLabel="Logging in…">
          Log in
        </SubmitButton>
      </form>
    </AuthLayout>
  )
}
