import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useToast } from '../hooks/useToast.js';
import { registerSchema } from '../validators/auth.schema.js';
import { Button, Card, GraffitiBackground, HandUnderline, Input } from '../components/ui/index.js';
import './AuthPages.css';

export function RegisterPage() {
  usePageTitle('Create account');
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(parsed.data);
      addToast(`Account created. Welcome, ${user.name}!`, { tone: 'success' });
      navigate('/groups', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <GraffitiBackground variant="auth" />
      <main id="main-content" className="container km-auth-wrap">
        <Card className="km-auth-card">
          <h1 className="km-auth-title">
            Create your account
            <HandUnderline />
          </h1>
          <p className="km-auth-sub">Takes thirty seconds. No phonebook permissions.</p>

          <form className="km-auth-form" onSubmit={handleSubmit} noValidate>
            {serverError && (
              <div className="km-auth-alert" role="alert">
                {serverError}
              </div>
            )}

            <Input
              label="Full name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Priya Nair"
              value={values.name}
              onChange={handleChange}
              error={fieldErrors.name}
            />

            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="priya@khatamate.in"
              value={values.email}
              onChange={handleChange}
              error={fieldErrors.email}
            />

            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              hint="Use 8+ characters so your flatmates can't guess it."
              value={values.password}
              onChange={handleChange}
              error={fieldErrors.password}
            />

            <Button type="submit" fullWidth loading={submitting}>
              Create account
            </Button>
          </form>

          <p className="km-auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </Card>
      </main>
    </>
  );
}
