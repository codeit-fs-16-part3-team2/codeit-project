'use client'

import { useState } from 'react'
import styles from './AuthForm.module.scss'

export default function AuthField({ name, label, type, autoComplete, placeholder, value, onChange }) {
  const [isVisible, setIsVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className={styles.field}>
      <label htmlFor={name}>{label}</label>
      <div className={styles.inputWrap}>
        <input
          id={name}
          name={name}
          className={isPassword ? styles.passwordInput : styles.input}
          type={isPassword && isVisible ? 'text' : type}
          autoComplete={autoComplete}
          spellCheck={isPassword ? false : undefined}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />

        {isPassword && (
          <button
            type="button"
            className={styles.visibility}
            aria-label={label + (isVisible ? ' 숨기기' : ' 보기')}
            aria-controls={name}
            onClick={() => setIsVisible(!isVisible)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {isVisible ? (
                <>
                  <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" />
                  <circle cx="12" cy="12" r="2.5" />
                </>
              ) : (
                <>
                  <path d="M3 3l18 18M5.6 8.1A16.3 16.3 0 0 0 2 12s3.6 6 10 6a11.4 11.4 0 0 0 4.4-.9M9 6.5a11 11 0 0 1 3-.5c6.4 0 10 6 10 6a16 16 0 0 1-3 3.4M10.2 10.2a2.5 2.5 0 0 0 3.6 3.6" />
                </>
              )}
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
