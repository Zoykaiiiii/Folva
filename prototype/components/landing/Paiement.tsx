"use client";

import { useEffect, useRef, useState } from "react";
import type { Langue } from "@/lib/langue";
import { VENTE, aUnTableau, commander, connecter, etape, offreDuCompte, type Payante } from "./achat";
import { Mer, PRIX, TXT as OFFRES, parAn } from "./Offres";

// Le formulaire vient de Whop (docs.whop.com, élément « checkout ») : Folva ne voit jamais la carte. S'il ne s'affiche pas,
// un lien mène à la même commande sur whop.com.
type Cadre = { create(nom: "checkout", options: object): { mount(boite: HTMLElement): void }; destroy(): void };
type Whop = { checkout: { create(options: object): Cadre } };
declare global { interface Window { WhopElements?: () => Whop } }

const TXT = {
  fr: {
    rythme: "Rythme de paiement", annuel: "Annuel", mensuel: "Mensuel", prix: "Prix TTC", parMois: "Soit par mois", fin: "Renouvellement", debloque: "Ce que tu débloques",
    titre: "Ton paiement", compte: "Pour ton compte Folva\u00a0: ", charge: "Chargement du paiement…", rate: "Le paiement n’a pas abouti. Tu peux réessayer.",
    panne: "Le formulaire ne s’affiche pas.", ailleurs: "Payer sur la page Whop", reessayer: "Réessayer",
    legal: (an: boolean) => `Renouvelé ${an ? "chaque année" : "tous les 30 jours"} jusqu’à ce que tu résilies, quand tu veux.`, cgv: "Conditions de vente",
    sur: "Paiement sécurisé par Whop. Folva ne voit jamais ta carte.", quatorze: "Tu changes d’avis sous 14 jours\u00a0? On te rembourse en entier.",
    bienvenue: "Bienvenue dans", attente: "On confirme ton paiement…", attenteSous: "Ça prend quelques secondes.", actif: (n: string) => `Folva ${n} est actif.`, actifSous: "Ton reçu arrive par email. Ton tableau est prêt.",
    long: "La confirmation prend plus de temps que prévu. Ton offre s’activera toute seule dès que Whop aura confirmé.", deja: "Tu as déjà une offre payante.", tableau: "Ouvrir mon tableau", creer: "Créer mon tableau", creerSous: "On t’emmène créer ton tableau…",
    promo: "Code promo", appliquer: "Appliquer", promoNote: "Code valable : le total du formulaire baisse, et c’est lui que tu paies. S’il ne change pas, le code n’est pas valable.",
  },
  en: {
    rythme: "Billing", annuel: "Annual", mensuel: "Monthly", prix: "Price, tax included", parMois: "Per month", fin: "Renews on", debloque: "What you unlock",
    titre: "Your payment", compte: "For your Folva account: ", charge: "Loading checkout…", rate: "The payment didn’t go through. You can try again.",
    panne: "The form isn’t showing.", ailleurs: "Pay on the Whop page", reessayer: "Try again",
    legal: (an: boolean) => `Renews ${an ? "every year" : "every 30 days"} until you cancel, whenever you want.`, cgv: "Terms of sale",
    sur: "Secure payment by Whop. Folva never sees your card.", quatorze: "Change your mind within 14 days? You get a full refund.",
    bienvenue: "Welcome to", attente: "Confirming your payment…", attenteSous: "This takes a few seconds.", actif: (n: string) => `Folva ${n} is active.`, actifSous: "Your receipt is on its way by email. Your board is ready.",
    long: "Confirmation is taking longer than expected. Your plan will activate on its own once Whop confirms.", deja: "You already have a paid plan.", tableau: "Open my board", creer: "Create my board", creerSous: "Taking you to set up your board…",
    promo: "Promo code", appliquer: "Apply", promoNote: "Valid code: the total in the form goes down, and that’s what you pay. If it doesn’t change, the code isn’t valid.",
  },
};

// Créer Whop dès que son script est là lance le chargement de ses fichiers, pendant que la commande se prépare.
let script: Promise<Whop> | undefined;
const chargerWhop = () => script ??= new Promise<Whop>((ok, non) => {
  const s = Object.assign(document.createElement("script"), { src: "https://cdn.whop.com/elements/amber/elements.js", async: true });
  s.dataset.whopElements = "";
  s.onload = () => { try { ok(window.WhopElements!()); } catch (e) { non(e); } };
  s.onerror = () => { s.remove(); script = undefined; non(new Error("whop")); };
  document.head.append(s);
});

