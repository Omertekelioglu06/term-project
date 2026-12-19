# AI kullanım günlüğü

## Proje sahipleri

- 230212018 Ömer Yiğit Tekelioğlu
- 260212330 Atilla Gel

17 Aralık 2026. Kod asistanı, istenen ilk sürümü `C:\Users\bhtyr\term-project` içinde hazırladı. Commit, push, VibeHub ayarı, build veya deploy yapılmadı.

## Okunan kaynak

- VibeHub `nextjs-15` dağıtım yönergesi. Mevcut servis portu 8080 olduğu için uygulama ve `EXPOSE` 8080 bırakıldı. `/healthz` ve `/readyz` eklendi. İstenen `/api/health` ve `/api/ready` de aynı kontrollere bağlandı.
- Depoda yalnızca `# CENG413 Term Project` başlıklı `README.md` vardı. `.vibehub` uydurulmadı.

## Ortam

- Bilgisayarda Node.js PATH üzerinde yoktu. Kontroller için Node.js 22.24.0 geçici indirildi; sisteme kalıcı kurulmadı.
- Docker Desktop kapalıydı, test için açıldı.
- Tek kullanımlık PostgreSQL `postgres:16.10-alpine`, `127.0.0.1:54329`, veritabanı `termproject_test`. Migration yalnızca bu yerel hedefe test tarafından uygulandı. Konteyner sonra silindi.

## Yapılan düzeltmeler

- İlk `npm test` üç yerde kaldı: öncelik sırası düşükten başlıyordu, bir assertion `true` dönmüyordu, `node --test` klasör yolunu çalıştırmıyordu. Öncelik sırası kritik → düşük olacak şekilde düzeltildi. İkinci çalıştırmada 14 test geçti.
- Production build bir kez `align-items: end` için autoprefixer uyarısı verdi. `flex-end` yapıldı. Sonraki build uyarı vermeden bitti.

## Kontroller

- `npm test`: 14 geçti, 0 kaldı. Entegrasyon testi proje, arşiv ve epic kayıtlarını geçici veritabanında denedi.
- `npm run lint`: ESLint uyarısı veya hatası yok. `next lint` komutunun Next.js 16'da kalkacağına dair bilgilendirme yazdı.
- `npm run build`: Next.js 15.5.31, başarılı.
- `docker build -t term-project:local .`: başarılı. İmaj kullanıcısı `node`, açık port `8080`.
- İmaj DATABASE_URL olmadan çalıştırıldı: `/healthz` ve `/api/health` 200, `/readyz` ve `/api/ready` 503, proje sayfası veritabanı eksikliğini gösterdi. Smoke konteyneri silindi.
- `npm install` 1 orta ve 1 yüksek bağımlılık uyarısı yazdı. Sürümler zorla değiştirilmedi.

## İkinci sürüm

17 Aralık 2026. Aynı klasörde gereksinim, test senaryosu, sprint, test çalıştırması ve sprint panosu eklendi. Yeni şema `db/migrations/002_requirements_tests_sprints.sql` dosyasıdır. `001` değiştirilmedi. Migration yerel `termproject` veritabanına uygulandı; mevcut proje ve epic satırları silinmedi. Commit, push veya deploy yapılmadı.

Durum hesabı `lib/status.js` içindedir. Ürün kararları `PRODUCT.md` dosyasına yazıldı: güncel sonuç son başlatılan çalıştırmadır; gereksinim veya senaryo sürümü değişince eski Passed ve eski Failed güncel sayılmaz; geçmiş satır durur.

## İkinci sürümde düzeltilen hata

Sprint panosundaki düz form, sunucu eylemine `FormData` nesnesini ilk argüman olarak verir. Eylem ikinci argümanı okuyordu ve `get` çağrısı düşüyordu. İmza tek `formData` argümanına çekildi. Aynı ekleme yeniden denendi ve gereksinim panoda göründü.

## İkinci sürüm kontrolleri

- `npm.cmd test`: 16 geçti, 0 kaldı. Kayıt testleri yalnızca adı `_test` ile biten veritabanında çalıştı.
- `npm.cmd run lint`: ESLint uyarısı veya hatası yok. `next lint` komutunun Next.js 16'da kalkacağına dair bilgilendirme yine yazdı.
- `npm.cmd run build`: Next.js 15.5.31, başarılı. Build öncesi 8080 üzerindeki geliştirme sunucusu durduruldu; build bitince yeniden açıldı.
- Tarayıcı: Kütüphane Yönetim Sistemi, Kitap ödünç alma, gereksinim ve kabul kriteri, iki sıralı adım, sprint, başarısız çalıştırma. Test, gereksinim ve pano Failed oldu. Yeni çalıştırmada iki adım da Passed oldu. Pano Verified oldu. İlk çalıştırma Failed ve kendi adım metniyle durdu.

## Üçüncü tur

