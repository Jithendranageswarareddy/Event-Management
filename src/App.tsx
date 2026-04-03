import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  BANNER_IMAGE_URL,
  fetchRecommendedEvents,
  fetchUpcomingEvents,
  formatEventDate,
  normalizeImageUrl,
} from './api'
import { AuthProvider, useAuth } from './auth'
import type { EventItem } from './types'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route
            path="/events"
            element={
              <RequireAuth>
                <EventsPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

function HomeRedirect() {
  const { currentUser } = useAuth()

  return <Navigate to={currentUser ? '/events' : '/login'} replace />
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth()

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  return children
}

type AuthMode = 'login' | 'signup'

function AuthPage({ mode }: { mode: AuthMode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { currentUser, login, signup } = useAuth()
  const [form, setForm] = useState({
    identifier: '',
    username: '',
    email: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const isSignup = mode === 'signup'

  useEffect(() => {
    const state = location.state as { message?: string } | null

    if (state?.message) {
      setSuccess(state.message)
    }
  }, [location.state])

  useEffect(() => {
    if (currentUser) {
      navigate('/events', { replace: true })
    }
  }, [currentUser, navigate])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    try {
      if (isSignup) {
        await signup({
          email: form.email,
          username: form.username,
          password: form.password,
        })

        navigate('/login', {
          replace: true,
          state: { message: 'Account created. Please sign in with your credentials.' },
        })
        return
      }

      await login({ identifier: form.identifier, password: form.password })
      navigate('/events', { replace: true })
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Authentication failed')
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-panel auth-panel--visual">
        <div className="brand-mark">evently</div>
        <h1>Discover live events, shows, and experiences near you.</h1>
        <p>
          Sign in to browse recommended shows, explore upcoming events, and keep your
          session active across refreshes.
        </p>
        <img className="auth-banner" src="/banner.svg" alt="Stylized event banner" />
      </section>

      <section className="auth-panel auth-panel--form">
        <div className="auth-card">
          <div className="auth-card__header">
            <span className="eyebrow">{isSignup ? 'Create account' : 'Welcome back'}</span>
            <h2>{isSignup ? 'Sign up' : 'Log in'}</h2>
            <p>
              {isSignup
                ? 'Create your profile to start exploring events.'
                : 'Use your credentials to continue to the events page.'}
            </p>
          </div>

          {success ? <div className="status status--success">{success}</div> : null}
          {error ? <div className="status status--error">{error}</div> : null}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup ? (
              <>
                <label>
                  Email
                  <input
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, email: event.target.value }))
                    }
                    placeholder="you@example.com"
                    required
                  />
                </label>
                <label>
                  Username
                  <input
                    type="text"
                    value={form.username}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, username: event.target.value }))
                    }
                    placeholder="Your display name"
                    minLength={3}
                    required
                  />
                </label>
              </>
            ) : (
              <label>
                Email or username
                <input
                  type="text"
                  value={form.identifier}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, identifier: event.target.value }))
                  }
                  placeholder="Enter your email or username"
                  required
                />
              </label>
            )}

            <label>
              Password
              <input
                type="password"
                value={form.password}
                onChange={(event) =>
                  setForm((current) => ({ ...current, password: event.target.value }))
                }
                placeholder="At least 6 characters"
                minLength={6}
                required
              />
            </label>

            <button type="submit" className="primary-action">
              {isSignup ? 'Create account' : 'Log in'}
            </button>
          </form>

          <p className="auth-switcher">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link to={isSignup ? '/login' : '/signup'}>
              {isSignup ? 'Log in' : 'Sign up'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}

