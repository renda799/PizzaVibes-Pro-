"""Collaudo completo di PizzaVibes Pro in Chrome (Playwright), nessun servizio esterno.
Uso: python3 tests/collaudo.py [percorso Chrome]
"""
import functools, json, os, shutil, sys, tempfile, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

RADICE = Path(__file__).resolve().parent.parent
COPIA = Path(tempfile.mkdtemp())
for f in ("index.html", "app.js", "sw.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "pizzette.jpg"):
    shutil.copy(RADICE / f, COPIA / f)
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(SimpleHTTPRequestHandler, directory=str(COPIA)))
SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_address[1]}/"
CHROME = sys.argv[1] if len(sys.argv) > 1 else None

esiti = []
def prova(nome, ok, info=""):
    esiti.append(ok)
    print(("✅ " if ok else "❌ ") + nome + (f" ({info})" if info and not ok else ""))

with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True,
                        permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page()
    errori = []
    pg.on("pageerror", lambda e: errori.append(str(e)))
    pg.on("dialog", lambda d: d.accept())
    pg.goto(URL)
    t = lambda i: pg.text_content("#" + i)

    # --- calcolatore
    prova("Calcolo base 1000 g / 68%", [t(x) for x in ("water", "saltg", "oilg", "total", "balls", "leftover")]
          == ["680 g", "28 g", "0 g", "1710 g", "6", "30 g"], [t(x) for x in ("water", "total", "leftover")])
    pg.fill("#flour", "500"); pg.fill("#hydration", "70"); pg.fill("#oil", "2"); pg.fill("#ball", "250")
    prova("Calcolo 500 g / 70% / olio 2%", [t(x) for x in ("water", "saltg", "oilg", "total", "balls", "leftover")]
          == ["350 g", "14 g", "10 g", "876 g", "3", "126 g"], [t(x) for x in ("water", "total", "balls", "leftover")])
    pg.fill("#hydration", "200")
    prova("Valori fuori limite → nessun risultato", t("water") == "—")
    pg.fill("#hydration", "70")

    # --- ricette
    pg.click("[data-tab=recipes]")
    prova("Ricette elencate", pg.locator("#recipeList .recipe").count() == 6)
    pg.locator("#recipeList button", has_text="Usa formula").nth(2).click()   # pinsa romana
    prova("«Usa formula» porta la pinsa nel calcolatore", pg.input_value("#hydration") == "80"
          and pg.input_value("#oil") == "2" and not pg.is_hidden("#calc"))
    pg.click("[data-tab=recipes]")
    pg.fill("#rostFlour", "1000")
    prova("Pizzette siciliane scalate a 1 kg", "Acqua 600 g" in t("rostDoses") and "Strutto 80 g" in t("rostDoses")
          and "22 panetti" in t("rostDoses"), t("rostDoses"))
    pg.fill("#rostFlour", "0")
    prova("Pizzette: farina non valida segnalata", "valida" in t("rostDoses"))

    # --- diario
    pg.click("[data-tab=calc]")
    prova("Campo nota accanto a «Salva nel diario»", pg.is_visible("#note"))
    pg.fill("#note", "48 ore in frigo, forno 430 °C")
    pg.click("#saveTest")
    prova("Prova salvata con la nota", pg.locator("#entries .recipe").count() == 1
          and "48 ore in frigo" in pg.text_content("#entries"))
    prova("Nota svuotata dopo il salvataggio", pg.input_value("#note") == "")
    pg.click("[data-tab=calc]"); pg.fill("#note", "seconda prova"); pg.click("#saveTest")
    prova("Due prove nel diario", pg.locator("#entries .recipe").count() == 2)

    # --- copia formula
    pg.click("[data-tab=calc]"); pg.click("#copyFormula")
    prova("Formula copiata negli appunti", "Farina" in pg.evaluate("navigator.clipboard.readText()"))

    # --- backup: esporta
    pg.click("[data-tab=diary]")
    with pg.expect_download() as d:
        pg.click("#exportDiary")
    backup = Path(tempfile.mkdtemp()) / d.value.suggested_filename
    d.value.save_as(backup)
    dati = json.loads(backup.read_text())
    prova("Backup esportato con 2 prove", dati.get("app") == "PizzaVibes Pro" and len(dati["diario"]) == 2,
          backup.name)

    # --- ripristino su un "telefono nuovo"
    pg.evaluate("localStorage.clear()"); pg.reload()
    pg.click("[data-tab=diary]")
    prova("Diario vuoto prima del ripristino", "nessuna prova" in pg.text_content("#entries"))
    pg.set_input_files("#importFile", str(backup))
    pg.wait_for_function("document.getElementById('backupMsg').textContent.includes('Ripristino')")
    prova("Ripristino: 2 prove tornano", pg.locator("#entries .recipe").count() == 2, t("backupMsg"))
    pg.set_input_files("#importFile", str(backup))
    pg.wait_for_function("document.getElementById('backupMsg').textContent.includes('2 già presenti')")
    prova("Ripristino ripetuto: nessun doppione", pg.locator("#entries .recipe").count() == 2, t("backupMsg"))
    vecchio = Path(tempfile.mkdtemp()) / "vecchio.json"
    vecchio.write_text(json.dumps([{"id": 1, "date": "1/1/2026", "formula": {"flour": 1000, "hydration": 65, "total": 1680}, "note": "vecchio export"},
                                   {"id": "x", "date": 3}]))
    pg.set_input_files("#importFile", str(vecchio))
    pg.wait_for_function("document.getElementById('backupMsg').textContent.includes('1 non valide')")
    prova("Vecchio formato accettato, voci rovinate scartate", pg.locator("#entries .recipe").count() == 3, t("backupMsg"))
    rotto = Path(tempfile.mkdtemp()) / "rotto.json"; rotto.write_text("{non json")
    pg.set_input_files("#importFile", str(rotto))
    pg.wait_for_function("document.getElementById('backupMsg').textContent.includes('non è un backup')")
    prova("File non valido rifiutato senza perdere dati", pg.locator("#entries .recipe").count() == 3)
    pg.locator("#entries button", has_text="Elimina").first.click()
    prova("Elimina una prova", pg.locator("#entries .recipe").count() == 2)

    # --- offline e aggiornamenti
    pg.wait_for_function("!!(navigator.serviceWorker && navigator.serviceWorker.controller)", timeout=15000)
    prova("Pronta offline (service worker attivo)", "offline" in t("status").lower(), t("status"))
    ctx.set_offline(True)
    pg.reload()
    prova("Si apre senza rete", pg.is_visible("#calc") and t("water") != "", t("status"))
    pg.click("[data-tab=diary]")
    prova("Diario disponibile senza rete", pg.locator("#entries .recipe").count() == 2)
    ctx.set_offline(False)
    (COPIA / "app.js").write_text((COPIA / "app.js").read_text().replace("Pronta offline", "Pronta offline v-nuova"))
    pg.reload(); pg.wait_for_timeout(800)
    prova("Aggiornamento ricevuto dopo la pubblicazione", "v-nuova" in t("status"), t("status"))

    # --- telefono
    prova("Nessuno scorrimento orizzontale a 390 px", pg.evaluate("document.documentElement.scrollWidth") <= 390)
    prova("Nessun errore JavaScript", not errori, "; ".join(errori))
    b.close()

print(f"\nRISULTATO: {sum(esiti)}/{len(esiti)} superati")
sys.exit(0 if all(esiti) else 1)