17 Aralık 2026. Epic arşivi, senaryo ön koşulu, çalıştırma tamamlanma zamanı, Redis önbelleği ve kütüphane demo tohumu eklendi. `001` ve `002` migration dosyaları değiştirilmedi. `003_epic_archive_and_run_times.sql` yerel `termproject` veritabanına uygulandı. Mevcut proje ve epic satırları silinmedi.

## Gözlenen hata ve düzeltme

- Sprint panosundaki düz form bir önceki turda düzeltilmişti.
- `redis` 6 paketi Next geliştirme derleyicisinde `stream` modülünü bulamadı. Kapatma kodu `lib/shutdown.js` içine alındı ve `redis` sunucu paketinin dışında bırakıldı. Sonraki production build uyarı vermeden bitti.
- İlk test çalıştırması Redis bağlantısı açık kaldığı için süreç kapanmadı. Testlerin `finally` bloğu önbellek istemcisini kapatıyor.

## Kontroller

- `npm.cmd test`: 19 geçti, 0 kaldı. Önbellek testi isabet, silme sonrası yeniden okuma ve kapalı Redis kapısında yükleyicinin PostgreSQL yoluna dönmesini denedi.
- `npm.cmd run lint`: ESLint hatası yok. `next lint` kalkacağına dair bilgilendirme yine yazdı.
- `npm.cmd run build`: Next.js 15.5.31, son çalıştırma uyarısız başarılı.
- `docker build -t term-project:local .`: imaj kullanıcısı `node`, açık port `8080`. `/healthz` 200, PostgreSQL ayaktayken `/readyz` 200. Smoke konteyneri silindi.
- `npm.cmd run db:seed` iki kez çalıştı. İkincide proje, epic, sprint, 3 gereksinim ve 5 senaryo duran kayıt olarak sayıldı; yeni satır eklenmedi.
- Tarayıcı: sprint ilk açılışta 3 gereksinim Waiting for tests. Redis konteyneri durunca pano aynı sayıları PostgreSQL'den gösterdi. TC-LIB-01'in ilk üç adımı Passed, son adımı Failed oldu; çalıştırma ve FR-LIB-01 Failed, pano Failed 1 ve sprint Active kaldı. İkinci çalıştırma tamamen Passed olunca FR-LIB-01 Waiting for tests kaldı çünkü TC-LIB-02 henüz yoktu. TC-LIB-02 Passed olunca FR-LIB-01 Verified oldu. TC-LIB-03, 04 ve 05 aynı sunucu fonksiyonuyla simüle Passed kaydedildi. Pano Verified 3, Failed 0, sprint Active. İlk Failed çalıştırma ve “kitap hâlâ müsait” metni duruyor. Epic arşivlenip geri alındı; proje açıklaması kaydedildi.
- `npm install` hâlâ 1 orta ve 1 yüksek bağımlılık uyarısı veriyor. Sürümler zorla değiştirilmedi.

## Bağımlılık ve derleme uyarısı

17 Aralık 2026. `npm audit` iki bulgu gösterdi: PostCSS 8.4.31 üzerindeki yüksek ve orta kayıtlar, Next 15.5.31 üzerinden geliyordu. `npm audit fix` bunları yalnızca Next 16.5.3 major yükseltmesiyle kapatıyordu. `--force` kullanılmadı. `package.json` içinde PostCSS 8.5.35 override edildi. Sonraki `npm audit` 0 bulgu yazdı.

`instrumentation.js` uyarısı, kapatma dosyasının değişken `import()` ifadesinden geliyordu. Yol sabitlendi ve webpack'in bu dosyayı paketlememesi istendi. `npm.cmd run build` uyarı vermeden bitti.

- `npm.cmd test`: 19 geçti, 0 kaldı.
- `npm.cmd run lint`: ESLint hatası yok.
- `docker build -t term-project:local .`: imaj kullanıcısı `node`. PostgreSQL ayaktayken `/healthz` 200 ve `/readyz` 200. Smoke konteyneri silindi.

## Yayın öncesi düzeltme

17 Aralık 2026. Standalone imaj `scripts/migrate.js` içeriyordu ama `db/migrations` SQL dosyalarını içermiyordu. Dockerfile bu klasörü imaja kopyalıyor. Migration oturumu `pg_advisory_lock(413018)` alıyor; ikinci açılış aynı kilidi bekler. `npm.cmd test` 19 geçti. Yeni imajda üç SQL dosyası vardı. Kullanıcı `node`. PostgreSQL bağlıyken `/healthz` ve `/readyz` 200.

VibeHub build `vibehub-build-d2ccec63-927652` imaj taramasında durdu. Yüksek ve kritik bulgular çalışma imajındaki npm CLI altındaydı. Uygulama `node server.js` ile açıldığı için runner aşamasında npm silindi. BusyBox `1.38.0-r9` orta bulgusu `1.38.0-r10` sürümüne yükseltildi. SBOM adımı tarama durunca 143 ile kesildi; ayrı bir bulgu logu yoktu. Taramalar kapatılmadı. Yeni yerel imajda npm yok, `/healthz` ve `/readyz` 200.

