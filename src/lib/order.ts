import type { ResolvedLine } from "@/context/StoreContext";
import { formatRupiah, SITE, waLink } from "./site";

export interface Customer {
  nama?: string;
  telepon?: string;
  sekolah?: string;
  alamat?: string;
  catatan?: string;
}

const CODE_KEY = "buahhati.ordercode.v1";
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateOrderCode(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return `SBH-${mm}${dd}-${suffix}`;
}

export function getOrderCode(): string {
  if (typeof window === "undefined") return generateOrderCode();
  try {
    const existing = localStorage.getItem(CODE_KEY);
    if (existing) return existing;
  } catch {
    /* storage unavailable */
  }
  const code = generateOrderCode();
  try {
    localStorage.setItem(CODE_KEY, code);
  } catch {
    /* storage unavailable: code stays valid for this visit only */
  }
  return code;
}

export function clearOrderCode(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CODE_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function orderMessage(lines: ResolvedLine[], customer: Customer = {}, kode?: string) {
  const qty = lines.reduce((a, l) => a + l.qty, 0);
  const total = lines.reduce((a, l) => a + l.qty * l.product.price, 0);
  const out: string[] = [`Halo ${SITE.name}, saya ingin memesan:`];
  if (kode) out.push(`Kode pemesanan: ${kode}`);
  out.push("");
  lines.forEach((l, i) => {
    out.push(`${i + 1}. ${l.product.name}`);
    out.push(`   Warna: ${l.color} | Ukuran: ${l.size} | Jumlah: ${l.qty}`);
    out.push(`   ${formatRupiah(l.product.price)} x ${l.qty} = ${formatRupiah(l.product.price * l.qty)}`);
  });
  out.push("", `Total ${qty} pcs: ${formatRupiah(total)}`);
  if (qty >= SITE.freeShippingMinQty) out.push(`(Memenuhi gratis ongkir minimal ${SITE.freeShippingMinQty} pcs)`);
  const fill = (v?: string) => (v && v.trim() ? v : "(belum diisi)");
  out.push(
    "",
    `Nama: ${fill(customer.nama)}`,
    `No. HP: ${fill(customer.telepon)}`,
    `Alamat: ${fill(customer.alamat)}`,
  );
  const info = [
    customer.sekolah && `Sekolah: ${customer.sekolah}`,
    customer.catatan && `Catatan: ${customer.catatan}`,
  ].filter(Boolean) as string[];
  if (info.length) out.push("", ...info);
  out.push("", "Mohon konfirmasi stok, ongkir dan cara pembayaran. Terima kasih.");
  return out.join("\n");
}

export const orderLink = (lines: ResolvedLine[], customer?: Customer, kode?: string) => waLink(orderMessage(lines, customer, kode));
