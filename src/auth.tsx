import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export interface SessionUser {
  email: string
  username: string
}

interface StoredUser extends SessionUser {
  password: string
}

interface SignupInput {
  email: string
  username: string
  password: string
}

interface LoginInput {
  identifier: string
  password: string
}

interface AuthContextValue {
  currentUser: SessionUser | null
  signup: (input: SignupInput) => Promise<void>
  login: (input: LoginInput) => Promise<void>
  logout: () => void
}

const USERS_STORAGE_KEY = 'evently-users'
const SESSION_STORAGE_KEY = 'evently-session'

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function readStoredUsers(): StoredUser[] {
  const rawUsers = localStorage.getItem(USERS_STORAGE_KEY)

  if (!rawUsers) {
    return []
  }

  try {
    const parsedUsers = JSON.parse(rawUsers) as unknown

    return Array.isArray(parsedUsers) ? (parsedUsers as StoredUser[]) : []
  } catch {
    return []
  }
}

function readCurrentUser(): SessionUser | null {
  const rawUser = localStorage.getItem(SESSION_STORAGE_KEY)

  if (!rawUser) {
    return null
  }

  try {
    const parsedUser = JSON.parse(rawUser) as unknown

    if (parsedUser && typeof parsedUser === 'object') {
      const candidate = parsedUser as SessionUser

      if (typeof candidate.email === 'string' && typeof candidate.username === 'string') {
        return candidate
      }
    }

    return null
  } catch {
    return null
  }
}

function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
}

function saveCurrentUser(user: SessionUser | null) {
  if (!user) {
    localStorage.removeItem(SESSION_STORAGE_KEY)
    return
  }

  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user))
}

function normalizeValue(value: string) {
  return value.trim().toLowerCase()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(() => readCurrentUser())

  const value = useMemo<AuthContextValue>(() => {
    return {
      currentUser,
      signup: async ({ email, username, password }) => {
        const nextEmail = normalizeValue(email)
        const nextUsername = username.trim()

        if (!nextEmail || !nextUsername || !password.trim()) {
          throw new Error('Please fill in all signup fields')
        }

        if (password.trim().length < 6) {
          throw new Error('Password must be at least 6 characters long')
        }

        const users = readStoredUsers()
        const duplicateUser = users.find(
          (user) =>
            normalizeValue(user.email) === nextEmail ||
            normalizeValue(user.username) === normalizeValue(nextUsername),
        )

        if (duplicateUser) {
          throw new Error('An account with that email or username already exists')
        }

        const createdUser: StoredUser = {
          email: nextEmail,
          username: nextUsername,
          password: password.trim(),
        }

        users.push(createdUser)
        saveUsers(users)
      },
      login: async ({ identifier, password }) => {
        const nextIdentifier = normalizeValue(identifier)
        const nextPassword = password.trim()

        if (!nextIdentifier || !nextPassword) {
          throw new Error('Please provide your credentials')
        }

        const users = readStoredUsers()
        const matchedUser = users.find(
          (user) =>
            normalizeValue(user.email) === nextIdentifier ||
            normalizeValue(user.username) === nextIdentifier,
        )

        if (!matchedUser || matchedUser.password !== nextPassword) {
          throw new Error('Invalid email, username, or password')
        }

        const sessionUser: SessionUser = {
          email: matchedUser.email,
          username: matchedUser.username,
        }

        setCurrentUser(sessionUser)
        saveCurrentUser(sessionUser)
      },
      logout: () => {
        setCurrentUser(null)
        saveCurrentUser(null)
      },
    }
  }, [currentUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}