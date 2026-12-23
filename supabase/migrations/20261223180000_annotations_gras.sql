-- « Gras » sur un passage du cours (menu de sélection de Cours). Les annotations existantes restent sans gras.
alter table public.study_annotations add column gras boolean not null default false;
alter table public.study_annotations add constraint study_annotations_gras_check check (kind = 'passage' or not gras);
