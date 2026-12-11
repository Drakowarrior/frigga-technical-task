import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useToast } from '../hooks/useToast.js';
import { loginSchema } from '../validators/auth.schema.js';
import { Button, Card, GraffitiBackground, HandUnderline, Input } from '../components/ui/index.js';
import './AuthPages.css';

export function LoginPage() {
  usePageTitle('Sign in');
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/groups';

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

    const parsed = loginSchema.safeParse(values);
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
      const user = await login(parsed.data);
      addToast(`Welcome back, ${user.name}.`, { tone: 'success' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Could not sign in. Check your email and password.');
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
            Sign in
            <HandUnderline color="var(--sunshine)" />
          </h1>
          <p className="km-auth-sub">Pick up right where your flat left off.</p>

          <form className="km-auth-form" onSubmit={handleSubmit} noValidate>
            {serverError && (
              <div className="km-auth-alert" role="alert">
                {serverError}
              </div>
            )}

            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="aarav@khatamate.in"
              value={values.email}
              onChange={handleChange}
              error={fieldErrors.email}
            />

            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={values.password}
              onChange={handleChange}
              error={fieldErrors.password}
            />

            <Button type="submit" fullWidth loading={submitting}>
              Sign in
            </Button>
          </form>

          <p className="km-auth-footer">
            New to KhataMate? <Link to="/register">Create an account</Link>
          </p>
        </Card>
      </main>
    </>
  );
}
