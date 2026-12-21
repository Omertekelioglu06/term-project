# CENG413 Term Project

## Proje sahipleri

- 230212018 Ömer Yiğit Tekelioğlu
- 260212330 Atilla Gel

Gereksinim, sprint ve test takibi. Proje ve epic yönetimi, gereksinim, kabul kriteri, sıralı test adımı, sprint ve test çalıştırması vardır. Durumlar sunucuda hesaplanır. Kalıcı kayıt PostgreSQL'dedir. Redis yalnızca proje özeti ve sprint panosu için kısa ömürlü önbellektir.

Arayüz İngilizcedir. Sol menü proje seçilince epic, gereksinim, test ve sprint dallarını açar. Bir gereksinim veya onun testi açılınca o gereksinimin testleri altta görünür. Üstte Back, Forward, arama ve yazılı istek kutusu vardır. Arama proje, epic, gereksinim, test ve sprint adlarında geçer. Üstteki AI assistant soruyu dil modeline gönderir ve cevabı aynı sayfada gösterir. Proje, epic, gereksinim, sprint ve test silinebilir. Silmeden önce onay kutusu işaretlenir.

Sayfalar giriş ister. `/login`, `/healthz`, `/readyz`, `/api/health` ve `/api/ready` açıktır. Kullanıcı adı, şifre ve oturum anahtarı ortam değişkenindedir; depoya yazılmaz. Üçünden biri yoksa giriş kapalı kalır. Oturum çerezi 12 saat geçerlidir.

Çalıştırma adımında sonuç Passed veya Failed ise **Description** zorunludur. Not Run açıklamasız kalabilir. Açıklama yalnızca çalıştırma sayfasındadır. Sonuçlar kaydedilince sayfa senaryodaki geçmiş çalıştırma listesine döner.

## Bilgisayarı yeniden açınca

Bu bilgisayarda Node.js sistem PATH'inde yok. Kullanılan geçici kurulum:

`C:\Users\bhtyr\AppData\Local\Temp\term-project-node\node-v22.24.0-win-x64`

Bu klasör Windows Temp dizinindedir ve disk temizliği onu silebilir. `node.exe` yoksa Node.js 22 kurun ya da aynı sürümü yeniden indirin.

PostgreSQL verisi kalıcı Docker volume'unda durur: `term-project_termproject_pg`. Konteyner bunu `/var/lib/postgresql/data` olarak bağlar. Yeniden başlatma volume'u silmez. `docker compose down -v` siler; onu çalıştırmayın. Redis'in volume'u yoktur; önbellek kapanınca silinir ve PostgreSQL'den yeniden kurulur.

PowerShell'de:

```powershell
& "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe"
cd C:\Users\bhtyr\term-project
docker compose up -d
$env:PATH = "C:\Users\bhtyr\AppData\Local\Temp\term-project-node\node-v22.24.0-win-x64;" + $env:PATH
npm.cmd run dev
```

PowerShell'de `npm` yazmak `npm.ps1` dosyasını çalıştırır. Execution policy bu dosyayı engeller. `npm.cmd` aynı işi yapar; policy ayarını değiştirmeyin.

Docker Desktop zaten açıksa ilk satır gerekmez. `docker compose up -d` PostgreSQL volume'unu kullanır ve Redis'i `127.0.0.1:6379` üzerinde açar. Redis internete açılmaz. `.env` içindeki `DATABASE_URL` yerel veritabanını gösterir: `127.0.0.1:5432`, veritabanı `termproject`. `REDIS_URL` yoksa veya Redis kapalıysa sayfalar PostgreSQL'den okunur. Aynı dosyada `AUTH_USERNAME`, `AUTH_PASSWORD` ve `SESSION_SECRET` dolu olmalıdır. Uygulama `http://localhost:8080/login` adresinden açılır.

Migration bu volume'a uygulanmış durumda. Yeniden çalıştırmak satır silmez; yalnızca bekleyen migration dosyasını uygular.

## Yerel çalıştırma

Node.js 22 ve npm gerekir. Bu bilgisayarda yukarıdaki geçici kurulumu PATH'e ekleyin. Aşağıdaki `npm` komutları bash içindir. PowerShell'de bunların yerine `npm.cmd` kullanın. Bağımlılıklar:

```bash
npm install
```

Geliştirme veritabanı için Docker:

```bash
docker compose up -d
```

Bu komut `postgres:16.10-alpine` imajını `localhost:5432` üzerinde, veritabanı `termproject`, kullanıcı ve parola `postgres` ile açar. Parola yalnızca yerel geliştirme içindir.

`.env` yoksa `.env.example` dosyasını `.env` olarak kopyalayın. Bu çalışmadaki `.env` duruyor; üzerine yazmayın. Uygulama `DATABASE_URL` okur. Adres yoksa sayfalar kayıt yokmuş gibi görünmez; bağlantı eksikliğini yazar. Giriş için `AUTH_USERNAME`, `AUTH_PASSWORD` ve `SESSION_SECRET` değerlerini `.env` içine yazın. Bu üç değer örnek dosyada boştur ve depoya eklenmez.

Migration yalnızca yerel hostlara (`localhost`, `127.0.0.1`, `::1`) uygulanır. Başka bir geliştirme veritabanı kullanılacaksa önce hedefin geliştirme ortamı olduğunu doğrulayın, sonra host adını `MIGRATE_ALLOWED_HOSTS` içine yazın.

