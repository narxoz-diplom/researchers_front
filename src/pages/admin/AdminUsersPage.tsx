import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Check, Copy, FileText, MailCheck, MailWarning, Search, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { PasswordInput } from '@/components/ui/password-input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/shared/ui/PageHeader'
import { ErrorState } from '@/shared/ui/ErrorState'
import { RoleBadge } from '@/shared/ui/RoleBadge'
import { api, extractApiError } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type { User, Role, Meta } from '@/shared/types'

interface EditUserForm {
  fullName: string
  email: string
}

interface ResetPasswordForm {
  newPassword: string
  confirmPassword: string
}

interface CreateUserForm {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  role: Role
}

export function AdminUsersPage() {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [roleDialog, setRoleDialog] = useState<{ user: User; newRole: Role } | null>(null)
  const [editDialog, setEditDialog] = useState<User | null>(null)
  const [passwordDialog, setPasswordDialog] = useState<User | null>(null)
  const [createDialog, setCreateDialog] = useState(false)
  const [templateDialog, setTemplateDialog] = useState(false)
  const [templateSubject, setTemplateSubject] = useState('')
  const [templateBody, setTemplateBody] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const qc = useQueryClient()

  // The letter sent to a user when the admin confirms their registration.
  const { data: mailTemplate, isFetching: templateLoading } = useQuery({
    queryKey: ['admin', 'mail-template', 'registration-approved'],
    queryFn: () =>
      api
        .get<{ subject: string; body: string; isDefault: boolean; placeholders: string[] }>(
          API.admin.mailTemplate('registration-approved'),
        )
        .then((r) => r.data),
    enabled: templateDialog,
    staleTime: 60_000,
  })

  useEffect(() => {
    if (mailTemplate) {
      setTemplateSubject(mailTemplate.subject)
      setTemplateBody(mailTemplate.body)
    }
  }, [mailTemplate])

  const { mutate: saveTemplate, isPending: savingTemplate } = useMutation({
    mutationFn: () =>
      api.put(API.admin.mailTemplate('registration-approved'), {
        subject: templateSubject.trim(),
        body: templateBody.trim(),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'mail-template'] })
      toast.success(t('admin.users.mailTemplateSaved'))
      setTemplateDialog(false)
    },
    onError: () => toast.error(t('admin.users.mailTemplateSaveFailed')),
  })

  const createForm = useForm<CreateUserForm>({
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '', role: 'ADMIN' },
  })
  const createRole = createForm.watch('role')

  const editForm = useForm<EditUserForm>({
    defaultValues: { fullName: '', email: '' },
  })

  const passwordForm = useForm<ResetPasswordForm>({
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  async function copyId(id: string) {
    try {
      await navigator.clipboard.writeText(id)
      setCopiedId(id)
      toast.success(t('admin.idCopied'))
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500)
    } catch {
      toast.error(t('admin.copyFailed'))
    }
  }

  // The API reports whether SMTP is set up; without it no confirmation or password mails leave the server.
  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: () =>
      api.get<{ checks?: { mail?: 'ok' | 'not_configured' } }>(API.health).then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  })
  const mailNotConfigured = health?.checks?.mail === 'not_configured'

  const { mutate: sendTestMail, isPending: sendingTestMail } = useMutation({
    mutationFn: () =>
      api
        .post<{ ok: true; to: string; transport: string; response?: string }>(API.admin.mailTest)
        .then((r) => r.data),
    onSuccess: (res) => {
      toast.success(t('admin.users.mailTestSent', { to: res.to }), {
        description: `${res.transport}${res.response ? ` · ${res.response}` : ''}`,
        duration: 10000,
      })
    },
    onError: (err) => {
      const apiErr = extractApiError(err) as { message?: string; detail?: string; transport?: string } | null
      if (apiErr?.message === 'MAIL_NOT_CONFIGURED') {
        toast.error(t('admin.users.mailNotConfiguredShort'))
        return
      }
      toast.error(t('admin.users.mailTestFailed'), {
        description: [apiErr?.detail, apiErr?.transport].filter(Boolean).join(' · ') || undefined,
        duration: 15000,
      })
    },
  })

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'users', search],
    queryFn: () =>
      api
        .get<{ data: User[]; meta: Meta }>(API.users.list, { params: { search: search || undefined } })
        .then((r) => r.data),
    // Fresh registrations must show up on every visit, not from the cache.
    staleTime: 0,
    refetchOnMount: 'always',
  })

  const pendingUsers = (data?.data ?? []).filter((u) => u.emailVerified === false)

  const { mutate: changeRole, isPending: changingRole } = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: Role }) =>
      api.patch(API.users.role(userId), { role }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      setRoleDialog(null)
      toast.success(t('admin.roleChanged'))
    },
    onError: () => toast.error(t('admin.roleChangeFailed')),
  })

  const { mutate: updateUser, isPending: updatingUser } = useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: EditUserForm }) =>
      api.patch(API.users.update(userId), {
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      setEditDialog(null)
      toast.success(t('admin.users.profileSaved'))
    },
    onError: () => toast.error(t('admin.users.profileSaveFailed')),
  })

  const { mutate: resetPassword, isPending: resettingPassword } = useMutation({
    mutationFn: ({ userId, newPassword }: { userId: string; newPassword: string }) =>
      api.patch(API.users.password(userId), { newPassword }),
    onSuccess: () => {
      setPasswordDialog(null)
      passwordForm.reset()
      toast.success(t('admin.users.passwordReset'))
    },
    onError: () => toast.error(t('admin.users.passwordResetFailed')),
  })

  const { mutate: createUser, isPending: creatingUser } = useMutation({
    mutationFn: (payload: Omit<CreateUserForm, 'confirmPassword'>) =>
      api.post<User>(API.users.create, {
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        password: payload.password,
        role: payload.role,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      setCreateDialog(false)
      createForm.reset()
      toast.success(t('admin.users.created'))
    },
    onError: (err) => {
      if (isAxiosError(err) && err.response?.status === 409) {
        toast.error(t('admin.users.emailTaken'))
        return
      }
      toast.error(t('admin.users.createFailed'))
    },
  })

  const { mutate: verifyEmail, isPending: verifyingEmail } = useMutation({
    mutationFn: ({ userId, sendMail }: { userId: string; sendMail: boolean }) =>
      api
        .patch<{ approvalMailSent: boolean; approvalMailError?: string }>(
          API.users.verifyEmail(userId),
          { sendMail },
        )
        .then((r) => r.data),
    onSuccess: (data, { sendMail }) => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      if (!sendMail) {
        toast.success(t('admin.users.emailVerifiedNoMail'))
        return
      }
      // The account is confirmed either way; a refused letter must not look like one.
      if (data.approvalMailSent) {
        toast.success(t('admin.users.emailVerified'))
      } else {
        toast.warning(
          t('admin.users.approvalMailFailed', {
            detail: data.approvalMailError ?? '',
          }),
          { duration: 10000 },
        )
      }
    },
    onError: () => toast.error(t('admin.users.verifyEmailFailed')),
  })

  const { mutate: resendApprovalMail, isPending: resendingApproval } = useMutation({
    mutationFn: (userId: string) =>
      api.post<{ sent: true; to: string }>(API.users.approvalMail(userId)).then((r) => r.data),
    onSuccess: (data) =>
      toast.success(t('admin.users.approvalMailResent', { to: data.to })),
    onError: (err) => {
      const detail = (extractApiError(err) as { detail?: string } | null)?.detail
      toast.error(
        t('admin.users.approvalMailFailed', { detail: detail ?? '' }),
        { duration: 10000 },
      )
    },
  })

  const { mutate: deleteUser } = useMutation({
    mutationFn: (id: string) => api.delete(API.users.byId(id)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      toast.success(t('admin.userDeleted'))
    },
    onError: () => toast.error(t('admin.userDeleteFailed')),
  })

  function openEditDialog(user: User) {
    setEditDialog(user)
    editForm.reset({
      fullName: user.fullName,
      email: user.email,
    })
  }

  function openPasswordDialog(user: User) {
    setPasswordDialog(user)
    passwordForm.reset({ newPassword: '', confirmPassword: '' })
  }

  function submitEdit(values: EditUserForm) {
    if (!editDialog) return
    updateUser({ userId: editDialog.id, payload: values })
  }

  function submitCreate(values: CreateUserForm) {
    if (values.password !== values.confirmPassword) {
      toast.error(t('admin.users.passwordMismatch'))
      return
    }
    if (values.password.length < 8) {
      toast.error(t('admin.users.passwordTooShort'))
      return
    }
    const { confirmPassword: _confirm, ...payload } = values
    void _confirm
    createUser(payload)
  }

  function submitPassword(values: ResetPasswordForm) {
    if (!passwordDialog) return
    if (values.newPassword !== values.confirmPassword) {
      toast.error(t('admin.users.passwordMismatch'))
      return
    }
    if (values.newPassword.length < 8) {
      toast.error(t('admin.users.passwordTooShort'))
      return
    }
    resetPassword({ userId: passwordDialog.id, newPassword: values.newPassword })
  }

  if (isError) return <ErrorState onRetry={() => void refetch()} />

  return (
    <div>
      <PageHeader
        title={t('nav.users')}
        subtitle={data ? t('common.total', { count: data.meta.total }) : undefined}
        actions={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('common.search')}
                className="pl-9 w-full sm:w-56"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              className="gap-2"
              disabled={sendingTestMail}
              title={t('admin.users.mailTestHint')}
              onClick={() => sendTestMail()}
            >
              <MailCheck className="h-4 w-4" />
              {sendingTestMail ? t('common.sending') : t('admin.users.mailTest')}
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              title={t('admin.users.mailTemplateHint')}
              onClick={() => setTemplateDialog(true)}
            >
              <FileText className="h-4 w-4" />
              {t('admin.users.mailTemplate')}
            </Button>
            <Button
              className="gap-2"
              onClick={() => {
                createForm.reset({ fullName: '', email: '', password: '', confirmPassword: '', role: 'ADMIN' })
                setCreateDialog(true)
              }}
            >
              <UserPlus className="h-4 w-4" />
              {t('admin.users.addUser')}
            </Button>
          </div>
        }
      />

      {mailNotConfigured && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
          <MailWarning className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{t('admin.users.mailNotConfigured')}</p>
        </div>
      )}

      {pendingUsers.length > 0 && (
        <div className="mb-4 rounded-xl border border-primary/40 bg-primary/5 p-4 text-sm">
          <p className="font-medium">
            {t('admin.users.pendingBanner', { count: pendingUsers.length })}
          </p>
          <ul className="mt-2 space-y-1">
            {pendingUsers.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-2">
                <span className="truncate">
                  {u.fullName} · <span className="text-muted-foreground">{u.email}</span>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  disabled={verifyingEmail}
                  onClick={() => verifyEmail({ userId: u.id, sendMail: true })}
                >
                  {t('admin.users.verifyEmail')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  disabled={verifyingEmail}
                  onClick={() => verifyEmail({ userId: u.id, sendMail: false })}
                >
                  {t('admin.users.verifyEmailNoMail')}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3 pb-12 md:hidden">
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        {data?.data.map((user) => (
          <div key={user.id} className="rounded-xl border bg-card p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="text-xs bg-primary/10 text-primary">
                  {user.fullName[0]}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-medium truncate">{user.fullName}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                {user.emailVerified === false && (
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                    {t('admin.users.emailUnverified')}
                  </p>
                )}
              </div>
              <RoleBadge role={user.role} />
            </div>
            <button
              type="button"
              onClick={() => void copyId(user.id)}
              className="flex w-full items-center gap-2 rounded-md bg-muted/40 px-2 py-1.5 font-mono text-xs text-muted-foreground"
            >
              <span className="truncate">{user.id}</span>
              {copiedId === user.id ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" />
              )}
            </button>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => openEditDialog(user)}>
                {t('common.edit')}
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onClick={() => openPasswordDialog(user)}>
                {t('admin.users.resetPassword')}
              </Button>
              {user.emailVerified === false ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => verifyEmail({ userId: user.id, sendMail: true })}
                  >
                    <MailCheck className="h-4 w-4 mr-1" />
                    {t('admin.users.verifyEmail')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => verifyEmail({ userId: user.id, sendMail: false })}
                  >
                    {t('admin.users.verifyEmailNoMail')}
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  disabled={resendingApproval}
                  onClick={() => resendApprovalMail(user.id)}
                >
                  <MailCheck className="h-4 w-4 mr-1" />
                  {t('admin.users.resendApprovalMail')}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() =>
                  setRoleDialog({ user, newRole: user.role === 'ADMIN' ? 'SUBSCRIBER' : 'AUTHOR' })
                }
              >
                {t('common.changeRole')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-destructive"
                onClick={() => deleteUser(user.id)}
              >
                {t('common.delete')}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block rounded-xl border bg-card overflow-hidden mb-12">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('common.user')}</TableHead>
              <TableHead className="hidden lg:table-cell">{t('common.id')}</TableHead>
              <TableHead>{t('common.role')}</TableHead>
              <TableHead className="text-right">{t('common.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-9 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {data?.data.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {user.fullName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{user.fullName}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                      {user.emailVerified === false && (
                        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                          {t('admin.users.emailUnverified')}
                        </p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <button
                    type="button"
                    onClick={() => void copyId(user.id)}
                    title={user.id}
                    className="group inline-flex max-w-[220px] items-center gap-2 rounded-md border border-transparent bg-muted/40 px-2 py-1 font-mono text-xs text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground"
                  >
                    <span className="truncate">{user.id}</span>
                    {copiedId === user.id ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover:opacity-100" />
                    )}
                  </button>
                </TableCell>
                <TableCell>
                  <RoleBadge role={user.role} />
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
                      {t('common.actions')}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEditDialog(user)}>
                        {t('admin.users.editProfile')}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openPasswordDialog(user)}>
                        {t('admin.users.resetPassword')}
                      </DropdownMenuItem>
                      {user.emailVerified === false ? (
                        <>
                          <DropdownMenuItem
                            onClick={() => verifyEmail({ userId: user.id, sendMail: true })}
                          >
                            {t('admin.users.verifyEmail')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => verifyEmail({ userId: user.id, sendMail: false })}
                          >
                            {t('admin.users.verifyEmailNoMail')}
                          </DropdownMenuItem>
                        </>
                      ) : (
                        <DropdownMenuItem onClick={() => resendApprovalMail(user.id)}>
                          {t('admin.users.resendApprovalMail')}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() =>
                          setRoleDialog({ user, newRole: user.role === 'ADMIN' ? 'SUBSCRIBER' : 'AUTHOR' })
                        }
                      >
                        {t('common.changeRole')}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => deleteUser(user.id)}
                      >
                        {t('common.delete')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={createDialog} onOpenChange={setCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.users.addUserTitle')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(submitCreate)} className="space-y-4">
            <p className="text-sm text-muted-foreground">{t('admin.users.addUserHint')}</p>
            <div className="space-y-2">
              <Label htmlFor="create-fullName">{t('common.name')}</Label>
              <Input
                id="create-fullName"
                autoComplete="off"
                {...createForm.register('fullName', { required: true, minLength: 2 })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-email">{t('common.email')}</Label>
              <Input
                id="create-email"
                type="email"
                autoComplete="off"
                {...createForm.register('email', { required: true })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('common.role')}</Label>
              <Select
                value={createRole}
                onValueChange={(v) => createForm.setValue('role', v as Role)}
              >
                <SelectTrigger>
                  <SelectValue>{t(`roles.${createRole}`)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">{t('roles.ADMIN')}</SelectItem>
                  <SelectItem value="AUTHOR">{t('roles.AUTHOR')}</SelectItem>
                  <SelectItem value="SUBSCRIBER">{t('roles.SUBSCRIBER')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-password">{t('admin.users.password')}</Label>
              <PasswordInput
                id="create-password"
                autoComplete="new-password"
                {...createForm.register('password', { required: true, minLength: 8 })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-confirm">{t('admin.users.confirmPassword')}</Label>
              <PasswordInput
                id="create-confirm"
                autoComplete="new-password"
                {...createForm.register('confirmPassword', { required: true, minLength: 8 })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateDialog(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={creatingUser}>
                {creatingUser ? t('common.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editDialog} onOpenChange={() => setEditDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.users.editProfile')}</DialogTitle>
          </DialogHeader>
          {editDialog && (
            <form onSubmit={editForm.handleSubmit(submitEdit)} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {t('common.user')}: <strong>{editDialog.fullName}</strong>
              </p>
              <div className="space-y-2">
                <Label htmlFor="edit-fullName">{t('common.name')}</Label>
                <Input id="edit-fullName" {...editForm.register('fullName', { required: true, minLength: 2 })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">{t('common.email')}</Label>
                <Input
                  id="edit-email"
                  type="email"
                  {...editForm.register('email', { required: true })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditDialog(null)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={updatingUser}>
                  {updatingUser ? t('common.saving') : t('common.save')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!passwordDialog} onOpenChange={() => setPasswordDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.users.resetPassword')}</DialogTitle>
          </DialogHeader>
          {passwordDialog && (
            <form onSubmit={passwordForm.handleSubmit(submitPassword)} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {t('common.user')}: <strong>{passwordDialog.fullName}</strong>
              </p>
              <p className="text-sm text-muted-foreground">{t('admin.users.passwordEmailHint')}</p>
              <div className="space-y-2">
                <Label htmlFor="new-password">{t('admin.users.newPassword')}</Label>
                <PasswordInput
                  id="new-password"
                  autoComplete="new-password"
                  {...passwordForm.register('newPassword', { required: true, minLength: 8 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">{t('admin.users.confirmPassword')}</Label>
                <PasswordInput
                  id="confirm-password"
                  autoComplete="new-password"
                  {...passwordForm.register('confirmPassword', { required: true, minLength: 8 })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPasswordDialog(null)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={resettingPassword}>
                  {resettingPassword ? t('common.saving') : t('admin.users.resetPassword')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!roleDialog} onOpenChange={() => setRoleDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('common.changeRoleTitle')}</DialogTitle>
          </DialogHeader>
          {roleDialog && (
            <>
              <p className="text-sm text-muted-foreground">
                {t('common.user')}: <strong>{roleDialog.user.fullName}</strong>
              </p>
              <Select
                value={roleDialog.newRole}
                onValueChange={(v) => setRoleDialog({ ...roleDialog, newRole: v as Role })}
              >
                <SelectTrigger>
                  <SelectValue>{t(`roles.${roleDialog.newRole}`)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SUBSCRIBER">{t('roles.SUBSCRIBER')}</SelectItem>
                  <SelectItem value="AUTHOR">{t('roles.AUTHOR')}</SelectItem>
                  <SelectItem value="ADMIN">{t('roles.ADMIN')}</SelectItem>
                </SelectContent>
              </Select>
            </>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialog(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={changingRole}
              onClick={() =>
                roleDialog && changeRole({ userId: roleDialog.user.id, role: roleDialog.newRole })
              }
            >
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={templateDialog} onOpenChange={setTemplateDialog}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t('admin.users.mailTemplateTitle')}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{t('admin.users.mailTemplateHint')}</p>
          {templateLoading && !mailTemplate ? (
            <Skeleton className="h-48 rounded-xl" />
          ) : (
            <div className="flex flex-col gap-4">
              <div>
                <Label>{t('admin.users.mailTemplateSubject')}</Label>
                <Input
                  className="mt-1"
                  value={templateSubject}
                  onChange={(e) => setTemplateSubject(e.target.value)}
                  maxLength={200}
                />
              </div>
              <div>
                <Label>{t('admin.users.mailTemplateBody')}</Label>
                <Textarea
                  className="mt-1 resize-none"
                  rows={12}
                  value={templateBody}
                  onChange={(e) => setTemplateBody(e.target.value)}
                  maxLength={5000}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {t('admin.users.mailTemplatePlaceholders')}{' '}
                  <code>{'{fullName}'}</code> · <code>{'{email}'}</code> ·{' '}
                  <code>{'{loginUrl}'}</code>
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setTemplateDialog(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={savingTemplate || templateSubject.trim().length < 3 || templateBody.trim().length < 10}
              onClick={() => saveTemplate()}
            >
              {savingTemplate ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