function EventsPage() {
  const { currentUser, logout } = useAuth()
  const [recommended, setRecommended] = useState<EventItem[]>([])
  const [upcoming, setUpcoming] = useState<EventItem[]>([])
  const [recommendedLoading, setRecommendedLoading] = useState(true)
  const [upcomingLoading, setUpcomingLoading] = useState(false)
  const [recommendedError, setRecommendedError] = useState('')
  const [upcomingError, setUpcomingError] = useState('')
  const [hasMoreUpcoming, setHasMoreUpcoming] = useState(true)
  const [upcomingPage, setUpcomingPage] = useState(1)
  const bottomSentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let active = true

    async function loadRecommended() {
      setRecommendedLoading(true)
      setRecommendedError('')

      try {
        const events = await fetchRecommendedEvents()
        if (active) {
          setRecommended(events)
        }
      } catch (fetchError) {
        if (active) {
          setRecommendedError(
            fetchError instanceof Error ? fetchError.message : 'Unable to load recommended shows',
          )
        }
      } finally {
        if (active) {
          setRecommendedLoading(false)
        }
      }
    }

    void loadRecommended()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadUpcoming(pageNumber: number) {
      setUpcomingLoading(true)
      setUpcomingError('')

      try {
        const events = await fetchUpcomingEvents(pageNumber)
        if (!active) {
          return
        }

        setUpcoming((current) => (pageNumber === 1 ? events : [...current, ...events]))
        setUpcomingPage(pageNumber)

        if (events.length === 0) {
          setHasMoreUpcoming(false)
        }
      } catch (fetchError) {
        if (active) {
          setUpcomingError(
            fetchError instanceof Error ? fetchError.message : 'Unable to load upcoming events',
          )
        }
      } finally {
        if (active) {
          setUpcomingLoading(false)
        }
      }
    }

    void loadUpcoming(1)

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const sentinel = bottomSentinelRef.current
    if (!sentinel) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries

        if (entry?.isIntersecting && hasMoreUpcoming && !upcomingLoading) {
          void (async () => {
            setUpcomingLoading(true)
            try {
              const nextPage = upcomingPage + 1
              const events = await fetchUpcomingEvents(nextPage)
              setUpcoming((current) => [...current, ...events])
              setUpcomingPage(nextPage)

              if (events.length === 0) {
                setHasMoreUpcoming(false)
              }
            } catch (fetchError) {
              setUpcomingError(
                fetchError instanceof Error ? fetchError.message : 'Unable to load upcoming events',
              )
            } finally {
              setUpcomingLoading(false)
            }
          })()
        }
      },
      {
        root: null,
        rootMargin: '200px',
        threshold: 0,
      },
    )

    observer.observe(sentinel)

    return () => {
      observer.disconnect()
    }
  }, [hasMoreUpcoming, upcomingLoading, upcomingPage])

  const loopedRecommended = [...recommended, ...recommended]

  return (
    <div className="events-page">
      <header className="topbar">
        <Link to="/events" className="brand-mark brand-mark--compact">
          evently
        </Link>

        <div className="topbar__actions">
          <span className="topbar__user">Hello, {currentUser?.username}</span>
          <button type="button" className="secondary-action" onClick={() => logout()}>
            Logout
          </button>
        </div>
      </header>

      <main className="events-layout">
        <section className="hero-banner">
          <img className="hero-banner__image" src={BANNER_IMAGE_URL} alt="Event discovery banner" />
          <div className="hero-banner__overlay" />
          <div className="hero-banner__content">
            <h1>Discover Exciting Events Happening Near You - Stay Tuned for Updates!</h1>
            <p>
              Browse recommended shows and upcoming events across the city with a seamless
              desktop and mobile experience.
            </p>
          </div>
        </section>

        <section className="section-block">
          <div className="section-block__heading">
            <div>
              <span className="eyebrow">Recommended shows</span>
              <h2>Scroll horizontally through featured events</h2>
            </div>
            <p>
              The recommended strip supports touch and mouse-based horizontal scrolling.
            </p>
          </div>

          {recommendedError ? <div className="status status--error">{recommendedError}</div> : null}

          <div className="recommended-strip">
            {recommendedLoading
              ? Array.from({ length: 8 }, (_, index) => (
                  <div key={`recommended-skeleton-${index}`} className="event-card event-card--skeleton">
                    <div className="skeleton skeleton--image" />
                    <div className="skeleton skeleton--line" />
                    <div className="skeleton skeleton--line skeleton--short" />
                  </div>
                ))
              : loopedRecommended.map((event, index) => (
                  <article className="event-card event-card--featured" key={`${event.eventName}-${index}`}>
                    <img
                      src={normalizeImageUrl(event.img_url)}
                      alt={event.eventName}
                      loading="lazy"
                    />
                    <div className="event-card__body">
                      <span className="event-card__meta">{formatEventDate(event.date)}</span>
                      <h3>{event.eventName}</h3>
                      <p>{event.cityName}</p>
                    </div>
                  </article>
                ))}
          </div>
        </section>

        <section className="section-block">
          <div className="section-block__heading">
            <div>
              <span className="eyebrow">Upcoming events</span>
              <h2>Upcoming events</h2>
            </div>
            <p>New pages load only when the end of the list enters view.</p>
          </div>

          {upcomingError ? <div className="status status--error">{upcomingError}</div> : null}

          <div className="upcoming-list" aria-live="polite">
            {upcoming.map((event) => (
              <article className="event-card event-card--upcoming" key={`${event.eventName}-${event.date}`}>
                <img src={normalizeImageUrl(event.img_url)} alt={event.eventName} loading="lazy" />
                <div className="event-card__body">
                  <span className="event-card__meta">{formatEventDate(event.date)}</span>
                  <h3>{event.eventName}</h3>
                  <p>{event.cityName}</p>
                  <div className="event-card__chips">
                    <span>{event.weather}</span>
                    <span>{Number(event.distanceKm).toFixed(0)} km away</span>
                  </div>
                </div>
              </article>
            ))}

            {upcomingLoading ? (
              <div className="loading-row" aria-label="Loading more events">
                <span className="spinner" />
                <span>Loading more events</span>
              </div>
            ) : null}

            <div ref={bottomSentinelRef} className="scroll-sentinel" />
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
