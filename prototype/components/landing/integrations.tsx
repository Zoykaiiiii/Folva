import { CalendarDays } from "lucide-react";

// Logos des intégrations : accueil (éventail) et carte Worker de /tarifs. Logos officiels en couleur : Google (serveur de marque), Outlook (CDN Microsoft),
// Spotify = tracé officiel en vert #1ED760, Notion = son logo noir sur blanc.
export type Integration = { nom: string; src?: string; d?: string; couleur?: string; Icone?: typeof CalendarDays; bientot?: boolean };
// Sans bientot : une carte dans l'éventail de l'accueil, qui doit alors avoir son texte (TXT.cartes).
export const INTEGRATIONS: Integration[] = [
  { nom: "Google Drive", src: "/landing/logos/google-drive.png" },
  { nom: "Google Agenda", src: "/landing/logos/google-agenda.png" },
  { nom: "Notion", d: "M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z" },
  { nom: "Spotify", d: "M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" },
  { nom: "Google Classroom", src: "/landing/logos/google-classroom.png", bientot: true },
  { nom: "Google Meet", src: "/landing/logos/google-meet.png", bientot: true },
  { nom: "Emploi du temps", Icone: CalendarDays },
  // Outlook : codé, mais ses clés manquent sur Supabase (réponse 503 le 24 déc. 2026). Retirer bientot quand elles y sont, et lui écrire sa carte (TXT.cartes de l'accueil).
  { nom: "Outlook", src: "/landing/logos/outlook.svg", bientot: true },
  // Canva : « Icon logo » officiel du pack de canva.dev (règles : icône sous 50 px, 8 px d'espace autour, couleurs intactes).
  { nom: "Canva", src: "/landing/logos/canva-icon.svg", bientot: true },
  { nom: "Todoist", d: "M21 0H3C1.35 0 0 1.35 0 3v3.858s3.854 2.24 4.098 2.38c.31.18.694.177 1.004 0 .26-.147 8.02-4.608 8.136-4.675.279-.161.58-.107.748-.01.164.097.606.348.84.48.232.134.221.502.013.622l-9.712 5.59c-.346.2-.69.204-1.048.002C3.478 10.907.998 9.463 0 8.882v2.02l4.098 2.38c.31.18.694.177 1.004 0 .26-.147 8.02-4.609 8.136-4.676.279-.16.58-.106.748-.008.164.096.606.347.84.48.232.133.221.5.013.62-.208.121-9.288 5.346-9.712 5.59-.346.2-.69.205-1.048.002C3.478 14.951.998 13.506 0 12.926v2.02l4.098 2.38c.31.18.694.177 1.004 0 .26-.147 8.02-4.609 8.136-4.676.279-.16.58-.106.748-.009.164.097.606.348.84.48.232.133.221.502.013.622l-9.712 5.59c-.346.199-.69.204-1.048.001C3.478 18.994.998 17.55 0 16.97V21c0 1.65 1.35 3 3 3h18c1.65 0 3-1.35 3-3V3c0-1.65-1.35-3-3-3z", couleur: "#E44332", bientot: true },
];

export function LogoIntegration({ g }: { g: Integration }) {
  if (g.src) return <img src={g.src} alt={`Logo ${g.nom}`} width={40} height={40} />; // le alt donne le nom (pas de texte masqué à côté pour ces logos)
  if (g.Icone) return <g.Icone aria-hidden="true" strokeWidth={1.5} />;
  if (g.couleur) return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={g.d} fill={g.couleur} /></svg>;
  if (g.nom === "Spotify") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11.5" fill="#000" /><path d={g.d} fill="#1ED760" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5 18.5 2.6 21 5.2v15.4L5.6 21.4 3 18.3V5.5z" fill="#fff" /><path d={g.d} fill="#000" /></svg>;
}
