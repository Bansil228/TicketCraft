import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import FormError from '../components/FormError'
import FormField from '../components/FormField'
import SubmitButton from '../components/SubmitButton'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import { validateLogin } from '../validation/authValidation'

export default function LoginPage() {
  const { login } = useAuth()
  const { submit, submitting, error } = useFormSubmit(login)
  const [values, setValues] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})

  const handleChange = (event) => setValues({ ...values, [event.target.name]: event.target.value })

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
        <FormError message={error} />
        <FormField id="email" name="email" type="email" label="Email" autoComplete="email"
          placeholder="you@example.com" value={values.email} onChange={handleChange} error={fieldErrors.email} />
        <FormField id="password" name="password" type="password" label="Password" autoComplete="current-password"
          placeholder="Your password" value={values.password} onChange={handleChange} error={fieldErrors.password} />
        <SubmitButton submitting={submitting} busyLabel="Logging in…">
          Log in
        </SubmitButton>
      </form>
    </AuthLayout>
  )
}
