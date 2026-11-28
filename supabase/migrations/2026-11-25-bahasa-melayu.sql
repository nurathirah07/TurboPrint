-- The website in English and Bahasa Melayu (DESIGN.md, Revision 13).
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run. Safe to run again.

-- 1. A Bahasa Melayu version beside each text the owner types in Admin.
--    Empty = the Malay website shows the English text.
alter table public.settings
  add column if not exists tagline_ms text,
  add column if not exists hero_title_ms text,
  add column if not exists hero_subtitle_ms text,
  add column if not exists about_ms text,
  add column if not exists highlights_ms text;
alter table public.categories add column if not exists name_ms text;
alter table public.faqs
  add column if not exists question_ms text,
  add column if not exists answer_ms text;
alter table public.media add column if not exists caption_ms text;
alter table public.products
  add column if not exists description_ms text,
  add column if not exists badge_ms text;

-- 2. Starting translations of the text on the site on 2026-11-25 (edit them in Admin).
--    Each one is filled in only while its Malay box is empty and the English is still the
--    text it translates, so running this again never overwrites anything.
update public.settings set
  tagline_ms = case when tagline_ms is null and tagline = 'From Concept, to Fabric.'
    then 'Dari Konsep, ke Fabrik.' else tagline_ms end,
  hero_title_ms = case when hero_title_ms is null and replace(hero_title, E'\r', '') = E'From Concept, \nTo Fabric.'
    then E'Dari Konsep,\nke Fabrik.' else hero_title_ms end,
  hero_subtitle_ms = case when hero_subtitle_ms is null and hero_subtitle = 'Custom sublimation jerseys and team merch, designed and printed by TurboPrint.'
    then 'Jersi sublimasi tempahan khas dan barangan pasukan, direka dan dicetak oleh TurboPrint.' else hero_subtitle_ms end,
  about_ms = case when about_ms is null and about like 'Founded in 2026, TurboPrint is a sublimation printing company%'
    then E'Ditubuhkan pada 2026, TurboPrint ialah syarikat percetakan sublimasi yang membawa pakaian dan barangan anda daripada idea hingga menjadi produk siap. Kami mengendalikan setiap peringkat, daripada konsep dan reka bentuk hinggalah pengeluaran produk akhir. Ini bermakna anda berurusan dengan satu pasukan dari awal hingga akhir.\n\n'
      || E'Kami pakar dalam percetakan sublimasi dan reka bentuk khas untuk pelbagai produk, termasuk baju-T, jersi, trofi, pingat, plak dan lanyard. Kami bekerjasama dengan pasukan sukan, syarikat, sekolah, penganjur acara dan individu.\n\n'
      || E'Kualiti dan keselesaan diutamakan dalam setiap produk yang kami hasilkan. Cetakan sublimasi kami terang, tahan lama dan tidak pudar, jadi warna dan reka bentuk anda kekal tajam walaupun kerap dibasuh. Setiap pakaian dijahit dengan kemas, menjadikannya tahan lasak dan selesa dipakai.\n\n'
      || 'Belum ada reka bentuk? Tiada masalah. Pasukan reka bentuk kami akan membantu merealisasikan idea anda, sama ada jersi pasukan, lanyard untuk acara korporat atau set trofi kejohanan.'
    else about_ms end
where id = 1;

update public.categories as c
set name_ms = v.name_ms
from (values
  ('others', 'Others', 'Lain-lain'),
  ('jerseys', 'Jerseys', 'Jersi'),
  ('sport-series', 'Sport Series', 'Siri Sukan'),
  ('batch-series', 'Batch Series', 'Siri Batch'),
  ('batik-series', 'Batik Series', 'Siri Batik'),
  ('t-shirt', 'T-Shirt', 'Baju-T'),
  ('trophy', 'Trophy', 'Trofi'),
  ('medal', 'Medal', 'Pingat'),
  ('plaque', 'Plaque', 'Plak'),
  ('lanyard', 'Lanyard', 'Lanyard')
) as v(slug, name, name_ms)
where c.slug = v.slug and c.name = v.name and c.name_ms is null;

update public.faqs as f
set question_ms = v.question_ms, answer_ms = v.answer_ms
from (values
  ('How do I order?',
   'Bagaimana cara membuat tempahan?',
   'Tekan mana-mana butang WhatsApp di laman ini. Borang ringkas akan dibuka di WhatsApp: isi butiran anda, hantar, dan kami akan membalas untuk berbincang tentang tempahan anda.'),
  ('How much does it cost?',
   'Berapakah harganya?',
   'Harga bergantung pada reka bentuk dan kuantiti, jadi setiap tempahan diberi sebut harga secara peribadi. Hantar butiran anda melalui WhatsApp dan kami akan memberikan harga.')
) as v(question, question_ms, answer_ms)
where f.question = v.question and f.question_ms is null;
