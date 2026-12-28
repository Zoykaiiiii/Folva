// Importer autre chose qu'un PDF simple : Word, Excel, PowerPoint, CSV, photos, et les tableaux et formules d'un PDF.
// Lancer : NODE_PATH=<dossier de playwright>/node_modules node tests/fichiers.check.cjs [dossier de captures]
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { server, makeDb, openBoard } = require('./etude-harness.cjs');
const captures = process.argv[2], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'folva-'));
function zip(nom, fichiers) {
  const d = fs.mkdtempSync(path.join(tmp, 'z'));
  for (const [f, c] of Object.entries(fichiers)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); }
  execFileSync('zip', ['-qr', path.join(tmp, nom), '.'], { cwd: d });
  return path.join(tmp, nom);
}
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const rels = l => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${l.map(([id, t]) => `<Relationship Id="${id}" Type="x" Target="${t}"/>`).join('')}</Relationships>`;
const p = (t, pr = '') => `<w:p>${pr && `<w:pPr>${pr}</w:pPr>`}<w:r><w:t>${t}</w:t></w:r></w:p>`, tc = (t, pr = '') => `<w:tc>${pr}${p(t)}</w:tc>`, r = t => `<m:r><m:t>${t}</m:t></m:r>`;
const pdfHtml = `<body style="font:15px/1.4 serif;width:640px"><h1>Le second degré</h1><p>On résout une équation du second degré avec le discriminant, noté delta. Il se calcule avec les trois coefficients du polynôme étudié en classe.</p>
<p><math display="block"><mi>x</mi><mo>=</mo><mfrac><mrow><mo>−</mo><mi>b</mi><mo>±</mo><msqrt><msup><mi>b</mi><mn>2</mn></msup><mo>−</mo><mn>4</mn><mi>a</mi><mi>c</mi></msqrt></mrow><mrow><mn>2</mn><mi>a</mi></mrow></mfrac></math></p>
<p>Le nombre de solutions dépend du signe de delta.</p>
<table border="1" cellpadding="8" style="border-collapse:collapse;width:600px"><tr><th>Delta</th><th>Solutions</th><th>Courbe</th></tr><tr><td>positif</td><td>deux</td><td>La parabole coupe l'axe des abscisses en deux points bien distincts</td></tr><tr><td>nul</td><td></td><td>touche l'axe</td></tr><tr><td>négatif</td><td>aucune</td><td>ne touche pas l'axe</td></tr></table>
<p>À retenir :</p><ul><li>Le coefficient a n'est jamais nul.</li><li>Le signe de a donne le sens de la courbe.</li></ul><p>L'aire du disque vaut πr<sup>2</sup> et l'eau s'écrit H<sub>2</sub>O.</p></body>`;

(async () => {
  await new Promise(ok => server.listen(0, ok));
  const browser = await chromium.launch(), erreurs = [];
  try {
    const f = await browser.newPage();
    await f.setContent(pdfHtml);
    fs.writeFileSync(path.join(tmp, 'maths.pdf'), await f.pdf({ format: 'A4' }));
    await f.setContent('<body style="margin:0;background:#fc6"><h1>Photo du tableau</h1></body>');
    const jpg = await f.screenshot({ type: 'jpeg' }), png = await f.screenshot({ clip: { x: 0, y: 0, width: 400, height: 200 } });
    await f.close();
    for (const n of ['tableau 1.jpg', 'tableau 2.jpg']) fs.writeFileSync(path.join(tmp, n), jpg);
    fs.writeFileSync(path.join(tmp, 'vieux.doc'), 'x');
    fs.writeFileSync(path.join(tmp, 'notes.csv'), 'Matière;Note\n"Maths; option";14,5\nAnglais;12\n');
    zip('chimie.docx', {
      'word/document.xml': `<w:document ${W}><w:body>${p('Les atomes', '<w:pStyle w:val="Titre1"/>')}${p('La matière est faite d’atomes.')}<w:p><w:r><w:drawing><a:blip r:embed="i1"/></w:drawing></w:r></w:p>
        ${p('Le proton', '<w:numPr/>')}${p('Le neutron', '<w:numPr/>')}${p('Les formules', '<w:pStyle w:val="Titre1"/>')}
        <w:p><m:oMath>${r('v=')}<m:f><m:num>${r('d')}</m:num><m:den>${r('2t')}</m:den></m:f>${r('+')}<m:sSup><m:e>${r('x')}</m:e><m:sup>${r('2')}</m:sup></m:sSup></m:oMath></w:p>
        <w:tbl><w:tr>${tc('Atome')}${tc('Symbole')}${tc('Numéro')}</w:tr><w:tr>${tc('Carbone')}${tc('C')}${tc('6')}</w:tr><w:tr>${tc('Oxygène', '<w:tcPr><w:gridSpan w:val="2"/></w:tcPr>')}${tc('8')}</w:tr></w:tbl></w:body></w:document>`,
      'word/styles.xml': `<w:styles ${W}><w:style w:styleId="Titre1"><w:name w:val="heading 1"/></w:style></w:styles>`,
      'word/_rels/document.xml.rels': rels([['i1', 'media/i.png']]), 'word/media/i.png': png,
    });
    const S = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    zip('comptes.xlsx', {
      'xl/workbook.xml': `<workbook ${S}><sheets><sheet name="Janvier" sheetId="1" r:id="r1"/><sheet name="Secret" sheetId="2" state="hidden" r:id="r2"/><sheet name="Février" sheetId="3" r:id="r2"/></sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': rels([['r1', 'worksheets/sheet1.xml'], ['r2', '/xl/worksheets/sheet2.xml']]),
      'xl/sharedStrings.xml': `<sst ${S}><si><t>Date</t></si><si><r><t>Mon</t></r><r><t>tant</t></r></si><si><t>Part</t></si></sst>`,
      'xl/styles.xml': `<styleSheet ${S}><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="9"/></cellXfs></styleSheet>`,
      'xl/worksheets/sheet1.xml': `<worksheet ${S}><sheetData><row><c r="B2" t="s"><v>0</v></c><c r="C2" t="s"><v>1</v></c><c r="D2" t="s"><v>2</v></c></row><row><c r="B3" s="1"><v>46379</v></c><c r="C3"><f>1+1</f><v>0.30000000000000004</v></c><c r="D3" s="2"><v>0.25</v></c></row><row><c r="B4" s="1"><v>46380</v></c><c r="D4" s="2"><v>1</v></c></row></sheetData></worksheet>`,
      'xl/worksheets/sheet2.xml': `<worksheet ${S}><sheetData><row><c r="A1" t="inlineStr"><is><t>Rien</t></is></c></row></sheetData></worksheet>`,
    });
    const sp = (t, ph = '') => `<p:sp><p:nvPr>${ph}</p:nvPr><p:txBody><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:txBody></p:sp>`, P = `${W} xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`;
    zip('expose.pptx', {
      'ppt/presentation.xml': `<p:presentation ${P}><p:sldIdLst><p:sldId id="1" r:id="r2"/><p:sldId id="2" r:id="r1"/></p:sldIdLst></p:presentation>`,
      'ppt/_rels/presentation.xml.rels': rels([['r1', 'slides/slide1.xml'], ['r2', 'slides/slide2.xml']]),
      'ppt/slides/slide1.xml': `<p:sld ${P}>${sp('La conclusion', '<p:ph type="title"/>')}${sp('Merci')}</p:sld>`, 'ppt/slides/slide2.xml': `<p:sld ${P}>${sp('Le plan', '<p:ph type="ctrTitle"/>')}${sp('Trois parties')}</p:sld>`,
    });

    const db = makeDb('plein'); db.courses = []; db.plan = 'worker';
    const { page } = await openBoard(browser, `http://localhost:${server.address().port}`, db, { labo: true, grid: false });
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => erreurs.push(e.message));
    await page.getByRole('button', { name: /refuser|continuer sans/i }).click({ timeout: 1500 }).catch(() => {});
    const importer = async noms => {
      await page.evaluate(() => document.dispatchEvent(new CustomEvent('renzvi:importer', { detail: {} })));
      await page.locator('.ajout-doc').waitFor();
      await page.locator('.ajout-rang input[type=file]').last().setInputFiles([noms].flat().map(n => path.join(tmp, n)));
    };
    // Un nouveau chapitre à chaque fois, rangé dans la matière proposée.
    const lire = async noms => {
      await importer(noms);
      if ([noms].flat().every(n => /\.jpg$/.test(n))) await page.getByRole('button', { name: /sans l(a|es) lire/ }).click();
      const nom = page.locator('input.ajout-chapitre'); // des photos n'ont pas de nom à proposer
      if (!await nom.inputValue()) await nom.fill('Tableaux');
      await page.getByRole('button', { name: 'Créer le chapitre' }).click();
      await page.locator('.carnet-page-btn:visible').waitFor();
      await page.locator('.cahier-text').waitFor();
      const chapitres = db.courses.at(-1).chapters.map(c => c.title);
      return page.evaluate(chapitres => ({ titre: document.querySelector('.cahier-title')?.textContent, texte: document.querySelector('.cahier-text').innerText,
        lignes: [...document.querySelectorAll('.cahier-tableau tr')].map(l => [...l.children].map(c => c.textContent)), chapitres, images: document.querySelectorAll('.cahier-figure img').length }), chapitres);
    };
    const photo = async n => captures && (await page.waitForTimeout(500), await page.screenshot({ path: path.join(captures, n + '.png') }));

    let v = await lire('maths.pdf');
    assert.match(v.texte.replace(/\s+/g, ' '), /x = \(−b ± √\(?b² − 4ac\)?\)\/\(2a\)|x = \(−b ± √b² − 4ac\)\/\(2a\)/, 'la fraction est écrite en entier');
    assert.deepEqual(v.lignes, [['Delta', 'Solutions', 'Courbe'], ['positif', 'deux', "La parabole coupe l'axe des abscisses en deux points bien distincts"], ['nul', '', "touche l'axe"], ['négatif', 'aucune', "ne touche pas l'axe"]]);
    assert.match(v.texte, /πr² et l'eau s'écrit H₂O/);
    await page.locator('img.cahier-formule').waitFor({ state: 'attached' });
    await page.locator('img.cahier-formule').scrollIntoViewIfNeeded(); await photo('pdf');
    assert.equal(await page.locator('.cahier-formule-texte + img.cahier-formule').count(), 1, 'l’image prend la place de la formule écrite');
    // Une sélection à cheval sur deux cellules garde sa place dans le texte.
    const cellules = page.locator('.cahier-tableau .cahier-block');
    const [a, b] = [await cellules.filter({ hasText: 'négatif' }).boundingBox(), await cellules.filter({ hasText: 'aucune' }).boundingBox()];
    await page.mouse.move(a.x + 1, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width - 1, b.y + b.height / 2, { steps: 5 }); await page.mouse.up();
    await page.locator('.carnet-bar').getByRole('button', { name: 'Surligner en jaune' }).click();
    for (let i = 0; i < 40 && !db.marks.length; i++) await page.waitForTimeout(100);
    assert.match(db.marks[0].quote, /^négatif\s+aucune?$/);

    v = await lire('chimie.docx');
    assert.deepEqual(v.chapitres, ['Les atomes', 'Les formules']); assert.equal(v.images, 1);
    assert.match(v.texte, /La matière est faite d’atomes\.[\s\S]*• Le proton\n• Le neutron/); await photo('word');
    assert.match(await page.locator('.cahier-illustre:has(.cahier-figure) .cahier-block').textContent(), /faite d’atomes/, 'l’image suit son paragraphe');
    await page.locator('.carnet-page-btn').click();
    await page.locator('.carnet-page', { hasText: 'Les formules' }).click();
    await page.locator('.cahier-tableau').waitFor();
    assert.match(await page.locator('.cahier-text').innerText(), /v=d\/\(?2t\)?\+x²/);
    assert.deepEqual(await page.locator('.cahier-tableau tr').last().locator('td').allTextContents(), ['Oxygène', '', '8']); await photo('word-tableau');

    v = await lire('comptes.xlsx');
    assert.deepEqual(v.lignes, [['Date', 'Montant', 'Part'], ['23/12/2026', '0,3', '25 %'], ['24/12/2026', '', '100 %']]);
    assert.deepEqual(v.chapitres, ['Janvier', 'Février'], 'la feuille masquée est ignorée'); await photo('excel');
    v = await lire('expose.pptx');
    assert.deepEqual(v.chapitres, ['Le plan', 'La conclusion']); assert.match(v.texte, /Trois parties/);
    v = await lire('notes.csv');
    assert.deepEqual(v.lignes, [['Matière', 'Note'], ['Maths; option', '14,5'], ['Anglais', '12']]);
    v = await lire(['tableau 1.jpg', 'tableau 2.jpg']);
    await page.locator('.cahier-planches img').first().waitFor();
    assert.equal(db.courses.at(-1).kind, 'pdf'); assert.equal(db.courses.at(-1).page_count, 2); await photo('photo');

    const n = db.courses.length;
    for (const [noms, message] of [['vieux.doc', /Ancien format/], [['maths.pdf', 'tableau 1.jpg'], /Un seul fichier/]]) {
      await importer(noms);
      await page.locator('.ajout-statut').getByText(message).waitFor();
    }
    assert.equal(db.courses.length, n);
    assert.deepEqual(erreurs, []);
    console.log('fichiers : ok');
  } catch (e) { console.error(e, erreurs); await browser.contexts().at(-1)?.pages()[0]?.screenshot({ path: path.join(process.env.ECHECS ?? os.tmpdir(), 'fichiers-echec.png') }); process.exitCode = 1; }
  finally { await browser.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})();
