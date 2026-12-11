# Apiary Manager 2.0

Arılık, kovan, koloni, ana arı, kontrol, sağlık/varroa, besleme, hasat, envanter, finans, müşteri, sipariş ve rapor takibi için web tabanlı arıcılık yönetim uygulaması.

## Canlı uygulama

[Apiary Manager 2.0](https://apiary-manager-2-apiary-manager.vercel.app)

## Teknoloji

- React 19 + TypeScript
- Vite 6
- Supabase Auth ve PostgreSQL
- Vercel ile üretim dağıtımı
- GitHub Actions ile TypeScript ve üretim derlemesi kontrolü

## Geliştirme ortamı

Node.js 20 veya üzeri gerekir.

1. Depoyu klonlayın.
2. Bağımlılıkları yükleyin:

   ```bash
   npm install
   ```

3. Ortam dosyasını oluşturun:

   ```bash
   cp .env.example .env.local
   ```

4. Supabase proje bilgilerini `.env.local` dosyasına girin.
5. Geliştirme sunucusunu başlatın:

   ```bash
   npm run dev
   ```

## Ortam değişkenleri

- `VITE_SUPABASE_URL`: Supabase proje URL'si.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Supabase publishable/anon istemci anahtarı.

Bu değişkenler tarayıcı paketine dahil edilir. Buraya hiçbir zaman `service_role` anahtarı, veritabanı parolası veya başka bir sunucu sırrı koymayın. Erişim kontrolü Supabase tarafında RLS politikalarıyla yapılmalıdır.

## Kontroller

Yerel TypeScript kontrolü:

```bash
npx tsc --noEmit
```

Üretim derlemesi:

```bash
npm run build
```

GitHub Actions, `main` dalına gönderilen commit'lerde bu iki kontrolü otomatik çalıştırır.

## Dağıtım

Vercel projesi GitHub deposunun `main` dalına bağlıdır. Vercel proje ayarlarında yukarıdaki iki ortam değişkeninin Production ortamına tanımlı olması gerekir. Yeni `main` commit'leri otomatik dağıtımı başlatır.

## Veri güvenliği ve yedekleme

Uygulama verileri Supabase projesinde saklanır; kaynak kod deposu uygulama kodunu içerir, kullanıcı kayıtlarının yedeği değildir. Supabase veritabanı için düzenli yedekleme ve geri yükleme planı ayrıca etkin tutulmalıdır. Şema veya kullanıcı verisi değişiklikleri, açıkça planlanmadan üretim veritabanında uygulanmamalıdır.
