'use client';

import React, { useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { Mail, MapPin, Phone } from 'lucide-react';

export default function ContactPage() {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      variant: 'success',
      title: 'Message Received',
      description: 'Our member care team will respond within 24 hours.',
    });
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <main className="mx-auto max-w-5xl flex-1 px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
              Member Care
            </span>
            <h1 className="font-heading text-4xl font-bold text-charcoal">
              Contact Us
            </h1>
            <p className="text-sm leading-relaxed text-muted">
              Have a question about verification, privacy controls, or
              membership? We are here to help.
            </p>
            <div className="space-y-4 rounded-3xl border border-border-soft bg-white p-6 shadow-card text-sm">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-burgundy" />
                <span>care@soulmate-matrimony.example</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-burgundy" />
                <span>+977 1 555 0192</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-burgundy" />
                <span>Durbar Marg, Kathmandu, Nepal</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-3xl border border-border-soft bg-white p-8 shadow-luxury lg:col-span-7"
          >
            <Input
              label="Your Full Name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
            />
            <Input
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <div className="space-y-1.5">
              <label
                htmlFor="contact-message"
                className="block text-xs font-medium text-charcoal/90"
              >
                How can we help? <span className="text-burgundy">*</span>
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your question or feedback..."
                className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-burgundy/15"
              />
            </div>
            <Button type="submit" size="lg">
              Send Message
            </Button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
