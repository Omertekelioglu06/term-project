# Mimari

## Proje sahipleri

- 230212018 Ömer Yiğit Tekelioğlu
- 260212330 Atilla Gel

Tek Next.js uygulaması. Sayfalar `app/`, form eylemleri `lib/actions.js` ve `lib/tracking-actions.js`, kayıt kuralları `lib/*.js`, şema `db/migrations`. Proje test listesi `app/projects/[id]/tests/page.js` içindedir. Sol menü `components/side-nav.js` içindedir ve ağacı `app/api/projects/[id]/nav/route.js` üzerinden okur. Arama `app/search/page.js` ve `lib/search.js` içindedir. Üst assistant `components/assistant-bar.js` içindedir. Cevap `lib/assistant-actions.js` ve `lib/llm.js` üzerinden dil modelinden gelir. Silme formları `components/delete-form.js` içindedir. Geri ve ileri `components/history-buttons.js` içindedir.

Kalıcı veri PostgreSQL'dedir. Redis proje özeti ve sprint panosunu 30 saniye tutar. Anahtarlar `lib/cache.js` içindedir. Yazma işlemi commit olduktan sonra `lib/invalidate.js` ilgili anahtarları siler. Redis kapalıysa okuma PostgreSQL'e döner ve yazma devam eder. `/readyz` yalnızca PostgreSQL'e bakar.

Sayfalar oturum çerezi ister. `/login`, `/healthz`, `/readyz`, `/api/health` ve `/api/ready` açıktır. Kullanıcı adı, şifre ve oturum anahtarı ortam değişkenindedir. Oturum anahtarı depoya yazılmaz. Demo girişi README'nin ilk satırındadır. Üçünden biri yoksa giriş kapalı kalır. Oturum 12 saat sürer.

Uygulama diske kalıcı dosya yazmaz. `PORT` yoksa 8080 dinler. İmaj `Dockerfile` içinde `node:22.24.0-alpine` ve `USER node` kullanır.

## Veri

- `projects` — ad, açıklama, `archived_at`
- `epics` — proje, başlık, açıklama, öncelik, `archived_at`
- `requirements` — epic, başlık, açıklama, kabul kriteri, `content_version`
- `test_scenarios` — gereksinim, başlık, ön koşul, `definition_version`
- `test_steps` — senaryo, sıra, işlem, beklenen sonuç
- `sprints` — proje, ad, hedef, tarihler, Planned/Active/Completed
- `sprint_requirements` — sprint ve gereksinim çifti, tekil
- `test_runs` — senaryo, sürümler, başlık kopyası, durum, başlangıç, tamamlanma
- `test_run_steps` — adım kopyası, sonuç, gerçekleşen sonuç, neden Passed veya Failed. Passed ve Failed kaydında açıklama zorunludur. Not Run açıklamasız kalabilir. Eski satırlar boş açıklamayla durur.

Silme onaydan sonra yapılır. Alt kayıtlar yabancı anahtarla bağlıdır ve üst kayıt silinince birlikte silinir. Başka projenin gereksinimi sprinte yazılmaz.
