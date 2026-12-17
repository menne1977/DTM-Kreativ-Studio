# DTM Kreativ-Studio

Professionelles Mal- und Bildbearbeitungs-Studio für Android-Tablets (optimiert für das Redmi Pad 2 9.7, läuft auch auf Handys und anderen Tablets).

## Installieren
Unter **Releases** die neueste `DTM-Kreativ-Studio-v1.0.x.apk` herunterladen und auf dem Pad öffnen
(einmalig „Installation aus unbekannten Quellen“ erlauben). Updates lassen sich direkt drüber installieren.

## Funktionen
- Ebenen mit Deckkraft, 16 Füllmethoden, Transparenz schützen, Schatten/Kontur/Leuchten
- 20 Werkzeuge: Pinsel (11 Arten), Bleistift, Radierer, Wischfinger, Weichzeichner, Kopierstempel, Aufhellen/Abdunkeln,
  Füllen, Verläufe, Formen, Text, Auswahl (Rechteck, Ellipse, Lasso, Zauberstab), Pipette
- Druckempfindlicher Stift, Gesten (2 Finger = rückgängig), Vollbild-Malmodus
- Neue Datei in px / mm / cm / Zoll mit dpi, Vorlagen (A4, Fotos, Pad …)
- Bilder & mehrere Bilder als Ebenen oder Collage laden, **PDF-Seiten öffnen**
- Hintergrund entfernen, HD-Hochskalieren, Glätten, 30+ Filter
- Speichern in „Bilder/DTM Kreativ-Studio“, Projekte mit Ebenen, Teilen, Drucken
- Mehrere Dokumente als Tabs, Bilder per Strg+V oder Drag&Drop einfügen
- Druck-Studio mit Seitenansicht: Papierformat-Liste, Poster-Kacheln, Mehrfachnutzen, Sublimation, DTF (Weiß-Maske), RIP-ähnliche Tintenkanäle (bis 8 Patronen mit Stärke/Kurve/Limit), Farbabgleich, Profile, Testchart, Druckerwahl (Desktop)
- KI mit eigenen Schlüsseln: Gemini, OpenAI, Claude, Mistral, OpenRouter, eigener Server – Bild erzeugen, per Text bearbeiten, Fragen zum Bild
- Intelligenter Radierer / Intelligentes Löschen (Inpainting), Kurven, Tonwerte mit Histogramm, HSL je Farbe, Farbbalance, Klarheit, Dunst entfernen
- 20 weitere Effekte: Halbton-Raster (CMYK), Dithering, Linienraster, Verzerrungen, Bewegungs-/Zoom-Unschärfe, Tilt-Shift, Glitch, Comic …
- Plug-ins (JavaScript) laden und per KI erstellen, ICC-Farbprofile (RGB/CMYK, Softproof, Druckerprofil im Druck-Studio)
- Offline-KI auf Windows und Mac (ohne Internet): Objekt entfernen (LaMa), Hintergrund entfernen (IS-Net), Hochskalieren (Real-ESRGAN), Bild erzeugen (SD-Turbo) – Grafikkarte per DirectML, sonst Prozessor; Modelle werden einmal geladen
- Pad als Zeichentablett: Studio läuft am PC (Windows/Mac), das Pad zeigt das Bild live und zeichnet mit Stiftdruck – Verbindung per WLAN, Hotspot oder USB-Tethering
- Epson-Wartung: Resttintenzähler per WLAN/USB lesen und zurücksetzen (Modelldaten: epson_print_conf, EUPL-1.2)
- Windows/Mac: Oberfläche skaliert wie auf dem Pad; eigene Bildgrößen auf dem Startbildschirm
- Eigene Schriften (TTF/OTF/WOFF/WOFF2), Farbpalette mit Schattierungen, Harmonien und Verlauf-Bibliothek, Anleitung im Hilfe-Menü

## Aufbau
- `web/src/` – Quellcode der Web-App (HTML/CSS/JS). `web/build.sh` setzt sie zu `app/src/main/assets/index.html` zusammen.
- `app/` – Android-Hülle (WebView) mit Brücke für Speichern, Teilen, Drucken, PDF und Vollbild.
- `.github/workflows/build.yml` – baut bei jedem Push die APK und legt sie unter Releases ab.

Die HTML-Datei `web/DTM Kreativ-Studio.html` läuft auch ohne App im HTML-Viewer (dann ohne PDF).

