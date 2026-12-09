# PizzaVibes-Pro-
    Ricette e calcolatore per impasti di pizza, dalla biga alle pizzette siciliane.

## Collaudo e backup (9 dicembre 2026)
- **Backup:** «Esporta backup» salva un file con la data. «Ripristina da backup» lo ricarica su questo o su un altro telefono. Le prove vengono unite senza doppioni, i file rovinati sono rifiutati senza toccare i dati e anche i vecchi export sono accettati.
- **Nota della prova:** ora sta accanto a «Salva nel diario».
- **Aggiornamenti:** l'app offline riceve le nuove versioni, perché il codice viene preso prima dalla rete e dalla copia salvata solo senza rete.
- **Collaudo:** `python3 tests/collaudo.py [percorso Chrome]` esegue 25 controlli: calcoli, ricette, pizzette, diario, appunti, backup e ripristino, offline, aggiornamento, schermo da 390 px.
