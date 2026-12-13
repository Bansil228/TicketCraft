import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import FormError from '../components/FormError'
import FormField from '../components/FormField'
import SubmitButton from '../components/SubmitButton'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import { validateRegister } from '../validation/authValidation'

export default function RegisterPage() {
  const { register } = useAuth()
  const { submit, submitting, error } = useFormSubmit(register)
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [fieldErrors, setFieldErrors] = useState({})

  const handleChange = (event) => setValues({ ...values, [event.target.name]: event.target.value })

  function handleSubmit(event) {
    event.preventDefault()
    const errors = validateRegister(values)
    setFieldErrors(errors)
    if (Object.keys(errors).length === 0) {
      submit({ name: values.name.trim(), email: values.email.trim(), password: values.password })
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join TicketCraft and start booking events in seconds."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={error} />
        <FormField id="name" name="name" label="Full name" autoComplete="name" placeholder="Ann Lee"
          value={values.name} onChange={handleChange} error={fieldErrors.name} />
        <FormField id="email" name="email" type="email" label="Email" autoComplete="email"
          placeholder="you@example.com" value={values.email} onChange={handleChange} error={fieldErrors.email} />
        <FormField id="password" name="password" type="password" label="Password" autoComplete="new-password"
          placeholder="At least 8 characters" value={values.password} onChange={handleChange} error={fieldErrors.password} />
        <FormField id="confirmPassword" name="confirmPassword" type="password" label="Confirm password"
          autoComplete="new-password" placeholder="Repeat your password" value={values.confirmPassword}
          onChange={handleChange} error={fieldErrors.confirmPassword} />
        <SubmitButton submitting={submitting} busyLabel="Creating account…">
          Create account
        </SubmitButton>
      </form>
    </AuthLayout>
  )
}
