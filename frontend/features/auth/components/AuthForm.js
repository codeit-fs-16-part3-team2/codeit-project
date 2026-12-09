import Link from 'next/link'
import styles from './AuthForm.module.scss'

const copy = {
  login: {
    title: '로그인',
    submit: '로그인',
    pending: '로그인 중...',
    prompt: '최애의 포토가 처음이신가요?',
    link: '회원가입하기',
    href: '/signup',
  },
  signup: {
    title: '회원가입',
    submit: '가입하기',
    pending: '가입 중...',
    prompt: '이미 최애의포토 회원이신가요?',
    link: '로그인하기',
    href: '/login',
  },
}

export default function AuthForm({ mode, onSubmit, isLoading, errorMessage, children }) {
  const { title, submit, pending, prompt, link, href } = copy[mode]

  return (
    <main className={styles.page} data-auth-mode={mode}>
      <div className={styles.content}>
        <h1 className={styles.screenReaderText}>{title}</h1>
        <Link href="/" className={styles.brand} aria-label="최애의포토 홈">
          최애<span>의</span>포토
        </Link>

        <form onSubmit={onSubmit} noValidate>
          <div className={styles.fields}>{children}</div>
          {errorMessage && <p className={styles.error} role="alert">{errorMessage}</p>}
          <button className={styles.submit} type="submit" disabled={isLoading}>
            {isLoading ? pending : submit}
          </button>
        </form>

        <p className={styles.footer}>
          {prompt} <Link href={href}>{link}</Link>
        </p>
      </div>
    </main>
  )
}
