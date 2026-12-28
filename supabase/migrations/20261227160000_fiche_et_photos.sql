-- L'IA fait une fiche de révision, et lit une page de cahier prise en photo (Damien, 27 déc. 2026).
-- Fiche : comme les autres travaux, 1 crédit par tranche de 4 000 caractères. Photo : 1 crédit par photo, une image par appel.
-- Réservé à Pro et Worker par ia_reserver, comme tout ce qui n'est pas « cartes » ; mêmes limites par heure et budget du jour.
alter table public.ia_prix drop constraint ia_prix_type_check;
alter table public.ia_prix add constraint ia_prix_type_check check (type in ('cartes', 'resume', 'expliquer', 'quiz', 'zvi', 'fiche', 'photo'));
insert into public.ia_prix (type, caracteres_par_credit, credits_min, credits_max, caracteres_max, centimes_par_credit)
  values ('fiche', 4000, 1, 10, 40000, 0.5), ('photo', 1000, 1, 1, 1000, 1);
