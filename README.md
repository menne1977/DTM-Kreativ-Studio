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
- Druck & Druckvorbereitung: hohe Auflösung, Sublimation (gespiegelt, Schnittmarken), DTF (Weiß-Maske, harte Kanten), Mehrfachnutzen, PNG mit dpi

## Aufbau
- `web/src/` – Quellcode der Web-App (HTML/CSS/JS). `web/build.sh` setzt sie zu `app/src/main/assets/index.html` zusammen.
- `app/` – Android-Hülle (WebView) mit Brücke für Speichern, Teilen, Drucken, PDF und Vollbild.
- `.github/workflows/build.yml` – baut bei jedem Push die APK und legt sie unter Releases ab.

Die HTML-Datei `web/DTM Kreativ-Studio.html` läuft auch ohne App im HTML-Viewer (dann ohne PDF).

## Windows und Mac
`desktop/` ist eine Electron-Hülle um dieselbe Web-App (`.github/workflows/desktop.yml`). Die Installer (Windows `.exe`, Mac `.dmg`) liegen unter Releases als „Desktop v1.0.N“. Die KI-Vergrößerung gibt es nur in der Android-App.
