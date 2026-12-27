/**
 * Panelin tamami bu dosyadan sekillenir.
 * Yeni modul eklemek icin modules listesine bir kayit yazin; liste, arama, suzme, form ve silme ekranlari hazir gelir.
 *
 * Alan turleri: text, textarea, number, money, bool, date, select, relation, image, url
 */
import { Package, StickyNote, Tags } from 'lucide-react'

export const app = {
  name: 'Yönetim Paneli',
  accent: '#0f6e5c',        // Ana renk
  accentDark: '#4fc3a8',    // Koyu temadaki ana renk
  radius: 8,
  currency: 'TRY',
  locale: 'tr-TR',
}

export const modules = [
  {
    key: 'products', title: 'Ürünler', singular: 'Ürün', icon: Package, label: 'name', search: true,
    fields: [
      { name: 'imageUrl', label: 'Görsel', type: 'image', list: true },
      { name: 'name', label: 'Ad', type: 'text', required: true, max: 200, list: true, sort: true },
      { name: 'categoryId', label: 'Kategori', type: 'relation', to: 'categories', required: true, list: true, filter: true },
      { name: 'price', label: 'Fiyat', type: 'money', required: true, min: 0, list: true, sort: true },
      { name: 'stock', label: 'Stok', type: 'number', required: true, min: 0, list: true, sort: true, warnBelow: 10 },
      { name: 'isPublished', label: 'Yayında', type: 'bool', list: true, default: true },
      { name: 'description', label: 'Açıklama', type: 'textarea', max: 2000 },
    ],
  },
  {
    key: 'categories', title: 'Kategoriler', singular: 'Kategori', icon: Tags, label: 'name', search: true,
    fields: [{ name: 'name', label: 'Ad', type: 'text', required: true, max: 120, list: true, sort: true }],
  },
  {
    key: 'notes', title: 'Notlar', singular: 'Not', icon: StickyNote, label: 'title', search: true,
    fields: [
      { name: 'title', label: 'Başlık', type: 'text', required: true, max: 200, list: true, sort: true },
      { name: 'priority', label: 'Öncelik', type: 'select', required: true, default: 'normal', list: true, filter: true,
        options: [{ value: 'low', label: 'Düşük' }, { value: 'normal', label: 'Normal' }, { value: 'high', label: 'Yüksek' }] },
      { name: 'dueDate', label: 'Son tarih', type: 'date', list: true, sort: true },
      { name: 'done', label: 'Tamamlandı', type: 'bool', list: true },
      { name: 'content', label: 'İçerik', type: 'textarea', max: 2000 },
    ],
  },
]
