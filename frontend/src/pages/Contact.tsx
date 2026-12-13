import { useState } from 'react'
import { contactItems } from '../data/mock'

export default function Contact() {
  const [sent, setSent] = useState(false)

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      <section aria-label="Contact header" className="rounded-xl bg-hero-tint p-8 lg:p-10 flex flex-col gap-2">
        <span className="font-label text-label-md text-light-primary-container">Get in touch</span>
        <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">Contact Us</h1>
        <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
          Questions about an order, a product, or a partnership? We usually reply within one business day.
        </p>
      </section>

      <section aria-label="Contact details and form" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl">
        <div className="flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">Reach our team</h2>
          <div className="flex flex-col gap-3">
            {contactItems.map((item) => (
              <div key={item.type} className="flex items-center gap-3 rounded-lg bg-light-surface-container p-4">
                <span className="w-10 h-10 rounded-full bg-light-surface flex items-center justify-center text-light-primary shrink-0" aria-hidden="true">
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                </span>
                <span className="font-body text-body-md text-light-on-surface">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <form
          className="rounded-lg bg-light-surface-container p-6 flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            setSent(true)
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-name" className="font-label text-label-md text-light-on-surface">Name</label>
            <input id="contact-name" type="text" required placeholder="Your name" className="rounded-default border border-light-outline-variant bg-light-surface px-4 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-0" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-email" className="font-label text-label-md text-light-on-surface">Email</label>
            <input id="contact-email" type="email" required placeholder="you@example.com" className="rounded-default border border-light-outline-variant bg-light-surface px-4 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-0" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-message" className="font-label text-label-md text-light-on-surface">Message</label>
            <textarea id="contact-message" required rows={4} placeholder="How can we help?" className="rounded-default border border-light-outline-variant bg-light-surface px-4 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-0" />
          </div>
          <button type="submit" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
            <span className="font-label text-label-lg">Send Message</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">send</span>
          </button>
          {sent && (
            <p className="font-body text-body-sm text-light-primary" role="status">Thanks — your message has been sent.</p>
          )}
        </form>
      </section>
    </main>
  )
}