İkinci build `vibehub-build-d2ccec63-b9422f` Succeeded. Secret, SAST, bağımlılık, imaj taraması ve SBOM geçti. İmaj taraması “no findings at/above high” yazdı. Commit `a760993dc663396bc1d1448d49545bf603cce930`. PostgreSQL 16.6 ve Redis 7.4.1-alpine Running, fakat `ceng413-230212018-web` servisine bağlı değiller. `linked_components` boş olduğu için deploy yapılmadı. Web adresi de yayımlı değil.

Bağlantıdan sonra release `20261217.2` deploy edildi. Pod `1/1` ready, yeniden başlatma 0. Limitler 300m CPU ve 350Mi bellek. `/healthz` ve `/readyz` yayın adresinde 200. Tarayıcıda proje, epic, FR-LIB-01, dört adımlı TC-LIB-01 ve sprint oluşturuldu. Çalıştırma öncesi pano Waiting 1. Son adım Failed olunca çalıştırma, gereksinim ve pano Failed oldu; sprint Active kaldı. İkinci çalıştırma Passed oldu. Eski Failed kaydı ve “kitap hâlâ müsait” metni duruyor. Sayfa yeniden yüklenince proje ve pano duruyor. FR-LIB-02, FR-LIB-03 ve TC-LIB-02..05 yayın veritabanına eklenmedi. Uzak Redis durdurulmadı.

Aynı yayın veritabanına, mevcut proje ve epic silinmeden FR-LIB-02, FR-LIB-03, TC-LIB-02, TC-LIB-03, TC-LIB-04 ve TC-LIB-05 eklendi. TC-LIB-02 eklenince FR-LIB-01 Waiting for tests oldu. TC-LIB-02 Passed olunca FR-LIB-01 Verified oldu. TC-LIB-04 Passed iken TC-LIB-05 çalışmadığı için FR-LIB-03 Waiting for tests kaldı. TC-LIB-03 ve TC-LIB-05 de simüle Passed kaydedildi; reddedilen işlem beklenen sonuçtu. Pano yenilemede Verified 3, Failed 0, sprint Active. Eski TC-LIB-01 Failed kaydı ve “kitap hâlâ müsait” metni duruyor. Epic açıklaması kaydedildi. Uzak Redis durdurulmadı.

FR-LIB-01 altına TC-LIB-06 eklendi. İkinci adım Failed kaydedildi; gerçekleşen metin “kitap hâlâ müsait göründü”. Çalıştırma ve FR-LIB-01 Failed. TC-LIB-01 ve TC-LIB-02 Passed kaldı. Sprint Active.

Çalıştırma adımına “Açıklama” alanı eklendi. Etiket önce “Neden Passed veya Failed” idi. Alan proje, gereksinim ve pano sayfalarında yok; yalnız çalıştırma sayfasında. Release `20261217.3`, commit `94386a32766ffd3fb742f10f40537b39e1b8dc16`. İmaj taraması yüksek bulgu yazmadı. TC-LIB-06 açıklamaları yayın sayfasına kaydedildi. TC-LIB-04 çalıştırmasında 2. ve 3. adımın gerçekleşen sonucu ile üç adımın açıklaması boştu; simüle Passed metinleri kaydedildi. TC-LIB-01 iki çalıştırma, TC-LIB-02, TC-LIB-03 ve TC-LIB-05 içindeki boş gerçekleşen sonuç ve açıklama alanları da dolduruldu. Sonuçlar değişmedi.

Siteye giriş kapısı eklendi. Kullanıcı adı, şifre ve oturum anahtarı kaynak koduna yazılmadı. `/healthz` ve `/readyz` açık kaldı. Passed, beklenen sonuç gerçekleşince yazılır; red beklenen sonuçsa işlem reddedilse de Passed olur. Failed, beklenen sonuç gerçekleşmeyince yazılır. Bu iki sonuç açıklamasız kaydedilemez. Not Run açıklamasız kalabilir. Eski satırlar boş açıklamayla durur.

Giriş kapısı release `20261217.4` ile yayınlandı. İmaj commit'i `0e8223779eb6f8217148886d25888ccdb8684e7b`. İmaj taraması yüksek bulgu yazmadı. Yayın adresinde girişsiz `/projects` isteği `/login` adresine döndü. `/healthz` 200 kaldı.

## Doküman düzeltmesi

19 Aralık 2026. README, `PRODUCT.md` ve `docs/ARCHITECTURE.md` güncel koda göre düzeltildi. Proje sahipleri bu dosyaların başına yazıldı. README yerel giriş ayarını, tohumun `TC-LIB-01`–`TC-LIB-05` ile sınırlı olduğunu ve Açıklama alanını yazmıyordu. `PRODUCT.md` hâlâ giriş yok diyordu. Şifre dokümana yazılmadı. Bu düzeltme çalışan imajı değiştirmez.
