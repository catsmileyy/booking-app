import { useEffect, useState, type FormEvent } from 'react'
import type {
  CreateManagedAccountRequest,
  ManagedAccountRole,
  UpdateManagedAccountRequest,
  User,
} from '../api/types'
import { api } from '../api/client'
import {
  meetsPasswordPolicy,
  PASSWORD_POLICY_MESSAGE,
} from '../auth/password-policy'
import { useAuth } from '../auth/useAuth'
import { EmptyState, ErrorState, LoadingState } from '../components/States'

interface AccountFormValues {
  name: string
  email: string
  username: string
  password: string
  role: ManagedAccountRole
}

type AccountRoleFilter = 'ALL' | ManagedAccountRole

type AccountsLoadState =
  | { key: string; status: 'success'; accounts: User[] }
  | { key: string; status: 'error'; message: string }

const EMPTY_FORM: AccountFormValues = {
  name: '',
  email: '',
  username: '',
  password: '',
  role: 'STAFF',
}

const ROLE_LABELS: Record<ManagedAccountRole, string> = {
  CUSTOMER: 'Customer',
  STAFF: 'Staff',
  ADMIN: 'Administrator',
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.'
}

function toFormValues(account: User): AccountFormValues {
  return {
    name: account.name ?? '',
    email: account.email ?? '',
    username: account.username,
    password: '',
    role: account.role,
  }
}

function matchesSearch(account: User, search: string) {
  const query = search.trim().toLocaleLowerCase()
  if (!query) return true

  return [
    String(account.id),
    account.name ?? '',
    account.email ?? '',
    account.username,
  ].some((value) => value.toLocaleLowerCase().includes(query))
}

