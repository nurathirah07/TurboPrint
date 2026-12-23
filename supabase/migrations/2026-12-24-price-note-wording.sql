-- Clearer urgent-order line under the Jersey Guide price list (2026-12-24).
-- "Ready in as little as 1 day" read as if every order took a day; the new
-- line says 1 day is for urgent orders, agreed on WhatsApp first.
-- Changes the note only if it still has the old built-in wording, so a note
-- the owner has already rewritten in Admin > Jersey Guide is kept.

update public.settings
set price_note = 'In a hurry? Ask us on WhatsApp – urgent orders can be ready in 1 day.',
    price_note_ms = 'Perlu cepat? Tanya kami di WhatsApp – order urgent boleh siap dalam 1 hari.'
where price_note = 'Urgent orders welcome: ready in as little as 1 day.'
  and price_note_ms = 'Terima order urgent: siap sepantas 1 hari.';
