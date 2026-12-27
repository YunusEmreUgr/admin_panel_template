# Yönetim paneli şablonu

React 19 ve Vite. [Backend şablonuna](https://github.com/YunusEmreUgr/backend_template) bağlanır; yalnızca `Admin` rolündekiler girebilir.

## Çalıştırma

Önce backend'i başlatın, sonra:

```powershell
npm install
npm run dev
```

Panel `http://localhost:3000` adresinde açılır. API başka adresteyse `API_URL` ortam değişkenini verin.

## Uyarlama

Ad, renk, para birimi ve modüller `src/app.config.js` dosyasındadır. `modules` listesine kayıt eklediğinizde liste, arama, süzme, sıralama, form, görsel yükleme, CSV ve silme ekranları hazır gelir. `key` değeri API yoludur: `/api/v1/{key}`.

Hazır sayfalar: genel bakış, kullanıcılar ve roller, abonelikler, duyuru, işlem geçmişi, sistem durumu, uygulama ayarları, hesap güvenliği.

## Yayın

`npm run build` çıktısını (`dist`) `/api` ve `/uploads` yollarını backend'e yönlendiren bir sunucudan **aynı alan adında ve HTTPS ile** yayınlayın. Oturum anahtarı `SameSite=Strict` HttpOnly çerezde durur, tarayıcı deposuna yazılmaz.