```bash
npm run db:migrate
npm run dev
npm run db:seed
```

`db:seed` yalnızca yerel veritabanına yazar. `Kütüphane Yönetim Sistemi` ve `Kitap ödünç alma` varsa onları yeniden oluşturmaz. Eksikse `FR-LIB-01`, `FR-LIB-02`, `FR-LIB-03` ve `TC-LIB-01`–`TC-LIB-05` kayıtlarını, bir de `Sprint 1 — Kitap ödünç alma` sprintini ekler. `TC-LIB-06` tohumda yoktur. Tohum test çalıştırması yazmaz. Mevcut metinleri ve test çalıştırmalarını değiştirmez. Sprint tarihi 2026-12-15 – 2026-12-21.

Yayın sitesindeki kütüphane kayıtları ve çalıştırmalar tarayıcıdan girildi. `db:seed` yayın veritabanına yazmaz.

Uygulama `http://localhost:8080/login` adresindedir. Port, VibeHub servisinin mevcut `8080` ayarı ile aynıdır.

## Redis

`REDIS_URL` yalnızca sunucuda okunur. Anahtarlar `takip:project:{id}:summary` ve `takip:sprint:{id}:board` biçimindedir. TTL 30 saniyedir. SQL işlemi commit olduktan sonra ilgili projenin özeti ve sprint panoları silinir. Redis hatası yazmayı durdurmaz. `/readyz` Redis'e bakmaz; yalnızca PostgreSQL `SELECT 1` yapar.

VibeHub'da `MIGRATE_ON_START=true` açılışta bekleyen migration dosyalarını uygular. İmaj `db/migrations` klasörünü içerir. Eşzamanlı açılışlar PostgreSQL advisory lock ile sıraya girer; uygulanmış dosya yeniden çalışmaz. Komut satırındaki `npm run db:migrate` uzak hostu yine reddeder. Build sırasında veritabanı gerekmez.

## Test

Node.js yerleşik test çalıştırıcısı kullanılır.

```bash
npm test
```

Doğrulama testleri veritabanı istemez. Kayıt testleri `TEST_DATABASE_URL` ister. Veritabanı adının `_test` ile bitmesi zorunludur; test `projects` satırlarını ve onlara bağlı kayıtları siler. Geliştirme veritabanı `termproject` bu testte kullanılmaz. Ayrı veritabanı:

```bash
docker exec term-project-postgres-1 psql -U postgres -c "CREATE DATABASE termproject_test"
```

Konteyner adı `docker compose ps` çıktısına göre değişebilir. Sonra:

```bash
set TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/termproject_test
npm test
```

PowerShell'de:

```powershell
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@localhost:5432/termproject_test"
npm.cmd test
```

## Kontroller

- `GET /healthz` ve `GET /api/health` uygulamanın ayakta olduğunu döner. Veritabanına bakmaz. Giriş istemez.
- `GET /readyz` ve `GET /api/ready` veritabanına `SELECT 1` yapar. Bağlantı yoksa 503 döner. Giriş istemez.
- PowerShell: `npm.cmd run lint`
- PowerShell: `npm.cmd run build`
- GitHub Actions `.github/workflows/ci.yml` push ve pull request üzerinde `npm test` çalıştırır. PostgreSQL ve Redis servis olarak açılır. Güvenlik taraması bu testin yerine geçmez.

## VibeHub

Yayın adresi: [https://ceng413-230212018.okan-uni.atptech.services](https://ceng413-230212018.okan-uni.atptech.services)

Servis `ceng413-230212018-web`. PostgreSQL ve Redis platform bileşenlerinden `DATABASE_URL` ve `REDIS_URL` olarak bağlanır; bu adresler repoya yazılmaz. `MIGRATE_ON_START=true` yalnızca uygulanmamış migration dosyalarını çalıştırır. Çalışan sürüm `20261221.1`, imaj commit'i [`c5ee75e`](https://github.com/Omertekelioglu06/term-project/commit/c5ee75e96d4c49acc48aed820f09ce04016b0f5d). Sayfalar giriş ister. Kullanıcı adı, şifre ve oturum anahtarı VibeHub'da gizli ortam değişkenidir; repoda yoktur. `/healthz`, `/readyz`, `/api/health` ve `/api/ready` açık kalır. Giriş bilgisi sunumda proje sahiplerinden alınır. Dil modeli anahtarı da yalnızca sunucuda okunur.

Bu README güncellemesi imajı değiştirmez. Çalışan imaj `c5ee75e` commit'inden üretilmiştir.

## Docker imajı

`Dockerfile` üç aşamalıdır, `node:22.24.0-alpine` kullanır, `node` kullanıcısı ile çalışır ve `8080` portunu açar. `DATABASE_URL` imaja yazılmaz. Çalışma aşamasında npm silinir.

```bash
docker build -t term-project .
docker run --rm -p 8080:8080 \
  -e DATABASE_URL=postgres://postgres:postgres@host.docker.internal:5432/termproject \
  -e AUTH_USERNAME \
  -e AUTH_PASSWORD \
  -e SESSION_SECRET \
  term-project
```

Üç giriş değişkeni komutu çalıştıran ortamda dolu olmalıdır. Değerleri komut satırına veya depoya yazmayın. `REDIS_URL` verilmezse uygulama PostgreSQL ile devam eder.