// L'offre est déjà nommée à gauche ; le total de Whop reste affiché : c'est lui qui baisse avec un code promo.
const cache = { display: "none" }, champ = { borderRadius: "12px" };
const STYLE = {
  theme: { appearance: "light", grayColor: "gray" },
  classes: {
    "whop-CheckoutSeller": cache, "whop-CheckoutSellerLogo": cache, "whop-CheckoutItem": cache, "whop-CheckoutItemHeadline": cache,
    "whop-CheckoutPayButton": { borderRadius: "99px", backgroundColor: "#000000", minHeight: "54px", fontSize: "17px", fontWeight: "600" },
    "whop-CheckoutRequirementInput": { ...champ, minHeight: "50px" }, "whop-CardFieldGroup": champ, "whop-PaymentMethods": { borderRadius: "18px" },
  },
};

type Vue = "form" | "fini" | "abonne";
type Choix = { offre: Payante; annuel: boolean; promo?: string };

export default function Paiement({ lang }: { lang: Langue }) {
  const t = TXT[lang];
  const [choix, setChoix] = useState<Choix | null>(null); // lu dans l'adresse, donc après l'affichage
  const [vue, setVue] = useState<Vue>("form");
  const [etat, setEtat] = useState<"charge" | "pret" | "panne">("charge");
  const [rate, setRate] = useState(false);
  const [commande, setCommande] = useState<{ url: string; email: string } | null>(null);
  const [actif, setActif] = useState<"attente" | "oui" | "long">("attente");
  const [nouveau, setNouveau] = useState(false); // compte sans tableau : on l'emmène au funnel
  const [essai, setEssai] = useState(0);
  const boite = useRef<HTMLDivElement>(null), titre = useRef<HTMLHeadingElement>(null);
  const commandes = useRef<Record<string, ReturnType<typeof commander>>>({}); // une commande par rythme, pas une par clic

  useEffect(() => {
    const p = new URLSearchParams(location.search), offre = p.get("offre"), status = p.get("status");
    if (!VENTE.ouverte || (offre !== "pro" && offre !== "worker")) return location.replace(`/${lang}/tarifs`);
    const image = requestAnimationFrame(() => {
      setChoix({ offre, annuel: p.get("rythme") !== "mois", promo: p.get("promo") || undefined });
      // Retour de Whop : « status » est écrit dans l'adresse, donc modifiable. Il choisit l'écran, jamais les droits.
      if (status === "failed" || status === "canceled") setRate(true);
      else if (status) setVue("fini");
    });
    for (const k of ["status", "payment"]) p.delete(k);
    history.replaceState(history.state, "", `${location.pathname}?${p}`);
    return () => cancelAnimationFrame(image);
  }, [lang]);

  useEffect(() => {
    if (!choix || vue !== "form") return;
    const { offre, annuel, promo } = choix, rythme = annuel ? "an" : "mois";
    let mort = false, cadre: Cadre | undefined, garde: ReturnType<typeof setTimeout> | undefined;
    const panne = () => { if (!mort) setEtat("panne"); };
    const whop = chargerWhop(); // en même temps que la commande, pas après
    whop.catch(() => {});
    (async () => {
      try {
        const c = await (commandes.current[rythme] ??= commander(offre, annuel));
        if (mort) return;
        if (!c) return connecter(offre, annuel, lang);
        if (c === "abonne") return setVue("abonne");
        setCommande(c);
        garde = setTimeout(panne, 20000);
        const { checkout } = await whop;
        if (mort || !boite.current) return;
        const retour = new URLSearchParams({ offre, rythme });
        cadre = checkout.create({
          checkoutConfiguration: c.id, promoCode: promo, locale: lang, appearance: STYLE,
          returnUrl: `${location.origin}/${lang}/paiement?${retour}`,
          onComplete: () => { if (!mort) setVue("fini"); },
        });
        cadre.create("checkout", { onReady: () => { clearTimeout(garde); if (!mort) { setEtat("pret"); etape("paiement"); } }, onError: () => { clearTimeout(garde); panne(); } }).mount(boite.current);
      } catch { clearTimeout(garde); delete commandes.current[rythme]; panne(); }
    })();
    return () => { mort = true; clearTimeout(garde); cadre?.destroy(); };
  }, [choix, vue, lang, essai]);

  // Payé : l'offre devient active quand Whop a prévenu Folva. On relit la base jusque-là, deux minutes au plus.
  useEffect(() => {
    if (vue !== "fini" || !choix) return;
    titre.current?.focus();
    let mort = false, minuteur: ReturnType<typeof setTimeout>;
    const debut = Date.now();
    const lire = async () => {
      const plan = await offreDuCompte().catch(() => null);
      if (mort) return;
      if (plan === choix.offre) {
        etape("paye");
        const vide = await aUnTableau().then((oui) => !oui, () => false);
        if (mort) return;
        setNouveau(vide);
        setActif("oui");
        if (vide) minuteur = setTimeout(() => location.assign("/dashboard.html"), 2500);
        return;
      }
      if (Date.now() - debut > 20000) setActif("long");
      if (Date.now() - debut < 120000) minuteur = setTimeout(lire, 2500);
    };
    lire();
    return () => { mort = true; clearTimeout(minuteur); };
  }, [vue, choix]);

  if (!choix) return <main className="pay" aria-busy="true"><div className="pay-offre" /></main>;

  const rang = choix.offre === "pro" ? 1 : 2, plan = OFFRES[lang].plans[rang], { annuel } = choix;
  const locale = lang === "en" ? "en-US" : "fr-FR";
  const euros = (c: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(c / 100);
  const total = annuel ? parAn(PRIX[rang]) : PRIX[rang], fin = new Date();
  fin.setDate(fin.getDate() + (annuel ? 365 : 30)); // les périodes de Whop : 365 ou 30 jours
  const changer = (a: boolean) => { if (a !== annuel) { setEtat("charge"); setRate(false); setChoix({ ...choix, annuel: a }); } };
  const h1 = vue === "form" ? `Folva ${plan.nom}` : `${t.bienvenue} ${plan.nom}`;

  return (
    <main className="pay" data-vue={vue}>
      <section className="pay-offre">
        <div className="pay-recap">
          <h1>{h1}</h1>
          <p className="pay-doux">{plan.tag}</p>
          {vue === "form" && <>
            <div className="offres-rythme" role="group" aria-label={t.rythme}>
              <button type="button" aria-pressed={annuel} onClick={() => changer(true)}>{t.annuel} <b>{lang === "en" ? "−20%" : "−20\u00a0%"}</b></button>
              <button type="button" aria-pressed={!annuel} onClick={() => changer(false)}>{t.mensuel}</button>
            </div>
            <dl>
              <div className="pay-prix"><dt>{t.prix}</dt><dd>{euros(total)}</dd></div>
              {/* 20 % : la TVA française. Pour les autres pays, Whop affiche la bonne dans son formulaire. */}
              {lang === "fr" && <div className="pay-pc"><dt>TVA comprise</dt><dd>{euros(Math.round(total / 6))}</dd></div>}
              {annuel && <div><dt>{t.parMois}</dt><dd>{euros(Math.round(total / 12))}</dd></div>}
              <div><dt>{t.fin}</dt><dd>{fin.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}</dd></div>
            </dl>
            <p className="pay-note">{plan.lancement}</p>
          </>}
        </div>
        <div className="pay-inclus">
          <h2>{t.debloque}</h2>
          <ul>{plan.inclus.map((x) => <li key={x}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l5 5 9-11" /></svg>{x}</li>)}</ul>
        </div>
        <Mer rang={rang} />
      </section>

      <section className="pay-droite">
        {vue === "form" ? <>
          <h2>{t.titre}</h2>
          <p className="pay-compte">{commande?.email && <>{t.compte}{commande.email}</>}</p>
          <form className="pay-promo" onSubmit={(e) => {
            e.preventDefault();
            const code = String(new FormData(e.currentTarget).get("promo")).trim();
            if (code === (choix.promo ?? "")) return;
            setEtat("charge");
            setChoix({ ...choix, promo: code || undefined });
          }}>
            <label htmlFor="promo">{t.promo}</label>
            <input id="promo" name="promo" defaultValue={choix.promo} maxLength={64} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
            <button type="submit">{t.appliquer}</button>
          </form>
          {choix.promo && <p className="pay-promo-note" role="status">{t.promoNote}</p>}
          {rate && <p className="pay-alerte" role="alert">{t.rate}</p>}
          {etat === "charge" && <div className="pay-attente" role="status" aria-label={t.charge}><i /><i /><i /><i /></div>}
          {etat === "panne" && <div role="alert">
            <p className="pay-alerte">{t.panne}</p>
            {commande
              ? <a className="fz-btn" href={commande.url}>{t.ailleurs}</a>
              : <button type="button" className="fz-btn" onClick={() => { setEtat("charge"); setEssai(essai + 1); }}>{t.reessayer}</button>}
          </div>}
          <div className="pay-whop" ref={boite} data-cache={etat === "pret" ? undefined : ""} />
          <p className="pay-legal">{t.legal(annuel)} <a href="/legal.html#cgv" target="_blank">{t.cgv}</a></p>
          <p className="pay-sur"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>{t.sur}</p>
          <p className="pay-sur"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></svg>{t.quatorze}</p>
        </> : <>
          <h2 ref={titre} tabIndex={-1} role="status">{vue === "abonne" ? t.deja : actif === "oui" ? t.actif(plan.nom) : t.attente}</h2>
          {vue === "fini" && <p className="pay-doux">{actif === "oui" ? (nouveau ? t.creerSous : t.actifSous) : actif === "long" ? t.long : t.attenteSous}</p>}
          <a className="fz-btn" href={vue === "fini" && actif !== "oui" ? "/dashboard.html?whop=retour" : "/dashboard.html"}>{nouveau ? t.creer : t.tableau}</a>
        </>}
      </section>
    </main>
  );
}
