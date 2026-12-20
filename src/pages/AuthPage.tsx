import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Headset,
  Moon,
  Sparkles,
  Store,
  Sun,
  X,
} from 'lucide-react'
import {
  availableWilayas,
  getAuthCopy,
  type Locale,
  type ModalContent,
  type ModalKind,
} from './authContent'
import { sanitizeUserInput } from '../data/feedMockData'
import { supabase } from '../lib/supabase'

type AuthMode = 'sign-in' | 'create-account'
type Theme = 'dark' | 'light'
type FormValues = {
  fullName: string
  username: string
  email: string
  password: string
  dateOfBirth: string
  wilaya: string
  acceptedTerms: boolean
}
type FormErrors = Partial<Record<keyof FormValues, string>>

const initialValues: FormValues = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  dateOfBirth: '',
  wilaya: '',
  acceptedTerms: false,
}

const featureIcons = [Sparkles, Compass, Store]

const fieldShellClass =
  'mt-1 flex min-h-11 items-center rounded-xl border border-[var(--auth-border)] bg-[var(--auth-surface)] transition-colors hover:border-blue-500/40 focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#3B82F6]/20'
const fieldControlClass =
  'min-w-0 w-full bg-transparent px-3 py-2.5 text-sm text-[var(--auth-text-primary)] placeholder:text-[var(--auth-muted-placeholder)] outline-none'
const labelClass = 'text-xs font-medium text-[var(--auth-text-secondary)]'
const animatedButtonClass =
  'transition-all hover:scale-[1.01] active:scale-[0.99]'

function isAtLeast13(dateOfBirth: string): boolean {
  const birthDate = new Date(`${dateOfBirth}T00:00:00`)
  if (Number.isNaN(birthDate.getTime())) return false

  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const birthdayHasNotPassed =
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() < birthDate.getDate())

  if (birthdayHasNotPassed) age -= 1
  return age >= 13
}

function getLocalDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function AuthPage({
  initialMode = 'sign-in',
  locale,
  onEnterApp,
  onLocaleChange,
  onThemeChange,
  theme,
}: {
  initialMode?: AuthMode
  locale: Locale
  onEnterApp: (asGuest?: boolean) => void
  onLocaleChange: (locale: Locale) => void
  onThemeChange: (theme: Theme) => void
  theme: Theme
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  // React state keeps the selected language, form values, errors, and feedback in sync with the UI.
  const [values, setValues] = useState<FormValues>(initialValues)
  const [errors, setErrors] = useState<FormErrors>({})
  const [showPassword, setShowPassword] = useState(false)
  const [success, setSuccess] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeModal, setActiveModal] = useState<ModalKind | null>(null)

  const copy = getAuthCopy(locale)
  const isRtl = locale === 'AR'
  const isDarkMode = theme === 'dark'
  const wilayas = availableWilayas[locale]
  const closeModal = useCallback(() => setActiveModal(null), [])

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setErrors({})
    setSuccess('')
    setNotice('')
    setShowPassword(false)
  }

  const updateValue = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setSuccess('')
    setNotice('')
  }

  // Check input shape and password strength before either form can show success.
  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {}

    if (mode === 'create-account' && !values.fullName.trim()) {
      nextErrors.fullName = copy.validation.fullName
    }

    if (mode === 'create-account' && !values.username.trim()) {
      nextErrors.username = copy.validation.usernameRequired
    } else if (
      mode === 'create-account' &&
      !/^[a-zA-Z0-9._]{3,20}$/.test(values.username.trim())
    ) {
      nextErrors.username = copy.validation.usernameInvalid
    }

    if (!values.email.trim()) {
      nextErrors.email = copy.validation.emailRequired
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      nextErrors.email = copy.validation.emailInvalid
    }

    if (!values.password) {
      nextErrors.password = copy.validation.passwordRequired
    } else if (
      values.password.length < 8 ||
      !/[A-Z]/.test(values.password) ||
      !/[0-9]/.test(values.password) ||
      !/[^A-Za-z0-9]/.test(values.password)
    ) {
      nextErrors.password = copy.validation.passwordInvalid
    }

    if (mode === 'create-account') {
      if (!values.dateOfBirth) {
        nextErrors.dateOfBirth = copy.validation.dateRequired
      } else if (!isAtLeast13(values.dateOfBirth)) {
        nextErrors.dateOfBirth = copy.validation.ageRestricted
      }

      if (!values.wilaya) {
        nextErrors.wilaya = copy.validation.wilayaRequired
      }

      if (!values.acceptedTerms) {
        nextErrors.acceptedTerms = copy.validation.termsRequired
      }
    }

    return nextErrors
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    setNotice('')

    if (Object.keys(nextErrors).length > 0) {
      setSuccess('')
      return
    }

    setIsSubmitting(true)
    try {
      if (mode === 'create-account') {
        const { data, error } = await supabase.auth.signUp({
          email: values.email.trim(),
          password: values.password,
          options: {
            data: {
              full_name: sanitizeUserInput(values.fullName.trim(), 100),
              username: sanitizeUserInput(values.username.trim(), 20),
              wilaya: values.wilaya,
            },
          },
        })
        if (error) throw error
        if (data.session) {
          onEnterApp()
        } else {
          setSuccess(copy.createAccountSuccess)
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: values.email.trim(),
          password: values.password,
        })
        if (error) throw error
        onEnterApp()
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error))
      setSuccess('')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUnavailableAction = (action: string) => {
    setSuccess('')
    setNotice(copy.unavailable.replace('{action}', action))
  }

  return (
    <div
      className="auth-page flex min-h-dvh w-full max-w-[100vw] flex-col overflow-x-hidden bg-[var(--auth-background)] text-[var(--auth-text-primary)]"
      data-theme={theme}
      dir="ltr"
      lang={locale.toLowerCase()}
    >
      <header
        className="flex w-full items-center justify-between px-6 py-5 lg:px-12"
        dir="ltr"
      >
        <Brand />

        <div className="flex items-center gap-3 sm:gap-5">
          <div
            aria-label={copy.languageLabel}
            className="flex items-center rounded-full border border-[var(--auth-border)] bg-[var(--auth-surface)] p-1"
            role="group"
          >
            {(['EN', 'FR', 'AR'] as const).map((language) => (
              <button
                aria-pressed={locale === language}
                className={`rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  locale === language
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[var(--auth-text-secondary)] hover:text-[var(--auth-text-primary)]'
                }`}
                key={language}
                onClick={() => onLocaleChange(language)}
                type="button"
              >
                {language}
              </button>
            ))}
          </div>

          <button
            aria-label={
              isDarkMode ? copy.switchToLightMode : copy.switchToDarkMode
            }
            className={`grid size-9 place-items-center rounded-full border border-[var(--auth-border)] bg-[var(--auth-surface)] text-[var(--auth-text-secondary)] transition hover:text-[#3B82F6] ${animatedButtonClass}`}
            onClick={() => onThemeChange(isDarkMode ? 'light' : 'dark')}
            title={isDarkMode ? copy.switchToLightMode : copy.switchToDarkMode}
            type="button"
          >
            {isDarkMode ? (
              <Sun aria-hidden="true" size={17} />
            ) : (
              <Moon aria-hidden="true" size={17} />
            )}
          </button>

          <button
            className={`inline-flex items-center gap-2 text-sm text-[var(--auth-text-secondary)] transition hover:text-[var(--auth-text-primary)] ${animatedButtonClass}`}
            dir="auto"
            onClick={() => setActiveModal('support')}
            type="button"
          >
            <Headset aria-hidden="true" size={17} />
            <span className="hidden sm:inline">{copy.support}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto grid w-full flex-1 lg:grid-cols-2" dir="ltr">
        <section className="hidden flex-col justify-center px-10 py-8 lg:flex xl:px-20">
          <div className="max-w-xl">
            <p
              className={`mb-5 text-xs font-semibold tracking-[0.18em] text-[var(--auth-text-secondary)] ${isRtl ? 'text-right' : 'text-left'}`}
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              {copy.madeForTunisia}
            </p>
            <h1
              className={`text-4xl font-semibold leading-tight tracking-tight xl:text-5xl ${isRtl ? 'text-right' : 'text-left'}`}
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              {copy.headline}
            </h1>

            <ul className="mt-10 space-y-5">
              {copy.features.map((feature, index) => {
                const Icon = featureIcons[index]

                return (
                  <motion.li
                    className="flex items-start gap-4 rounded-2xl p-3 transition-colors hover:bg-[var(--auth-hover-surface)]"
                    key={feature.title}
                    transition={{ duration: 0.18 }}
                    whileHover={{ y: -4 }}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#3B82F6]/10 text-[#3B82F6]">
                      <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
                    </span>
                    <div
                      className={isRtl ? 'text-right' : 'text-left'}
                      dir={isRtl ? 'rtl' : 'ltr'}
                    >
                      <h2 className="text-sm font-semibold text-[var(--auth-text-primary)]">
                        {feature.title}
                      </h2>
                      <p className="mt-1 text-sm leading-6 text-[var(--auth-text-secondary)]">
                        {feature.description}
                      </p>
                    </div>
                  </motion.li>
                )
              })}
            </ul>
          </div>
        </section>

        <section
          className="flex items-center justify-center px-5 py-5 sm:px-8"
          dir="ltr"
        >
          <div className="w-full max-w-xl">
            <p
              className={`mb-4 text-sm text-[var(--auth-text-secondary)] lg:hidden ${isRtl ? 'text-right' : 'text-center'}`}
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              {copy.mobileIntro}
            </p>

            {/* Tailwind grid, spacing, and max-width utilities keep the card centered and compact. */}
            <div className="rounded-2xl border border-[var(--auth-border)] bg-[var(--auth-surface)] p-5 shadow-2xl shadow-black/20 sm:p-7">
              <div
                aria-label={copy.authOptionsLabel}
                className="grid grid-cols-2 rounded-xl border border-[var(--auth-border)] bg-[var(--auth-inset)] p-1"
                role="tablist"
              >
                <button
                  aria-selected={mode === 'sign-in'}
                  className={`rounded-lg px-2 py-2.5 text-xs font-medium transition-all hover:scale-[1.01] active:scale-[0.99] sm:text-sm ${
                    mode === 'sign-in'
                      ? 'bg-[#3B82F6] text-white'
                      : 'text-[var(--auth-text-secondary)] hover:text-[var(--auth-text-primary)]'
                  }`}
                  onClick={() => changeMode('sign-in')}
                  role="tab"
                  dir={isRtl ? 'rtl' : 'ltr'}
                  type="button"
                >
                  {copy.signInTab}
                </button>
                <button
                  aria-selected={mode === 'create-account'}
                  className={`rounded-lg px-2 py-2.5 text-xs font-medium transition-all hover:scale-[1.01] active:scale-[0.99] sm:text-sm ${
                    mode === 'create-account'
                      ? 'bg-[#3B82F6] text-white'
                      : 'text-[var(--auth-text-secondary)] hover:text-[var(--auth-text-primary)]'
                  }`}
                  onClick={() => changeMode('create-account')}
                  role="tab"
                  dir={isRtl ? 'rtl' : 'ltr'}
                  type="button"
                >
                  {copy.createAccountTab}
                </button>
              </div>

              {/* AnimatePresence lets the current form finish its exit before the next tab enters. */}
              <AnimatePresence initial={false} mode="wait">
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  initial={{ opacity: 0, y: 8 }}
                  key={mode}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                  <div
                    className={`mb-5 mt-5 ${isRtl ? 'text-right' : 'text-left'}`}
                    dir={isRtl ? 'rtl' : 'ltr'}
                  >
                    <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                      {mode === 'sign-in'
                        ? copy.signInTitle
                        : copy.createAccountTitle}
                    </h2>
                    <p className="mt-1.5 text-sm text-[var(--auth-text-secondary)]">
                      {mode === 'sign-in'
                        ? copy.signInDescription
                        : copy.createAccountDescription}
                    </p>
                  </div>

                  {success && (
                    <div
                      className="mb-4 rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-4 py-3 text-sm text-[var(--auth-text-primary)]"
                      role="status"
                      dir={isRtl ? 'rtl' : 'ltr'}
                    >
                      {success}
                    </div>
                  )}
                  {notice && (
                    <div
                      className="mb-4 rounded-xl border border-[var(--auth-border)] bg-[var(--auth-inset)] px-4 py-3 text-sm text-[var(--auth-text-secondary)]"
                      role="status"
                      dir={isRtl ? 'rtl' : 'ltr'}
                    >
                      {notice}
                    </div>
                  )}

                  <form
                    className="grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2"
                    noValidate
                    onSubmit={handleSubmit}
                  >
                    {mode === 'create-account' && (
                      <>
                        <div dir={isRtl ? 'rtl' : 'ltr'}>
                          <label className={labelClass} htmlFor="fullName">
                            {copy.fullName}
                          </label>
                          <div className={fieldShellClass}>
                            <input
                              autoComplete="name"
                              aria-describedby={
                                errors.fullName ? 'fullName-error' : undefined
                              }
                              aria-invalid={Boolean(errors.fullName)}
                              className={fieldControlClass}
                              dir={isRtl ? 'rtl' : 'ltr'}
                              id="fullName"
                              onChange={(event) =>
                                updateValue('fullName', sanitizeUserInput(event.target.value, 100))
                              }
                              placeholder={copy.fullNamePlaceholder}
                              value={values.fullName}
                            />
                          </div>
                          <FieldError
                            id="fullName-error"
                            message={errors.fullName}
                          />
                        </div>

                        <div dir={isRtl ? 'rtl' : 'ltr'}>
                          <label className={labelClass} htmlFor="username">
                            {copy.username}
                          </label>
                          <div className={fieldShellClass}>
                            <input
                              autoComplete="username"
                              aria-describedby={
                                errors.username ? 'username-error' : undefined
                              }
                              aria-invalid={Boolean(errors.username)}
                              className={fieldControlClass}
                              dir="ltr"
                              id="username"
                              onChange={(event) =>
                                updateValue('username', sanitizeUserInput(event.target.value, 20))
                              }
                              placeholder={copy.usernamePlaceholder}
                              value={values.username}
                            />
                          </div>
                          <FieldError
                            id="username-error"
                            message={errors.username}
                          />
                        </div>
                      </>
                    )}

                    <div
                      className={`sm:col-span-2 ${isRtl ? 'text-right' : 'text-left'}`}
                      dir={isRtl ? 'rtl' : 'ltr'}
                    >
                      <label className={labelClass} htmlFor="email">
                        {copy.email}
                      </label>
                      <div className={fieldShellClass}>
                        <input
                          autoComplete="email"
                          aria-describedby={errors.email ? 'email-error' : undefined}
                          aria-invalid={Boolean(errors.email)}
                          className={fieldControlClass}
                          dir="ltr"
                          id="email"
                          onChange={(event) =>
                            updateValue('email', sanitizeUserInput(event.target.value, 254))
                          }
                          placeholder={copy.emailPlaceholder}
                          type="email"
                          value={values.email}
                        />
                      </div>
                      <FieldError id="email-error" message={errors.email} />
                    </div>

                    <div
                      className="sm:col-span-2"
                      dir={isRtl ? 'rtl' : 'ltr'}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <label className={labelClass} htmlFor="password">
                          {copy.password}
                        </label>
                        {mode === 'sign-in' && (
                          <button
                            className="text-xs text-[var(--auth-text-secondary)] transition hover:text-[#3B82F6]"
                            onClick={() =>
                              handleUnavailableAction(copy.passwordReset)
                            }
                            type="button"
                          >
                            {copy.forgotPassword}
                          </button>
                        )}
                      </div>
                      <div className={fieldShellClass}>
                        <input
                          autoComplete={
                            mode === 'sign-in'
                              ? 'current-password'
                              : 'new-password'
                          }
                          aria-describedby={
                            errors.password ? 'password-error' : undefined
                          }
                          aria-invalid={Boolean(errors.password)}
                          className={`${fieldControlClass} pr-1`}
                          dir="ltr"
                          id="password"
                          onChange={(event) =>
                            updateValue('password', event.target.value)
                          }
                          placeholder={copy.passwordPlaceholder}
                          type={showPassword ? 'text' : 'password'}
                          value={values.password}
                        />
                        <button
                          aria-label={
                            showPassword ? copy.hidePassword : copy.showPassword
                          }
                          aria-pressed={showPassword}
                          className="grid min-h-11 w-11 shrink-0 place-items-center text-[var(--auth-text-secondary)] transition hover:text-[var(--auth-text-primary)]"
                          onClick={() =>
                            setShowPassword((visible) => !visible)
                          }
                          type="button"
                        >
                          {showPassword ? (
                            <EyeOff aria-hidden="true" size={18} />
                          ) : (
                            <Eye aria-hidden="true" size={18} />
                          )}
                        </button>
                      </div>
                      <FieldError id="password-error" message={errors.password} />
                      <p className="mt-1 text-[11px] leading-4 text-[var(--auth-text-secondary)]">
                        {copy.passwordHint}
                      </p>
                    </div>

                    {mode === 'create-account' && (
                      <>
                        <div dir={isRtl ? 'rtl' : 'ltr'}>
                          <label className={labelClass} htmlFor="dateOfBirth">
                            {copy.dateOfBirth}
                          </label>
                          <div className={fieldShellClass}>
                            <input
                              autoComplete="bday"
                              aria-describedby={
                                errors.dateOfBirth ? 'dateOfBirth-error' : undefined
                              }
                              aria-invalid={Boolean(errors.dateOfBirth)}
                              className={fieldControlClass}
                              dir={isRtl ? 'rtl' : 'ltr'}
                              id="dateOfBirth"
                              lang={locale.toLowerCase()}
                              max={getLocalDateInputValue(new Date())}
                              onChange={(event) =>
                                updateValue('dateOfBirth', event.target.value)
                              }
                              type="date"
                              value={values.dateOfBirth}
                            />
                          </div>
                          <FieldError
                            id="dateOfBirth-error"
                            message={errors.dateOfBirth}
                          />
                        </div>

                        <div dir={isRtl ? 'rtl' : 'ltr'}>
                          <label className={labelClass} htmlFor="wilaya">
                            {copy.wilaya}
                          </label>
                          <div className={fieldShellClass}>
                            <select
                              aria-describedby={
                                errors.wilaya ? 'wilaya-error' : undefined
                              }
                              aria-invalid={Boolean(errors.wilaya)}
                              className={`${fieldControlClass} appearance-none`}
                              id="wilaya"
                              onChange={(event) =>
                                updateValue('wilaya', event.target.value)
                              }
                              value={values.wilaya}
                            >
                              <option
                                className="bg-[var(--auth-surface)]"
                                value=""
                              >
                                {copy.selectWilaya}
                              </option>
                              {wilayas.map((wilaya) => (
                                <option
                                  className="bg-[var(--auth-surface)]"
                                  key={wilaya.value}
                                  value={wilaya.value}
                                >
                                  {wilaya.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <FieldError id="wilaya-error" message={errors.wilaya} />
                        </div>

                        <div
                          className="sm:col-span-2"
                          dir={isRtl ? 'rtl' : 'ltr'}
                        >
                          <div
                            className={`flex items-start gap-3 ${isRtl ? 'text-right' : 'text-left'}`}
                            dir={isRtl ? 'rtl' : 'ltr'}
                          >
                            <input
                              aria-describedby={
                                errors.acceptedTerms ? 'terms-error' : undefined
                              }
                              aria-invalid={Boolean(errors.acceptedTerms)}
                              checked={values.acceptedTerms}
                              className="mt-0.5 size-4 shrink-0 accent-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30"
                              id="acceptedTerms"
                              onChange={(event) =>
                                updateValue(
                                  'acceptedTerms',
                                  event.target.checked,
                                )
                              }
                              type="checkbox"
                            />
                            <div className="text-xs leading-5 text-[var(--auth-text-secondary)]">
                              <label htmlFor="acceptedTerms">
                                {copy.agreePrefix}{' '}
                              </label>
                              <button
                                className="text-[var(--auth-text-primary)] underline decoration-[var(--auth-border-strong)] underline-offset-2 hover:text-[#3B82F6]"
                                onClick={() => setActiveModal('terms')}
                                type="button"
                              >
                                {copy.terms}
                              </button>{' '}
                              {copy.agreeJoin}{' '}
                              <button
                                className="text-[var(--auth-text-primary)] underline decoration-[var(--auth-border-strong)] underline-offset-2 hover:text-[#3B82F6]"
                                onClick={() => setActiveModal('privacy')}
                                type="button"
                              >
                                {copy.privacy}
                              </button>
                              {copy.agreeSuffix}
                            </div>
                          </div>
                          <FieldError
                            id="terms-error"
                            message={errors.acceptedTerms}
                          />
                        </div>
                      </>
                    )}

                    <motion.button
                      className={`mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-3 text-sm font-semibold text-white hover:bg-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] sm:col-span-2 ${animatedButtonClass}`}
                      disabled={isSubmitting}
                      type="submit"
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      dir={isRtl ? 'rtl' : 'ltr'}
                    >
                      {mode === 'sign-in'
                        ? copy.signInButton
                        : copy.createAccountButton}
                      <ArrowRight
                        aria-hidden="true"
                        className={isRtl ? 'rotate-180' : undefined}
                        size={17}
                      />
                    </motion.button>
                  </form>

                  {mode === 'sign-in' && (
                    <>
                      <div className="my-4 flex items-center gap-4">
                        <span className="h-px flex-1 bg-[var(--auth-border)]" />
                        <span className="text-xs text-[var(--auth-text-secondary)]">
                          {copy.or}
                        </span>
                        <span className="h-px flex-1 bg-[var(--auth-border)]" />
                      </div>
                      <motion.button
                        className={`flex w-full items-center justify-center gap-3 rounded-xl border border-[var(--auth-border)] bg-[var(--auth-surface)] px-4 py-2.5 text-sm font-medium text-[var(--auth-text-primary)] hover:border-[var(--auth-border-strong)] hover:bg-[var(--auth-inset)] ${animatedButtonClass}`}
                        onClick={() =>
                          handleUnavailableAction(copy.googleSignIn)
                        }
                        type="button"
                        dir={isRtl ? 'rtl' : 'ltr'}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                      >
                        <span
                          aria-hidden="true"
                          className="text-base font-semibold text-[#3B82F6]"
                        >
                          G
                        </span>
                        {copy.continueGoogle}
                      </motion.button>
                      <button
                        className={`mt-2 w-full py-2 text-sm font-medium text-[var(--auth-text-secondary)] transition hover:text-[#3B82F6] ${animatedButtonClass}`}
                        disabled={isSubmitting}
                        onClick={() => onEnterApp(true)}
                        type="button"
                        dir={isRtl ? 'rtl' : 'ltr'}
                      >
                        {copy.browseGuest}
                      </button>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>
      </main>

      <footer
        className="flex flex-col gap-3 border-t border-[var(--auth-border)] px-6 py-4 text-xs text-[var(--auth-text-secondary)] sm:flex-row sm:items-center sm:justify-between lg:px-12"
        dir="ltr"
      >
        <p dir="ltr">
          © 2026 Nextera. Powered by Mouhib Yahyaoui
        </p>
        <nav
          aria-label={copy.help}
          className="flex flex-wrap items-center gap-x-5 gap-y-2"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <FooterButton onClick={() => setActiveModal('support')}>
            {copy.help}
          </FooterButton>
          <FooterButton onClick={() => setActiveModal('terms')}>
            {copy.terms}
          </FooterButton>
          <FooterButton onClick={() => setActiveModal('privacy')}>
            {copy.privacy}
          </FooterButton>
        </nav>
      </footer>

      <AnimatePresence>
        {activeModal && (
          <InfoModal
            content={copy.modals[activeModal]}
            kind={activeModal}
            onClose={closeModal}
            closeLabel={copy.close}
            isRtl={isRtl}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function Brand() {
  return (
    <a
      aria-label="Nextera"
      className="inline-flex text-2xl font-bold tracking-tight text-[var(--auth-text-primary)]"
      href="/"
    >
      Nextera<span className="text-[#3B82F6]">.</span>
    </a>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null

  return (
    <p className="mt-1 text-xs text-red-400" id={id} role="alert">
      {message}
    </p>
  )
}

function FooterButton({
  children,
  onClick,
}: {
  children: string
  onClick: () => void
}) {
  return (
    <button
      className="transition-colors hover:text-[var(--auth-text-primary)]"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  )
}

function InfoModal({
  content,
  kind,
  onClose,
  closeLabel,
  isRtl,
}: {
  content: ModalContent
  kind: ModalKind
  onClose: () => void
  closeLabel: string
  isRtl: boolean
}) {
  const dialogRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) {
        event.preventDefault()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [onClose])

  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      onClick={onClose}
      role="presentation"
      transition={{ duration: 0.18 }}
    >
      <motion.section
        animate={{ opacity: 1, y: 0, scale: 1 }}
        aria-labelledby={`modal-title-${kind}`}
        aria-modal="true"
        className="my-auto max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--auth-border)] bg-[var(--auth-surface)] shadow-2xl shadow-black/50"
        exit={{ opacity: 0, y: 8, scale: 0.99 }}
        initial={{ opacity: 0, y: 8, scale: 0.99 }}
        onClick={(event) => event.stopPropagation()}
        ref={dialogRef}
        role="dialog"
        dir={isRtl ? 'rtl' : 'ltr'}
        tabIndex={-1}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[var(--auth-border)] bg-[var(--auth-surface)]/95 px-5 py-4 backdrop-blur sm:px-7">
          <h2
            className="pt-1 text-xl font-semibold text-[var(--auth-text-primary)]"
            id={`modal-title-${kind}`}
          >
            {content.title}
          </h2>
          <button
            aria-label={closeLabel}
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--auth-border)] text-[var(--auth-text-secondary)] transition hover:bg-[var(--auth-hover-surface)] hover:text-[var(--auth-text-primary)]"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <div className="space-y-6 px-5 py-5 sm:px-7 sm:py-6">
          <p className="text-sm leading-6 text-[var(--auth-text-secondary)]">
            {content.intro}
          </p>

          {content.draftNote && (
            <p className="rounded-xl border border-[#3B82F6]/25 bg-[#3B82F6]/10 px-4 py-3 text-xs leading-5 text-[var(--auth-text-primary)]">
              {content.draftNote}
            </p>
          )}

          {content.contactLabel && (
            <a
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--auth-border)] bg-[var(--auth-inset)] px-4 py-3 text-sm transition hover:border-[#3B82F6]/50"
              href="mailto:support@nextera.tn"
            >
              <span className="text-[var(--auth-text-secondary)]">
                {content.contactLabel}
              </span>
              <span
                className="font-medium text-[var(--auth-text-primary)]"
                dir="ltr"
              >
                support@nextera.tn
              </span>
            </a>
          )}

          <div className="space-y-5">
            {content.sections.map((section) => (
              <section key={section.heading}>
                <h3 className="text-sm font-semibold text-[var(--auth-text-primary)]">
                  {section.heading}
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[var(--auth-text-secondary)]">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </div>
      </motion.section>
    </motion.div>
  )
}

export default AuthPage
