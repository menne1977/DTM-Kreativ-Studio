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

## Aufbau
- `web/src/` – Quellcode der Web-App (HTML/CSS/JS). `web/build.sh` setzt sie zu `app/src/main/assets/index.html` zusammen.
- `app/` – Android-Hülle (WebView) mit Brücke für Speichern, Teilen, Drucken, PDF und Vollbild.
- `.github/workflows/build.yml` – baut bei jedem Push die APK und legt sie unter Releases ab.

Die HTML-Datei `web/DTM Kreativ-Studio.html` läuft auch ohne App im HTML-Viewer (dann ohne PDF).

## Windows
`windows/` enthält die Windows-Hülle (Electron). `.github/workflows/windows.yml` baut Setup- und Portable-EXE und legt sie unter Releases ab (`win-v…`).
KI-Hochskalieren und PDF öffnen gibt es bisher nur in der Android-App.
