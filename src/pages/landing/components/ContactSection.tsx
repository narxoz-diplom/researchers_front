import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import { motion } from 'framer-motion'
import { CheckCircle2, MessageCircle, Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'

const WHATSAPP_URL = 'https://wa.me/77474145470'
const WHATSAPP_LABEL = '+7 747 414 54 70'

export function ContactSection() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const [name, setName] = useState(user?.fullName ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [message, setMessage] = useState('')
  // Hidden from people; bots that fill every field get dropped on the server.
  const [website, setWebsite] = useState('')
  const [sent, setSent] = useState(false)

  const send = useMutation({
    mutationFn: () =>
      api.post(API.feedback, {
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        ...(website ? { website } : {}),
      }),
    onSuccess: () => {
      setSent(true)
      setMessage('')
    },
    onError: (err) => {
      const status = (err as AxiosError).response?.status
      toast.error(status === 429 ? t('landing.contact.tooMany') : t('landing.contact.failed'))
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (message.trim().length < 5) {
      toast.error(t('landing.contact.messageTooShort'))
      return
    }
    send.mutate()
  }

  return (
    <section id="contact" className="scroll-mt-24 mt-24 lg:scroll-mt-40">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="grid gap-8 rounded-2xl border bg-card p-6 shadow-sm sm:p-10 lg:grid-cols-[2fr_3fr] lg:gap-12"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium uppercase tracking-wider text-primary">
            {t('landing.contact.badge')}
          </p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('landing.contact.title')}
          </h2>
          <p className="text-muted-foreground">{t('landing.contact.description')}</p>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex w-fit items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm transition-colors hover:bg-emerald-500/15"
          >
            <MessageCircle className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="flex flex-col">
              <span className="font-medium text-foreground">{t('landing.contact.whatsappLabel')}</span>
              <span className="text-muted-foreground">{WHATSAPP_LABEL}</span>
            </span>
          </a>
        </div>

        {sent ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-8 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-lg font-semibold">{t('landing.contact.successTitle')}</h3>
            <p className="text-sm text-muted-foreground">{t('landing.contact.successText')}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => setSent(false)}>
              {t('landing.contact.sendAnother')}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="contact-name">{t('landing.contact.name')}</Label>
                <Input
                  id="contact-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={120}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="contact-email">{t('landing.contact.email')}</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contact-message">{t('landing.contact.message')}</Label>
              <Textarea
                id="contact-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('landing.contact.messagePlaceholder')}
                rows={5}
                maxLength={3000}
                required
              />
            </div>
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />
            <Button type="submit" className="w-full gap-2 sm:w-fit" disabled={send.isPending}>
              <Send className="h-4 w-4" />
              {send.isPending ? t('landing.contact.sending') : t('landing.contact.submit')}
            </Button>
          </form>
        )}
      </motion.div>
    </section>
  )
}
