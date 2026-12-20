# Takip

## Proje sahipleri

- 230212018 Ömer Yiğit Tekelioğlu
- 260212330 Atilla Gel

CENG413 dönem projesi için gereksinim, sprint ve test takip uygulaması. Kütüphane örneği bu uygulamanın içine giren bir projedir; ayrı bir ödünç alma sistemi değildir.

## Bu sürüm

- Proje oluşturulur, listelenir, düzenlenir ve arşivlenir. Aktif, arşiv ve tümü filtreleri vardır.
- Epic bir projenin altındadır. Başlık, açıklama ve öncelik düzenlenir. Epic de arşivlenir. Aktif, arşiv ve tümü filtreleri vardır.
- Öncelik sırası: kritik, yüksek, orta, düşük. Seçilmezse kayıt `medium` olur.
- Gereksinim bir epic altındadır. Başlık, açıklama ve kabul kriterleri zorunlu uzunluk kontrolünden geçer. Liste epic ve hesaplanan duruma göre süzülür.
- Gereksinim detayında epic, bağlı sprintler ve testler görünür.
- Test senaryosu bir gereksinime bağlıdır ve hangi gereksinimi doğruladığı yazılır. Ön koşul, sıralı adımlar ve beklenen sonuçlar vardır. Adım eklenir, düzenlenir, çıkarılır ve sıralanır.
- Senaryo kopyası başlığı, ön koşulu ve adımları alır. Çalıştırma geçmişini almaz.
- Sprint bir projenin altındadır. Ad, hedef, başlangıç ve bitiş tarihi vardır. Bitiş, başlangıçtan önce olamaz. Durum adları Planned, Active ve Completed. Bu adlar uygulama tercihidir.
- Sprint yalnızca aynı projenin gereksinimlerini bağlar.
- Her çalıştırma ayrı bir TestRun olur. Başlangıç ve, Passed veya Failed ise, tamamlanma zamanı durur. Adım sonuçları Not Run, Passed ve Failed olabilir.
- Passed veya Failed adımda Açıklama zorunludur. Not Run açıklamasız kalabilir. Açıklama yalnızca çalıştırma sayfasındadır.
- Passed, beklenen sonuç gerçekleşince yazılır. Red beklenen sonuçsa işlem reddedilse de Passed olur. Failed, beklenen sonuç gerçekleşmeyince yazılır.
- Çalıştırma, testin ve adımların o andaki kopyasını saklar.
- Sonuçlar kaydedilince sayfa, o senaryonun geçmiş çalıştırmalarının listesine döner. Senaryo sayfasında geçmiş çalıştırmalar üstte, senaryo ve adımlar altındadır.
- Giriş kartının başlığı Üye girişi, üst yazı proje takip sistemidir. Şifreyi göster seçeneği vardır.
- Sol menü proje içinde proje, epic, gereksinim, test ve sprint sayfalarına gider. Proje içindeki testlerin ayrı listesi vardır.
- Açılışta Ne yapmak istiyorsun kutusu seçilen veya yazılan işe göre ilgili adrese gider.
- Sprint panosu gereksinimi, epic'ini, hesaplanan durumunu ve test özetini gösterir. Verified, Failed ve Waiting for tests sayılır.
- Proje özeti ve sprint panosu Redis'te 30 saniye önbelleğe alınır. Commit sonrası bu anahtarlar silinir. Redis yoksa PostgreSQL okunur.

## Durum kararları

Hesap `lib/status.js` içindedir.

- Adımı olmayan çalıştırma başlatılamaz. Boş adım listesi Passed sayılmaz.
- Herhangi bir adım Failed ise TestRun Failed.
- En az bir adım vardır ve hepsi Passed ise TestRun Passed.
- Hepsi Not Run ise TestRun Not Run. Karışık Passed ve Not Run ise In Progress.
- Güncel sonuç, en son başlatılan çalıştırmadır. Yeni çalışma açılınca eski Passed sonuç gereksinimi Verified tutmaz.
- Gereksinim `content_version` başlık, açıklama veya kabul kriteri değişince artar. Senaryo `definition_version` başlık, ön koşul veya adım değişince artar.
- Saklanan sürüm güncel sürümden farklıysa eski Passed ve eski Failed güncel sayılmaz. Geçmiş satır durur.
- Testi olmayan gereksinim Waiting for tests olur. Verified sayılmaz.
- Herhangi bir güncel test Failed ise gereksinim Failed.
- En az bir test vardır ve güncel sonuçların hepsi Passed ise gereksinim Verified.
- Bunun dışındaki durumlar Waiting for tests.

## Arşiv ve sprint

- Proje arşivi satırı silmez. Proje adı ve açıklaması değişebilir. Epic ve alt kayıtlar değişmez.
- Epic arşivi satırı silmez. Epic başlığı, açıklaması ve önceliği değişebilir. Altındaki gereksinim ve test içeriği değişmez.
- Bir gereksinim birden fazla sprintte durabilir. Durum sprint satırına kopyalanmaz; her pano aynı güncel hesabı gösterir.
- Sprint durumu test sonucundan bağımsızdır. Başarısız test sprinti Completed veya Failed yapmaz.
- Aynı ada izin verilir. Bir projede birden fazla Active sprint olabilir.
- Veritabanı yokken boş liste başarılı kayıt gibi gösterilmez.

## Giriş

- Sayfalar oturum çerezi ister. `/login`, `/healthz`, `/readyz`, `/api/health` ve `/api/ready` açıktır.
- Kullanıcı adı, şifre ve oturum anahtarı ortam değişkenindedir. Depoya yazılmaz.
- Üç değişkenden biri yoksa giriş kapalı kalır. Yanlış bilgi sayfaları açmaz.
- Oturum 12 saat sürer. Çıkış çerezi siler.
- Rol, kanıt dosyası ve uygulama içi yapay zeka yoktur.
