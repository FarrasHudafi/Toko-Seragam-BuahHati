"use client";

import { useState } from "react";
import { MailIcon, MinusIcon, PinIcon, PlusIcon, WhatsAppIcon } from "@/components/Icons";
import { ScrollCard } from "@/components/motion/ScrollCard";
import { ScrollHeading } from "@/components/motion/ScrollHeading";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { FAQS } from "@/data/catalog";
import { SITE, waLink } from "@/lib/site";
import { usePreferences } from "@/context/PreferencesContext";

const TOPICS_ID = [
  "Pesanan partai sekolah",
  "Konsultasi ukuran",
  "Pesanan satuan",
  "Bordir nama / logo",
  "Pengiriman dan penukaran",
  "Lainnya",
];

const TOPICS_EN = [
  "Bulk school order",
  "Size consultation",
  "Single / family order",
  "Name / crest embroidery",
  "Shipping & exchanges",
  "Other",
];

const FAQS_EN = [
  {
    question: "How do I place an order?",
    answer:
      "Select your uniform, color, and size, add it to your bag, and submit your shipping details. Our admin confirms stock, shipping fee, and payment details via WhatsApp.",
  },
  {
    question: "Can I order in bulk for a school?",
    answer:
      "Yes. Orders of 20 pcs or more qualify for free shipping, and we can arrange custom school embroidery.",
  },
  {
    question: "What if the size doesn't fit?",
    answer:
      "You can request a size exchange within 7 days of delivery as long as the garment is unworn and unwashed.",
  },
  {
    question: "How long does shipping take?",
    answer:
      "Ready-stock items ship within 1–2 business days, with estimated delivery of 2–5 business days across Indonesia.",
  },
];