## Windows und Mac
`desktop/` ist eine Electron-Hülle um dieselbe Web-App (`.github/workflows/desktop.yml`). Die Installer (Windows `.exe`, Mac `.dmg`) liegen unter Releases als „Desktop v1.0.N“. Die KI-Vergrößerung gibt es nur in der Android-App.

## Neu: ICC-Vorschau, Ebenen trennen, Text-Effekte
- **ICC-Manager:** viele Profile gleichzeitig laden (Auswahl, Ordner, Drag and Drop), je Profil Vorschau „Original / So gedruckt“, große Vorher/Nachher-Ansicht, Softproof-Schalter im Druck-Studio.
- **Ebenen:** zusammengefügte Ebenen merken ihre Teile (⛓) und lassen sich wieder trennen (Ebene-Menü); bleibt in Projekt, Sitzung und Export erhalten.
- **Text:** 20 Stile, Füllungen (Verlauf, Regenbogen, Gold, Chrom, Muster), Kontur, Schatten, Leuchten, 3D und lange Schatten, Relief, Glanz, Bogen, Schild; Schriftliste mit Pfeiltasten ↑ ↓.

## Neu: Text bearbeitbar, Rechtsklick, Zuschneiden, Drucker auslesen
- Text bleibt als Textebene bearbeitbar (Doppelklick, T-Knopf, Rechtsklick); Größe passt zur Bildgröße und sitzt mittig an der Tippstelle; Schriften bleiben dauerhaft gespeichert.
- Rechtsklick-Menü (Bild und Ebenenliste), Strg+J / Strg+Umschalt+J, Ausschneiden in neue Ebene, Einfügen in Bildmitte.
- Zuschneiden-Dialog (Seitenverhältnis, gerade ausrichten), Farbbereich auswählen, Körnung, Vignette, Pfeiltasten verschieben Ebenen; Zuschneiden/Größenänderung berücksichtigt gemerkte Ebenen (⛓).
- Epson-Wartung liest zusätzlich Tintenstände, Seitenzähler, Status und weitere Werte aus.
- DTF-RIP: Weiß-Aufbau (Silhouette, Sparsam, Nur Weiß aus Bild), Passermarken, Tintenverbrauch schätzen, Testbild.
- Verläufe: 21 neue Vorlagen (Metallic, Hologramm, Glitzer, Licht) und Editor mit Licht-, Schimmer-, Glitzer-, Wiederholen- und Stufen-Effekten.

## Neu (Dezember)
- Hintergrund entfernen: automatische Erkennung (Farbmodell Rand/Mitte), Inseln/Löcher/Kantenverfeinerung
- Plastisch/3D-Tiefe, HDR-Look, Gel-Glanz, Relief; Farbeffekte (Split-Toning, Teal & Orange, Bleach, Kreuzentwicklung, Farbe behalten, Solarisation, Wärmebild, Infrarot, Lomo)
- Als PDF speichern / PDF laden (Android nativ, PC/Mac Bildseiten)
- Druck: Bild per Maus oder mm-Eingabe verschieben
- Ebenen-Leiste bricht um, nichts mehr abgeschnitten
- Lineal (px/mm/cm), Mitte-Anzeige (waagerecht/senkrecht), Bildgröße & Lage in mm/cm/px
- Scannen / Kamera (Foto, Dokument, S/W) direkt als Bild oder Ebene
- Presse: Richtwerte (Sublimation, DTF, HTV aus Herstellerangaben), Notizzettel, Stoppuhr/Timer
- Chrom/Metall- und Gummi-Effekt; Reset-Hilfe für andere Drucker-Hersteller
- Schneideplotter (Extras): Schnittkontur aus Bild mit Offset, Verschweißen, Entgitterungsrahmen, Spiegeln, Überschnitt; Passermarken, Anschnitt; Export SVG, DXF, HPGL
- Text-Automatik (Haken): Textebenen werden beim Ziehen/Verkleinern und bei Bildgrößen-Änderung scharf neu berechnet
- Scannen vom Drucker (eSCL/AirScan) in PC- und Android-App, Suche im Netzwerk, Auflegeglas/Einzug
- Scannen vom Drucker: probiert jetzt http und https (Port 80/443/8080), folgt Weiterleitungen, akzeptiert Druckerzertifikate; „Suchen“ prüft die eingetippte IP und zeigt die genaue Ursache.
- Scannen unter Windows auch über den installierten Scannertreiber (WIA, Windows-Scandialog), falls der Drucker kein AirScan kann.
