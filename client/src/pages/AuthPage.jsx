import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, KeyRound, Mail, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { getApiError, http } from "../api/http.js";
import { Brand } from "../components/Brand.jsx";
import { FormField, TextInput } from "../components/FormField.jsx";
import { Button } from "../components/ui/Button.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const schemas = {
  login: z.object({ email: z.string().email("Enter a valid email address"), password: z.string().min(1, "Enter your password") }),
  signup: z.object({ name: z.string().trim().min(2, "Use at least 2 characters"), email: z.string().email("Enter a valid email address"), password: z.string().min(8, "Use at least 8 characters") }),
};

export default function AuthPage({ mode }) {
  const isSignup = mode === "signup";
  const [requestError, setRequestError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { user, loading, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(isSignup ? schemas.signup : schemas.login) });

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  async function onSubmit(values) {
    setRequestError("");
    setSubmitting(true);
    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";
      const { data } = await http.post(endpoint, values);
      setUser(data.data.user);
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (error) {
      setRequestError(getApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-aside">
        <Brand light />
        <div className="aside-content">
          <span className="aside-kicker">A BETTER WAY TO TAKE ORDERS</span>
          <h1>Good food.<br /><em>Less friction.</em></h1>
          <p>Give people a faster way to order from the places they already love.</p>
          <div className="aside-check"><span><Check size={15} /></span> Customers order in their browser</div>
          <div className="aside-check"><span><Check size={15} /></span> Your business stays yours</div>
        </div>
        <span className="aside-foot">TAPTRAY · YOUR COUNTER, CONNECTED</span>
      </section>

      <section className="auth-main">
        <div className="auth-mobile-brand"><Brand /></div>
        <div className="auth-form-wrap">
          <Link to="/" className="back-link"><ArrowLeft size={15} /> Back to home</Link>
          <div className="auth-heading">
            <span className="form-step">{isSignup ? "YOUR BUSINESS STARTS HERE" : "WELCOME BACK"}</span>
            <h2>{isSignup ? "Create your workspace" : "Good to see you again."}</h2>
            <p>{isSignup ? "A few details, then we’ll set up your business." : "Sign in to pick up where you left off."}</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
            {isSignup && <FormField label="Your name" error={errors.name?.message}>
              <span className="input-icon"><UserRound size={17} /><TextInput autoComplete="name" placeholder="e.g. Aditi Sharma" {...register("name")} /></span>
            </FormField>}
            <FormField label="Email address" error={errors.email?.message}>
              <span className="input-icon"><Mail size={17} /><TextInput type="email" autoComplete="email" placeholder="you@yourbusiness.com" {...register("email")} /></span>
            </FormField>
            <FormField label="Password" error={errors.password?.message} hint={isSignup ? "At least 8 characters" : undefined}>
              <span className="input-icon"><KeyRound size={17} /><TextInput type="password" autoComplete={isSignup ? "new-password" : "current-password"} placeholder={isSignup ? "Create a password" : "Your password"} {...register("password")} /></span>
            </FormField>
            {requestError && <div className="form-alert" role="alert">{requestError}</div>}
            <Button className="button button-dark auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Please wait…" : isSignup ? "Create account" : "Log in"}<ArrowRight size={16} />
            </Button>
          </form>

          <p className="auth-switch">{isSignup ? "Already have an account?" : "New to TapTray?"} <Link to={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create an account"}</Link></p>
          <p className="auth-privacy">By continuing, you agree to use TapTray responsibly and keep your account details private.</p>
        </div>
      </section>
    </main>
  );
}