export default function KontakSection() {
  const { lang, tr } = usePreferences();
  const topics = lang === "en" ? TOPICS_EN : TOPICS_ID;
  const [open, setOpen] = useState<number | null>(0);
  const [f, setF] = useState({ nama: "", telepon: "", topikIdx: 0, pesan: "" });
  const set =
    (k: "nama" | "telepon" | "pesan") =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setF({ ...f, [k]: e.target.value });

  const faqList = lang === "en" ? FAQS_EN : FAQS;

  return (
    <section
      id="kontak"
      aria-label={tr("Hubungi kami", "Contact us")}
      className="mx-auto max-w-[1440px] scroll-mt-24 px-4 md:px-8 xl:px-16"
    >
      <div className="mx-auto max-w-2xl text-center">
        <ScrollHeading
          prefix={tr("Hubungi", "Contact")}
          serifWord={tr("Kami", "Us")}
          className="font-display text-3xl font-black md:text-4xl"
        />
        <p className="mt-3 text-sm leading-relaxed text-body">
          {tr(
            "Pertanyaan soal ukuran, stok, pesanan partai atau pengiriman? Admin membalas lewat WhatsApp pada jam layanan.",
            "Questions about sizing, stock, bulk school orders, or delivery? Our admin replies on WhatsApp during business hours.",
          )}
        </p>
      </div>

      {/* Kartu kontak */}
      <ul className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: <WhatsAppIcon className="h-7 w-7" />,
            t: "WhatsApp",
            v: SITE.whatsappDisplay,
            href: waLink(tr("Halo, saya ingin bertanya.", "Hello, I have a question.")),
            cta: tr("Chat sekarang", "Chat now"),
          },
          {
            icon: <MailIcon className="h-7 w-7" />,
            t: "Email",
            v: SITE.email,
            href: `mailto:${SITE.email}`,
            cta: tr("Kirim email", "Send email"),
          },
          {
            icon: <PinIcon className="h-7 w-7" />,
            t: tr("Toko", "Store"),
            v: SITE.address,
            href: "/informasi/ambil-di-toko",
            cta: tr("Info kunjungan", "Visit info"),
          },
        ].map((c, i) => (
          <ScrollCard key={c.t} index={i}>
            <div className="flex h-full flex-col rounded-2xl border border-neutral-200 p-6 transition-transform duration-300 hover:-translate-y-1">
              <span className="text-ink">{c.icon}</span>
              <p className="mt-4 text-xs font-bold uppercase text-muted">{c.t}</p>
              <p className="mt-1 text-lg font-bold text-ink">{c.v}</p>
              <a
                href={c.href}
                {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="mt-5 text-sm text-ink underline underline-offset-4"
              >
                {c.cta}
              </a>
            </div>
          </ScrollCard>
        ))}
      </ul>

      {/* Form + jam layanan */}
      <ScrollReveal className="mt-14 grid gap-12 md:grid-cols-[1.3fr_1fr]">
        <div>
          <h3 className="font-display text-2xl font-black">{tr("Kirim pesan", "Send a message")}</h3>
          <p className="mt-1 text-sm text-body">
            {tr(
              "Pesan dibuka di WhatsApp, tinggal tekan kirim.",
              "Your message opens directly in WhatsApp—just hit send.",
            )}
          </p>
          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const topic = topics[f.topikIdx] ?? topics[0];
              window.open(
                waLink(`Halo, saya ${f.nama} (${f.telepon}).\nTopik: ${topic}\n\n${f.pesan}`),
                "_blank",
                "noopener",
              );
            }}
          >
            <label className="block text-xs font-bold text-ink">
              {tr("Nama lengkap", "Full name")}
              <input
                required
                value={f.nama}
                onChange={set("nama")}
                placeholder={tr("Nama Anda", "Your name")}
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
              />
            </label>
            <label className="block text-xs font-bold text-ink">
              {tr("Nomor HP", "Phone number")}
              <input
                required
                inputMode="tel"
                value={f.telepon}
                onChange={set("telepon")}
                placeholder="08xx-xxxx-xxxx"
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
              />
            </label>
            <label className="block text-xs font-bold text-ink">
              {tr("Topik", "Topic")}
              <select
                value={f.topikIdx}
                onChange={(e) => setF({ ...f, topikIdx: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
              >
                {topics.map((t, idx) => (
                  <option key={t} value={idx}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold text-ink">
              {tr("Pesan", "Message")}
              <textarea
                required
                rows={5}
                value={f.pesan}
                onChange={set("pesan")}
                placeholder={tr("Tulis kebutuhan Anda di sini", "Write your inquiry here")}
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
              />
            </label>
            <button className="hp-btn-primary flex items-center gap-2 rounded-full bg-ink px-8 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800">
              <WhatsAppIcon className="h-5 w-5" /> {tr("Buka WhatsApp", "Open WhatsApp")}
            </button>
          </form>
        </div>

        <div>
          <h3 className="font-display text-2xl font-black">{tr("Jam layanan", "Service hours")}</h3>
          <p className="mt-4 text-sm leading-relaxed text-body">
            {tr(SITE.hours, "Monday to Saturday, 08:00 - 17:00 WIB")}
          </p>
          <div className="mt-6 grid aspect-[4/3] place-items-center rounded-2xl bg-soft text-sm text-muted">
            {tr("Peta lokasi menyusul", "Store map coming soon")}
          </div>
        </div>
      </ScrollReveal>

      {/* FAQ */}
      <ScrollReveal delay={0.05} className="mt-14">
        <h3 className="font-display text-2xl font-black">
          {tr("Pertanyaan Umum", "Frequently Asked Questions")}
        </h3>
        <div className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
          {faqList.map((q, i) => {
            const isOpen = open === i;
            return (
              <div key={q.question}>
                <button
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left font-bold text-ink"
                >
                  {q.question}
                  {isOpen ? (
                    <MinusIcon className="h-5 w-5 shrink-0" />
                  ) : (
                    <PlusIcon className="h-5 w-5 shrink-0" />
                  )}
                </button>
                <div
                  className={`hp-disclosure-panel grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.6,0.4,1)] ${isOpen ? "is-open grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                >
                  <div className="hp-disclosure-inner overflow-hidden">
                    <p
                      className={`hp-disclosure-content max-w-3xl pb-5 leading-relaxed transition-opacity duration-300 delay-100 ${isOpen ? "opacity-100" : "opacity-0"}`}
                    >
                      {q.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollReveal>
    </section>
  );
}