export function AdminAccountsPage() {
  const { accessToken, updateUser, user } = useAuth()
  const [retry, setRetry] = useState(0)
  const [accountsState, setAccountsState] =
    useState<AccountsLoadState | null>(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<AccountRoleFilter>('ALL')
  const [form, setForm] = useState<AccountFormValues>(EMPTY_FORM)
  const [editingAccountId, setEditingAccountId] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deletingAccountId, setDeletingAccountId] = useState<number | null>(
    null,
  )

  const requestKey = `${accessToken ?? ''}:${retry}`
  const currentState =
    accountsState?.key === requestKey
      ? accountsState
      : accessToken
        ? { status: 'loading' as const }
        : {
            status: 'error' as const,
            message: 'Your session has expired. Please sign in again.',
          }

  useEffect(() => {
    if (!accessToken) return

    const controller = new AbortController()
    let active = true
    const key = requestKey

    api
      .getAccounts(accessToken, undefined, controller.signal)
      .then((accounts) => {
        if (active) {
          setAccountsState({ key, status: 'success', accounts })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setAccountsState({
            key,
            status: 'error',
            message: getErrorMessage(error),
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, requestKey])

  const managedAccounts =
    currentState.status === 'success'
      ? [...currentState.accounts]
          .sort((first, second) =>
            first.username.localeCompare(second.username),
          )
      : []
  const visibleAccounts = managedAccounts.filter(
    (account) =>
      matchesSearch(account, search) &&
      (roleFilter === 'ALL' || account.role === roleFilter),
  )

  function updateForm<Field extends keyof AccountFormValues>(
    field: Field,
    value: AccountFormValues[Field],
  ) {
    setForm((current) => ({ ...current, [field]: value }))
    setValidationError(null)
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingAccountId(null)
    setFormError(null)
    setValidationError(null)
  }

  function updateLoadedAccounts(update: (accounts: User[]) => User[]) {
    if (currentState.status === 'success') {
      setAccountsState({
        key: requestKey,
        status: 'success',
        accounts: update(currentState.accounts),
      })
    } else {
      setRetry((attempt) => attempt + 1)
    }
  }

  function editAccount(account: User) {
    setEditingAccountId(account.id)
    setForm(toFormValues(account))
    setFormError(null)
    setValidationError(null)
    setNotice(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setValidationError(null)
    setNotice(null)

    if (!accessToken) {
      setFormError('Your session has expired. Please sign in again.')
      return
    }

    const name = form.name.trim()
    const email = form.email.trim()
    const username = form.username.trim()
    if (editingAccountId === null && !name) {
      setValidationError('Enter a full name for the new account.')
      return
    }
    if (editingAccountId === null && !email) {
      setValidationError('Enter an email address for the new account.')
      return
    }
    const emailInput = event.currentTarget.querySelector<HTMLInputElement>(
      '#managed-account-email',
    )
    if (email && emailInput?.validity.typeMismatch) {
      setValidationError('Enter a valid email address.')
      return
    }
    if (!username) {
      setValidationError('Enter a username.')
      return
    }
    if (editingAccountId === null && form.password.length === 0) {
      setValidationError('A password is required for a new account.')
      return
    }
    if (form.password && !meetsPasswordPolicy(form.password)) {
      setValidationError(PASSWORD_POLICY_MESSAGE)
      return
    }

    const existingAccount =
      editingAccountId === null
        ? null
        : managedAccounts.find((account) => account.id === editingAccountId)
    if (editingAccountId !== null && !existingAccount) {
      setFormError('This account is no longer available. Reload the list.')
      return
    }
    if (existingAccount?.name && !name) {
      setValidationError('Name cannot be blank.')
      return
    }
    if (existingAccount?.email && !email) {
      setValidationError('Email cannot be blank.')
      return
    }

    setIsSaving(true)
    try {
      if (editingAccountId === null) {
        const account: CreateManagedAccountRequest = {
          name,
          email,
          username,
          password: form.password,
          role: form.role,
        }
        const createdAccount = await api.createManagedAccount(
          accessToken,
          account,
        )
        updateLoadedAccounts((accounts) =>
          [...accounts, createdAccount].sort((first, second) =>
            first.username.localeCompare(second.username),
          ),
        )
        setNotice(`${createdAccount.username} has been created.`)
      } else {
        if (!existingAccount) {
          setFormError('This account is no longer available. Reload the list.')
          return
        }

        const changes: UpdateManagedAccountRequest = {}
        if (name && name !== (existingAccount?.name ?? '')) {
          changes.name = name
        }
        if (email && email !== (existingAccount?.email ?? '')) {
          changes.email = email
        }
        if (username !== existingAccount.username) {
          changes.username = username
        }
        if (form.role !== existingAccount.role) changes.role = form.role
        if (form.password) changes.password = form.password

        if (Object.keys(changes).length === 0) {
          setFormError('Make a change before saving this account.')
          return
        }

        const updatedAccount = await api.updateManagedAccount(
          accessToken,
          editingAccountId,
          changes,
        )
        updateLoadedAccounts((accounts) =>
          accounts.map((account) =>
            account.id === updatedAccount.id ? updatedAccount : account,
          ),
        )
        if (updatedAccount.id === user?.id) updateUser(updatedAccount)
        setNotice(`${updatedAccount.username} has been updated.`)
      }

      resetForm()
    } catch (error: unknown) {
      setFormError(getErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteAccount(accountId: number) {
    if (!accessToken) {
      setDeleteError('Your session has expired. Please sign in again.')
      return
    }

    setDeletingAccountId(accountId)
    setDeleteError(null)
    setNotice(null)
    try {
      await api.deleteManagedAccount(accessToken, accountId)
      updateLoadedAccounts((accounts) =>
        accounts.filter((account) => account.id !== accountId),
      )
      setPendingDeleteId(null)
      setNotice('The account has been deleted.')
      if (editingAccountId === accountId) resetForm()
    } catch (error: unknown) {
      setDeleteError(getErrorMessage(error))
    } finally {
      setDeletingAccountId(null)
    }
  }

  return (
    <div className="admin-accounts-page">
      <header className="room-management-heading">
        <div>
          <p className="eyebrow">ADMIN WORKSPACE</p>
          <h1>Account management</h1>
          <p>
            Manage customer, staff, and administrator accounts and roles.
          </p>
        </div>
        <span className="room-management-count">
          {managedAccounts.length}{' '}
          {managedAccounts.length === 1 ? 'account' : 'accounts'}
        </span>
      </header>

      {notice && (
        <p className="room-management-notice" role="status">
          {notice}
        </p>
      )}

      <div className="admin-accounts-layout">
        <section
          className="room-management-card admin-accounts-list"
          aria-labelledby="accounts-title"
        >
          <div className="room-management-card-heading admin-accounts-toolbar">
            <div>
              <p className="card-kicker">ACCESS CONTROL</p>
              <h2 id="accounts-title">All accounts</h2>
            </div>
            <div className="admin-account-filters">
              <label>
                <span className="sr-only">Search accounts</span>
                <input
                  type="search"
                  placeholder="Search accounts"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <label>
                <span className="sr-only">Filter by role</span>
                <select
                  value={roleFilter}
                  onChange={(event) => {
                    const selectedRole = event.target.value
                    if (
                      selectedRole === 'ALL' ||
                      selectedRole === 'CUSTOMER' ||
                      selectedRole === 'STAFF' ||
                      selectedRole === 'ADMIN'
                    ) {
                      setRoleFilter(selectedRole)
                    }
                  }}
                >
                  <option value="ALL">All roles</option>
                  <option value="CUSTOMER">Customer</option>
                  <option value="STAFF">Staff</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </label>
            </div>
          </div>

          {currentState.status === 'loading' && (
            <LoadingState label="Loading accounts" />
          )}
          {currentState.status === 'error' && (
            <ErrorState message={currentState.message}>
              <button
                className="secondary-button"
                type="button"
                onClick={() => setRetry((attempt) => attempt + 1)}
              >
                Try again
              </button>
            </ErrorState>
          )}
          {currentState.status === 'success' &&
            managedAccounts.length === 0 && (
              <EmptyState
                title="No accounts yet"
                message="Create a customer, staff, or administrator account with the form."
              />
            )}
          {currentState.status === 'success' &&
            managedAccounts.length > 0 &&
            visibleAccounts.length === 0 && (
              <EmptyState
                title="No matching accounts"
                message="Try a different search or role filter."
              />
            )}
          {currentState.status === 'success' && visibleAccounts.length > 0 && (
            <div className="admin-accounts-table-scroll">
              <table className="admin-accounts-table">
                <thead>
                  <tr>
                    <th scope="col">Account</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleAccounts.map((account) => (
                    <tr key={account.id}>
                      <th scope="row">
                        <strong>{account.name || account.username}</strong>
                        <span className="admin-account-secondary">
                          @{account.username} · #{account.id}
                        </span>
                      </th>
                      <td>{account.email || '—'}</td>
                      <td>
                        <span
                          className={`admin-role-badge admin-role-${account.role.toLowerCase()}`}
                        >
                          {ROLE_LABELS[account.role]}
                        </span>
                      </td>
                      <td className="admin-account-actions">
                        {pendingDeleteId === account.id ? (
                          <div className="admin-account-confirmation">
                            <span>
                              Delete {account.username}? This cannot be undone.
                            </span>
                            {deleteError && (
                              <span className="form-error" role="alert">
                                {deleteError}
                              </span>
                            )}
                            <div>
                              <button
                                className="admin-account-action"
                                type="button"
                                disabled={deletingAccountId === account.id}
                                onClick={() => {
                                  setPendingDeleteId(null)
                                  setDeleteError(null)
                                }}
                              >
                                Keep
                              </button>
                              <button
                                className="admin-account-action admin-account-action-danger"
                                type="button"
                                disabled={deletingAccountId === account.id}
                                onClick={() => void deleteAccount(account.id)}
                              >
                                {deletingAccountId === account.id
                                  ? 'Deleting…'
                                  : 'Confirm delete'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="admin-account-action-group">
                            <button
                              className="admin-account-action"
                              type="button"
                              disabled={
                                isSaving || deletingAccountId !== null
                              }
                              onClick={() => editAccount(account)}
                            >
                              Edit
                            </button>
                            {account.id === user?.id ? (
                              <span className="admin-account-self-note">
                                You cannot delete your own account.
                              </span>
                            ) : (
                              <button
                                className="admin-account-action admin-account-action-danger"
                                type="button"
                                disabled={
                                  isSaving || deletingAccountId !== null
                                }
                                onClick={() => {
                                  setPendingDeleteId(account.id)
                                  setDeleteError(null)
                                }}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section
          className="room-management-card admin-account-form-card"
          aria-labelledby="account-form-title"
        >
          <div className="room-management-card-heading">
            <div>
              <p className="card-kicker">
                {editingAccountId === null
                  ? 'NEW ACCOUNT'
                  : `EDITING ACCOUNT #${editingAccountId}`}
              </p>
              <h2 id="account-form-title">
                {editingAccountId === null
                  ? 'Create account'
                  : 'Update account'}
              </h2>
            </div>
            {editingAccountId !== null && (
              <button
                className="admin-account-action"
                type="button"
                disabled={isSaving}
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>

          <form
            className="room-management-form admin-account-form"
            noValidate
            onSubmit={handleSubmit}
          >
            <label htmlFor="managed-account-name">Full name</label>
            <input
              id="managed-account-name"
              maxLength={150}
              required={editingAccountId === null}
              value={form.name}
              onChange={(event) => updateForm('name', event.target.value)}
            />

            <label htmlFor="managed-account-email">Email</label>
            <input
              id="managed-account-email"
              type="email"
              maxLength={255}
              required={editingAccountId === null}
              value={form.email}
              onChange={(event) => updateForm('email', event.target.value)}
            />

            <label htmlFor="managed-account-username">Username</label>
            <input
              id="managed-account-username"
              maxLength={100}
              required
              value={form.username}
              onChange={(event) => updateForm('username', event.target.value)}
            />

            <label htmlFor="managed-account-role">Role</label>
            <select
              id="managed-account-role"
              required
              disabled={
                editingAccountId !== null && editingAccountId === user?.id
              }
              value={form.role}
              onChange={(event) => {
                const selectedRole = event.target.value
                if (
                  selectedRole === 'CUSTOMER' ||
                  selectedRole === 'STAFF' ||
                  selectedRole === 'ADMIN'
                ) {
                  updateForm('role', selectedRole)
                }
              }}
            >
              <option value="CUSTOMER">Customer</option>
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Administrator</option>
            </select>
            {editingAccountId !== null && editingAccountId === user?.id && (
              <small>You cannot change your own role.</small>
            )}

            <label htmlFor="managed-account-password">
              {editingAccountId === null ? 'Password' : 'New password'}
            </label>
            <input
              id="managed-account-password"
              type="password"
              autoComplete="new-password"
              aria-describedby={
                editingAccountId === null
                  ? undefined
                  : 'managed-account-password-help'
              }
              aria-required={editingAccountId === null}
              value={form.password}
              onChange={(event) => {
                updateForm('password', event.target.value)
              }}
            />
            {editingAccountId !== null && (
              <small id="managed-account-password-help">
                Leave blank to keep the current password.
              </small>
            )}

            {validationError && (
              <p
                className="account-validation-alert"
                id="managed-account-validation-error"
                role="alert"
              >
                {validationError}
              </p>
            )}

            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}

            <button
              className="primary-button room-form-submit"
              type="submit"
              disabled={isSaving || !accessToken}
            >
              {isSaving
                ? 'Saving account…'
                : editingAccountId === null
                  ? 'Create account'
                  : 'Save account'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
