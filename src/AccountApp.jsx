import React, { useEffect, useState } from 'react'
import App from './App.jsx'
import { supabase } from './supabase.js'

export default function AccountApp() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(!supabase)
  const [guest, setGuest] = useState(false)
  const [demo, setDemo] = useState(false)
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [authError, setAuthError] = useState(false)
  const [loaded, setLoaded] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next); setReady(true); setPassword(''); setConfirmation('')
      if (event === 'PASSWORD_RECOVERY') setMode('update')
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) { setLoaded(null); return }
    let active = true
    setLoadError(''); setLoaded(null)
    supabase.from('plans').select('data').eq('user_id', session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) setLoadError('Your saved plan could not be loaded. Retry before making changes.')
        else setLoaded({ userId: session.user.id, data: data?.data ?? null })
      }).catch(() => { if (active) setLoadError('Unable to connect. Please retry loading your plan.') })
    return () => { active = false }
  }, [session?.user.id, retry])

  const switchMode = next => { setMode(next); setMessage(''); setAuthError(false); setPassword(''); setConfirmation('') }
  const submit = async event => {
    event.preventDefault()
    if (!supabase || busy) return
    setBusy(true); setMessage(''); setAuthError(false)
    try {
      if ((mode === 'signup' || mode === 'update') && password !== confirmation) throw new Error('The passwords do not match.')
      let result
      if (mode === 'signin') result = await supabase.auth.signInWithPassword({ email, password })
      if (mode === 'signup') result = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
      if (mode === 'reset') result = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
      if (mode === 'update') result = await supabase.auth.updateUser({ password })
      if (result.error) throw result.error
      setPassword(''); setConfirmation('')
      if (mode === 'signup') setMessage('Check your email to confirm your account, then sign in. If you already have an account, sign in or reset your password.')
      if (mode === 'reset') setMessage('If an account matches that email, a password reset link will arrive shortly.')
      if (mode === 'update') { setMode('signin'); setMessage('Password updated.') }
    } catch (error) { setAuthError(true); setMessage(error.message || 'Unable to connect. Please try again.') }
    finally { setBusy(false) }
  }
  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setGuest(false); setMode('signin'); setMessage('')
  }
  if (demo) return <App key="demo" demo onAccount={() => { setDemo(false); switchMode('signin') }} />
  if (!ready) return <div className="account-loading" role="status">Opening FlowSpending…</div>
  if (session && mode !== 'update') {
    if (!loaded || loaded.userId !== session.user.id) return <div className="account-loading"><p role="status">{loadError || 'Loading your saved plan…'}</p>{loadError && <button className="small-primary" onClick={() => setRetry(value => value + 1)}>Retry</button>}<button className="cancel" onClick={() => signOut().catch(error => setLoadError(error.message))}>Sign out</button></div>
    return <App key={session.user.id} account={session.user} initialData={loaded.data} onSignOut={signOut} onSave={async data => {
      const { error } = await supabase.from('plans').upsert({ user_id: session.user.id, data, updated_at: new Date().toISOString() })
      if (error) throw error
    }} />
  }
  if (guest) return <App key="guest" onAccount={() => { setGuest(false); switchMode('signin') }} />
  return <main className="auth-page"><section className="auth-story"><div className="brand"><span className="brand-mark">↝</span><span>Flow<span className="brand-accent">Spending</span></span></div><p className="eyebrow">YOUR MONEY, WITH PURPOSE</p><h1>A little clarity.<br />A lot more <em>possibility.</em></h1><p>Make room for your goals, a plan for your debt, and space to enjoy life.</p><div className="auth-points"><span>01 &nbsp; Build a plan that fits your pay</span><span>02 &nbsp; Give every goal a next step</span><span>03 &nbsp; Come back to where you left off</span></div></section>
    <section className="auth-panel"><div className="auth-card"><p className="eyebrow muted">LET'S FIND YOUR FLOW</p><h2>{mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : mode === 'update' ? 'Choose a new password' : 'Welcome back'}</h2><p>{mode === 'signup' ? 'One place for your spending plan, debts and goals.' : 'Sign in to return to your saved plan.'}</p>
      {(mode === 'signin' || mode === 'signup') && <div className="auth-tabs"><button aria-pressed={mode === 'signin'} onClick={() => switchMode('signin')}>Sign in</button><button aria-pressed={mode === 'signup'} onClick={() => switchMode('signup')}>Create account</button></div>}
      {!supabase && <p className="auth-notice">Accounts are coming soon. Try demo mode with sample numbers, or start your own guest plan.</p>}
      <form onSubmit={submit}><fieldset disabled={!supabase || busy} className="auth-fields">
        {mode !== 'update' && <label className="field">Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>}
        {mode !== 'reset' && <label className="field">Password<input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={mode === 'signin' ? undefined : 8} required value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'signin' ? 'Your password' : 'At least 8 characters'} /></label>}
        {(mode === 'signup' || mode === 'update') && <label className="field">Confirm password<input type="password" autoComplete="new-password" minLength="8" required value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>}
        <button className="auth-submit" type="submit">{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : mode === 'update' ? 'Update password' : 'Sign in'}</button></fieldset></form>
      {message && <p role={authError ? 'alert' : 'status'} className={authError ? 'status-error' : 'auth-notice'}>{message}</p>}
      {mode === 'signin' && <button className="text-link" onClick={() => switchMode('reset')}>Forgot password?</button>}
      {mode === 'reset' && <button className="text-link" onClick={() => switchMode('signin')}>Back to sign in</button>}
      {mode !== 'update' && <><button className="guest-button demo-entry" onClick={() => setDemo(true)}>Try demo mode →</button><p className="small-note">No account needed. Explore sample income, debt and savings, and change any number.</p><button className="guest-button" onClick={() => setGuest(true)}>Continue as a guest</button></>}
      <p className="small-note">Guest plans stay in this browser. With an account, use “Save plan” to keep your information for your next visit.</p>
    </div></section></main>
}
