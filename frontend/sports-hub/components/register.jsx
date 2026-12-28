import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { post } from '../src/config/api';
import { AuthShell, Field } from './ui';
import useTitle from '../hooks/useTitle';

export default function Register() {
  useTitle('Create an account');
  const { register, handleSubmit, setError, getValues, formState: { errors, isSubmitting } } = useForm();
  const navigate = useNavigate();
  const { state } = useLocation();
  const input = (name, rules, props) => <input {...register(name, rules)} aria-invalid={Boolean(errors[name])} {...props} />;

  const submit = async ({ confirm: _confirm, ...data }) => {
    const email = data.email.trim().toLowerCase();
    try {
      await post('/api/auth/register', { ...data, email });
      navigate(`/verify-otp?${new URLSearchParams({ type: 'login', email })}`, { state });
    } catch (error) { setError('root', { message: error.message }); }
  };
  return (
    <AuthShell sport="basketball"><form className="stack" onSubmit={handleSubmit(submit)} noValidate>
      <h1>Create an account</h1><p className="muted">Join clubs, predict scores and book turfs.</p>
      <Field label="Full name" error={errors.name?.message}>{input('name', { required: 'Enter your name' }, { autoComplete: 'name' })}</Field>
      <div className="pair">
        <Field label="Email" error={errors.email?.message}>{input('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } }, { type: 'email', autoComplete: 'email' })}</Field>
        <Field label="Mobile number" error={errors.mobile?.message}>{input('mobile', { required: 'Enter your mobile number', pattern: { value: /^\d{10}$/, message: 'Enter a 10-digit number' } }, { type: 'tel', autoComplete: 'tel-national' })}</Field>
        <Field label="Year" error={errors.year?.message}><select {...register('year', { required: 'Choose your year' })} defaultValue="" aria-invalid={Boolean(errors.year)}><option value="" disabled>Choose</option>{['First Year', 'Second Year', 'Third Year', 'Final Year'].map((y) => <option key={y}>{y}</option>)}</select></Field>
        <Field label="Department" error={errors.department?.message}>{input('department', { required: 'Enter your department' })}</Field>
        <Field label="Password" error={errors.password?.message}>{input('password', { required: 'Choose a password', minLength: { value: 8, message: 'Use at least 8 characters' } }, { type: 'password', autoComplete: 'new-password' })}</Field>
        <Field label="Confirm password" error={errors.confirm?.message}>{input('confirm', { validate: (v) => v === getValues('password') || 'Passwords don’t match' }, { type: 'password', autoComplete: 'new-password' })}</Field>
      </div>
      {errors.root && <p className="note error" role="alert">{errors.root.message}</p>}
      <button className="btn" disabled={isSubmitting}>{isSubmitting ? 'Creating…' : 'Create account'}</button>
      <p>Already have an account? <Link className="link" to="/login" state={state}>Sign in</Link></p>
    </form></AuthShell>
  );
}
